import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { supabase } from '@/supabase';
import * as Haptics from 'expo-haptics';

interface OrderTrackingContextType {
    activeOrders: any[];
    fetchActiveOrders: () => Promise<void>;
    loadingOrders: boolean;
    globalToastMsg: string | null;
    lastUpdatedOrderId: string | null;
    toastAnim: Animated.Value;
}

const OrderTrackingContext = createContext<OrderTrackingContextType | undefined>(undefined);

export function OrderTrackingProvider({ children }: { children: React.ReactNode }) {
    const [activeOrders, setActiveOrders] = useState<any[]>([]);
    const [loadingOrders, setLoadingOrders] = useState(true);
    const [globalToastMsg, setGlobalToastMsg] = useState<string | null>(null);
    const [lastUpdatedOrderId, setLastUpdatedOrderId] = useState<string | null>(null);

    const ordersRef = useRef<any[]>([]);
    const toastAnim = useRef(new Animated.Value(150)).current;

    useEffect(() => { ordersRef.current = activeOrders; }, [activeOrders]);

    const showGlobalToast = (message: string, orderId: string) => {
        toastAnim.setValue(150);
        setGlobalToastMsg(message);
        setLastUpdatedOrderId(orderId);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        Animated.sequence([
            Animated.spring(toastAnim, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
            Animated.delay(5000),
            Animated.timing(toastAnim, { toValue: 150, duration: 400, useNativeDriver: true }),
        ]).start(() => {
            setGlobalToastMsg(null);
            setLastUpdatedOrderId(null);
        });
    };

    const fetchActiveOrders = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
            .from('orders')
            .select('id, status, restaurant_id, restaurants(name)')
            .eq('customer_id', user.id)
            .not('status', 'in', '("delivered","cancelled")');

        setActiveOrders(data || []);
        setLoadingOrders(false);
    };

    useEffect(() => {
        fetchActiveOrders();

        const { data: { subscription: authListener } } = supabase.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_IN') {
                fetchActiveOrders();
            } else if (event === 'SIGNED_OUT') {
                setActiveOrders([]);
            }
        });

        const subscription = supabase
            .channel('global-order-updates')
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'orders',
            }, (payload) => {
                if (payload.new.status !== payload.old.status) {
                    const affectedOrder = ordersRef.current.find(o => o.id === payload.new.id);
                    const restaurantName = affectedOrder?.restaurants?.name || "Order Update";

                    showGlobalToast(
                        `${restaurantName}: ${payload.new.status.toUpperCase()}`,
                        payload.new.id
                    );
                    fetchActiveOrders();
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
            authListener.unsubscribe();
        };
    }, []);

    return (
        <OrderTrackingContext.Provider value={{
            activeOrders, fetchActiveOrders, loadingOrders,
            globalToastMsg, lastUpdatedOrderId, toastAnim
        }}>
            {children}
        </OrderTrackingContext.Provider>
    );
}

export const useOrderTracking = () => {
    const context = useContext(OrderTrackingContext);
    if (!context) throw new Error('useOrderTracking must be used within OrderTrackingProvider');
    return context;
};