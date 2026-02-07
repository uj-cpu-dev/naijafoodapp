'use client';
import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '@/supabase';
import { useUser } from '@/context/UserContext';

export default function RiderWallet() {
    const { profile } = useUser();
    const [stats, setStats] = useState({ balance: 0, today: 0, weekly: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (profile?.id) fetchEarnings();
    }, [profile?.id]);

    async function fetchEarnings() {
        setLoading(true);
        const { data } = await supabase
            .from('orders')
            .select('delivery_fee')
            .eq('rider_id', profile.id)
            .eq('status', 'delivered');

        if (data) {
            const total = data.reduce((sum, o) => sum + (o.delivery_fee || 0), 0);
            setStats({ balance: total / 100, today: 0, weekly: total / 100 });
        }
        setLoading(false);
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Earnings</Text>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
                {/* Main Balance Card */}
                <View style={styles.balanceCard}>
                    <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
                    <Text style={styles.balanceAmount}>₦{stats.balance.toLocaleString()}</Text>
                    <TouchableOpacity style={styles.withdrawBtn}>
                        <Text style={styles.withdrawText}>Withdraw Funds</Text>
                    </TouchableOpacity>
                </View>

                {/* Grid Stats */}
                <View style={styles.statsGrid}>
                    <View style={styles.statBox}>
                        <Text style={styles.statLabel}>TODAY</Text>
                        <Text style={styles.statValue}>₦{stats.today}</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Text style={styles.statLabel}>THIS WEEK</Text>
                        <Text style={styles.statValue}>₦{stats.weekly.toLocaleString()}</Text>
                    </View>
                </View>

                {/* Payout History Placeholder */}
                <Text style={styles.sectionTitle}>Payout Methods</Text>
                <TouchableOpacity style={styles.methodCard}>
                    <View style={styles.bankIcon}>
                        <MaterialCommunityIcons name="bank" size={20} color="#E67E22" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 15 }}>
                        <Text style={styles.bankName}>Bank Transfer</Text>
                        <Text style={styles.bankAccount}>Access Bank • **** 4210</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#BDC3C7" />
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { paddingHorizontal: 25, paddingVertical: 15 },
    headerTitle: { fontSize: 22, fontWeight: '900', color: '#2C3E50' },
    balanceCard: { backgroundColor: '#1C1C1E', borderRadius: 24, padding: 30, alignItems: 'center' },
    balanceLabel: { color: '#BDC3C7', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
    balanceAmount: { color: '#fff', fontSize: 36, fontWeight: '900', marginVertical: 15 },
    withdrawBtn: { backgroundColor: '#E67E22', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 100 },
    withdrawText: { color: '#fff', fontSize: 13, fontWeight: '800' },
    statsGrid: { flexDirection: 'row', gap: 15, marginVertical: 20 },
    statBox: { flex: 1, backgroundColor: '#F9FAFB', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#F2F4F5' },
    statLabel: { color: '#95A5A6', fontSize: 9, fontWeight: '800', marginBottom: 5 },
    statValue: { fontSize: 18, fontWeight: '900', color: '#2C3E50' },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#BDC3C7', letterSpacing: 1, marginBottom: 15, marginTop: 10 },
    methodCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#F2F4F5' },
    bankIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center' },
    bankName: { fontSize: 14, fontWeight: '800', color: '#2C3E50' },
    bankAccount: { fontSize: 12, color: '#95A5A6', marginTop: 2 }
});