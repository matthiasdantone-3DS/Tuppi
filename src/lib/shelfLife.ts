import { getCategory } from '../data/catalog';
import type { CatalogFood, CategoryId, Location } from '../types';

const DAY_MS = 86_400_000;

export type ShelfLifeSource = 'usda' | 'category';
export type UrgencyTone = 'expired' | 'today' | 'soon' | 'ok';

export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIso(): string {
  return formatIsoDate(new Date());
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseIsoDate(value);
  return !Number.isNaN(date.getTime()) && formatIsoDate(date) === value;
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return formatIsoDate(date);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / DAY_MS);
}

export function daysLeft(expiresAt: string, today: string = todayIso()): number {
  return daysBetween(today, expiresAt);
}

export function shelfLifeFor(
  food: CatalogFood | null,
  category: CategoryId,
  location: Location,
): { days: number; source: ShelfLifeSource } {
  const foodDays = food?.days[location];
  if (typeof foodDays === 'number') return { days: foodDays, source: 'usda' };
  return { days: getCategory(category).defaultDays[location], source: 'category' };
}

export function estimateExpiry(
  purchasedAt: string,
  food: CatalogFood | null,
  category: CategoryId,
  location: Location,
): string {
  return addDays(purchasedAt, shelfLifeFor(food, category, location).days);
}

export function toneForDays(days: number, reminderDays: number): UrgencyTone {
  if (days < 0) return 'expired';
  if (days === 0) return 'today';
  if (days <= reminderDays) return 'soon';
  return 'ok';
}

export function expiryLabel(days: number, reminderDays: number): string {
  if (days === -1) return 'Scadenza superata ieri';
  if (days < -1) return `Scadenza superata da ${Math.abs(days)} giorni`;
  if (days === 0) return 'In scadenza oggi';
  if (days === 1) return 'In scadenza domani';
  if (days <= reminderDays) return `In scadenza tra ${days} giorni`;
  return `Tra ${days} giorni`;
}

export function expiryShortLabel(days: number): string {
  if (days < 0) return 'Scadenza superata';
  if (days === 0) return 'Oggi';
  if (days === 1) return 'Domani';
  return `Tra ${days} giorni`;
}

export function formatShortDate(iso: string, today: string = todayIso()): string {
  const date = parseIsoDate(iso);
  const sameYear = date.getFullYear() === parseIsoDate(today).getFullYear();
  return new Intl.DateTimeFormat('it-IT', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
    .format(date)
    .replace('.', '');
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(parseIsoDate(iso));
}

export function formatTodayLine(date: Date = new Date()): string {
  const text = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function progressPercent(createdAt: string, expiresAt: string, today: string = todayIso()): number {
  const total = daysBetween(createdAt, expiresAt);
  if (total <= 0) return 100;
  const elapsed = daysBetween(createdAt, today);
  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
}
