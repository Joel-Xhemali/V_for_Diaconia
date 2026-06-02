(function () {
  let cartellaBase = "assets";
  let datiContrattoInMemoria = null;

  window.addEventListener("DOMContentLoaded", function () {
    impostaEventi();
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

    divRisultato.innerText = "Compila i campi per visualizzare la tua RAL.";
    divRisultato.classList.remove("errore-testo");
    divDescrizione.innerText = "";
    menuLivello.innerHTML = '<option value="">Caricamento livelli in corso...</option>';

    if (isNuovoCcnl === true) {
      nomeFile = "dati_coop_soc.json";
      if(labelValdese) labelValdese.classList.remove("attivo");
      if(labelCoopSoc) labelCoopSoc.classList.add("attivo");
      if(titoloCalcolatore) titoloCalcolatore.innerText = "Calcolatore Stipendio CCNL Cooperativa Sociale";
    } else {
      nomeFile = "dati_diaconia.json";
      if(labelCoopSoc) labelCoopSoc.classList.remove("attivo");
      if(labelValdese) labelValdese.classList.add("attivo");
      if(titoloCalcolatore) titoloCalcolatore.innerText = "Calcolatore Stipendio CCNL Diaconia Valdese";
    }

    caricaDatiContratto(nomeFile);
  }

  function caricaDatiContratto(nomeFile) {
    console.log("File richiesto dal sistema: " + cartellaBase + "/" + nomeFile);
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

        let inputOre = document.getElementById("ore");
        let oreFullTime = dati.parametri_calcolo.ore_settimanali_full_time;

        inputOre.placeholder = "es. " + oreFullTime;
        inputOre.max = oreFullTime;
        inputOre.value = "";
      })
      .catch(function (errore) {
        mostraErroreCritico("Impossibile caricare i dati del contratto. Verifica che il file esista.");
        console.log("Dettaglio errore: " + errore);
      });
  }

  function popolaMenuLivelli(dati) {
    let menuLivello = document.getElementById("livello");
    menuLivello.innerHTML = '<option value="">-- Seleziona un livello --</option>';

    let listaLivelli = Object.keys(dati.livelli);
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

    let arrayMansioni = datiContrattoInMemoria.livelli[livelloScelto].mansioni;

    if (arrayMansioni && arrayMansioni.length > 0) {
      divDescrizione.innerText = "Mansioni: " + arrayMansioni.join(", ");
    } else {
      divDescrizione.innerText = "Nessuna mansione specifica definita per questo livello.";
    }
  }

  function ottieniConfigurazioneAttuale(cronologia, dataRiferimento) {
    // Clona l'array e ordina le date in modo decrescente (dalla più recente alla più vecchia)
    let cronologiaOrdinata = [...cronologia].sort(function(a, b) {
      return new Date(b.valido_da) - new Date(a.valido_da);
    });
    
    // Trova la prima milestone che sia uguale o precedente alla data attuale
    for (let i = 0; i < cronologiaOrdinata.length; i++) {
      let milestone = cronologiaOrdinata[i];
      if (dataRiferimento >= new Date(milestone.valido_da)) {
        return milestone;
      }
    }
    return null;
  }

  function eseguiCalcolo() {
    let divRisultato = document.getElementById("risultato");
    let inputOre = document.getElementById("ore");
    let inputLivello = document.getElementById("livello");

    divRisultato.classList.remove("errore-testo");
    inputOre.classList.remove("errore-input");
    inputLivello.classList.remove("errore-input");

    if (datiContrattoInMemoria === null) {
      divRisultato.innerText = "Attendi il caricamento dei dati prima di calcolare.";
      divRisultato.classList.add("errore-testo");
      return;
    }

    let livelloScelto = inputLivello.value;
    let oreInserite = parseFloat(inputOre.value);
    let limiteOreFullTime = datiContrattoInMemoria.parametri_calcolo.ore_settimanali_full_time;

    if (livelloScelto === "" || isNaN(oreInserite) || oreInserite <= 0) {
      divRisultato.innerText = "Seleziona un livello dal menu e inserisci le ore valide.";
      divRisultato.classList.add("errore-testo");

      if (livelloScelto === "") inputLivello.classList.add("errore-input");
      if (isNaN(oreInserite) || oreInserite <= 0) inputOre.classList.add("errore-input");

      if (typeof gtag === "function") {
        gtag("event", "errore_compilazione", {
          dati_mancanti: "input_vuoti_o_non_validi",
        });
      }
      return;
    }

    if (oreInserite > limiteOreFullTime) {
      divRisultato.innerText = "Errore: L'orario ordinario massimo previsto dal CCNL è di " +
        limiteOreFullTime + " ore. Le ore eccedenti sono straordinari e non rientrano nella RAL base.";
      divRisultato.classList.add("errore-testo");
      inputOre.classList.add("errore-input");

      if (typeof gtag === "function") {
        gtag("event", "errore_compilazione", {
          tipo_errore: "superamento_limite_ore",
        });
      }
      return;
    }

    let datiLivello = datiContrattoInMemoria.livelli[livelloScelto];
    let dataOggi = new Date();
    
    let configurazioneValida = ottieniConfigurazioneAttuale(datiLivello.cronologia_retributiva, dataOggi);

    if (configurazioneValida === null) {
      divRisultato.innerText = "Data non valida o contratto non ancora attivo per il periodo di calcolo.";
      divRisultato.classList.add("errore-testo");
      return;
    }

    // Somma tutte le voci retributive, ignorando come si chiamano
    let baseMensileLorda = 0;
    for (let chiave in configurazioneValida.componenti_stipendio) {
      baseMensileLorda += configurazioneValida.componenti_stipendio[chiave];
    }

    let oreFullTime = datiContrattoInMemoria.parametri_calcolo.ore_settimanali_full_time;
    let mensilita = configurazioneValida.mensilita_annue;

    let stipendioMensileLordo = (baseMensileLorda / oreFullTime) * oreInserite;
    let ralFinale = stipendioMensileLordo * mensilita;

    let parametriFisco = datiContrattoInMemoria.parametri_fiscali;
    let nettoMensileStimato = calcolaStipendioNetto(ralFinale, parametriFisco, mensilita);

    divRisultato.innerHTML =
      "RAL Stimata: <strong>€ " + ralFinale.toFixed(2) + "</strong><br>" +
      "Lordo Mensile (Base): <strong>€ " + stipendioMensileLordo.toFixed(2) + "</strong><br>" +
      "Mensilità: <strong>" + mensilita + "</strong><br>" +
      "Netto Mensile Stimato: <strong>€ " + nettoMensileStimato.toFixed(2) + "</strong>" +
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

        if (scaglione.limite_sup === null || imponibile <= scaglione.limite_sup) {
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
      let entroLimiteSuperiore = fascia.limite_sup === null || ral <= fascia.limite_sup;

      if (oltreLimiteInferiore && entroLimiteSuperiore) {
        if (fascia.tipo_formula === "fissa") {
          totaleDetrazione = fascia.valore_base;
        } else if (fascia.tipo_formula === "lineare") {
          let rapporto = (fascia.limite_sup - ral) / fascia.divisore;
          totaleDetrazione = fascia.valore_base + fascia.coefficiente * rapporto;
        }
        break;
      }
    }

    return totaleDetrazione;
  }
})();