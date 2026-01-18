import AsyncStorage from "@react-native-async-storage/async-storage";

export type HistoryItem = {
  id: string;
  image: string;
  result: string;
  title: string;
  createdAt: number;
};

const HISTORY_KEY = "cookit_history_v1";
const MAX_HISTORY = 10;

function deriveTitle(result: string) {
  const lines = result.split("\n").map((line) => line.trim());
  const heading = lines.find((line) => line.startsWith("#"));
  if (heading) {
    return heading.replace(/^#+\s*/, "").slice(0, 60) || "Untitled recipe";
  }
  const firstLine = lines.find((line) => line.length > 0);
  return (firstLine ?? "Untitled recipe").slice(0, 60);
}

export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export async function saveHistory(items: HistoryItem[]) {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
}

export async function addHistoryItem(image: string, result: string) {
  const items = await loadHistory();
  const nextItem: HistoryItem = {
    id: `${Date.now()}`,
    image,
    result,
    title: deriveTitle(result),
    createdAt: Date.now(),
  };
  const next = [nextItem, ...items].slice(0, MAX_HISTORY);
  await saveHistory(next);
  return next;
}

export async function removeHistoryItem(id: string) {
  const items = await loadHistory();
  const next = items.filter((item) => item.id !== id);
  await saveHistory(next);
  return next;
}
