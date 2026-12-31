import { getCategory } from '../data/catalog';
import type { CatalogFood, Location } from '../types';

const STOPWORDS = new Set([
  'di', 'd', 'a', 'al', 'alla', 'allo', 'ai', 'alle', 'con', 'e', 'o', 'del', 'della', 'dello',
  'dei', 'delle', 'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'in', 'per', 'da',
]);

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function findFoodByName(name: string): CatalogFood | null {
  const normalized = normalizeText(name);
  if (!normalized) return null;
  return FOODS.find((food) => normalizeText(food.name) === normalized) ?? null;
}

/** Abbina una riga di scontrino al cibo più probabile, dando peso a nome e parole chiave. */
export function matchFood(rawText: string): CatalogFood | null {
  const normalized = normalizeText(rawText);
  if (!normalized) return null;
  const padded = ` ${normalized} `;
  const tokens = new Set(normalized.split(' '));

  let best: CatalogFood | null = null;
  let bestScore = 0;

  for (const food of FOODS) {
    let score = 0;
    for (const word of normalizeText(food.name).split(' ')) {
      if (word.length > 2 && !STOPWORDS.has(word) && tokens.has(word)) score += 20;
    }
    for (const keyword of food.keywords) {
      const normalizedKeyword = normalizeText(keyword);
      if (normalizedKeyword && padded.includes(` ${normalizedKeyword} `)) {
        score += normalizedKeyword.length * 2 + 2 + (normalizedKeyword.includes(' ') ? 10 : 0);
      }
    }
    if (score > bestScore) {
      best = food;
      bestScore = score;
    }
  }

  return bestScore >= 10 ? best : null;
}

export function guessLocationFromText(rawText: string): Location {
  const normalized = normalizeText(rawText);
  if (/\b(surgelat|congelat|gelat|ghiacciol|freezer)/.test(normalized)) return 'freezer';
  if (/\b(frigo|fresch|yogurt|latte|formagg|ricott)/.test(normalized)) return 'fridge';
  return 'pantry';
}
