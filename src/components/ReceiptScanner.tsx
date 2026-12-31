import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  ImagePlus,
  Info,
  LoaderCircle,
  Plus,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { CATEGORIES, FOODS, LOCATION_LABELS, getCategory, getFood, getLocationIdsForFood } from '../data/catalog';
import { newId } from '../lib/ids';
import { findFoodByName } from '../lib/matching';
import { recognizeReceipt, validateReceiptFile } from '../lib/ocr';
import { createReviewItems, parseReceiptText } from '../lib/receipt';
import {
  daysBetween,
  estimateExpiry,
  isValidIsoDate,
  shelfLifeFor,
  todayIso,
} from '../lib/shelfLife';
import { LOCATION_IDS, type CategoryId, type FoodItem, type Location, type OcrProgress, type ReviewItem } from '../types';
import { PageTop } from './PageTop';
import { ReceiptIllustration } from './Illustrations';

type Phase = 'idle' | 'processing' | 'review' | 'error' | 'done';

type ReceiptScannerProps = {
  todayLine: string;
  alertCount: number;
  onReminders: () => void;
  onAddItems: (items: FoodItem[]) => void;
  onGoPantry: () => void;
};

const TIPS = [
  { icon: Sun, title: 'Luce uniforme', text: 'Evita ombre e riflessi sulla carta.' },
  { icon: ScanLine, title: 'Scontrino intero', text: 'Inquadra tutte le righe, dall’inizio al totale.' },
  { icon: ImagePlus, title: 'Foto dritta e nitida', text: 'Appoggia il foglio su un tavolo chiaro.' },
];

const inLocation = (location: Location): string => (location === 'freezer' ? 'in freezer' : `in ${LOCATION_LABELS[location].toLowerCase()}`);

const statusLabel = (status: string): string => {
  if (status.includes('recognizing')) return 'Leggo gli articoli…';
  if (status.includes('language')) return 'Carico il dizionario italiano…';
  if (status.includes('core') || status.includes('initializ')) return 'Preparo il lettore…';
  return 'Preparo la foto…';
};

const cleanName = (value: string): string => {
  const compact = value.replace(/\s+/g, ' ').trim();
  return compact ? compact.charAt(0).toLocaleUpperCase('it-IT') + compact.slice(1) : '';
};

const isCompleteReviewItem = (item: ReviewItem, purchaseDate: string): boolean =>
  item.name.trim().length >= 2 &&
  isValidIsoDate(item.expiresAt) &&
  isValidIsoDate(purchaseDate) &&
  daysBetween(purchaseDate, item.expiresAt) >= 0;

export function ReceiptScanner({
  todayLine,
  alertCount,
  onReminders,
  onAddItems,
  onGoPantry,
}: ReceiptScannerProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [previewUrl, setPreviewUrl] = useState('');
  const [progress, setProgress] = useState<OcrProgress>({ status: '', progress: 0 });
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [purchaseDate, setPurchaseDate] = useState(todayIso());
  const [error, setError] = useState('');
  const [addedCount, setAddedCount] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef('');
  const runIdRef = useRef(0);

  useEffect(
    () => () => {
      runIdRef.current += 1;
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  const reset = () => {
    runIdRef.current += 1;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = '';
    setPreviewUrl('');
    setPhase('idle');
    setError('');
    setProgress({ status: '', progress: 0 });
    setReviewItems([]);
    setAddedCount(0);
    setPurchaseDate(todayIso());
    setDragActive(false);
  };

  const startScan = async (file: File | null | undefined) => {
    if (!file) return;
    runIdRef.current += 1;
    const currentRun = runIdRef.current;

    const problem = validateReceiptFile(file);
    if (problem) {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
      setPreviewUrl('');
      setError(problem);
      setPhase('idle');
      return;
    }

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;

    const date = todayIso();
    setPreviewUrl(url);
    setError('');
    setReviewItems([]);
    setPurchaseDate(date);
    setProgress({ status: 'Preparo la foto…', progress: 0.01 });
    setPhase('processing');

    try {
      const text = await recognizeReceipt(file, (nextProgress) => {
        if (runIdRef.current === currentRun) setProgress(nextProgress);
      });
      if (runIdRef.current !== currentRun) return;

      const parsed = parseReceiptText(text);
      setReviewItems(createReviewItems(parsed, date).map((item) => ({ ...item, checked: true })));
      setPhase('review');
    } catch {
      if (runIdRef.current !== currentRun) return;
      setError('Non siamo riusciti a leggere lo scontrino. Riprova con una foto più nitida, ben illuminata e con tutto il foglio dentro.');
      setPhase('error');
    }
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    void startScan(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    void startScan(event.dataTransfer.files?.[0]);
  };

  const updateReviewItem = (key: string, update: (item: ReviewItem) => ReviewItem) => {
    setReviewItems((current) => current.map((item) => (item.key === key ? update(item) : item)));
  };

  const handleReviewName = (key: string, value: string) => {
    updateReviewItem(key, (item) => {
      const food = findFoodByName(value);
      const category = food ? food.category : item.category;
      const allowed = getLocationIdsForFood(food, category);
      const location = food ? (allowed.includes(item.location) ? item.location : allowed[0]) : item.location;
      return {
        ...item,
        name: value,
        foodId: food?.id ?? null,
        category,
        location,
        expiresAt: estimateExpiry(purchaseDate, food, category, location),
      };
    });
  };

  const handleReviewCategory = (key: string, nextCategory: CategoryId) => {
    updateReviewItem(key, (item) => ({
      ...item,
      foodId: null,
      category: nextCategory,
      expiresAt: estimateExpiry(purchaseDate, null, nextCategory, item.location),
    }));
  };

  const handleReviewLocation = (key: string, nextLocation: Location) => {
    updateReviewItem(key, (item) => ({
      ...item,
      location: nextLocation,
      expiresAt: estimateExpiry(purchaseDate, getFood(item.foodId), item.category, nextLocation),
    }));
  };

  const handlePurchaseDate = (value: string) => {
    setPurchaseDate(value);
    if (!isValidIsoDate(value)) return;
    setReviewItems((current) =>
      current.map((item) => ({
        ...item,
        expiresAt: estimateExpiry(value, getFood(item.foodId), item.category, item.location),
      })),
    );
  };

  const addBlankRow = () => {
    const date = isValidIsoDate(purchaseDate) ? purchaseDate : todayIso();
    setReviewItems((current) => [
      ...current,
      {
        key: `manual-${newId()}`,
        checked: true,
        rawText: '',
        name: '',
        foodId: null,
        category: 'altro',
        location: 'pantry',
        quantity: 1,
        expiresAt: estimateExpiry(date, null, 'altro', 'pantry'),
      },
    ]);
  };

  const allSelected = reviewItems.length > 0 && reviewItems.every((item) => item.checked);
  const selectedItems = reviewItems.filter((item) => item.checked && isCompleteReviewItem(item, purchaseDate));

  const confirmItems = () => {
    if (selectedItems.length === 0) return;
    const newItems: FoodItem[] = selectedItems.map((item) => {
      const food = getFood(item.foodId);
      const category = food?.category ?? item.category;
      return {
        id: newId(),
        foodId: food?.id ?? null,
        name: food?.name ?? cleanName(item.name),
        emoji: food?.emoji ?? getCategory(category).emoji,
        category,
        location: item.location,
        quantity: `${Math.max(1, Math.min(99, Math.round(item.quantity)))} pz`,
        purchasedAt: purchaseDate,
        expiresAt: item.expiresAt,
      };
    });
    onAddItems(newItems);
    runIdRef.current += 1;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = '';
    setPreviewUrl('');
    setAddedCount(newItems.length);
    setPhase('done');
  };

  const percent = Math.min(100, Math.max(2, Math.round(progress.progress * 100)));

  return (
    <div className="page receipt-page">
      <PageTop todayLine={todayLine} alertCount={alertCount} onReminders={onReminders} />

      <header className="page-head">
        <div>
          <p className="eyebrow">SCONTRINO</p>
          <h1>Dallo scontrino alla dispensa</h1>
          <p className="lede">
            Fotografa lo scontrino: leggiamo noi gli articoli. Tu controlli nomi e scadenze, poi confermi.
          </p>
        </div>
      </header>

      {phase === 'idle' && (
        <>
          {error && (
            <p className="scan-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" /> {error}
            </p>
          )}

          <div
            className={`scan-card ${dragActive ? 'is-dragging' : ''}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragActive(false);
            }}
            onDrop={handleDrop}
          >
            <div className="scan-visual">
              <ReceiptIllustration />
            </div>
            <div className="scan-copy">
              <span className="chip">
                <ScanLine size={14} aria-hidden="true" /> Lettura nel browser
              </span>
              <h2>Scatta una foto allo scontrino</h2>
              <p>
                Usa la fotocamera del telefono o scegli un’immagine dalla galleria. Tuppi riconosce il testo sul tuo
                dispositivo e prepara gli articoli da controllare.
              </p>
              <div className="scan-buttons">
                <button type="button" className="btn btn-primary btn-lg" onClick={() => cameraInputRef.current?.click()}>
                  <Camera size={19} aria-hidden="true" /> Scatta foto
                </button>
                <button type="button" className="btn btn-soft btn-lg" onClick={() => galleryInputRef.current?.click()}>
                  <ImagePlus size={19} aria-hidden="true" /> Scegli dalla galleria
                </button>
                <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleInput} hidden />
                <input ref={galleryInputRef} type="file" accept="image/*" onChange={handleInput} hidden />
              </div>
              <p className="scan-drop-hint">Oppure trascina qui la foto, se sei al computer.</p>
              <p className="privacy-note">
                <ShieldCheck size={15} aria-hidden="true" /> La foto resta sul tuo dispositivo: non viene caricata da
                nessuna parte.
              </p>
            </div>
          </div>

          <div className="scan-tips">
            {TIPS.map((tip) => (
              <div className="scan-tip" key={tip.title}>
                <span className="tip-icon" aria-hidden="true">
                  <tip.icon size={19} />
                </span>
                <div>
                  <strong>{tip.title}</strong>
                  <p>{tip.text}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {phase === 'processing' && (
        <div className="scan-card scan-card-processing" aria-live="polite">
          <div className="scan-visual">
            <div className="scan-preview-frame">
              <img src={previewUrl} alt="Scontrino in lettura" className="scan-preview-image" />
              <span className="scan-beam" aria-hidden="true" />
            </div>
          </div>
          <div className="scan-copy">
            <span className="chip">
              <LoaderCircle size={14} className="spin" aria-hidden="true" /> Lettura in corso
            </span>
            <h2>Sto leggendo lo scontrino…</h2>
            <p>
              Il riconoscimento avviene sul tuo dispositivo. La prima volta può richiedere qualche secondo in più per
              preparare il lettore.
            </p>
            <div
              className="ocr-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label="Avanzamento della lettura"
            >
              <span style={{ width: `${percent}%` }} />
            </div>
            <div className="ocr-progress-row">
              <span>{statusLabel(progress.status)}</span>
              <strong>{percent}%</strong>
            </div>
            <button type="button" className="btn btn-soft" onClick={reset}>
              <X size={17} aria-hidden="true" /> Annulla
            </button>
          </div>
        </div>
      )}

      {phase === 'error' && (
        <div className="scan-card scan-card-error">
          <div className="scan-visual">
            {previewUrl && <img src={previewUrl} alt="Scontrino non leggibile" className="scan-preview-image" />}
          </div>
          <div className="scan-copy">
            <span className="chip chip-error">
              <AlertCircle size={14} aria-hidden="true" /> Lettura non riuscita
            </span>
            <h2>Non riusciamo a leggere questa foto.</h2>
            <p>{error}</p>
            <div className="scan-buttons">
              <button type="button" className="btn btn-primary btn-lg" onClick={reset}>
                <RefreshCw size={18} aria-hidden="true" /> Riprova con un’altra foto
              </button>
            </div>
            <p className="privacy-note">
              <ShieldCheck size={15} aria-hidden="true" /> Nessuna foto è stata inviata o salvata.
            </p>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="scan-done">
          <span className="done-icon" aria-hidden="true">
            <Check size={38} />
          </span>
          <p className="eyebrow">FATTO</p>
          <h2>
            {addedCount === 1 ? '1 articolo aggiunto alla dispensa' : `${addedCount} articoli aggiunti alla dispensa`}
          </h2>
          <p>
            Abbiamo calcolato le scadenze con le linee guida USDA. Puoi controllarle e modificarle nella scheda
            Dispensa.
          </p>
          <div className="done-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onGoPantry}>
              Vai alla dispensa <ArrowRight size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-soft btn-lg" onClick={reset}>
              <ScanLine size={18} aria-hidden="true" /> Leggi un altro scontrino
            </button>
          </div>
        </div>
      )}

      {phase === 'review' && (
        <div className="review-layout">
          <aside className="review-preview">
            <div className="preview-frame">
              <img src={previewUrl} alt="Anteprima dello scontrino analizzato" className="scan-preview-image" />
            </div>
            <button type="button" className="btn btn-soft btn-full" onClick={reset}>
              <RefreshCw size={17} aria-hidden="true" /> Nuova foto
            </button>
            <p className="privacy-note">
              <ShieldCheck size={15} aria-hidden="true" /> La foto resta solo in memoria e viene eliminata quando esci
              da questa schermata.
            </p>
          </aside>

          <div className="review-main">
            <div className="review-head">
              <div>
                <p className="eyebrow">RIGA PER RIGA</p>
                <h2>Controlla gli articoli</h2>
                <p>
                  {reviewItems.length === 0
                    ? 'Non abbiamo trovato articoli chiari. Puoi aggiungerli a mano qui sotto.'
                    : `Abbiamo trovato ${reviewItems.length} ${reviewItems.length === 1 ? 'articolo' : 'articoli'}. Correggi ciò che serve e togli quello che non c’entra.`}
                </p>
              </div>
              <span className="ocr-badge">
                <Sparkles size={14} aria-hidden="true" /> Letti nel browser
              </span>
            </div>

            <div className="review-toolbar">
              <label className="toolbar-date">
                <CalendarDays size={16} aria-hidden="true" />
                <span>Data di acquisto</span>
                <input type="date" value={purchaseDate} onChange={(event) => handlePurchaseDate(event.target.value)} />
              </label>
              {reviewItems.length > 0 && (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() =>
                    setReviewItems((current) => current.map((item) => ({ ...item, checked: !allSelected })))
                  }
                >
                  {allSelected ? 'Deseleziona tutti' : 'Seleziona tutti'}
                </button>
              )}
            </div>

            {reviewItems.length === 0 ? (
              <div className="review-empty">
                <span aria-hidden="true">🧾</span>
                <h3>Nessun articolo riconosciuto</h3>
                <p>Prova con una foto più nitida oppure aggiungi gli articoli a mano.</p>
              </div>
            ) : (
              <div className="review-list">
                {reviewItems.map((item) => {
                  const food = getFood(item.foodId);
                  const categoryId = food?.category ?? item.category;
                  const category = getCategory(categoryId);
                  const emoji = food?.emoji ?? category.emoji;
                  const allowedLocations = getLocationIdsForFood(food, item.category);
                  const shelf = shelfLifeFor(food, item.category, item.location);
                  const complete = isCompleteReviewItem(item, purchaseDate);
                  const warning = !complete
                    ? 'Completa nome e scadenza (non prima dell’acquisto) per aggiungere questo articolo.'
                    : null;

                  return (
                    <article className={`review-row ${item.checked ? '' : 'is-off'}`} key={item.key}>
                      <input
                        type="checkbox"
                        className="check-input row-check"
                        checked={item.checked}
                        onChange={(event) => updateReviewItem(item.key, (current) => ({ ...current, checked: event.target.checked }))}
                        aria-label={`Includi ${item.name || 'nuovo articolo'}`}
                      />

                      <div className="row-emoji" style={{ background: category.tint }} aria-hidden="true">
                        {emoji}
                      </div>

                      <div className="row-fields">
                        <label className="field row-name">
                          <span>Articolo</span>
                          <input
                            list="receipt-catalog"
                            value={item.name}
                            onChange={(event) => handleReviewName(item.key, event.target.value)}
                            placeholder="Nome dell’articolo"
                            maxLength={60}
                          />
                        </label>

                        <div className="row-grid">
                          <label className="field">
                            <span>Dove</span>
                            <select
                              value={item.location}
                              onChange={(event) => handleReviewLocation(item.key, event.target.value as Location)}
                            >
                              {LOCATION_IDS.map((location) => (
                                <option key={location} value={location} disabled={!allowedLocations.includes(location)}>
                                  {LOCATION_LABELS[location]}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="field">
                            <span>Categoria</span>
                            <select
                              value={item.category}
                              onChange={(event) => handleReviewCategory(item.key, event.target.value as CategoryId)}
                            >
                              {CATEGORIES.map((option) => (
                                <option key={option.id} value={option.id}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="field qty-field">
                            <span>Qtà</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={99}
                              value={item.quantity}
                              onChange={(event) =>
                                updateReviewItem(item.key, (current) => ({
                                  ...current,
                                  quantity: Math.max(1, Math.min(99, Math.round(Number(event.target.value) || 1))),
                                }))
                              }
                            />
                          </label>

                          <label className="field">
                            <span>Scade il</span>
                            <input
                              type="date"
                              value={item.expiresAt}
                              onChange={(event) =>
                                updateReviewItem(item.key, (current) => ({ ...current, expiresAt: event.target.value }))
                              }
                            />
                          </label>
                        </div>

                        {warning ? (
                          <p className="row-note is-warning">
                            <AlertCircle size={13} aria-hidden="true" /> {warning}
                          </p>
                        ) : food ? (
                          <p className="row-note">
                            <BadgeCheck size={14} aria-hidden="true" /> Stima USDA/FoodKeeper: {shelf.days} giorni{' '}
                            {inLocation(item.location)}
                            {item.rawText ? ` · letto “${item.rawText}”` : ''}
                          </p>
                        ) : (
                          <p className="row-note">
                            <Info size={14} aria-hidden="true" /> Stima dalla categoria: {shelf.days} giorni{' '}
                            {inLocation(item.location)}
                            {item.rawText ? ` · letto “${item.rawText}”` : ''} · controlla l’abbinamento
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        className="icon-btn row-remove"
                        onClick={() => setReviewItems((current) => current.filter((entry) => entry.key !== item.key))}
                        aria-label={`Togli ${item.name || 'articolo'}`}
                        title="Togli articolo"
                      >
                        <X size={18} />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            <datalist id="receipt-catalog">
              {FOODS.map((food) => (
                <option key={food.id} value={food.name} />
              ))}
            </datalist>

            <button type="button" className="btn btn-outline add-row-btn" onClick={addBlankRow}>
              <Plus size={17} aria-hidden="true" /> Aggiungi un articolo a mano
            </button>

            <div className="review-submit">
              <div>
                <strong>
                  {selectedItems.length} {selectedItems.length === 1 ? 'articolo selezionato' : 'articoli selezionati'}
                </strong>
                <span>Saranno aggiunti alla dispensa con la scadenza indicata.</span>
              </div>
              <button type="button" className="btn btn-primary btn-lg" disabled={selectedItems.length === 0} onClick={confirmItems}>
                <Check size={18} aria-hidden="true" /> Aggiungi alla dispensa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
