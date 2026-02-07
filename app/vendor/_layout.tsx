'use client';
import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View, Text, Platform } from "react-native";
import { HapticTab } from '@/components/haptic-tab';
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import {useVendorOrders} from "@/context/VendorOrderContext";

export default function VendorTabLayout() {
    const activeColor = '#1C1C1E';
    const inactiveColor = '#BDC3C7';
    const accentColor = '#E67E22';

    // Get live orders from context
    const { vendorOrders } = useVendorOrders();
    const activeQueueCount = vendorOrders.length;

    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: activeColor,
                tabBarInactiveTintColor: inactiveColor,
                headerShown: false,
                tabBarButton: HapticTab,
                tabBarShowLabel: false,
                tabBarStyle: {
                    backgroundColor: '#FFFFFF',
                    borderTopWidth: 1,
                    borderTopColor: '#F2F4F5',
                    height: Platform.OS === 'ios' ? 90 : 70,
                    paddingTop: 10,
                },
            }}>

            <Tabs.Screen
                name="index"
                options={{
                    tabBarIcon: ({ color, focused }) => (
                        <View style={styles.iconContainer}>
                            <MaterialCommunityIcons
                                name={focused ? "view-dashboard" : "view-dashboard-outline"}
                                size={24}
                                color={color}
                            />
                            {activeQueueCount > 0 && (
                                <View style={[styles.badge, { backgroundColor: accentColor }]}>
                                    <Text style={styles.badgeText}>
                                        {activeQueueCount > 9 ? '9+' : activeQueueCount}
                                    </Text>
                                </View>
                            )}
                        </View>
                    ),
                }}
            />

            <Tabs.Screen
                name="menu"
                options={{
                    tabBarIcon: ({ color }) => <Feather name="list" size={22} color={color} />,
                }}
            />

            <Tabs.Screen
                name="insights"
                options={{
                    tabBarIcon: ({ color }) => <Feather name="bar-chart-2" size={22} color={color} />,
                }}
            />

            <Tabs.Screen
                name="support"
                options={{
                    tabBarIcon: ({ color }) => <Feather name="headphones" size={22} color={color} />,
                }}
            />

            {/* Hidden Route for Details */}
            <Tabs.Screen
                name="order/[id]"
                options={{
                    href: null,
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    iconContainer: {
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -6,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 4,
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '900',
        textAlign: 'center',
        lineHeight: 11,
    },
});