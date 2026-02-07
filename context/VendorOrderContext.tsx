'use client';
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/supabase';
import * as Haptics from 'expo-haptics';

interface VendorOrderContextType {
    vendorOrders: any[];
    loadingVendor: boolean;
    refreshVendorOrders: () => Promise<void>;
}

const VendorOrderContext = createContext<VendorOrderContextType | undefined>(undefined);

export function VendorOrderProvider({ children }: { children: React.ReactNode }) {
    const [vendorOrders, setVendorOrders] = useState<any[]>([]);
    const [loadingVendor, setLoadingVendor] = useState(true);
    const [restaurantId, setRestaurantId] = useState<string | null>(null);

    // 1. First, find the restaurant owned by this user
    const fetchVendorOrders = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get the restaurant ID first
        const { data: restaurant } = await supabase
            .from('restaurants')
            .select('id')
            .eq('owner_id', user.id)
            .maybeSingle();

        if (restaurant) {
            setRestaurantId(restaurant.id);
            const { data: orders } = await supabase
                .from('orders')
                .select('*')
                .eq('restaurant_id', restaurant.id)
                .not('status', 'in', '("delivered","cancelled")')
                .order('created_at', { ascending: false });

            setVendorOrders(orders || []);
        }
        setLoadingVendor(false);
    };

    useEffect(() => {
        fetchVendorOrders();

        // 2. Realtime subscription: Listen for any changes to the orders table
        const subscription = supabase
            .channel('vendor-orders-channel')
            .on('postgres_changes', {
                event: '*', // Listen for inserts (new orders) and updates (status changes)
                schema: 'public',
                table: 'orders',
            }, (payload) => {
                // Only refresh if the order belongs to this vendor's restaurant
                if (payload.new.restaurant_id === restaurantId || payload.old?.restaurant_id === restaurantId) {
                    fetchVendorOrders();
                    if (payload.eventType === 'INSERT') {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [restaurantId]);

    return (
        <VendorOrderContext.Provider value={{
            vendorOrders,
            loadingVendor,
            refreshVendorOrders: fetchVendorOrders
        }}>
            {children}
        </VendorOrderContext.Provider>
    );
}

export const useVendorOrders = () => {
    const context = useContext(VendorOrderContext);
    if (!context) throw new Error('useVendorOrders must be used within VendorOrderProvider');
    return context;
};