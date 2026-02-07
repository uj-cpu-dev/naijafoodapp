'use client';
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { supabase } from '@/supabase';
import { Link, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { SharedAuthStyles as S, AuthUI } from '@/constants/AuthStyles';

type UserRole = 'CUSTOMER' | 'VENDOR' | 'RIDER';

export default function Login() {
    const [role, setRole] = useState<UserRole>('CUSTOMER');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function handleAuth() {
        setLoading(true);

        let result;
        if (role === 'CUSTOMER') {
            if (!email || !password) {
                Alert.alert("Missing Info", "Please enter your email and password.");
                setLoading(false);
                return;
            }
            result = await supabase.auth.signInWithPassword({ email, password });
        } else {
            // Logic for VENDOR and RIDER
            if (!phone || !password) {
                Alert.alert("Missing Info", `Please enter your registered phone and PIN.`);
                setLoading(false);
                return;
            }

            // Map identity based on selected role
            const identitySuffix = role === 'VENDOR' ? 'staff' : 'rider';

            result = await supabase.auth.signInWithPassword({
                email: `${phone}@nexus.${identitySuffix}`,
                password: password
            });
        }

        if (result?.error) {
            Alert.alert("Authentication Failed", result.error.message);
        } else {
            console.log("Authenticated as:", role);
            // Redirection is handled by the RootLayout listener
        }
        setLoading(false);
    }

    const RoleTab = ({ title, type, icon }: { title: string, type: UserRole, icon: any }) => (
        <TouchableOpacity
            onPress={() => {
                setRole(type);
                setPassword(''); // Clear PIN/Password when switching
            }}
            style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: 'center',
                backgroundColor: role === type ? AuthUI.colors.primary : 'transparent',
                borderRadius: 14,
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6
            }}
        >
            <MaterialCommunityIcons
                name={icon}
                size={16}
                color={role === type ? '#fff' : AuthUI.colors.textMuted}
            />
            <Text style={{
                color: role === type ? '#fff' : AuthUI.colors.textMuted,
                fontSize: 10,
                fontWeight: '900',
                letterSpacing: 1
            }}>
                {title}
            </Text>
        </TouchableOpacity>
    );

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: AuthUI.colors.bg }}>
            <ScrollView contentContainerStyle={S.container} showsVerticalScrollIndicator={false}>
                <View style={{ height: 40 }} />

                {/* ROLE SWITCHER */}
                <View style={{
                    flexDirection: 'row',
                    backgroundColor: '#F2F2F2',
                    padding: 4,
                    borderRadius: 18,
                    marginBottom: 30
                }}>
                    <RoleTab title="CUSTOMER" type="CUSTOMER" icon="account" />
                    <RoleTab title="VENDOR" type="VENDOR" icon="storefront" />
                    <RoleTab title="RIDER" type="RIDER" icon="bike" />
                </View>

                <View style={S.topSafe}>
                    <Text style={S.title}>Nexus <Text style={{color: AuthUI.colors.primary}}>{role === 'CUSTOMER' ? 'In' : 'Pro'}</Text></Text>
                    <Text style={S.subtitle}>
                        {role === 'CUSTOMER' ? 'Your favorite flavors are waiting.' : `Professional portal for registered ${role.toLowerCase()}s.`}
                    </Text>
                </View>

                <View style={S.formCard}>
                    {role === 'CUSTOMER' ? (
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
                    ) : (
                        <View style={S.inputGroup}>
                            <Text style={S.label}>Registered Phone Number</Text>
                            <View style={S.inputWrapper}>
                                <Feather name="phone" size={20} color={AuthUI.colors.primary} />
                                <TextInput
                                    style={S.input}
                                    placeholder="080 000 0000"
                                    keyboardType="phone-pad"
                                    onChangeText={setPhone}
                                    value={phone}
                                    placeholderTextColor="#BDC3C7"
                                />
                            </View>
                        </View>
                    )}

                    <View style={S.inputGroup}>
                        <Text style={S.label}>{role === 'CUSTOMER' ? 'Password' : 'Security PIN'}</Text>
                        <View style={S.inputWrapper}>
                            <Feather name="lock" size={20} color={AuthUI.colors.primary} />
                            <TextInput
                                style={S.input}
                                placeholder={role === 'CUSTOMER' ? "••••••••" : "4-6 Digit PIN"}
                                secureTextEntry
                                onChangeText={setPassword}
                                value={password}
                                placeholderTextColor="#BDC3C7"
                                keyboardType={role === 'CUSTOMER' ? 'default' : 'number-pad'}
                            />
                        </View>

                        {role === 'CUSTOMER' && (
                            <TouchableOpacity
                                onPress={() => router.push('/(auth)/forgot-password')}
                                style={{ alignSelf: 'flex-end', paddingTop: 10 }}
                            >
                                <Text style={{ color: AuthUI.colors.textMuted, fontSize: 13, fontWeight: '700' }}>Forgot Password?</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <TouchableOpacity
                        style={S.mainButton}
                        onPress={handleAuth}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <>
                                <Text style={S.buttonText}>AUTHENTICATE</Text>
                                <Feather name="check-circle" size={18} color="#fff" />
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {role === 'CUSTOMER' ? (
                    <Link href="/(auth)/signup" asChild>
                        <TouchableOpacity style={S.footer}>
                            <Text style={S.footerText}>New here? <Text style={S.footerLink}>Create Account</Text></Text>
                        </TouchableOpacity>
                    </Link>
                ) : (
                    <View style={S.footer}>
                        <Text style={S.footerText}>Authorized Access Only</Text>
                        <Text style={{color: AuthUI.colors.textMuted, fontSize: 11, marginTop: 4}}>Contact Admin if you cannot sign in.</Text>
                    </View>
                )}

                <View style={{ height: 40 }} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}