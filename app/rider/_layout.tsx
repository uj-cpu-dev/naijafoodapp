import React from 'react';
import { Tabs } from 'expo-router';
import {Feather, Ionicons, MaterialCommunityIcons} from '@expo/vector-icons';

export default function RiderTabLayout() {
    return (
        <Tabs screenOptions={{
            headerShown: false,
            tabBarStyle: {
                backgroundColor: '#000',
                borderTopColor: '#1C1C1E',
                height: 65,
                paddingBottom: 10,
            },
            tabBarActiveTintColor: '#E67E22',
            tabBarInactiveTintColor: '#8E8E93',
            tabBarLabelStyle: {
                fontSize: 10,
                fontWeight: '700',
            },
        }}>
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Mission',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="target" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="history"
                options={{
                    title: 'History',
                    tabBarIcon: ({ color, size }) => (
                        <Feather name="list" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="wallet"
                options={{
                    title: 'Earnings',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="wallet-outline" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Account',
                    tabBarIcon: ({ color, size }) => (
                        <Feather name="user" size={size} color={color} />
                    ),
                }}
            />
        </Tabs>
    );
}