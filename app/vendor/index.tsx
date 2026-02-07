'use client';
import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, ScrollView, Animated, Alert, Switch } from 'react-native';
import { supabase } from '@/supabase';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from "@/context/UserContext";
import { useFocusEffect } from '@react-navigation/native';

const getVendorProgress = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'pending') return 0.1;
    if (s === 'paid') return 0.2;
    if (s === 'accepted') return 0.3;
    if (s === 'preparing') return 0.5;
    if (s === 'ready') return 0.7;
    if (s === 'out_for_delivery') return 0.9;
    if (s === 'delivered') return 1;
    return 0.05;
};

export default function VendorDashboard() {
    const { profile, loading: userLoading, logout } = useUser();
    const [isOnline, setIsOnline] = useState(false);
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [vendorInfo, setVendorInfo] = useState<any>(null);
    const [stats, setStats] = useState({ totalSales: 0, orderCount: 0 });
    const router = useRouter();

    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Refresh when screen comes into focus (e.g., back from Details)
    useFocusEffect(
        React.useCallback(() => {
            if (vendorInfo?.id) fetchOrders(vendorInfo.id);
        }, [vendorInfo?.id])
    );

    useEffect(() => {
        if (profile?.id) initDashboard();

        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.15, duration: 1000, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
            ])
        ).start();
    }, [profile?.id]);

    async function initDashboard() {
        if (!profile?.id) return;
        setLoading(true);
        try {
            const { data: restaurant } = await supabase
                .from('restaurants')
                .select('id, name, is_online, landmark')
                .eq('owner_id', profile.id)
                .maybeSingle();

            if (restaurant) {
                setVendorInfo(restaurant);
                setIsOnline(restaurant.is_online || false);
                await fetchOrders(restaurant.id);

                const subscription = supabase
                    .channel(`vendor_orders_${restaurant.id}`)
                    .on('postgres_changes', {
                        event: '*',
                        schema: 'public',
                        table: 'orders',
                        filter: `restaurant_id=eq.${restaurant.id}`
                    }, () => fetchOrders(restaurant.id))
                    .subscribe();

                return () => supabase.removeChannel(subscription);
            }
        } finally {
            setLoading(false);
        }
    }

    async function fetchOrders(resId: string) {
        const { data } = await supabase
            .from('orders')
            .select('*')
            .eq('restaurant_id', resId)
            .order('created_at', { ascending: false });

        if (data) {
            setOrders(data);
            const totalKobo = data.filter(o => o.status === 'delivered').reduce((sum, o) => sum + (o.total_amount || 0), 0);
            setStats({ totalSales: totalKobo / 100, orderCount: data.length });
        }
    }

    const toggleStoreStatus = async () => {
        const newStatus = !isOnline;
        setIsOnline(newStatus);
        const { error } = await supabase.from('restaurants').update({ is_online: newStatus }).eq('id', vendorInfo.id);
        if (error) {
            setIsOnline(!newStatus);
            Alert.alert("Error", "Update failed");
        }
    };

    const formatNaira = (amt: number) => `₦${amt.toLocaleString()}`;

    if (userLoading || loading) {
        return <View style={styles.loadingContainer}><ActivityIndicator size="small" color="#E67E22" /></View>;
    }

    const activeOrders = orders.filter(o => !['delivered', 'cancelled'].includes(o.status));

    return (
        <SafeAreaView style={styles.mainContainer} edges={['top']}>
            <View style={styles.header}>
                <View style={styles.signageBadge}>
                    <View style={styles.orangeIconWrap}>
                        <MaterialCommunityIcons name="storefront" size={18} color="#E67E22" />
                    </View>
                    <View style={{ marginLeft: 10 }}>
                        <Text style={styles.vendorLabel}>RESTAURANT</Text>
                        <Text style={styles.vendorName} numberOfLines={1}>{vendorInfo?.name || "Store"}</Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                    <Ionicons name="power-outline" size={24} color="#E74C3C" />
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <TouchableOpacity activeOpacity={0.9} onPress={toggleStoreStatus} style={[styles.statusCard, isOnline ? styles.statusCardOnline : styles.statusCardOffline]}>
                    <View style={styles.statusContent}>
                        <View style={[styles.statusIconCircle, { backgroundColor: isOnline ? '#fff' : '#FADBD8' }]}>
                            <MaterialCommunityIcons name={isOnline ? "flash" : "power-sleep"} size={24} color={isOnline ? "#27AE60" : "#E74C3C"} />
                        </View>
                        <View style={{ marginLeft: 15 }}>
                            <Text style={[styles.statusMainText, { color: isOnline ? '#fff' : '#922B21' }]}>{isOnline ? "WE ARE OPEN" : "WE ARE CLOSED"}</Text>
                            <Text style={[styles.statusSubText, { color: isOnline ? '#E8F5E9' : '#C0392B' }]}>{isOnline ? "Receiving new orders" : "Switch on to take orders"}</Text>
                        </View>
                    </View>
                    <Switch trackColor={{ false: "#D5DBDB", true: "#A9DFBF" }} thumbColor="#fff" onValueChange={toggleStoreStatus} value={isOnline} />
                </TouchableOpacity>

                <View style={styles.statsContainer}>
                    <View style={styles.statBox}>
                        <Text style={styles.statLabel}>TOTAL EARNINGS</Text>
                        <Text style={styles.statValue}>{formatNaira(stats.totalSales)}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.statBox}>
                        <Text style={styles.statLabel}>TOTAL ORDERS</Text>
                        <Text style={styles.statValue}>{stats.orderCount}</Text>
                    </View>
                </View>

                <View style={styles.activeOrdersSection}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={styles.sectionSmallTitle}>ACTIVE QUEUE ({activeOrders.length})</Text>
                            <Animated.View style={[styles.liveDot, { transform: [{ scale: pulseAnim }], backgroundColor: isOnline ? '#27AE60' : '#BDC3C7' }]} />
                        </View>
                        {activeOrders.length > 0 && <Text style={styles.viewAll}>Live</Text>}
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={265} decelerationRate="fast" contentContainerStyle={{ paddingLeft: 20 }}>
                        {activeOrders.map((order) => (
                            <TouchableOpacity key={order.id} style={styles.orderCard} onPress={() => router.push(`/vendor/order/${order.id}`)}>
                                <View style={styles.cardTop}>
                                    <View style={styles.iconContainer}>
                                        <MaterialCommunityIcons name="chef-hat" size={22} color="#E67E22" />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.orderIdText}>Order #{order.id.slice(-4)}</Text>
                                        <Text style={styles.orderStatusText}>{order.status.replace(/_/g, ' ').toUpperCase()}</Text>
                                    </View>
                                </View>
                                <View style={styles.progressBg}>
                                    <View style={[styles.progressFill, { width: `${getVendorProgress(order.status) * 100}%` }]} />
                                </View>
                            </TouchableOpacity>
                        ))}
                        {activeOrders.length === 0 && (
                            <View style={styles.emptyCard}>
                                <Text style={styles.emptyText}>Waiting for new orders...</Text>
                            </View>
                        )}
                    </ScrollView>
                </View>

                <Text style={styles.listHeader}>Recent History</Text>
                {orders.length === 0 ? (
                    <View style={styles.gracefulEmptyState}>
                        <View style={styles.emptyIconCircle}><MaterialCommunityIcons name="silverware-clean" size={32} color="#D5DBDB" /></View>
                        <Text style={styles.gracefulTitle}>The kitchen is quiet</Text>
                        <Text style={styles.gracefulSub}>No orders recorded. When orders arrive, they'll appear here.</Text>
                    </View>
                ) : (
                    orders.map((item) => (
                        <TouchableOpacity key={item.id} style={styles.miniCard} onPress={() => router.push(`/vendor/order/${item.id}`)}>
                            <View style={styles.imageLeft}>
                                <MaterialCommunityIcons
                                    name={item.status === 'delivered' ? "check-circle" : item.status === 'cancelled' ? "close-circle" : "clock-outline"}
                                    size={26}
                                    color={item.status === 'delivered' ? "#27AE60" : item.status === 'cancelled' ? "#E74C3C" : "#BDC3C7"}
                                />
                            </View>
                            <View style={styles.contentRight}>
                                <View style={styles.cardHeader}>
                                    <Text style={styles.resName}>{formatNaira(item.total_amount / 100)}</Text>
                                    <Text style={styles.resRating}>{new Date(item.created_at).toLocaleDateString()}</Text>
                                </View>
                                <Text style={styles.resType}>Status: {item.status.replace(/_/g, ' ')}</Text>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: '#fff' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
    signageBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF5EB', padding: 8, paddingRight: 15, borderRadius: 12 },
    orangeIconWrap: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
    vendorLabel: { fontSize: 7, fontWeight: '900', color: '#E67E22', letterSpacing: 1 },
    vendorName: { fontSize: 13, color: '#2C3E50', fontWeight: '800' },
    logoutBtn: { padding: 8 },
    statusCard: { marginHorizontal: 20, padding: 18, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 10, elevation: 4, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10 },
    statusCardOnline: { backgroundColor: '#27AE60' },
    statusCardOffline: { backgroundColor: '#FDEDEC', borderWidth: 1, borderColor: '#FADBD8' },
    statusContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    statusIconCircle: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
    statusMainText: { fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
    statusSubText: { fontSize: 10, fontWeight: '600', marginTop: 1 },
    statsContainer: { flexDirection: 'row', marginHorizontal: 20, backgroundColor: '#1C1C1E', borderRadius: 24, padding: 25, marginVertical: 15 },
    statBox: { flex: 1, alignItems: 'center' },
    statLabel: { color: '#BDC3C7', fontSize: 9, fontWeight: '800', marginBottom: 6 },
    statValue: { color: '#fff', fontSize: 18, fontWeight: '900' },
    divider: { width: 1, height: '100%', backgroundColor: '#3A3A3C' },
    activeOrdersSection: { marginBottom: 30 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 15, alignItems: 'center' },
    sectionSmallTitle: { fontSize: 10, fontWeight: '900', color: '#BDC3C7', letterSpacing: 1, marginRight: 8 },
    liveDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 5 },
    viewAll: { fontSize: 10, fontWeight: '800', color: '#E67E22', backgroundColor: '#FFF5EB', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    orderCard: { backgroundColor: '#fff', padding: 16, borderRadius: 22, borderWidth: 1, borderColor: '#F2F4F5', width: 250, marginRight: 15, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
    emptyCard: { width: 250, padding: 20, borderRadius: 22, borderStyle: 'dashed', borderWidth: 1, borderColor: '#BDC3C7', justifyContent: 'center', alignItems: 'center' },
    cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    iconContainer: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center' },
    orderIdText: { fontSize: 14, fontWeight: '700', color: '#2C3E50' },
    orderStatusText: { fontSize: 10, fontWeight: '900', color: '#E67E22' },
    progressBg: { height: 6, backgroundColor: '#F2F4F5', borderRadius: 3, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: '#E67E22' },
    listHeader: { fontSize: 18, fontWeight: '800', marginHorizontal: 20, marginBottom: 15, color: '#2C3E50' },
    miniCard: { flexDirection: 'row', paddingVertical: 18, marginHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
    imageLeft: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center' },
    contentRight: { flex: 1, marginLeft: 16, justifyContent: 'center' },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
    resName: { fontSize: 15, fontWeight: '800', color: '#2C3E50' },
    resRating: { fontSize: 11, color: '#95A5A6', fontWeight: '600' },
    resType: { fontSize: 12, color: '#95A5A6', marginTop: 2 },
    emptyText: { color: '#BDC3C7', fontSize: 12, fontWeight: '700' },
    gracefulEmptyState: { alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 10 },
    emptyIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    gracefulTitle: { fontSize: 18, fontWeight: '800', color: '#2C3E50', marginBottom: 8 },
    gracefulSub: { fontSize: 13, color: '#95A5A6', textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 }
});