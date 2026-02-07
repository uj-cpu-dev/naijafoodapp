import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Supabase credentials missing! Check your .env file.");
}

/**
 * For Web SSR (Server Side Rendering) compatibility:
 * We check if we are in a browser environment (window is defined)
 * otherwise we fallback to a dummy storage or AsyncStorage.
 */
const isWeb = Platform.OS === 'web';
const safeLocalStorage = typeof window !== 'undefined' ? window.localStorage : undefined;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        // Use localStorage on web, AsyncStorage on mobile
        storage: isWeb ? safeLocalStorage : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: isWeb, // Set to true for web to handle OAuth redirects
    },
});