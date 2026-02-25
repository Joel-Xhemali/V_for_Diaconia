// Definizione del percorso (logica lineare)
let cartellaBase = "assets";
let nomeFile = "dati.json";
let percorsoFile = cartellaBase + "/" + nomeFile;

// Variabile globale per tenere in memoria il JSON senza scaricarlo due volte
let datiContrattoInMemoria = null;

// FASE 1: Viene eseguita in automatico appena la pagina web ha finito di caricarsi
window.onload = function () {
  fetch(percorsoFile)
    .then(function (risposta) {
      return risposta.json();
    })
    .then(function (dati) {
      datiContrattoInMemoria = dati;

      let menuLivello = document.getElementById("livello");
      menuLivello.innerHTML =
        '<option value="">-- Seleziona un livello --</option>';

      let listaLivelli = Object.keys(dati.retribuzioni_mensili_lorde);
      let categoriaAttuale = "";
      let gruppoCorrente = null;

      for (let i = 0; i < listaLivelli.length; i++) {
        let nomeLivello = listaLivelli[i];
        let categoria = nomeLivello.charAt(0);

        // Raggruppamento pulito: Solo "Categoria A", "Categoria B", ecc.
        if (categoria !== categoriaAttuale) {
          categoriaAttuale = categoria;
          gruppoCorrente = document.createElement("optgroup");
          gruppoCorrente.label = "Categoria " + categoria;
          menuLivello.appendChild(gruppoCorrente);
        }

        // Opzione pulita: Solo "Livello A1"
        let nuovaOpzione = document.createElement("option");
        nuovaOpzione.value = nomeLivello;
        nuovaOpzione.text = "Livello " + nomeLivello;
        gruppoCorrente.appendChild(nuovaOpzione);
      }
    })
    .catch(function (errore) {
      document.getElementById("livello").innerHTML =
        '<option value="">Errore di database</option>';
      console.log("" + errore);
    });
};

// Si attiva ogni volta che l'utente cambia voce nel menu
function mostraMansioni() {
  // Blocco di sicurezza
  if (datiContrattoInMemoria === null) return;

  let livelloScelto = document.getElementById("livello").value;
  let divDescrizione = document.getElementById("descrizione-mansioni");

  // Se l'utente torna su "-- Seleziona un livello --", svuotiamo il testo
  if (livelloScelto === "") {
    divDescrizione.innerText = "";
    return;
  }

  // Estraiamo la prima lettera per capire la categoria (es. "C" da "C2")
  let categoria = livelloScelto.charAt(0);

  // Peschiamo l'array delle mansioni dal JSON
  let arrayMansioni = datiContrattoInMemoria.mansioni_per_categoria[categoria];

  // Costruiamo la frase concatenando
  let testoFinale = "Mansioni: ";

  if (arrayMansioni !== undefined) {
    for (let j = 0; j < arrayMansioni.length; j++) {
      testoFinale = testoFinale + arrayMansioni[j];

      if (j < arrayMansioni.length - 1) {
        testoFinale = testoFinale + ", ";
      }
    }
    // Stampiamo a schermo il testo completo. Essendo un div, andrà a capo da solo.
    divDescrizione.innerText = testoFinale;
  } else {
    divDescrizione.innerText = "";
  }
}

// FASE 2: Viene eseguita SOLO quando l'utente clicca il bottone
function eseguiCalcolo() {
  // Definizione degli elementi dell'interfaccia
  let divRisultato = document.getElementById("risultato");
  let inputOre = document.getElementById("ore");
  let inputLivello = document.getElementById("livello");

  // 0. RESET: Pulizia degli errori visivi precedenti ad ogni nuovo calcolo
  divRisultato.classList.remove("errore-testo");
  inputOre.classList.remove("errore-input");
  inputLivello.classList.remove("errore-input");

  // Controllo di sicurezza base
  if (datiContrattoInMemoria === null) {
    divRisultato.innerText =
      "Attendi il caricamento dei dati prima di calcolare.";
    divRisultato.classList.add("errore-testo");
    return;
  }

  // Lettura degli input
  let livelloScelto = inputLivello.value;
  let oreInserite = parseFloat(inputOre.value);

  // Recupero del limite massimo legale dal database in memoria
  let limiteOreFullTime =
    datiContrattoInMemoria.parametri_calcolo.ore_settimanali_full_time;

  // 1. Validazione input vuoti o negativi
  if (livelloScelto === "" || isNaN(oreInserite) || oreInserite <= 0) {
    divRisultato.innerText =
      "Seleziona un livello dal menu e inserisci le ore valide.";
    divRisultato.classList.add("errore-testo");

    // Evidenzia di rosso il campo specifico che ha fallito
    if (livelloScelto === "") {
      inputLivello.classList.add("errore-input");
    }
    if (isNaN(oreInserite) || oreInserite <= 0) {
      inputOre.classList.add("errore-input");
    }

    // TRACCIAMENTO DELL'ERRORE
    if (typeof gtag === "function") {
      gtag("event", "errore_compilazione", {
        dati_mancanti: "input_vuoti_o_non_validi",
      });
    }
    return;
  }

  // 2. Validazione del tetto massimo contrattuale
  if (oreInserite > limiteOreFullTime) {
    divRisultato.innerText =
      "Errore: L'orario ordinario massimo previsto dal CCNL è di " +
      limiteOreFullTime +
      " ore. Le ore eccedenti sono straordinari e non rientrano nella RAL base.";
    divRisultato.classList.add("errore-testo");
    inputOre.classList.add("errore-input");

    // TRACCIAMENTO DELL'ERRORE
    if (typeof gtag === "function") {
      gtag("event", "errore_compilazione", {
        tipo_errore: "superamento_limite_ore",
      });
    }
    return;
  }

  // Estrazione delle tariffe usando i dati già in memoria
  let tariffeLivello =
    datiContrattoInMemoria.retribuzioni_mensili_lorde[livelloScelto];

  // Gestione del tempo: trasformiamo le stringhe del JSON in oggetti Date
  let dataOggi = new Date();
  let dataScatto1 = new Date(
    datiContrattoInMemoria.parametri_calcolo.scatti_temporali.scatto1,
  );
  let dataScatto2 = new Date(
    datiContrattoInMemoria.parametri_calcolo.scatti_temporali.scatto2,
  );
  let dataScatto3 = new Date(
    datiContrattoInMemoria.parametri_calcolo.scatti_temporali.scatto3,
  );

  let tabellareMensile = 0;

  // Ora il codice non contiene più date hardcodate nei nomi delle variabili
  if (dataOggi >= dataScatto3) {
    tabellareMensile = tariffeLivello.scatto3;
  } else if (dataOggi >= dataScatto2) {
    tabellareMensile = tariffeLivello.scatto2;
  } else if (dataOggi >= dataScatto1) {
    tabellareMensile = tariffeLivello.scatto1;
  } else {
    divRisultato.innerText = "Data non valida o contratto non ancora attivo.";
    divRisultato.classList.add("errore-testo");
    return;
  }

  let oreFullTime =
    datiContrattoInMemoria.parametri_calcolo.ore_settimanali_full_time;
  let mensilita = datiContrattoInMemoria.parametri_calcolo.mensilita_annue;

  // Calcolo della RAL contrattuale
  let stipendioMensileLordo = (tabellareMensile / oreFullTime) * oreInserite;
  let ralFinale = stipendioMensileLordo * mensilita;

  // Chiamata al motore matematico esterno
  let parametriFisco = datiContrattoInMemoria.parametri_fiscali;
  let nettoMensileStimato = calcolaStipendioNetto(
    ralFinale,
    parametriFisco,
    mensilita,
  );

  // Stampa a schermo
  divRisultato.innerHTML =
    "RAL Stimata: <strong>€ " +
    ralFinale.toFixed(2) +
    "</strong><br>" +
    "Netto Mensile Stimato: <strong>€ " +
    nettoMensileStimato.toFixed(2) +
    "</strong>" +
    "<div style='font-size: 11px; color: #718096; margin-top: 10px; font-weight: normal;'>" +
    "* Il netto è una stima indicativa calcolata per un lavoratore senza familiari a carico, applicando scaglioni IRPEF base. " +
    "Non sostituisce una reale simulazione in busta paga.</div>";

  // INVIO DATI A GOOGLE ANALYTICS (Solo a calcolo avvenuto con successo)
  // Il controllo if verifica che il sistema di tracciamento non sia bloccato (es. da AdBlocker)
  if (typeof gtag === "function") {
    gtag("event", "calcolo_completato", {
      livello_selezionato: livelloScelto,
      ore_inserite: oreInserite,
    });
  }
}

// MOTORE MATEMATICO PURO: Calcola lo stipendio netto.
function calcolaStipendioNetto(ral, fisco, mensilita) {
  // 1. INPS
  let trattenuteINPS = ral * fisco.aliquota_inps;
  let imponibileIRPEF = ral - trattenuteINPS;

  // 2. IRPEF Lorda
  let irpefLorda = 0;
  if (imponibileIRPEF <= fisco.scaglioni_irpef.soglia1) {
    irpefLorda = imponibileIRPEF * fisco.scaglioni_irpef.aliquota1;
  } else if (imponibileIRPEF <= fisco.scaglioni_irpef.soglia2) {
    let tassa1 =
      fisco.scaglioni_irpef.soglia1 * fisco.scaglioni_irpef.aliquota1;
    let eccedenza =
      (imponibileIRPEF - fisco.scaglioni_irpef.soglia1) *
      fisco.scaglioni_irpef.aliquota2;
    irpefLorda = tassa1 + eccedenza;
  } else {
    let tassa1 =
      fisco.scaglioni_irpef.soglia1 * fisco.scaglioni_irpef.aliquota1;
    let tassa2 =
      (fisco.scaglioni_irpef.soglia2 - fisco.scaglioni_irpef.soglia1) *
      fisco.scaglioni_irpef.aliquota2;
    let eccedenza =
      (imponibileIRPEF - fisco.scaglioni_irpef.soglia2) *
      fisco.scaglioni_irpef.aliquota3;
    irpefLorda = tassa1 + tassa2 + eccedenza;
  }

  // 3. Detrazioni
  let detrazione = 0;
  if (ral <= fisco.detrazioni_base.soglia1) {
    detrazione = fisco.detrazioni_base.valore1;
  } else if (ral <= fisco.detrazioni_base.soglia2) {
    let rapporto =
      (fisco.detrazioni_base.soglia2 - ral) / fisco.detrazioni_base.divisore2;
    detrazione =
      fisco.detrazioni_base.valore2_fisso +
      fisco.detrazioni_base.valore2_coeff * rapporto;
  } else if (ral <= fisco.detrazioni_base.soglia3) {
    let rapporto =
      (fisco.detrazioni_base.soglia3 - ral) / fisco.detrazioni_base.divisore3;
    detrazione = fisco.detrazioni_base.valore2_fisso * rapporto;
  }

  // 4. IRPEF Netta e Addizionali
  let irpefNetta = irpefLorda - detrazione;
  if (irpefNetta < 0) {
    irpefNetta = 0;
  }
  let addizionali = imponibileIRPEF * fisco.addizionali_medie;

  // 5. Ritorno dei risultati impacchettati in un oggetto
  let nettoAnnuo = ral - trattenuteINPS - irpefNetta - addizionali;
  let nettoMensile = nettoAnnuo / mensilita;

  return nettoMensile;
}
