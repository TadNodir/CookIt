import AsyncStorage from "@react-native-async-storage/async-storage";

const GUEST_COUNT_KEY = "cookit_guest_request_count_v1";

export async function getGuestCount() {
  const raw = await AsyncStorage.getItem(GUEST_COUNT_KEY);
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function incrementGuestCount() {
  const current = await getGuestCount();
  const next = current + 1;
  await AsyncStorage.setItem(GUEST_COUNT_KEY, String(next));
  return next;
}

export async function resetGuestCount() {
  await AsyncStorage.removeItem(GUEST_COUNT_KEY);
}
