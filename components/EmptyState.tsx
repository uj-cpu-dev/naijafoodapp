import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthUI } from '@/constants/AuthStyles';

interface EmptyStateProps {
    icon?: keyof typeof MaterialCommunityIcons.glyphMap;
    title: string;
    description: string;
    buttonText?: string;
    onPress?: () => void;
}

export default function EmptyState({icon = "shimmer", title, description, buttonText, onPress }: EmptyStateProps) {
    return (
        <View style={styles.container}>
            <View style={styles.contentCard}>
                {/* Icon Wrapper with a soft branded glow */}
                <View style={styles.iconCircle}>
                    <MaterialCommunityIcons name={icon} size={42} color={AuthUI.colors.primary} />
                </View>

                <Text style={styles.title}>{title}</Text>
                <Text style={styles.description}>{description}</Text>

                {/* Only render button if buttonText and onPress are provided */}
                {buttonText && onPress && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={onPress}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.buttonText}>{buttonText.toUpperCase()}</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 30,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    contentCard: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 30,
        padding: 40,
        alignItems: 'center',
        // Matching our "Floating Card" shadow logic
        shadowColor: "#2C3E50",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#F2F4F5',
    },
    iconCircle: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: '#FFF5EB', // Soft orange brand wash
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 25,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: AuthUI.colors.dark,
        marginBottom: 12,
        textAlign: 'center',
    },
    description: {
        fontSize: 14,
        color: AuthUI.colors.textMuted,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 30,
    },
    actionButton: {
        backgroundColor: AuthUI.colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 30,
        borderRadius: 18,
        width: '100%',
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 1.2,
    },
});