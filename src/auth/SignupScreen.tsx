import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { supabase } from "./supabase";

export function SignupScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSignUp = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
      },
    });
    if (signUpError) {
      const raw = signUpError.message ?? "";
      const normalized = raw.toLowerCase();
      if (
        normalized.includes("already") &&
        (normalized.includes("registered") || normalized.includes("exists") || normalized.includes("in use"))
      ) {
        setError("An account with this email already exists. Please sign in instead.");
      } else if (normalized.includes("password")) {
        setError("Password is too weak. Please use a stronger password.");
      } else {
        setError(raw);
      }
    } else {
      const identities = (data.user as any)?.identities as any[] | undefined;
      if (data.user && Array.isArray(identities) && identities.length === 0) {
        setError("An account with this email already exists. Please sign in instead.");
      } else if (!data.user) {
        setError("Could not create account. Please try again.");
      } else {
        setMessage("Check your email to confirm your account.");
      }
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
      <Text style={styles.title}>Create account</Text>
      <Text style={styles.subtitle}>Start cooking smarter</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        placeholderTextColor="#9ca3af"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />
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

      <Pressable style={styles.primaryButton} onPress={onSignUp} disabled={loading}>
        <Text style={styles.primaryText}>{loading ? "Creating..." : "Sign up"}</Text>
      </Pressable>
      <Pressable onPress={onResendConfirmation} disabled={loading}>
        <Text style={styles.linkText}>Resend confirmation email</Text>
      </Pressable>

      <Pressable onPress={() => navigation.goBack()}>
        <Text style={styles.linkText}>Back to sign in</Text>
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
