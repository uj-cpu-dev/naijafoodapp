'use client';
import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Insights() {
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}><Text style={styles.title}>Performance</Text></View>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.darkCard}>
                    <Text style={styles.cardLabel}>WEEKLY REVENUE</Text>
                    <Text style={styles.cardValue}>₦142,500.00</Text>
                    <View style={styles.growthBadge}>
                        <MaterialCommunityIcons name="trending-up" size={14} color="#27AE60" />
                        <Text style={styles.growthText}>+12.5% from last week</Text>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Top Selling Items</Text>
                <View style={styles.statRow}>
                    <Text style={styles.statName}>Jollof Rice</Text>
                    <Text style={styles.statCount}>84 orders</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { padding: 20 },
    title: { fontSize: 22, fontWeight: '900', color: '#1C1C1E' },
    scroll: { padding: 20 },
    darkCard: { backgroundColor: '#1C1C1E', borderRadius: 24, padding: 25, marginBottom: 30 },
    cardLabel: { color: '#BDC3C7', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
    cardValue: { color: '#fff', fontSize: 28, fontWeight: '900', marginVertical: 8 },
    growthBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(39, 174, 96, 0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, alignSelf: 'flex-start' },
    growthText: { color: '#27AE60', fontSize: 11, fontWeight: '700', marginLeft: 5 },
    sectionTitle: { fontSize: 14, fontWeight: '900', color: '#BDC3C7', marginBottom: 15, letterSpacing: 1 },
    statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F2F4F5' },
    statName: { fontSize: 15, fontWeight: '700', color: '#2C3E50' },
    statCount: { fontSize: 14, color: '#7F8C8D', fontWeight: '600' }
});