'use client';
import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StyleSheet, Text, View, TouchableOpacity, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/supabase';
import { Session } from '@supabase/supabase-js';
import { UserProvider } from '@/context/UserContext';
import { CartProvider } from "@/context/CartContext";
import { OrderTrackingProvider, useOrderTracking } from "@/context/OrderTrackingContext";
import { VendorOrderProvider } from "@/context/VendorOrderContext";
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import GlobalCartFloatingButton from "@/components/GlobalCartFloatingButton";

function GlobalToast() {
    const { globalToastMsg, lastUpdatedOrderId, toastAnim } = useOrderTracking();
    const insets = useSafeAreaInsets();
    const router = useRouter();

    if (!globalToastMsg) return null;

    const handlePress = () => {
        if (lastUpdatedOrderId) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push(`/order-details/${lastUpdatedOrderId}`);
        }
    };

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <Animated.View
                style={[
                    styles.modernPillWrapper,
                    {
                        transform: [{ translateY: toastAnim }],
                        top: insets.top + (Platform.OS === 'ios' ? 10 : 20)
                    }
                ]}
            >
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handlePress}
                    style={styles.modernPill}
                >
                    <View style={styles.livePulse} />
                    <View style={styles.pillTextContainer}>
                        <Text style={styles.pillStatusText}>{globalToastMsg}</Text>
                        <Text style={styles.pillSubText}>Tap to track live</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
            </Animated.View>
        </View>
    );
}

export default function RootLayout() {
    const [session, setSession] = useState<Session | null>(null);
    const [initialized, setInitialized] = useState(false);
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setInitialized(true);
        });

        const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => authListener.subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (!initialized) return;

        const inTabs = segments[0] === '(tabs)';
        const inAuth = segments[0] === '(auth)';
        const inVendor = segments[0] === 'vendor';
        const inRider = segments[0] === 'rider';

        const userEmail = session?.user?.email || "";

        // Role Logic
        const isStaff = userEmail.endsWith('@nexus.staff');
        const isRider = userEmail.endsWith('@nexus.rider');

        if (!session) {
            if (!inAuth) {
                router.replace('/(auth)/login');
            }
        } else {
            // WE ARE LOGGED IN
            if (isStaff) {
                // Redirect Staff to Vendor Portal
                if (!inVendor) {
                    console.log("Redirecting Staff to Vendor Portal");
                    router.replace('/vendor');
                }
            } else if (isRider) {
                // Redirect Rider to Rider Portal
                if (!inRider) {
                    console.log("Redirecting Rider to Rider Dashboard");
                    router.replace('/rider');
                }
            } else {
                // Customers should ONLY be in (tabs).
                if (inAuth || inVendor || inRider) {
                    console.log("Redirecting Customer to Home");
                    router.replace('/(tabs)');
                }
            }
        }
    }, [session, initialized, segments]);

    return (
        <SafeAreaProvider>
            <OrderTrackingProvider>
                <VendorOrderProvider>
                    <UserProvider>
                        <CartProvider>
                            <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                                <Stack screenOptions={{ headerShown: false }} />
                                <GlobalToast />
                                <GlobalCartFloatingButton />
                            </View>
                        </CartProvider>
                    </UserProvider>
                </VendorOrderProvider>
            </OrderTrackingProvider>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    modernPillWrapper: {
        position: 'absolute',
        left: 0,
        right: 0,
        zIndex: 999999,
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    modernPill: {
        backgroundColor: '#1A1A1A',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 100,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
        maxWidth: '95%',
    },
    livePulse: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#E67E22',
        marginRight: 10,
    },
    pillTextContainer: { marginRight: 10 },
    pillStatusText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
    },
    pillSubText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 10,
        fontWeight: '500',
    },
});