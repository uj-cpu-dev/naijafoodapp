import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View, Text, Platform } from "react-native";
import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { Feather } from "@expo/vector-icons";
import { useOrderTracking } from '@/context/OrderTrackingContext';

export default function TabLayout() {
    const theme = Colors.light;
    const { activeOrders } = useOrderTracking();

    // The number of active orders
    const activeCount = activeOrders.length;

    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: theme.primary,
                tabBarInactiveTintColor: '#BDC3C7',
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
                    tabBarIcon: ({ color }) => <Feather name="grid" size={22} color={color} />,
                }}
            />

            <Tabs.Screen
                name="search"
                options={{
                    tabBarIcon: ({ color }) => <Feather name="search" size={22} color={color} />,
                }}
            />

            <Tabs.Screen
                name="orders"
                options={{
                    tabBarIcon: ({ color }) => (
                        <View style={styles.iconContainer}>
                            <Feather name="list" size={22} color={color} />
                            {activeCount > 0 && (
                                <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                                    <Text style={styles.badgeText}>
                                        {activeCount > 9 ? '9+' : activeCount}
                                    </Text>
                                </View>
                            )}
                        </View>
                    ),
                }}
            />

            <Tabs.Screen
                name="profile"
                options={{
                    tabBarIcon: ({ color }) => <Feather name="user" size={22} color={color} />,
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