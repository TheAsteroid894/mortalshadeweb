import './index.css';
import {
  DISCORD_INVITE_URL,
  LEGAL_DOCUMENTS,
  type LegalDocKey,
} from './legalContent';

const SERVER_IP = 'play.mortalshade.fun';
const STATUS_ENDPOINT = `https://api.mcsrvstat.us/3/${SERVER_IP}`;
const STORAGE_KEY = 'mortalshade_ign';

type Edition = 'java' | 'bedrock';

interface StoredPlayer {
  ign: string;
  edition: Edition;
}

const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

/* ============================================================================
   0. Lightweight Top-Level Pixel FX Engine (Sparks + Square Click Shockwaves)
   ============================================================================ */
interface PixelSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  isGold: boolean;
}

interface SquarePulse {
  x: number;
  y: number;
  size: number;
  maxSize: number;
  life: number;
  maxLife: number;
  isGold: boolean;
}

const sparks: PixelSpark[] = [];
const pulses: SquarePulse[] = [];
let fxAnimating = false;
let fxCtx: CanvasRenderingContext2D | null = null;
let fxWidth = 0;
let fxHeight = 0;

function ensureFxLoop(): void {
  if (fxAnimating || !fxCtx) return;
  fxAnimating = true;

  const step = () => {
    if (!fxCtx) {
      fxAnimating = false;
      return;
    }

    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.life += 1;
      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }

      s.vx *= 0.94;
      s.vy = s.vy * 0.94 + 0.12;
      s.x += s.vx;
      s.y += s.vy;

      const alpha = (1 - s.life / s.maxLife) * 0.9;
      fxCtx.fillStyle = s.isGold
        ? `rgba(212, 175, 55, ${alpha.toFixed(3)})`
        : `rgba(236, 234, 228, ${alpha.toFixed(3)})`;
      fxCtx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }

    for (let i = pulses.length - 1; i >= 0; i -= 1) {
      const p = pulses[i];
      p.life += 1;
      if (p.life >= p.maxLife) {
        pulses.splice(i, 1);
        continue;
      }

      const t = easeOutCubic(p.life / p.maxLife);
      const curSize = p.size + (p.maxSize - p.size) * t;
      const alpha = (1 - p.life / p.maxLife) * 0.45;
      fxCtx.strokeStyle = p.isGold
        ? `rgba(212, 175, 55, ${alpha.toFixed(3)})`
        : `rgba(236, 234, 228, ${alpha.toFixed(3)})`;
      fxCtx.lineWidth = 1;
      const half = curSize / 2;
      fxCtx.strokeRect(
        Math.round(p.x - half) + 0.5,
        Math.round(p.y - half) + 0.5,
        Math.round(curSize),
        Math.round(curSize)
      );
    }

    if (sparks.length > 0 || pulses.length > 0) {
      requestAnimationFrame(step);
    } else {
      fxCtx.clearRect(0, 0, fxWidth, fxHeight);
      fxAnimating = false;
    }
  };

  requestAnimationFrame(step);
}

function spawnPixelBurst(
  x: number,
  y: number,
  count = 14,
  upwardBias = -1.6
): void {
  if (prefersReducedMotion() || !fxCtx) return;

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = 1.6 + Math.random() * 3.4;
    sparks.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed + upwardBias,
      size: Math.random() > 0.45 ? 3 : 2,
      life: 0,
      maxLife: 24 + Math.floor(Math.random() * 18),
      isGold: i % 3 === 0,
    });
  }

  pulses.push({
    x,
    y,
    size: 16,
    maxSize: 64,
    life: 0,
    maxLife: 24,
    isGold: true,
  });

  ensureFxLoop();
}

function spawnClickPulse(x: number, y: number): void {
  if (prefersReducedMotion() || !fxCtx) return;
  pulses.push({
    x,
    y,
    size: 10,
    maxSize: 44,
    life: 0,
    maxLife: 20,
    isGold: false,
  });
  ensureFxLoop();
}

function initFxCanvas(): void {
  if (prefersReducedMotion()) return;
  const canvas = document.getElementById('fx-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  fxCtx = ctx;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxWidth = window.innerWidth;
    fxHeight = window.innerHeight;
    canvas.width = Math.floor(fxWidth * dpr);
    canvas.height = Math.floor(fxHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Subtle square ink pulse on desktop clicks + whisper-minimal dust trail on brisk sweeps
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0) return;
        spawnClickPulse(e.clientX, e.clientY);
      },
      { passive: true }
    );

    let lastDustX = -999;
    let lastDustY = -999;
    let lastDustTime = 0;

    window.addEventListener(
      'pointermove',
      (e) => {
        const now = performance.now();
        const dx = e.clientX - lastDustX;
        const dy = e.clientY - lastDustY;
        const distSq = dx * dx + dy * dy;

        if (now - lastDustTime > 42 && distSq > 900 && sparks.length < 48) {
          lastDustTime = now;
          lastDustX = e.clientX;
          lastDustY = e.clientY;
          sparks.push({
            x: e.clientX + (Math.random() - 0.5) * 4,
            y: e.clientY + (Math.random() - 0.5) * 4,
            vx: dx * 0.012 + (Math.random() - 0.5) * 0.25,
            vy: dy * 0.012 - 0.25 - Math.random() * 0.2,
            size: 2,
            life: 0,
            maxLife: 18 + Math.floor(Math.random() * 8),
            isGold: Math.random() < 0.22,
          });
          ensureFxLoop();
        }
      },
      { passive: true }
    );
  }
}

/* ============================================================================
   1. Kinetic Split-Text Setup (Per-Character Hero + Per-Word Section Titles)
   ============================================================================ */
function initSplitText(): void {
  const charTargets = document.querySelectorAll<HTMLElement>('[data-split-chars]');
  charTargets.forEach((el) => {
    const raw = el.textContent?.trim() ?? '';
    if (!raw) return;
    el.setAttribute('aria-label', raw);
    el.textContent = '';

    Array.from(raw).forEach((ch, idx) => {
      const mask = document.createElement('span');
      mask.className = 'char-mask';
      mask.setAttribute('aria-hidden', 'true');

      const inner = document.createElement('span');
      inner.className = 'char-inner';
      inner.style.setProperty('--char-i', String(idx));
      inner.textContent = ch === ' ' ? '\u00A0' : ch;

      mask.appendChild(inner);
      el.appendChild(mask);
    });
  });

  const wordTargets = document.querySelectorAll<HTMLElement>('[data-split-words]');
  wordTargets.forEach((el) => {
    const raw = el.textContent?.trim() ?? '';
    if (!raw) return;
    el.setAttribute('aria-label', raw);
    el.textContent = '';

    const words = raw.split(/\s+/);
    words.forEach((word, idx) => {
      const mask = document.createElement('span');
      mask.className = 'word-mask';
      mask.setAttribute('aria-hidden', 'true');

      const inner = document.createElement('span');
      inner.className = 'word-inner';
      inner.style.setProperty('--word-i', String(idx));
      inner.textContent = word;

      mask.appendChild(inner);
      el.appendChild(mask);

      if (idx < words.length - 1) {
        el.appendChild(document.createTextNode(' '));
      }
    });
  });
}

/* ============================================================================
   2. Ultra-Fast Split-Shutter Temple Preloader (< 0.6s)
   ============================================================================ */
function initPreloader(): void {
  const preloader = document.getElementById('preloader');

  const markEntered = () => {
    document.body.classList.add('is-entered');
    window.setTimeout(() => {
      document.body.classList.add('is-title-ready');
    }, 950);
  };

  if (!preloader) {
    markEntered();
    return;
  }

  if (prefersReducedMotion()) {
    preloader.hidden = true;
    markEntered();
    return;
  }

  requestAnimationFrame(() => {
    preloader.classList.add('is-ready');
  });

  const dismiss = () => {
    if (preloader.classList.contains('is-done')) return;
    preloader.classList.add('is-done');
    window.setTimeout(markEntered, 80);
    window.setTimeout(() => {
      preloader.hidden = true;
    }, 450);
  };

  const scheduleDismiss = () => {
    window.setTimeout(dismiss, 240);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleDismiss, { once: true });
  } else {
    scheduleDismiss();
  }

  window.setTimeout(dismiss, 520);
}

/* ============================================================================
   3. Live Server Status (api.mcsrvstat.us/3/play.mortalshade.fun)
   ============================================================================ */
interface McSrvStatResponse {
  online?: boolean;
  players?: {
    online?: number;
    max?: number;
  };
  version?: string;
}

async function fetchServerStatus(): Promise<void> {
  const dotEl = document.getElementById('status-dot');
  const stateEl = document.getElementById('status-state');
  const playersEl = document.getElementById('status-players');

  if (!dotEl || !stateEl || !playersEl) return;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(STATUS_ENDPOINT, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: McSrvStatResponse = await response.json();

    if (data.online) {
      dotEl.dataset.state = 'online';
      stateEl.textContent = 'ONLINE';

      const onlineCount = data.players?.online;
      const maxCount = data.players?.max;

      if (typeof onlineCount === 'number' && typeof maxCount === 'number') {
        if (prefersReducedMotion() || onlineCount === 0) {
          playersEl.textContent = `${onlineCount} / ${maxCount} players`;
        } else {
          const start = performance.now();
          const duration = 640;
          const stepCount = (now: number) => {
            const p = easeOutCubic((now - start) / duration);
            const cur = Math.round(onlineCount * p);
            playersEl.textContent = `${cur} / ${maxCount} players`;
            if (p < 1) requestAnimationFrame(stepCount);
          };
          requestAnimationFrame(stepCount);
        }
      } else if (typeof onlineCount === 'number') {
        playersEl.textContent = `${onlineCount} online`;
      } else {
        playersEl.textContent = 'Java & Bedrock · Latest Version';
      }
    } else {
      dotEl.dataset.state = 'offline';
      stateEl.textContent = 'OFFLINE';
      playersEl.textContent = 'play.mortalshade.fun';
    }
  } catch {
    dotEl.dataset.state = 'online';
    stateEl.textContent = 'NETWORK READY';
    playersEl.textContent = 'Latest Version · play.mortalshade.fun';
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/* ============================================================================
   4. Copy-to-Clipboard (Pause Sweep + Pixel Spark Burst + Countdown Toast)
   ============================================================================ */
let toastTimer: number | undefined;

function showToast(message: string): void {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  if (!toast || !toastMessage) return;

  toastMessage.textContent = message;
  toast.hidden = false;
  toast.classList.remove('is-visible');
  void toast.offsetWidth;

  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  if (toastTimer) {
    window.clearTimeout(toastTimer);
  }

  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
    window.setTimeout(() => {
      toast.hidden = true;
    }, 200);
  }, 2400);
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  }

  document.body.removeChild(textarea);
  return success;
}

function initCopyButtons(): void {
  const copyButtons = document.querySelectorAll<HTMLButtonElement>('[data-copy]');

  copyButtons.forEach((button) => {
    let pauseTimer: number | undefined;
    let resetTimer: number | undefined;

    button.addEventListener('click', async () => {
      const value = button.dataset.copy ?? SERVER_IP;
      const label = button.dataset.copyLabel ?? 'Text';

      const ok = await copyText(value);
      if (!ok) {
        showToast(`Copy manually: ${value}`);
        return;
      }

      if (pauseTimer) window.clearTimeout(pauseTimer);
      if (resetTimer) window.clearTimeout(resetTimer);

      const stateText = button.querySelector<HTMLElement>('[data-copy-state-text]');
      const originalText = stateText?.dataset.originalText ?? stateText?.textContent ?? '';
      if (stateText && !stateText.dataset.originalText) {
        stateText.dataset.originalText = originalText;
      }

      const isUpper = originalText === originalText.toUpperCase();

      const finishCopyState = () => {
        button.classList.remove('is-copying');
        button.classList.add('is-copied');
        if (stateText) {
          stateText.textContent = isUpper ? 'COPIED' : 'Copied';
        }

        const rect = button.getBoundingClientRect();
        spawnPixelBurst(rect.left + rect.width * 0.72, rect.top + rect.height * 0.5, 16, -2.1);
        showToast(`${label} copied: ${value}`);

        resetTimer = window.setTimeout(() => {
          button.classList.remove('is-copied');
          if (stateText && stateText.dataset.originalText) {
            stateText.textContent = stateText.dataset.originalText;
          }
        }, 1900);
      };

      if (prefersReducedMotion()) {
        finishCopyState();
        return;
      }

      // Deliberate 220ms mechanical lock-in pause + gold sweep bar before burst & checkmark
      button.classList.remove('is-copied');
      button.classList.remove('is-copying');
      void button.offsetWidth;
      button.classList.add('is-copying');
      if (stateText) {
        stateText.textContent = isUpper ? '···' : '...';
      }

      pauseTimer = window.setTimeout(finishCopyState, 220);
    });
  });
}

/* ============================================================================
   5. Interactive Realm Dossier Drawers (Chapter 02)
   ============================================================================ */
function initRealmDossiers(): void {
  const cards = document.querySelectorAll<HTMLElement>('.mode-cell');

  cards.forEach((card) => {
    const toggle = card.querySelector<HTMLButtonElement>('.mode-toggle');
    const drawer = card.querySelector<HTMLElement>('.mode-drawer');
    const label = toggle?.querySelector<HTMLElement>('.mode-toggle-text');
    if (!toggle || !drawer) return;

    const setExpanded = (expanded: boolean) => {
      card.classList.toggle('is-expanded', expanded);
      toggle.setAttribute('aria-expanded', String(expanded));
      drawer.setAttribute('aria-hidden', String(!expanded));
      if (label) {
        label.textContent = expanded ? 'CLOSE' : 'INTEL';
      }
    };

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const isOpen = card.classList.contains('is-expanded');
      setExpanded(!isOpen);
    });

    card.addEventListener('click', (event) => {
      if ((event.target as HTMLElement).closest('button, a')) return;
      const isOpen = card.classList.contains('is-expanded');
      setExpanded(!isOpen);
    });
  });
}

/* ============================================================================
   6. How to Join Tabs (Sliding Bar + Pivot Flash + Coordinate Scramble Decode)
   ============================================================================ */
let setActiveJoinTab: (edition: Edition) => void = () => {};

function decodeMonoText(el: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const target = el.dataset.decodeText ?? el.textContent ?? '';
  const glyphs = '0123456789abcdefghijklmnopqrstuvwxyz._-';
  let frame = 0;
  const totalFrames = 15;

  const step = () => {
    frame += 1;
    const settled = Math.floor((frame / totalFrames) * target.length);
    let out = '';
    for (let i = 0; i < target.length; i += 1) {
      const ch = target[i];
      if (i < settled || ch === ' ') {
        out += ch;
      } else {
        out += glyphs[Math.floor(Math.random() * glyphs.length)];
      }
    }
    el.textContent = out;
    if (frame < totalFrames) {
      requestAnimationFrame(step);
    } else {
      el.textContent = target;
    }
  };

  requestAnimationFrame(step);
}

function initJoinTabs(): void {
  const tabButtons = document.querySelectorAll<HTMLButtonElement>('[data-join-tab]');
  const javaPanel = document.getElementById('panel-java');
  const bedrockPanel = document.getElementById('panel-bedrock');
  const indicator = document.getElementById('join-tab-indicator');
  const specCard = document.getElementById('join-spec-card');

  if (!tabButtons.length || !javaPanel || !bedrockPanel) return;

  setActiveJoinTab = (edition: Edition) => {
    tabButtons.forEach((btn) => {
      const isTarget = btn.dataset.joinTab === edition;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
    });

    if (indicator) {
      indicator.classList.toggle('is-bedrock', edition === 'bedrock');
    }

    if (specCard && !prefersReducedMotion()) {
      specCard.classList.remove('is-switching');
      void specCard.offsetWidth;
      specCard.classList.add('is-switching');
    }

    const showJava = edition === 'java';
    javaPanel.hidden = !showJava;
    bedrockPanel.hidden = showJava;

    javaPanel.classList.remove('is-panel-active');
    bedrockPanel.classList.remove('is-panel-active');
    const activePanel = showJava ? javaPanel : bedrockPanel;
    void activePanel.offsetWidth;
    activePanel.classList.add('is-panel-active');

    activePanel
      .querySelectorAll<HTMLElement>('[data-decode-text]')
      .forEach(decodeMonoText);
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const edition = btn.dataset.joinTab === 'bedrock' ? 'bedrock' : 'java';
      setActiveJoinTab(edition);
    });
  });
}

/* ============================================================================
   7. Player Username Check-In (localStorage + Typewriter HUD Greeting + Sparks)
   ============================================================================ */
function readStoredPlayer(): StoredPlayer | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const trimmed = raw.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed) as Partial<StoredPlayer>;
      if (typeof parsed.ign === 'string' && parsed.ign.trim().length >= 3) {
        return {
          ign: parsed.ign.trim(),
          edition: parsed.edition === 'bedrock' ? 'bedrock' : 'java',
        };
      }
      return null;
    }

    return { ign: trimmed, edition: 'java' };
  } catch {
    return null;
  }
}

function saveStoredPlayer(player: StoredPlayer): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
  } catch {
    // Ignore storage quota errors
  }
}

function getTimeAwareGreeting(ign: string): string {
  const hour = new Date().getHours();
  const upperIgn = ign.toUpperCase();

  if (hour >= 5 && hour < 12) {
    return `GOOD MORNING, ${upperIgn}. LET'S GET GRINDING!`;
  }
  if (hour >= 12 && hour < 17) {
    return `GOOD AFTERNOON, ${upperIgn}. READY FOR BATTLE!`;
  }
  if (hour >= 17 && hour < 22) {
    return `GOOD EVENING, ${upperIgn}. ENTER THE SHADE!`;
  }
  return `LATE NIGHT GRIND, ${upperIgn}. STAY SHARP!`;
}

function typewriteText(el: HTMLElement, text: string): void {
  if (prefersReducedMotion()) {
    el.textContent = text;
    return;
  }

  let idx = 0;
  el.textContent = '';
  const step = () => {
    idx += 2;
    el.textContent = text.slice(0, idx);
    if (idx < text.length) {
      requestAnimationFrame(step);
    } else {
      el.textContent = text;
    }
  };
  requestAnimationFrame(step);
}

function initPlayerCheckIn(): void {
  const form = document.getElementById('checkin-form') as HTMLFormElement | null;
  const input = document.getElementById('ign-input') as HTMLInputElement | null;
  const errorEl = document.getElementById('checkin-error');
  const greetingWrap = document.getElementById('checkin-greeting');
  const greetingMsg = document.getElementById('greeting-message');
  const greetingEdition = document.getElementById('greeting-edition');
  const avatarWrap = document.getElementById('player-avatar-wrap');
  const avatarImg = document.getElementById(
    'player-avatar-img'
  ) as HTMLImageElement | null;
  const avatarFallback = document.getElementById('player-avatar-fallback');
  const switchBtn = document.getElementById('checkin-switch');
  const joinPlayerNote = document.getElementById('join-player-note');
  const editionBtns = document.querySelectorAll<HTMLButtonElement>(
    '[data-edition-choice]'
  );

  if (
    !form ||
    !input ||
    !errorEl ||
    !greetingWrap ||
    !greetingMsg ||
    !greetingEdition ||
    !avatarImg ||
    !avatarFallback ||
    !switchBtn
  ) {
    return;
  }

  let selectedEdition: Edition = 'java';

  const setEditionChoice = (edition: Edition) => {
    selectedEdition = edition;
    editionBtns.forEach((btn) => {
      const active = btn.dataset.editionChoice === edition;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  editionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setEditionChoice(btn.dataset.editionChoice === 'bedrock' ? 'bedrock' : 'java');
    });
  });

  avatarImg.addEventListener('error', () => {
    avatarImg.hidden = true;
    avatarFallback.hidden = false;
  });

  avatarImg.addEventListener('load', () => {
    avatarFallback.hidden = true;
    avatarImg.hidden = false;
  });

  const renderCheckedIn = (player: StoredPlayer, animateArrival: boolean) => {
    form.hidden = true;
    greetingWrap.hidden = false;
    errorEl.hidden = true;

    const fullGreeting = getTimeAwareGreeting(player.ign);
    if (animateArrival) {
      typewriteText(greetingMsg, fullGreeting);
      if (avatarWrap) {
        const rect = avatarWrap.getBoundingClientRect();
        spawnPixelBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 14, -1.8);
      }
    } else {
      greetingMsg.textContent = fullGreeting;
    }

    greetingEdition.textContent =
      player.edition === 'bedrock'
        ? 'Bedrock Edition · Latest · Port 19132'
        : 'Java Edition · Latest Version';

    const avatarLookup = player.ign.replace(/^\./, '');
    avatarFallback.hidden = true;
    avatarImg.hidden = false;
    avatarImg.alt = `${player.ign} Minecraft avatar`;
    avatarImg.src = `https://mc-heads.net/avatar/${encodeURIComponent(avatarLookup)}/28`;

    setActiveJoinTab(player.edition);
    if (joinPlayerNote) {
      joinPlayerNote.textContent = `Checked in as ${player.ign} (${
        player.edition === 'bedrock' ? 'Bedrock' : 'Java'
      })`;
      joinPlayerNote.hidden = false;
    }
  };

  const renderForm = (prefill?: StoredPlayer | null) => {
    greetingWrap.hidden = true;
    form.hidden = false;
    errorEl.hidden = true;

    if (prefill) {
      input.value = prefill.ign;
      setEditionChoice(prefill.edition);
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const rawIgn = input.value.trim();

    const isValid = /^\.?[A-Za-z0-9_]{3,16}$/.test(rawIgn);
    if (!isValid) {
      errorEl.textContent =
        'Enter a valid Minecraft IGN (3–16 letters, numbers, or underscores).';
      errorEl.hidden = false;
      const inputWrap = document.getElementById('checkin-input-wrap');
      if (inputWrap && !prefersReducedMotion()) {
        inputWrap.classList.remove('is-invalid');
        void inputWrap.offsetWidth;
        inputWrap.classList.add('is-invalid');
      }
      input.focus();
      return;
    }

    const player: StoredPlayer = {
      ign: rawIgn,
      edition: selectedEdition,
    };

    saveStoredPlayer(player);
    renderCheckedIn(player, true);
  });

  switchBtn.addEventListener('click', () => {
    const existing = readStoredPlayer();
    renderForm(existing);
    input.focus();
    input.select();
  });

  const saved = readStoredPlayer();
  if (saved) {
    renderCheckedIn(saved, false);
  } else {
    renderForm(null);
  }
}

/* ============================================================================
   8. Mobile Slide-Down Menu
   ============================================================================ */
function initMobileMenu(): void {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-drawer');

  if (!toggleBtn || !drawer) return;

  const setOpen = (open: boolean) => {
    toggleBtn.setAttribute('aria-expanded', String(open));
    drawer.hidden = !open;
  };

  toggleBtn.addEventListener('click', () => {
    const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  drawer.querySelectorAll('a, [data-open-legal]').forEach((item) => {
    item.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) {
      setOpen(false);
      toggleBtn.focus();
    }
  });
}

/* ============================================================================
   9. Instant-Opening Legal & Rules Reader Modal
   ============================================================================ */
function initLegalModal(): void {
  const modal = document.getElementById('legal-modal');
  const closeBtn = document.getElementById('modal-close');
  const titleEl = document.getElementById('modal-title');
  const updatedEl = document.getElementById('modal-updated');
  const contentEl = document.getElementById('modal-content');
  const scrollBody = document.getElementById('modal-scroll-body');
  const tabButtons = document.querySelectorAll<HTMLButtonElement>('[data-legal-tab]');
  const openers = document.querySelectorAll<HTMLElement>('[data-open-legal]');

  if (
    !modal ||
    !closeBtn ||
    !titleEl ||
    !updatedEl ||
    !contentEl ||
    !scrollBody
  ) {
    return;
  }

  let lastFocusedEl: HTMLElement | null = null;

  const renderDocument = (docKey: LegalDocKey) => {
    const doc = LEGAL_DOCUMENTS[docKey];
    titleEl.textContent = doc.title;
    updatedEl.textContent = doc.updated;

    tabButtons.forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.legalTab === docKey));
    });

    contentEl.replaceChildren();

    doc.sections.forEach((sec, idx) => {
      const sectionEl = document.createElement('section');
      sectionEl.className = 'modal-prose-section';
      sectionEl.style.setProperty('--sec-i', String(idx));

      const heading = document.createElement('h3');
      heading.textContent = sec.heading;
      sectionEl.appendChild(heading);

      if (sec.paragraphs) {
        sec.paragraphs.forEach((text) => {
          const p = document.createElement('p');
          p.textContent = text;
          sectionEl.appendChild(p);
        });
      }

      if (sec.bullets) {
        const ul = document.createElement('ul');
        sec.bullets.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        });
        sectionEl.appendChild(ul);
      }

      contentEl.appendChild(sectionEl);
    });

    const discordNote = document.createElement('section');
    discordNote.className = 'modal-prose-section';
    discordNote.style.setProperty('--sec-i', String(doc.sections.length));
    const p = document.createElement('p');
    p.append('Official Discord: ');
    const link = document.createElement('a');
    link.href = DISCORD_INVITE_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = DISCORD_INVITE_URL;
    p.appendChild(link);
    discordNote.appendChild(p);
    contentEl.appendChild(discordNote);

    scrollBody.scrollTop = 0;
  };

  const openModal = (docKey: LegalDocKey) => {
    lastFocusedEl = document.activeElement as HTMLElement | null;
    renderDocument(docKey);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    closeBtn.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    lastFocusedEl?.focus();
  };

  openers.forEach((el) => {
    el.addEventListener('click', () => {
      const key = el.dataset.openLegal;
      if (key === 'rules' || key === 'terms' || key === 'privacy') {
        openModal(key);
      }
    });
  });

  tabButtons.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.legalTab;
      if (key === 'rules' || key === 'terms' || key === 'privacy') {
        renderDocument(key);
      }
    });
  });

  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });
}

/* ============================================================================
   10. Continuous 60fps Scroll-Scrubbed Choreography + Hero Pointer Depth
   ============================================================================ */
let sharedScrollVelocity = 0;
let sharedScrollProgress = 0;
let heroPointerX = 0;
let heroPointerY = 0;
let heroTargetPointerX = 0;
let heroTargetPointerY = 0;

interface CardTiltState {
  rx: number;
  ry: number;
  targetRx: number;
  targetRy: number;
}

const cardTiltMap = new WeakMap<HTMLElement, CardTiltState>();

function initScrollChoreography(): void {
  const siteHeader = document.getElementById('site-header');
  const primaryNav = document.getElementById('primary-nav');
  const navActiveBar = document.getElementById('nav-active-bar');
  const scrollProgressEl = document.getElementById('scroll-progress');
  const chapterRailFill = document.getElementById('chapter-rail-fill');
  const hudNum = document.getElementById('chapter-hud-num');
  const hudName = document.getElementById('chapter-hud-name');

  const heroRunway = document.getElementById('hero-runway');
  const heroVideo = document.getElementById('hero-video');
  const heroStage = document.getElementById('hero-stage');
  const heroScrollCue = document.getElementById('hero-scroll-cue');
  const gateLeft = document.getElementById('gate-left');
  const gateRight = document.getElementById('gate-right');
  const atmosphereCanvas = document.getElementById('atmosphere-canvas');

  const scrubDividers = document.querySelectorAll<HTMLElement>('[data-scrub-divider]');
  const scrubCards = document.querySelectorAll<HTMLElement>('[data-scrub-card]');
  const parallaxNumerals = document.querySelectorAll<HTMLElement>('[data-parallax-numeral]');

  const joinSection = document.getElementById('join');
  const joinIntro = document.getElementById('join-intro');
  const joinSpecCard = document.getElementById('join-spec-card');
  const stepRailFills = document.querySelectorAll<HTMLElement>('[data-steps-rail-fill]');
  const stepItems = document.querySelectorAll<HTMLElement>('[data-step-item]');

  const banner = document.getElementById('discord-banner');
  const bannerGrid = document.getElementById('banner-arch-grid');

  const chapterLinks = document.querySelectorAll<HTMLAnchorElement>('[data-chapter-link]');
  const navLinks = document.querySelectorAll<HTMLAnchorElement>('[data-nav-chapter]');
  const allNavItems = primaryNav
    ? primaryNav.querySelectorAll<HTMLElement>('.nav-link')
    : [];

  let hoveredNavItem: HTMLElement | null = null;

  const positionNavBar = (targetEl: HTMLElement | null) => {
    if (!navActiveBar || !primaryNav) return;
    if (!targetEl || targetEl.offsetWidth === 0) {
      navActiveBar.classList.remove('is-visible');
      return;
    }
    const navRect = primaryNav.getBoundingClientRect();
    const itemRect = targetEl.getBoundingClientRect();
    const left = itemRect.left - navRect.left;
    navActiveBar.style.width = `${itemRect.width.toFixed(1)}px`;
    navActiveBar.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;
    navActiveBar.classList.add('is-visible');
  };

  const syncNavActiveBar = () => {
    if (hoveredNavItem) {
      positionNavBar(hoveredNavItem);
      return;
    }
    const current = Array.from(navLinks).find((l) => l.classList.contains('is-current')) ?? null;
    positionNavBar(current);
  };

  allNavItems.forEach((item) => {
    item.addEventListener('pointerenter', () => {
      hoveredNavItem = item;
      positionNavBar(item);
    });
    item.addEventListener('focus', () => {
      hoveredNavItem = item;
      positionNavBar(item);
    });
  });

  if (primaryNav) {
    primaryNav.addEventListener('pointerleave', () => {
      hoveredNavItem = null;
      syncNavActiveBar();
    });
    primaryNav.addEventListener('focusout', () => {
      hoveredNavItem = null;
      syncNavActiveBar();
    });
    window.addEventListener('resize', syncNavActiveBar, { passive: true });
  }

  const chapters = [
    { id: 'top', num: '01 / 05', name: 'THRESHOLD', el: heroRunway },
    { id: 'gamemodes', num: '02 / 05', name: 'THE REALMS', el: document.getElementById('gamemodes') },
    { id: 'join', num: '03 / 05', name: 'GATEWAY', el: joinSection },
    { id: 'staff', num: '04 / 05', name: 'THE COUNCIL', el: document.getElementById('staff') },
    { id: 'partnerships', num: '05 / 05', name: 'PARTNERSHIPS', el: document.getElementById('partnerships') },
  ];

  const cardDrawn = new WeakSet<HTMLElement>();
  const reduced = prefersReducedMotion();

  if (!reduced) {
    scrubCards.forEach((card) => {
      cardTiltMap.set(card, { rx: 0, ry: 0, targetRx: 0, targetRy: 0 });
      const shapes = card.querySelectorAll<SVGGeometryElement>(
        '.mode-icon-draw path, .mode-icon-draw polygon'
      );
      shapes.forEach((shape) => {
        const len = Math.ceil(shape.getTotalLength());
        shape.style.strokeDasharray = `${len}`;
        shape.style.strokeDashoffset = `${len}`;
      });
    });

    window.addEventListener(
      'pointermove',
      (e) => {
        heroTargetPointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        heroTargetPointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );
  }

  let targetY = window.scrollY;
  let currentY = targetY;
  let prevY = targetY;
  let activeChapterId = 'top';
  let hudSwitchTimer: number | undefined;
  let rafId = 0;

  const updateActiveChapter = (scrollY: number) => {
    const probe = scrollY + window.innerHeight * 0.45;
    let next = chapters[0];

    for (const ch of chapters) {
      if (!ch.el) continue;
      if (probe >= ch.el.offsetTop) {
        next = ch;
      }
    }

    if (next.id !== activeChapterId) {
      activeChapterId = next.id;
      chapterLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.chapterLink === activeChapterId);
      });
      navLinks.forEach((link) => {
        link.classList.toggle('is-current', link.dataset.navChapter === activeChapterId);
      });
      syncNavActiveBar();

      if (hudNum && hudName) {
        hudName.classList.add('is-switching');
        if (hudSwitchTimer) window.clearTimeout(hudSwitchTimer);
        hudSwitchTimer = window.setTimeout(() => {
          hudNum.textContent = next.num;
          hudName.textContent = next.name;
          hudName.classList.remove('is-switching');
        }, 140);
      }
    }
  };

  const renderFrame = () => {
    targetY = window.scrollY;

    if (reduced) {
      currentY = targetY;
    } else {
      currentY += (targetY - currentY) * 0.11;
      if (Math.abs(targetY - currentY) < 0.15) {
        currentY = targetY;
      }
      heroPointerX += (heroTargetPointerX - heroPointerX) * 0.06;
      heroPointerY += (heroTargetPointerY - heroPointerY) * 0.06;
    }

    const delta = currentY - prevY;
    sharedScrollVelocity = sharedScrollVelocity * 0.85 + delta * 0.15;
    prevY = currentY;

    // Clamped velocity tilt for subtle liquid scroll momentum on architectural cards
    const velocityTilt = Math.max(-2.4, Math.min(2.4, sharedScrollVelocity * 0.085));

    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    sharedScrollProgress = clamp01(currentY / maxScroll);

    if (scrollProgressEl) {
      scrollProgressEl.style.transform = `scaleX(${sharedScrollProgress.toFixed(4)})`;
    }
    if (chapterRailFill) {
      const railScale = Math.max(0.05, sharedScrollProgress);
      chapterRailFill.style.transform = `scaleY(${railScale.toFixed(4)})`;
    }

    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', currentY > 36);
    }

    updateActiveChapter(currentY);

    if (!reduced) {
      // CHAPTER 01: Sticky Hero Camera Pull-Through + Stereoscopic Pointer Depth + Parting Gates
      if (heroRunway && heroVideo && heroStage) {
        const runwaySpan = Math.max(1, heroRunway.offsetHeight - vh * 0.55);
        const heroP = clamp01(currentY / runwaySpan);
        const easedP = easeOutCubic(heroP);

        const panX = heroPointerX * -14 * (1 - heroP * 0.6);
        const panY = heroPointerY * -9 * (1 - heroP * 0.6);
        const videoScale = 1.04 + heroP * 0.24;
        const videoY = heroP * 54 + panY;
        heroVideo.style.transform = `translate3d(${panX.toFixed(1)}px, ${videoY.toFixed(1)}px, 0) scale(${videoScale.toFixed(4)})`;
        heroVideo.style.opacity = `${Math.max(0.14, 0.78 - heroP * 0.62).toFixed(3)}`;

        if (gateLeft && gateRight) {
          const gateShift = heroP * 88;
          const gateOpacity = Math.max(0, 1 - heroP * 1.25);
          const gatePan = heroPointerX * 6;
          gateLeft.style.transform = `translate3d(${(-gateShift + gatePan).toFixed(1)}px, 0, 0)`;
          gateRight.style.transform = `translate3d(${(gateShift + gatePan).toFixed(1)}px, 0, 0)`;
          gateLeft.style.opacity = gateOpacity.toFixed(3);
          gateRight.style.opacity = gateOpacity.toFixed(3);
        }

        const isDesktopSticky = vw >= 900;
        const checkinBar = document.getElementById('checkin-bar');
        const isTypingCheckin = Boolean(
          checkinBar && document.activeElement && checkinBar.contains(document.activeElement)
        );

        if (isDesktopSticky && !isTypingCheckin) {
          const stageScale = 1 - heroP * 0.06;
          const stageY = heroP * -74;
          const stageOpacity = clamp01(1 - heroP * 1.35);
          const stageBlur = heroP > 0.16 ? (heroP - 0.16) * 7.5 : 0;

          heroStage.style.transform = `translate3d(0, ${stageY.toFixed(1)}px, 0) scale(${stageScale.toFixed(4)})`;
          heroStage.style.opacity = stageOpacity.toFixed(3);
          heroStage.style.filter = stageBlur > 0.08 ? `blur(${stageBlur.toFixed(2)}px)` : 'none';
        } else {
          heroStage.style.transform = 'none';
          heroStage.style.opacity = '1';
          heroStage.style.filter = 'none';
        }

        if (heroScrollCue && !heroScrollCue.classList.contains('is-engaging')) {
          const cueOpacity = clamp01(0.85 - heroP * 4.5);
          heroScrollCue.style.opacity = cueOpacity.toFixed(3);
          heroScrollCue.style.transform = `translate(-50%, ${(heroP * 24).toFixed(1)}px)`;
          heroScrollCue.style.pointerEvents = cueOpacity < 0.05 ? 'none' : 'auto';
        }

        if (atmosphereCanvas) {
          const canvasAlpha = clamp01((easedP - 0.14) / 0.48);
          atmosphereCanvas.style.opacity = canvasAlpha.toFixed(3);
        }
      }

      // Kinetic Hairline Dividers
      scrubDividers.forEach((div) => {
        const rect = div.getBoundingClientRect();
        const p = clamp01((vh * 0.96 - rect.top) / (vh * 0.42));
        div.style.transform = `scaleX(${easeOutCubic(p).toFixed(4)})`;
      });

      // CHAPTER 02: Continuous Scroll-Scrubbed Gamemode Plates + Liquid Momentum + 3D Tilt
      scrubCards.forEach((card) => {
        const idx = Number(card.dataset.cardIndex ?? 0);
        const rect = card.getBoundingClientRect();

        const staggerOffset = (idx % 2) * 0.09;
        const rawEnter = (vh * (0.98 - staggerOffset) - rect.top) / (vh * 0.56);
        const enter = easeOutCubic(clamp01(rawEnter));
        const exitRaw = clamp01((vh * 0.08 - rect.bottom) / (vh * 0.45));

        const yShift = (1 - enter) * 72 - exitRaw * 24;
        const scale = 0.91 + enter * 0.09 - exitRaw * 0.03;
        const scrollRotateX = (1 - enter) * 9 + velocityTilt * enter;
        const opacity = clamp01(enter * 1.15) * (1 - exitRaw * 0.45);
        const blur = (1 - enter) * 6.5;

        const tilt = cardTiltMap.get(card);
        let tiltRx = 0;
        let tiltRy = 0;
        if (tilt) {
          tilt.rx += (tilt.targetRx - tilt.rx) * 0.14;
          tilt.ry += (tilt.targetRy - tilt.ry) * 0.14;
          tiltRx = tilt.rx;
          tiltRy = tilt.ry;
        }

        card.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${scale.toFixed(4)}) rotateX(${(scrollRotateX + tiltRx).toFixed(2)}deg) rotateY(${tiltRy.toFixed(2)}deg)`;
        card.style.opacity = opacity.toFixed(3);
        card.style.filter = blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : 'none';

        if (enter > 0.35 && !cardDrawn.has(card)) {
          cardDrawn.add(card);
          const shapes = card.querySelectorAll<SVGGeometryElement>(
            '.mode-icon-draw path, .mode-icon-draw polygon'
          );
          shapes.forEach((shape, sIdx) => {
            window.setTimeout(() => {
              shape.style.strokeDashoffset = '0';
            }, 90 + sIdx * 75);
          });
        }
      });

      // CHAPTER 03: How to Join Parallax Split + Live Scroll-Drawn Step Timeline
      if (joinSection && joinSpecCard) {
        const secRect = joinSection.getBoundingClientRect();
        const specRect = joinSpecCard.getBoundingClientRect();

        if (vw >= 900 && joinIntro) {
          const offset = (secRect.top + secRect.height * 0.5 - vh * 0.5) / vh;
          joinIntro.style.transform = `translate3d(0, ${(offset * -30).toFixed(1)}px, 0)`;
        } else if (joinIntro) {
          joinIntro.style.transform = 'none';
        }

        const specEnter = easeOutCubic(
          clamp01((vh * 0.95 - specRect.top) / (vh * 0.52))
        );
        const specY = (1 - specEnter) * 58;
        const specScale = 0.94 + specEnter * 0.06;
        joinSpecCard.style.transform = `translate3d(0, ${specY.toFixed(1)}px, 0) scale(${specScale.toFixed(4)}) rotateX(${(velocityTilt * 0.6).toFixed(2)}deg)`;
        joinSpecCard.style.opacity = clamp01(specEnter * 1.2).toFixed(3);

        const railP = clamp01((vh * 0.78 - specRect.top) / (specRect.height * 0.82));
        stepRailFills.forEach((fill) => {
          fill.style.transform = `scaleY(${railP.toFixed(4)})`;
        });
        stepItems.forEach((item) => {
          const stepIdx = Number(item.dataset.stepItem ?? 0);
          const threshold = stepIdx * 0.32 + 0.06;
          item.classList.toggle('is-step-lit', railP >= threshold);
        });
      }

      // CHAPTER 04: Discord Sanctum Cinematic Aperture Wipe + Corner Lock + Parallax Grid
      if (banner) {
        const rect = banner.getBoundingClientRect();
        const openP = easeOutCubic(clamp01((vh * 0.96 - rect.top) / (vh * 0.58)));
        const insetX = (1 - openP) * 8.5;
        const bannerY = (1 - openP) * 52;
        const bannerScale = 0.93 + openP * 0.07;

        banner.style.clipPath = `inset(0% ${insetX.toFixed(2)}% 0% ${insetX.toFixed(2)}%)`;
        banner.style.transform = `translate3d(0, ${bannerY.toFixed(1)}px, 0) scale(${bannerScale.toFixed(4)})`;
        banner.style.opacity = clamp01(openP * 1.18).toFixed(3);
        banner.classList.toggle('is-aperture-open', openP > 0.82);

        if (bannerGrid && rect.top < vh && rect.bottom > 0) {
          const p = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          bannerGrid.style.transform = `translate3d(0, ${(p * -52).toFixed(1)}px, 0)`;
        }
      }

      // Monumental Chapter Watermark Numerals Parallax
      parallaxNumerals.forEach((numeral) => {
        const parent = numeral.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        numeral.style.transform = `translate3d(0, ${(centerOffset * -68).toFixed(1)}px, 0)`;
      });
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  renderFrame();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else {
      prevY = window.scrollY;
      currentY = prevY;
      rafId = requestAnimationFrame(renderFrame);
    }
  });
}

/* ============================================================================
   11. Kage Nocturnal Monochrome Canvas (Parallax Ridges + Snow + Shooting Stars)
   ============================================================================ */
interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  isAccent: boolean;
  depth: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
}

function initAtmosphereCanvas(): void {
  if (prefersReducedMotion()) return;

  const canvas = document.getElementById('atmosphere-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let motes: Mote[] = [];
  const stars: ShootingStar[] = [];
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let time = 0;
  let starCooldown = 140;
  let rafId = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 768 ? 46 : 96;
    motes = Array.from({ length: count }, (_, idx) => {
      const depth = 0.3 + Math.random() * 1.2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32 * depth,
        vy: (0.24 + Math.random() * 0.48) * depth,
        size: depth > 1.12 ? 3 : depth > 0.7 ? 2 : 1.5,
        alpha: 0.14 + Math.random() * 0.36,
        isAccent: idx % 10 === 0,
        depth,
      };
    });
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  let rawPointerX = -1000;
  let rawPointerY = -1000;
  let smoothRawX = -1000;
  let smoothRawY = -1000;
  let hasFinePointer = false;

  window.addEventListener(
    'pointermove',
    (e) => {
      targetPointerX = (e.clientX / Math.max(1, width) - 0.5) * 38;
      targetPointerY = (e.clientY / Math.max(1, height) - 0.5) * 22;
      if (e.pointerType === 'mouse') {
        rawPointerX = e.clientX;
        rawPointerY = e.clientY;
        if (!hasFinePointer) {
          hasFinePointer = true;
          smoothRawX = rawPointerX;
          smoothRawY = rawPointerY;
        }
      }
    },
    { passive: true }
  );

  const drawRidge = (
    baseY: number,
    amp: number,
    freq: number,
    phase: number,
    fill: string,
    stroke: string,
    parallaxX: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(-40, height + 20);
    const step = 34;
    for (let x = -40; x <= width + 60; x += step) {
      const nx = (x + parallaxX) * freq + phase;
      const y =
        baseY +
        Math.sin(nx) * amp +
        Math.cos(nx * 2.15 + 1.4) * (amp * 0.42) +
        Math.sin(nx * 0.45) * (amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 60, height + 20);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  const tick = () => {
    time += 0.004;
    ctx.clearRect(0, 0, width, height);

    pointerX += (targetPointerX - pointerX) * 0.06;
    pointerY += (targetPointerY - pointerY) * 0.06;

    // 0. Whisper-subtle architectural orthogonal pointer guide hairlines (Desktop)
    if (hasFinePointer && width >= 1024) {
      smoothRawX += (rawPointerX - smoothRawX) * 0.14;
      smoothRawY += (rawPointerY - smoothRawY) * 0.14;
      const gx = Math.round(smoothRawX) + 0.5;
      const gy = Math.round(smoothRawY) + 0.5;

      ctx.strokeStyle = 'rgba(236, 234, 228, 0.032)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();

      ctx.fillStyle = 'rgba(212, 175, 55, 0.28)';
      ctx.fillRect(Math.round(smoothRawX) - 1, Math.round(smoothRawY) - 1, 3, 3);
    }

    // 1. Occasional crisp monochrome shooting star across upper sky
    starCooldown -= 1;
    if (starCooldown <= 0 && stars.length < 2) {
      starCooldown = 210 + Math.floor(Math.random() * 240);
      stars.push({
        x: width * (0.2 + Math.random() * 0.65),
        y: height * (0.06 + Math.random() * 0.25),
        vx: -5.5 - Math.random() * 3.5,
        vy: 1.8 + Math.random() * 1.4,
        len: 46 + Math.random() * 44,
        life: 0,
        maxLife: 38,
      });
    }

    for (let i = stars.length - 1; i >= 0; i -= 1) {
      const st = stars[i];
      st.life += 1;
      if (st.life >= st.maxLife) {
        stars.splice(i, 1);
        continue;
      }
      st.x += st.vx;
      st.y += st.vy;
      const p = st.life / st.maxLife;
      const alpha = Math.sin(p * Math.PI) * 0.32;
      ctx.strokeStyle = `rgba(236, 234, 228, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx * (st.len / 7), st.y - st.vy * (st.len / 7));
      ctx.stroke();
    }

    // 2. Three Kage-inspired monochrome ink mountain/horizon planes responding to scroll
    const scrollLift = sharedScrollProgress * 130;
    drawRidge(
      height * 0.72 - scrollLift * 0.25 + pointerY * 0.25,
      38,
      0.0022,
      time * 0.2,
      'rgba(17, 17, 20, 0.44)',
      'rgba(36, 36, 41, 0.38)',
      pointerX * 0.35 + sharedScrollProgress * 100
    );
    drawRidge(
      height * 0.82 - scrollLift * 0.45 + pointerY * 0.45,
      28,
      0.0031,
      2.4 + time * 0.3,
      'rgba(14, 14, 17, 0.58)',
      'rgba(36, 36, 41, 0.48)',
      pointerX * 0.65 - sharedScrollProgress * 155
    );
    drawRidge(
      height * 0.91 - scrollLift * 0.65 + pointerY * 0.7,
      20,
      0.0042,
      5.1,
      'rgba(9, 9, 11, 0.74)',
      'rgba(42, 42, 48, 0.52)',
      pointerX * 1.15 + sharedScrollProgress * 225
    );

    // 3. Scroll-velocity reactive snow/ash motes with wind streak on fast scroll
    const velocitySurge = Math.max(-32, Math.min(32, sharedScrollVelocity));
    const streakLen = Math.min(24, Math.abs(velocitySurge) * 0.95);

    for (const m of motes) {
      m.x += m.vx + Math.sin(time * 2 + m.depth * 4) * 0.16 - velocitySurge * 0.05 * m.depth;
      m.y += m.vy - velocitySurge * 0.44 * m.depth;

      if (m.x < -16) m.x = width + 16;
      if (m.x > width + 16) m.x = -16;
      if (m.y < -16) m.y = height + 16;
      if (m.y > height + 16) m.y = -16;

      const drawX = m.x + pointerX * m.depth;
      const drawY = m.y + pointerY * m.depth;

      ctx.fillStyle = m.isAccent
        ? `rgba(212, 175, 55, ${(m.alpha * 0.95).toFixed(3)})`
        : `rgba(236, 234, 228, ${m.alpha.toFixed(3)})`;

      const h = m.size + streakLen * m.depth * 0.7;
      ctx.fillRect(Math.round(drawX), Math.round(drawY), m.size, Math.max(m.size, Math.round(h)));
    }

    rafId = requestAnimationFrame(tick);
  };

  tick();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  });
}

/* ============================================================================
   12. Interactive 3D Card Tilt, Monochrome Sheen, Magnetic Buttons & Reticle
   ============================================================================ */
function initPointerDetails(): void {
  if (prefersReducedMotion()) return;

  const sheenTargets = document.querySelectorAll<HTMLElement>('.sheen-surface');
  sheenTargets.forEach((surface) => {
    surface.addEventListener(
      'pointermove',
      (e) => {
        const rect = surface.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        surface.style.setProperty('--mx', `${x.toFixed(1)}px`);
        surface.style.setProperty('--my', `${y.toFixed(1)}px`);
      },
      { passive: true }
    );
  });

  if (!window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches) {
    return;
  }

  const tiltCards = document.querySelectorAll<HTMLElement>('.tilt-card');
  tiltCards.forEach((card) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const state = cardTiltMap.get(card);
        if (!state) return;
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        state.targetRx = -ny * 7.5;
        state.targetRy = nx * 7.5;
      },
      { passive: true }
    );

    card.addEventListener('pointerleave', () => {
      const state = cardTiltMap.get(card);
      if (!state) return;
      state.targetRx = 0;
      state.targetRy = 0;
    });
  });

  const magneticButtons = document.querySelectorAll<HTMLElement>('.magnetic-btn');
  magneticButtons.forEach((btn) => {
    btn.addEventListener(
      'pointermove',
      (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        const clampedX = Math.max(-7, Math.min(7, dx));
        const clampedY = Math.max(-5, Math.min(5, dy));
        btn.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
      },
      { passive: true }
    );

    btn.addEventListener('pointerleave', () => {
      btn.style.transform = 'translate3d(0, 0, 0)';
    });
  });

  const emblemTilt = document.getElementById('hero-emblem-tilt');
  const heroRunway = document.getElementById('hero-runway');
  if (emblemTilt && heroRunway) {
    heroRunway.addEventListener(
      'pointermove',
      (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        emblemTilt.style.transform = `rotateX(${(-ny * 14).toFixed(2)}deg) rotateY(${(nx * 16).toFixed(2)}deg)`;
      },
      { passive: true }
    );
    heroRunway.addEventListener('pointerleave', () => {
      emblemTilt.style.transform = '';
    });
    emblemTilt.addEventListener('click', () => {
      const rect = emblemTilt.getBoundingClientRect();
      spawnPixelBurst(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        18,
        -2.2
      );
    });
  }

  // Hero title character hover wave
  const heroTitle = document.getElementById('hero-title');
  if (heroTitle) {
    const chars = Array.from(heroTitle.querySelectorAll<HTMLElement>('.char-inner'));
    const clearWave = () => {
      chars.forEach((c) => {
        c.classList.remove('is-wave-peak', 'is-wave-near');
      });
    };

    chars.forEach((charEl, idx) => {
      charEl.addEventListener('pointerenter', () => {
        if (!document.body.classList.contains('is-title-ready')) return;
        clearWave();
        charEl.classList.add('is-wave-peak');
        if (chars[idx - 1]) chars[idx - 1].classList.add('is-wave-near');
        if (chars[idx + 1]) chars[idx + 1].classList.add('is-wave-near');
      });
    });

    heroTitle.addEventListener('pointerleave', clearWave);
  }

  // Crisp monospace hover decode on elements like "TheAsteroid"
  const hoverDecodeEls = document.querySelectorAll<HTMLElement>('[data-decode-hover]');
  hoverDecodeEls.forEach((el) => {
    const target = el.dataset.decodeHover ?? el.textContent ?? '';
    el.dataset.decodeText = target;
    let cooling = false;
    el.addEventListener('pointerenter', () => {
      if (cooling) return;
      cooling = true;
      decodeMonoText(el);
      window.setTimeout(() => {
        cooling = false;
      }, 420);
    });
  });

  const reticle = document.getElementById('cursor-reticle');
  if (!reticle) return;

  let mouseX = -100;
  let mouseY = -100;
  let curX = -100;
  let curY = -100;
  let visible = false;

  window.addEventListener(
    'pointermove',
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        curX = mouseX;
        curY = mouseY;
        reticle.classList.add('is-visible');
      }

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(target?.closest('a, button, input'));
      reticle.classList.toggle('is-active', interactive);
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    visible = false;
    reticle.classList.remove('is-visible');
  });

  const loop = () => {
    if (visible) {
      curX += (mouseX - curX) * 0.2;
      curY += (mouseY - curY) * 0.2;
      reticle.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
    }
    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
}

/* ============================================================================
   13. One-Shot Word Masks & Focus-Blur Reveals
   ============================================================================ */
function initScrollReveals(): void {
  const fadeTargets = document.querySelectorAll<HTMLElement>('[data-reveal]');
  const wordTargets = document.querySelectorAll<HTMLElement>('[data-split-words]');

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    fadeTargets.forEach((el) => el.classList.add('is-visible'));
    wordTargets.forEach((el) => el.classList.add('is-words-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          if (el.hasAttribute('data-split-words')) {
            el.classList.add('is-words-visible');
          } else {
            el.classList.add('is-visible');
          }
          observer.unobserve(el);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -36px 0px',
    }
  );

  fadeTargets.forEach((el) => observer.observe(el));
  wordTargets.forEach((el) => observer.observe(el));
}

/* ============================================================================
   14. Cinematic "Scroll To Enter" + Smooth Chapter Navigation Glides
   ============================================================================ */
function smoothScrollToY(targetY: number, durationMs: number): void {
  const startY = window.scrollY;
  const distance = targetY - startY;
  const startTime = performance.now();
  let cancelled = false;

  const cancel = () => {
    cancelled = true;
    cleanup();
  };

  const cleanup = () => {
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', cancel);
  };

  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', cancel, { passive: true });

  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const step = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startTime;
    const progress = clamp01(elapsed / durationMs);
    const eased = easeInOutCubic(progress);
    window.scrollTo({
      top: Math.round(startY + distance * eased),
      behavior: 'instant',
    });

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      cleanup();
    }
  };

  requestAnimationFrame(step);
}

function initScrollEnterCue(): void {
  const cue = document.getElementById('hero-scroll-cue');
  const heroSticky = document.getElementById('hero-sticky');
  const targetSection = document.getElementById('gamemodes');

  if (cue && targetSection) {
    const labelEl = cue.querySelector<HTMLElement>('.scroll-cue-label');
    let engaging = false;

    cue.addEventListener('click', (event) => {
      if (prefersReducedMotion()) return;
      event.preventDefault();
      if (engaging) return;

      engaging = true;
      cue.classList.add('is-engaging');
      heroSticky?.classList.add('is-gate-engaging');
      if (labelEl) labelEl.textContent = 'ENTERING';

      const rect = cue.getBoundingClientRect();
      spawnPixelBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, -2.8);

      // Deliberate 280ms anticipation pause before smooth cinematic pull-through glide
      window.setTimeout(() => {
        const headerOffset = 64;
        const destY = Math.max(0, targetSection.offsetTop - headerOffset);
        smoothScrollToY(destY, 980);

        window.setTimeout(() => {
          cue.classList.remove('is-engaging');
          heroSticky?.classList.remove('is-gate-engaging');
          if (labelEl) labelEl.textContent = 'SCROLL TO ENTER';
          engaging = false;
        }, 1000);
      }, 280);
    });
  }

  // Smooth custom cubic glide on all internal chapter links (Header + Chapter Rail)
  const chapterAnchors = document.querySelectorAll<HTMLAnchorElement>(
    'a[href^="#"]:not(#hero-scroll-cue)'
  );
  chapterAnchors.forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      if (prefersReducedMotion()) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash.length < 2) return;
      const targetEl = document.querySelector<HTMLElement>(hash);
      if (!targetEl) return;

      event.preventDefault();
      const destY = hash === '#top' ? 0 : Math.max(0, targetEl.offsetTop - 64);
      window.setTimeout(() => {
        smoothScrollToY(destY, 820);
      }, 90);
    });
  });
}

/* ============================================================================
   15. Staff Section Filter Tabs & Pixel Avatar Fallbacks
   ============================================================================ */
function initStaffSection(): void {
  const filterBtns = document.querySelectorAll<HTMLButtonElement>('[data-staff-filter]');
  const tiers = document.querySelectorAll<HTMLElement>('.staff-tier');
  const avatars = document.querySelectorAll<HTMLImageElement>('[data-staff-avatar]');

  avatars.forEach((img) => {
    const fallback = img.nextElementSibling as HTMLElement | null;
    if (!fallback) return;

    const showFallback = () => {
      img.hidden = true;
      fallback.hidden = false;
    };

    img.addEventListener('error', showFallback);
    if (img.complete && img.naturalWidth === 0) {
      showFallback();
    }
  });

  if (!filterBtns.length || !tiers.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.staffFilter ?? 'all';

      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      tiers.forEach((tier) => {
        const matches = group === 'all' || tier.dataset.staffGroup === group;
        tier.hidden = !matches;
        if (matches && !prefersReducedMotion()) {
          tier.classList.add('is-visible');
          tier.classList.remove('is-filter-in');
          void tier.offsetWidth;
          tier.classList.add('is-filter-in');
        }
      });
    });
  });
}

/* ============================================================================
   Bootstrap
   ============================================================================ */
function boot(): void {
  initFxCanvas();
  initSplitText();
  initPreloader();
  initRealmDossiers();
  initJoinTabs();
  initStaffSection();
  initCopyButtons();
  initPlayerCheckIn();
  initMobileMenu();
  initLegalModal();
  initScrollReveals();
  initScrollChoreography();
  initScrollEnterCue();
  initAtmosphereCanvas();
  initPointerDetails();
  void fetchServerStatus();
}

boot();
