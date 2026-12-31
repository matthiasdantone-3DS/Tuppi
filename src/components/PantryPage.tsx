import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Info, Pencil, Plus, ScanLine, Send, Trash2 } from 'lucide-react';
import { LOCATION_EMOJI, LOCATION_LABELS, getCategory } from '../data/catalog';
import {
  daysLeft,
  expiryLabel,
  expiryShortLabel,
  formatShortDate,
  progressPercent,
  toneForDays,
  todayIso,
} from '../lib/shelfLife';
import { LOCATION_IDS, type FoodItem, type Location } from '../types';
import { EmptyFridgeIllustration } from './Illustrations';
import { PageTop } from './PageTop';

type PantryFilter = 'all' | Location;

type PantryPageProps = {
  items: FoodItem[];
  reminderDays: number;
  todayLine: string;
  alertCount: number;
  onAdd: () => void;
  onEdit: (item: FoodItem) => void;
  onConsume: (item: FoodItem) => void;
  onRemind: () => void;
  onScan: () => void;
  onGoRecipes: () => void;
};

const FILTERS: { id: PantryFilter; label: string }[] = [
  { id: 'all', label: 'Tutti' },
  { id: 'fridge', label: 'Frigo' },
  { id: 'pantry', label: 'Dispensa' },
  { id: 'freezer', label: 'Freezer' },
];

export function PantryPage({
  items,
  reminderDays,
  todayLine,
  alertCount,
  onAdd,
  onEdit,
  onConsume,
  onRemind,
  onScan,
  onGoRecipes,
}: PantryPageProps) {
  const today = todayIso();
  const [filter, setFilter] = useState<PantryFilter>('all');

  const sorted = useMemo(
    () =>
      items
        .map((item) => ({ item, days: daysLeft(item.expiresAt, today) }))
        .sort((a, b) => a.days - b.days || a.item.name.localeCompare(b.item.name, 'it')),
    [items, today],
  );

  const expiringSoon = sorted.filter((entry) => entry.days >= 0 && entry.days <= reminderDays);
  const expired = sorted.filter((entry) => entry.days < 0);
  const boardItems = expiringSoon.length > 0 ? expiringSoon : expired;
  const visible = filter === 'all' ? sorted : sorted.filter((entry) => entry.item.location === filter);

  const locationCounts: Record<Location, number> = {
    fridge: items.filter((item) => item.location === 'fridge').length,
    pantry: items.filter((item) => item.location === 'pantry').length,
    freezer: items.filter((item) => item.location === 'freezer').length,
  };

  const dayWord = reminderDays === 1 ? 'giorno' : 'giorni';
  const plural = (count: number) => (count === 1 ? 'alimento' : 'alimenti');

  let boardEyebrow = 'TUTTO SOTTO CONTROLLO';
  let boardTitle = 'Nessuna scadenza in vista';
  let boardSub = `Nessun alimento va consumato entro ${reminderDays} ${dayWord}. Intanto dai un’occhiata alle ricette.`;

  if (sorted.length === 0) {
    boardEyebrow = 'SI PARTE DA QUI';
    boardTitle = 'La dispensa è ancora vuota';
    boardSub = 'Aggiungi il primo alimento o leggi lo scontrino: Tuppi calcola la scadenza e ti suggerisce cosa cucinare.';
  } else if (expiringSoon.length > 0) {
    boardEyebrow = 'DA TENERE D’OCCHIO';
    boardTitle =
      expiringSoon.length === 1
        ? 'Un alimento da consumare presto'
        : `${expiringSoon.length} alimenti da consumare presto`;
    boardSub = `Entro ${reminderDays} ${dayWord}. Tuppi prepara il promemoria, tu scegli chi avvisare.`;
  } else if (expired.length > 0) {
    boardEyebrow = 'SCADENZE DA CONTROLLARE';
    boardTitle =
      expired.length === 1 ? 'Un alimento ha superato la scadenza' : `${expired.length} alimenti hanno superato la scadenza`;
    boardSub = 'Controlla aspetto e odore, poi smaltisci quello che non va. Le ricette non usano il cibo scaduto.';
  }

  return (
    <div className="page pantry-page">
      <PageTop todayLine={todayLine} alertCount={alertCount} onReminders={onRemind} />

      <header className="page-head">
        <div>
          <p className="eyebrow">LA TUA DISPENSA</p>
          <h1>Cosa c’è in casa?</h1>
          <p className="lede">
            Annota ciò che compri: Tuppi stima la scadenza con le linee guida USDA e ti dice cosa mangiare prima.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={onAdd}>
            <Plus size={19} aria-hidden="true" /> Aggiungi alimento
          </button>
          <button type="button" className="btn btn-soft btn-lg" onClick={onScan}>
            <ScanLine size={19} aria-hidden="true" /> Leggi scontrino
          </button>
        </div>
      </header>

      <section
        className={`status-board ${expiringSoon.length === 0 && expired.length > 0 ? 'has-expired' : ''}`}
        aria-label="Riepilogo della dispensa"
      >
        <div className="status-main">
          <div className="status-copy">
            <p className="eyebrow light">{boardEyebrow}</p>
            <h2>{boardTitle}</h2>
            <p className="status-sub">{boardSub}</p>

            {boardItems.length > 0 && (
              <div className="status-chips">
                {boardItems.slice(0, 3).map(({ item, days }) => (
                  <span className="status-chip" key={item.id}>
                    <span aria-hidden="true">{item.emoji}</span>
                    {item.name}
                    <em>· {expiryShortLabel(days)}</em>
                  </span>
                ))}
                {boardItems.length > 3 && <span className="status-more">+{boardItems.length - 3}</span>}
              </div>
            )}

            {expiringSoon.length > 0 && expired.length > 0 && (
              <p className="status-extra">
                <AlertTriangle size={14} aria-hidden="true" />
                {expired.length === 1
                  ? 'Un altro alimento ha superato la scadenza.'
                  : `Altri ${expired.length} alimenti hanno superato la scadenza.`}
              </p>
            )}
          </div>

          {expiringSoon.length > 0 ? (
            <button type="button" className="btn btn-sun" onClick={onRemind}>
              <Send size={17} aria-hidden="true" /> Avvisa casa
            </button>
          ) : sorted.length > 0 && expired.length === 0 ? (
            <button type="button" className="btn btn-sun" onClick={onGoRecipes}>
              Vedi ricette <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="status-stats">
          {LOCATION_IDS.map((location) => (
            <div className="stat" key={location}>
              <span className="stat-value">{locationCounts[location]}</span>
              <span className="stat-label">
                <span aria-hidden="true">{LOCATION_EMOJI[location]}</span> In {LOCATION_LABELS[location].toLowerCase()}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="pantry-section" aria-labelledby="pantry-list-title">
        <div className="section-head">
          <div>
            <h2 id="pantry-list-title">I tuoi alimenti</h2>
            <p>
              {sorted.length === 0
                ? 'Ancora nessun alimento'
                : filter === 'all'
                  ? `${sorted.length} ${plural(sorted.length)} · ordinati per scadenza`
                  : `${visible.length} di ${sorted.length} · ordinati per scadenza`}
            </p>
          </div>

          {sorted.length > 0 && (
            <div className="filters" role="group" aria-label="Filtra per luogo di conservazione">
              {FILTERS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`filter-pill ${filter === option.id ? 'active' : ''}`}
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {sorted.length === 0 ? (
          <div className="empty-state">
            <EmptyFridgeIllustration />
            <div className="empty-copy">
              <span className="chip">Dispensa vuota</span>
              <h2>Qui c’è spazio per qualcosa di buono.</h2>
              <p>
                Inizia da quello che hai comprato oggi: bastano il nome e dove lo metti. A scadenze e ricette pensa
                Tuppi.
              </p>
              <div className="empty-actions">
                <button type="button" className="btn btn-primary" onClick={onAdd}>
                  <Plus size={18} aria-hidden="true" /> Aggiungi il primo alimento
                </button>
                <button type="button" className="btn btn-soft" onClick={onScan}>
                  <ScanLine size={18} aria-hidden="true" /> Leggi lo scontrino
                </button>
              </div>
            </div>
          </div>
        ) : visible.length === 0 ? (
          <div className="filter-empty">
            <span aria-hidden="true">{LOCATION_EMOJI[filter as Location]}</span>
            <p>Nessun alimento in {LOCATION_LABELS[filter as Location].toLowerCase()}.</p>
            <button type="button" className="text-btn" onClick={() => setFilter('all')}>
              Mostra tutti
            </button>
          </div>
        ) : (
          <div className="food-grid">
            {visible.map(({ item, days }) => {
              const tone = toneForDays(days, reminderDays);
              const category = getCategory(item.category);
              const percent = progressPercent(item.purchasedAt, item.expiresAt, today);

              return (
                <article className={`food-card tone-${tone}`} key={item.id}>
                  <div className="food-card-top">
                    <div className="food-emoji" style={{ background: category.tint }} aria-hidden="true">
                      {item.emoji}
                    </div>
                    <div className="food-info">
                      <h3>{item.name}</h3>
                      <p>
                        <span>{LOCATION_EMOJI[item.location]} {LOCATION_LABELS[item.location]}</span>
                        {category.label !== LOCATION_LABELS[item.location] && <span>{category.label}</span>}
                        {item.quantity && <span>{item.quantity}</span>}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="icon-btn food-edit"
                      onClick={() => onEdit(item)}
                      aria-label={`Modifica ${item.name}`}
                      title="Modifica"
                    >
                      <Pencil size={17} />
                    </button>
                  </div>

                  <div className="food-card-bottom">
                    <div className="food-expiry">
                      <span className={`status-pill tone-${tone}`}>{expiryLabel(days, reminderDays)}</span>
                      <span className="expiry-date">Data stimata: {formatShortDate(item.expiresAt, today)}</span>
                    </div>
                    <button
                      type="button"
                      className={`consume-btn ${tone === 'expired' ? 'is-expired' : ''}`}
                      onClick={() => onConsume(item)}
                      aria-label={tone === 'expired' ? `Segna ${item.name} come smaltito` : `Segna ${item.name} come consumato`}
                    >
                      {tone === 'expired' ? (
                        <>
                          <Trash2 size={15} aria-hidden="true" /> Smaltito
                        </>
                      ) : (
                        <>
                          <Check size={16} aria-hidden="true" /> Consumato
                        </>
                      )}
                    </button>
                  </div>

                  <div
                    className={`life-bar tone-${tone}`}
                    role="progressbar"
                    aria-label={`Tempo di conservazione trascorso per ${item.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                  >
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {sorted.length > 0 && (
          <p className="source-note">
            <Info size={15} aria-hidden="true" />
            Le scadenze sono stime basate su linee guida USDA e FoodKeeper. Controlla sempre l’etichetta e l’aspetto
            del cibo.
          </p>
        )}
      </section>
    </div>
  );
}
