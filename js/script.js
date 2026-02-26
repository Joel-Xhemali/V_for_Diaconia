(function () {
  let cartellaBase = "assets";
  let datiContrattoInMemoria = null;

  window.addEventListener("DOMContentLoaded", function () {
    impostaEventi();
    // Al primo avvio carichiamo il file di default
    caricaDatiContratto("dati_diaconia.json");
  });

  function impostaEventi() {
    let menuLivello = document.getElementById("livello");
    let bottoneCalcola = document.getElementById("btn-calcola");
    let toggleCcnl = document.getElementById("toggle-ccnl");

    if (menuLivello !== null) {
      menuLivello.addEventListener("change", function () {
        mostraMansioni();
      });
    }

    if (bottoneCalcola !== null) {
      bottoneCalcola.addEventListener("click", function () {
        eseguiCalcolo();
      });
    }

    if (toggleCcnl !== null) {
      toggleCcnl.addEventListener("change", function () {
        gestisciCambioCcnl(this.checked);
      });
    }
  }

  function gestisciCambioCcnl(isNuovoCcnl) {
    let nomeFile = "";
    let labelValdese = document.getElementById("label-valdese");
    let labelCoopSoc = document.getElementById("label-coop-soc");
    let divRisultato = document.getElementById("risultato");
    let divDescrizione = document.getElementById("descrizione-mansioni");
    let menuLivello = document.getElementById("livello");
    let titoloCalcolatore = document.querySelector("h1");

    // Azzera l'interfaccia per evitare dati incoerenti
    divRisultato.innerText = "Compila i campi per visualizzare la tua RAL.";
    divRisultato.classList.remove("errore-testo");
    divDescrizione.innerText = "";
    menuLivello.innerHTML =
      '<option value="">Caricamento livelli in corso...</option>';

    // Logica decisionale base
    if (isNuovoCcnl === true) {
      nomeFile = "dati_coop_soc.json";
      labelValdese.classList.remove("attivo");
      labelCoopSoc.classList.add("attivo");
      titoloCalcolatore.innerText =
        "Calcolatore Stipendio CCNL Cooperativa Sociale";
    } else {
      nomeFile = "dati_diaconia.json";
      labelCoopSoc.classList.remove("attivo");
      labelValdese.classList.add("attivo");
      titoloCalcolatore.innerText =
        "Calcolatore Stipendio CCNL Diaconia Valdese";
    }

    caricaDatiContratto(nomeFile);
  }

  function caricaDatiContratto(nomeFile) {
    console.log("File richiesto dal sistema: " + cartellaBase + "/" + nomeFile);

    // Concatenazione rigorosa con /
    let percorsoFile = cartellaBase + "/" + nomeFile;

    fetch(percorsoFile)
      .then(function (risposta) {
        if (!risposta.ok) {
          throw new Error("Errore di rete: " + risposta.status);
        }
        return risposta.json();
      })
      .then(function (dati) {
        datiContrattoInMemoria = dati;
        popolaMenuLivelli(dati);

        // AGGIORNAMENTO DINAMICO DELL'INTERFACCIA
        let inputOre = document.getElementById("ore");
        let oreFullTime = dati.parametri_calcolo.ore_settimanali_full_time;

        // Adatta il placeholder e il limite massimo in base al CCNL caricato
        inputOre.placeholder = "es. " + oreFullTime;
        inputOre.max = oreFullTime;

        // Pulisce l'input se l'utente cambia CCNL a metà compilazione per evitare dati spuri
        inputOre.value = "";
      })
      .catch(function (errore) {
        mostraErroreCritico(
          "Impossibile caricare i dati del contratto. Verifica che il file esista.",
        );
        console.log("Dettaglio errore: " + errore);
      });
  }

  function popolaMenuLivelli(dati) {
    let menuLivello = document.getElementById("livello");
    menuLivello.innerHTML =
      '<option value="">-- Seleziona un livello --</option>';

    let listaLivelli = Object.keys(dati.retribuzioni_mensili_lorde);
    let categoriaAttuale = "";
    let gruppoCorrente = null;

    for (let i = 0; i < listaLivelli.length; i++) {
      let nomeLivello = listaLivelli[i];
      let categoria = nomeLivello.charAt(0);

      if (categoria !== categoriaAttuale) {
        categoriaAttuale = categoria;
        gruppoCorrente = document.createElement("optgroup");
        gruppoCorrente.label = "Categoria " + categoria;
        menuLivello.appendChild(gruppoCorrente);
      }

      let nuovaOpzione = document.createElement("option");
      nuovaOpzione.value = nomeLivello;
      nuovaOpzione.text = "Livello " + nomeLivello;
      gruppoCorrente.appendChild(nuovaOpzione);
    }
  }

  function mostraErroreCritico(messaggio) {
    let divRisultato = document.getElementById("risultato");
    divRisultato.innerText = messaggio;
    divRisultato.classList.add("errore-testo");

    let menuLivello = document.getElementById("livello");
    menuLivello.innerHTML = '<option value="">Sistema non disponibile</option>';
    menuLivello.disabled = true;
  }

  function mostraMansioni() {
    if (datiContrattoInMemoria === null) return;

    let livelloScelto = document.getElementById("livello").value;
    let divDescrizione = document.getElementById("descrizione-mansioni");

    if (livelloScelto === "") {
      divDescrizione.innerText = "";
      return;
    }

    let categoria = livelloScelto.charAt(0);
    let arrayMansioni =
      datiContrattoInMemoria.mansioni_per_categoria[categoria];
    let testoFinale = "Mansioni: ";

    if (arrayMansioni !== undefined) {
      for (let j = 0; j < arrayMansioni.length; j++) {
        testoFinale = testoFinale + arrayMansioni[j];
        if (j < arrayMansioni.length - 1) {
          testoFinale = testoFinale + ", ";
        }
      }
      divDescrizione.innerText = testoFinale;
    } else {
      divDescrizione.innerText = "";
    }
  }

  function eseguiCalcolo() {
    let divRisultato = document.getElementById("risultato");
    let inputOre = document.getElementById("ore");
    let inputLivello = document.getElementById("livello");

    divRisultato.classList.remove("errore-testo");
    inputOre.classList.remove("errore-input");
    inputLivello.classList.remove("errore-input");

    if (datiContrattoInMemoria === null) {
      divRisultato.innerText =
        "Attendi il caricamento dei dati prima di calcolare.";
      divRisultato.classList.add("errore-testo");
      return;
    }

    let livelloScelto = inputLivello.value;
    let oreInserite = parseFloat(inputOre.value);
    let limiteOreFullTime =
      datiContrattoInMemoria.parametri_calcolo.ore_settimanali_full_time;

    if (livelloScelto === "" || isNaN(oreInserite) || oreInserite <= 0) {
      divRisultato.innerText =
        "Seleziona un livello dal menu e inserisci le ore valide.";
      divRisultato.classList.add("errore-testo");

      if (livelloScelto === "") inputLivello.classList.add("errore-input");
      if (isNaN(oreInserite) || oreInserite <= 0)
        inputOre.classList.add("errore-input");

      if (typeof gtag === "function") {
        gtag("event", "errore_compilazione", {
          dati_mancanti: "input_vuoti_o_non_validi",
        });
      }
      return;
    }

    if (oreInserite > limiteOreFullTime) {
      divRisultato.innerText =
        "Errore: L'orario ordinario massimo previsto dal CCNL è di " +
        limiteOreFullTime +
        " ore. Le ore eccedenti sono straordinari e non rientrano nella RAL base.";
      divRisultato.classList.add("errore-testo");
      inputOre.classList.add("errore-input");

      if (typeof gtag === "function") {
        gtag("event", "errore_compilazione", {
          tipo_errore: "superamento_limite_ore",
        });
      }
      return;
    }

    let tariffeLivello =
      datiContrattoInMemoria.retribuzioni_mensili_lorde[livelloScelto];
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

    let stipendioMensileLordo = (tabellareMensile / oreFullTime) * oreInserite;
    let ralFinale = stipendioMensileLordo * mensilita;

    let parametriFisco = datiContrattoInMemoria.parametri_fiscali;
    let nettoMensileStimato = calcolaStipendioNetto(
      ralFinale,
      parametriFisco,
      mensilita,
    );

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

    if (typeof gtag === "function") {
      gtag("event", "calcolo_completato", {
        livello_selezionato: livelloScelto,
        ore_inserite: oreInserite,
      });
    }
  }

  // --- MOTORE MATEMATICO PURO ---
  function calcolaStipendioNetto(ral, fisco, mensilita) {
    let trattenuteINPS = ral * fisco.aliquota_inps;
    let imponibileIRPEF = ral - trattenuteINPS;

    let irpefLorda = calcolaIRPEF(imponibileIRPEF, fisco.scaglioni_irpef);
    let detrazione = calcolaDetrazioni(ral, fisco.detrazioni_lavoro_dipendente);

    let irpefNetta = irpefLorda - detrazione;
    if (irpefNetta < 0) {
      irpefNetta = 0;
    }

    let addizionali = imponibileIRPEF * fisco.addizionali_medie;

    let nettoAnnuo = ral - trattenuteINPS - irpefNetta - addizionali;
    let nettoMensile = nettoAnnuo / mensilita;

    return nettoMensile;
  }

  function calcolaIRPEF(imponibile, arrayScaglioni) {
    let tassaTotale = 0;

    for (let i = 0; i < arrayScaglioni.length; i++) {
      let scaglione = arrayScaglioni[i];

      if (imponibile > scaglione.limite_inf) {
        let importoTassabile = 0;

        if (
          scaglione.limite_sup === null ||
          imponibile <= scaglione.limite_sup
        ) {
          importoTassabile = imponibile - scaglione.limite_inf;
        } else {
          importoTassabile = scaglione.limite_sup - scaglione.limite_inf;
        }

        tassaTotale = tassaTotale + importoTassabile * scaglione.aliquota;
      }
    }

    return tassaTotale;
  }

  function calcolaDetrazioni(ral, arrayDetrazioni) {
    let totaleDetrazione = 0;

    for (let i = 0; i < arrayDetrazioni.length; i++) {
      let fascia = arrayDetrazioni[i];
      let oltreLimiteInferiore = ral > fascia.limite_inf;
      let entroLimiteSuperiore =
        fascia.limite_sup === null || ral <= fascia.limite_sup;

      // Appena troviamo la fascia di reddito in cui ricade la RAL, applichiamo la formula
      if (oltreLimiteInferiore && entroLimiteSuperiore) {
        if (fascia.tipo_formula === "fissa") {
          totaleDetrazione = fascia.valore_base;
        } else if (fascia.tipo_formula === "lineare") {
          let rapporto = (fascia.limite_sup - ral) / fascia.divisore;
          totaleDetrazione =
            fascia.valore_base + fascia.coefficiente * rapporto;
        }
        // Trovata la fascia, fermiamo il ciclo
        break;
      }
    }

    return totaleDetrazione;
  }
})();
