'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/supabase';
import { router } from "expo-router";

interface Profile {
    id: string;
    email: string;
    full_name: string;
    phone_number: string;
    address: string;
    role: string;
    avatar_url?: string;
}

interface UserContextType {
    profile: Profile | null;
    loading: boolean;
    refreshProfile: () => Promise<void>;
    logout: () => Promise<void>;
    getUserById: (userId: string) => Promise<Profile | null>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchProfile = async () => {
        try {
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();

            if (sessionError) throw sessionError;

            const user = session?.user;

            if (!user) {
                setProfile(null);
                setLoading(false);
                return;
            }

            const data = await getUserById(user.id);
            if (data) {
                // Combine DB profile with Auth email
                setProfile({ ...data, email: user.email || '' });
            }

        } catch (error) {
            console.error("UserContext Fetch Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const getUserById = async (userId: string): Promise<Profile | null> => {
        if (!userId) return null;

        try {
            // We use .maybeSingle() to avoid the "JSON object" coercion error
            // if the user doesn't exist or is restricted by RLS.
            const { data, error, status } = await supabase
                .from('profiles')
                .select('id, full_name, phone_number, address, role, avatar_url')
                .eq('id', userId)
                .maybeSingle();

            if (error) {
                console.error(`Supabase Error [Status ${status}]:`, error.message);
                return null;
            }

            if (!data) {
                // Log this specifically to catch RLS issues
                console.warn(`Access Denied or Profile Missing for ID: ${userId}. Check RLS policies.`);
                return null;
            }

            return {
                id: data.id,
                email: '', // Email usually resides in auth.users, not public.profiles
                full_name: data.full_name || 'Unknown User',
                phone_number: data.phone_number || '',
                address: data.address || '',
                role: String(data.role).toLowerCase(), // Convert Enum to lowercase string for consistent logic
                avatar_url: data.avatar_url
            };
        } catch (error) {
            console.error("Critical error in getUserById utility:", error);
            return null;
        }
    };

    useEffect(() => {
        fetchProfile();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                fetchProfile();
            } else if (event === 'SIGNED_OUT') {
                setProfile(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const logout = async () => {
        try {
            await supabase.auth.signOut();
            router.replace('/(auth)/login');
        } catch (error: any) {
            console.error('Error logging out:', error.message);
        }
    };

    return (
        <UserContext.Provider value={{ profile, loading, refreshProfile: fetchProfile, logout, getUserById }}>
            {children}
        </UserContext.Provider>
    );
}

export const useUser = () => {
    const context = useContext(UserContext);
    if (!context) throw new Error('useUser must be used within a UserProvider');
    return context;
};