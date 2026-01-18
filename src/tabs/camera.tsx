import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Button, Image, Pressable, ActivityIndicator } from "react-native";
import Markdown from "react-native-markdown-display";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import { supabase, supabaseUrl } from "../auth/supabase";
import { useNavigation } from "@react-navigation/native";
import { getGuestCount, incrementGuestCount } from "../storage/usage";
const API_BASE = process.env.EXPO_PUBLIC_API_BASE;
const APP_TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN;
const PROMPT_REQUEST = `
You are a professional chef and recipe developer.

You are given an image containing food items (ingredients, groceries, or prepared food).
Your task is to analyze the image carefully and generate the best possible recipes based on what you see.

Follow these rules strictly:

1. Identify all clearly visible ingredients in the image.
   - Only include ingredients you are reasonably confident are present.
   - If something is unclear, mention it as “possibly present”.

2. Propose exactly 3 high-quality recipes that can realistically be made using the identified ingredients.
   - You may add up to 3 common pantry ingredients (salt, pepper, oil, water, etc.).
   - Do NOT invent exotic or unrelated ingredients.

3. For each recipe, provide:
   - Recipe name
   - Short description (1–2 sentences)
   - Ingredients list (clearly separated)
   - Step-by-step instructions (numbered, concise, practical)
   - Estimated cooking time
   - Difficulty level (Easy / Medium)

4. Prioritize:
   - Simplicity
   - Taste
   - Realistic home cooking
   - Minimal waste of ingredients

5. Write in a clear, friendly, and confident tone.
   - No emojis
   - No unnecessary storytelling
   - No markdown tables

If the image does not clearly contain food, respond with:
"Unable to confidently identify food ingredients from the image."

Now analyze the image and generate the recipes.
`
export function CameraScreen() {
    const [facing, setFacing] = useState<CameraType>('back');
    const [permission, requestPermission] = useCameraPermissions();
    const ref = useRef<CameraView>(null);
    const navigation = useNavigation();
    const [image, setImage] = useState<string | null>(null);
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [result, setResult] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState<string | null>(null);

    if (!permission) {
        // Camera permissions are still loading.
        return <View />;
    }

    if (!permission.granted) {
        // Camera permissions are not granted yet.
        return (
            <View style={styles.container}>
                <Text style={styles.message}>We need your permission to show the camera</Text>
                <Button onPress={requestPermission} title="grant permission" />
            </View>
        );
    }

    const takePicture = async () => {
        const photo = await ref.current?.takePictureAsync({
            quality: 0.7,
            base64: true,
        });
        if (photo?.base64) {
            setImage(`data:image/jpeg;base64,${photo.base64}`);
            setImageUri(photo.uri ?? null);
        }
    };

    const renderPicture = (image: string) => {
        return (
            <View style={styles.container}>
                <Image source={{ uri: image }} resizeMode="contain" style={{ width: '100%', height: '80%' }} />
                <View style={styles.actionRow}>
                    <Pressable
                        style={[styles.actionButton, styles.secondaryAction]}
                        onPress={() => {
                            setImage(null);
                            setImageUri(null);
                        }}
                    >
                        <Ionicons name="camera" size={20} color="black" />
                        <Text style={styles.actionText}>Take another picture</Text>
                    </Pressable>
                    <Pressable style={[styles.actionButton, styles.primaryAction]} onPress={() => analyze()}>
                        <Ionicons name="arrow-forward-circle" size={20} color="white" />
                        <Text style={[styles.actionText, { color: 'white' }]}>Proceed</Text>
                    </Pressable>
                </View>
            </View>
        );
    };

    const renderResponse = () => {
        return (
            <View style={styles.responseWrapper}>
                <View style={styles.responseHeader}>
                    <View style={styles.badgeRow}>
                        <Ionicons name="sparkles" size={14} color="#ffdd99" />
                        <Text style={styles.badgeLabel}>Fresh from your photo</Text>
                    </View>
                    <Text style={styles.responseTitle}>Three ways to cook this</Text>
                    <Text style={styles.responseSubtitle}>Pick your favorite and start cooking in minutes.</Text>
                </View>

                <View style={styles.responseCard}>
                    {image && (
                        <Image source={{ uri: image }} resizeMode="cover" style={styles.responseImage} />
                    )}
                    {error && (
                        <View style={styles.errorBanner}>
                            <Ionicons name="alert-circle" size={18} color="#b91c1c" />
                            <View style={styles.errorTextWrap}>
                                <Text style={styles.errorTitle}>We couldn’t reach the recipe server</Text>
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        </View>
                    )}
                    <ScrollView style={styles.responseScroll} contentContainerStyle={styles.responseContent}>
                        {result ? (
                            <Markdown style={markdownStyles}>{result}</Markdown>
                        ) : (
                            <Text style={styles.message}>{error ? "Fix the issue and try again." : "Loading recipe..."}</Text>
                        )}
                    </ScrollView>
                </View>

                <View style={styles.actionRow}>
                    {error ? (
                        <Pressable
                            style={[styles.actionButton, styles.secondaryAction]}
                            onPress={() => {
                                setResult("");
                                setError(null);
                                setImage(null);
                                setImageUri(null);
                            }}
                        >
                            <Ionicons name="camera" size={20} color="black" />
                            <Text style={styles.actionText}>Try again</Text>
                        </Pressable>
                    ) : (
                        <Pressable
                            style={[styles.actionButton, styles.primaryAction]}
                            onPress={() => {
                                setResult("");
                                setError(null);
                                setImage(null);
                                setImageUri(null);
                            }}
                        >
                            <Ionicons name="camera" size={20} color="white" />
                            <Text style={[styles.actionText, { color: 'white' }]}>Take another picture</Text>
                        </Pressable>
                    )}
                </View>
            </View>
        )
    }

    function toggleCameraFacing() {
        setFacing((current: any) => (current === 'back' ? 'front' : 'back'));
    }

    async function analyze() {
        if (!image) return;
        try {
            setLoading(true);
            setLoadingMessage("Analyzing your photo...");
            setResult("");
            setError(null);
            if (!APP_TOKEN) {
                setError("App is missing configuration. Please set the app token.");
                return;
            }
            const sessionResult = await supabase.auth.getSession();
            const accessToken = sessionResult.data.session?.access_token;
            if (!accessToken) {
                const count = await getGuestCount();
                if (count >= 3) {
                    setLoading(false);
                    navigation.navigate("Login" as never);
                    return;
                }
            }
            const r = await fetch(`${API_BASE}/analyze`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-app-token": APP_TOKEN,
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                    imageDataUrl: image,
                    prompt: PROMPT_REQUEST,
                }),
            });
            if (!r.ok) {
                let message = "Please try again in a moment.";
                try {
                    const errData = await r.json();
                    message = errData?.error ?? message;
                } catch {
                    // ignore parse errors
                }
                if (r.status === 401) {
                    message = "Unauthorized. Please update the app token and try again.";
                }
                if (r.status === 429) {
                    message = "Too many requests. Please wait a bit and try again.";
                }
                setError(message);
                return;
            }
            const data = await r.json();
            const text = data.text ?? JSON.stringify(data);
            setResult(text);
            try {
                if (accessToken) {
                    const { data: userData } = await supabase.auth.getUser();
                    const userId = userData.user?.id;
                    if (userId) {
                        setLoadingMessage("Saving your recipe...");
                        const title = text.split("\n").map((line: any) => line.trim()).find((line: any) => line.length > 0) ?? "Recipe";
                        const imagePath = `${userId}/${Date.now()}.jpg`;
                        const uploadSource = imageUri ?? "";
                        let imageUrl: string | null = null;

                        if (uploadSource) {
                            const uploadUrl = `${supabaseUrl}/storage/v1/object/history-images/${imagePath}`;
                            const uploadResult = await FileSystem.uploadAsync(uploadUrl, uploadSource, {
                                httpMethod: "POST",
                                headers: {
                                    apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
                                    Authorization: `Bearer ${accessToken}`,
                                    "x-upsert": "true",
                                },
                                uploadType: FileSystem.FileSystemUploadType.MULTIPART,
                                fieldName: "file",
                                mimeType: "image/jpeg",
                            });

                            if (uploadResult.status >= 200 && uploadResult.status < 300) {
                                imageUrl = `${supabaseUrl}/storage/v1/object/public/history-images/${imagePath}`;
                            } else {
                                const details = uploadResult.body ? ` (${uploadResult.body})` : "";
                                setError(`Image upload failed. Your recipe was saved without a photo.${details}`);
                            }
                        } else {
                            setError("Image upload failed. Please retake the photo.");
                        }

                        await supabase.from("recipe_history").insert({
                            user_id: userId,
                            title,
                            result: text,
                            image_url: imageUrl,
                        });

                        const { data: overflow } = await supabase
                            .from("recipe_history")
                            .select("id")
                            .eq("user_id", userId)
                            .order("created_at", { ascending: false })
                            .range(10, 1000);

                        if (overflow && overflow.length > 0) {
                            const ids = overflow.map((item) => item.id);
                            await supabase.from("recipe_history").delete().in("id", ids);
                        }
                    }
                }
                if (!accessToken) {
                    await incrementGuestCount();
                }
            } catch {
                // ignore storage errors
            }
        } catch (e: any) {
            const message = e?.message ?? String(e);
            if (message.toLowerCase().includes("network")) {
                setError("No internet connection. Please try again.");
            } else {
                setError(message);
            }
        } finally {
            setLoading(false);
            setLoadingMessage(null);
        }
    }

    const renderCamera = () => {
        return (
            <View style={styles.container}>
                <CameraView ref={ref} style={styles.camera} facing={facing} />
                <View style={styles.buttonContainer}>
                    <Pressable style={[styles.button, styles.iconButton]} onPress={toggleCameraFacing}>
                        <Ionicons name="camera-reverse" size={32} color="white" />
                    </Pressable>
                    <Pressable style={[styles.button, styles.iconButtonPrimary]} onPress={takePicture}>
                        <Ionicons name="radio-button-on" size={48} color="white" />
                    </Pressable>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {(result || error) ? renderResponse() : image ? renderPicture(image) : renderCamera()}
            {loading && (
                <View style={styles.loadingOverlay}>
                    <View style={styles.loadingCard}>
                        <Ionicons name="restaurant" size={36} color="#222" />
                        <ActivityIndicator size="small" color="#222" />
                        <Text style={styles.loadingText}>{loadingMessage ?? "Whisking up recipes..."}</Text>
                    </View>
                </View>
            )}
        </View>
    );
};

const markdownStyles = {
    body: {
        color: '#000',
        fontSize: 14,
        lineHeight: 24,
    },
    heading1: {
        fontSize: 28,
        fontWeight: 'bold',
        marginVertical: 10,
    },
    heading2: {
        fontSize: 24,
        fontWeight: 'bold',
        marginVertical: 8,
    },
    bullet_list: {
        marginVertical: 10,
    },
    bullet_list_content: {
        marginVertical: 4,
    },
    code_inline: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 4,
        borderRadius: 3,
    },
    code_block: {
        backgroundColor: '#f0f0f0',
        padding: 10,
        borderRadius: 5,
        marginVertical: 10,
    },
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    backButton: {
        padding: 8,
        paddingTop: 30,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    container: {
        flex: 1,
        justifyContent: 'center',
    },
    message: {
        textAlign: 'center',
        paddingBottom: 10,
    },
    camera: {
        flex: 1,
    },
    buttonContainer: {
        position: 'absolute',
        bottom: 64,
        flexDirection: 'row',
        backgroundColor: 'transparent',
        width: '100%',
        paddingHorizontal: 64,
    },
    button: {
        flex: 1,
        alignItems: 'center',
    },
    iconButton: {
        justifyContent: 'center',
    },
    iconButtonPrimary: {
        justifyContent: 'center',
    },
    stickyImage: {
        width: '100%',
        height: 200,
        backgroundColor: '#f0f0f0',
    },
    scrollableContent: {
        flex: 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    responseWrapper: {
        flex: 1,
        backgroundColor: '#0f172a',
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 12,
        gap: 12,
    },
    responseHeader: {
        gap: 6,
    },
    badgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: '#111827',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#ffffff20',
    },
    badgeLabel: {
        color: '#ffdd99',
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    responseTitle: {
        color: 'white',
        fontSize: 26,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
    responseSubtitle: {
        color: '#cbd5e1',
        fontSize: 14,
        lineHeight: 20,
    },
    responseCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
        elevation: 5,
    },
    responseImage: {
        width: '100%',
        height: 180,
    },
    responseScroll: {
        flex: 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    responseContent: {
        paddingBottom: 32,
        gap: 6,
    },
    errorBanner: {
        flexDirection: 'row',
        gap: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        backgroundColor: '#fee2e2',
        borderBottomWidth: 1,
        borderBottomColor: '#fecaca',
    },
    errorTextWrap: {
        flex: 1,
        gap: 4,
    },
    errorTitle: {
        color: '#7f1d1d',
        fontSize: 14,
        fontWeight: '700',
    },
    errorText: {
        color: '#7f1d1d',
        fontSize: 13,
        lineHeight: 18,
    },
    actionRow: {
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        justifyContent: 'space-between',
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#ccc',
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
    },
    primaryAction: {
        backgroundColor: '#222',
        borderColor: '#222',
    },
    secondaryAction: {
        backgroundColor: '#f3f4f6',
    },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingCard: {
        backgroundColor: 'white',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        gap: 8,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    loadingText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#222',
    },
});
