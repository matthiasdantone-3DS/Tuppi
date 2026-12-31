import { CATEGORY_IDS, LOCATION_IDS, type FoodItem, type Settings } from '../types';
import { isValidIsoDate } from './shelfLife';

export const ITEMS_KEY = 'tuppi.items.v1';
export const SETTINGS_KEY = 'tuppi.settings.v1';
export const DEFAULT_SETTINGS: Settings = { houseName: 'Casa', reminderDays: 3 };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isShortText = (value: unknown, maxLength: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;

function isFoodItem(value: unknown): value is FoodItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    value.id.length <= 80 &&
    (value.foodId === null || (typeof value.foodId === 'string' && value.foodId.length <= 80)) &&
    isShortText(value.name, 80) &&
    typeof value.emoji === 'string' &&
    value.emoji.length <= 16 &&
    CATEGORY_IDS.includes(value.category as FoodItem['category']) &&
    LOCATION_IDS.includes(value.location as FoodItem['location']) &&
    typeof value.quantity === 'string' &&
    value.quantity.length <= 60 &&
    isValidIsoDate(value.purchasedAt) &&
    isValidIsoDate(value.expiresAt)
  );
}

export function sanitizeItems(value: unknown): FoodItem[] {
  return Array.isArray(value) ? value.filter(isFoodItem) : [];
}

export function sanitizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return DEFAULT_SETTINGS;
  const houseName = typeof value.houseName === 'string' ? value.houseName.slice(0, 30) : DEFAULT_SETTINGS.houseName;
  const reminderDays =
    typeof value.reminderDays === 'number' && Number.isFinite(value.reminderDays)
      ? Math.min(7, Math.max(1, Math.round(value.reminderDays)))
      : DEFAULT_SETTINGS.reminderDays;
  return { houseName, reminderDays };
}
