import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, Linking, TouchableOpacity, Animated } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { supabase } from '@/supabase';
import { Ionicons, Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '@/context/CartContext';
import { useOrderTracking } from '@/context/OrderTrackingContext';
import ConfettiCannon from 'react-native-confetti-cannon';
import * as Haptics from 'expo-haptics';
import {AuthUI} from "@/constants/AuthStyles";

export default function OrderDetailsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { addToCart } = useCart();
    const { activeOrders } = useOrderTracking();

    const [order, setOrder] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);
    const [explosion, setExplosion] = useState(false);
    const [toastMsg, setToastMsg] = useState<string | null>(null);

    const pulseAnim = useRef(new Animated.Value(1)).current;
    const toastAnim = useRef(new Animated.Value(-100)).current;

    const SUPPORT_PHONE = "2348000000000";
    const HARDCODED_DELIVERY = 50000;
    const HARDCODED_SERVICE = 20000;

    const formatNaira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;

    // Heartbeat Animation
    useEffect(() => {
        const heartbeat = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.2, duration: 800, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            ])
        );
        heartbeat.start();
        return () => heartbeat.stop();
    }, []);

    // Effect to handle data fetching and sync with Context
    useEffect(() => {
        fetchOrderDetails();
    }, [id]);

    useEffect(() => {
        const currentInContext = activeOrders.find(o => o.id === id);
        if (currentInContext && order && currentInContext.status !== order.status) {
            fetchOrderDetails();
        }
    }, [activeOrders]);

    async function fetchOrderDetails() {
        try {
            const { data, error } = await supabase
                .from('orders')
                .select(`
                    id, total_amount, status, created_at, restaurant_id,
                    restaurants (name, landmark, profiles:owner_id (phone_number)), 
                    order_items (id, quantity, unit_price_in_kobo, menu_items (name))
                `)
                .eq('id', id)
                .single();

            if (!error) setOrder(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    const handleCall = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const phone = order?.restaurants?.profiles?.phone_number;
        if (phone) Linking.openURL(`tel:${phone}`);
    };

    const handleReorder = () => {
        if (!order) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setExplosion(true);
        order.order_items.forEach((item: any) => {
            addToCart({
                id: item.menu_item_id || item.id,
                name: item.menu_items.name,
                price_in_kobo: item.unit_price_in_kobo,
                restaurant_id: order.restaurant_id,
                restaurant_name: order.restaurants.name,
                quantity: item.quantity
            });
        });
        setTimeout(() => { setExplosion(false); router.push('/cart'); }, 1500);
    };

    const STEPS = [
        { key: 'pending', label: 'Order Received' },
        { key: 'preparing', label: 'Kitchen is Cooking' },
        { key: 'ready', label: 'Packaged & Ready' },
        { key: 'out_for_delivery', label: 'Out for Delivery' },
        { key: 'delivered', label: 'Delivered' },
    ];

    const currentStep = STEPS.findIndex(s => s.key === order?.status?.toLowerCase()) || 0;
    const isDelivered = order?.status?.toLowerCase() === 'delivered';
    const subtotal = (order?.total_amount || 0) - HARDCODED_DELIVERY - HARDCODED_SERVICE;

    if (loading) return <View style={styles.center}><ActivityIndicator color="#E67E22" size="large" /></View>;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />
            {explosion && <ConfettiCannon count={200} origin={{x: -10, y: 0}} fadeOut={true} />}
            <View style={styles.nav}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Feather name="arrow-left" size={28} color={AuthUI.colors.dark} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Tracking Order</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                <View style={styles.stepperCard}>
                    {STEPS.map((step, index) => {
                        const isCompleted = index <= currentStep;
                        const isCurrent = index === currentStep;
                        return (
                            <View key={step.key} style={styles.stepRow}>
                                <View style={styles.indicatorCol}>
                                    <View style={[styles.dot, isCompleted && styles.dotCompleted, isCurrent && styles.dotCurrent]}>
                                        {isCompleted && <Ionicons name="checkmark" size={12} color="#fff" />}
                                    </View>
                                    {index !== STEPS.length - 1 && <View style={[styles.line, isCompleted && styles.lineCompleted]} />}
                                </View>
                                <View style={styles.stepContent}>
                                    <Text style={[styles.stepLabel, isCompleted && styles.stepLabelActive, isCurrent && { color: '#E67E22' }]}>
                                        {step.label}
                                    </Text>
                                    {isCurrent && (
                                        <View style={styles.liveContainer}>
                                            <Animated.View style={[styles.heartbeat, { transform: [{ scale: pulseAnim }] }]} />
                                            <View style={styles.liveTag}><Text style={styles.liveTagText}>LIVE</Text></View>
                                        </View>
                                    )}
                                </View>
                            </View>
                        );
                    })}
                </View>

                <View style={styles.resCard}>
                    <View style={{flex: 1}}>
                        <Text style={styles.resName}>{order?.restaurants?.name}</Text>
                        <Text style={styles.resSub}>{order?.restaurants?.landmark}</Text>
                    </View>
                    {!isDelivered && (
                        <TouchableOpacity style={styles.callCircle} onPress={handleCall}>
                            <Feather name="phone" size={20} color="#E67E22" />
                        </TouchableOpacity>
                    )}
                </View>

                <View style={styles.summarySection}>
                    <Text style={styles.summaryTitle}>ORDER SUMMARY</Text>
                    {order?.order_items.map((item: any) => (
                        <View key={item.id} style={styles.itemRow}>
                            <Text style={styles.itemText}>{item.quantity}x {item.menu_items?.name}</Text>
                            <Text style={styles.itemPrice}>{formatNaira(item.unit_price_in_kobo * item.quantity)}</Text>
                        </View>
                    ))}
                    <View style={styles.divider} />
                    <View style={styles.feeRow}><Text style={styles.feeLabel}>Subtotal</Text><Text style={styles.feeValue}>{formatNaira(subtotal)}</Text></View>
                    <View style={styles.feeRow}><Text style={styles.feeLabel}>Delivery Fee</Text><Text style={styles.feeValue}>{formatNaira(HARDCODED_DELIVERY)}</Text></View>
                    <View style={styles.feeRow}><Text style={styles.feeLabel}>Service Charge</Text><Text style={styles.feeValue}>{formatNaira(HARDCODED_SERVICE)}</Text></View>
                    <View style={styles.totalRow}><Text style={styles.totalLabel}>Total Paid</Text><Text style={styles.totalValue}>{formatNaira(order?.total_amount || 0)}</Text></View>
                </View>

                {/* --- ACTION BUTTONS --- */}
                <View style={styles.buttonGroup}>
                    <TouchableOpacity
                        style={[styles.actionBtn, styles.secondaryBtn]}
                        onPress={() => router.push('/')}
                    >
                        <Feather name="home" size={18} color="#2C3E50" style={{marginRight: 8}} />
                        <Text style={[styles.actionBtnText, { color: '#2C3E50' }]}>Home</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionBtn, isDelivered ? styles.reorderBtn : styles.primaryBtn, { flex: 2 }]}
                        onPress={isDelivered ? handleReorder : () => router.push('/orders')}
                    >
                        {isDelivered && <Feather name="refresh-cw" size={18} color="#fff" style={{marginRight: 8}} />}
                        <Text style={styles.actionBtnText}>
                            {isDelivered ? "Order Again" : "My Orders"}
                        </Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.supportLink} onPress={() => { Haptics.selectionAsync(); const message = `Order Help #${order?.id?.slice(0, 8)}`; Linking.openURL(`whatsapp://send?phone=${SUPPORT_PHONE}&text=${encodeURIComponent(message)}`); }}>
                    <Text style={styles.supportText}>Need help? Chat with us</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 60 },
    navTitle: { fontSize: 16, fontWeight: '700' },
    scroll: { paddingHorizontal: 25, paddingBottom: 60 },
    stepperCard: { backgroundColor: '#F9FAFB', borderRadius: 20, padding: 25, marginVertical: 20 },
    stepRow: { flexDirection: 'row', height: 50 },
    indicatorCol: { alignItems: 'center', width: 30 },
    dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#E0E0E0', justifyContent: 'center', alignItems: 'center' },
    dotCompleted: { backgroundColor: '#27AE60' },
    dotCurrent: { backgroundColor: '#E67E22', borderWidth: 3, borderColor: '#FFE0C2' },
    line: { width: 2, flex: 1, backgroundColor: '#E0E0E0' },
    lineCompleted: { backgroundColor: '#27AE60' },
    stepContent: { marginLeft: 15, flexDirection: 'row', alignItems: 'center' },
    stepLabel: { fontSize: 14, color: '#BDC3C7', fontWeight: '600' },
    stepLabelActive: { color: '#2C3E50' },
    liveContainer: { flexDirection: 'row', alignItems: 'center', marginLeft: 10 },
    heartbeat: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E67E22', position: 'absolute', left: -4 },
    liveTag: { backgroundColor: '#FFE0C2', paddingHorizontal: 6, borderRadius: 4 },
    liveTagText: { color: '#E67E22', fontSize: 10, fontWeight: '800' },
    resCard: { padding: 20, borderRadius: 15, backgroundColor: '#FFF5EB', marginBottom: 20, flexDirection: 'row', alignItems: 'center' },
    resName: { fontSize: 18, fontWeight: '700' },
    resSub: { fontSize: 13, color: '#95A5A6' },
    callCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    summarySection: { marginBottom: 30 },
    summaryTitle: { fontSize: 11, fontWeight: '800', color: '#BDC3C7', marginBottom: 15, letterSpacing: 1 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    itemText: { fontSize: 14, color: '#2C3E50' },
    itemPrice: { fontSize: 14, fontWeight: '600' },
    divider: { height: 1, backgroundColor: '#F2F4F5', marginVertical: 15 },
    feeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    feeLabel: { fontSize: 13, color: '#95A5A6' },
    feeValue: { fontSize: 13, color: '#2C3E50', fontWeight: '500' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
    totalLabel: { fontSize: 16, fontWeight: '700' },
    totalValue: { fontSize: 18, fontWeight: '800', color: '#27AE60' },

    buttonGroup: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    actionBtn: { height: 55, borderRadius: 15, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', flex: 1 },
    primaryBtn: { backgroundColor: '#2C3E50' },
    secondaryBtn: { backgroundColor: '#F2F4F5' },
    reorderBtn: { backgroundColor: '#E67E22' },
    actionBtnText: { color: '#fff', fontWeight: '700' },

    supportLink: { marginTop: 30, alignItems: 'center' },
    supportText: { fontSize: 13, color: '#27AE60', fontWeight: '700' }
});