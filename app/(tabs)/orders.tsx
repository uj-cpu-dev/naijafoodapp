import React, { useEffect, useState, useMemo } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, TextInput, ScrollView, Alert } from 'react-native';
import { supabase } from '@/supabase';
import { useRouter, Stack } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/theme';
import { useCart } from '@/context/CartContext';
import { useOrderTracking } from '@/context/OrderTrackingContext';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { AuthUI } from "@/constants/AuthStyles";
import EmptyState from '@/components/EmptyState';
import RatingModal from '@/components/RatingModal'; // Import the new Modal

type FilterType = 'All' | 'Today' | 'Week' | 'Month';

interface Order {
    id: string;
    total_amount: number;
    status: string;
    created_at: string;
    restaurant_id: string;
    restaurants: { name: string; };
    order_items: {
        id: string;
        quantity: number;
        unit_price_in_kobo: number;
        menu_item_id: string;
        menu_items: { name: string };
    }[];
}

export default function OrderHistoryScreen() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [explosion, setExplosion] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterType>('All');

    // Rating Modal State
    const [ratingVisible, setRatingVisible] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    const router = useRouter();
    const { addToCart, clearCart } = useCart();
    const { activeOrders } = useOrderTracking();
    const theme = Colors.light;

    const fetchOrders = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const { data, error } = await supabase
                .from('orders')
                .select(`id, total_amount, status, created_at, restaurant_id, restaurants (name), order_items (id, quantity, unit_price_in_kobo, menu_item_id, menu_items (name))`)
                .eq('customer_id', user.id)
                .order('created_at', { ascending: false });
            if (error) throw error;

            const newOrders = data as any || [];

            newOrders.forEach(newOrder => {
                const oldOrder = orders.find(o => o.id === newOrder.id);
                if (oldOrder && oldOrder.status !== 'delivered' && newOrder.status === 'delivered') {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    setSelectedOrder(newOrder); // Set the order to be rated
                    Alert.alert(
                        "Order Delivered!",
                        `Your meal from ${newOrder.restaurants.name} has arrived. How was it?`,
                        [
                            { text: "Later" },
                            { text: "Rate Now", onPress: () => setRatingVisible(true) }
                        ]
                    );
                }
            });

            setOrders(newOrders);
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [activeOrders]);

    const lastOrder = orders.length > 0 ? orders[0] : null;

    const filteredOrders = useMemo(() => {
        const now = new Date();
        return orders.filter(order => {
            const orderDate = new Date(order.created_at);
            const matchesSearch = order.restaurants?.name.toLowerCase().includes(searchQuery.toLowerCase());

            let matchesFilter = true;
            if (activeFilter === 'Today') {
                matchesFilter = orderDate.toDateString() === now.toDateString();
            } else if (activeFilter === 'Week') {
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                matchesFilter = orderDate >= weekAgo;
            } else if (activeFilter === 'Month') {
                matchesFilter = orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
            }
            return matchesSearch && matchesFilter;
        });
    }, [searchQuery, orders, activeFilter]);

    const handleQuickReorder = async (order: Order) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setExplosion(true);
        clearCart();
        order.order_items.forEach((item) => {
            addToCart({
                id: item.menu_item_id,
                name: item.menu_items.name,
                price_in_kobo: item.unit_price_in_kobo,
                restaurant_id: order.restaurant_id,
                restaurant_name: order.restaurants.name,
                quantity: item.quantity
            });
        });
        await fetchOrders();
        setTimeout(() => {
            setExplosion(false);
            router.push('/cart');
        }, 1200);
    };

    const formatNaira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;

    if (loading) return <View style={styles.center}><ActivityIndicator size="small" color={theme.primary} /></View>;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />
            {explosion && <ConfettiCannon count={150} origin={{x: 200, y: 0}} fadeOut={true} />}

            <RatingModal
                isVisible={ratingVisible}
                order={selectedOrder}
                onClose={() => { setRatingVisible(false); setSelectedOrder(null); }}
            />

            <FlatList
                data={filteredOrders}
                keyExtractor={(item) => item.id}
                contentContainerStyle={[styles.list, filteredOrders.length === 0 && { flex: 1 }]}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchOrders} tintColor={theme.primary} />}
                ListEmptyComponent={
                    <EmptyState
                        icon={orders.length === 0 ? "shopping-outline" : "magnify-close"}
                        title={orders.length === 0 ? "No orders yet" : "No results found"}
                        description={orders.length === 0 ? "Start exploring now!" : "Try a different filter."}
                        buttonText={orders.length === 0 ? "View Restaurants" : "Clear Filters"}
                        onPress={() => orders.length === 0 ? router.push('/') : (setSearchQuery(''), setActiveFilter('All'))}
                    />
                }
                ListHeaderComponent={
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                            <Feather name="arrow-left" size={28} color={AuthUI.colors.dark} />
                        </TouchableOpacity>
                        <Text style={styles.subtitle}>MY ACTIVITY</Text>
                        <Text style={styles.title}>Order <Text style={{color: theme.primary}}>History</Text></Text>

                        {lastOrder && !searchQuery && activeFilter === 'All' && (
                            <TouchableOpacity style={styles.repeatHero} onPress={() => handleQuickReorder(lastOrder)} activeOpacity={0.9}>
                                <View style={styles.repeatContent}>
                                    <View style={styles.repeatLabelContainer}>
                                        <MaterialCommunityIcons name="history" size={16} color="#FFF" />
                                        <Text style={styles.repeatLabel}>REPEAT LAST ORDER</Text>
                                    </View>
                                    <Text style={styles.repeatResName} numberOfLines={1}>{lastOrder.restaurants.name}</Text>
                                    <Text style={styles.repeatSub}>{lastOrder.order_items.length} items • {formatNaira(lastOrder.total_amount)}</Text>
                                </View>
                                <View style={styles.repeatAction}><Feather name="refresh-cw" size={20} color="#FFF" /></View>
                            </TouchableOpacity>
                        )}

                        {orders.length > 0 && (
                            <View style={styles.searchContainer}>
                                <Feather name="search" size={18} color="#BDC3C7" style={{marginRight: 10}} />
                                <TextInput
                                    placeholder="Search restaurant..."
                                    style={styles.searchInput}
                                    value={searchQuery}
                                    onChangeText={setSearchQuery}
                                    placeholderTextColor="#BDC3C7"
                                />
                            </View>
                        )}
                    </View>
                }
                renderItem={({ item }) => {
                    const isDelivered = item.status === 'delivered';
                    return (
                        <TouchableOpacity style={styles.orderCard} activeOpacity={0.9} onPress={() => router.push(`/order-details/${item.id}`)}>
                            <View style={[styles.resIconBox, { backgroundColor: isDelivered ? '#E8F6EF' : '#F9FAFB' }]}>
                                <MaterialCommunityIcons name="silverware-fork-knife" size={22} color={isDelivered ? '#27AE60' : '#95A5A6'} />
                            </View>
                            <View style={styles.orderMain}>
                                <View style={styles.rowBetween}>
                                    <View style={{flex: 1}}>
                                        <Text style={styles.resName} numberOfLines={1}>{item.restaurants?.name}</Text>
                                        <Text style={styles.metaText}>{item.order_items?.length} Items • {new Date(item.created_at).toLocaleDateString()}</Text>
                                    </View>
                                    <View style={{alignItems: 'flex-end'}}>
                                        <Text style={styles.priceText}>{formatNaira(item.total_amount)}</Text>
                                    </View>
                                </View>

                                <View style={styles.cardFooter}>
                                    <View style={styles.footerLeft}>
                                        <View style={[styles.statusPill, { backgroundColor: isDelivered ? '#E8F6EF' : '#FFF5EB' }]}>
                                            <Text style={[styles.statusText, { color: isDelivered ? '#27AE60' : '#E67E22' }]}>{item.status.replace(/_/g, ' ')}</Text>
                                        </View>
                                        <TouchableOpacity style={styles.reorderBtn} onPress={() => handleQuickReorder(item)}>
                                            <Feather name="refresh-cw" size={12} color="#E67E22" style={{marginRight: 5}} />
                                            <Text style={styles.reorderBtnText}>Reorder</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.footerRight}>
                                        <Feather name="chevron-right" size={22} color="#2C3E50" strokeWidth={3} />
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { paddingHorizontal: 20, paddingBottom: 40 },
    header: { marginTop: 10, marginBottom: 15 },
    backBtn: { width: 40, height: 40, marginLeft: -10, justifyContent: 'center', marginBottom: 5 },
    subtitle: { fontSize: 10, fontWeight: '800', color: '#BDC3C7', letterSpacing: 1.5 },
    title: { fontSize: 28, fontWeight: '700', color: '#2C3E50', marginBottom: 20 },
    repeatHero: { backgroundColor: '#2C3E50', borderRadius: 16, padding: 18, marginBottom: 20, flexDirection: 'row', alignItems: 'center' },
    repeatContent: { flex: 1 },
    repeatLabelContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    repeatLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 9, fontWeight: '800', marginLeft: 6, letterSpacing: 1 },
    repeatResName: { color: '#FFF', fontSize: 17, fontWeight: '700', paddingBottom: 4 },
    repeatSub: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
    repeatAction: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E67E22', justifyContent: 'center', alignItems: 'center' },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', paddingHorizontal: 15, borderRadius: 12, height: 46, marginBottom: 12 },
    searchInput: { flex: 1, fontSize: 14, color: '#2C3E50', fontWeight: '500' },
    orderCard: { flexDirection: 'row', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
    resIconBox: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    orderMain: { flex: 1 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    resName: { fontSize: 15, fontWeight: '700', color: '#2C3E50' },
    priceText: { fontSize: 14, fontWeight: '700' },
    metaText: { fontSize: 11, color: '#95A5A6', marginTop: 2 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, alignItems: 'center' },
    footerLeft: { flexDirection: 'row', alignItems: 'center' },
    footerRight: { paddingLeft: 10 },
    statusPill: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, marginRight: 10 },
    statusText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
    reorderBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#FFF5EB', borderRadius: 8 },
    reorderBtnText: { fontSize: 11, fontWeight: '700', color: '#E67E22' },
});