import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChefHat,
  Clock3,
  Flame,
  Gauge,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { getFood } from '../data/catalog';
import { suggestRecipes, type RecipeSuggestion } from '../lib/recipes';
import { expiryShortLabel, todayIso } from '../lib/shelfLife';
import type { FoodItem } from '../types';
import { PageTop } from './PageTop';
import { RecipeModal } from './RecipeModal';

type RecipesPageProps = {
  items: FoodItem[];
  reminderDays: number;
  todayLine: string;
  alertCount: number;
  onReminders: () => void;
  onGoPantry: () => void;
  onAddFood: () => void;
};

function expiringLabel(suggestion: RecipeSuggestion): string | null {
  const first = suggestion.expiring[0];
  if (!first) return null;
  return `${first.item.name} · ${expiryShortLabel(first.daysLeft).toLowerCase()}`;
}

export function RecipesPage({
  items,
  reminderDays,
  todayLine,
  alertCount,
  onReminders,
  onGoPantry,
  onAddFood,
}: RecipesPageProps) {
  const today = todayIso();
  const suggestions = useMemo(() => suggestRecipes(items, reminderDays, today), [items, reminderDays, today]);
  const [selected, setSelected] = useState<RecipeSuggestion | null>(null);

  const featured = suggestions[0];
  const others = suggestions.slice(1);
  const featuredExpiring = featured ? expiringLabel(featured) : null;

  return (
    <div className="page recipes-page">
      <PageTop todayLine={todayLine} alertCount={alertCount} onReminders={onReminders} />

      <header className="page-head">
        <div>
          <p className="eyebrow">RICETTE ANTISPRECO</p>
          <h1>Cosa cuciniamo?</h1>
          <p className="lede">
            Piatti semplici scelti in base a quello che hai in frigo e in dispensa, partendo da ciò che scade prima.
          </p>
        </div>
        {suggestions.length > 0 && (
          <div className="recipe-counter" aria-label={`${suggestions.length} ricette suggerite`}>
            <span className="recipe-counter-icon" aria-hidden="true">
              <ChefHat size={22} />
            </span>
            <span>
              <strong>{suggestions.length}</strong>
              {suggestions.length === 1 ? 'idea per te' : 'idee per te'}
            </span>
          </div>
        )}
      </header>

      {suggestions.length === 0 ? (
        <section className="recipes-empty" aria-labelledby="recipes-empty-title">
          <div className="recipes-empty-art" aria-hidden="true">
            <span className="empty-plate">🍳</span>
            <span className="empty-float float-one">🥕</span>
            <span className="empty-float float-two">🍋</span>
            <span className="empty-float float-three">🧀</span>
          </div>
          <div className="recipes-empty-copy">
            <span className="chip">
              <Sparkles size={14} aria-hidden="true" /> Suggerimenti su misura
            </span>
            <h2 id="recipes-empty-title">
              {items.length === 0 ? 'La dispensa è vuota, il piano cottura pure.' : 'Ancora pochi ingredienti per un piatto.'}
            </h2>
            <p>
              {items.length === 0
                ? 'Aggiungi almeno due ingredienti alla dispensa: Tuppi inizierà a proporti ricette che usano quello che hai, dando priorità a ciò che scade prima.'
                : 'I suggerimenti compaiono quando almeno due ingredienti di una ricetta sono in dispensa e non sono scaduti. Aggiungi qualcosa o controlla le scadenze.'}
            </p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={onAddFood}>
                <Plus size={18} aria-hidden="true" /> Aggiungi alimento
              </button>
              <button type="button" className="btn btn-soft" onClick={onGoPantry}>
                Vai alla dispensa <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <p className="recipe-intro">
            <Sparkles size={16} aria-hidden="true" />
            Ordiniamo le proposte in base a ciò che scade prima. Il cibo già scaduto non viene mai usato.
          </p>

          {featured && (
            <article className="recipe-feature">
              <div className="recipe-feature-art" style={{ backgroundColor: featured.recipe.color }}>
                <span className="feature-kicker">LA SCELTA DI TUPPI</span>
                <span className="feature-plate" aria-hidden="true">
                  {featured.recipe.emoji}
                </span>
                <span className="feature-shape shape-one" aria-hidden="true" />
                <span className="feature-shape shape-two" aria-hidden="true" />
                <span className="feature-time">
                  <Clock3 size={14} aria-hidden="true" /> {featured.recipe.timeMinutes} min
                </span>
              </div>

              <div className="recipe-feature-body">
                {featuredExpiring && (
                  <span className="use-first">
                    <Flame size={14} aria-hidden="true" /> Usa prima: {featuredExpiring}
                  </span>
                )}
                <h2>{featured.recipe.title}</h2>
                <p className="recipe-desc">{featured.recipe.description}</p>

                <div className="ingredient-chips" aria-label="Ingredienti della ricetta">
                  {featured.recipe.ingredients.map((id) => {
                    const food = getFood(id);
                    const has = featured.matchedIds.includes(id);
                    return (
                      <span className={`ingredient-chip ${has ? 'has' : 'missing'}`} key={id}>
                        {has ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                        {food?.name ?? id}
                      </span>
                    );
                  })}
                </div>

                <div className="recipe-meta">
                  <span>
                    <Clock3 size={16} aria-hidden="true" /> {featured.recipe.timeMinutes} min
                  </span>
                  <span>
                    <Users size={16} aria-hidden="true" /> {featured.recipe.servings} porzioni
                  </span>
                  <span>
                    <Gauge size={16} aria-hidden="true" /> {featured.recipe.difficulty}
                  </span>
                </div>

                <button type="button" className="btn btn-primary btn-lg" onClick={() => setSelected(featured)}>
                  Apri la ricetta <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {others.length > 0 && (
            <section className="recipes-more" aria-labelledby="more-recipes-title">
              <div className="section-head">
                <div>
                  <h2 id="more-recipes-title">Altre idee per te</h2>
                  <p>Ricette che puoi già iniziare con quello che c’è in casa.</p>
                </div>
              </div>

              <div className="recipe-grid">
                {others.map((suggestion) => {
                  const { recipe, matchedIds, missingIds } = suggestion;
                  const urgent = expiringLabel(suggestion);
                  const total = recipe.ingredients.length;
                  return (
                    <button
                      type="button"
                      className="recipe-card"
                      key={recipe.id}
                      onClick={() => setSelected(suggestion)}
                      aria-label={`Apri la ricetta: ${recipe.title}`}
                    >
                      <span className="recipe-card-art" style={{ backgroundColor: recipe.color }}>
                        <span className="recipe-card-plate" aria-hidden="true">
                          {recipe.emoji}
                        </span>
                        <span className="match-pill">
                          {matchedIds.length}/{total} ingredienti
                        </span>
                      </span>
                      <span className="recipe-card-body">
                        <span className="recipe-card-title">{recipe.title}</span>
                        <span className="recipe-card-desc">{recipe.description}</span>
                        {urgent && (
                          <span className="use-first small">
                            <Flame size={13} aria-hidden="true" /> Usa prima: {urgent}
                          </span>
                        )}
                        <span className="recipe-card-foot">
                          <span className="recipe-meta-mini">
                            <Clock3 size={14} aria-hidden="true" /> {recipe.timeMinutes} min
                            <span aria-hidden="true">·</span>
                            <Users size={14} aria-hidden="true" /> {recipe.servings}
                          </span>
                          {missingIds.length === 0 ? (
                            <span className="ready-tag">
                              <CheckCircle2 size={14} aria-hidden="true" /> Hai tutto
                            </span>
                          ) : (
                            <span className="missing-tag">Mancano {missingIds.length}</span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {selected && <RecipeModal suggestion={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
