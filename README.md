# Tuppi

**Sito online:** https://matthiasdantone-3ds.github.io/Tuppi/

Tuppi aiuta a non dimenticare il cibo in frigo e in dispensa. Scrivi una volta quello che compri: l'app stima la scadenza con le linee guida USDA, prepara un promemoria da inoltrare a chi vive con te, suggerisce ricette in base a ciò che scade prima e legge lo scontrino della spesa direttamente nel browser.

Progetto realizzato per Matthias Dantone, studente dell'Istituto Tecnico Buonarroti di Trento.

## Cosa sa fare

- **Dispensa:** alimenti in frigo, dispensa e freezer, con data di scadenza stimata, filtri, modifica, ricerca nell'elenco di oltre 50 alimenti comuni e possibilità di aggiungere cibi personalizzati.
- **Scadenze USDA:** ogni alimento ha tempi di conservazione per luogo (frigo, dispensa, freezer), basati su USDA FoodKeeper e sul Cold Food Storage Chart di FoodSafety.gov. Se un alimento non è in elenco, la stima usa la categoria e l'utente può correggere la data.
- **Promemoria per chi vive con te:** testo pronto con gli alimenti in scadenza, pulsante di condivisione del telefono, copia negli appunti, WhatsApp ed email con messaggio precompilato. C'è anche un elenco completo della dispensa da inoltrare.
- **Ricette antispreco:** 15 ricette italiane semplici. Tuppi propone solo piatti con almeno due ingredienti disponibili, dà priorità a ciò che scade prima e non usa mai alimenti già scaduti.
- **Scontrino:** si scatta o si carica una foto; il testo viene riconosciuto nel browser con Tesseract.js (italiano). Prima di aggiungere qualcosa l'utente rivede ogni riga: nome, abbinamento, luogo, categoria, quantità e scadenza. Si possono togliere o aggiungere articoli a mano.
- **Dati personali:** esportazione in JSON e cancellazione completa dalla scheda Casa.

## Perché i dati restano nel browser

Tuppi non ha account, non ha un backend e non usa servizi a pagamento. Non esistono password da salvare e non ci sono chiavi o segreti nel codice del browser.

- Alimenti e impostazioni sono salvati in `localStorage`, solo sul dispositivo dell'utente.
- Le foto degli scontrini restano in memoria durante la lettura e non vengono inviate né salvate.
- Anche il motore OCR (worker, WebAssembly e dizionario italiano) è ospitato insieme al sito: non servono CDN esterni. I file vengono copiati da `node_modules` durante la build.
- Gli unici collegamenti esterni sono quelli che l'utente sceglie di aprire: WhatsApp ed email.
- La build di produzione include una Content Security Policy restrittiva (`default-src 'self'`, `worker-src 'self' blob:`, `object-src 'none'`).

Tuppi non manda messaggi da solo: prepara il testo e apre il menu di condivisione o l'app scelta dall'utente. Non legge la rubrica.

## Come si usa

1. Apri il sito e premi **Aggiungi alimento**: cerca il cibo, scegli dove lo metti e controlla la data proposta.
2. Nella scheda **Ricette** trovi i piatti consigliati; aprili per vedere ingredienti disponibili, mancanti e procedimento.
3. Nella scheda **Casa** scegli nome della casa e preavviso, poi condividi il promemoria con chi vive con te.
4. Nella scheda **Scontrino** scatta o carica la foto, controlla gli articoli riconosciuti e conferma.

## Sviluppo locale

Richiede Node.js 22 o successivo.

```bash
npm install
npm run dev       # http://localhost:3000
npm test          # test di logica: date, USDA, parser scontrino, ricette, promemoria
npm run build     # controllo TypeScript + build in dist/
npm run preview   # anteprima della build di produzione
```

## Struttura

```text
src/
  App.tsx                  stato, navigazione, dati locali, notifiche
  components/
    PantryPage.tsx         dispensa, riepilogo, filtri, carte alimento
    AddFoodModal.tsx       aggiunta e modifica con stime USDA
    RecipesPage.tsx        suggerimenti e ricetta in evidenza
    RecipeModal.tsx        ingredienti e procedimento
    ReceiptScanner.tsx     foto, avanzamento OCR, revisione e conferma
    HouseholdPage.tsx      promemoria, elenco condiviso, impostazioni, privacy
  data/catalog.ts          categorie, alimenti, parole chiave e giorni di conservazione
  data/recipes.ts          ricette
  lib/
    shelfLife.ts           date, scadenze, etichette
    matching.ts            abbinamento testo → alimento
    receipt.ts             pulizia e interpretazione delle righe OCR
    recipes.ts             calcolo dei suggerimenti
    reminders.ts           testi condivisibili
    ocr.ts                 Tesseract.js con asset locali
    storage.ts             chiavi e validazione dei dati salvati
  styles.css               interfaccia responsive
scripts/copy-ocr-assets.mjs copia worker, WebAssembly e dizionario in public/tesseract
tests/libraries.test.ts    test automatici
```

## Verifiche fatte

- `npm test`: 9 test superati (date, stime USDA, abbinamento alimenti, parser scontrino, ricette, promemoria, validazione dati).
- `npm run build`: TypeScript e build Vite completati.
- Prova completa in browser su build di produzione: aggiunta di 6 alimenti, scadenze, filtri, consumato con annulla, modifica, ricetta consigliata, promemoria, copia negli appunti, link WhatsApp/email, export JSON e cancellazione annullata.
- Prova OCR con foto di uno scontrino: 6 articoli riconosciuti e abbinati in circa 3 secondi, revisione e conferma, dispensa aggiornata.
- Prova su viewport mobile 390×844 e 360×800: nessuno scorrimento orizzontale, navigazione inferiore, modale a foglio e OCR funzionanti.
- `npm audit --omit=dev`: 0 vulnerabilità note.

## Limiti

- La dispensa è locale: non si sincronizza tra dispositivi. Per condividerla si inoltra il testo o l'elenco.
- I promemoria non sono notifiche automatiche: vanno condivisi dall'utente.
- Le date sono stime: contano acquisto o apertura, conservazione corretta (frigo a 4 °C o meno, freezer a −18 °C o meno) e non sostituiscono l'etichetta o i controlli su aspetto e odore.
- L'OCR può sbagliare o saltare righe (per esempio prodotti non alimentari o testi poco nitidi): per questo ogni risultato passa dalla revisione dell'utente.

## Pubblicazione

Il sito viene pubblicato con GitHub Pages tramite il workflow `.github/workflows/deploy.yml`: a ogni push sul ramo `main` esegue i test, compila il progetto e carica `dist/`.
