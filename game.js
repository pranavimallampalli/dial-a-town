/* ==========================================================================
   DIAL-A-TOWN — Milestone 6: Timers, Spawning and Urgency
   Preserves M1–M5 features and adds a 100ms game loop, per-caller patience
   countdowns, hang-up handling, random caller spawning (max 3 visible), and
   urgent caller styling/shorter patience.
   ========================================================================== */

(() => {
  "use strict";

  /**
   * Central game balance & setup configuration (Notion Section 6).
   */
  const CONFIG = {
    totalShifts: 3,
    shiftLength: 90,
    normalPatience: 15,
    urgentPatience: 8,
    callDuration: { min: 4, max: 7 },
    normalCoins: 10,
    urgentCoins: 20,
    comboMultipliers: [
      { minCombo: 6, multiplier: 2 },
      { minCombo: 3, multiplier: 1.5 }
    ],
    starThresholds: {
      oneStar: 0.5,
      twoStars: 0.75,
      threeStars: 0.9
    },
    startingCables: 3,
    lightLevels: {
      min: 0,
      max: 3
    },
    callsPerLightLevel: 2,
    tickIntervalMs: 100,
    maxWaitingCallers: 3,
    spawnDelay: { min: 2200, max: 4800 },
    tapDebounceMs: 220,
    feedbackDurationMs: 750
  };

  /**
   * Town buildings & switchboard jack blueprint.
   */
  const BUILDINGS = [
    {
      id: "home",
      name: "Home",
      unlocked: true,
      icon: `
        <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true">
          <rect x="42" y="10" width="7" height="14" rx="1.5" fill="#B55D4C"/>
          <polygon points="8,28 32,9 56,28" fill="#E06A53" stroke="#7A3428" stroke-width="1.5" stroke-linejoin="round"/>
          <rect x="13" y="28" width="38" height="26" rx="2.5" fill="#FBE8C6" stroke="#7A3428" stroke-width="1.5"/>
          <rect x="18" y="34" width="9" height="9" rx="1.5" class="building-window" fill="#FFD166" stroke="#7A3428" stroke-width="1.2"/>
          <rect x="37" y="34" width="9" height="9" rx="1.5" class="building-window" fill="#FFD166" stroke="#7A3428" stroke-width="1.2"/>
          <rect x="28" y="39" width="8" height="15" rx="1.5" fill="#8C583A" stroke="#5A3722" stroke-width="1.2"/>
          <circle cx="34" cy="47" r="1" fill="#F2B84B"/>
        </svg>
      `
    },
    {
      id: "hospital",
      name: "Hospital",
      unlocked: true,
      icon: `
        <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true">
          <rect x="12" y="13" width="40" height="6" rx="2" fill="#2A8C8D" stroke="#1E5D5E" stroke-width="1.4"/>
          <rect x="10" y="19" width="44" height="35" rx="2.5" fill="#FFFDF8" stroke="#1E5D5E" stroke-width="1.5"/>
          <rect x="29.5" y="21.5" width="5" height="11" rx="1" fill="#E05A47"/>
          <rect x="26.5" y="24.5" width="11" height="5" rx="1" fill="#E05A47"/>
          <rect x="15" y="24" width="7" height="8" rx="1.2" class="building-window" fill="#BCE3E0" stroke="#1E5D5E" stroke-width="1.1"/>
          <rect x="42" y="24" width="7" height="8" rx="1.2" class="building-window" fill="#BCE3E0" stroke="#1E5D5E" stroke-width="1.1"/>
          <rect x="15" y="37" width="7" height="8" rx="1.2" class="building-window" fill="#FFE08A" stroke="#1E5D5E" stroke-width="1.1"/>
          <rect x="42" y="37" width="7" height="8" rx="1.2" class="building-window" fill="#FFE08A" stroke="#1E5D5E" stroke-width="1.1"/>
          <rect x="27" y="39" width="10" height="15" rx="1.5" fill="#2A8C8D" stroke="#1E5D5E" stroke-width="1.2"/>
        </svg>
      `
    },
    {
      id: "farm",
      name: "Farm",
      unlocked: true,
      icon: `
        <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true">
          <rect x="44" y="16" width="11" height="38" rx="2" fill="#E6DEC8" stroke="#6E4E37" stroke-width="1.4"/>
          <path d="M44 18 C44 10 55 10 55 18 Z" fill="#A6B1B7" stroke="#6E4E37" stroke-width="1.4"/>
          <polygon points="7,29 15,17 27,12 39,17 47,29" fill="#C94A38" stroke="#6B251B" stroke-width="1.5" stroke-linejoin="round"/>
          <rect x="10" y="29" width="34" height="25" rx="2" fill="#D95B48" stroke="#6B251B" stroke-width="1.5"/>
          <rect x="23" y="19" width="8" height="7" rx="1" class="building-window" fill="#FFD166" stroke="#6B251B" stroke-width="1.1"/>
          <rect x="18" y="36" width="18" height="18" rx="1.2" fill="#F6E6C9" stroke="#6B251B" stroke-width="1.2"/>
          <line x1="18" y1="36" x2="36" y2="54" stroke="#B67B4B" stroke-width="1.2"/>
          <line x1="36" y1="36" x2="18" y2="54" stroke="#B67B4B" stroke-width="1.2"/>
        </svg>
      `
    },
    {
      id: "school",
      name: "School",
      unlocked: false,
      icon: `
        <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true">
          <rect x="25" y="8" width="14" height="14" rx="1.5" fill="#E8B84B" stroke="#6B5228" stroke-width="1.4"/>
          <polygon points="23,10 32,2 41,10" fill="#8C6239" stroke="#6B5228" stroke-width="1.3"/>
          <circle cx="32" cy="15" r="3" fill="#FFF3D1" stroke="#6B5228" stroke-width="1.1"/>
          <polygon points="8,26 32,16 56,26" fill="#B67248" stroke="#6B442D" stroke-width="1.4"/>
          <rect x="11" y="26" width="42" height="28" rx="2" fill="#F2D078" stroke="#6B5228" stroke-width="1.4"/>
          <rect x="15" y="33" width="7" height="9" rx="1" class="building-window" fill="#D5CFC3" stroke="#6B5228" stroke-width="1.1"/>
          <rect x="42" y="33" width="7" height="9" rx="1" class="building-window" fill="#D5CFC3" stroke="#6B5228" stroke-width="1.1"/>
          <rect x="27" y="38" width="10" height="16" rx="1.2" fill="#8C6239" stroke="#5C3F23" stroke-width="1.2"/>
        </svg>
      `
    },
    {
      id: "railway",
      name: "Railway Station",
      unlocked: false,
      icon: `
        <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true">
          <circle cx="32" cy="14" r="6" fill="#FDF6E7" stroke="#4D5C66" stroke-width="1.4"/>
          <path d="M32 11v3l2 1.5" stroke="#4D5C66" stroke-width="1.3" stroke-linecap="round"/>
          <polygon points="6,27 32,18 58,27" fill="#5E7B88" stroke="#3B4E57" stroke-width="1.4"/>
          <rect x="11" y="27" width="42" height="25" rx="2" fill="#DCE4E8" stroke="#3B4E57" stroke-width="1.4"/>
          <path d="M16 52V37a4 4 0 0 1 8 0v15" class="building-window" fill="#8EA2AC" stroke="#3B4E57" stroke-width="1.2"/>
          <path d="M28 52V37a4 4 0 0 1 8 0v15" class="building-window" fill="#8EA2AC" stroke="#3B4E57" stroke-width="1.2"/>
          <path d="M40 52V37a4 4 0 0 1 8 0v15" class="building-window" fill="#8EA2AC" stroke="#3B4E57" stroke-width="1.2"/>
          <rect x="6" y="52" width="52" height="3.5" rx="1.5" fill="#6F655A"/>
        </svg>
      `
    }
  ];

  /**
   * Caller entries catalog (18 entries covering town requests & urgencies).
   */
  const CALLERS = [
    { id: "caller-1", text: "The irrigation pump stopped!", destination: "farm", urgency: "normal" },
    { id: "caller-2", text: "Someone needs medical help!", destination: "hospital", urgency: "urgent" },
    { id: "caller-3", text: "The family phone is disconnected!", destination: "home", urgency: "normal" },
    { id: "caller-4", text: "My cow won't stand up!", destination: "farm", urgency: "normal" },
    { id: "caller-5", text: "Grandpa fell down the porch steps!", destination: "hospital", urgency: "urgent" },
    { id: "caller-6", text: "Tell Mom I'll be home late for supper.", destination: "home", urgency: "normal" },
    { id: "caller-7", text: "The tractor wheel came off by the creek!", destination: "farm", urgency: "normal" },
    { id: "caller-8", text: "We're running low on bandages at the clinic!", destination: "hospital", urgency: "normal" },
    { id: "caller-9", text: "Can you check if the porch light is still on?", destination: "home", urgency: "normal" },
    { id: "caller-10", text: "A barn storm shutter blew loose!", destination: "farm", urgency: "urgent" },
    { id: "caller-11", text: "The ambulance needs directions to Oak Lane!", destination: "hospital", urgency: "urgent" },
    { id: "caller-12", text: "Our kitchen pipe started leaking!", destination: "home", urgency: "urgent" },
    { id: "caller-13", text: "Fresh milk crates are ready for pickup.", destination: "farm", urgency: "normal" },
    { id: "caller-14", text: "Dr. Patel asked for the evening lab results.", destination: "hospital", urgency: "normal" },
    { id: "caller-15", text: "Put me through to Aunt Clara's parlor!", destination: "home", urgency: "normal" },
    { id: "caller-16", text: "The hayloft needs an extra delivery before rain.", destination: "farm", urgency: "normal" },
    { id: "caller-17", text: "Child has a sudden high fever!", destination: "hospital", urgency: "urgent" },
    { id: "caller-18", text: "Check if the front gate was locked tonight!", destination: "home", urgency: "normal" }
  ];

  const LOCK_ICON_SVG = `
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="#5E5245"/>
      <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="#5E5245" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
  `;

  const JACK_LOCK_ICON_SVG = `
    <svg viewBox="0 0 14 14" width="10" height="10" fill="none" aria-hidden="true">
      <rect x="2.5" y="6" width="9" height="6" rx="1.2" fill="#4B3A2C"/>
      <path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6" stroke="#4B3A2C" stroke-width="1.4" stroke-linecap="round"/>
    </svg>
  `;

  const URGENT_ALERT_ICON_SVG = `
    <svg class="urgent-alert-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
      <path d="M8 1.75L14.5 13.25H1.5L8 1.75Z" fill="#FFF7D6" stroke="#FFF7D6" stroke-width="1" stroke-linejoin="round"/>
      <rect x="7.25" y="5.5" width="1.5" height="4.2" rx="0.75" fill="#B42318"/>
      <circle cx="8" cy="11.4" r="0.9" fill="#B42318"/>
    </svg>
  `;

  function createCablePool(count) {
    const cables = [];
    for (let i = 1; i <= count; i += 1) {
      cables.push({ id: i, busy: false, buildingId: null });
    }
    return cables;
  }

  /**
   * Central game state for the current session.
   */
  const state = {
    shift: 1,
    coins: 0,
    combo: 0,
    multiplier: 1,
    hangUps: 0,
    totalCables: CONFIG.startingCables,
    freeCables: CONFIG.startingCables,
    cables: createCablePool(CONFIG.startingCables),
    buildings: BUILDINGS.map((building) => ({ ...building })),
    buildingLights: Object.fromEntries(BUILDINGS.map((building) => [building.id, CONFIG.lightLevels.min])),
    buildingSuccessCounts: Object.fromEntries(BUILDINGS.map((building) => [building.id, 0])),
    waitingCallers: [],
    activeCalls: [],
    selectedCallerId: null,
    lastConnectedId: null,
    nextCallerSeq: 0,
    nextSpawnAt: 0,
    lastTickTime: 0,
    lastTapTarget: null,
    lastTapTime: 0
  };

  const activeTimers = new Map();
  let gameLoopId = null;
  let visibilityBound = false;

  function getUIElements() {
    return {
      coins: document.getElementById("hud-coins"),
      coinsPill: document.querySelector(".status-coins"),
      combo: document.getElementById("hud-combo"),
      multiplier: document.getElementById("hud-multiplier"),
      shiftTime: document.getElementById("hud-shift-time"),
      townBuildings: document.getElementById("town-buildings"),
      callerList: document.querySelector(".caller-list"),
      waitingCount: document.getElementById("waiting-count"),
      activeCallsList: document.getElementById("active-calls-list"),
      activeCount: document.getElementById("active-count"),
      emptyLinesBox: document.querySelector(".empty-lines-box"),
      jackBank: document.querySelector(".jack-bank"),
      cableIndicators: document.querySelector(".cable-indicators"),
      cableCount: document.getElementById("cable-count"),
      feedbackBanner: document.getElementById("feedback-banner"),
      feedbackText: document.getElementById("feedback-text")
    };
  }

  function getBuildingById(buildingId) {
    return state.buildings.find((b) => b.id === buildingId) || null;
  }

  function getActiveCallByBuilding(buildingId) {
    return state.activeCalls.find((call) => call.buildingId === buildingId) || null;
  }

  function getRandomCallDurationMs() {
    const { min, max } = CONFIG.callDuration;
    const seconds = min + Math.random() * (max - min);
    return Math.round(seconds * 1000);
  }

  function getRandomSpawnDelayMs() {
    const { min, max } = CONFIG.spawnDelay;
    return Math.round(min + Math.random() * (max - min));
  }

  function syncFreeCablesCount() {
    state.freeCables = state.cables.filter((cable) => !cable.busy).length;
  }

  const LIGHT_STATE_CLASSES = ["dark", "dim", "lit", "glow"];

  /**
   * Clamps a building light level to the valid 0..3 range.
   */
  function clampLightLevel(level) {
    const numeric = Number.isFinite(level) ? Math.round(level) : CONFIG.lightLevels.min;
    return Math.max(CONFIG.lightLevels.min, Math.min(CONFIG.lightLevels.max, numeric));
  }

  function getBuildingLightLevel(buildingId) {
    if (!state.buildingLights || !(buildingId in state.buildingLights)) {
      return CONFIG.lightLevels.min;
    }
    const clamped = clampLightLevel(state.buildingLights[buildingId]);
    state.buildingLights[buildingId] = clamped;
    return clamped;
  }

  function getLightStateClass(level) {
    return LIGHT_STATE_CLASSES[clampLightLevel(level)] || "dark";
  }

  function setBuildingLightLevel(buildingId, level) {
    if (!getBuildingById(buildingId)) return CONFIG.lightLevels.min;
    const next = clampLightLevel(level);
    state.buildingLights[buildingId] = next;
    return next;
  }

  /**
   * Records a successful unplugged call for a building; every 2 successes raise its level by 1.
   */
  function recordBuildingSuccess(buildingId) {
    if (!getBuildingById(buildingId)) {
      return { level: CONFIG.lightLevels.min, increased: false, successCount: 0 };
    }
    const prevLevel = getBuildingLightLevel(buildingId);
    const nextCount = (state.buildingSuccessCounts[buildingId] || 0) + 1;
    state.buildingSuccessCounts[buildingId] = nextCount;

    let nextLevel = prevLevel;
    if (nextCount % CONFIG.callsPerLightLevel === 0) {
      nextLevel = setBuildingLightLevel(buildingId, prevLevel + 1);
    }

    return {
      level: nextLevel,
      increased: nextLevel > prevLevel,
      successCount: nextCount
    };
  }

  /**
   * Lowers a building's light level by 1 when a caller targeting it hangs up, clamped to 0..3.
   */
  function recordBuildingMiss(buildingId) {
    if (!getBuildingById(buildingId)) {
      return { level: CONFIG.lightLevels.min, decreased: false };
    }
    const prevLevel = getBuildingLightLevel(buildingId);
    const nextLevel = setBuildingLightLevel(buildingId, prevLevel - 1);
    return {
      level: nextLevel,
      decreased: nextLevel < prevLevel
    };
  }

  /**
   * Calculates whole-percentage town brightness across all buildings (0% when no buildings exist).
   */
  function getTownBrightnessPercent() {
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
      return 0;
    }
    const maxTotal = state.buildings.length * CONFIG.lightLevels.max;
    if (maxTotal <= 0) return 0;

    const currentTotal = state.buildings.reduce(
      (sum, building) => sum + getBuildingLightLevel(building.id),
      0
    );
    return Math.round((currentTotal / maxTotal) * 100);
  }

  /**
   * Builds a waiting caller instance with its own patience timer state.
   */
  function createWaitingCaller(template) {
    state.nextCallerSeq += 1;
    const maxPatience =
      template.urgency === "urgent" ? CONFIG.urgentPatience : CONFIG.normalPatience;

    return {
      id: `caller-${state.nextCallerSeq}`,
      templateId: template.id,
      text: template.text,
      destination: template.destination,
      urgency: template.urgency,
      maxPatience,
      remainingPatience: maxPatience
    };
  }

  /**
   * Picks a caller template for an unlocked building, avoiding duplicate quotes on screen.
   */
  function pickRandomCallerTemplate() {
    const unlockedTemplates = CALLERS.filter((template) => {
      const building = getBuildingById(template.destination);
      return Boolean(building && building.unlocked);
    });

    if (unlockedTemplates.length === 0) return null;

    const activeTemplateIds = new Set([
      ...state.waitingCallers.map((c) => c.templateId),
      ...state.activeCalls.map((c) => c.templateId)
    ]);

    const freshPool = unlockedTemplates.filter((t) => !activeTemplateIds.has(t.id));
    const pool = freshPool.length > 0 ? freshPool : unlockedTemplates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * Spawns a caller into the visible waiting list if below the 3-card limit.
   */
  function spawnCaller(ui, specificTemplate = null) {
    if (state.waitingCallers.length >= CONFIG.maxWaitingCallers) {
      return null;
    }

    const template = specificTemplate || pickRandomCallerTemplate();
    if (!template) return null;

    const caller = createWaitingCaller(template);
    state.waitingCallers.push(caller);
    renderWaitingCallers(ui);
    return caller;
  }

  /**
   * Renders all town building cards from state.buildings & active call occupancy.
   */
  function renderTownBuildings(ui) {
    if (!ui.townBuildings) return;

    ui.townBuildings.innerHTML = state.buildings
      .map((building) => {
        const activeCall = getActiveCallByBuilding(building.id);
        const stateClass = building.unlocked ? "is-unlocked" : "is-locked";
        const lightLevel = getBuildingLightLevel(building.id);
        const lightClass = getLightStateClass(lightLevel);
        let dotClass = building.unlocked ? "is-ready" : "is-locked";
        let dotTitle = building.unlocked ? "Telephone jack active" : "Telephone jack locked";

        if (activeCall) {
          dotClass = activeCall.completed ? "is-blinking" : "is-busy";
          dotTitle = activeCall.completed
            ? "Call finished — unplug jack"
            : "Call in progress";
        }

        const dotLabel = `${building.name} jack ${building.unlocked ? (activeCall ? (activeCall.completed ? "blinking" : "busy") : "active") : "locked"}`;
        const disabledAttr = building.unlocked ? "" : ' aria-disabled="true"';
        const lockBadge = building.unlocked
          ? ""
          : `<span class="lock-badge" aria-label="Locked">${LOCK_ICON_SVG}</span>`;

        return `
          <article class="building-card ${stateClass} ${lightClass}" data-building="${building.id}" data-building-name="${building.name}" data-light-level="${lightLevel}" data-light-state="${lightClass}"${disabledAttr}>
            ${lockBadge}
            <div class="building-art">${building.icon}</div>
            <div class="building-meta">
              <span class="building-name">${building.name}</span>
              <span class="building-jack-dot ${dotClass}" title="${dotTitle}" aria-label="${dotLabel}"></span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /**
   * Renders one switchboard jack per building with idle, busy, blinking, or locked state.
   */
  function renderSwitchboardJacks(ui) {
    if (!ui.jackBank) return;

    ui.jackBank.innerHTML = state.buildings
      .map((building) => {
        const activeCall = getActiveCallByBuilding(building.id);
        let slotClass = "is-locked";
        let lampClass = "is-locked";
        let ariaLabel = `${building.name} jack locked`;
        let jackCenter = `<span class="jack-cap">${JACK_LOCK_ICON_SVG}</span>`;

        if (building.unlocked) {
          if (activeCall) {
            const isCompleted = activeCall.completed;
            slotClass = isCompleted ? "is-busy is-blinking" : "is-busy";
            lampClass = isCompleted ? "is-blinking" : "is-busy";
            ariaLabel = isCompleted
              ? `${building.name} call finished — tap to unplug Cable ${activeCall.cableId}`
              : `${building.name} jack busy with Cable ${activeCall.cableId}`;
            jackCenter = `<span class="jack-plugged-pin cable-${activeCall.cableId}"></span>`;
          } else {
            slotClass = "is-available";
            lampClass = "is-ready";
            ariaLabel = `Connect to ${building.name} jack`;
            jackCenter = '<span class="jack-hole"></span>';
          }
        }

        const disabledAttr = building.unlocked ? "" : ' aria-disabled="true"';

        return `
          <button type="button" class="jack-slot ${slotClass}" data-jack="${building.id}" data-building-name="${building.name}"${disabledAttr} aria-label="${ariaLabel}">
            <span class="signal-lamp ${lampClass}" aria-hidden="true"></span>
            <span class="brass-jack" aria-hidden="true">
              <span class="jack-ring">${jackCenter}</span>
            </span>
            <span class="jack-label">${building.name}</span>
          </button>
        `;
      })
      .join("");
  }

  /**
   * Renders cable indicators and free cable counter from state.cables & state.freeCables.
   */
  function renderCablePool(ui) {
    syncFreeCablesCount();

    if (ui.cableIndicators) {
      ui.cableIndicators.innerHTML = state.cables
        .map((cable) => {
          const statusClass = cable.busy ? "is-busy" : "is-idle";
          const title = cable.busy
            ? `Cable ${cable.id} in use`
            : `Cable ${cable.id} ready`;

          return `
            <div class="cable-plug ${statusClass}" data-cable-id="${cable.id}" title="${title}">
              <span class="plug-tip"></span>
              <span class="plug-barrel"></span>
              <span class="plug-cord"></span>
            </div>
          `;
        })
        .join("");
    }

    if (ui.cableCount) {
      ui.cableCount.textContent = `${state.freeCables}/${state.totalCables}`;
    }
  }

  function getPatiencePercent(caller) {
    if (!caller.maxPatience) return 0;
    const raw = (caller.remainingPatience / caller.maxPatience) * 100;
    return Math.max(0, Math.min(100, raw));
  }

  function getPatienceSecondsLabel(caller) {
    const remaining = typeof caller.remainingPatience === "number"
      ? caller.remainingPatience
      : (caller.urgency === "urgent" ? CONFIG.urgentPatience : CONFIG.normalPatience);
    return `${Math.max(0, Math.ceil(remaining))}s`;
  }

  /**
   * Reusable generator that creates a caller card DOM element from caller data.
   * @param {{ id: string, text: string, destination: string, urgency: "normal"|"urgent", maxPatience?: number, remainingPatience?: number }} caller
   * @param {boolean} isSelected
   * @returns {HTMLButtonElement}
   */
  function createCallerCard(caller, isSelected = false) {
    const isUrgent = caller.urgency === "urgent";
    const building = getBuildingById(caller.destination);
    const destinationName = building ? building.name : caller.destination;
    const patiencePct =
      typeof caller.remainingPatience === "number" && typeof caller.maxPatience === "number"
        ? getPatiencePercent(caller)
        : 100;

    const card = document.createElement("button");
    card.type = "button";
    card.className = `caller-card ${isUrgent ? "is-urgent" : "is-normal"}${isSelected ? " is-selected" : ""}`;
    card.dataset.callerId = caller.id;
    card.dataset.destination = caller.destination;
    card.setAttribute("aria-pressed", isSelected ? "true" : "false");

    const topRow = document.createElement("span");
    topRow.className = "caller-top";

    const urgencyTag = document.createElement("span");
    urgencyTag.className = `urgency-tag ${isUrgent ? "tag-urgent" : "tag-normal"}`;
    if (isUrgent) {
      urgencyTag.innerHTML = `${URGENT_ALERT_ICON_SVG}<span>URGENT</span>`;
    } else {
      urgencyTag.textContent = "NORMAL";
    }

    const destLabel = document.createElement("span");
    destLabel.className = "caller-dest";
    destLabel.appendChild(document.createTextNode("Destination: "));
    const destStrong = document.createElement("strong");
    destStrong.textContent = destinationName;
    destLabel.appendChild(destStrong);
    destLabel.appendChild(document.createTextNode("."));

    topRow.appendChild(urgencyTag);
    topRow.appendChild(destLabel);

    const quote = document.createElement("span");
    quote.className = "caller-quote";
    quote.textContent = `"${caller.text}"`;

    const patienceWrap = document.createElement("span");
    patienceWrap.className = "patience-wrap";
    patienceWrap.setAttribute("aria-label", isUrgent ? "Urgent patience remaining" : "Patience remaining");

    const patienceLabel = document.createElement("span");
    patienceLabel.className = "patience-label";
    patienceLabel.textContent = "Patience";

    const patienceTrack = document.createElement("span");
    patienceTrack.className = "patience-track";

    const patienceFill = document.createElement("span");
    patienceFill.className = `patience-fill ${isUrgent ? "fill-urgent" : "fill-normal"}`;
    patienceFill.style.width = `${patiencePct.toFixed(1)}%`;

    const patienceSeconds = document.createElement("span");
    patienceSeconds.className = `patience-seconds ${isUrgent ? "is-urgent" : "is-normal"}`;
    patienceSeconds.textContent = getPatienceSecondsLabel(caller);

    patienceTrack.appendChild(patienceFill);
    patienceWrap.appendChild(patienceLabel);
    patienceWrap.appendChild(patienceTrack);
    patienceWrap.appendChild(patienceSeconds);

    card.appendChild(topRow);
    card.appendChild(quote);
    card.appendChild(patienceWrap);

    return card;
  }

  /**
   * Renders waiting caller cards and updates the waiting caller counter.
   */
  function renderWaitingCallers(ui) {
    if (!ui.callerList) return;

    ui.callerList.innerHTML = "";
    if (state.waitingCallers.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-message";
      empty.textContent = "No callers waiting — lines are quiet.";
      ui.callerList.appendChild(empty);
    } else {
      const fragment = document.createDocumentFragment();
      state.waitingCallers.forEach((caller) => {
        fragment.appendChild(createCallerCard(caller, caller.id === state.selectedCallerId));
      });
      ui.callerList.appendChild(fragment);
    }

    if (ui.waitingCount) {
      ui.waitingCount.textContent = `${state.waitingCallers.length} RINGING`;
    }
  }

  /**
   * Updates each patience bar width and countdown label in place so cards keep focus and animations.
   */
  function updatePatienceBars(ui) {
    if (!ui.callerList) return;

    state.waitingCallers.forEach((caller) => {
      const cardEl = getCallerCardById(ui, caller.id);
      if (!cardEl) return;
      const fillEl = cardEl.querySelector(".patience-fill");
      if (fillEl) {
        fillEl.style.width = `${getPatiencePercent(caller).toFixed(1)}%`;
      }
      const secondsEl = cardEl.querySelector(".patience-seconds");
      if (secondsEl) {
        secondsEl.textContent = getPatienceSecondsLabel(caller);
      }
    });
  }

  /**
   * Renders connected calls in the active-call area until unplugged.
   */
  function renderActiveCalls(ui) {
    if (!ui.activeCallsList) return;

    ui.activeCallsList.innerHTML = "";
    const hasActiveCalls = state.activeCalls.length > 0;

    if (ui.emptyLinesBox) {
      ui.emptyLinesBox.hidden = hasActiveCalls;
    }

    if (hasActiveCalls) {
      const fragment = document.createDocumentFragment();
      state.activeCalls.forEach((call) => {
        const card = document.createElement("article");
        const isJustConnected = call.id === state.lastConnectedId && !call.completed;
        card.className = `active-call-card${call.completed ? " is-completed" : ""}${isJustConnected ? " is-just-connected" : ""}`;
        card.dataset.activeCallerId = call.id;
        card.dataset.building = call.buildingId;

        const top = document.createElement("div");
        top.className = "active-call-top";

        const badges = document.createElement("span");
        badges.className = "active-call-badges";

        const statusBadge = document.createElement("span");
        statusBadge.className = "active-line-badge";
        const dot = document.createElement("span");
        dot.className = "active-line-dot";
        dot.setAttribute("aria-hidden", "true");
        statusBadge.appendChild(dot);
        statusBadge.appendChild(
          document.createTextNode(call.completed ? "UNPLUG JACK" : "CONNECTED")
        );

        const cablePill = document.createElement("span");
        cablePill.className = "active-cable-pill";
        cablePill.textContent = `CABLE #${call.cableId}`;

        badges.appendChild(statusBadge);
        badges.appendChild(cablePill);

        const dest = document.createElement("span");
        dest.className = "active-call-dest";
        dest.appendChild(document.createTextNode("Line: "));
        const destStrong = document.createElement("strong");
        destStrong.textContent = call.buildingName;
        dest.appendChild(destStrong);

        top.appendChild(badges);
        top.appendChild(dest);

        const quote = document.createElement("p");
        quote.className = "active-call-quote";
        quote.textContent = `"${call.text}"`;

        card.appendChild(top);
        card.appendChild(quote);
        fragment.appendChild(card);
      });
      ui.activeCallsList.appendChild(fragment);
    }

    if (ui.activeCount) {
      ui.activeCount.textContent = `${state.activeCalls.length} ACTIVE`;
    }
  }

  function getComboMultiplier(combo = state.combo) {
    const sortedTiers = [...CONFIG.comboMultipliers].sort(
      (a, b) => b.minCombo - a.minCombo
    );
    const matched = sortedTiers.find((tier) => combo >= tier.minCombo);
    return matched ? matched.multiplier : 1;
  }

  function getBaseCoinReward(call) {
    return call.urgency === "urgent" ? CONFIG.urgentCoins : CONFIG.normalCoins;
  }

  function syncHUD(ui) {
    state.multiplier = getComboMultiplier(state.combo);

    if (ui.coins) {
      ui.coins.textContent = String(state.coins);
    }
    if (ui.combo) {
      ui.combo.textContent = `x${state.combo}`;
    }
    if (ui.multiplier) {
      const multText = `×${state.multiplier}`;
      ui.multiplier.textContent = multText;
      ui.multiplier.className = "combo-mult-badge";
      if (state.multiplier >= 2) {
        ui.multiplier.classList.add("is-x2");
      } else if (state.multiplier > 1) {
        ui.multiplier.classList.add("is-x15");
      } else {
        ui.multiplier.classList.add("is-x1");
      }
    }
  }

  /**
   * Prevents accidental double-tap activation on the same interactive element.
   */
  function isDuplicateTap(targetEl) {
    const now = Date.now();
    const isSameQuickTap =
      state.lastTapTarget === targetEl &&
      now - state.lastTapTime < CONFIG.tapDebounceMs;

    state.lastTapTarget = targetEl;
    state.lastTapTime = now;
    return isSameQuickTap;
  }

  /**
   * Updates the feedback banner message and visual tone.
   * @param {Object} ui
   * @param {string} message
   * @param {"neutral"|"prompt"|"success"|"error"} tone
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
    if (isDuplicateTap(cardEl)) return;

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

  /**
   * Disconnects a completed call when its blinking jack is tapped, awards coins & combo, and returns its cable.
   */
  function disconnectActiveCall(ui, activeCall, jackEl) {
    if (!activeCall || activeCall.rewarded) return;
    activeCall.rewarded = true;

    state.activeCalls = state.activeCalls.filter((call) => call.id !== activeCall.id);

    const assignedCable = state.cables.find((cable) => cable.id === activeCall.cableId);
    if (assignedCable) {
      assignedCable.busy = false;
      assignedCable.buildingId = null;
    }
    syncFreeCablesCount();

    if (state.lastConnectedId === activeCall.id) {
      state.lastConnectedId = null;
    }

    // Increase combo first, then calculate the multiplier for the newly reached combo.
    state.combo += 1;
    const multiplier = getComboMultiplier(state.combo);
    const baseCoins = getBaseCoinReward(activeCall);
    const earnedCoins = Math.round(baseCoins * multiplier);
    state.coins += earnedCoins;

    const lightResult = recordBuildingSuccess(activeCall.buildingId);

    syncHUD(ui);
    renderTownBuildings(ui);
    renderSwitchboardJacks(ui);
    renderCablePool(ui);
    renderActiveCalls(ui);

    const refreshedJack = ui.jackBank
      ? ui.jackBank.querySelector(`.jack-slot[data-jack="${activeCall.buildingId}"]`)
      : jackEl;
    const refreshedBuilding = ui.townBuildings
      ? ui.townBuildings.querySelector(`.building-card[data-building="${activeCall.buildingId}"]`)
      : null;
    flashElementClass(refreshedJack, "is-correct", 450);
    if (lightResult.increased) {
      flashElementClass(refreshedBuilding, "is-brightening", 520);
    }
    flashElementClass(ui.coinsPill, "is-bumped", 340);

    setFeedback(
      ui,
      `Unplugged ${activeCall.buildingName}! +${earnedCoins} coins (Combo x${state.combo}, ×${multiplier}) • ${state.freeCables}/${state.totalCables} free.`,
      "success"
    );
  }

  function handleJackTap(ui, jackEl) {
    if (isDuplicateTap(jackEl)) return;

    const jackId = jackEl.dataset.jack;
    const building = getBuildingById(jackId);
    const buildingName = (building && building.name) || jackEl.dataset.buildingName || "Building";

    // Locked jacks must remain inert.
    if (jackEl.classList.contains("is-locked") || (building && !building.unlocked)) {
      return;
    }

    // Check if the tapped building jack currently hosts an active call.
    const existingCall = getActiveCallByBuilding(jackId);
    if (existingCall) {
      if (existingCall.completed) {
        disconnectActiveCall(ui, existingCall, jackEl);
      } else if (state.selectedCallerId && state.freeCables <= 0) {
        flashElementClass(jackEl, "is-wrong", 400);
        setFeedback(
          ui,
          "No free cables! Tap a blinking jack to unplug a finished call.",
          "error"
        );
      } else if (state.selectedCallerId) {
        flashElementClass(jackEl, "is-wrong", 400);
        setFeedback(
          ui,
          `${buildingName} line is busy! Wait for its jack to blink before unplugging.`,
          "error"
        );
      } else {
        flashElementClass(jackEl, "is-wrong", 400);
        setFeedback(
          ui,
          `Call at ${buildingName} is still in progress — wait for the jack to blink!`,
          "prompt"
        );
      }
      return;
    }

    // Tapping a free jack without a selected caller does nothing.
    if (!state.selectedCallerId) return;

    // Block new connections when no free cables remain.
    if (state.freeCables <= 0) {
      setFeedback(
        ui,
        "No free cables! Tap a blinking jack to unplug a finished call.",
        "error"
      );
      return;
    }

    const selectedCallerIndex = state.waitingCallers.findIndex(
      (caller) => caller.id === state.selectedCallerId
    );
    if (selectedCallerIndex === -1) {
      clearCallerSelection(ui);
      return;
    }

    const selectedCaller = state.waitingCallers[selectedCallerIndex];
    const selectedCard = getCallerCardById(ui, selectedCaller.id);

    if (jackId === selectedCaller.destination) {
      const freeCable = state.cables.find((cable) => !cable.busy);
      if (!freeCable) {
        syncFreeCablesCount();
        renderCablePool(ui);
        setFeedback(ui, "No free cables! Tap a blinking jack to unplug a finished call.", "error");
        return;
      }

      const durationMs = getRandomCallDurationMs();
      const now = Date.now();

      freeCable.busy = true;
      freeCable.buildingId = jackId;
      syncFreeCablesCount();

      state.waitingCallers.splice(selectedCallerIndex, 1);
      state.activeCalls.unshift({
        ...selectedCaller,
        urgency: selectedCaller.urgency,
        buildingId: jackId,
        buildingName,
        cableId: freeCable.id,
        startTime: now,
        endTime: now + durationMs,
        durationMs,
        completed: false,
        rewarded: false
      });
      state.lastConnectedId = selectedCaller.id;
      state.selectedCallerId = null;

      renderWaitingCallers(ui);
      renderActiveCalls(ui);
      renderTownBuildings(ui);
      renderSwitchboardJacks(ui);
      renderCablePool(ui);

      const refreshedJack = ui.jackBank
        ? ui.jackBank.querySelector(`.jack-slot[data-jack="${jackId}"]`)
        : null;
      const buildingCard = ui.townBuildings
        ? ui.townBuildings.querySelector(`.building-card[data-building="${jackId}"]`)
        : null;

      flashElementClass(refreshedJack, "is-correct", CONFIG.feedbackDurationMs);
      flashElementClass(buildingCard, "is-correct", CONFIG.feedbackDurationMs);
      setFeedback(
        ui,
        `Connection successful! ${buildingName} on Cable #${freeCable.id} (${state.freeCables}/${state.totalCables} free).`,
        "success"
      );
    } else {
      state.combo = 0;
      syncHUD(ui);
      flashElementClass(selectedCard, "is-wrong", 450);
      setFeedback(ui, "Wrong destination! Combo reset — try again.", "error");
    }
  }

  /**
   * Checks active calls against their endTime and lights up blinking jacks upon completion.
   */
  function checkCompletedCalls(ui) {
    if (state.activeCalls.length === 0) return;

    const now = Date.now();
    let anyCompletedNow = false;

    state.activeCalls.forEach((call) => {
      if (!call.completed && now >= call.endTime) {
        call.completed = true;
        anyCompletedNow = true;
      }
    });

    if (anyCompletedNow) {
      renderTownBuildings(ui);
      renderSwitchboardJacks(ui);
      renderActiveCalls(ui);
    }
  }

  /**
   * Decreases waiting caller patience, removes expired hang-ups, and spawns new callers.
   */
  function updateWaitingQueue(ui, now) {
    const elapsedMs = Math.max(0, Math.min(now - state.lastTickTime, 500));
    state.lastTickTime = now;
    const elapsedSeconds = elapsedMs / 1000;

    if (state.waitingCallers.length > 0 && elapsedSeconds > 0) {
      const expiredCallers = [];
      const survivingCallers = [];

      state.waitingCallers.forEach((caller) => {
        caller.remainingPatience = Math.max(0, caller.remainingPatience - elapsedSeconds);
        if (caller.remainingPatience <= 0) {
          expiredCallers.push(caller);
        } else {
          survivingCallers.push(caller);
        }
      });

      if (expiredCallers.length > 0) {
        state.waitingCallers = survivingCallers;

        expiredCallers.forEach((expiredCaller) => {
          state.hangUps += 1;
          state.combo = 0;
          recordBuildingMiss(expiredCaller.destination);
          if (expiredCaller.id === state.selectedCallerId) {
            state.selectedCallerId = null;
          }
        });

        syncHUD(ui);
        renderTownBuildings(ui);
        renderWaitingCallers(ui);
        const lastExpired = expiredCallers[expiredCallers.length - 1];
        const building = getBuildingById(lastExpired.destination);
        const destName = building ? building.name : lastExpired.destination;
        setFeedback(
          ui,
          `Caller hung up! Combo reset (${destName} missed — hang-ups: ${state.hangUps})`,
          "error"
        );
      } else {
        updatePatienceBars(ui);
      }
    }

    if (state.waitingCallers.length >= CONFIG.maxWaitingCallers) {
      state.nextSpawnAt = now + getRandomSpawnDelayMs();
      return;
    }

    if (now >= state.nextSpawnAt) {
      spawnCaller(ui);
      state.nextSpawnAt = now + getRandomSpawnDelayMs();
    }
  }

  /**
   * Main 100ms game tick: updates waiting patience, spawns callers, and monitors active calls.
   */
  function gameTick(ui) {
    const now = Date.now();
    updateWaitingQueue(ui, now);
    checkCompletedCalls(ui);
  }

  function startGameLoop(ui) {
    if (gameLoopId !== null) {
      clearInterval(gameLoopId);
      gameLoopId = null;
    }

    state.lastTickTime = Date.now();
    if (state.nextSpawnAt <= state.lastTickTime) {
      state.nextSpawnAt = state.lastTickTime + getRandomSpawnDelayMs();
    }

    gameLoopId = setInterval(() => gameTick(ui), CONFIG.tickIntervalMs);

    if (!visibilityBound) {
      visibilityBound = true;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
          state.lastTickTime = Date.now();
          if (state.waitingCallers.length < CONFIG.maxWaitingCallers && state.nextSpawnAt < state.lastTickTime) {
            state.nextSpawnAt = state.lastTickTime + 500;
          }
          checkCompletedCalls(ui);
        }
      });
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
  }

  function initGame() {
    console.log("Game loaded");
    const ui = getUIElements();

    renderTownBuildings(ui);
    renderSwitchboardJacks(ui);
    renderCablePool(ui);
    renderActiveCalls(ui);
    syncHUD(ui);

    // Seed two initial callers (one normal, one urgent) so both patience timers start visibly.
    spawnCaller(ui, CALLERS[0]);
    spawnCaller(ui, CALLERS[1]);

    bindEvents(ui);
    startGameLoop(ui);

    window.DialATown = {
      config: CONFIG,
      buildings: BUILDINGS,
      callers: CALLERS,
      createCallerCard,
      spawnCaller: (template) => spawnCaller(ui, template),
      checkCompletedCalls: () => checkCompletedCalls(ui),
      renderTownBuildings: () => renderTownBuildings(ui),
      getBuildingLightLevel,
      setBuildingLightLevel: (buildingId, level) => {
        const nextLevel = setBuildingLightLevel(buildingId, level);
        renderTownBuildings(ui);
        return nextLevel;
      },
      getTownBrightnessPercent,
      state,
      ui
    };
  }

  document.addEventListener("DOMContentLoaded", initGame);
})();
