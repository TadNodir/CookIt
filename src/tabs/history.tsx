import React, { useCallback, useLayoutEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, Image, ScrollView, ActivityIndicator } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import Markdown from "react-native-markdown-display";
import { supabase } from "../auth/supabase";

export function HistoryScreen() {
    const [items, setItems] = useState<any[]>([]);
    const [selected, setSelected] = useState<any | null>(null);
    const [signedIn, setSignedIn] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigation = useNavigation();

    const refresh = useCallback(() => {
        setLoading(true);
        setError(null);
        supabase.auth.getUser().then(async ({ data, error: userError }) => {
            if (userError) {
                setError(userError.message);
                setLoading(false);
                return;
            }
            const user = data.user;
            if (!user) {
                setSignedIn(false);
                setItems([]);
                setLoading(false);
                return;
            }
            setSignedIn(true);
            const { data: rows, error: historyError } = await supabase
                .from("recipe_history")
                .select("id,title,result,image_url,created_at")
                .order("created_at", { ascending: false })
                .limit(10);
            if (historyError) {
                setError(historyError.message);
                setLoading(false);
                return;
            }

            const rawItems = rows ?? [];
            const withUrls = rawItems.map((item) => {
                const url = typeof item.image_url === "string" ? item.image_url : null;
                if (!url || url.startsWith("http")) return item;
                const publicUrl = supabase.storage
                    .from("history-images")
                    .getPublicUrl(url).data.publicUrl;
                return { ...item, image_url: publicUrl };
            });
            setItems(withUrls);
            setLoading(false);
        });
    }, []);

    useFocusEffect(
        useCallback(() => {
            refresh();
        }, [refresh])
    );

    useLayoutEffect(() => {
        navigation.setOptions({
            headerLeft: () => (
                <Pressable
                    onPress={() => {
                        if (selected) {
                            setSelected(null);
                        } else {
                            navigation.navigate("Home" as never);
                        }
                    }}
                    style={styles.headerBack}
                >
                    <Ionicons name="chevron-back" size={20} color="black" />
                </Pressable>
            ),
        });
    }, [navigation, selected]);

    const renderListItem = ({ item }: { item: any }) => (
        <Pressable style={styles.listItem} onPress={() => setSelected(item)}>
            {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={styles.thumb} />
            ) : (
                <View style={styles.thumbPlaceholder}>
                    <Ionicons name="image-outline" size={20} color="#9ca3af" />
                </View>
            )}
            <View style={styles.listText}>
                <Text style={styles.listTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.listMeta}>{new Date(item.created_at).toLocaleString()}</Text>
            </View>
            <Pressable
                style={styles.deleteButton}
                onPress={async (e) => {
                    e.stopPropagation?.();
                    await supabase.from("recipe_history").delete().eq("id", item.id);
                    refresh();
                }}
                hitSlop={10}
            >
                <Ionicons name="trash-outline" size={18} color="#fca5a5" />
            </Pressable>
            <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
        </Pressable>
    );

    const renderDetail = () => {
        if (!selected) return null;
        return (
            <View style={styles.responseWrapper}>
                <View style={styles.responseHeader}>
                    <Pressable style={styles.backRow} onPress={() => setSelected(null)}>
                        <Ionicons name="chevron-back" size={18} color="white" />
                        <Text style={styles.backText}>Back to history</Text>
                    </Pressable>
                    <Text style={styles.responseTitle}>{selected.title}</Text>
                    <Text style={styles.responseSubtitle}>Saved recipe from your photo.</Text>
                </View>

                <View style={styles.responseCard}>
                    {selected.image_url ? (
                        <Image source={{ uri: selected.image_url }} resizeMode="cover" style={styles.responseImage} />
                    ) : (
                        <View style={styles.responseImagePlaceholder}>
                            <Ionicons name="image-outline" size={26} color="#9ca3af" />
                        </View>
                    )}
                    <ScrollView style={styles.responseScroll} contentContainerStyle={styles.responseContent}>
                        <Markdown style={markdownStyles}>{selected.result}</Markdown>
                    </ScrollView>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {selected ? (
                renderDetail()
            ) : loading ? (
                <View style={styles.emptyState}>
                    <ActivityIndicator size="small" color="#9ca3af" />
                    <Text style={styles.emptyText}>Loading history...</Text>
                </View>
            ) : error ? (
                <View style={styles.emptyState}>
                    <Ionicons name="alert-circle-outline" size={36} color="#fca5a5" />
                    <Text style={styles.emptyTitle}>Could not load history</Text>
                    <Text style={styles.emptyText}>{error}</Text>
                </View>
            ) : !signedIn ? (
                <View style={styles.emptyState}>
                    <Ionicons name="person-circle-outline" size={36} color="#9ca3af" />
                    <Text style={styles.emptyTitle}>Sign in to see history</Text>
                    <Text style={styles.emptyText}>Your saved recipes sync across devices.</Text>
                </View>
            ) : items.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="albums-outline" size={36} color="#9ca3af" />
                    <Text style={styles.emptyTitle}>No recipes yet</Text>
                    <Text style={styles.emptyText}>Your saved requests will show up here.</Text>
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.id}
                    renderItem={renderListItem}
                    contentContainerStyle={styles.listContent}
                />
            )}
        </View>
    );
}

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
    container: { flex: 1, backgroundColor: '#0f172a' },
    listContent: {
        paddingHorizontal: 16,
        paddingVertical: 20,
        gap: 12,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 14,
        backgroundColor: '#111827',
        borderWidth: 1,
        borderColor: '#ffffff12',
    },
    thumb: {
        width: 64,
        height: 64,
        borderRadius: 12,
        backgroundColor: '#1f2937',
    },
    thumbPlaceholder: {
        width: 64,
        height: 64,
        borderRadius: 12,
        backgroundColor: '#1f2937',
        alignItems: 'center',
        justifyContent: 'center',
    },
    listText: {
        flex: 1,
        gap: 4,
    },
    listTitle: {
        color: 'white',
        fontSize: 16,
        fontWeight: '700',
    },
    listMeta: {
        color: '#9ca3af',
        fontSize: 12,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        gap: 8,
    },
    emptyTitle: {
        color: 'white',
        fontSize: 20,
        fontWeight: '700',
    },
    emptyText: {
        color: '#9ca3af',
        textAlign: 'center',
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
    backRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        paddingVertical: 4,
    },
    backText: {
        color: '#cbd5e1',
        fontSize: 13,
        fontWeight: '600',
    },
    responseTitle: {
        color: 'white',
        fontSize: 24,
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
    responseImagePlaceholder: {
        width: '100%',
        height: 180,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f1f5f9',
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
    headerBack: {
        paddingHorizontal: 12,
    },
    deleteButton: {
        paddingHorizontal: 6,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: '#0b1220',
        borderWidth: 1,
        borderColor: '#ffffff12',
    },
});
