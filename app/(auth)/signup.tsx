import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Link, router } from "expo-router";
import { supabase } from '@/supabase';
import { Feather } from '@expo/vector-icons';
import { SharedAuthStyles as S, AuthUI } from '@/constants/AuthStyles';

type Role = 'customer' | 'vendor' | 'rider';

export default function Signup() {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<Role>('customer');
    const [loading, setLoading] = useState(false);

    async function onSignUpPress() {
        if (!email || !password || !fullName) return;
        setLoading(true);
        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName,
                    role: role
                }
            },
        });

        if (error) {
            alert(error.message);
            setLoading(false);
        } else {
            router.replace('/(tabs)');
            setLoading(false);
        }
    }

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1, backgroundColor: AuthUI.colors.bg }}
        >
            <ScrollView contentContainerStyle={S.container} showsVerticalScrollIndicator={false}>
                <View style={{ height: 40 }} />

                <View style={S.topSafe}>
                    <Text style={S.title}>Create{"\n"}<Text style={{color: AuthUI.colors.primary}}>Account.</Text></Text>
                    <Text style={S.subtitle}>Join our community of food lovers today.</Text>
                </View>

                <View style={S.formCard}>
                    <View style={S.inputGroup}>
                        <Text style={S.label}>Full Name</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="user" size={20} color={AuthUI.colors.primary} />
                            <TextInput
                                style={S.input}
                                placeholder="John Doe"
                                onChangeText={setFullName}
                                value={fullName}
                                placeholderTextColor="#BDC3C7"
                            />
                        </View>
                    </View>

                    <View style={S.inputGroup}>
                        <Text style={S.label}>Email Address</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="mail" size={20} color={AuthUI.colors.primary} />
                            <TextInput
                                style={S.input}
                                placeholder="email@address.com"
                                onChangeText={setEmail}
                                value={email}
                                autoCapitalize='none'
                                placeholderTextColor="#BDC3C7"
                            />
                        </View>
                    </View>

                    <View style={S.inputGroup}>
                        <Text style={S.label}>Password</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="lock" size={20} color={AuthUI.colors.primary} />
                            <TextInput
                                style={S.input}
                                placeholder="••••••••"
                                secureTextEntry
                                onChangeText={setPassword}
                                value={password}
                                placeholderTextColor="#BDC3C7"
                            />
                        </View>
                    </View>

                    <Text style={S.label}>Join as</Text>
                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 25 }}>
                        {(['customer', 'vendor', 'rider'] as Role[]).map((r) => (
                            <TouchableOpacity
                                key={r}
                                style={{
                                    flex: 1,
                                    height: 50,
                                    borderRadius: 16,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    backgroundColor: role === r ? AuthUI.colors.primary : '#F9FAFB',
                                    borderWidth: 1,
                                    borderColor: role === r ? AuthUI.colors.primary : '#F2F4F5'
                                }}
                                onPress={() => setRole(r)}
                            >
                                <Text style={{
                                    fontSize: 11,
                                    fontWeight: '800',
                                    color: role === r ? '#fff' : '#BDC3C7'
                                }}>
                                    {r.toUpperCase()}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity
                        style={[S.mainButton, { backgroundColor: AuthUI.colors.dark }]}
                        onPress={onSignUpPress}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <>
                                <Text style={S.buttonText}>GET STARTED</Text>
                                <Feather name="arrow-right" size={18} color="#fff" />
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                <Link href="/(auth)/login" asChild>
                    <TouchableOpacity style={S.footer}>
                        <Text style={S.footerText}>
                            Already a member? <Text style={S.footerLink}>Log In</Text>
                        </Text>
                    </TouchableOpacity>
                </Link>

                <View style={{ height: 40 }} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}