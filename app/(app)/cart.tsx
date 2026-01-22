import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Platform, Alert, TextInput, KeyboardAvoidingView, ActivityIndicator, Pressable } from 'react-native';
import { useCart } from '@/context/CartContext';
import { useUser } from '@/context/UserContext';
import { useRouter, Stack } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/supabase';
import * as Haptics from 'expo-haptics';
import {AuthUI} from "@/constants/AuthStyles";
import EmptyState from '@/components/EmptyState';
import {useOrderTracking} from "@/context/OrderTrackingContext"; // Import the new component

export default function CartScreen() {
    const { items, totalAmount, updateQuantity, clearCart } = useCart();
    const { profile } = useUser();
    const router = useRouter();
    const { fetchActiveOrders } = useOrderTracking();
    const [notes, setNotes] = useState('');
    const [isprocessing, setIsProcessing] = useState(false);

    // Pricing constants based on your original logic
    const DELIVERY_FEE = items.length > 0 ? 55000 : 0;
    const SERVICE_FEE = items.length > 0 ? 12000 : 0;
    const grandTotal = useMemo(() => totalAmount + DELIVERY_FEE + SERVICE_FEE, [totalAmount]);

    const formatNaira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;

    const handleCheckout = async () => {
        if (items.length === 0) return;

        if (!profile?.address) {
            Alert.alert(
                "Delivery Address Missing",
                "We need to know where to bring your food! Please update your address in your profile.",
                [{ text: "Go to Profile", onPress: () => router.push('/profile') }]
            );
            return;
        }

        setIsProcessing(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();

            // 1. Create the primary order record
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert({
                    customer_id: user?.id,
                    restaurant_id: items[0].restaurant_id,
                    total_amount: grandTotal,
                    status: 'pending',
                    delivery_address: profile.address,
                    delivery_landmark: notes // Using notes as the landmark/instruction
                })
                .select().single();

            if (orderError) throw orderError;

            // 2. Prepare order items for batch insertion
            const orderItems = items.map(item => ({
                order_id: order.id,
                menu_item_id: item.id,
                quantity: item.quantity,
                unit_price_in_kobo: item.price_in_kobo
            }));

            const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
            if (itemsError) throw itemsError;

            await fetchActiveOrders();

            // 3. Success Actions
            if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            clearCart(); // Wipe the cart now that DB has the order

            Alert.alert(
                "Order Placed!",
                "Your meal is being prepared. You can track it in real-time now.",
                [{
                    text: "Track Order",
                    onPress: () => router.push(`/order-details/${order.id}`)
                }]
            );

        } catch (error: any) {
            console.error("Checkout Error:", error);
            Alert.alert("Checkout Failed", error.message || "Something went wrong. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* --- HEADER --- */}
            <View style={styles.customHeader}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Feather name="arrow-left" size={28} color={AuthUI.colors.dark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Order Review</Text>
                <View style={styles.rawIcon} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[styles.listPadding, items.length === 0 && { flex: 1 }]}
                    ListHeaderComponent={
                        items.length > 0 ? (
                            <View style={styles.headerSection}>
                                <View style={styles.titleRow}>
                                    <Text style={styles.summaryTitle}>Your Basket</Text>
                                    <TouchableOpacity onPress={() => clearCart()} style={styles.clearBtn}>
                                        <Text style={styles.clearBtnText}>Clear All</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.deliveryBadge}>
                                    <View style={styles.orangeIconWrap}>
                                        <MaterialCommunityIcons name="map-marker-radius" size={20} color="#E67E22" />
                                    </View>
                                    <View style={{ marginLeft: 12, flex: 1 }}>
                                        <Text style={styles.deliveringToLabel}>DELIVERING TO</Text>
                                        <Text style={styles.deliveryText} numberOfLines={1}>
                                            {profile?.address || "Please set your address..."}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ) : null
                    }
                    renderItem={({ item }) => (
                        <View style={styles.cartItem}>
                            <View style={styles.itemMain}>
                                <Text style={styles.itemName}>{item.name}</Text>
                                <Text style={styles.restaurantTag}>{item.restaurant_name}</Text>
                                <Text style={styles.itemPrice}>{formatNaira(item.price_in_kobo * item.quantity)}</Text>
                            </View>

                            <View style={styles.quantityContainer}>
                                <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity - 1)} style={styles.qtyBtn}>
                                    <Feather
                                        name={item.quantity === 1 ? "trash-2" : "minus"}
                                        size={14}
                                        color={item.quantity === 1 ? "#E74C3C" : "#E67E22"}
                                    />
                                </TouchableOpacity>
                                <Text style={styles.qtyText}>{item.quantity}</Text>
                                <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity + 1)} style={styles.qtyBtn}>
                                    <Feather name="plus" size={14} color="#E67E22" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                    ListEmptyComponent={
                        <EmptyState
                            icon="cart-off"
                            title="Your basket is empty"
                            description="Looks like you haven't added anything to your cart yet. Browse our top restaurants to find something delicious!"
                            buttonText="Browse Restaurants"
                            onPress={() => router.push('/')}
                        />
                    }
                />

                {/* --- FANCY STICKY FOOTER --- */}
                {items.length > 0 && (
                    <View style={styles.stickyFooter}>
                        <View style={styles.fancyBreakdown}>
                            <View style={styles.breakdownRow}>
                                <Text style={styles.breakdownLabel}>Subtotal</Text>
                                <Text style={styles.breakdownValue}>{formatNaira(totalAmount)}</Text>
                            </View>
                            <View style={styles.breakdownRow}>
                                <Text style={styles.breakdownLabel}>Delivery Fee</Text>
                                <Text style={styles.breakdownValue}>{formatNaira(DELIVERY_FEE)}</Text>
                            </View>
                            <View style={styles.breakdownRow}>
                                <Text style={styles.breakdownLabel}>Service Fee</Text>
                                <Text style={styles.breakdownValue}>{formatNaira(SERVICE_FEE)}</Text>
                            </View>
                            <View style={styles.dottedDivider} />
                        </View>

                        <TextInput
                            style={styles.notesInput}
                            placeholder="Gate code, landmark, or instructions..."
                            placeholderTextColor="#BDC3C7"
                            value={notes}
                            onChangeText={setNotes}
                            returnKeyType="done"
                        />

                        <TouchableOpacity
                            style={[styles.confirmButton, isprocessing && { backgroundColor: '#BDC3C7' }]}
                            onPress={handleCheckout}
                            disabled={isprocessing}
                            activeOpacity={0.9}
                        >
                            {isprocessing ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <View style={styles.btnContent}>
                                    <Text style={styles.confirmText}>Place Order</Text>
                                    <View style={styles.btnDivider} />
                                    <Text style={styles.confirmText}>{formatNaira(grandTotal)}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>
                )}
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    customHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, height: 60 },
    headerTitle: { fontSize: 16, fontWeight: '700', color: '#2C3E50' },
    rawIcon: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },

    headerSection: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 20 },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    summaryTitle: { fontSize: 32, fontWeight: '800', color: '#2C3E50', letterSpacing: -1 },

    deliveryBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF5EB', padding: 14, borderRadius: 18, borderWidth: 1, borderColor: '#FFE0C2' },
    orangeIconWrap: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
    deliveringToLabel: { fontSize: 10, fontWeight: '800', color: '#E67E22', letterSpacing: 0.8 },
    deliveryText: { fontSize: 13, color: '#2C3E50', fontWeight: '700', marginTop: 1 },

    clearBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#FDECEA', borderRadius: 8 },
    clearBtnText: { color: '#E74C3C', fontWeight: '800', fontSize: 11, textTransform: 'uppercase' },

    listPadding: { paddingBottom: 20 },
    cartItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 24, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
    itemMain: { flex: 1 },
    itemName: { fontSize: 16, fontWeight: '700', color: '#2C3E50' },
    restaurantTag: { fontSize: 12, color: '#95A5A6', fontWeight: '600', marginVertical: 4 },
    itemPrice: { fontSize: 15, fontWeight: '800', color: '#27AE60' },

    quantityContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 14, padding: 4, borderWidth: 1, borderColor: '#F2F4F5' },
    qtyBtn: { width: 30, height: 30, backgroundColor: '#fff', borderRadius: 10, justifyContent: 'center', alignItems: 'center', elevation: 1 },
    qtyText: { fontSize: 15, fontWeight: '800', color: '#2C3E50', marginHorizontal: 12 },

    stickyFooter: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 25,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F9FAFB',
        shadowColor: '#000', shadowOffset: { width: 0, height: -15 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 20
    },
    fancyBreakdown: { marginBottom: 15 },
    breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    breakdownLabel: { color: '#95A5A6', fontSize: 14, fontWeight: '600' },
    breakdownValue: { color: '#2C3E50', fontWeight: '700', fontSize: 14 },
    dottedDivider: { height: 1, borderBottomWidth: 1, borderBottomColor: '#F2F4F5', borderStyle: 'dashed', marginTop: 12, marginBottom: 5 },

    notesInput: {
        backgroundColor: '#F9FAFB', borderRadius: 15, padding: 15, fontSize: 14, color: '#2C3E50', marginBottom: 20, borderWidth: 1, borderColor: '#F2F4F5'
    },

    confirmButton: { backgroundColor: '#E67E22', paddingVertical: 18, borderRadius: 20, alignItems: 'center', elevation: 4, shadowColor: '#E67E22', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 10 },
    btnContent: { flexDirection: 'row', alignItems: 'center' },
    confirmText: { color: '#fff', fontSize: 17, fontWeight: '800' },
    btnDivider: { width: 1.5, height: 16, backgroundColor: 'rgba(255,255,255,0.4)', marginHorizontal: 15 },
});
