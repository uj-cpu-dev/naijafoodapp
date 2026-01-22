import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, TouchableOpacity, Pressable } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/supabase';
import { Feather } from '@expo/vector-icons';
import { useCart } from "@/context/CartContext";
import { Colors } from '@/constants/theme';
import {AuthUI} from "@/constants/AuthStyles";
import EmptyState from '@/components/EmptyState';

interface MenuItem {
    id: string;
    name: string;
    description: string;
    price_in_kobo: number;
    category: string;
}

export default function RestaurantMenu() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { addToCart, items } = useCart();
    const [menu, setMenu] = useState<MenuItem[]>([]);
    const [restaurantName, setRestaurantName] = useState('Restaurant');
    const [loading, setLoading] = useState(true);

    const theme = Colors.light;

    useEffect(() => {
        async function fetchMenuData() {
            setLoading(true);
            const { data: restData } = await supabase.from('restaurants').select('name').eq('id', id).single();
            if (restData) setRestaurantName(restData.name);

            const { data: menuData } = await supabase.from('menu_items').select('*').eq('restaurant_id', id).eq('is_available', true);
            if (menuData) setMenu(menuData as MenuItem[]);
            setLoading(false);
        }
        fetchMenuData();
    }, [id]);

    const renderPrice = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;
    const totalQty = items.reduce((acc, item) => acc + item.quantity, 0);

    if (loading) return (
        <View style={styles.center}>
            <ActivityIndicator size="small" color={theme.primary} />
        </View>
    );

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.card }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* --- MINIMALIST HEADER --- */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Feather name="arrow-left" size={28} color={AuthUI.colors.dark} />
                </TouchableOpacity>

                <View style={styles.titleContainer}>
                    <Text style={[styles.headerTitle, { color: '#2C3E50' }]} numberOfLines={1}>
                        {restaurantName}
                    </Text>
                    <View style={styles.statusRow}>
                        <View style={styles.onlineDot} />
                        <Text style={styles.statusText}>Accepting Orders</Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.navBtn} onPress={() => router.push('/cart')}>
                    <Feather name="shopping-bag" size={22} color={theme.text} />
                    {totalQty > 0 && (
                        <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                            <Text style={styles.badgeText}>{totalQty}</Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>

            <FlatList
                data={menu}
                keyExtractor={(item) => item.id}
                contentContainerStyle={[styles.list, menu.length === 0 && { flex: 1 }]}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.menuItem}
                        activeOpacity={0.7}
                        onPress={() => addToCart({ ...item, restaurant_id: id as string, restaurant_name: restaurantName })}
                    >
                        {/* Item Details */}
                        <View style={styles.itemInfo}>
                            <Text style={[styles.itemName, { color: '#2C3E50' }]}>{item.name}</Text>
                            <Text style={[styles.itemDesc, { color: theme.muted }]} numberOfLines={2}>
                                {item.description || "Freshly prepared with authentic ingredients."}
                            </Text>
                            <Text style={[styles.itemPrice, { color: theme.secondary }]}>
                                {renderPrice(item.price_in_kobo)}
                            </Text>
                        </View>

                        {/* Visual Add Button */}
                        <TouchableOpacity
                            style={[styles.addButton, { backgroundColor: theme.primary }]}
                            activeOpacity={0.7}
                            onPress={() => addToCart({ ...item, restaurant_id: id as string, restaurant_name: restaurantName })}
                        >
                            <Feather name="plus" size={22} color="#fff" />
                        </TouchableOpacity>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <EmptyState
                        icon="silverware-clean"
                        title="Menu is empty"
                        description={`${restaurantName} hasn't added any items to their menu yet. Please check back soon!`}
                        buttonText="Go Back"
                        onPress={() => router.back()}
                    />
                }
            />

            {/* --- FLOATING CART SNACKBAR --- */}
            {/*{totalQty > 0 && (
                <Pressable
                    style={[styles.floatingCart, { backgroundColor: theme.primary }]}
                    onPress={() => router.push('/cart')}
                >
                    <View style={styles.cartInfo}>
                        <View style={styles.cartCountCircle}>
                            <Text style={[styles.cartCountText, { color: theme.primary }]}>{totalQty}</Text>
                        </View>
                        <Text style={styles.viewCartText}>View your basket</Text>
                    </View>
                    <Feather name="arrow-right" size={20} color="#fff" />
                </Pressable>
            )}*/}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Header Styling
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F9FAFB'
    },
    titleContainer: { flex: 1, alignItems: 'center' },
    headerTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.5 },
    statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
    onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#27AE60', marginRight: 5 },
    statusText: { fontSize: 11, fontWeight: '600', color: '#95A5A6', textTransform: 'uppercase', letterSpacing: 0.5 },

    navBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
    badge: {
        position: 'absolute',
        top: 8,
        right: 8,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#fff'
    },
    badgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },

    // List Styling
    list: { paddingHorizontal: 20, paddingBottom: 100 },
    menuItem: {
        flexDirection: 'row',
        paddingVertical: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F9FAFB',
        alignItems: 'center'
    },
    itemInfo: { flex: 1, marginRight: 20 },
    itemName: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
    itemDesc: { fontSize: 13, lineHeight: 18, marginBottom: 10 },
    itemPrice: { fontSize: 15, fontWeight: '800' },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#E67E22',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 3
    },

    // Floating Cart Snackbar
    floatingCart: {
        position: 'absolute',
        bottom: 30,
        left: 20,
        right: 20,
        height: 60,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        elevation: 5,
        shadowColor: '#E67E22',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
    },
    cartInfo: { flexDirection: 'row', alignItems: 'center' },
    cartCountCircle: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12
    },
    cartCountText: { fontSize: 14, fontWeight: '900' },
    viewCartText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});