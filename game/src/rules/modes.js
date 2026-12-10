/**
 * rules/modes.js — Boardwalk pinball rules engine: Skill Shot, S-U-N rollovers,
 * Pier drop targets, Harbor Storm 3-Ball Multiball, Grand Lighthouse Wizard Mode,
 * end-of-ball bonus tally, and localStorage Boardwalk Champions leaderboard.
 */

const STORAGE_KEY = 'pacific_grand_78_champions_v4';
const MULTIPLIER_LADDER = [1, 2, 3, 5, 8];

const DEFAULT_CHAMPIONS = [
  { name: 'CAPT-78', score: 315000 },
  { name: 'MARINA', score: 224500 },
  { name: 'SUNSET', score: 162800 },
  { name: 'PIER-9', score: 108400 },
  { name: 'SURFER', score: 64200 },
];

export function loadChampionScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CHAMPIONS.map((e) => ({ ...e }));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 5);
  } catch {
    // storage may be unavailable
  }
  return DEFAULT_CHAMPIONS.map((e) => ({ ...e }));
}

export function saveChampionScore(score, name = 'YOU') {
  const list = loadChampionScores();
  if (score > 0) {
    list.push({ name, score: Math.floor(score), isCurrent: true });
    list.sort((a, b) => b.score - a.score);
  }
  const top5 = list.slice(0, 5);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(top5.map(({ name: n, score: s }) => ({ name: n, score: s }))));
  } catch {
    // ignore
  }
  return top5;
}

export class BoardwalkRulesEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.ballNumber = 1;
    this.maxBalls = 3;
    this.multiplierIndex = 0;
    this.multiplier = 1;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.rampsCompleted = 0;
    this.spinnersHit = 0;
    this.locksCollected = 0;
    this.lighthouseHp = 5;
    this.lighthouseMaxHp = 5;
    this.multiballActive = false;
    this.wizardActive = false;
    this.lightingMode = 'golden'; // 'golden' | 'storm'
    this.ballSaveTimer = 0;
    this.skillShotReady = true;
    this.tiltWarnings = 0;
    this.tilted = false;
    this.modeTag = 'GOLDEN HOUR';
    this.dmdHeadline = 'HOLD SPACE FOR S-U-N SKILL SHOT';
    this.dmdTimer = 4.0;
    this.highScores = loadChampionScores();
  }

  award(basePoints) {
    const modeBoost = this.wizardActive ? 3 : this.multiballActive ? 2 : 1;
    const total = Math.round(basePoints * this.multiplier * modeBoost);
    this.score += total;
    return total;
  }

  setHeadline(text, duration = 2.6) {
    this.dmdHeadline = text;
    this.dmdTimer = duration;
  }

  tickTimers(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }
    if (this.ballSaveTimer > 0) {
      this.ballSaveTimer = Math.max(0, this.ballSaveTimer - dt);
    }
    if (this.dmdTimer > 0) {
      this.dmdTimer = Math.max(0, this.dmdTimer - dt);
      if (this.dmdTimer === 0) {
        this.dmdHeadline = this.multiballActive
          ? 'HARBOR STORM MULTIBALL · SHOOT RAMPS!'
          : 'SHOOT RAMPS & LIGHTHOUSE BEACON';
      }
    }
  }
}

export function evaluatePlungerSkillShot(rules, rollover) {
  if (!rules.skillShotReady) return 0;
  rules.skillShotReady = false;
  const pts = rules.award(10000);
  rules.setHeadline(`SKILL SHOT [${rollover.letter}] +${pts.toLocaleString()}!`, 3.0);
  return pts;
}

export function advanceSunRollovers(rules, rollovers, direction = 0) {
  if (direction !== 0 && rollovers.length === 3) {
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
    return false;
  }
  if (rollovers.every((r) => r.lit)) {
    if (rules.multiplierIndex < MULTIPLIER_LADDER.length - 1) {
      rules.multiplierIndex += 1;
      rules.multiplier = MULTIPLIER_LADDER[rules.multiplierIndex];
    }
    rollovers.forEach((r) => (r.lit = false));
    return true;
  }
  return false;
}

export function advancePierDropTargets(rules, dropTargets, bank) {
  const bankSet = dropTargets.filter((t) => t.bank === bank);
  if (bankSet.every((t) => t.down)) {
    const pts = rules.award(8000);
    rules.setHeadline(`${bank.toUpperCase()} PIER CLEARED! KICKBACK LIT!`, 2.8);
    return { cleared: true, points: pts, bankSet };
  }
  return { cleared: false, points: 0, bankSet };
}

export function triggerHarborStormMultiball(rules, table) {
  rules.multiballActive = true;
  rules.lightingMode = 'storm';
  rules.modeTag = 'HARBOR STORM';
  rules.ballSaveTimer = 14.0;
  table.lighthouse.stormActive = true;
  rules.setHeadline('HARBOR FRENZY · 3-BALL MULTIBALL 2X!', 4.5);
}

export function triggerGrandLighthouseWizard(rules, table) {
  rules.wizardActive = true;
  rules.lightingMode = 'storm';
  rules.modeTag = 'WIZARD MODE';
  table.lighthouse.stormActive = true;
  rules.setHeadline('GRAND LIGHTHOUSE WIZARD MODE · 3X!', 4.5);
}

export function computeEndOfBallBonus(rules) {
  const rampBonus = rules.rampsCompleted * 2500;
  const spinBonus = rules.spinnersHit * 500;
  const total = (rampBonus + spinBonus) * rules.multiplier;
  return { rampBonus, spinBonus, multiplier: rules.multiplier, total };
}
