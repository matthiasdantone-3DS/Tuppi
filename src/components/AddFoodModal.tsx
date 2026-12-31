import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Info, Search, Trash2, X } from 'lucide-react';
import { CATEGORIES, FOODS, LOCATION_EMOJI, LOCATION_LABELS, getCategory, getFood, getLocationIdsForFood } from '../data/catalog';
import { newId } from '../lib/ids';
import { findFoodByName, normalizeText } from '../lib/matching';
import {
  addDays,
  daysBetween,
  isValidIsoDate,
  shelfLifeFor,
  todayIso,
} from '../lib/shelfLife';
import { LOCATION_IDS, type CatalogFood, type CategoryId, type FoodItem, type Location } from '../types';
import { Modal } from './Modal';

type AddFoodModalProps = {
  item: FoodItem | null;
  onClose: () => void;
  onSave: (item: FoodItem) => void;
  onDelete: (item: FoodItem) => void;
};

const POPULAR_IDS = ['latte', 'uova', 'pane', 'pasta', 'pomodori', 'spinaci', 'yogurt', 'mele'];

const inLocation = (location: Location): string => (location === 'freezer' ? 'in freezer' : `in ${LOCATION_LABELS[location].toLowerCase()}`);

export function AddFoodModal({ item, onClose, onSave, onDelete }: AddFoodModalProps) {
  const today = todayIso();
  const editing = item !== null;
  const initialDays = item && !item.foodId ? Math.max(1, daysBetween(item.purchasedAt, item.expiresAt)) : null;

  const [name, setName] = useState(item?.name ?? '');
  const [foodId, setFoodId] = useState<string | null>(item?.foodId ?? null);
  const [category, setCategory] = useState<CategoryId>(item?.category ?? 'altro');
  const [location, setLocation] = useState<Location>(item?.location ?? 'pantry');
  const [quantity, setQuantity] = useState(item?.quantity ?? '');
  const [purchasedAt, setPurchasedAt] = useState(item?.purchasedAt ?? today);
  const [customDays, setCustomDays] = useState(
    initialDays ?? getCategory(item?.category ?? 'altro').defaultDays[item?.location ?? 'pantry'],
  );
  const [expiryTouched, setExpiryTouched] = useState(editing);
  const [manualExpiry, setManualExpiry] = useState(item?.expiresAt ?? '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [error, setError] = useState('');

  const selectedFood = getFood(foodId);
  const availableLocations = getLocationIdsForFood(selectedFood, category);
  const computedDays = selectedFood ? shelfLifeFor(selectedFood, category, location).days : customDays;
  const computedExpiry = isValidIsoDate(purchasedAt) ? addDays(purchasedAt, computedDays) : '';
  const expiresAt = expiryTouched && isValidIsoDate(manualExpiry) ? manualExpiry : computedExpiry;

  const suggestions = useMemo(() => {
    const query = normalizeText(name);
    if (!query) {
      return POPULAR_IDS.map((id) => getFood(id)).filter((food): food is CatalogFood => food !== null);
    }
    return FOODS.filter(
      (food) =>
        normalizeText(food.name).includes(query) ||
        food.keywords.some((keyword) => normalizeText(keyword).includes(query)),
    ).slice(0, 7);
  }, [name]);

  const applyFood = (food: CatalogFood) => {
    setName(food.name);
    setFoodId(food.id);
    setCategory(food.category);
    setLocation(Object.keys(food.days)[0] as Location);
    setExpiryTouched(false);
    setShowSuggestions(false);
    setError('');
  };

  const clearFood = () => {
    setFoodId(null);
    setName('');
    setShowSuggestions(true);
    setError('');
    window.setTimeout(() => document.getElementById('food-name')?.focus(), 0);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setFoodId(null);
    setShowSuggestions(true);
    setError('');
  };

  const handleNameBlur = () => {
    setShowSuggestions(false);
    if (!foodId) {
      const exact = findFoodByName(name);
      if (exact) applyFood(exact);
    }
  };

  const handleCategoryChange = (nextCategory: CategoryId) => {
    setCategory(nextCategory);
    setCustomDays(getCategory(nextCategory).defaultDays[location]);
    setExpiryTouched(false);
  };

  const handleLocationChange = (nextLocation: Location) => {
    setLocation(nextLocation);
    setExpiryTouched(false);
    if (!selectedFood) setCustomDays(getCategory(category).defaultDays[nextLocation]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.replace(/\s+/g, ' ').trim();

    if (trimmedName.length < 2) {
      setError('Scrivi il nome dell’alimento.');
      return;
    }
    if (trimmedName.length > 60) {
      setError('Il nome è troppo lungo: usa al massimo 60 caratteri.');
      return;
    }
    if (!isValidIsoDate(purchasedAt)) {
      setError('Scegli una data di acquisto valida.');
      return;
    }
    if (!selectedFood && (!Number.isFinite(customDays) || customDays < 1 || customDays > 3650)) {
      setError('Inserisci un numero di giorni tra 1 e 3650.');
      return;
    }

    const foodForSave = selectedFood ?? (foodId ? null : findFoodByName(trimmedName));
    const switchedToCatalog = !selectedFood && foodForSave !== null;
    const allowedLocations = getLocationIdsForFood(foodForSave, foodForSave ? foodForSave.category : category);
    const finalLocation = allowedLocations.includes(location) ? location : allowedLocations[0];
    const finalCategory = foodForSave ? foodForSave.category : category;
    const days = foodForSave ? shelfLifeFor(foodForSave, finalCategory, finalLocation).days : customDays;
    const estimated = addDays(purchasedAt, days);
    const manualIsValid = expiryTouched && !switchedToCatalog && isValidIsoDate(manualExpiry);
    const finalExpiry = manualIsValid ? manualExpiry : estimated;

    if (!isValidIsoDate(finalExpiry)) {
      setError('Scegli una data di scadenza valida.');
      return;
    }
    if (daysBetween(purchasedAt, finalExpiry) < 0) {
      setError('La scadenza non può essere prima della data di acquisto.');
      return;
    }

    onSave({
      id: item?.id ?? newId(),
      foodId: foodForSave?.id ?? null,
      name: foodForSave?.name ?? trimmedName.charAt(0).toLocaleUpperCase('it-IT') + trimmedName.slice(1),
      emoji: foodForSave?.emoji ?? getCategory(finalCategory).emoji,
      category: finalCategory,
      location: finalLocation,
      quantity: quantity.replace(/\s+/g, ' ').trim().slice(0, 60),
      purchasedAt,
      expiresAt: finalExpiry,
    });
  };

  return (
    <Modal labelledBy="food-modal-title" onClose={onClose} className="food-modal">
      <div className="modal-head">
        <div>
          <p className="eyebrow">{editing ? 'MODIFICA' : 'NUOVO ALIMENTO'}</p>
          <h2 id="food-modal-title">{editing ? 'Modifica alimento' : 'Aggiungi alla dispensa'}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi finestra">
          <X size={20} />
        </button>
      </div>

      <form className="food-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <p className="form-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            {error}
          </p>
        )}

        <div className="field food-search-field">
          <label htmlFor="food-name">Cosa hai comprato?</label>
          <div className="search-input-wrap">
            <Search size={18} aria-hidden="true" />
            <input
              id="food-name"
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              onFocus={() => setShowSuggestions(true)}
              onBlur={handleNameBlur}
              placeholder="Es. latte, spinaci, pasta…"
              autoComplete="off"
              maxLength={60}
              role="combobox"
              aria-expanded={showSuggestions && suggestions.length > 0}
              aria-controls="food-suggestions"
              aria-autocomplete="list"
              autoFocus
            />
            {selectedFood && (
              <span className="selected-food-pill">
                <Check size={13} aria-hidden="true" /> In elenco
              </span>
            )}
          </div>

          {showSuggestions && suggestions.length > 0 && (
            <ul className="suggestions" id="food-suggestions" role="listbox" aria-label="Alimenti suggeriti">
              {suggestions.map((food) => {
                const defaultLocation = Object.keys(food.days)[0] as Location;
                return (
                  <li key={food.id} role="option" aria-selected={foodId === food.id}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => applyFood(food)}
                    >
                      <span className="suggestion-emoji" style={{ background: getCategory(food.category).tint }}>
                        {food.emoji}
                      </span>
                      <span className="suggestion-text">
                        <strong>{food.name}</strong>
                        <small>
                          {getCategory(food.category).label} · {food.days[defaultLocation]} giorni{' '}
                          {inLocation(defaultLocation)}
                        </small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="field-hint">Scegli dall’elenco per usare la stima USDA, oppure scrivi un nome nuovo.</p>
        </div>

        {selectedFood && (
          <div className="catalog-note">
            <span className="catalog-note-emoji" style={{ background: getCategory(selectedFood.category).tint }}>
              {selectedFood.emoji}
            </span>
            <div>
              <strong>{selectedFood.name}</strong>
              <p>{getCategory(selectedFood.category).label} · stima USDA/FoodKeeper</p>
            </div>
            <button type="button" className="text-btn" onClick={clearFood}>
              Cambia
            </button>
          </div>
        )}

        <fieldset className="field location-field">
          <legend>Dove lo metti?</legend>
          <div className="segmented">
            {LOCATION_IDS.map((option) => {
              const allowed = availableLocations.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  className={location === option ? 'active' : ''}
                  aria-pressed={location === option}
                  disabled={!allowed}
                  title={allowed ? undefined : 'Conservazione non consigliata per questo alimento'}
                  onClick={() => handleLocationChange(option)}
                >
                  <span aria-hidden="true">{LOCATION_EMOJI[option]}</span>
                  {LOCATION_LABELS[option]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className={`form-grid ${selectedFood ? 'two' : 'three'}`}>
          <label className="field">
            <span>Categoria</span>
            <select
              value={category}
              disabled={Boolean(selectedFood)}
              onChange={(event) => handleCategoryChange(event.target.value as CategoryId)}
            >
              {CATEGORIES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Quantità (facoltativa)</span>
            <input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Es. 1 busta, 500 g"
              maxLength={60}
            />
          </label>

          {!selectedFood && (
            <label className="field">
              <span>Giorni di conservazione</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={3650}
                value={customDays}
                onChange={(event) => {
                  setCustomDays(Number(event.target.value));
                  setExpiryTouched(false);
                }}
              />
            </label>
          )}
        </div>

        <div className="form-grid two">
          <label className="field">
            <span>Data di acquisto</span>
            <input
              type="date"
              value={purchasedAt}
              onChange={(event) => {
                setPurchasedAt(event.target.value);
                setExpiryTouched(false);
              }}
            />
          </label>
          <label className="field">
            <span>Scade il</span>
            <input
              type="date"
              value={expiresAt}
              onChange={(event) => {
                setManualExpiry(event.target.value);
                setExpiryTouched(true);
              }}
            />
          </label>
        </div>

        <p className="estimate-note">
          <Info size={16} aria-hidden="true" />
          <span>
            {selectedFood
              ? `Stima USDA/FoodKeeper: ${computedDays} giorni ${inLocation(location)}.`
              : `Stima dalla categoria: ${computedDays} giorni ${inLocation(location)}.`}{' '}
            Puoi correggere la data: vale sempre l’etichetta.
          </span>
        </p>

        <div className="modal-actions">
          {item ? (
            <button type="button" className="btn btn-danger-ghost" onClick={() => onDelete(item)}>
              <Trash2 size={17} aria-hidden="true" /> Elimina
            </button>
          ) : (
            <span />
          )}
          <div className="modal-actions-right">
            <button type="button" className="btn btn-soft" onClick={onClose}>
              Annulla
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={18} aria-hidden="true" />
              {editing ? 'Salva modifiche' : 'Aggiungi in dispensa'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
