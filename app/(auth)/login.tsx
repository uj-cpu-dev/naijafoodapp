import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { supabase } from '@/supabase';
import { Link, useRouter } from "expo-router";
import { Feather } from '@expo/vector-icons';
import { SharedAuthStyles as S, AuthUI } from '@/constants/AuthStyles';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function signInWithEmail() {
        if (!email || !password) return;
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) alert(error.message);
        setLoading(false);
    }

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: AuthUI.colors.bg }}>
            <ScrollView contentContainerStyle={S.container} showsVerticalScrollIndicator={false}>
                <View style={{ height: 60 }} />

                <View style={S.topSafe}>
                    <Text style={S.title}>Sign <Text style={{color: AuthUI.colors.primary}}>In.</Text></Text>
                    <Text style={S.subtitle}>Your favorite flavors are waiting.</Text>
                </View>

                <View style={S.formCard}>
                    <View style={S.inputGroup}>
                        <Text style={S.label}>Email Address</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="mail" size={20} color={AuthUI.colors.primary} />
                            <TextInput style={S.input} placeholder="e.g. alex@gmail.com" onChangeText={setEmail} value={email} autoCapitalize='none' placeholderTextColor="#BDC3C7" />
                        </View>
                    </View>

                    <View style={S.inputGroup}>
                        <Text style={S.label}>Password</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="lock" size={20} color={AuthUI.colors.primary} />
                            <TextInput style={S.input} placeholder="••••••••" secureTextEntry onChangeText={setPassword} value={password} placeholderTextColor="#BDC3C7" />
                        </View>
                        {/* Forgot Password Link */}
                        <TouchableOpacity
                            onPress={() => router.push('/(auth)/forgot-password')}
                            style={{ alignSelf: 'flex-end', paddingTop: 10 }}
                        >
                            <Text style={{ color: AuthUI.colors.textMuted, fontSize: 13, fontWeight: '700' }}>Forgot Password?</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={S.mainButton} onPress={signInWithEmail} disabled={loading}>
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <>
                                <Text style={S.buttonText}>CONTINUE</Text>
                                <Feather name="arrow-right" size={18} color="#fff" />
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                <Link href="/(auth)/signup" asChild>
                    <TouchableOpacity style={S.footer}>
                        <Text style={S.footerText}>New here? <Text style={S.footerLink}>Create Account</Text></Text>
                    </TouchableOpacity>
                </Link>

                <View style={{ height: 40 }} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}