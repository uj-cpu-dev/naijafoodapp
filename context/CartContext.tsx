import React, { createContext, useContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { supabase } from '@/supabase';

interface CartItem {
    id: string;
    name: string;
    price_in_kobo: number;
    quantity: number;
    restaurant_id: string;
    restaurant_name?: string;
    prep_time?: string;
}

interface Profile {
    full_name: string;
    phone_number: string;
    address: string;
    role: string;
}

interface CartContextType {
    items: CartItem[];
    profile: Profile | null;
    addToCart: (product: any) => void;
    removeFromCart: (productId: string) => void;
    updateQuantity: (productId: string, quantity: number) => void;
    totalAmount: number;
    clearCart: () => void;
    refreshProfile: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [profile, setProfile] = useState<Profile | null>(null);

    const fetchProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
            .from('profiles')
            .select('full_name, phone_number, address, role')
            .eq('id', user.id)
            .single();

        if (data) setProfile(data as Profile);
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const addToCart = (product: any) => {
        // --- MULTI-RESTAURANT VALIDATION LOGIC ---
        if (items.length > 0 && items[0].restaurant_id !== product.restaurant_id) {
            Alert.alert(
                "Start new basket?",
                `Your basket already contains items from ${items[0].restaurant_name || 'another restaurant'}. Do you want to clear it and add this instead?`,
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Start New",
                        onPress: () => {
                            // Clear and then add the new item
                            setItems([{
                                id: product.id,
                                name: product.name,
                                price_in_kobo: product.price_in_kobo,
                                restaurant_id: product.restaurant_id,
                                quantity: product.quantity || 1, // Respect quantity if passed (for reorders)
                                restaurant_name: product.restaurant_name || 'Restaurant',
                                prep_time: product.prep_time || '25-35 mins'
                            }]);
                        },
                        style: "destructive"
                    }
                ]
            );
            return; // Stop the standard execution
        }

        // --- STANDARD ADD LOGIC ---
        setItems((prev) => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + (product.quantity || 1) } : i);
            }
            return [...prev, {
                id: product.id,
                name: product.name,
                price_in_kobo: product.price_in_kobo,
                restaurant_id: product.restaurant_id,
                quantity: product.quantity || 1,
                restaurant_name: product.restaurant_name || 'Restaurant',
                prep_time: product.prep_time || '25-35 mins'
            }];
        });
    };

    const removeFromCart = (productId: string) => {
        setItems((prev) => prev.filter(item => item.id !== productId));
    };

    const updateQuantity = (productId: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }
        setItems((prevItems) =>
            prevItems.map((item) =>
                item.id === productId ? { ...item, quantity: quantity } : item
            )
        );
    };

    const clearCart = () => setItems([]);
    const totalAmount = items.reduce((sum, i) => sum + (i.price_in_kobo * i.quantity), 0);

    return (
        <CartContext.Provider value={{
            items,
            profile,
            addToCart,
            removeFromCart,
            updateQuantity,
            totalAmount,
            clearCart,
            refreshProfile: fetchProfile
        }}>
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) throw new Error('useCart must be used within a CartProvider');
    return context;
};