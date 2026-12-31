import { CheckCircle2, Clock3, PlusCircle, Users, X } from 'lucide-react';
import { getFood } from '../data/catalog';
import type { RecipeSuggestion } from '../lib/recipes';
import { expiryShortLabel } from '../lib/shelfLife';
import { Modal } from './Modal';

type RecipeModalProps = {
  suggestion: RecipeSuggestion;
  onClose: () => void;
};

export function RecipeModal({ suggestion, onClose }: RecipeModalProps) {
  const { recipe, matchedIds, missingIds, expiring } = suggestion;
  const total = recipe.ingredients.length;

  return (
    <Modal labelledBy="recipe-modal-title" onClose={onClose} className="recipe-modal">
      <div className="recipe-modal-art" style={{ backgroundColor: recipe.color }}>
        <span className="recipe-modal-kicker">RICETTA TUPPI</span>
        <span className="recipe-modal-emoji" aria-hidden="true">
          {recipe.emoji}
        </span>
        <button type="button" className="icon-btn modal-x" onClick={onClose} aria-label="Chiudi ricetta" autoFocus>
          <X size={20} />
        </button>
      </div>

      <div className="recipe-modal-body">
        <p className="eyebrow">LA TUA PROPOSTA</p>
        <h2 id="recipe-modal-title">{recipe.title}</h2>
        <p className="recipe-modal-desc">{recipe.description}</p>

        <div className="recipe-meta">
          <span>
            <Clock3 size={16} aria-hidden="true" /> {recipe.timeMinutes} min
          </span>
          <span>
            <Users size={16} aria-hidden="true" /> {recipe.servings} porzioni
          </span>
          <span>{recipe.difficulty}</span>
        </div>

        <div className="recipe-modal-columns">
          <section aria-labelledby="recipe-ingredients-title">
            <div className="recipe-column-head">
              <h3 id="recipe-ingredients-title">Ingredienti</h3>
              <span className="count-chip">
                {matchedIds.length}/{total} in dispensa
              </span>
            </div>
            <ul className="modal-ingredients">
              {recipe.ingredients.map((id) => {
                const food = getFood(id);
                const available = matchedIds.includes(id);
                const urgent = expiring.find((entry) => entry.item.foodId === id);
                return (
                  <li key={id} className={available ? 'available' : 'missing'}>
                    <span className="modal-ing-emoji" aria-hidden="true">
                      {food?.emoji ?? '•'}
                    </span>
                    <span className="modal-ing-text">
                      <strong>{food?.name ?? id}</strong>
                      {available ? (
                        <small className={urgent ? 'is-urgent' : ''}>
                          <CheckCircle2 size={13} aria-hidden="true" />
                          {urgent ? `In dispensa · ${expiryShortLabel(urgent.daysLeft).toLowerCase()}` : 'In dispensa'}
                        </small>
                      ) : (
                        <small>
                          <PlusCircle size={13} aria-hidden="true" /> Ti manca
                        </small>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {missingIds.length > 0 && (
              <p className="recipe-shopping-note">
                Puoi prepararla lo stesso: aggiungi gli ingredienti mancanti alla prossima spesa.
              </p>
            )}
          </section>

          <section aria-labelledby="recipe-steps-title">
            <div className="recipe-column-head">
              <h3 id="recipe-steps-title">Procedimento</h3>
            </div>
            <ol className="recipe-steps">
              {recipe.steps.map((step, index) => (
                <li key={step}>
                  <span className="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <p className="recipe-modal-note">
          La disponibilità è calcolata solo sugli alimenti non scaduti presenti nella tua dispensa. Prima di cucinare,
          controlla sempre che gli ingredienti siano in buono stato.
        </p>

        <button type="button" className="btn btn-soft modal-close-bottom" onClick={onClose}>
          Chiudi
        </button>
      </div>
    </Modal>
  );
}
