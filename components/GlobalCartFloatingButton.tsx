import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Pressable, Platform, Animated } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useCart } from "@/context/CartContext";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

export default function GlobalCartFloatingButton() {
    const { items } = useCart();
    const router = useRouter();
    const pathname = usePathname();
    const insets = useSafeAreaInsets();

    // Animation logic
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const totalQty = items.reduce((acc, item) => acc + item.quantity, 0);

    useEffect(() => {
        if (totalQty > 0) {
            Animated.spring(fadeAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 50,
                friction: 7
            }).start();
        } else {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }).start();
        }
    }, [totalQty]);

    // Hide on Cart screen or if empty
    if (totalQty === 0 || pathname === '/cart' || pathname.includes('login')) {
        return null;
    }

    const handlePress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        router.push('/cart');
    };

    return (
        <View style={styles.absoluteWrapper} pointerEvents="box-none">
            <Animated.View
                style={[
                    styles.animatedContainer,
                    {
                        opacity: fadeAnim,
                        transform: [{ scale: fadeAnim }],
                        // Raised height to sit exactly above typical Tab Bar (approx 80-90px)
                        bottom: insets.bottom + (Platform.OS === 'ios' ? 85 : 75)
                    }
                ]}
            >
                <Pressable
                    style={styles.floatingCart}
                    onPress={handlePress}
                >
                    <View style={styles.cartInfo}>
                        <View style={styles.cartCountCircle}>
                            <Text style={styles.cartCountText}>{totalQty}</Text>
                        </View>
                        <Text style={styles.viewCartText}>View Basket</Text>
                    </View>
                    <View style={styles.arrowCircle}>
                        <Feather name="arrow-right" size={18} color="#fff" />
                    </View>
                </Pressable>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    absoluteWrapper: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 999998,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    animatedContainer: {
        width: '100%',
        maxWidth: 500, // For tablet support
    },
    floatingCart: {
        backgroundColor: '#E67E22',
        height: 58,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 15,
        elevation: 12,
    },
    cartInfo: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    cartCountCircle: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12
    },
    cartCountText: {
        fontSize: 14,
        fontWeight: '900',
        color: '#E67E22'
    },
    viewCartText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: -0.3
    },
    arrowCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center'
    }
});