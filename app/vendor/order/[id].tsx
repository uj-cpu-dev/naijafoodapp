'use client';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, ScrollView, Alert, StatusBar, Linking, Image } from 'react-native';
import { supabase } from '@/supabase';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOrderTracking } from '@/context/OrderTrackingContext';
import { useUser } from '@/context/UserContext'; // Import the useUser hook
import * as Haptics from 'expo-haptics';

export default function VendorOrderDetails() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { getUserById } = useUser(); // Access the utility function

    const { activeOrders, fetchActiveOrders } = useOrderTracking();

    const [order, setOrder] = useState<any>(null);
    const [riderInfo, setRiderInfo] = useState<any>(null); // State for the fetched rider
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        if (id) fetchOrderDetails();
    }, [id]);

    useEffect(() => {
        const orderInContext = activeOrders.find(o => o.id === id);
        if (orderInContext && order && orderInContext.status !== order.status) {
            setOrder((prev: any) => ({ ...prev, status: orderInContext.status }));
        }
    }, [activeOrders]);

    // Secondary effect to fetch rider profile whenever rider_id changes
    useEffect(() => {
        if (order?.rider_id) {
            fetchRiderProfile(order.rider_id);
        } else {
            setRiderInfo(null);
        }
    }, [order?.rider_id]);

    const fetchOrderDetails = async () => {
        if (!id) return;
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('orders')
                .select(`
                    *,
                    order_items ( id, quantity, unit_price_in_kobo, menu_items ( name ) )
                `)
                .eq('id', id)
                .single();

            if (error) throw error;
            if (data) setOrder(data);
        } catch (error) {
            console.error("Fetch Error:", error);
            Alert.alert("Error", "Could not load order details");
        } finally {
            setLoading(false);
        }
    };

    const fetchRiderProfile = async (riderId: string) => {
        const profile = await getUserById(riderId);
        // Only set the info if the profile exists and the role is explicitly 'rider'
        if (profile && profile.role === 'rider') {
            setRiderInfo(profile);
        } else {
            console.warn("ID found but user is not a rider or profile missing");
            setRiderInfo(null);
        }
    };

    const updateStatus = async (newStatus: string, reason: string | null = null) => {
        setUpdating(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        try {
            const updatePayload: any = { status: newStatus };
            if (reason) updatePayload.cancellation_reason = reason;

            const { error } = await supabase
                .from('orders')
                .update(updatePayload)
                .eq('id', id);

            if (error) throw error;

            setOrder((prev: any) => ({
                ...prev,
                status: newStatus,
                cancellation_reason: reason || prev.cancellation_reason
            }));

            if (fetchActiveOrders) {
                await fetchActiveOrders();
            }
        } catch (error: any) {
            console.error("Update Error:", error);
            Alert.alert("Update Failed", error.message || "Could not update status");
        } finally {
            setUpdating(false);
        }
    };

    const handleCallRider = () => {
        const riderPhone = riderInfo?.phone_number || "08000000000";
        Linking.openURL(`tel:${riderPhone}`);
    };

    const handleReject = () => {
        Alert.alert(
            "Reject Order",
            "Are you sure you want to reject this order? Please select a reason:",
            [
                { text: "Too Busy", onPress: () => updateStatus('cancelled', 'Kitchen is currently too busy') },
                { text: "Out of Stock", onPress: () => updateStatus('cancelled', 'Items in this order are out of stock') },
                { text: "Closing Soon", onPress: () => updateStatus('cancelled', 'Store is closing') },
                { text: "Cancel", style: "cancel" }
            ]
        );
    };

    const handleCancel = () => {
        Alert.alert(
            "Cancel Order",
            "Select a reason for cancellation:",
            [
                { text: "Out of Stock", onPress: () => updateStatus('cancelled', 'Items out of stock') },
                { text: "Kitchen Busy", onPress: () => updateStatus('cancelled', 'Kitchen is too busy') },
                { text: "Closing Soon", onPress: () => updateStatus('cancelled', 'Store is closing') },
                { text: "Dismiss", style: "cancel" }
            ]
        );
    };

    const getPreviousStatus = (currentStatus: string) => {
        switch (currentStatus) {
            case 'accepted': return 'pending';
            case 'preparing': return 'accepted';
            case 'ready': return 'preparing';
            case 'out_for_delivery': return 'ready';
            default: return null;
        }
    };

    const calculatePrepTime = (items: any[]) => {
        if (!items || items.length === 0) return "10-15";
        const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
        const min = 10 + (totalItems - 1) * 3;
        const max = min + 7;
        return `${min}-${max}`;
    };

    const isOverdue = (createdAt: string) => {
        const orderTime = new Date(createdAt).getTime();
        const now = new Date().getTime();
        const diffInMinutes = (now - orderTime) / 1000 / 60;
        return diffInMinutes > 20;
    };

    const formatNaira = (amt: number) => `₦${(amt / 100).toLocaleString()}`;
    const formatTime = (dateStr: string) => {
        if (!dateStr) return '--:--';
        return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusStyle = (status: string) => {
        const s = status?.toLowerCase();
        switch (s) {
            case 'pending': return { color: '#F39C12', bg: '#FFF5EB' };
            case 'accepted': return { color: '#16A085', bg: '#E8F8F5' };
            case 'preparing': return { color: '#3498DB', bg: '#EBF5FB' };
            case 'ready': return { color: '#27AE60', bg: '#E8F5E9' };
            case 'out_for_delivery': return { color: '#E67E22', bg: '#FFF5EB' };
            case 'delivered': return { color: '#27AE60', bg: '#E8F5E9' };
            case 'cancelled': return { color: '#E74C3C', bg: '#FDEDEC' };
            default: return { color: '#8E44AD', bg: '#F4ECF7' };
        }
    };

    if (loading) return (
        <SafeAreaView style={[styles.container, styles.center]}>
            <ActivityIndicator size="small" color="#E67E22" />
        </SafeAreaView>
    );

    if (!order) return null;

    const statusStyle = getStatusStyle(order.status);
    const overdue = isOverdue(order.created_at) && !['delivered', 'cancelled', 'out_for_delivery'].includes(order.status);
    const previousStatus = getPreviousStatus(order.status);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar barStyle="dark-content" />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Feather name="arrow-left" size={22} color="#1C1C1E" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Order Summary</Text>
                    <Text style={styles.orderId}>#{order.id?.slice(-6).toUpperCase()}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: statusStyle.color }]}>
                        {order.status?.replace(/_/g, ' ').toUpperCase()}
                    </Text>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* Revenue Card */}
                <View style={styles.revenueCard}>
                    <View style={styles.revInfo}>
                        <Text style={styles.revLabel}>ORDER VALUE</Text>
                        <Text style={styles.revValue}>{formatNaira(order.total_amount)}</Text>
                    </View>
                    <View style={styles.revIconBox}>
                        <MaterialCommunityIcons name="wallet-outline" size={24} color="#fff" />
                    </View>
                </View>

                {/* Workflow Timeline */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionSmallTitle}>WORKFLOW PROGRESS</Text>
                    <View style={styles.timelineBox}>
                        <TimelinePoint label="Placed" time={formatTime(order.created_at)} active={true} isLast={false} />
                        <TimelinePoint
                            label="Cooking"
                            time={['preparing', 'ready', 'out_for_delivery', 'delivered'].includes(order.status) ? "Active" : "--:--"}
                            active={['preparing', 'ready', 'out_for_delivery', 'delivered'].includes(order.status)}
                            isLast={false}
                        />
                        <TimelinePoint
                            label="Pickup"
                            time={['ready', 'out_for_delivery', 'delivered'].includes(order.status) ? "Ready" : "--:--"}
                            active={['ready', 'out_for_delivery', 'delivered'].includes(order.status)}
                            isLast={true}
                        />
                    </View>
                </View>

                {/* RIDER INFORMATION SECTION - UPDATED WITH TRACKER */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionSmallTitle}>RIDER ASSIGNMENT</Text>
                    <View style={styles.riderCard}>
                        {order.rider_id && riderInfo ? (
                            <View>
                                <View style={styles.riderInfoRow}>
                                    <View style={styles.riderAvatarContainer}>
                                        {riderInfo.avatar_url ? (
                                            <Image source={{ uri: riderInfo.avatar_url }} style={styles.riderAvatar} />
                                        ) : (
                                            <View style={styles.riderAvatarPlaceholder}>
                                                <Feather name="user" size={20} color="#95A5A6" />
                                            </View>
                                        )}
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 15 }}>
                                        <Text style={styles.riderName}>{riderInfo.full_name}</Text>
                                        <View style={styles.distanceBadge}>
                                            <MaterialCommunityIcons name="map-marker-distance" size={12} color="#27AE60" />
                                            <Text style={styles.distanceText}>0.8 km away • 4 mins</Text>
                                        </View>
                                    </View>
                                    <TouchableOpacity style={styles.riderCallCircle} onPress={handleCallRider}>
                                        <Feather name="phone" size={18} color="#fff" />
                                    </TouchableOpacity>
                                </View>

                                {/* Logistic Tracker Bar */}
                                <View style={styles.distanceTrack}>
                                    <View style={[styles.distanceFill, { width: '70%' }]} />
                                    <MaterialCommunityIcons
                                        name="moped"
                                        size={20}
                                        color="#E67E22"
                                        style={{ position: 'absolute', left: '65%', top: -8 }}
                                    />
                                </View>
                                <Text style={styles.logisticsHint}>Rider is heading to your kitchen</Text>
                            </View>
                        ) : (
                            <View style={styles.riderSearchingRow}>
                                <ActivityIndicator size="small" color="#E67E22" />
                                <View style={{ marginLeft: 15 }}>
                                    <Text style={styles.searchingText}>Finding a rider nearby...</Text>
                                    <Text style={styles.searchingSubText}>Broadcasting to couriers</Text>
                                </View>
                            </View>
                        )}
                    </View>
                </View>

                {/* KITCHEN TICKET */}
                <View style={styles.sectionContainer}>
                    <View style={styles.itemsHeader}>
                        <Text style={styles.sectionSmallTitle}>KITCHEN TICKET</Text>
                        <View style={styles.countPill}>
                            <Text style={styles.countPillText}>{order.order_items?.length} ITEMS</Text>
                        </View>
                    </View>

                    <View style={[styles.signageItemsCard, overdue && { borderColor: '#E74C3C', borderWidth: 2 }]}>
                        <View style={styles.prepTimeRow}>
                            <View style={styles.prepBadge}>
                                <Feather name="clock" size={12} color="#D35400" />
                                <Text style={styles.prepTimeText}>Est. Prep: {calculatePrepTime(order.order_items)} mins</Text>
                            </View>
                            {overdue ? (
                                <View style={styles.overdueBadge}>
                                    <MaterialCommunityIcons name="alert-decagram" size={10} color="#fff" />
                                    <Text style={styles.overdueText}>OVERDUE</Text>
                                </View>
                            ) : (
                                order.status === 'pending' && (
                                    <View style={styles.priorityBadge}>
                                        <Text style={styles.priorityText}>NEW ORDER</Text>
                                    </View>
                                )
                            )}
                        </View>

                        {order.order_items?.map((item: any, index: number) => (
                            <View key={item.id} style={[styles.itemRow, index !== 0 && styles.itemBorder]}>
                                <View style={styles.qtyBadgeWrap}>
                                    <Text style={styles.qtyText}>{item.quantity}x</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.itemName}>{item.menu_items?.name}</Text>
                                    <Text style={styles.itemPriceSub}>{formatNaira(item.unit_price_in_kobo)} per unit</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Action Section */}
                <View style={styles.actionContainer}>
                    {/* Primary Workflow Buttons */}
                    {order.status === 'pending' && (
                        <View style={{ width: '100%', gap: 12 }}>
                            <TouchableOpacity style={[styles.mainBtn, { backgroundColor: '#27AE60' }]} onPress={() => updateStatus('accepted')} disabled={updating}>
                                {updating ? <ActivityIndicator color="#fff" /> : <Feather name="check-circle" size={20} color="#fff" />}
                                <Text style={[styles.btnText]}>ACCEPT ORDER</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.mainBtn, { backgroundColor: '#FDEDEC', borderWidth: 1, borderColor: '#FACDCD' }]} onPress={handleReject} disabled={updating}>
                                <Feather name="x-circle" size={20} color="#E74C3C" />
                                <Text style={[styles.btnText, { color: '#E74C3C' }]}>REJECT ORDER</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                    {order.status === 'accepted' && (
                        <TouchableOpacity style={[styles.mainBtn, { backgroundColor: '#E67E22' }]} onPress={() => updateStatus('preparing')} disabled={updating}>
                            {updating ? <ActivityIndicator color="#fff" /> : <MaterialCommunityIcons name="fire" size={22} color="#fff" />}
                            <Text style={styles.btnText}>START COOKING</Text>
                        </TouchableOpacity>
                    )}
                    {order.status === 'preparing' && (
                        <TouchableOpacity style={[styles.mainBtn, { backgroundColor: '#3498DB' }]} onPress={() => updateStatus('ready')} disabled={updating}>
                            {updating ? <ActivityIndicator color="#fff" /> : <MaterialCommunityIcons name="check-decagram" size={22} color="#fff" />}
                            <Text style={styles.btnText}>MARK AS READY</Text>
                        </TouchableOpacity>
                    )}
                    {order.status === 'ready' && (
                        <TouchableOpacity style={[styles.mainBtn, { backgroundColor: '#27AE60' }]} onPress={() => updateStatus('out_for_delivery')} disabled={updating}>
                            {updating ? <ActivityIndicator color="#fff" /> : <MaterialCommunityIcons name="moped" size={24} color="#fff" />}
                            <Text style={styles.btnText}>HAND TO RIDER</Text>
                        </TouchableOpacity>
                    )}

                    {/* Final States & Call Rider */}
                    {['out_for_delivery', 'delivered'].includes(order.status) && (
                        <View style={styles.finalActionsContainer}>
                            <View style={styles.dispatchPill}>
                                <Ionicons name="checkmark-circle" size={16} color="#27AE60" />
                                <Text style={styles.dispatchText}>Dispatched to Rider</Text>
                            </View>

                            {order.status === 'out_for_delivery' && (
                                <TouchableOpacity style={styles.callRiderBtn} onPress={handleCallRider}>
                                    <Feather name="phone" size={18} color="#fff" />
                                    <Text style={styles.callRiderText}>Call Rider</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    {/* Cancellation State */}
                    {order.status === 'cancelled' && (
                        <View style={styles.finalStatusRow}>
                            <View style={[styles.dispatchPill, { backgroundColor: '#FDEDEC' }]}>
                                <Feather name="info" size={16} color="#E74C3C" />
                                <Text style={[styles.dispatchText, { color: '#E74C3C' }]}>
                                    {order.cancellation_reason ? `Rejected: ${order.cancellation_reason}` : 'Order Cancelled'}
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* Secondary Actions Row */}
                    <View style={styles.secondaryActionsRow}>
                        {['accepted', 'preparing', 'ready', 'out_for_delivery'].includes(order.status) && !updating && (
                            <TouchableOpacity
                                style={styles.subActionBtn}
                                onPress={() => previousStatus && updateStatus(previousStatus)}
                            >
                                <MaterialCommunityIcons name="arrow-u-left-top" size={16} color="#7F8C8D" />
                                <Text style={styles.subActionText}>Undo Mistake</Text>
                            </TouchableOpacity>
                        )}

                        {['accepted', 'preparing', 'ready'].includes(order.status) && !updating && (
                            <TouchableOpacity style={styles.subActionBtn} onPress={handleCancel}>
                                <Feather name="x-circle" size={14} color="#E74C3C" />
                                <Text style={[styles.subActionText, { color: '#E74C3C' }]}>Cancel Order</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const TimelinePoint = ({ label, time, active, isLast }: any) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
        <View style={styles.timelineVisual}>
            <View style={[styles.dot, { backgroundColor: active ? '#27AE60' : '#D5DBDB' }]} />
            {!isLast && <View style={[styles.line, { backgroundColor: active ? '#27AE60' : '#D5DBDB' }]} />}
        </View>
        <Text style={[styles.timelineLabel, { color: active ? '#1C1C1E' : '#BDC3C7' }]}>{label}</Text>
        <Text style={styles.timelineTime}>{time}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFAFA' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginRight: 15, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
    headerTitle: { fontSize: 18, fontWeight: '900', color: '#1C1C1E' },
    orderId: { fontSize: 13, color: '#95A5A6', fontWeight: '700' },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
    statusBadgeText: { fontSize: 10, fontWeight: '900' },
    scrollContent: { paddingBottom: 40 },
    revenueCard: { marginHorizontal: 20, backgroundColor: '#1C1C1E', borderRadius: 24, padding: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 25 },
    revLabel: { color: '#8E8E93', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
    revValue: { color: '#fff', fontSize: 24, fontWeight: '900', marginTop: 4 },
    revIconBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' },
    revInfo: { flex: 1 },
    sectionContainer: { marginHorizontal: 20, marginBottom: 25 },
    sectionSmallTitle: { fontSize: 11, fontWeight: '900', color: '#BDC3C7', letterSpacing: 1.5, marginBottom: 15 },
    timelineBox: { flexDirection: 'row', backgroundColor: '#fff', padding: 20, borderRadius: 24, borderWidth: 1, borderColor: '#F2F4F5' },
    timelineVisual: { flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center', marginBottom: 8 },
    dot: { width: 12, height: 12, borderRadius: 6, zIndex: 2 },
    line: { height: 2, width: '100%', position: 'absolute', left: '50%' },
    timelineLabel: { fontSize: 12, fontWeight: '800' },
    timelineTime: { fontSize: 10, color: '#BDC3C7', fontWeight: '700', marginTop: 2 },
    itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    countPill: { backgroundColor: '#F2F4F5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    countPillText: { fontSize: 9, fontWeight: '900', color: '#7F8C8D' },
    signageItemsCard: { backgroundColor: '#FFF5EB', borderRadius: 24, paddingVertical: 10, borderWidth: 1, borderColor: '#FFE0C2' },
    prepTimeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 15 },
    prepBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderStyle: 'solid', borderWidth: 1, borderColor: '#FFE0C2' },
    prepTimeText: { fontSize: 11, fontWeight: '800', color: '#D35400', marginLeft: 6 },
    priorityBadge: { backgroundColor: '#E67E22', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    priorityText: { color: '#fff', fontSize: 8, fontWeight: '900' },
    overdueBadge: { backgroundColor: '#E74C3C', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, flexDirection: 'row', alignItems: 'center' },
    overdueText: { color: '#fff', fontSize: 8, fontWeight: '900', marginLeft: 4 },
    itemRow: { flexDirection: 'row', alignItems: 'center', padding: 18 },
    itemBorder: { borderTopWidth: 1, borderTopColor: '#FFE0C2', borderStyle: 'dashed' },
    qtyBadgeWrap: { width: 45, height: 35, borderRadius: 10, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginRight: 15, elevation: 1 },
    qtyText: { fontSize: 15, fontWeight: '900', color: '#E67E22' },
    itemName: { fontSize: 16, fontWeight: '800', color: '#2C3E50' },
    itemPriceSub: { fontSize: 11, color: '#D35400', marginTop: 2, fontWeight: '600' },
    actionContainer: { paddingHorizontal: 20, marginTop: 10, alignItems: 'center' },
    mainBtn: { height: 60, width: '100%', borderRadius: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10 },
    btnText: { color: '#fff', fontSize: 15, fontWeight: '900', marginLeft: 10, letterSpacing: 0.5 },
    secondaryActionsRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 20 },
    subActionBtn: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, backgroundColor: '#F8F9F9' },
    subActionText: { color: '#7F8C8D', fontSize: 12, fontWeight: '700', marginLeft: 6 },
    finalActionsContainer: { width: '100%', alignItems: 'center', gap: 12 },
    finalStatusRow: { marginTop: 10, width: '100%', alignItems: 'center' },
    dispatchPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 100 },
    dispatchText: { marginLeft: 8, color: '#27AE60', fontWeight: '800', fontSize: 13 },
    callRiderBtn: { backgroundColor: '#1C1C1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 16, width: '80%' },
    callRiderText: { color: '#fff', fontWeight: '800', fontSize: 14, marginLeft: 10 },

    // Rider Card Styles
    riderCard: { backgroundColor: '#fff', borderRadius: 24, padding: 18, borderWidth: 1, borderColor: '#F2F4F5' },
    riderInfoRow: { flexDirection: 'row', alignItems: 'center' },
    riderAvatarContainer: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden', backgroundColor: '#F8F9F9' },
    riderAvatar: { width: '100%', height: '100%' },
    riderAvatarPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
    riderName: { fontSize: 16, fontWeight: '800', color: '#1C1C1E' },
    riderSubText: { fontSize: 11, color: '#95A5A6', fontWeight: '600', marginTop: 2 },
    riderCallCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1C1C1E', justifyContent: 'center', alignItems: 'center' },
    riderSearchingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    searchingText: { marginLeft: 12, color: '#95A5A6', fontSize: 14, fontWeight: '700' },
    searchingSubText: { fontSize: 11, color: '#BDC3C7', marginTop: 2 },

    // Logistic Tracker Styles
    distanceBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    distanceText: { fontSize: 12, color: '#27AE60', fontWeight: '700', marginLeft: 4 },
    distanceTrack: { height: 4, backgroundColor: '#F2F4F5', borderRadius: 2, marginVertical: 15, position: 'relative' },
    distanceFill: { height: '100%', backgroundColor: '#E67E22', borderRadius: 2 },
    logisticsHint: { fontSize: 11, color: '#95A5A6', fontWeight: '600', textAlign: 'center' },
});