import { CATEGORY_IDS, type CatalogFood, type Category, type CategoryId, type Location } from '../types';

export const CATEGORIES: Category[] = [
  { id: 'verdura', label: 'Verdure', emoji: '🥬', tint: '#E4EDD5', defaultDays: { fridge: 7, pantry: 3, freezer: 240 } },
  { id: 'frutta', label: 'Frutta', emoji: '🍎', tint: '#F8E4CF', defaultDays: { fridge: 7, pantry: 4, freezer: 240 } },
  { id: 'latticini', label: 'Latticini', emoji: '🥛', tint: '#F4EBCF', defaultDays: { fridge: 7, pantry: 1, freezer: 60 } },
  { id: 'uova', label: 'Uova', emoji: '🥚', tint: '#F8E8C8', defaultDays: { fridge: 35, pantry: 7, freezer: 180 } },
  { id: 'carne', label: 'Carne e salumi', emoji: '🍖', tint: '#F6DAD2', defaultDays: { fridge: 3, pantry: 1, freezer: 120 } },
  { id: 'pesce', label: 'Pesce', emoji: '🐟', tint: '#D8E8EA', defaultDays: { fridge: 2, pantry: 1, freezer: 90 } },
  { id: 'pane', label: 'Pane e cereali', emoji: '🍞', tint: '#F1E2C4', defaultDays: { fridge: 4, pantry: 3, freezer: 90 } },
  { id: 'dispensa', label: 'Dispensa', emoji: '🥫', tint: '#EAE1CF', defaultDays: { fridge: 30, pantry: 180, freezer: 180 } },
  { id: 'legumi', label: 'Legumi', emoji: '🫘', tint: '#E8DDC8', defaultDays: { fridge: 4, pantry: 365, freezer: 180 } },
  { id: 'avanzi', label: 'Avanzi e cotti', emoji: '🍲', tint: '#F2E0CB', defaultDays: { fridge: 4, pantry: 1, freezer: 60 } },
  { id: 'surgelati', label: 'Surgelati', emoji: '❄️', tint: '#DCE9EC', defaultDays: { fridge: 2, pantry: 1, freezer: 240 } },
  { id: 'dolci', label: 'Dolci', emoji: '🍪', tint: '#F3DDE3', defaultDays: { fridge: 14, pantry: 60, freezer: 120 } },
  { id: 'bevande', label: 'Bevande', emoji: '🧃', tint: '#E2EAD9', defaultDays: { fridge: 7, pantry: 30, freezer: 180 } },
  { id: 'altro', label: 'Altro', emoji: '🛍️', tint: '#EAE5DC', defaultDays: { fridge: 7, pantry: 30, freezer: 180 } },
];

export const LOCATION_LABELS: Record<Location, string> = {
  fridge: 'Frigo',
  pantry: 'Dispensa',
  freezer: 'Freezer',
};

export const LOCATION_EMOJI: Record<Location, string> = {
  fridge: '🧊',
  pantry: '🥫',
  freezer: '❄️',
};

export const getCategory = (id: CategoryId): Category =>
  CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const getLocationIdsForFood = (food: CatalogFood | null, category: CategoryId): Location[] => {
  if (food) return Object.keys(food.days) as Location[];
  return Object.keys(getCategory(category).defaultDays) as Location[];
};

/**
 * Stime di conservazione basate sulle linee guida USDA / FoodKeeper.
 * I giorni si contano dall'acquisto o dall'apertura e valgono per cibo conservato
 * a 4 °C o meno (frigo) e -18 °C o meno (freezer). L'etichetta ha sempre la precedenza.
 */
export const FOODS: CatalogFood[] = [
  { id: 'spinaci', name: 'Spinaci', emoji: '🥬', category: 'verdura', keywords: ['spinaci', 'spinacio'], days: { fridge: 5, freezer: 300 } },
  { id: 'insalata', name: 'Insalata', emoji: '🥗', category: 'verdura', keywords: ['insalata', 'lattuga', 'rucola', 'radicchio', 'valeriana', 'misticanza'], days: { fridge: 5 } },
  { id: 'pomodori', name: 'Pomodori', emoji: '🍅', category: 'verdura', keywords: ['pomodori', 'pomodoro', 'pomodorini', 'pomodorino', 'datterini', 'ciliegini'], days: { fridge: 7, pantry: 3 } },
  { id: 'carote', name: 'Carote', emoji: '🥕', category: 'verdura', keywords: ['carote', 'carota'], days: { fridge: 21, freezer: 300 } },
  { id: 'zucchine', name: 'Zucchine', emoji: '🥒', category: 'verdura', keywords: ['zucchine', 'zucchina'], days: { fridge: 7, freezer: 240 } },
  { id: 'peperoni', name: 'Peperoni', emoji: '🫑', category: 'verdura', keywords: ['peperoni', 'peperone'], days: { fridge: 10, freezer: 240 } },
  { id: 'broccoli', name: 'Broccoli e cavolfiore', emoji: '🥦', category: 'verdura', keywords: ['broccoli', 'broccolo', 'cavolfiore', 'cavolo'], days: { fridge: 7, freezer: 300 } },
  { id: 'cipolle', name: 'Cipolle', emoji: '🧅', category: 'verdura', keywords: ['cipolle', 'cipolla', 'scalogno', 'scalogni'], days: { pantry: 60, fridge: 30 } },
  { id: 'patate', name: 'Patate', emoji: '🥔', category: 'verdura', keywords: ['patate', 'patata'], days: { pantry: 45 } },
  { id: 'zucca', name: 'Zucca', emoji: '🎃', category: 'verdura', keywords: ['zucca'], days: { pantry: 30, fridge: 14 } },
  { id: 'funghi', name: 'Funghi', emoji: '🍄', category: 'verdura', keywords: ['funghi', 'fungo', 'champignon', 'champignons'], days: { fridge: 5 } },
  { id: 'melanzane', name: 'Melanzane', emoji: '🍆', category: 'verdura', keywords: ['melanzane', 'melanzana'], days: { fridge: 5 } },
  { id: 'mele', name: 'Mele', emoji: '🍎', category: 'frutta', keywords: ['mele', 'mela'], days: { fridge: 30, pantry: 5 } },
  { id: 'banane', name: 'Banane', emoji: '🍌', category: 'frutta', keywords: ['banane', 'banana'], days: { pantry: 4, fridge: 7 } },
  { id: 'arance', name: 'Arance e mandarini', emoji: '🍊', category: 'frutta', keywords: ['arance', 'arancia', 'mandarini', 'mandarino', 'clementine'], days: { fridge: 21, pantry: 7 } },
  { id: 'limoni', name: 'Limoni', emoji: '🍋', category: 'frutta', keywords: ['limoni', 'limone'], days: { fridge: 21, pantry: 7 } },
  { id: 'fragole', name: 'Fragole', emoji: '🍓', category: 'frutta', keywords: ['fragole', 'fragola'], days: { fridge: 3, freezer: 240 } },
  { id: 'frutti-di-bosco', name: 'Frutti di bosco', emoji: '🫐', category: 'frutta', keywords: ['frutti di bosco', 'mirtilli', 'mirtillo', 'lamponi', 'lampone', 'more', 'mora', 'ribes'], days: { fridge: 3, freezer: 240 } },
  { id: 'avocado', name: 'Avocado', emoji: '🥑', category: 'frutta', keywords: ['avocado'], days: { fridge: 4, pantry: 2 } },
  { id: 'uva', name: 'Uva', emoji: '🍇', category: 'frutta', keywords: ['uva', 'acini'], days: { fridge: 7 } },
  { id: 'latte', name: 'Latte', emoji: '🥛', category: 'latticini', keywords: ['latte', 'latte intero', 'latte parzialmente scremato', 'latte scremato'], days: { fridge: 7 } },
  { id: 'yogurt', name: 'Yogurt', emoji: '🥣', category: 'latticini', keywords: ['yogurt', 'yoghurt', 'yogurt greco'], days: { fridge: 14 } },
  { id: 'mozzarella', name: 'Mozzarella', emoji: '🧀', category: 'latticini', keywords: ['mozzarella', 'mozzarelle', 'burrata', 'fiordilatte'], days: { fridge: 5 } },
  { id: 'formaggio-fresco', name: 'Formaggio fresco', emoji: '🧀', category: 'latticini', keywords: ['ricotta', 'stracchino', 'crescenza', 'philadelphia', 'formaggio spalmabile', 'fiocchi di latte', 'feta'], days: { fridge: 7 } },
  { id: 'formaggio-stagionato', name: 'Formaggio stagionato', emoji: '🧀', category: 'latticini', keywords: ['grana', 'parmigiano', 'pecorino', 'emmental', 'gouda', 'formaggio stagionato', 'formaggio'], days: { fridge: 28, freezer: 180 } },
  { id: 'burro', name: 'Burro', emoji: '🧈', category: 'latticini', keywords: ['burro'], days: { fridge: 60, freezer: 270 } },
  { id: 'panna', name: 'Panna', emoji: '🥛', category: 'latticini', keywords: ['panna', 'panna da cucina', 'panna fresca'], days: { fridge: 7 } },
  { id: 'uova', name: 'Uova', emoji: '🥚', category: 'uova', keywords: ['uova', 'uovo'], days: { fridge: 35 } },
  { id: 'pollo', name: 'Pollo', emoji: '🍗', category: 'carne', keywords: ['pollo', 'petto di pollo', 'cosce di pollo', 'fusi di pollo', 'tacchino'], days: { fridge: 2, freezer: 270 } },
  { id: 'macinato', name: 'Carne macinata', emoji: '🥩', category: 'carne', keywords: ['carne macinata', 'macinato', 'hamburger', 'polpette'], days: { fridge: 2, freezer: 120 } },
  { id: 'manzo', name: 'Manzo', emoji: '🥩', category: 'carne', keywords: ['manzo', 'bistecca', 'fettina', 'fettine', 'roast beef', 'vitello'], days: { fridge: 5, freezer: 300 } },
  { id: 'maiale', name: 'Maiale', emoji: '🍖', category: 'carne', keywords: ['maiale', 'costine', 'salsiccia', 'salsicce', 'arista'], days: { fridge: 5, freezer: 180 } },
  { id: 'prosciutto', name: 'Prosciutto e affettati', emoji: '🥓', category: 'carne', keywords: ['prosciutto cotto', 'prosciutto crudo', 'prosciutto', 'bresaola', 'affettato', 'affettati'], days: { fridge: 5, freezer: 60 } },
  { id: 'salame', name: 'Salame', emoji: '🍖', category: 'carne', keywords: ['salame', 'salumi', 'mortadella', 'speck'], days: { fridge: 7 } },
  { id: 'pesce-fresco', name: 'Pesce fresco', emoji: '🐟', category: 'pesce', keywords: ['pesce', 'merluzzo', 'orata', 'branzino', 'salmone', 'tonno fresco', 'gamberi', 'gamberetti', 'vongole', 'cozze'], days: { fridge: 2, freezer: 180 } },
  { id: 'tonno', name: 'Tonno in scatola', emoji: '🥫', category: 'dispensa', keywords: ['tonno in scatola', 'tonno', 'scatoletta di tonno'], days: { pantry: 365, fridge: 4 } },
  { id: 'pane', name: 'Pane', emoji: '🍞', category: 'pane', keywords: ['pane', 'baguette', 'panino', 'panini', 'focaccia', 'piadina'], days: { pantry: 4, freezer: 90 } },
  { id: 'pasta', name: 'Pasta secca', emoji: '🍝', category: 'dispensa', keywords: ['pasta', 'spaghetti', 'penne', 'fusilli', 'rigatoni', 'farfalle', 'tagliatelle', 'gnocchi', 'maccheroni'], days: { pantry: 730 } },
  { id: 'riso', name: 'Riso', emoji: '🍚', category: 'dispensa', keywords: ['riso', 'arborio', 'carnaroli', 'basmati'], days: { pantry: 365 } },
  { id: 'farina', name: 'Farina', emoji: '🌾', category: 'dispensa', keywords: ['farina', 'farina 00', 'farina 0'], days: { pantry: 365 } },
  { id: 'cereali', name: 'Cereali', emoji: '🥣', category: 'dispensa', keywords: ['cereali', 'corn flakes', 'muesli', 'fiocchi d avena', 'avena', 'orzo'], days: { pantry: 180 } },
  { id: 'legumi', name: 'Legumi in scatola', emoji: '🫘', category: 'legumi', keywords: ['lenticchie', 'lenticchia', 'fagioli', 'fagiolini', 'ceci', 'piselli', 'legumi'], days: { pantry: 365, fridge: 4 } },
  { id: 'passata', name: 'Passata di pomodoro', emoji: '🥫', category: 'dispensa', keywords: ['passata', 'passata di pomodoro', 'passata pomodoro', 'salsa di pomodoro', 'salsa pomodoro', 'sugo', 'pelati', 'pomodori pelati'], days: { pantry: 365, fridge: 5 } },
  { id: 'pesto', name: 'Pesto', emoji: '🥫', category: 'dispensa', keywords: ['pesto', 'pesto alla genovese'], days: { pantry: 180, fridge: 7 } },
  { id: 'olio', name: "Olio d'oliva", emoji: '🫒', category: 'dispensa', keywords: ['olio', 'olio di oliva', 'olio extravergine', 'evo'], days: { pantry: 365 } },
  { id: 'biscotti', name: 'Biscotti', emoji: '🍪', category: 'dispensa', keywords: ['biscotti', 'biscotto', 'frollini', 'wafer', 'merendine'], days: { pantry: 180 } },
  { id: 'cioccolato', name: 'Cioccolato', emoji: '🍫', category: 'dolci', keywords: ['cioccolato', 'cioccolatini', 'cioccolata', 'cacao'], days: { pantry: 365 } },
  { id: 'gelato', name: 'Gelato', emoji: '🍨', category: 'dolci', keywords: ['gelato', 'gelati', 'ghiaccioli'], days: { freezer: 120 } },
  { id: 'verdure-surgelate', name: 'Verdure surgelate', emoji: '🥦', category: 'surgelati', keywords: ['verdure surgelate', 'minestrone surgelato', 'piselli surgelati', 'spinaci surgelati', 'surgelati', 'patatine surgelate'], days: { freezer: 300, fridge: 2 } },
  { id: 'avanzi', name: 'Avanzi cotti', emoji: '🍲', category: 'avanzi', keywords: ['avanzi', 'avanzo', 'cibo cotto', 'lasagne', 'parmigiana', 'risotto'], days: { fridge: 4, freezer: 120 } },
  { id: 'pasta-cotta', name: 'Riso o pasta cotti', emoji: '🍚', category: 'avanzi', keywords: ['pasta cotta', 'riso cotto', 'pasta avanzata', 'riso avanzato'], days: { fridge: 4, freezer: 60 } },
  { id: 'pizza', name: 'Pizza', emoji: '🍕', category: 'avanzi', keywords: ['pizza', 'pizzette'], days: { fridge: 3, freezer: 60 } },
  { id: 'bevande', name: 'Bevande', emoji: '🧃', category: 'bevande', keywords: ['succo', 'succo di frutta', 'aranciata', 'cola', 'bibita', 'acqua', 'birra'], days: { pantry: 180, fridge: 7 } },
];

export const getFood = (id: string | null | undefined): CatalogFood | null =>
  FOODS.find((food) => food.id === id) ?? null;

export const getCategoryId = (value: unknown): CategoryId | null =>
  typeof value === 'string' && CATEGORY_IDS.includes(value as CategoryId) ? (value as CategoryId) : null;
