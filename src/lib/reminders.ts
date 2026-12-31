import { LOCATION_EMOJI, LOCATION_LABELS } from '../data/catalog';
import type { FoodItem, Location } from '../types';
import { daysBetween, expiryLabel, formatLongDate, formatShortDate, todayIso } from './shelfLife';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export function cleanHouseName(value: string): string {
  return value.trim() || 'Casa';
}

function sortedByExpiry(items: FoodItem[], today: string): FoodItem[] {
  return [...items].sort((a, b) => daysBetween(today, a.expiresAt) - daysBetween(today, b.expiresAt));
}

export function buildReminderMessage(
  items: FoodItem[],
  houseName: string,
  reminderDays: number,
  today: string = todayIso(),
): string {
  const house = cleanHouseName(houseName);
  const sorted = sortedByExpiry(items, today);

  if (sorted.length === 0) {
    return `Ciao! 👋 In ${house} la dispensa è ancora vuota. Appena aggiungiamo qualcosa, ti faccio sapere cosa consumare prima. 🌱\n— Tuppi`;
  }

  const urgent = sorted.filter((item) => daysBetween(today, item.expiresAt) <= reminderDays);
  if (urgent.length === 0) {
    return `Ciao! 👋 In ${house} per ora è tutto sotto controllo: nessun alimento va consumato nei prossimi ${reminderDays} giorni. 🌱\n— Tuppi`;
  }

  const lines = urgent.map((item) => {
    const remaining = daysBetween(today, item.expiresAt);
    const quantity = item.quantity.trim() ? ` (${item.quantity.trim()})` : '';
    return `• ${item.emoji} ${item.name}${quantity} — ${expiryLabel(remaining, reminderDays).toLowerCase()}`;
  });

  return `Ciao! 👋 Ti ricordo cosa sta per scadere in ${house}:\n\n${lines.join('\n')}\n\nRiusciamo a consumarlo prima che vada a male? Grazie! 🌱\n— Tuppi`;
}

export function buildSharedListMessage(
  items: FoodItem[],
  houseName: string,
  reminderDays: number,
  today: string = todayIso(),
): string {
  const house = cleanHouseName(houseName);
  const sorted = sortedByExpiry(items, today);

  if (sorted.length === 0) {
    return `La dispensa in ${house} è ancora vuota. 🌱\n— Tuppi`;
  }

  const sections: string[] = [];
  for (const location of Object.keys(LOCATION_LABELS) as Location[]) {
    const group = sorted.filter((item) => item.location === location);
    if (group.length === 0) continue;
    const lines = group.map((item) => {
      const remaining = daysBetween(today, item.expiresAt);
      const quantity = item.quantity.trim() ? ` · ${item.quantity.trim()}` : '';
      return `• ${item.emoji} ${item.name}${quantity} — ${expiryLabel(remaining, reminderDays).toLowerCase()} (${formatShortDate(item.expiresAt, today)})`;
    });
    sections.push(`${LOCATION_EMOJI[location]} ${LOCATION_LABELS[location].toUpperCase()}\n${lines.join('\n')}`);
  }

  return `Ecco cosa c'è in ${house} al ${formatLongDate(today)}:\n\n${sections.join('\n\n')}\n\nLista aggiornata con Tuppi 🌱`;
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function mailtoUrl(subject: string, text: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

async function copyFallback(text: string): Promise<boolean> {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyFallback(text);
  }
}

/** Apre il menu di condivisione del telefono; se non c'è, copia il testo. */
export async function shareOrCopy(title: string, text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyToClipboard(text)) ? 'copied' : 'failed';
}
