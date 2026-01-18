import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "./supabase";

export function LoginScreen() {
    const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSignIn = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        const raw = signInError.message ?? "";
        const normalized = raw.toLowerCase();
        if (normalized.includes("email") && normalized.includes("confirm")) {
          setError("Please confirm your email before signing in.");
        } else if (normalized.includes("invalid") || normalized.includes("credentials")) {
          setError("Incorrect email or password.");
        } else {
          setError(raw);
        }
        return;
      }

      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate("MainTabs" as never);
      }
    } finally {
      setLoading(false);
    }
  };

  const onForgotPassword = async () => {
    setError(null);
    setMessage(null);
    if (!email) {
      setError("Enter your email first so we can send a reset link.");
      return;
    }
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email);
    if (resetError) {
      setError(resetError.message);
    } else {
      setMessage("Password reset email sent. Check your inbox.");
    }
    setLoading(false);
  };

  const onResendConfirmation = async () => {
    setError(null);
    setMessage(null);
    if (!email) {
      setError("Enter your email first to resend confirmation.");
      return;
    }
    setLoading(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });
    if (resendError) {
      setError(resendError.message);
    } else {
      setMessage("Confirmation email resent. Check your inbox.");
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.subtitle}>Sign in to continue</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#9ca3af"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#9ca3af"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error && <Text style={styles.errorText}>{error}</Text>}
      {message && <Text style={styles.successText}>{message}</Text>}

      <Pressable style={styles.primaryButton} onPress={onSignIn} disabled={loading}>
        <Text style={styles.primaryText}>{loading ? "Signing in..." : "Sign in"}</Text>
      </Pressable>

      <Pressable onPress={onForgotPassword} disabled={loading}>
        <Text style={styles.linkText}>Forgot password?</Text>
      </Pressable>
      <Pressable onPress={onResendConfirmation} disabled={loading}>
        <Text style={styles.linkText}>Resend confirmation email</Text>
      </Pressable>

      <Pressable onPress={() => navigation.navigate("Signup" as never)}>
        <Text style={styles.linkText}>Create an account</Text>
      </Pressable>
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
    fontSize: 28,
    fontWeight: "800",
  },
  subtitle: {
    color: "#cbd5e1",
    fontSize: 14,
    marginBottom: 12,
  },
  input: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#ffffff1a",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "white",
  },
  primaryButton: {
    backgroundColor: "#111827",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  primaryText: {
    color: "white",
    fontWeight: "700",
    fontSize: 16,
  },
  linkText: {
    color: "#ffdd99",
    textAlign: "center",
    marginTop: 12,
    fontWeight: "600",
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 13,
  },
  successText: {
    color: "#86efac",
    fontSize: 13,
  },
});
