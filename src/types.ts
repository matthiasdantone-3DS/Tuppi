export const LOCATION_IDS = ['fridge', 'pantry', 'freezer'] as const;
export type Location = (typeof LOCATION_IDS)[number];

export const CATEGORY_IDS = [
  'verdura',
  'frutta',
  'latticini',
  'uova',
  'carne',
  'pesce',
  'pane',
  'dispensa',
  'legumi',
  'avanzi',
  'surgelati',
  'dolci',
  'bevande',
  'altro',
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export type Category = {
  id: CategoryId;
  label: string;
  emoji: string;
  tint: string;
  defaultDays: Record<Location, number>;
};

export type CatalogFood = {
  id: string;
  name: string;
  emoji: string;
  category: CategoryId;
  keywords: string[];
  /** L'ordine delle chiavi indica la destinazione consigliata. */
  days: Partial<Record<Location, number>>;
};

export type FoodItem = {
  id: string;
  foodId: string | null;
  name: string;
  emoji: string;
  category: CategoryId;
  location: Location;
  quantity: string;
  purchasedAt: string;
  expiresAt: string;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  color: string;
  timeMinutes: number;
  servings: number;
  difficulty: 'Facile' | 'Media';
  ingredients: string[];
  steps: string[];
};

export type Settings = {
  houseName: string;
  reminderDays: number;
};

export type ReviewItem = {
  key: string;
  checked: boolean;
  rawText: string;
  name: string;
  foodId: string | null;
  category: CategoryId;
  location: Location;
  quantity: number;
  expiresAt: string;
};

export type OcrProgress = {
  status: string;
  progress: number;
};
