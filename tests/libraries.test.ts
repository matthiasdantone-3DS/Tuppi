import assert from 'node:assert/strict';
import test from 'node:test';
import { getFood } from '../src/data/catalog';
import { matchFood, normalizeText } from '../src/lib/matching';
import {
  addDays,
  daysBetween,
  estimateExpiry,
  expiryLabel,
  expiryShortLabel,
  formatShortDate,
  isValidIsoDate,
  progressPercent,
  shelfLifeFor,
  toneForDays,
} from '../src/lib/shelfLife';
import { createReviewItems, parseReceiptText } from '../src/lib/receipt';
import { suggestRecipes } from '../src/lib/recipes';
import {
  buildReminderMessage,
  buildSharedListMessage,
  mailtoUrl,
  whatsappUrl,
} from '../src/lib/reminders';
import { sanitizeItems, sanitizeSettings } from '../src/lib/storage';
import type { FoodItem } from '../src/types';

const makeItem = (overrides: Partial<FoodItem> = {}): FoodItem => ({
  id: 'item-1',
  foodId: 'spinaci',
  name: 'Spinaci',
  emoji: '🥬',
  category: 'verdura',
  location: 'fridge',
  quantity: '1 busta',
  purchasedAt: '2026-12-25',
  expiresAt: '2026-12-30',
  ...overrides,
});

test('le date si sommano senza errori di fuso orario', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30');
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  assert.equal(daysBetween('2026-12-31', '2026-12-30'), -1);
  assert.equal(isValidIsoDate('2026-02-28'), true);
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('31-12-2026'), false);
});

test('le stime USDA dipendono da alimento e luogo di conservazione', () => {
  const spinaci = getFood('spinaci');
  assert.deepEqual(shelfLifeFor(spinaci, 'verdura', 'fridge'), { days: 5, source: 'usda' });
  assert.deepEqual(shelfLifeFor(spinaci, 'verdura', 'pantry'), { days: 3, source: 'category' });
  assert.equal(estimateExpiry('2026-12-31', getFood('latte'), 'latticini', 'fridge'), '2027-01-07');
  assert.equal(estimateExpiry('2026-12-31', getFood('uova'), 'uova', 'fridge'), '2027-02-04');
  assert.equal(estimateExpiry('2026-12-31', null, 'altro', 'pantry'), '2027-01-30');
  assert.deepEqual(shelfLifeFor(getFood('pollo'), 'carne', 'freezer'), { days: 270, source: 'usda' });
});

test('etichette e colori di urgenza sono coerenti', () => {
  assert.equal(toneForDays(-1, 3), 'expired');
  assert.equal(toneForDays(0, 3), 'today');
  assert.equal(toneForDays(3, 3), 'soon');
  assert.equal(toneForDays(4, 3), 'ok');
  assert.equal(expiryLabel(-1, 3), 'Scadenza superata ieri');
  assert.equal(expiryLabel(-3, 3), 'Scadenza superata da 3 giorni');
  assert.equal(expiryLabel(0, 3), 'In scadenza oggi');
  assert.equal(expiryLabel(2, 3), 'In scadenza tra 2 giorni');
  assert.equal(expiryLabel(9, 3), 'Tra 9 giorni');
  assert.equal(expiryShortLabel(0), 'Oggi');
  assert.equal(expiryShortLabel(5), 'Tra 5 giorni');
  assert.equal(progressPercent('2026-12-25', '2027-01-04', '2026-12-30'), 50);
  assert.equal(progressPercent('2026-12-25', '2026-12-30', '2027-01-10'), 100);
  assert.equal(formatShortDate('2027-01-03', '2026-12-31'), '3 gen 2027');
});

test('il riconoscimento degli alimenti distingue prodotti simili', () => {
  assert.equal(normalizeText("Olio d'oliva EXTRVERGINE"), 'olio d oliva extrvergine');
  assert.equal(matchFood('LATTE INTERO 1L')?.id, 'latte');
  assert.equal(matchFood('RICOTTA DI BUFALA')?.id, 'formaggio-fresco');
  assert.equal(matchFood('GRANA PADANO 200G')?.id, 'formaggio-stagionato');
  assert.equal(matchFood('PASSATA POMODORO 700G')?.id, 'passata');
  assert.equal(matchFood('POMODORI PELATI')?.id, 'passata');
  assert.equal(matchFood('POMODORINI DATTERINI')?.id, 'pomodori');
  assert.equal(matchFood('SURGELATI MISTI')?.id, 'verdure-surgelate');
  assert.equal(matchFood('DETERSIVO PIATTI'), null);
});

test('lo scontrino viene ripulito, abbinato e raggruppato', () => {
  const testo = `SUPERMERCATO VERDE
VIA ROMA 12
LATTE INTERO 1L      1,29
UOVA 6PZ             2,49
SPAGHETTI 500G       0,99 A
POMODORI CILIEGINI   2,99
RICOTTA              5 1,79
PASSATA POMODORO 700G 1,19
LATTE INTERO 1L      1,29
2 X BANANE           2,58
DETERSIVO PIATTI     2,49
TOTALE               16,61
CONTANTI             20,00
RESTO                 3,39
GRAZIE E ARRIVEDERCI`;

  const righe = parseReceiptText(testo);
  const perNome = Object.fromEntries(righe.map((riga) => [riga.name, riga]));

  assert.equal(righe.length, 8);
  assert.equal(perNome.Latte.foodId, 'latte');
  assert.equal(perNome.Latte.quantity, 2);
  assert.equal(perNome.Latte.rawText, 'LATTE INTERO 1L');
  assert.equal(perNome.Uova.foodId, 'uova');
  assert.equal(perNome['Pasta secca'].foodId, 'pasta');
  assert.equal(perNome['Pomodori'].foodId, 'pomodori');
  assert.equal(perNome['Formaggio fresco'].foodId, 'formaggio-fresco');
  assert.equal(perNome['Passata di pomodoro'].foodId, 'passata');
  assert.equal(perNome.Banane.foodId, 'banane');
  assert.equal(perNome['Detersivo piatti'].foodId, null);
  assert.equal(righe.some((riga) => /totale|contanti|resto|grazie|roma/i.test(riga.name)), false);
});

test('gli articoli dello scontrino nascono già con scadenza e categoria', () => {
  const righe = parseReceiptText('LATTE INTERO 1,29\nDETERSIVO PIATTI 2,49\nPRODOTTO CONGELATO 4,99');
  const articoli = createReviewItems(righe, '2026-12-31');
  const perNome = Object.fromEntries(articoli.map((articolo) => [articolo.name, articolo]));

  assert.equal(perNome.Latte.category, 'latticini');
  assert.equal(perNome.Latte.location, 'fridge');
  assert.equal(perNome.Latte.expiresAt, '2027-01-07');
  assert.equal(perNome['Detersivo piatti'].category, 'altro');
  assert.equal(perNome['Detersivo piatti'].location, 'pantry');
  assert.equal(perNome['Detersivo piatti'].expiresAt, '2027-01-30');
  assert.equal(perNome['Prodotto congelato'].location, 'freezer');
});

test('le ricette usano prima il cibo che scade e ignorano quello scaduto', () => {
  const items = [
    makeItem({ foodId: 'spinaci', name: 'Spinaci', expiresAt: '2026-12-31' }),
    makeItem({ id: 'item-2', foodId: 'uova', name: 'Uova', emoji: '🥚', category: 'uova', purchasedAt: '2026-12-20', expiresAt: '2027-01-10' }),
    makeItem({ id: 'item-3', foodId: 'formaggio-stagionato', name: 'Formaggio stagionato', emoji: '🧀', category: 'latticini', expiresAt: '2027-01-05' }),
    makeItem({ id: 'item-4', foodId: 'latte', name: 'Latte', emoji: '🥛', category: 'latticini', expiresAt: '2026-12-30' }),
  ];

  const suggerimenti = suggestRecipes(items, 3, '2026-12-31');
  assert.ok(suggerimenti.length > 0);
  assert.equal(suggerimenti[0].recipe.id, 'frittata-spinaci');
  assert.equal(suggerimenti[0].expiring[0]?.item.name, 'Spinaci');
  assert.equal(suggerimenti.some((suggestion) => suggestion.matchedIds.includes('latte')), false);

  const soloUova = suggestRecipes([items[1]], 3, '2026-12-31');
  assert.equal(soloUova.length, 0);
});

test('i promemoria distinguono urgenze, casa e lista condivisa', () => {
  const items = [
    makeItem({ expiresAt: '2026-12-30', name: 'Spinaci', quantity: '1 busta' }),
    makeItem({ id: 'item-2', foodId: 'latte', name: 'Latte', emoji: '🥛', category: 'latticini', location: 'fridge', quantity: '1 litro', expiresAt: '2026-12-31' }),
    makeItem({ id: 'item-3', foodId: 'pasta', name: 'Pasta secca', emoji: '🍝', category: 'dispensa', location: 'pantry', quantity: '', expiresAt: '2027-01-02' }),
    makeItem({ id: 'item-4', foodId: 'pasta', name: 'Pasta secca', emoji: '🍝', category: 'dispensa', location: 'pantry', quantity: '500 g', expiresAt: '2027-01-20' }),
  ];

  const promemoria = buildReminderMessage(items, 'Casa Dantone', 3, '2026-12-31');
  assert.match(promemoria, /Casa Dantone/);
  assert.match(promemoria, /Spinaci \(1 busta\) — scadenza superata ieri/);
  assert.match(promemoria, /Latte \(1 litro\) — in scadenza oggi/);
  assert.match(promemoria, /Pasta secca — in scadenza tra 2 giorni/);
  assert.doesNotMatch(promemoria, /20 gen|Tra 20 giorni/);

  assert.match(buildReminderMessage([], 'Casa', 3, '2026-12-31'), /dispensa è ancora vuota/);

  const lista = buildSharedListMessage(items, 'Casa Dantone', 3, '2026-12-31');
  assert.match(lista, /🧊 FRIGO/);
  assert.match(lista, /🥫 DISPENSA/);
  assert.match(lista, /Pasta secca · 500 g/);
  assert.equal(whatsappUrl('Ciao a tutti'), 'https://wa.me/?text=Ciao%20a%20tutti');
  assert.match(mailtoUrl('Tuppi', 'Latte'), /^mailto:\?subject=Tuppi&body=Latte$/);
});

test('i dati salvati vengono ripuliti prima dell’uso', () => {
  const valido = makeItem();
  assert.equal(sanitizeItems([valido, { ...valido, name: '' }, 'rotto', { ...valido, category: 'sconosciuta' }]).length, 1);
  assert.deepEqual(sanitizeItems('non un array'), []);
  assert.deepEqual(sanitizeSettings({ houseName: 'Casa Dantone', reminderDays: 99 }), {
    houseName: 'Casa Dantone',
    reminderDays: 7,
  });
  assert.deepEqual(sanitizeSettings(null), { houseName: 'Casa', reminderDays: 3 });
});
