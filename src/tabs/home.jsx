import React from "react";
import { Text, StyleSheet, ImageBackground, TouchableOpacity, View } from "react-native";
import { SafeAreaView, SafeAreaProvider } from "react-native-safe-area-context";
import backgroundImage from "@/assets/background.png";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
// Use a bundled local asset via require so the packager includes it.
export function HomeScreen() {
    const navigation = useNavigation();
    const features = [
        { icon: "camera-outline", text: "Snap what you have" },
        { icon: "sparkles-outline", text: "Get 2+ chef-y ideas" },
        { icon: "stopwatch-outline", text: "Ready in minutes" },
    ];
    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['left', 'right']}>
                <ImageBackground source={backgroundImage} resizeMode="cover" style={styles.image}>
                    <View style={styles.overlay}>
                        <View style={styles.badge}>
                            <Ionicons name="flame" size={16} color="#ffdd99" />
                            <Text style={styles.badgeText}>AI recipe muse</Text>
                        </View>
                        <Text style={styles.title}>Turn any photo into dinner tonight</Text>
                        <Text style={styles.subtitle}>
                            Snap your fridge, pantry, or menu and we’ll whip up delicious steps you can cook right now.
                        </Text>

                        <View style={styles.features}>
                            {features.map((item, idx) => (
                                <View key={idx} style={styles.featureItem}>
                                    <Ionicons name={item.icon} size={18} color="#ffdd99" />
                                    <Text style={styles.featureText}>{item.text}</Text>
                                </View>
                            ))}
                        </View>

                        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Camera')} activeOpacity={0.9}>
                            <Ionicons name="camera" size={18} color="white" />
                            <Text style={styles.buttonText}>Cook It</Text>
                            <Ionicons name="arrow-forward" size={18} color="white" />
                        </TouchableOpacity>
                    </View>
                </ImageBackground>
            </SafeAreaView>
        </SafeAreaProvider>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    image: { flex: 1, justifyContent: "center", width: '100%', height: '100%' },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        paddingHorizontal: 22,
        paddingVertical: 32,
        justifyContent: 'flex-end',
        gap: 16,
    },
    badge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#111827cc',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#ffffff30',
    },
    badgeText: {
        color: '#ffdd99',
        fontWeight: '700',
        letterSpacing: 0.2,
        fontSize: 12,
        textTransform: 'uppercase',
    },
    title: {
        color: 'white',
        fontSize: 32,
        fontWeight: '800',
        lineHeight: 38,
    },
    subtitle: {
        color: '#e5e7eb',
        fontSize: 15,
        lineHeight: 22,
    },
    features: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: '#111827b0',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#ffffff25',
    },
    featureText: {
        color: 'white',
        fontSize: 13,
        fontWeight: '600',
    },
    button: {
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#111827ee',
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#ffffff30',
        marginTop: 12,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 4,
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
    }
});
