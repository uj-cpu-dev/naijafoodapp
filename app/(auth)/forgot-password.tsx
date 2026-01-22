import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { supabase } from '@/supabase';
import { useRouter } from "expo-router";
import { Feather } from '@expo/vector-icons';
import { SharedAuthStyles as S, AuthUI } from '@/constants/AuthStyles';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function handleReset() {
        if (!email) return Alert.alert("Required", "Please enter your email address.");
        setLoading(true);
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        setLoading(false);

        if (error) {
            Alert.alert("Error", error.message);
        } else {
            Alert.alert(
                "Check your email",
                "We sent a password reset link to your inbox.",
                [{ text: "Back to Login", onPress: () => router.replace('/(auth)/login') }]
            );
        }
    }

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: AuthUI.colors.bg }}>
            <ScrollView contentContainerStyle={S.container}>
                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                    <Feather name="arrow-left" size={28} color={AuthUI.colors.dark} />
                </TouchableOpacity>

                <View style={{ height: 40 }} />

                <View style={S.topSafe}>
                    <Text style={S.title}>Reset <Text style={{color: AuthUI.colors.primary}}>Pass.</Text></Text>
                    <Text style={S.subtitle}>Enter your email and we'll send you a link to get back into your account.</Text>
                </View>

                <View style={S.formCard}>
                    <View style={S.inputGroup}>
                        <Text style={S.label}>Email Address</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="mail" size={20} color={AuthUI.colors.primary} />
                            <TextInput
                                style={S.input}
                                placeholder="e.g. alex@gmail.com"
                                onChangeText={setEmail}
                                value={email}
                                autoCapitalize='none'
                                placeholderTextColor="#BDC3C7"
                            />
                        </View>
                    </View>

                    <TouchableOpacity style={S.mainButton} onPress={handleReset} disabled={loading}>
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <Text style={S.buttonText}>SEND RESET LINK</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}