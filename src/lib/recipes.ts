import { getFood } from '../data/catalog';
import { RECIPES } from '../data/recipes';
import type { FoodItem, Recipe } from '../types';
import { daysBetween, todayIso } from './shelfLife';

export type RecipeSuggestion = {
  recipe: Recipe;
  matchedIds: string[];
  missingIds: string[];
  /** Alimenti disponibili che scadono entro il preavviso, dal più urgente. */
  expiring: { item: FoodItem; daysLeft: number }[];
  score: number;
};

export function suggestRecipes(
  items: FoodItem[],
  reminderDays: number = 3,
  today: string = todayIso(),
): RecipeSuggestion[] {
  const soonest = new Map<string, { item: FoodItem; daysLeft: number }>();

  for (const item of items) {
    if (!item.foodId || !getFood(item.foodId)) continue;
    const remaining = daysBetween(today, item.expiresAt);
    if (remaining < 0) continue;
    const current = soonest.get(item.foodId);
    if (!current || remaining < current.daysLeft) {
      soonest.set(item.foodId, { item, daysLeft: remaining });
    }
  }

  const suggestions: RecipeSuggestion[] = [];

  for (const recipe of RECIPES) {
    const matchedIds = recipe.ingredients.filter((id) => soonest.has(id));
    if (matchedIds.length < 2) continue;

    const missingIds = recipe.ingredients.filter((id) => !soonest.has(id));
    const expiring = matchedIds
      .map((id) => soonest.get(id))
      .filter((entry): entry is { item: FoodItem; daysLeft: number } => Boolean(entry))
      .filter((entry) => entry.daysLeft <= reminderDays)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    const urgency = matchedIds.reduce((total, id) => {
      const remaining = soonest.get(id)?.daysLeft ?? 8;
      return total + Math.max(0, 8 - Math.min(remaining, 8));
    }, 0);
    const coverage = matchedIds.length / recipe.ingredients.length;
    const score = coverage * 45 + matchedIds.length * 7 + urgency * 2.5 + (missingIds.length === 0 ? 6 : 0);

    suggestions.push({ recipe, matchedIds, missingIds, expiring, score });
  }

  return suggestions.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const urgencyA = a.expiring[0]?.daysLeft ?? Number.POSITIVE_INFINITY;
    const urgencyB = b.expiring[0]?.daysLeft ?? Number.POSITIVE_INFINITY;
    if (urgencyA !== urgencyB) return urgencyA - urgencyB;
    if (a.recipe.timeMinutes !== b.recipe.timeMinutes) return a.recipe.timeMinutes - b.recipe.timeMinutes;
    return a.recipe.title.localeCompare(b.recipe.title, 'it');
  });
}
