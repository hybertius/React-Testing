export function toggleFavorite(favorites: number[], id: number): number[] {
  const remaining = favorites.filter((entry) => entry !== id);
  return remaining.length === favorites.length ? [...favorites, id] : remaining;
}
