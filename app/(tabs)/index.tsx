import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity, FlatList, ScrollView, TextInput, Animated } from 'react-native';
import { supabase } from '@/supabase';
import { useRouter } from 'expo-router';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from "@/context/UserContext";
import { useOrderTracking } from '@/context/OrderTrackingContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EmptyState from '@/components/EmptyState';

interface Restaurant {
    id: string;
    name: string;
    description: string;
    landmark: string;
    cuisine_type: string;
}

const CATEGORIES = ["All", "Native", "Fast Food", "Continental", "Drinks", "Pastries"];
const RECENT_SEARCH_KEY = '@recent_searches';
const POPULAR_SUGGESTIONS = [
    { name: "Jollof Rice", icon: "rice" },
    { name: "Egusi Soup", icon: "pot-steam" },
    { name: "Amala & Ewedu", icon: "bowl-mix" },
    { name: "Suya", icon: "fire" },
    { name: "Pounded Yam", icon: "shimmer" },
    { name: "Asun", icon: "food-drumstick" }
];

// Progress Mapping based on your OrderDetails steps
const getProgress = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'pending') return 0.15;
    if (s === 'preparing') return 0.4;
    if (s === 'ready') return 0.6;
    if (s === 'out_for_delivery') return 0.85;
    if (s === 'delivered') return 1;
    return 0.05;
};

export default function HomeScreen() {
    const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>([]);
    const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([]);
    // Logic: Use context for activeOrders instead of local state
    const { activeOrders, fetchActiveOrders } = useOrderTracking();
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [loading, setLoading] = useState(true);

    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const { profile, loading: userLoading, logout } = useUser();
    const router = useRouter();

    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            const { data: resData } = await supabase.from('restaurants').select('*').eq('is_active', true);
            if (resData) {
                setAllRestaurants(resData);
                setFilteredRestaurants(resData);
            }
            await loadSearchMetrics();
            setLoading(false);
        }
        loadData();

        // HEARTBEAT PULSE ANIMATION
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.2, duration: 1000, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
            ])
        ).start();
    }, []);

    useEffect(() => {
        let result = allRestaurants;
        if (selectedCategory !== "All") {
            result = result.filter(r => r.cuisine_type.toLowerCase().includes(selectedCategory.toLowerCase()));
        }
        if (searchQuery.trim().length > 0) {
            const query = searchQuery.toLowerCase();
            result = result.filter(r => r.name.toLowerCase().includes(query) || r.cuisine_type.toLowerCase().includes(query));
        }
        setFilteredRestaurants(result);
    }, [selectedCategory, searchQuery, allRestaurants]);

    useEffect(() => {
        if (profile?.id) {
            fetchActiveOrders();
        }
    }, [profile?.id]);

    const loadSearchMetrics = async () => {
        try {
            const recent = await AsyncStorage.getItem(RECENT_SEARCH_KEY);
            if (recent) setRecentSearches(JSON.parse(recent));
        } catch (e) { console.error(e); }
    };

    const handleSearchSubmit = async () => {
        const term = searchQuery.trim();
        if (term.length < 2) return;
        try {
            let newRecent = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
            setRecentSearches(newRecent);
            await AsyncStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(newRecent));
        } catch (e) { console.error(e); }
        setIsSearchFocused(false);
    };

    if (loading || (userLoading && !profile)) {
        return <View style={styles.loadingContainer}><ActivityIndicator size="small" color="#E67E22" /></View>;
    }

    return (
        <SafeAreaView style={styles.mainContainer} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.push('/profile')}>
                    <View style={styles.deliveryBadge}>
                        <View style={styles.orangeIconWrap}><MaterialCommunityIcons name="map-marker-radius" size={20} color="#E67E22" /></View>
                        <View style={{ marginLeft: 12 }}>
                            <Text style={styles.deliveringToLabel}>DELIVER TO</Text>
                            <Text style={styles.deliveryText} numberOfLines={1}>{profile?.address || "Set delivery address"}</Text>
                        </View>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                    <Ionicons name="power-outline" size={24} color="#E74C3C" />
                </TouchableOpacity>
            </View>

            {/* ACTIVE ORDERS SECTION WITH PROGRESS BARS */}
            {activeOrders.length > 0 && (
                <View style={styles.activeOrdersSection}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={styles.sectionSmallTitle}>ACTIVE ORDERS ({activeOrders.length})</Text>
                        {activeOrders.length > 1 && <Text style={styles.viewAll} onPress={() => router.push(`/orders`)}>View All</Text>}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={315} decelerationRate="fast" contentContainerStyle={{ paddingLeft: 20 }}>
                        {activeOrders.map((order) => (
                            <TouchableOpacity key={order.id} style={styles.orderCard} onPress={() => router.push(`/order-details/${order.id}`)}>
                                <View style={styles.cardTop}>
                                    <View style={styles.iconContainer}>
                                        <MaterialCommunityIcons name="bike-fast" size={22} color="#E67E22" />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <Text style={styles.orderResName} numberOfLines={1}>{order.restaurants?.name}</Text>
                                        <Text style={styles.orderStatusText}>{order.status.replace(/_/g, ' ').toUpperCase()}</Text>
                                    </View>
                                    <Animated.View style={[styles.liveDot, { transform: [{ scale: pulseAnim }] }]} />
                                </View>

                                {/* Progress Bar */}
                                <View style={styles.progressContainer}>
                                    <View style={styles.progressBg}>
                                        <View style={[styles.progressFill, { width: `${getProgress(order.status) * 100}%` }]} />
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            )}

            <FlatList
                data={filteredRestaurants}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listPadding}
                ListHeaderComponent={
                    <View>
                        <Text style={styles.greeting}>Wetin you wan <Text style={{ color: '#E67E22' }}>chop today?</Text></Text>
                        <View style={[styles.searchBar, isSearchFocused && styles.searchBarActive]}>
                            <Feather name="search" size={18} color="#E67E22" />
                            <TextInput
                                style={styles.searchPrompt}
                                placeholder="Search food or restaurants..."
                                placeholderTextColor="#BDC3C7"
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                onFocus={() => setIsSearchFocused(true)}
                                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                                onEndEditing={handleSearchSubmit}
                            />
                        </View>

                        {isSearchFocused && (
                            <View style={styles.suggestionsDropdown}>
                                <Text style={styles.suggestionTitle}>POPULAR SUGGESTIONS</Text>
                                <View style={styles.suggestionsGrid}>
                                    {POPULAR_SUGGESTIONS.map((food, index) => (
                                        <TouchableOpacity key={index} style={styles.suggestionChip} onPress={() => { setSearchQuery(food.name); handleSearchSubmit(); }}>
                                            <MaterialCommunityIcons name={food.icon as any} size={14} color="#E67E22" style={{marginRight: 6}} />
                                            <Text style={styles.suggestionText}>{food.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                            {CATEGORIES.map((cat) => (
                                <TouchableOpacity key={cat} style={[styles.catChip, selectedCategory === cat && styles.catChipActive]} onPress={() => setSelectedCategory(cat)}>
                                    <Text style={[styles.catChipText, selectedCategory === cat && styles.catChipTextActive]}>{cat}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                }
                ListEmptyComponent={
                    <EmptyState
                        icon={searchQuery ? "map-search-outline" : "food-off-outline"}
                        title={searchQuery ? "No results found" : "No restaurants available"}
                        description={searchQuery
                            ? `We couldn't find anything for "${searchQuery}". Try checking your spelling or search for something else.`
                            : "There are no restaurants available in this category at the moment. Please check back later!"
                        }
                        buttonText={searchQuery ? "Clear Search" : "Refresh List"}
                        onPress={() => {
                            if (searchQuery) {
                                setSearchQuery("");
                                setSelectedCategory("All");
                            } else {
                                fetchActiveOrders();
                            }
                        }}
                    />
                }
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.miniCard} activeOpacity={0.7} onPress={() => router.push(`/restaurant/${item.id}`)}>
                        <View style={styles.imageLeft}><MaterialCommunityIcons name="food" size={30} color="#F2F4F5" /></View>
                        <View style={styles.contentRight}>
                            <View style={styles.cardHeader}>
                                <Text style={styles.resName}>{item.name}</Text>
                                <View style={styles.ratingRow}><Ionicons name="star" size={12} color="#F1C40F" /><Text style={styles.resRating}> 4.8</Text></View>
                            </View>
                            <Text style={styles.resType} numberOfLines={1}>{item.cuisine_type} • {item.landmark}</Text>
                            <View style={styles.resDetails}>
                                <View style={styles.detailItem}><Feather name="clock" size={12} color="#27AE60" /><Text style={styles.detailTextGreen}> 25 min</Text></View>
                                <View style={styles.dot} />
                                <View style={styles.detailItem}><MaterialCommunityIcons name="bike" size={14} color="#E67E22" /><Text style={styles.detailText}> ₦500 delivery</Text></View>
                            </View>
                        </View>
                    </TouchableOpacity>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: '#fff' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 15 },
    listPadding: { paddingHorizontal: 20, paddingBottom: 30 },
    greeting: { fontSize: 24, color: '#2C3E50', fontWeight: '600', marginTop: 10, marginBottom: 20 },
    activeOrdersSection: { marginBottom: 20 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 12, alignItems: 'center' },
    sectionSmallTitle: { fontSize: 10, fontWeight: '800', color: '#BDC3C7', letterSpacing: 1 },
    viewAll: { fontSize: 12, color: '#E67E22', fontWeight: '700' },
    orderCard: { backgroundColor: '#fff', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F2F4F5', width: 300, marginRight: 15, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, elevation: 2 },
    cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    iconContainer: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF5EB', justifyContent: 'center', alignItems: 'center' },
    orderResName: { fontSize: 14, fontWeight: '700', color: '#2C3E50' },
    orderStatusText: { fontSize: 10, fontWeight: '800', color: '#E67E22', marginTop: 2 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#27AE60' },
    progressContainer: { width: '100%' },
    progressBg: { height: 6, backgroundColor: '#F2F4F5', borderRadius: 3, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: '#E67E22', borderRadius: 3 },
    searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 14, paddingHorizontal: 15, height: 50, borderWidth: 1, borderColor: '#F2F4F5' },
    searchBarActive: { borderColor: '#E67E22', backgroundColor: '#fff' },
    searchPrompt: { flex: 1, marginLeft: 10, fontSize: 15, color: '#2C3E50' },
    suggestionsDropdown: { backgroundColor: '#fff', borderRadius: 14, padding: 15, marginTop: 8, borderWidth: 1, borderColor: '#F2F4F5', elevation: 3 },
    suggestionTitle: { fontSize: 10, fontWeight: '800', color: '#BDC3C7', marginBottom: 12 },
    suggestionsGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    suggestionChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF5EB', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginRight: 8, marginBottom: 8 },
    suggestionText: { fontSize: 12, fontWeight: '700', color: '#E67E22' },
    catScroll: { marginVertical: 20 },
    catChip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: '#fff', marginRight: 10, borderWidth: 1, borderColor: '#F2F4F5' },
    catChipActive: { backgroundColor: '#E67E22', borderColor: '#E67E22' },
    catChipText: { fontSize: 13, fontWeight: '600', color: '#7F8C8D' },
    catChipTextActive: { color: '#fff' },
    deliveryBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF5EB', padding: 12, borderRadius: 16 },
    orangeIconWrap: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
    deliveringToLabel: { fontSize: 9, fontWeight: '800', color: '#E67E22' },
    deliveryText: { fontSize: 12, color: '#2C3E50', fontWeight: '700' },
    logoutBtn: { marginLeft: 'auto', padding: 10 },
    miniCard: { flexDirection: 'row', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
    imageLeft: { width: 75, height: 75, borderRadius: 14, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center' },
    contentRight: { flex: 1, marginLeft: 16 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
    resName: { fontSize: 16, fontWeight: '700', color: '#2C3E50' },
    ratingRow: { flexDirection: 'row', alignItems: 'center' },
    resRating: { fontSize: 13, fontWeight: '700' },
    resType: { fontSize: 13, color: '#95A5A6', marginTop: 2 },
    resDetails: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
    detailItem: { flexDirection: 'row', alignItems: 'center' },
    detailText: { fontSize: 12, color: '#7F8C8D' },
    detailTextGreen: { fontSize: 12, color: '#27AE60', fontWeight: '700' },
    dot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#D5DBDB', marginHorizontal: 8 }
});