'use client';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, ActivityIndicator, Switch, Alert } from 'react-native';
import { supabase } from '@/supabase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function MenuManagement() {
    const [menuItems, setMenuItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        fetchMenu();
    }, []);

    const fetchMenu = async () => {
        setLoading(true);
        // Assuming your items table is 'menu_items' linked via 'restaurant_id'
        const { data, error } = await supabase.from('menu_items').select('*').order('name', { ascending: true });
        if (data) setMenuItems(data);
        setLoading(false);
    };

    const toggleItemAvailability = async (id: string, currentStatus: boolean) => {
        const newStatus = !currentStatus;

        // Optimistic Update
        setMenuItems(prev => prev.map(item => item.id === id ? { ...item, is_available: newStatus } : item));

        const { error } = await supabase.from('menu_items').update({ is_available: newStatus }).eq('id', id);

        if (error) {
            Alert.alert("Error", "Could not update item status");
            setMenuItems(prev => prev.map(item => item.id === id ? { ...item, is_available: currentStatus } : item));
        }
    };

    const formatNaira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;

    if (loading) return <View style={styles.center}><ActivityIndicator color="#E67E22" /></View>;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color="#2C3E50" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Menu Availability</Text>
            </View>

            <FlatList
                data={menuItems}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ padding: 20 }}
                renderItem={({ item }) => (
                    <View style={[styles.itemCard, !item.is_available && styles.itemCardDisabled]}>
                        <View style={styles.itemInfo}>
                            <Text style={[styles.itemName, !item.is_available && styles.textDisabled]}>{item.name}</Text>
                            <Text style={styles.itemPrice}>{formatNaira(item.price_in_kobo)}</Text>
                        </View>
                        <View style={styles.actionRow}>
                            <Text style={[styles.statusLabel, { color: item.is_available ? '#27AE60' : '#E74C3C' }]}>
                                {item.is_available ? "IN STOCK" : "OUT OF STOCK"}
                            </Text>
                            <Switch
                                trackColor={{ false: "#D5DBDB", true: "#A9DFBF" }}
                                thumbColor={item.is_available ? "#27AE60" : "#7F8C8D"}
                                value={item.is_available}
                                onValueChange={() => toggleItemAvailability(item.id, item.is_available)}
                            />
                        </View>
                    </View>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 20 },
    backBtn: { padding: 8, backgroundColor: '#F9FAFB', borderRadius: 12, marginRight: 15 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#2C3E50' },
    itemCard: {
        backgroundColor: '#fff',
        padding: 18,
        borderRadius: 20,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#F2F4F5',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    itemCardDisabled: { backgroundColor: '#FDF2F2', borderColor: '#FADBD8' },
    itemInfo: { flex: 1 },
    itemName: { fontSize: 16, fontWeight: '700', color: '#2C3E50' },
    textDisabled: { color: '#922B21' },
    itemPrice: { fontSize: 14, color: '#E67E22', fontWeight: '600', marginTop: 4 },
    actionRow: { alignItems: 'flex-end' },
    statusLabel: { fontSize: 10, fontWeight: '900', marginBottom: 5 }
});