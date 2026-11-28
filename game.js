/* ==========================================================================
   DIAL-A-TOWN — Milestone 1: Static Interface Setup
   Minimal initialization and future state/DOM scaffolding.
   No gameplay mechanics, timers, scoring, or call generation yet.
   ========================================================================== */

(() => {
  "use strict";

  /**
   * Static configuration blueprint prepared for future milestones.
   */
  const GAME_CONFIG = {
    totalShifts: 3,
    shiftDurationSeconds: 90,
    initialCables: 3,
    buildings: [
      { id: "home", name: "Home", unlocked: true },
      { id: "hospital", name: "Hospital", unlocked: true },
      { id: "farm", name: "Farm", unlocked: true },
      { id: "school", name: "School", unlocked: false },
      { id: "railway", name: "Railway Station", unlocked: false }
    ]
  };

  /**
   * Initial static state snapshot matching the Milestone 1 layout.
   */
  const initialState = {
    shift: 1,
    coins: 0,
    combo: 0,
    availableCables: 3
  };

  /**
   * Cached DOM references for future milestones.
   */
  function getUIElements() {
    return {
      coins: document.getElementById("hud-coins"),
      combo: document.getElementById("hud-combo"),
      shiftTime: document.getElementById("hud-shift-time"),
      townBuildings: document.getElementById("town-buildings"),
      callerList: document.querySelector(".caller-list"),
      emptyLinesBox: document.querySelector(".empty-lines-box"),
      jackBank: document.querySelector(".jack-bank")
    };
  }

  /**
   * Entry point for Milestone 1 static interface verification.
   */
  function initStaticInterface() {
    const ui = getUIElements();
    window.DialATown = {
      config: GAME_CONFIG,
      state: { ...initialState },
      ui
    };
  }

  document.addEventListener("DOMContentLoaded", initStaticInterface);
})();
