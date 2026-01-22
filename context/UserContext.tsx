import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/supabase';
import { router } from "expo-router";

interface Profile {
    full_name: string;
    phone_number: string;
    address: string;
    role: string;
}

interface UserContextType {
    profile: Profile | null;
    loading: boolean;
    refreshProfile: () => Promise<void>;
    logout: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchProfile = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const user = session?.user;

            if (!user) {
                setProfile(null);
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from('profiles')
                .select('full_name, phone_number, address, role')
                .eq('id', user.id)
                .single();

            if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "no rows found"

            if (data) {
                setProfile(data as Profile);
            }
        } catch (error) {
            console.error("UserContext Fetch Error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Initial fetch on mount
        fetchProfile();

        // Listen for Auth changes (Login/Logout)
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
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            router.replace('/(auth)/login');
        } catch (error: any) {
            console.error('Error logging out:', error.message);
        }
    };

    return (
        <UserContext.Provider value={{ profile, loading, refreshProfile: fetchProfile, logout }}>
            {children}
        </UserContext.Provider>
    );
}

export const useUser = () => {
    const context = useContext(UserContext);
    if (!context) throw new Error('useUser must be used within a UserProvider');
    return context;
};