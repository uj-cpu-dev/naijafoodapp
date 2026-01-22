import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, Modal, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/supabase';
import * as Haptics from 'expo-haptics';

interface RatingModalProps {
    isVisible: boolean;
    order: any;
    onClose: () => void;
}

export default function RatingModal({ isVisible, order, onClose }: RatingModalProps) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (rating === 0) return;
        setSubmitting(true);

        try {
            const { error } = await supabase
                .from('reviews')
                .insert([{
                    order_id: order.id,
                    restaurant_id: order.restaurant_id,
                    rating,
                    comment,
                    customer_id: (await supabase.auth.getUser()).data.user?.id
                }]);

            if (error) throw error;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onClose();
        } catch (error) {
            console.error('Error submitting review:', error);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal visible={isVisible} animationType="slide" transparent>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.handle} />
                    <Text style={styles.title}>How was the food?</Text>
                    <Text style={styles.subtitle}>Rate your order from {order?.restaurants?.name}</Text>

                    <View style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map((s) => (
                            <TouchableOpacity key={s} onPress={() => { setRating(s); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
                                <Ionicons name={s <= rating ? "star" : "star-outline"} size={40} color={s <= rating ? "#E67E22" : "#BDC3C7"} style={{ marginHorizontal: 5 }} />
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TextInput
                        style={styles.input}
                        placeholder="Leave a comment (optional)..."
                        multiline
                        numberOfLines={4}
                        value={comment}
                        onChangeText={setComment}
                    />

                    <TouchableOpacity
                        style={[styles.submitBtn, rating === 0 && { backgroundColor: '#BDC3C7' }]}
                        onPress={handleSubmit}
                        disabled={rating === 0 || submitting}
                    >
                        {submitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitText}>Submit Rating</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Text style={styles.closeText}>Maybe later</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContainer: { backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, paddingBottom: 40 },
    handle: { width: 40, height: 5, backgroundColor: '#E0E0E0', borderRadius: 10, alignSelf: 'center', marginBottom: 20 },
    title: { fontSize: 22, fontWeight: '800', textAlign: 'center', color: '#2C3E50' },
    subtitle: { fontSize: 14, color: '#95A5A6', textAlign: 'center', marginTop: 5, marginBottom: 25 },
    starsRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 25 },
    input: { backgroundColor: '#F9FAFB', borderRadius: 15, padding: 15, height: 100, textAlignVertical: 'top', marginBottom: 20, fontSize: 14, color: '#2C3E50' },
    submitBtn: { backgroundColor: '#E67E22', height: 55, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
    submitText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
    closeBtn: { marginTop: 15, alignItems: 'center' },
    closeText: { color: '#95A5A6', fontSize: 14, fontWeight: '600' }
});