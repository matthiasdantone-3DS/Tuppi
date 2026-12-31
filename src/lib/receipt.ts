import { getFood } from '../data/catalog';
import type { CategoryId, Location, ReviewItem } from '../types';
import { guessLocationFromText, matchFood, normalizeText } from './matching';
import { estimateExpiry, isValidIsoDate, todayIso } from './shelfLife';

export type ParsedReceiptLine = {
  rawText: string;
  name: string;
  foodId: string | null;
  quantity: number;
};

const SUMMARY_PATTERN = /\b(total\w*|subtotal\w*|scontrino|iva|contanti|resto|bancomat|carta|credito|debito|pagamento|pagato|grazie|arrivederci|importo|documento|operatore|cassa|numero|data|ora|vendita|articoli|telefono|sconto|risparmio|fidelity|banca|pos|pin|autorizzazione|transazione|ticket|prezzo|arrotondamento|differenza|netto|iban|conto)\b|\b(punto vendita|partita iva|codice fiscale|di cui|marca da bollo)\b/;

const PRICE_AT_END = /\s+(?:€\s*)?\d{1,4}[.,]\d{2}(?:\s*€)?(?:\s+[A-Z])?\s*$/i;

function titleCase(raw: string): string {
  const lower = raw.toLocaleLowerCase('it-IT').replace(/\s+/g, ' ').trim();
  return lower ? lower.charAt(0).toLocaleUpperCase('it-IT') + lower.slice(1) : '';
}

/**
 * Estrae gli articoli dal testo OCR. È un'ipotesi di lavoro: ogni riga viene
 * sempre controllata dall'utente prima di entrare in dispensa.
 */
export function parseReceiptText(text: string): ParsedReceiptLine[] {
  const grouped = new Map<string, ParsedReceiptLine>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!line) continue;

    const normalized = normalizeText(line);
    if (!normalized || SUMMARY_PATTERN.test(normalized)) continue;

    const hasPrice = PRICE_AT_END.test(line);
    let name = line
      .replace(/^\s*\d{1,3}\s*[).:-]\s+/, '')
      .replace(/^\s*(?:\d{3,}\s+)+/, '')
      .replace(/^\s*\d{1,2}\s*[xX×]\s*/, '')
      .replace(PRICE_AT_END, '')
      .replace(/^\s*\d{1,3}(?:[.,]\d+)?\s?(?:PZ|X|KG|G|L|CL|ML|CONF)\b[\s.)-]*/i, '')
      .replace(/^\s*\d{1,2}\s+(?=[A-Za-zÀ-ÿ])/, '')
      .replace(/[\s\-–—:;,.]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (name.length < 3 || !/[A-Za-zÀ-ÿ]{2,}/.test(name)) continue;

    const food = matchFood(name);
    if (!hasPrice && !food) continue;

    const displayName = food ? food.name : titleCase(name);
    const key = food ? `food:${food.id}` : `custom:${normalizeText(displayName)}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += 1;
    } else {
      grouped.set(key, { rawText: name, name: displayName, foodId: food?.id ?? null, quantity: 1 });
    }
  }

  return [...grouped.values()];
}

/** Trasforma le righe lette in articoli modificabili, già ordinati per scadenza. */
export function createReviewItems(lines: ParsedReceiptLine[], purchasedAt: string): ReviewItem[] {
  const purchaseDate = isValidIsoDate(purchasedAt) ? purchasedAt : todayIso();

  return lines.map((line, index) => {
    const food = getFood(line.foodId);
    const category: CategoryId = food?.category ?? 'altro';
    const location: Location = food
      ? (Object.keys(food.days)[0] as Location)
      : guessLocationFromText(line.rawText);

    return {
      key: `receipt-${index}-${line.foodId ?? normalizeText(line.name)}`,
      checked: true,
      rawText: line.rawText,
      name: line.name,
      foodId: food?.id ?? null,
      category,
      location,
      quantity: line.quantity,
      expiresAt: estimateExpiry(purchaseDate, food, category, location),
    };
  });
}
