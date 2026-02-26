# Calcolatore Stipendio e RAL - CCNL Diaconia Valdese

Applicativo web statico (Vanilla JS) per il calcolo rapido della RAL e la stima del netto mensile per le lavoratrici e i lavoratori assunti con il Contratto Collettivo Nazionale di Lavoro (CCNL) degli Enti, Opere e Istituti Valdesi.

## L'Architettura del Progetto

Il progetto è stato ingegnerizzato per garantire la massima stabilità e manutenibilità nel tempo, separando nettamente l'interfaccia, la logica di calcolo e il database. Non utilizza framework esterni (React, Angular, ecc.) né database lato server (SQL/NoSQL) per azzerare i costi di manutenzione e i punti di rottura.

- **`index.html` e `css/style.css`:** Interfaccia utente (UI) essenziale e responsive.
- **`js/script.js`:** Il motore matematico puro. Si occupa esclusivamente di recuperare i dati, validare gli input dell'utente e applicare le formule contrattuali e fiscali. Non contiene "numeri magici" o valori hardcodati.
- **`assets/dati.json`:** Il pannello di controllo dell'applicativo. È l'unica fonte di verità (Single Source of Truth). Contiene le retribuzioni, le date degli scatti contrattuali e i parametri fiscali (INPS, IRPEF).

## Guida alla Manutenzione Futura

Quando il CCNL viene rinnovato o le aliquote fiscali (IRPEF/INPS) cambiano a seguito di una nuova Legge di Bilancio, **NON DEVI MAI MODIFICARE IL FILE JAVASCRIPT**.

L'aggiornamento si effettua modificando esclusivamente il file `assets/dati.json`.
Una volta fatto il commit (salvataggio) del file JSON aggiornato sul repository, GitHub Pages compilerà automaticamente la nuova versione del sito rendendola online in pochi minuti.

### Procedura di Aggiornamento Dati (Tramite Intelligenza Artificiale)

Per evitare errori di compilazione manuale durante l'uscita di un nuovo CCNL, utilizza il seguente prompt fornendo in pasto all'IA il PDF ufficiale del nuovo contratto.

Copia e incolla il testo sottostante:

---

**PROMPT PER AGGIORNAMENTO DATI:**

Ruolo: Sei un analista dati esperto in contrattualistica del lavoro e parsing di documenti legali. Il tuo compito è estrarre dati retributivi e classificazioni del personale dal documento PDF allegato (CCNL) e convertirli in un formato JSON rigoroso.

Obiettivo: Restituire SOLO E UNICAMENTE un blocco di codice JSON valido, senza testo di accompagnamento, senza spiegazioni e senza markdown se non i backtick per il blocco di codice.

Regole Ferree (Pena il fallimento della task):

    Zero Allucinazioni: Estrai SOLO i dati presenti nel documento. Se un dato non esiste, usa null. Non inventare, non stimare, non calcolare nulla da zero.

    Parametri Fiscali: Le aliquote INPS, l'IRPEF e le detrazioni NON sono nel CCNL. Per il nodo parametri_fiscali, non cercare nel testo, ma ricopia ESATTAMENTE la struttura e i valori di default che ti fornisco nell'esempio qui sotto.

    Precisione Numerica: Le tabelle retributive nel PDF potrebbero essere divise in più tranches temporali. Cerca le tabelle relative ai minimi tabellari (retribuzione base + contingenza + edr, se unificati). Associa ogni importo al relativo livello (es. A1, B2) e allo scatto temporale corretto.

    Mansioni: Raggruppa le mansioni per categoria (A, B, C, ecc.) esattamente come descritto nell'articolo sulla "Classificazione del personale".

Struttura JSON Obbligatoria (Usa questo scheletro):

```json
{
  "parametri_calcolo": {
    "ore_settimanali_full_time": 38, // Estrai dal PDF l'orario normale di lavoro
    "mensilita_annue": 13, // Estrai dal PDF (es. tredicesima/quattordicesima)
    "divisore_orario": 164, // Estrai dal PDF il divisore convenzionale orario
    "scatti_temporali": {
      "scatto1": "YYYY-MM-DD", // Inserisci le date di decorrenza degli aumenti contrattuali trovate nelle tabelle
      "scatto2": "YYYY-MM-DD",
      "scatto3": "YYYY-MM-DD"
    }
  },
  "parametri_fiscali": {
    "aliquota_inps": 0.0919,
    "addizionali_medie": 0.02,
    "scaglioni_irpef": [
      { "limite_inf": 0, "limite_sup": 28000, "aliquota": 0.23 },
      { "limite_inf": 28000, "limite_sup": 50000, "aliquota": 0.35 },
      { "limite_inf": 50000, "limite_sup": null, "aliquota": 0.43 }
    ],
    "detrazioni_lavoro_dipendente": [
      {
        "limite_inf": 0,
        "limite_sup": 15000,
        "tipo_formula": "fissa",
        "valore_base": 1955
      },
      {
        "limite_inf": 15000,
        "limite_sup": 28000,
        "tipo_formula": "lineare",
        "valore_base": 1910,
        "coefficiente": 1190,
        "divisore": 13000
      },
      {
        "limite_inf": 28000,
        "limite_sup": 50000,
        "tipo_formula": "lineare",
        "valore_base": 0,
        "coefficiente": 1910,
        "divisore": 22000
      },
      {
        "limite_inf": 50000,
        "limite_sup": null,
        "tipo_formula": "fissa",
        "valore_base": 0
      }
    ]
  },
  "mansioni_per_categoria": {
    // POPOLA TU ESTRAENDO DAL PDF. Esempio di struttura:
    "A": ["Addetto alle pulizie", "Fattorino"],
    "B": ["Operatore qualificato"]
  },
  "retribuzioni_mensili_lorde": {
    // POPOLA TU ESTRAENDO DAL PDF. Esempio di struttura:
    "A1": { "scatto1": 1000.0, "scatto2": 1100.0, "scatto3": 1200.0 },
    "A2": { "scatto1": 1050.0, "scatto2": 1150.0, "scatto3": 1250.0 }
  }
}
```

Ricorda: Output solo JSON. Analizza il PDF e compila i campi mancanti o sovrascrivi parametri_calcolo, mansioni_per_categoria e retribuzioni_mensili_lorde con i dati reali del documento.

---

## Esecuzione e Test Locale

Se hai bisogno di scaricare il progetto ed eseguirlo sul tuo computer, ricorda che a causa dei protocolli di sicurezza dei browser moderni sulle chiamate esterne (Fetch API per leggere il file JSON), non puoi aprire l'`index.html` facendo un semplice doppio clic.

Devi simulare un ambiente server locale:

1. Apri la cartella del progetto con Visual Studio Code.
2. Assicurati di avere l'estensione **Live Server** installata.
3. Clicca su "Go Live" nella barra di stato in basso per aprire l'applicativo nel browser ed esaminare eventuali errori tramite la Console (F12).
