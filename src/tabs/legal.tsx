import React from "react";
import { View, Text, StyleSheet, Pressable, Linking } from "react-native";

export function LegalScreen() {
  const privacyUrl = process.env.EXPO_PUBLIC_PRIVACY_URL ?? "";
  const termsUrl = process.env.EXPO_PUBLIC_TERMS_URL ?? "";

  const openLink = async (url: string, label: string) => {
    if (!url) return;
    await Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Legal</Text>
      <Text style={styles.subtitle}>Read how we handle data and the app terms.</Text>

      <Pressable style={styles.linkRow} onPress={() => openLink(privacyUrl, "Privacy Policy")}>
        <Text style={styles.linkText}>Privacy Policy</Text>
      </Pressable>
      <Pressable style={styles.linkRow} onPress={() => openLink(termsUrl, "Terms of Service")}>
        <Text style={styles.linkText}>Terms of Service</Text>
      </Pressable>

      {(!privacyUrl || !termsUrl) && (
        <Text style={styles.mutedText}>Set `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL` to enable links.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
    padding: 24,
    justifyContent: "center",
    gap: 12,
  },
  title: {
    color: "white",
    fontSize: 26,
    fontWeight: "800",
  },
  subtitle: {
    color: "#cbd5e1",
    fontSize: 14,
    marginBottom: 12,
  },
  linkRow: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#111827",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ffffff1a",
  },
  linkText: {
    color: "#ffdd99",
    fontWeight: "700",
    fontSize: 14,
  },
  mutedText: {
    color: "#94a3b8",
    fontSize: 12,
  },
});
