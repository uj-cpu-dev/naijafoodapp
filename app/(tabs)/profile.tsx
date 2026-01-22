import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { supabase } from '@/supabase';
import { useUser } from '@/context/UserContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
    const router = useRouter();
    const { profile: globalProfile, refreshProfile, loading: contextLoading } = useUser();
    const [updating, setUpdating] = useState(false);

    const [localProfile, setLocalProfile] = useState({
        full_name: '',
        phone_number: '',
        address: '',
    });

    // Populate local state when global profile data is available
    useEffect(() => {
        if (globalProfile) {
            setLocalProfile({
                full_name: globalProfile.full_name || '',
                phone_number: globalProfile.phone_number || '',
                address: globalProfile.address || '',
            });
        }
    }, [globalProfile]);

    async function handleUpdate() {
        if (!localProfile.full_name || !localProfile.address) {
            Alert.alert("Missing Info", "Please fill in your name and delivery address.");
            return;
        }

        setUpdating(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("No user found");

            const { error } = await supabase
                .from('profiles')
                .upsert({
                    id: user.id,
                    full_name: localProfile.full_name,
                    phone_number: localProfile.phone_number,
                    address: localProfile.address,
                    updated_at: new Date(),
                });

            if (error) throw error;

            await refreshProfile(); // Refresh global context

            Alert.alert(
                "Success",
                "Profile updated successfully!",
                [{ text: "OK", onPress: () => router.back() }] // Takes user back to previous page
            );
        } catch (error: any) {
            Alert.alert("Update Failed", error.message);
        } finally {
            setUpdating(false);
        }
    }

    if (contextLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#E67E22" />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />
            <View style={styles.customHeader}>
                <Pressable onPress={() => router.back()} style={styles.rawIcon}>
                    <Ionicons name="chevron-back" size={28} color="#2C3E50" />
                </Pressable>
                <Text style={styles.headerTitle}>My Profile</Text>
                <View style={styles.rawIcon} />
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Full Name</Text>
                        <TextInput
                            style={styles.input}
                            value={localProfile.full_name}
                            onChangeText={(text) => setLocalProfile({ ...localProfile, full_name: text })}
                            placeholder="Your Name"
                            placeholderTextColor="#BDC3C7"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Phone Number</Text>
                        <TextInput
                            style={styles.input}
                            value={localProfile.phone_number}
                            onChangeText={(text) => setLocalProfile({ ...localProfile, phone_number: text })}
                            keyboardType="phone-pad"
                            placeholder="Your Phone Number"
                            placeholderTextColor="#BDC3C7"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Delivery Address</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            value={localProfile.address}
                            onChangeText={(text) => setLocalProfile({ ...localProfile, address: text })}
                            multiline
                            placeholder="Enter Delivery Address..."
                            placeholderTextColor="#BDC3C7"
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.button, updating && { opacity: 0.7 }]}
                        onPress={handleUpdate}
                        disabled={updating}
                    >
                        {updating ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Save Changes</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    customHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, height: 56 },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#2C3E50' },
    rawIcon: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    content: { paddingHorizontal: 25, paddingTop: 20, paddingBottom: 40 },
    inputGroup: { marginBottom: 25 },
    label: { fontSize: 12, fontWeight: '700', color: '#95A5A6', marginBottom: 8, textTransform: 'uppercase' },
    input: { backgroundColor: '#F8F9F9', borderRadius: 12, padding: 15, fontSize: 16, color: '#2C3E50', borderWidth: 1, borderColor: '#F2F4F4' },
    textArea: { minHeight: 100, textAlignVertical: 'top' },
    button: { backgroundColor: '#E67E22', paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 10 },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});