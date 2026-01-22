import { StyleSheet, Platform } from 'react-native';

export const AuthUI = {
    colors: {
        primary: '#E67E22',    // Brand Orange
        secondary: '#27AE60',  // Success Green
        dark: '#2C3E50',       // Deep Navy
        bg: '#F8F9FB',         // Soft Grey BG
        white: '#FFFFFF',
        textMain: '#1A1A1A',
        textMuted: '#7F8C8D',
        border: 'rgba(0,0,0,0.05)'
    }
};

export const SharedAuthStyles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: AuthUI.colors.bg,
        padding: 24,
    },
    topSafe: {
        marginTop: 60,
        marginBottom: 30,
    },
    title: {
        fontSize: 40,
        fontWeight: '900',
        color: AuthUI.colors.dark,
        letterSpacing: -1.5,
    },
    subtitle: {
        fontSize: 16,
        color: AuthUI.colors.textMuted,
        marginTop: 10,
        fontWeight: '500',
        lineHeight: 22,
    },
    formCard: {
        backgroundColor: AuthUI.colors.white,
        borderRadius: 30,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 5,
        borderWidth: 1,
        borderColor: AuthUI.colors.white,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 11,
        fontWeight: '800',
        color: AuthUI.colors.dark,
        marginBottom: 8,
        letterSpacing: 1.5,
        textTransform: 'uppercase',
        opacity: 0.6,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 18,
        paddingHorizontal: 16,
        height: 60,
        borderWidth: 1,
        borderColor: '#F2F4F5',
    },
    input: {
        flex: 1,
        marginLeft: 12,
        fontSize: 15,
        color: AuthUI.colors.dark,
        fontWeight: '600',
    },
    mainButton: {
        backgroundColor: AuthUI.colors.dark,
        height: 62,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
    },
    buttonText: {
        color: AuthUI.colors.white,
        fontSize: 16,
        fontWeight: '800',
        marginRight: 8,
    },
    footer: {
        marginTop: 30,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: AuthUI.colors.textMuted,
        fontWeight: '600',
    },
    footerLink: {
        color: AuthUI.colors.primary,
        fontWeight: '800',
    }
});