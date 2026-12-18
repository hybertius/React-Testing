// Scaled data for the scale column. The eight real Things first, so the names are present in the tests.
import { things } from "../../data/things.ts";
import type { Category, Thing } from "../../types.ts";

const categories: Category[] = ["Tools", "Games", "Early Celebration", "Plastic", "D-Garden"];
const name = ["Saw", "Jug", "Projecting", "Step ladder", "Grill", "Mixing bowl", "Lamp", "Bike"];

export function largeCrowd(count = 500): Thing[] {
  const list = [...things];
  for (let i = things.length + 1; i <= count; i++) {
    list.push({
      id: i,
      name: `${name[i % name.length]} ${i}`,
      category: categories[i % categories.length],
      pricePerDay: 10 + (i % 90),
      emoji: "□",
      available: i % 7 !== 0,
    });
  }
  return list;
}

// The same list for all columns, and the same object references between renders.
export const large = largeCrowd(500);

// 50 favorites from the start, without touching ids 1 and 2 (they are the measurement clicks).
export const startFavorites = Array.from({ length: 50 }, (_, i) => i + 3);
