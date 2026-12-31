import { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Home,
  Mail,
  MessageCircle,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  buildReminderMessage,
  buildSharedListMessage,
  cleanHouseName,
  copyToClipboard,
  mailtoUrl,
  shareOrCopy,
  whatsappUrl,
  type ShareOutcome,
} from '../lib/reminders';
import { daysBetween, todayIso } from '../lib/shelfLife';
import type { FoodItem, Settings } from '../types';
import { PageTop } from './PageTop';

type HouseholdPageProps = {
  items: FoodItem[];
  settings: Settings;
  todayLine: string;
  alertCount: number;
  onReminders: () => void;
  onSettingsChange: (settings: Settings) => void;
  onToast: (message: string) => void;
  onDeleteAll: () => void;
};

const REMINDER_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

export function HouseholdPage({
  items,
  settings,
  todayLine,
  alertCount,
  onReminders,
  onSettingsChange,
  onToast,
  onDeleteAll,
}: HouseholdPageProps) {
  const today = todayIso();
  const house = cleanHouseName(settings.houseName);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const reminderText = buildReminderMessage(items, house, settings.reminderDays, today);
  const listText = buildSharedListMessage(items, house, settings.reminderDays, today);
  const dueCount = items.filter((item) => daysBetween(today, item.expiresAt) <= settings.reminderDays).length;

  const announceOutcome = (outcome: ShareOutcome, kind: 'Promemoria' | 'Elenco') => {
    if (outcome === 'cancelled') return;
    if (outcome === 'shared') onToast(`${kind} condiviso.`);
    else if (outcome === 'copied') onToast(`${kind} copiato: incollalo nella chat che vuoi.`);
    else onToast('Copia non riuscita. Seleziona il testo e copialo a mano.');
  };

  const shareReminder = async () => announceOutcome(await shareOrCopy('Promemoria scadenze Tuppi', reminderText), 'Promemoria');
  const shareList = async () => announceOutcome(await shareOrCopy('Elenco dispensa Tuppi', listText), 'Elenco');

  const copyReminder = async () => {
    const copied = await copyToClipboard(reminderText);
    onToast(copied ? 'Promemoria copiato negli appunti.' : 'Copia non riuscita. Seleziona il testo e copialo a mano.');
  };

  const copyList = async () => {
    const copied = await copyToClipboard(listText);
    onToast(copied ? 'Elenco copiato negli appunti.' : 'Copia non riuscita. Seleziona il testo e copialo a mano.');
  };

  const exportData = () => {
    const payload = {
      app: 'Tuppi',
      version: 1,
      exportedAt: new Date().toISOString(),
      items,
      settings: { ...settings, houseName: house },
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `tuppi-dati-${today}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    onToast('Dati esportati in un file JSON.');
  };

  const handleDeleteAll = () => {
    setConfirmDelete(false);
    onDeleteAll();
  };

  return (
    <div className="page house-page">
      <PageTop todayLine={todayLine} alertCount={alertCount} onReminders={onReminders} />

      <header className="page-head">
        <div>
          <p className="eyebrow">CASA</p>
          <h1>Meno sprechi, insieme</h1>
          <p className="lede">
            Tuppi prepara il messaggio, tu scegli chi avvisare. Nessun contatto salvato e nessun messaggio inviato da
            solo.
          </p>
        </div>
      </header>

      <div className="house-grid">
        <section className="share-panel" aria-labelledby="reminder-title">
          <div className="panel-head">
            <span className="panel-icon" aria-hidden="true">
              <BellRing size={21} />
            </span>
            <div>
              <h2 id="reminder-title">Promemoria scadenze</h2>
              <p>Cosa consumare entro {settings.reminderDays} {settings.reminderDays === 1 ? 'giorno' : 'giorni'}.</p>
            </div>
            <span className={`panel-count ${dueCount > 0 ? 'has-due' : ''}`}>
              {dueCount > 0 ? `${dueCount} in scadenza` : 'Tutto ok'}
            </span>
          </div>

          <div className="message-preview">
            <pre>{reminderText}</pre>
          </div>

          <div className="share-actions">
            <button type="button" className="btn btn-primary" onClick={() => void shareReminder()}>
              <Share2 size={17} aria-hidden="true" /> Condividi
            </button>
            <button type="button" className="btn btn-soft" onClick={() => void copyReminder()}>
              <Copy size={17} aria-hidden="true" /> Copia testo
            </button>
            <a
              className="btn btn-whatsapp"
              href={whatsappUrl(reminderText)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Invia il promemoria su WhatsApp"
            >
              <MessageCircle size={17} aria-hidden="true" /> WhatsApp
            </a>
            <a
              className="btn btn-soft"
              href={mailtoUrl(`Promemoria scadenze · ${house}`, reminderText)}
              aria-label="Invia il promemoria via email"
            >
              <Mail size={17} aria-hidden="true" /> Email
            </a>
          </div>

          <p className="helper">
            “Condividi” apre il menu del telefono. WhatsApp ed Email aprono l’app con il testo già pronto: il
            destinatario lo scegli tu. Tuppi non legge la rubrica.
          </p>
        </section>

        <section className="share-panel" aria-labelledby="shared-list-title">
          <div className="panel-head">
            <span className="panel-icon orange" aria-hidden="true">
              <ClipboardList size={21} />
            </span>
            <div>
              <h2 id="shared-list-title">Elenco condiviso</h2>
              <p>Tutta la dispensa, pronta da inoltrare.</p>
            </div>
          </div>

          <div className="message-preview list-preview">
            <pre>{listText}</pre>
          </div>

          <div className="share-actions">
            <button type="button" className="btn btn-primary" onClick={() => void shareList()}>
              <Share2 size={17} aria-hidden="true" /> Condividi elenco
            </button>
            <button type="button" className="btn btn-soft" onClick={() => void copyList()}>
              <Copy size={17} aria-hidden="true" /> Copia testo
            </button>
            <a
              className="btn btn-whatsapp"
              href={whatsappUrl(listText)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Invia l'elenco su WhatsApp"
            >
              <MessageCircle size={17} aria-hidden="true" /> WhatsApp
            </a>
            <a
              className="btn btn-soft"
              href={mailtoUrl(`Elenco dispensa · ${house}`, listText)}
              aria-label="Invia l'elenco via email"
            >
              <Mail size={17} aria-hidden="true" /> Email
            </a>
          </div>

          <p className="helper">
            Chi riceve l’elenco legge nomi, quantità e scadenze, ma non può modificarlo: la dispensa resta sul tuo
            dispositivo.
          </p>
        </section>
      </div>

      <div className="house-bottom-grid">
        <section className="settings-panel" aria-labelledby="settings-title">
          <div className="panel-head">
            <span className="panel-icon green" aria-hidden="true">
              <Home size={21} />
            </span>
            <div>
              <h2 id="settings-title">La tua casa</h2>
              <p>Personalizza nome e preavviso.</p>
            </div>
          </div>

          <div className="settings-fields">
            <label className="field">
              <span>Nome della casa</span>
              <input
                value={settings.houseName}
                onChange={(event) => onSettingsChange({ ...settings, houseName: event.target.value.slice(0, 30) })}
                onBlur={() => {
                  if (!settings.houseName.trim()) onSettingsChange({ ...settings, houseName: 'Casa' });
                }}
                maxLength={30}
                placeholder="Es. Casa Dantone"
              />
            </label>
            <label className="field">
              <span>Preavviso promemoria</span>
              <select
                value={settings.reminderDays}
                onChange={(event) => onSettingsChange({ ...settings, reminderDays: Number(event.target.value) })}
              >
                {REMINDER_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {days === 1 ? '1 giorno prima' : `${days} giorni prima`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="saved-note">
            <CheckCircle2 size={15} aria-hidden="true" /> Salvato automaticamente su questo dispositivo.
          </p>
          <p className="helper">
            Il preavviso decide quando un alimento entra nel promemoria e nel riepilogo della dispensa.
          </p>
        </section>

        <section className="privacy-panel" aria-labelledby="privacy-title">
          <div className="panel-head">
            <span className="panel-icon sun" aria-hidden="true">
              <ShieldCheck size={21} />
            </span>
            <div>
              <h2 id="privacy-title">I tuoi dati</h2>
              <p>Niente account, niente server: restano in questo browser.</p>
            </div>
          </div>

          <p className="privacy-copy">
            Tuppi salva alimenti e impostazioni nella memoria locale del browser. Le foto degli scontrini restano in
            memoria solo durante la lettura. Non raccogliamo statistiche e non inviamo dati a terze parti. Se cancelli
            i dati del sito o cambi dispositivo, la dispensa non ti segue.
          </p>

          <div className="privacy-actions">
            <button type="button" className="btn btn-soft" onClick={exportData}>
              <Download size={17} aria-hidden="true" /> Esporta i miei dati
            </button>
            {confirmDelete ? (
              <span className="delete-confirm">
                <button type="button" className="btn btn-danger" onClick={handleDeleteAll}>
                  <Trash2 size={17} aria-hidden="true" /> Cancella tutto
                </button>
                <button type="button" className="text-btn" onClick={() => setConfirmDelete(false)}>
                  Annulla
                </button>
              </span>
            ) : (
              <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={17} aria-hidden="true" /> Cancella tutti i dati
              </button>
            )}
          </div>

          {confirmDelete && (
            <p className="danger-note" role="alert">
              L’operazione è immediata e non si può annullare. Esporta prima i dati, se ti servono.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
