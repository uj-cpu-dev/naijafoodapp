'use client';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/supabase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Feather, Ionicons } from '@expo/vector-icons';

export default function MissionDetails() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [order, setOrder] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMission();
        // Realtime update for this specific order
        const sub = supabase.channel(`mission_${id}`)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
                payload => setOrder(payload.new))
            .subscribe();
        return () => { supabase.removeChannel(sub); };
    }, [id]);

    async function fetchMission() {
        const { data } = await supabase.from('orders').select('*, restaurants(*)').eq('id', id).single();
        if (data) setOrder(data);
        setLoading(false);
    }

    const updateStatus = async (newStatus: string) => {
        const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', id);
        if (error) Alert.alert("Error", "Could not update status");
        else fetchMission();
    };

    const openMap = (address: string) => {
        const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
        Linking.openURL(url);
    };

    if (loading) return <View style={styles.center}><ActivityIndicator color="#E67E22" /></View>;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#2C3E50" /></TouchableOpacity>
                <Text style={styles.headerTitle}>Mission Details</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.content}>
                {/* RESTAURANT SECTION */}
                <View style={styles.sectionCard}>
                    <Text style={styles.label}>PICKUP FROM</Text>
                    <Text style={styles.mainTitle}>{order.restaurants?.name}</Text>
                    <Text style={styles.subTitle}>{order.restaurants?.landmark}</Text>
                    <TouchableOpacity style={styles.mapLink} onPress={() => openMap(order.restaurants?.landmark)}>
                        <Feather name="navigation" size={14} color="#E67E22" />
                        <Text style={styles.mapText}>Navigate to Restaurant</Text>
                    </TouchableOpacity>
                </View>

                {/* CUSTOMER SECTION */}
                <View style={styles.sectionCard}>
                    <Text style={styles.label}>DELIVER TO</Text>
                    <Text style={styles.mainTitle}>Customer Address</Text>
                    <Text style={styles.subTitle}>{order.delivery_address}</Text>
                    <TouchableOpacity style={styles.mapLink} onPress={() => openMap(order.delivery_address)}>
                        <Feather name="map" size={14} color="#E67E22" />
                        <Text style={styles.mapText}>Navigate to Customer</Text>
                    </TouchableOpacity>
                </View>

                {/* ACTION BUTTONS BASED ON STATUS */}
                <View style={styles.actionArea}>
                    {order.status === 'accepted' && (
                        <TouchableOpacity style={styles.primaryBtn} onPress={() => updateStatus('out_for_delivery')}>
                            <Text style={styles.btnText}>CONFIRM PICKUP</Text>
                        </TouchableOpacity>
                    )}
                    {order.status === 'out_for_delivery' && (
                        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#27AE60' }]} onPress={() => updateStatus('delivered')}>
                            <Text style={styles.btnText}>MARK AS DELIVERED</Text>
                        </TouchableOpacity>
                    )}
                    {order.status === 'delivered' && (
                        <View style={styles.completedBadge}>
                            <MaterialCommunityIcons name="check-decagram" size={24} color="#27AE60" />
                            <Text style={styles.completedText}>MISSION COMPLETED</Text>
                        </View>
                    )}
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center' },
    header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#2C3E50' },
    content: { padding: 20 },
    sectionCard: { backgroundColor: '#F9FAFB', padding: 20, borderRadius: 20, marginBottom: 20, borderWidth: 1, borderColor: '#F2F4F5' },
    label: { fontSize: 10, fontWeight: '900', color: '#BDC3C7', letterSpacing: 1, marginBottom: 8 },
    mainTitle: { fontSize: 18, fontWeight: '800', color: '#2C3E50' },
    subTitle: { fontSize: 14, color: '#7F8C8D', marginTop: 4 },
    mapLink: { flexDirection: 'row', alignItems: 'center', marginTop: 15 },
    mapText: { color: '#E67E22', fontWeight: '700', marginLeft: 6, fontSize: 13 },
    actionArea: { marginTop: 20 },
    primaryBtn: { backgroundColor: '#E67E22', padding: 20, borderRadius: 18, alignItems: 'center' },
    btnText: { color: '#fff', fontWeight: '900', letterSpacing: 1 },
    completedBadge: { alignItems: 'center', padding: 20 },
    completedText: { color: '#27AE60', fontWeight: '900', marginTop: 10 }
});