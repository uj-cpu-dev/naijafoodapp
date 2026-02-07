'use client';
import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useUser } from '@/context/UserContext';

export default function RiderProfile() {
    const { profile, logout } = useUser();

    const MenuItem = ({ icon, title, color = "#2C3E50", onPress }: any) => (
        <TouchableOpacity style={styles.menuItem} onPress={onPress}>
            <View style={[styles.menuIconWrap, { backgroundColor: color + '10' }]}>
                <Feather name={icon} size={18} color={color} />
            </View>
            <Text style={[styles.menuText, { color }]}>{title}</Text>
            <Ionicons name="chevron-forward" size={18} color="#D5DBDB" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.profileHeader}>
                <View style={styles.avatarWrap}>
                    <Text style={styles.avatarChar}>{profile?.full_name?.[0] || 'R'}</Text>
                </View>
                <Text style={styles.userName}>{profile?.full_name || "Nexus Rider"}</Text>
                <Text style={styles.userPhone}>{profile?.phone_number || "Verified Courier"}</Text>
                <View style={styles.badge}>
                    <MaterialCommunityIcons name="shield-check" size={14} color="#27AE60" />
                    <Text style={styles.badgeText}>Active Partner</Text>
                </View>
            </View>

            <View style={styles.menuSection}>
                <MenuItem icon="truck" title="Vehicle Details" />
                <MenuItem icon="file-text" title="Documents & License" />
                <MenuItem icon="settings" title="App Settings" />
                <MenuItem icon="help-circle" title="Help & Support" />
                <View style={{ height: 1, backgroundColor: '#F9FAFB', marginVertical: 10 }} />
                <MenuItem icon="log-out" title="Sign Out" color="#E74C3C" onPress={logout} />
            </View>

            <Text style={styles.version}>Nexus Logistics v2.0.4 (2026)</Text>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    profileHeader: { alignItems: 'center', paddingVertical: 40 },
    avatarWrap: { width: 90, height: 90, borderRadius: 30, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#fff', elevation: 10, shadowColor: '#E67E22', shadowOpacity: 0.1, shadowRadius: 20 },
    avatarChar: { fontSize: 32, fontWeight: '900', color: '#E67E22' },
    userName: { fontSize: 22, fontWeight: '900', color: '#2C3E50', marginTop: 15 },
    userPhone: { fontSize: 14, color: '#95A5A6', marginTop: 4 },
    badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, marginTop: 12 },
    badgeText: { fontSize: 11, fontWeight: '800', color: '#27AE60', marginLeft: 6 },
    menuSection: { paddingHorizontal: 25 },
    menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
    menuIconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    menuText: { flex: 1, marginLeft: 15, fontSize: 15, fontWeight: '700' },
    version: { textAlign: 'center', color: '#D5DBDB', fontSize: 10, fontWeight: '800', marginTop: 50, letterSpacing: 1 }
});