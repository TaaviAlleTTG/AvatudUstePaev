// Main game and mode-control logic for the IT Escape Room.
// Visible text stays in Estonian; comments are in English.

(function () {
  var ACCESS_ADMIN = "ttgadmin";
  var ACCESS_GAME = "ttg123";
  var FINISH_PASSWORD = "KOOL2024";
  var TOTAL_STEPS = 16;
  var FX_DURATION = 1800;

  var state = {
    currentStep: 1,
    timerInterval: null,
    startTime: null,
    endTime: null,
    isLocked: false,
    playerName: ""
  };

  var els = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function closestByClass(element, className) {
    var node = element;
    while (node && node !== document) {
      if (node.classList && node.classList.contains(className)) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function formatTime(totalSeconds) {
    var minutes = String(Math.floor(totalSeconds / 60));
    var seconds = String(totalSeconds % 60);
    if (minutes.length < 2) minutes = "0" + minutes;
    if (seconds.length < 2) seconds = "0" + seconds;
    return minutes + ":" + seconds;
  }

  function updateTimer() {
    if (!state.startTime || !els.timerEl) return;
    var now = new Date().getTime();
    var seconds = Math.floor((now - state.startTime) / 1000);
    els.timerEl.textContent = formatTime(seconds);
  }

  function startTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.startTime = new Date().getTime();
    updateTimer();
    state.timerInterval = setInterval(updateTimer, 1000);
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.endTime = new Date().getTime();
    if (!state.startTime) return;
    var totalSeconds = Math.floor((state.endTime - state.startTime) / 1000);
    if (els.timerEl) els.timerEl.textContent = formatTime(totalSeconds);
    if (els.finalTimeEl) els.finalTimeEl.textContent = formatTime(totalSeconds);
  }

  function clearFeedback() {
    if (!els.feedbackEl) return;
    els.feedbackEl.textContent = "";
    els.feedbackEl.classList.remove("good", "bad");
  }

  function showFeedback(message, type) {
    if (!els.feedbackEl) return;
    els.feedbackEl.textContent = message;
    els.feedbackEl.classList.remove("good", "bad");
    els.feedbackEl.classList.add(type);
  }

  function setRuleState(elementId, isValid) {
    var el = byId(elementId);
    if (!el) return;
    el.classList.remove("good", "bad");
    el.classList.add(isValid ? "good" : "bad");
  }

  function updateProgress() {
    if (!els.progressText || !els.progressFill || !els.progressBar) return;
    els.progressText.textContent = "Samm " + state.currentStep + " / " + TOTAL_STEPS;
    var percentage = (state.currentStep / TOTAL_STEPS) * 100;
    els.progressFill.style.width = percentage + "%";
    els.progressBar.setAttribute("aria-valuenow", String(state.currentStep));
  }

  function goToStep(stepNumber) {
    var i;
    for (i = 0; i < els.steps.length; i += 1) {
      var step = els.steps[i];
      var stepNo = Number(step.getAttribute("data-step"));
      step.classList.toggle("active", stepNo === stepNumber);
    }
    state.currentStep = stepNumber;
    updateProgress();
    clearFeedback();
  }

  function goToDemoStep(stepNumber) {
    var i;
    for (i = 0; i < els.demoSteps.length; i += 1) {
      var step = els.demoSteps[i];
      var stepNo = Number(step.getAttribute("data-demo"));
      step.classList.toggle("active", stepNo === stepNumber);
    }
  }

  function playFx(isSuccess, text, done) {
    if (!els.resultFx || !els.resultFxText) {
      if (done) done();
      return;
    }

    els.resultFxText.textContent = text;
    els.resultFx.classList.remove("hidden", "success", "error");
    els.resultFx.classList.add(isSuccess ? "success" : "error");

    setTimeout(function () {
      els.resultFx.classList.add("hidden");
      els.resultFx.classList.remove("success", "error");
      if (done) done();
    }, FX_DURATION);
  }

  function processAnswer(isCorrect, okMsg, badMsg, nextStep) {
    if (state.isLocked) return;
    state.isLocked = true;

    if (isCorrect) {
      showFeedback(okMsg, "good");
      playFx(true, "ÕIGE VASTUS", function () {
        if (nextStep) goToStep(nextStep);
        state.isLocked = false;
      });
    } else {
      showFeedback(badMsg, "bad");
      playFx(false, "VALE VASTUS", function () {
        state.isLocked = false;
      });
    }
  }

  function resetRuleChecklist() {
    setRuleState("ruleLength", false);
    setRuleState("ruleUpper", false);
    setRuleState("ruleNumber", false);
    setRuleState("ruleSymbol", false);
    setRuleState("ruleMatch", false);
  }

  function resetGameInputs() {
    var inputs = els.gameArea.querySelectorAll("input");
    var i;

    for (i = 0; i < inputs.length; i += 1) {
      var input = inputs[i];
      if (input.type === "checkbox" || input.type === "radio") {
        input.checked = false;
      } else {
        input.value = "";
      }
    }

    state.playerName = "";
    clearFeedback();
    resetRuleChecklist();

    if (els.finalScreen) els.finalScreen.classList.add("hidden");
    if (els.finalTimeEl) els.finalTimeEl.textContent = "00:00";
    if (els.timerEl) els.timerEl.textContent = "00:00";
  }

  function startDemoMode() {
    els.startGate.classList.add("hidden");
    els.gameArea.classList.add("hidden");
    els.gameHeader.classList.add("hidden");
    els.demoMode.classList.remove("hidden");
    goToDemoStep(1);

    var demoDone = byId("demoDone");
    if (demoDone) demoDone.classList.add("hidden");
  }

  function startGameMode() {
    stopTimer();
    resetGameInputs();

    els.startGate.classList.add("hidden");
    els.demoMode.classList.add("hidden");
    els.gameArea.classList.remove("hidden");
    els.gameHeader.classList.remove("hidden");

    goToStep(1);
    startTimer();
  }

  function goBackToGate() {
    stopTimer();

    els.demoMode.classList.add("hidden");
    els.gameArea.classList.add("hidden");
    els.gameHeader.classList.add("hidden");
    els.startGate.classList.remove("hidden");

    if (els.gateMessage) {
      els.gateMessage.textContent = "Demo tehtud. Sisesta nüüd osalejatele pärismängu parool.";
    }

    var startPassword = byId("startPassword");
    if (startPassword) startPassword.value = "";
  }

  function finishGame() {
    stopTimer();

    var i;
    for (i = 0; i < els.steps.length; i += 1) {
      els.steps[i].classList.remove("active");
    }

    if (els.finalPlayerEl) {
      var shownName = state.playerName ? state.playerName : "Osalejad";
      els.finalPlayerEl.textContent = "Tiim/mängija: " + shownName;
    }

    if (els.finalScreen) els.finalScreen.classList.remove("hidden");
    showFeedback("Missioon õnnestus: kooli IT-süsteem on taastatud.", "good");
  }

  function handleGateStart() {
    if (state.isLocked) return;

    var startPassword = byId("startPassword");
    if (!startPassword) return;
    var value = startPassword.value.trim();

    if (value === ACCESS_ADMIN) {
      if (els.gateMessage) els.gateMessage.textContent = "Admin režiim avatud.";
      startDemoMode();
      return;
    }

    if (value === ACCESS_GAME) {
      if (els.gateMessage) els.gateMessage.textContent = "Pärismäng avatud.";
      startGameMode();
      return;
    }

    if (els.gateMessage) els.gateMessage.textContent = "Vale alguse parool.";
    state.isLocked = true;
    playFx(false, "VALE PAROOL", function () {
      state.isLocked = false;
    });
  }

  function handlePasswordLiveCheck() {
    var passwordInput = byId("passwordInput");
    var passwordRepeat = byId("passwordRepeat");
    if (!passwordInput || !passwordRepeat) return false;

    var value = passwordInput.value;
    var repeat = passwordRepeat.value;

    var hasLength = value.length >= 12;
    var hasUpper = /[A-ZÕÄÖÜ]/.test(value);
    var hasNumber = /\d/.test(value);
    var hasSymbol = /[^A-Za-z0-9ÕÄÖÜõäöü]/.test(value);
    var hasMatch = value.length > 0 && value === repeat;

    setRuleState("ruleLength", hasLength);
    setRuleState("ruleUpper", hasUpper);
    setRuleState("ruleNumber", hasNumber);
    setRuleState("ruleSymbol", hasSymbol);
    setRuleState("ruleMatch", hasMatch);

    return hasLength && hasUpper && hasNumber && hasSymbol && hasMatch;
  }

  function getCheckedValue(selector) {
    var selected = document.querySelector(selector);
    return selected ? selected.value : "";
  }

  function isExactSelection(name, correctValues) {
    var checked = document.querySelectorAll('input[name="' + name + '"]:checked');
    if (checked.length !== correctValues.length) return false;

    var picked = [];
    var i;
    for (i = 0; i < checked.length; i += 1) {
      picked.push(checked[i].value);
    }

    for (i = 0; i < correctValues.length; i += 1) {
      if (picked.indexOf(correctValues[i]) === -1) return false;
    }

    return true;
  }

  function handleStep1() {
    var input = byId("playerName");
    var value = input ? input.value.trim() : "";

    if (value.length >= 2) {
      state.playerName = value;
    }

    processAnswer(
      value.length >= 2,
      "Ligipääs antud. Jätka järgmise sammuga.",
      "Sisesta vähemalt 2 tähemärgiga nimi.",
      2
    );
  }

  function handleStep2() {
    processAnswer(
      handlePasswordLiveCheck(),
      "Tugev parool loodud.",
      "Parool või kordus ei vasta tingimustele.",
      3
    );
  }

  function handleStep3() {
    processAnswer(
      isExactSelection("phish", ["a", "c"]),
      "Õige! Tuvastasid andmepüügi kirjad.",
      "Mõtle uuesti: otsi kahtlast saatjat ja survet kiirelt tegutseda.",
      4
    );
  }

  function handleStep4() {
    processAnswer(
      getCheckedValue('input[name="logic"]:checked') === "c",
      "Õige loogiline otsus.",
      "Vale vastus. Kontrolli tingimust (JA) VÕI (kinnitus).",
      5
    );
  }

  function handleStep5() {
    processAnswer(
      isExactSelection("ip", ["2", "3"]),
      "Hea töö! Kahtlased IP-d leitud.",
      "Kontrolli mustrit: palju katseid + tundmatu väline aadress.",
      6
    );
  }

  function handleStep6() {
    processAnswer(
      getCheckedValue('input[name="websec"]:checked') === "b",
      "Õige turbeotsus.",
      "See valik pole turvaline. Mõtle HTTPS ja avaliku WiFi riskidele.",
      7
    );
  }

  function handleStep7() {
    processAnswer(
      getCheckedValue('input[name="ai"]:checked') === "c",
      "Õige! Vastutustundlik AI kasutus aitab riske vältida.",
      "See ei ole vastutustundlik AI kasutus.",
      8
    );
  }

  function handleStep8() {
    processAnswer(
      getCheckedValue('input[name="binary"]:checked') === "b",
      "Binaarkood dekodeeritud.",
      "Proovi uuesti. Vihje: ASCII järgi tuleb neljatäheline sõna.",
      9
    );
  }

  function handleStep9() {
    processAnswer(
      getCheckedValue('input[name="mfa"]:checked') === "b",
      "Õige: autentimisrakendus on tugev valik.",
      "Mõtle uuesti: kõige turvalisem lahendus ei ole parooli kordamine.",
      10
    );
  }

  function handleStep10() {
    processAnswer(
      getCheckedValue('input[name="backup"]:checked') === "c",
      "Õige 3-2-1 varundusreegel.",
      "Vale valik. 3-2-1 tähendab koopiad + eri andmekandjad + eraldi asukoht.",
      11
    );
  }

  function handleStep11() {
    processAnswer(
      isExactSelection("traffic", ["2", "4"]),
      "Kahtlased öised seadmed on leitud.",
      "Kontrolli öiseid tundmatuid seadmeid ja väga suurt andmemahtu.",
      12
    );
  }

  function handleStep12() {
    processAnswer(
      getCheckedValue('input[name="git"]:checked') === "c",
      "Hea commit-sõnum on selge ja täpne.",
      "Vale. Professionaalne sõnum kirjeldab konkreetset muudatust.",
      13
    );
  }

  function handleStep13() {
    processAnswer(
      getCheckedValue('input[name="privacy"]:checked') === "b",
      "Õige privaatsusotsus.",
      "See valik lekitas tundlikku infot.",
      14
    );
  }

  function handleStep14() {
    processAnswer(
      isExactSelection("files", ["b", "d"]),
      "Õige! Kahtlased faililaiendid leitud.",
      "Vaata laiendeid: käivitatavad failid on suurem risk.",
      15
    );
  }

  function handleStep15() {
    processAnswer(
      getCheckedValue('input[name="incident"]:checked') === "b",
      "Õige esimene samm intsidendi korral.",
      "Vale. Esmalt peata võimalik levik ja teavita IT-tuge.",
      16
    );
  }

  function handleStep16() {
    if (state.isLocked) return;

    var finishPassword = byId("finishPassword");
    if (!finishPassword) return;

    var value = finishPassword.value.trim().toUpperCase();
    var isCorrect = value === FINISH_PASSWORD;

    state.isLocked = true;

    if (isCorrect) {
      showFeedback("Taastamiskood õige.", "good");
      playFx(true, "SÜSTEEM TAASTATUD", function () {
        finishGame();
        state.isLocked = false;
      });
    } else {
      showFeedback("Vale kood. Loe vihjed uuesti läbi.", "bad");
      playFx(false, "TAASTAMINE EBAÕNNESTUS", function () {
        state.isLocked = false;
      });
    }
  }

  function handleDemoQuestion(name, correctValue, nextStep) {
    if (state.isLocked) return;

    var selected = document.querySelector('input[name="' + name + '"]:checked');
    if (!selected) {
      state.isLocked = true;
      playFx(false, "VALI VASTUS", function () {
        state.isLocked = false;
      });
      return;
    }

    state.isLocked = true;
    var isCorrect = selected.value === correctValue;

    playFx(isCorrect, isCorrect ? "ÕIGE" : "PROOVI UUESTI", function () {
      if (isCorrect) {
        if (nextStep <= 3) {
          goToDemoStep(nextStep);
        } else {
          var i;
          for (i = 0; i < els.demoSteps.length; i += 1) {
            els.demoSteps[i].classList.remove("active");
          }

          var demoDone = byId("demoDone");
          if (demoDone) demoDone.classList.remove("hidden");
        }
      }
      state.isLocked = false;
    });
  }

  function bindEvents() {
    var startBtn = byId("startBtn");
    var startPassword = byId("startPassword");
    var demo1Btn = byId("demo1Btn");
    var demo2Btn = byId("demo2Btn");
    var demo3Btn = byId("demo3Btn");
    var backToGateBtn = byId("backToGateBtn");

    var passwordInput = byId("passwordInput");
    var passwordRepeat = byId("passwordRepeat");

    var step1Btn = byId("step1Btn");
    var step2Btn = byId("step2Btn");
    var step3Btn = byId("step3Btn");
    var step4Btn = byId("step4Btn");
    var step5Btn = byId("step5Btn");
    var step6Btn = byId("step6Btn");
    var step7Btn = byId("step7Btn");
    var step8Btn = byId("step8Btn");
    var step9Btn = byId("step9Btn");
    var step10Btn = byId("step10Btn");
    var step11Btn = byId("step11Btn");
    var step12Btn = byId("step12Btn");
    var step13Btn = byId("step13Btn");
    var step14Btn = byId("step14Btn");
    var step15Btn = byId("step15Btn");
    var step16Btn = byId("step16Btn");

    if (startBtn) startBtn.addEventListener("click", handleGateStart);
    if (startPassword) {
      startPassword.addEventListener("keydown", function (event) {
        if (event.key === "Enter") handleGateStart();
      });
    }

    if (demo1Btn) demo1Btn.addEventListener("click", function () { handleDemoQuestion("demo1", "b", 2); });
    if (demo2Btn) demo2Btn.addEventListener("click", function () { handleDemoQuestion("demo2", "b", 3); });
    if (demo3Btn) demo3Btn.addEventListener("click", function () { handleDemoQuestion("demo3", "a", 4); });
    if (backToGateBtn) backToGateBtn.addEventListener("click", goBackToGate);

    if (passwordInput) passwordInput.addEventListener("input", handlePasswordLiveCheck);
    if (passwordRepeat) passwordRepeat.addEventListener("input", handlePasswordLiveCheck);

    if (step1Btn) step1Btn.addEventListener("click", handleStep1);
    if (step2Btn) step2Btn.addEventListener("click", handleStep2);
    if (step3Btn) step3Btn.addEventListener("click", handleStep3);
    if (step4Btn) step4Btn.addEventListener("click", handleStep4);
    if (step5Btn) step5Btn.addEventListener("click", handleStep5);
    if (step6Btn) step6Btn.addEventListener("click", handleStep6);
    if (step7Btn) step7Btn.addEventListener("click", handleStep7);
    if (step8Btn) step8Btn.addEventListener("click", handleStep8);
    if (step9Btn) step9Btn.addEventListener("click", handleStep9);
    if (step10Btn) step10Btn.addEventListener("click", handleStep10);
    if (step11Btn) step11Btn.addEventListener("click", handleStep11);
    if (step12Btn) step12Btn.addEventListener("click", handleStep12);
    if (step13Btn) step13Btn.addEventListener("click", handleStep13);
    if (step14Btn) step14Btn.addEventListener("click", handleStep14);
    if (step15Btn) step15Btn.addEventListener("click", handleStep15);
    if (step16Btn) step16Btn.addEventListener("click", handleStep16);

    var textInputs = document.querySelectorAll('input[type="password"], input[type="text"]');
    var i;

    for (i = 0; i < textInputs.length; i += 1) {
      textInputs[i].addEventListener("keydown", function (event) {
        if (event.key !== "Enter") return;

        var stepBlock = closestByClass(event.target, "step");
        var step = stepBlock ? Number(stepBlock.getAttribute("data-step")) : 0;

        if (step === 1) handleStep1();
        if (step === 2) handleStep2();
        if (step === 16) handleStep16();
      });
    }
  }

  function cacheElements() {
    els.startGate = byId("startGate");
    els.demoMode = byId("demoMode");
    els.gameArea = byId("gameArea");
    els.gameHeader = byId("gameHeader");
    els.gateMessage = byId("gateMessage");

    els.steps = document.querySelectorAll(".step");
    els.demoSteps = document.querySelectorAll(".demo-step");

    els.progressText = byId("progressText");
    els.progressFill = byId("progressFill");
    els.progressBar = document.querySelector(".progress-bar");
    els.timerEl = byId("timer");
    els.feedbackEl = byId("feedback");

    els.finalScreen = byId("finalScreen");
    els.finalTimeEl = byId("finalTime");
    els.finalPlayerEl = byId("finalPlayer");

    els.resultFx = byId("resultFx");
    els.resultFxText = byId("resultFxText");
  }

  function requiredElementsExist() {
    return !!(
      els.startGate &&
      els.demoMode &&
      els.gameArea &&
      els.gameHeader &&
      els.progressText &&
      els.progressBar
    );
  }

  function init() {
    cacheElements();

    if (!requiredElementsExist()) {
      var body = document.body;
      if (body) {
        var errorBox = document.createElement("p");
        errorBox.style.color = "#ff6b6b";
        errorBox.style.fontWeight = "700";
        errorBox.style.padding = "16px";
        errorBox.textContent = "Leht ei saanud kõiki vajalikke elemente kätte. Värskenda lehte (Ctrl+F5).";
        body.appendChild(errorBox);
      }
      return;
    }

    bindEvents();
    resetRuleChecklist();
    goToStep(1);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
