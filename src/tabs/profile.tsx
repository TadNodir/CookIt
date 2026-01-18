import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, Pressable, Linking } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "../auth/supabase";

export function ProfileScreen() {
    const navigation = useNavigation();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [profile, setProfile] = useState<{
        email?: string;
        username?: string;
        avatar_url?: string;
    } | null>(null);

    useEffect(() => {
        const loadProfile = async () => {
            const { data } = await supabase.auth.getUser();
            const user = data.user;
            if (!user) {
                setProfile(null);
                return;
            }
            setProfile({
                email: user.email ?? "",
                username: (user.user_metadata as any)?.username ?? "",
                avatar_url: (user.user_metadata as any)?.avatar_url ?? "",
            });
        };

        loadProfile();
        const { data: subscription } = supabase.auth.onAuthStateChange(() => {
            loadProfile();
        });
        return () => {
            subscription.subscription.unsubscribe();
        };
    }, []);

    const isSignedIn = useMemo(() => Boolean(profile?.email), [profile?.email]);

    const signOut = async () => {
        setLoading(true);
        setError(null);
        await supabase.auth.signOut();
        setProfile(null);
        setLoading(false);
    };

    const openLink = async (url: string, label: string) => {
        setError(null);
        if (!url) {
            setError(`${label} link is not configured.`);
            return;
        }
        await Linking.openURL(url);
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Profile</Text>
            {error && <Text style={styles.errorText}>{error}</Text>}
            <Text style={styles.label}>Username</Text>
            <Text style={styles.value}>{profile?.username || "Not set"}</Text>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{profile?.email || "Guest"}</Text>

            {isSignedIn ? (
                <Pressable style={styles.button} onPress={signOut} disabled={loading}>
                    <Text style={styles.buttonText}>{loading ? "Signing out..." : "Sign out"}</Text>
                </Pressable>
            ) : (
                <Pressable style={styles.button} onPress={() => navigation.navigate("Login" as never)}>
                    <Text style={styles.buttonText}>Sign in</Text>
                </Pressable>
            )}

            <View style={styles.legalSection}>
                <Text style={styles.label}>Legal</Text>
                <Pressable onPress={() => navigation.navigate("Legal" as never)}>
                    <Text style={styles.linkText}>Open Legal Screen</Text>
                </Pressable>
                <Pressable onPress={() => openLink(process.env.EXPO_PUBLIC_PRIVACY_URL ?? "", "Privacy Policy")}>
                    <Text style={styles.linkText}>Privacy Policy</Text>
                </Pressable>
                <Pressable onPress={() => openLink(process.env.EXPO_PUBLIC_TERMS_URL ?? "", "Terms of Service")}>
                    <Text style={styles.linkText}>Terms of Service</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingHorizontal: 20 },
    title: { fontSize: 24, fontWeight: '600' },
    label: {
        color: '#6b7280',
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.4,
        marginTop: 6,
    },
    value: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    errorText: {
        color: '#b91c1c',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
    },
    button: {
        marginTop: 12,
        backgroundColor: '#111827',
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 10,
    },
    buttonText: {
        color: 'white',
        fontWeight: '600',
    },
    legalSection: {
        marginTop: 10,
        alignItems: 'center',
        gap: 6,
    },
    linkText: {
        color: '#2563eb',
        fontWeight: '600',
    },
});
