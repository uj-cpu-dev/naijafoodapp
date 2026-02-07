'use client';
import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Support() {
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.center}>
                <View style={styles.iconCircle}>
                    <Feather name="headphones" size={40} color="#E67E22" />
                </View>
                <Text style={styles.title}>How can we help?</Text>
                <Text style={styles.sub}>Our vendor success team is available 24/7 to help with your orders.</Text>

                <TouchableOpacity style={styles.chatBtn}>
                    <Text style={styles.chatText}>Start Live Chat</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    iconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    title: { fontSize: 22, fontWeight: '900', color: '#1C1C1E', marginBottom: 10 },
    sub: { fontSize: 14, color: '#7F8C8D', textAlign: 'center', lineHeight: 22, marginBottom: 30 },
    chatBtn: { backgroundColor: '#1C1C1E', paddingHorizontal: 40, paddingVertical: 18, borderRadius: 20 },
    chatText: { color: '#fff', fontSize: 16, fontWeight: '800' }
});