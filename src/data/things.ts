import type { Thing } from "../types.ts";

export const things: Thing[] = [
  { id: 1, name: "Driller", category: "Tools", pricePerDay: 40, emoji: "□", available: true },
  { id: 2, name: "Pyramid", category: "Tools", pricePerDay: 25, emoji: "□", available: true },
  { id: 3, name: "Inflating The Bubble", category: "Games", pricePerDay: 10, emoji: "□", available: false },
  { id: 4, name: "Bigger Tent For Hiding", category: "Games", pricePerDay: 60, emoji: "□", available: true },
  { id: 5, name: "Tent For Hiding", category: "Early Celebration", pricePerDay: 150, emoji: "□", available: true },
  { id: 6, name: "Power Washer", category: "Plastic", pricePerDay: 80, emoji: "□", available: false },
  { id: 7, name: "Pruning Consequences", category: "Plastic", pricePerDay: 50, emoji: "□", available: true },
  { id: 8, name: "Projecting", category: "D-Garden", pricePerDay: 120, emoji: "□", available: true },
];
