/**
 * missions.js — Pinball ruleset, combos, multiball, multiplier ladder, and high scores.
 */

const STORAGE_KEY = 'pacific_grand_78_highscores_v3';
const MULTIPLIER_STEPS = [1, 2, 3, 5, 8];

const DEFAULT_HIGHSCORES = [
  { name: 'CAPT-78', score: 265000 },
  { name: 'MARINA', score: 188500 },
  { name: 'SUNSET', score: 134200 },
  { name: 'PIER-9', score: 89400 },
  { name: 'SURFER', score: 52000 },
];

export function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HIGHSCORES.map((e) => ({ ...e }));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 5);
    }
  } catch {
    // localStorage may be unavailable in restricted contexts
  }
  return DEFAULT_HIGHSCORES.map((e) => ({ ...e }));
}

export function saveHighScore(score, name = 'PLAYER') {
  const list = loadHighScores();
  if (score > 0) {
    list.push({ name, score: Math.floor(score), isCurrent: true });
    list.sort((a, b) => b.score - a.score);
  }
  const top5 = list.slice(0, 5);
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(top5.map(({ name: n, score: s }) => ({ name: n, score: s }))),
    );
  } catch {
    // ignore storage errors
  }
  return top5;
}

export function createMissionState() {
  return {
    score: 0,
    ballNumber: 1,
    maxBalls: 3,
    multiplierIndex: 0,
    multiplier: 1,
    comboCount: 0,
    comboTimer: 0,
    rampChain: 0,
    locksCollected: 0,
    multiballActive: false,
    ballSaveTimer: 0,
    skillShotReady: true,
    tiltWarnings: 0,
    tilted: false,
    bannerText: 'HOLD SPACE TO LAUNCH SKILL SHOT',
    bannerTimer: 4.0,
    modeTag: 'BOARDWALK PLAY',
    bossHp: 5,
    bossMaxHp: 5,
    bossDefeats: 0,
    highScores: loadHighScores(),
  };
}

/** Award points scaled by current multiplier (and 2x during Multiball Frenzy). */
export function awardPoints(missions, basePoints, label, x, y, addPopup, color = '#ffd670') {
  const multiballBoost = missions.multiballActive ? 2 : 1;
  const total = Math.round(basePoints * missions.multiplier * multiballBoost);
  missions.score += total;
  const text = label ? `+${total.toLocaleString()} ${label}` : `+${total.toLocaleString()}`;
  addPopup?.(x, y, text, color);
  return total;
}

/** Step multiplier up one rung on the 1x -> 2x -> 3x -> 5x -> 8x ladder. */
export function advanceMultiplier(missions) {
  if (missions.multiplierIndex < MULTIPLIER_STEPS.length - 1) {
    missions.multiplierIndex += 1;
    missions.multiplier = MULTIPLIER_STEPS[missions.multiplierIndex];
    return true;
  }
  return false;
}

/** Shift lit A-S-T top rollover lanes left or right on flipper press (classic pinball skill!). */
export function shiftRolloverLanes(rollovers, direction) {
  if (rollovers.length !== 3) return;
  if (direction < 0) {
    const first = rollovers[0].lit;
    rollovers[0].lit = rollovers[1].lit;
    rollovers[1].lit = rollovers[2].lit;
    rollovers[2].lit = first;
  } else {
    const last = rollovers[2].lit;
    rollovers[2].lit = rollovers[1].lit;
    rollovers[1].lit = rollovers[0].lit;
    rollovers[0].lit = last;
  }
}

export function setBanner(missions, text, duration = 2.6) {
  missions.bannerText = text;
  missions.bannerTimer = duration;
}

export function updateMissionTimers(missions, dt) {
  if (missions.comboTimer > 0) {
    missions.comboTimer = Math.max(0, missions.comboTimer - dt);
    if (missions.comboTimer === 0) {
      missions.comboCount = 0;
    }
  }
  if (missions.ballSaveTimer > 0) {
    missions.ballSaveTimer = Math.max(0, missions.ballSaveTimer - dt);
  }
  if (missions.bannerTimer > 0) {
    missions.bannerTimer = Math.max(0, missions.bannerTimer - dt);
    if (missions.bannerTimer === 0) {
      missions.bannerText = missions.multiballActive
        ? 'MULTIBALL FRENZY — 2X SCORING!'
        : 'AIM RAMPS & ECLIPSE LOCK';
    }
  }
}
