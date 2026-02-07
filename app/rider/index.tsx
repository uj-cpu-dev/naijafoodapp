'use client';
import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, ScrollView, Animated, Alert, Switch } from 'react-native';
import { supabase } from '@/supabase';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from "@/context/UserContext";
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';

export default function RiderDashboard() {
    const { profile, loading: userLoading, logout } = useUser();
    const [isOnline, setIsOnline] = useState(false);
    const [activeMissions, setActiveMissions] = useState<any[]>([]);
    const [availablePool, setAvailablePool] = useState<any[]>([]);
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ totalEarnings: 0, completedTrips: 0 });
    const router = useRouter();

    const pulseAnim = useRef(new Animated.Value(1)).current;
    const locationSubscription = useRef<Location.LocationSubscription | null>(null);

    useFocusEffect(
        React.useCallback(() => {
            if (profile?.id) fetchRiderData();
            return () => stopLocationTracking();
        }, [profile?.id])
    );

    useEffect(() => {
        if (!profile?.id) return;

        const initialOnlineStatus = profile.is_online || false;
        setIsOnline(initialOnlineStatus);

        if (initialOnlineStatus) {
            startLocationTracking();
        }

        fetchRiderData();

        const channel = supabase
            .channel('delivery_pool')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' },
                () => fetchRiderData())
            .subscribe();

        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.15, duration: 1000, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
            ])
        ).start();

        return () => {
            supabase.removeChannel(channel);
            stopLocationTracking();
        };
    }, [profile?.id]);

    async function startLocationTracking() {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Denied", "We need location access to assign missions near you.");
            setIsOnline(false);
            return;
        }

        locationSubscription.current = await Location.watchPositionAsync(
            {
                accuracy: Location.Accuracy.Balanced,
                distanceInterval: 10, // Update every 10 meters
                timeInterval: 20000,   // Or every 20 seconds
            },
            async (location) => {
                const { latitude, longitude, heading } = location.coords;

                await supabase
                    .from('profiles')
                    .update({
                        last_lat: latitude,
                        last_lng: longitude,
                        bearing: heading,
                        last_location_at: new Date().toISOString()
                    })
                    .eq('id', profile.id);
            }
        );
    }

    function stopLocationTracking() {
        if (locationSubscription.current) {
            locationSubscription.current.remove();
            locationSubscription.current = null;
        }
    }

    async function fetchRiderData() {
        if (!profile?.id) return;
        try {
            const { data: myMissions } = await supabase
                .from('orders')
                .select('*, restaurants(name, landmark)')
                .eq('rider_id', profile.id)
                .order('updated_at', { ascending: false });

            const { data: pool } = await supabase
                .from('orders')
                .select('*, restaurants(name, landmark)')
                .is('rider_id', null)
                .in('status', ['preparing', 'ready'])
                .order('created_at', { ascending: false });

            if (myMissions) {
                setActiveMissions(myMissions.filter(m => !['delivered', 'cancelled'].includes(m.status)));
                const pastTrips = myMissions.filter(m => m.status === 'delivered');
                setHistory(pastTrips);
                const total = pastTrips.reduce((sum, m) => sum + (m.delivery_fee || 0), 0);
                setStats({ totalEarnings: total / 100, completedTrips: pastTrips.length });
            }
            if (pool) setAvailablePool(pool);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }

    const toggleDutyStatus = async () => {
        const newStatus = !isOnline;
        setIsOnline(newStatus);

        if (newStatus) {
            startLocationTracking();
        } else {
            stopLocationTracking();
        }

        const { error } = await supabase.from('profiles').update({ is_online: newStatus }).eq('id', profile.id);
        if (error) {
            setIsOnline(!newStatus);
            Alert.alert("Error", "Update failed");
        }
    };

    const acceptOrder = async (orderId: string) => {
        if (!isOnline) {
            Alert.alert("Offline", "You must be online to accept missions.");
            return;
        }
        const { error } = await supabase
            .from('orders')
            .update({ rider_id: profile.id, status: 'accepted' })
            .eq('id', orderId)
            .is('rider_id', null);

        if (error) {
            Alert.alert("Missed it!", "Another rider already accepted this mission.");
        } else {
            Alert.alert("Success", "Mission assigned!");
            fetchRiderData();
        }
    };

    const formatNaira = (amt: number) => `₦${amt.toLocaleString()}`;

    if (userLoading || loading) {
        return <View style={styles.loadingContainer}><ActivityIndicator size="small" color="#E67E22" /></View>;
    }

    return (
        <SafeAreaView style={styles.mainContainer} edges={['top']}>
            <View style={styles.header}>
                <View style={styles.signageBadge}>
                    <View style={styles.orangeIconWrap}>
                        <MaterialCommunityIcons name="moped" size={18} color="#E67E22" />
                    </View>
                    <View style={{ marginLeft: 10 }}>
                        <Text style={styles.vendorLabel}>LOGISTICS</Text>
                        <Text style={styles.vendorName} numberOfLines={1}>{profile?.full_name || "Courier"}</Text>
                    </View>
                </View>
                <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                    <Ionicons name="power-outline" size={24} color="#E74C3C" />
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <TouchableOpacity activeOpacity={0.9} onPress={toggleDutyStatus} style={[styles.statusCard, isOnline ? styles.statusCardOnline : styles.statusCardOffline]}>
                    <View style={styles.statusContent}>
                        <View style={[styles.statusIconCircle, { backgroundColor: isOnline ? '#fff' : '#FADBD8' }]}>
                            <MaterialCommunityIcons name={isOnline ? "radar" : "power-sleep"} size={24} color={isOnline ? "#27AE60" : "#E74C3C"} />
                        </View>
                        <View style={{ marginLeft: 15 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={[styles.statusMainText, { color: isOnline ? '#fff' : '#922B21' }]}>
                                    {isOnline ? "YOU ARE ONLINE" : "YOU ARE OFFLINE"}
                                </Text>
                                {isOnline && (
                                    <Animated.View
                                        style={[
                                            styles.liveIndicatorDot,
                                            { opacity: pulseAnim.interpolate({ inputRange: [1, 1.15], outputRange: [1, 0.5] }) }
                                        ]}
                                    />
                                )}
                            </View>
                            <Text style={[styles.statusSubText, { color: isOnline ? '#E8F5E9' : '#C0392B' }]}>
                                {isOnline ? "Broadcasting live location..." : "Go online to start earning"}
                            </Text>
                        </View>
                    </View>
                    <Switch trackColor={{ false: "#D5DBDB", true: "#A9DFBF" }} thumbColor="#fff" onValueChange={toggleDutyStatus} value={isOnline} />
                </TouchableOpacity>

                <View style={styles.statsContainer}>
                    <View style={styles.statBox}>
                        <Text style={styles.statLabel}>FEES EARNED</Text>
                        <Text style={styles.statValue}>{formatNaira(stats.totalEarnings)}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.statBox}>
                        <Text style={styles.statLabel}>TRIPS COMPLETED</Text>
                        <Text style={styles.statValue}>{stats.completedTrips}</Text>
                    </View>
                </View>

                {/* AVAILABLE POOL */}
                {isOnline && availablePool.length > 0 && (
                    <View style={styles.activeOrdersSection}>
                        <View style={styles.sectionHeaderRow}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={styles.sectionSmallTitle}>AVAILABLE NEARBY ({availablePool.length})</Text>
                                <Animated.View style={[styles.liveDot, { transform: [{ scale: pulseAnim }], backgroundColor: '#E67E22' }]} />
                            </View>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
                            {availablePool.map((order) => (
                                <View key={order.id} style={[styles.orderCard, { borderColor: '#E67E22', borderWidth: 1.5 }]}>
                                    <View style={styles.cardTop}>
                                        <View style={[styles.iconContainer, { backgroundColor: '#FFF5EB' }]}>
                                            <MaterialCommunityIcons name="bell-ring" size={22} color="#E67E22" />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 12 }}>
                                            <Text style={styles.orderIdText}>{order.restaurants?.name}</Text>
                                            <Text style={[styles.orderStatusText, { color: '#27AE60' }]}>₦{(order.delivery_fee / 100)} Fee</Text>
                                        </View>
                                    </View>
                                    <TouchableOpacity style={styles.acceptBtn} onPress={() => acceptOrder(order.id)}>
                                        <Text style={styles.acceptBtnText}>ACCEPT MISSION</Text>
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                )}

                {/* MY ACTIVE MISSIONS */}
                <View style={styles.activeOrdersSection}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionSmallTitle}>MY ACTIVE MISSIONS ({activeMissions.length})</Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
                        {activeMissions.length > 0 ? activeMissions.map((mission) => (
                            <TouchableOpacity key={mission.id} style={styles.orderCard} onPress={() => router.push(`/rider/mission/${mission.id}`)}>
                                <View style={styles.cardTop}>
                                    <View style={styles.iconContainer}>
                                        <MaterialCommunityIcons name="map-marker-distance" size={22} color="#E67E22" />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.orderIdText}>{mission.restaurants?.name}</Text>
                                        <Text style={styles.orderStatusText}>{mission.status.replace(/_/g, ' ').toUpperCase()}</Text>
                                    </View>
                                </View>
                                <View style={styles.progressBg}>
                                    <View style={[styles.progressFill, { width: mission.status === 'ready' ? '100%' : '50%' }]} />
                                </View>
                            </TouchableOpacity>
                        )) : (
                            <View style={styles.emptyCard}>
                                <Text style={styles.emptyText}>{isOnline ? "No missions assigned." : "Go online to see missions"}</Text>
                            </View>
                        )}
                    </ScrollView>
                </View>

                {/* RECENT TRIPS */}
                <Text style={styles.listHeader}>Recent Trips</Text>
                {history.length === 0 ? (
                    <View style={styles.gracefulEmptyState}>
                        <View style={styles.emptyIconCircle}>
                            <MaterialCommunityIcons name="bike-off" size={32} color="#D5DBDB" />
                        </View>
                        <Text style={styles.gracefulTitle}>No trips yet</Text>
                        <Text style={styles.gracefulSub}>Your successfully completed deliveries will appear here.</Text>
                    </View>
                ) : (
                    history.map((item) => (
                        <View key={item.id} style={styles.miniCard}>
                            <View style={styles.imageLeft}>
                                <MaterialCommunityIcons name="check-circle" size={26} color="#27AE60" />
                            </View>
                            <View style={styles.contentRight}>
                                <View style={styles.cardHeader}>
                                    <Text style={styles.resName}>{formatNaira(item.delivery_fee / 100)}</Text>
                                    <Text style={styles.resRating}>{new Date(item.created_at).toLocaleDateString()}</Text>
                                </View>
                                <Text style={styles.resType} numberOfLines={1}>Destination: {item.delivery_address}</Text>
                            </View>
                        </View>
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
    liveIndicatorDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', marginLeft: 8 },
    statsContainer: { flexDirection: 'row', marginHorizontal: 20, backgroundColor: '#1C1C1E', borderRadius: 24, padding: 25, marginVertical: 15 },
    statBox: { flex: 1, alignItems: 'center' },
    statLabel: { color: '#BDC3C7', fontSize: 9, fontWeight: '800', marginBottom: 6 },
    statValue: { color: '#fff', fontSize: 18, fontWeight: '900' },
    divider: { width: 1, height: '100%', backgroundColor: '#3A3A3C' },
    activeOrdersSection: { marginBottom: 30 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 15, alignItems: 'center' },
    sectionSmallTitle: { fontSize: 10, fontWeight: '900', color: '#BDC3C7', letterSpacing: 1, marginRight: 8 },
    liveDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 5 },
    orderCard: { backgroundColor: '#fff', padding: 16, borderRadius: 22, borderWidth: 1, borderColor: '#F2F4F5', width: 250, marginRight: 15, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
    emptyCard: { width: 250, padding: 20, borderRadius: 22, borderStyle: 'dashed', borderWidth: 1, borderColor: '#BDC3C7', justifyContent: 'center', alignItems: 'center' },
    cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    iconContainer: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center' },
    orderIdText: { fontSize: 14, fontWeight: '700', color: '#2C3E50' },
    orderStatusText: { fontSize: 10, fontWeight: '900', color: '#E67E22' },
    progressBg: { height: 6, backgroundColor: '#F2F4F5', borderRadius: 3, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: '#E67E22' },
    listHeader: { fontSize: 18, fontWeight: '800', marginHorizontal: 20, marginBottom: 15, color: '#2C3E50' },
    acceptBtn: { backgroundColor: '#E67E22', paddingVertical: 10, borderRadius: 12, alignItems: 'center', marginTop: 10 },
    acceptBtnText: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
    emptyText: { color: '#BDC3C7', fontSize: 12, fontWeight: '700', textAlign: 'center' },
    miniCard: { flexDirection: 'row', paddingVertical: 18, marginHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
    imageLeft: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center' },
    contentRight: { flex: 1, marginLeft: 16, justifyContent: 'center' },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
    resName: { fontSize: 15, fontWeight: '800', color: '#2C3E50' },
    resRating: { fontSize: 11, color: '#95A5A6', fontWeight: '600' },
    resType: { fontSize: 12, color: '#95A5A6', marginTop: 2 },
    gracefulEmptyState: { alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 10 },
    emptyIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    gracefulTitle: { fontSize: 18, fontWeight: '800', color: '#2C3E50', marginBottom: 8 },
    gracefulSub: { fontSize: 13, color: '#95A5A6', textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 }
});