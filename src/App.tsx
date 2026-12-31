import { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, ChefHat, HeartHandshake, Refrigerator, ScanLine, ShieldCheck } from 'lucide-react';
import { AddFoodModal } from './components/AddFoodModal';
import { HouseholdPage } from './components/HouseholdPage';
import { Logo } from './components/Logo';
import { PantryPage } from './components/PantryPage';
import { ReceiptScanner } from './components/ReceiptScanner';
import { RecipesPage } from './components/RecipesPage';
import { useStoredState } from './hooks/useStoredState';
import {
  DEFAULT_SETTINGS,
  ITEMS_KEY,
  SETTINGS_KEY,
  sanitizeItems,
  sanitizeSettings,
} from './lib/storage';
import { daysBetween, formatTodayLine, todayIso } from './lib/shelfLife';
import type { FoodItem, Settings } from './types';

type Tab = 'dispensa' | 'ricette' | 'scontrino' | 'casa';

type Toast = {
  id: number;
  message: string;
  undo?: () => void;
};

const TABS: { id: Tab; label: string; shortLabel: string; icon: typeof Refrigerator }[] = [
  { id: 'dispensa', label: 'La dispensa', shortLabel: 'Dispensa', icon: Refrigerator },
  { id: 'ricette', label: 'Ricette', shortLabel: 'Ricette', icon: ChefHat },
  { id: 'scontrino', label: 'Scontrino', shortLabel: 'Scontrino', icon: ScanLine },
  { id: 'casa', label: 'Casa', shortLabel: 'Casa', icon: HeartHandshake },
];

const inLocation = (location: FoodItem['location']): string =>
  location === 'freezer' ? 'in freezer' : `in ${location === 'fridge' ? 'frigo' : 'dispensa'}`;

export default function App() {
  const [tab, setTab] = useState<Tab>('dispensa');
  const [items, setItems] = useStoredState<FoodItem[]>(ITEMS_KEY, [], sanitizeItems);
  const [settings, setSettings] = useStoredState<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS, sanitizeSettings);
  const [editing, setEditing] = useState<FoodItem | 'new' | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [scannerKey, setScannerKey] = useState(0);
  const toastTimer = useRef<number | null>(null);

  const today = todayIso();
  const todayLine = formatTodayLine();
  const alertCount = useMemo(
    () => items.filter((item) => daysBetween(today, item.expiresAt) <= settings.reminderDays).length,
    [items, settings.reminderDays, today],
  );

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = (message: string, undo?: () => void) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, undo });
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 6500 : 4200);
  };

  const navigate = (nextTab: Tab) => {
    setTab(nextTab);
    window.scrollTo(0, 0);
  };

  const goToReminders = () => {
    if (tab !== 'casa') navigate('casa');
  };

  const handleSaveFood = (saved: FoodItem) => {
    const isNew = editing === 'new';
    setItems((current) =>
      isNew ? [...current, saved] : current.map((item) => (item.id === saved.id ? saved : item)),
    );
    setEditing(null);
    showToast(
      isNew ? `${saved.name} aggiunto ${inLocation(saved.location)}.` : `${saved.name}: modifiche salvate.`,
    );
  };

  const restoreItem = (item: FoodItem) => {
    setItems((current) => (current.some((entry) => entry.id === item.id) ? current : [...current, item]));
  };

  const handleConsume = (item: FoodItem) => {
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    showToast(`Fatto: ${item.name} non è più in dispensa.`, () => restoreItem(item));
  };

  const handleDeleteFromModal = (item: FoodItem) => {
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    setEditing(null);
    showToast(`Fatto: ${item.name} non è più in dispensa.`, () => restoreItem(item));
  };

  const handleAddFromReceipt = (newItems: FoodItem[]) => {
    setItems((current) => [...current, ...newItems]);
  };

  const handleDeleteAll = () => {
    try {
      window.localStorage.removeItem(ITEMS_KEY);
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      // Se lo storage non è disponibile, basta azzerare lo stato in memoria.
    }
    setItems([]);
    setSettings(DEFAULT_SETTINGS);
    setEditing(null);
    setScannerKey((current) => current + 1);
    showToast('Tutti i dati di Tuppi sono stati cancellati da questo browser.');
  };

  const editingItem = editing === 'new' ? null : editing;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button type="button" className="brand-button sidebar-brand" onClick={() => navigate('dispensa')} aria-label="Tuppi, vai alla dispensa">
          <Logo />
        </button>
        <p className="brand-tagline">Meno sprechi, più buono.</p>

        <nav className="side-nav" aria-label="Navigazione principale">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`side-link ${tab === id ? 'active' : ''}`}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
              {id === 'dispensa' && alertCount > 0 && <span className="nav-badge">{alertCount}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-privacy">
            <ShieldCheck size={19} aria-hidden="true" />
            <strong>I tuoi dati restano tuoi.</strong>
            <p>Nessun account, nessun server. Tutto resta su questo dispositivo.</p>
          </div>
          <p className="sidebar-credit">Fatto per la cucina di tutti i giorni.</p>
        </div>
      </aside>

      <div className="app-content">
        <header className="mobile-header">
          <button type="button" className="brand-button" onClick={() => navigate('dispensa')} aria-label="Tuppi, vai alla dispensa">
            <Logo />
          </button>
          <button
            type="button"
            className={`mobile-reminder ${alertCount > 0 ? 'has-alert' : ''}`}
            onClick={goToReminders}
            aria-label={alertCount > 0 ? `${alertCount} alimenti da controllare: apri i promemoria` : 'Apri i promemoria'}
          >
            <BellRing size={18} aria-hidden="true" />
            <span>{alertCount > 0 ? alertCount : 'Casa'}</span>
          </button>
        </header>

        <main className="app-main">
          <div hidden={tab !== 'dispensa'}>
            <PantryPage
              items={items}
              reminderDays={settings.reminderDays}
              todayLine={todayLine}
              alertCount={alertCount}
              onAdd={() => setEditing('new')}
              onEdit={(item) => setEditing(item)}
              onConsume={handleConsume}
              onRemind={goToReminders}
              onScan={() => navigate('scontrino')}
              onGoRecipes={() => navigate('ricette')}
            />
          </div>

          <div hidden={tab !== 'ricette'}>
            <RecipesPage
              items={items}
              reminderDays={settings.reminderDays}
              todayLine={todayLine}
              alertCount={alertCount}
              onReminders={goToReminders}
              onGoPantry={() => navigate('dispensa')}
              onAddFood={() => setEditing('new')}
            />
          </div>

          <div hidden={tab !== 'scontrino'}>
            <ReceiptScanner
              key={scannerKey}
              todayLine={todayLine}
              alertCount={alertCount}
              onReminders={goToReminders}
              onAddItems={handleAddFromReceipt}
              onGoPantry={() => navigate('dispensa')}
            />
          </div>

          <div hidden={tab !== 'casa'}>
            <HouseholdPage
              items={items}
              settings={settings}
              todayLine={todayLine}
              alertCount={alertCount}
              onReminders={goToReminders}
              onSettingsChange={setSettings}
              onToast={(message) => showToast(message)}
              onDeleteAll={handleDeleteAll}
            />
          </div>
        </main>

        <nav className="bottom-nav" aria-label="Navigazione principale">
          {TABS.map(({ id, shortLabel, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`bottom-link ${tab === id ? 'active' : ''}`}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <span className="bottom-icon">
                <Icon size={21} aria-hidden="true" />
                {id === 'dispensa' && alertCount > 0 && <span className="bottom-badge">{alertCount}</span>}
              </span>
              <span>{shortLabel}</span>
            </button>
          ))}
        </nav>
      </div>

      {editing !== null && (
        <AddFoodModal
          key={editing === 'new' ? 'new' : editing.id}
          item={editingItem}
          onClose={() => setEditing(null)}
          onSave={handleSaveFood}
          onDelete={handleDeleteFromModal}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                if (toastTimer.current) window.clearTimeout(toastTimer.current);
                setToast(null);
              }}
            >
              Annulla
            </button>
          )}
        </div>
      )}
    </div>
  );
}
