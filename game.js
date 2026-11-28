/* ==========================================================================
   DIAL-A-TOWN — Milestone 2: Basic Tap-to-Connect Interaction
   Handles caller selection, building jack validation, and visual feedback.
   Strict M2 scope: no cable occupancy, timers, scoring, or call lifecycle.
   ========================================================================== */

(() => {
  "use strict";

  const GAME_CONFIG = {
    totalShifts: 3,
    shiftDurationSeconds: 90,
    initialCables: 3,
    tapDebounceMs: 220,
    feedbackDurationMs: 850,
    buildings: [
      { id: "home", name: "Home", unlocked: true },
      { id: "hospital", name: "Hospital", unlocked: true },
      { id: "farm", name: "Farm", unlocked: true },
      { id: "school", name: "School", unlocked: false },
      { id: "railway", name: "Railway Station", unlocked: false }
    ]
  };

  const state = {
    shift: 1,
    coins: 0,
    combo: 0,
    availableCables: 3,
    selectedCallerId: null,
    isProcessingFeedback: false,
    lastTapTarget: null,
    lastTapTime: 0
  };

  const activeTimers = new Map();

  function getUIElements() {
    return {
      coins: document.getElementById("hud-coins"),
      combo: document.getElementById("hud-combo"),
      shiftTime: document.getElementById("hud-shift-time"),
      townBuildings: document.getElementById("town-buildings"),
      callerList: document.querySelector(".caller-list"),
      emptyLinesBox: document.querySelector(".empty-lines-box"),
      jackBank: document.querySelector(".jack-bank"),
      feedbackBanner: document.getElementById("feedback-banner"),
      feedbackText: document.getElementById("feedback-text")
    };
  }

  /**
   * Prevents accidental double-tap activation on the same interactive element.
   */
  function isDuplicateTap(targetEl) {
    const now = Date.now();
    const isSameQuickTap =
      state.lastTapTarget === targetEl &&
      now - state.lastTapTime < GAME_CONFIG.tapDebounceMs;

    state.lastTapTarget = targetEl;
    state.lastTapTime = now;
    return isSameQuickTap;
  }

  /**
   * Updates the feedback banner message and visual tone.
   * @param {string} message
   * @param {"neutral"|"prompt"|"success"|"error"|"locked"} tone
   */
  function setFeedback(ui, message, tone = "neutral") {
    if (!ui.feedbackBanner || !ui.feedbackText) return;
    ui.feedbackBanner.className = `feedback-banner is-${tone}`;
    ui.feedbackText.textContent = message;
  }

  /**
   * Applies a temporary CSS feedback class and cleans it up cleanly.
   */
  function flashElementClass(element, className, durationMs) {
    if (!element) return;
    const key = `${element.dataset.callerId || element.dataset.jack || element.dataset.building || "el"}:${className}`;

    if (activeTimers.has(key)) {
      clearTimeout(activeTimers.get(key));
    }

    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);

    const timerId = setTimeout(() => {
      element.classList.remove(className);
      activeTimers.delete(key);
    }, durationMs);

    activeTimers.set(key, timerId);
  }

  function getBuildingById(buildingId) {
    return GAME_CONFIG.buildings.find((b) => b.id === buildingId) || null;
  }

  function getCallerCardById(ui, callerId) {
    if (!ui.callerList || !callerId) return null;
    return ui.callerList.querySelector(`.caller-card[data-caller-id="${callerId}"]`);
  }

  function clearCallerSelection(ui) {
    const cards = ui.callerList ? ui.callerList.querySelectorAll(".caller-card") : [];
    cards.forEach((card) => {
      card.classList.remove("is-selected");
      card.setAttribute("aria-pressed", "false");
    });
    state.selectedCallerId = null;
  }

  function handleCallerTap(ui, cardEl) {
    if (state.isProcessingFeedback || isDuplicateTap(cardEl)) return;

    const callerId = cardEl.dataset.callerId;
    if (!callerId) return;

    if (state.selectedCallerId === callerId) {
      clearCallerSelection(ui);
      setFeedback(ui, "Tap a waiting caller to begin connecting.", "neutral");
      return;
    }

    clearCallerSelection(ui);
    state.selectedCallerId = callerId;
    cardEl.classList.add("is-selected");
    cardEl.setAttribute("aria-pressed", "true");

    setFeedback(ui, "Caller selected — now tap a building jack on the switchboard.", "prompt");
  }

  function handleLockedFeedback(ui, buildingName, targetEl) {
    setFeedback(ui, `${buildingName} is locked for this shift.`, "locked");
    flashElementClass(targetEl, "is-wrong", 400);
  }

  function handleJackTap(ui, jackEl) {
    if (state.isProcessingFeedback || isDuplicateTap(jackEl)) return;

    const jackId = jackEl.dataset.jack;
    const building = getBuildingById(jackId);
    const buildingName = (building && building.name) || jackEl.dataset.buildingName || "Building";

    if (jackEl.classList.contains("is-locked") || (building && !building.unlocked)) {
      handleLockedFeedback(ui, buildingName, jackEl);
      return;
    }

    const selectedCard = getCallerCardById(ui, state.selectedCallerId);
    if (!selectedCard) {
      setFeedback(ui, "Select a waiting caller first, then tap a jack.", "prompt");
      return;
    }

    const expectedDestination = selectedCard.dataset.destination;
    if (jackId === expectedDestination) {
      const buildingCard = ui.townBuildings
        ? ui.townBuildings.querySelector(`.building-card[data-building="${jackId}"]`)
        : null;

      state.isProcessingFeedback = true;
      clearCallerSelection(ui);

      flashElementClass(selectedCard, "is-correct", GAME_CONFIG.feedbackDurationMs);
      flashElementClass(jackEl, "is-correct", GAME_CONFIG.feedbackDurationMs);
      flashElementClass(buildingCard, "is-correct", GAME_CONFIG.feedbackDurationMs);
      setFeedback(ui, `Connection successful! Connected to ${buildingName}.`, "success");

      setTimeout(() => {
        state.isProcessingFeedback = false;
      }, GAME_CONFIG.feedbackDurationMs);
    } else {
      flashElementClass(jackEl, "is-wrong", 450);
      setFeedback(ui, "Wrong destination! Try again.", "error");
    }
  }

  function bindEvents(ui) {
    if (ui.callerList) {
      ui.callerList.addEventListener("click", (event) => {
        const cardEl = event.target.closest(".caller-card");
        if (!cardEl) return;
        handleCallerTap(ui, cardEl);
      });
    }

    if (ui.jackBank) {
      ui.jackBank.addEventListener("click", (event) => {
        const jackEl = event.target.closest(".jack-slot");
        if (!jackEl) return;
        handleJackTap(ui, jackEl);
      });
    }

    if (ui.townBuildings) {
      ui.townBuildings.addEventListener("click", (event) => {
        const lockedBuilding = event.target.closest(".building-card.is-locked");
        if (!lockedBuilding || isDuplicateTap(lockedBuilding)) return;

        const building = getBuildingById(lockedBuilding.dataset.building);
        const buildingName = (building && building.name) || lockedBuilding.dataset.buildingName || "This building";
        handleLockedFeedback(ui, buildingName, lockedBuilding);
      });
    }
  }

  function initGame() {
    const ui = getUIElements();
    bindEvents(ui);

    window.DialATown = {
      config: GAME_CONFIG,
      state,
      ui
    };
  }

  document.addEventListener("DOMContentLoaded", initGame);
})();
