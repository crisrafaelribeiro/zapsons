const KEY = "fav-audios-v1";

export function getFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function toggleFavorite(id: string): string[] {
  const list = getFavorites();
  const next = list.includes(id) ? list.filter((i) => i !== id) : [...list, id];
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("favorites:changed"));
  return next;
}

export function isFavorite(id: string): boolean {
  return getFavorites().includes(id);
}
