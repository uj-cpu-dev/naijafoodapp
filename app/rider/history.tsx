'use client';
import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { supabase } from '@/supabase';
import { useUser } from '@/context/UserContext';

export default function RiderHistory() {
    const { profile } = useUser();
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (profile?.id) fetchHistory();
    }, [profile?.id]);

    async function fetchHistory() {
        setLoading(true);
        const { data } = await supabase
            .from('orders')
            .select('*, restaurants(name)')
            .eq('rider_id', profile.id)
            .eq('status', 'delivered')
            .order('created_at', { ascending: false });

        if (data) setHistory(data);
        setLoading(false);
    }

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.historyCard}>
            <View style={styles.cardHeader}>
                <View style={styles.iconWrap}>
                    <Feather name="package" size={18} color="#E67E22" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.resName}>{item.restaurants?.name || "Order Complete"}</Text>
                    <Text style={styles.dateText}>{new Date(item.created_at).toLocaleDateString()} • {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
                <Text style={styles.amountText}>+₦{(item.delivery_fee / 100).toLocaleString()}</Text>
            </View>
            <View style={styles.addressRow}>
                <Feather name="map-pin" size={12} color="#BDC3C7" />
                <Text style={styles.addressText} numberOfLines={1}>{item.delivery_address}</Text>
            </View>
        </View>
    );

    if (loading) return <View style={styles.center}><ActivityIndicator color="#E67E22" /></View>;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Trip History</Text>
                <TouchableOpacity onPress={fetchHistory} style={styles.refreshBtn}>
                    <Feather name="refresh-cw" size={18} color="#E67E22" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={history}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={{ padding: 20 }}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <MaterialCommunityIcons name="clipboard-text-outline" size={48} color="#D5DBDB" />
                        <Text style={styles.emptyTitle}>No completed trips</Text>
                        <Text style={styles.emptySub}>Your successful deliveries will appear here.</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, paddingVertical: 15 },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#2C3E50' },
    refreshBtn: { padding: 8, backgroundColor: '#FFF5EB', borderRadius: 10 },
    historyCard: { backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: '#F2F4F5' },
    cardHeader: { flexDirection: 'row', alignItems: 'center' },
    iconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center' },
    resName: { fontSize: 14, fontWeight: '800', color: '#2C3E50' },
    dateText: { fontSize: 11, color: '#95A5A6', marginTop: 2 },
    amountText: { fontSize: 15, fontWeight: '900', color: '#27AE60' },
    addressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F9FAFB' },
    addressText: { fontSize: 12, color: '#7F8C8D', marginLeft: 6, flex: 1 },
    emptyState: { alignItems: 'center', marginTop: 100 },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: '#2C3E50', marginTop: 15 },
    emptySub: { fontSize: 13, color: '#95A5A6', textAlign: 'center', paddingHorizontal: 40, marginTop: 8 }
});