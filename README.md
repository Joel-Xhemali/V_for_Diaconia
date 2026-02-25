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

Agisci come un Data Engineer specializzato in parsing di documenti legali e contrattuali (CCNL).
Ti ho allegato il nuovo Contratto Collettivo Nazionale di Lavoro (CCNL) della Diaconia Valdese.
Il tuo unico compito è estrarre i parametri generali, le mansioni e le tabelle retributive lorde mensili per generare un file JSON statico che alimenterà un calcolatore software.

DEVI rispettare tassativamente le seguenti regole architettoniche. Qualsiasi deviazione distruggerà il sistema in produzione:

1. STRUTTURA RIGIDA: Il JSON deve avere esattamente e solo le chiavi principali elencate nel template qui sotto. Non aggiungere, rinominare o eliminare chiavi.
2. DATE DEGLI SCATTI: Trova le date in cui scattano gli aumenti tabellari. Inseriscile in "scatti_temporali" usando ESATTAMENTE il formato "YYYY-MM-DD". Associale a "scatto1", "scatto2", ecc. Se ci sono più o meno di 3 scatti, adegua le chiavi "scattoX" di conseguenza, ma mantieni la nomenclatura "scattoX".
3. TARIFFE: Nella sezione "retribuzioni_mensili_lorde", inserisci i valori numerici puri (senza il simbolo euro, usando il punto per i decimali, es. 1500.50). Le chiavi interne devono corrispondere ESATTAMENTE ai nomi definiti in "scatti_temporali" (es. "scatto1", "scatto2").
4. MANSIONI: Estrai i profili professionali/mansioni e raggruppali per CATEGORIA (A, B, C, D, E, F) creando un array di stringhe. NON raggrupparli per fascia economica (A1, A2).
5. FISCO: La sezione "parametri_fiscali" deve essere compilata con le aliquote INPS, gli scaglioni IRPEF e le detrazioni in vigore nell'anno in cui inizia il contratto. I valori devono essere decimali (es. 23% = 0.23).

Restituisci ESCLUSIVAMENTE codice JSON valido, formattato, senza alcun testo introduttivo o conclusivo, senza spiegazioni. Il primo carattere della tua risposta deve essere "{" e l'ultimo deve essere "}".

Usa questo esatto schema/template da riempire:

```json
{
"parametri_calcolo": {
"ore_settimanali_full_time": [ESTRAI DAL TESTO: solitamente 38],
"mensilita_annue": [ESTRAI DAL TESTO: solitamente 13],
"divisore_orario": [ESTRAI DAL TESTO: solitamente 164],
"scatti_temporali": {
"scatto1": "[INSERISCI DATA 1 YYYY-MM-DD]",
"scatto2": "[INSERISCI DATA 2 YYYY-MM-DD]",
"scatto3": "[INSERISCI DATA 3 YYYY-MM-DD]"
}
},
"parametri_fiscali": {
"aliquota_inps": 0.0919,
"addizionali_medie": 0.02,
"scaglioni_irpef": {
"soglia1": 28000,
"aliquota1": 0.23,
"soglia2": 50000,
"aliquota2": 0.35,
"aliquota3": 0.43
},
"detrazioni_base": {
"soglia1": 15000,
"valore1": 1955,
"soglia2": 28000,
"valore2_fisso": 1910,
"valore2_coeff": 1190,
"divisore2": 13000,
"soglia3": 50000,
"divisore3": 22000
}
},
"mansioni_per_categoria": {
"A": ["Mansione 1", "Mansione 2"],
"B": ["..."],
"C": ["..."],
"D": ["..."],
"E": ["..."],
"F": ["..."]
},
"retribuzioni_mensili_lorde": {
"A1": { "scatto1": 00.00, "scatto2": 00.00, "scatto3": 00.00 },
"A2": { "scatto1": 00.00, "scatto2": 00.00, "scatto3": 00.00 }
// ... continuare per tutti i livelli fino a F6
}
}
```

---

## Esecuzione e Test Locale

Se hai bisogno di scaricare il progetto ed eseguirlo sul tuo computer, ricorda che a causa dei protocolli di sicurezza dei browser moderni sulle chiamate esterne (Fetch API per leggere il file JSON), non puoi aprire l'`index.html` facendo un semplice doppio clic.

Devi simulare un ambiente server locale:

1. Apri la cartella del progetto con Visual Studio Code.
2. Assicurati di avere l'estensione **Live Server** installata.
3. Clicca su "Go Live" nella barra di stato in basso per aprire l'applicativo nel browser ed esaminare eventuali errori tramite la Console (F12).
