// AutoPilot v622 + Stealth Mode + Auto Login + Direct localStorage Telemetry
// Dành riêng cho https://volamidle.vn/ (bản v622 — không dùng #vlmAuto)
(function () {
  if (window.__VLM_PC_BRIDGE__) return;

  const STEALTH_STYLE_ID = '__vlm_stealth_ui_css';
  const VIEW_MODE_STYLE_ID = '__vlm_view_mode_css';
  const LAYOUT_FIX_STYLE_ID = '__vlm_base_layout_fix_css';

  const state = {
    config: {
      tabIndex: 0,
      username: '',
      password: '',
      characterSlot: 0,
      autoLogin: false,
      fpsLimit: 30,
      viewMode: 'normal',
      ultraLight: false,
      isHiddenTab: false,
      dprCap: 1,
      autopilot: {
        enabled: false,
        stealthMode: true,
        autoCloseIdleSec: 0,
        doDailyGifts: true,
        doQuestHelper: true,
        doDungeon: true,
        doWeeklyBoss: true,
        afterDailyMode: 'farm',
        farmAutoByLevel: false,
        farmZone: 0,
        farmAlt: 0,
        mainSkillName: '',
        towerKiteMode: 'auto',
        towerDailyLimit: 0,
        towerAfterLimitMode: 'farm',
        towerAntiStuck: false,
        towerStuckCooldownMin: 10,
        autoSellTown: false,
        autoRide: false,
        ensureAutoCombat: true,
        targetPriority: 'near',
        antiLagCorner: true,
        antiLagDelaySec: 12,
        autoUseTtsp: false,
        autoUseTt: false,
        autoUseQht: false,
        autoBuyTtsp: false,
        autoBuyTt: false,
        autoBuyQht: false,
        buyQtyTtsp: 1,
        buyQtyTt: 1,
        buyQtyQht: 1,
        evChristmasCheckIn: false,
        evChristmasEscort: false,
        evChristmasBoss: false,
        evChristmasTree: false,
        autoRewards: false,
        doAssassinBoat: true,
        autoUseLdt: true,
        useQtyLdt: 0,
        autoBuyLdt: false,
        buyQtyLdt: 1,
        autoBuyKnbQty: 0,
        doWorldBossHk: true,
        sellSharedGoldSets: [],
        autoExchangeGoldSets: true,
        exchangeGoldSets: ['kim_phong', 'thien_hoang', 'dinh_quoc']
      }
    },
    // Trạng thái nội bộ
    busy: false,
    loopRunning: false,
    txBusy: false,
    txCooldownUntil: 0,
    exitingGame: false,
    buffBusy: false,
    christmasBusy: false,
    christmasNextCheckAt: 0,
    christmasLastPendingRetryAt: 0,
    lastLdtAt: 0,
    lastKnbAt: 0,
    worldBossNextAt: 0,
    worldBossSchedNextAt: 0,
    worldBossPrevMode: null,
    worldBossActiveEventId: '',
    worldBossDoneEventId: '',
    rewardsBusy: false,
    rewardsNextAt: 0,
    questExtraKey: '',
    questExtraSince: 0,
    questExtraGiveUpDay: '',
    antiLagRunning: false,
    antiLagStuckSince: 0,
    antiLagLastKills: null,
    antiLagLastXp: '',
    antiLagLastStage: '',
    antiLagPatternIdx: 0,
    lastBuffUseAt: { ttsp: 0, tt: 0, qht: 0 },
    lastBuffBuyAt: { ttsp: 0, tt: 0, qht: 0 },
    lastBuffBuyFailAt: { ttsp: 0, tt: 0, qht: 0 },
    lastLdtBuyFailAt: 0,
    dtTaskSig: '',
    dtTaskSince: 0,
    lastDtFinishAt: 0,
    lastDtGoldSubmitAt: 0,
    lastGoldSetAt: 0,
    lastSellGoldSetsAt: 0,
    towerStuckUntil: 0,
    towerStuckFloor: 0,
    towerStuckSince: 0,
    towerStuckDeaths: 0,
    towerLastDead: false,
    towerMinEnemyHpPct: 101,
    towerNoDmgSince: 0,
    towerStuckLvl: 0,
    towerStuckReason: '',
    adHocWorldBoss: null,
    lastHumanAt: Date.now(),
    loadingLastCount: '',
    loadingLastProgress: '',
    loadingStuckSince: 0,
    loadingRetryCount: 0,
    loadingLastRetryAt: 0,
    rewardBlockerSince: 0,
    rewardRetryClickAt: 0,
    lastRewardRetryClickAt: 0,
    rewardRetryClicks: 0,
    rewardBlockerWarn: '',
    emptyMapSince: 0,
    healthCacheAt: 0,
    healthCacheOk: true,
    inGameCleanSince: 0,
    lastCharGoAt: 0,
    lastLoginSubmitAt: 0,
    loginRetryAfter: 0,
    loginBackoffCount: 0,
    loginLastErrMsg: '',
    loginBlockedReason: '',
    lastDailyGiftAt: 0,
    lastDungeonCheckAt: 0,
    lastWeeklyBossCheckAt: 0,
    wbRetryWaitUntil: 0,
    wbFailCount: 0,
    inWeeklyBoss: false,
    autoLevelFallback: null,
    lastMapCheckAt: 0,
    lastModeSwitchAt: 0,
    lastSellAt: 0,
    expBaseline: null,
    recoveryCount: 0,
    manualPauseUntil: 0,
    lastActionText: 'Sẵn sàng',
    lastError: ''
  };

  function getVnDayKey() {
    const d = new Date(Date.now() + 7 * 3600000);
    return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
  }

  function getRecoveryCount() {
    try {
      return parseInt(sessionStorage.getItem(`__vlm_rec_cnt_${getVnDayKey()}`) || '0', 10) || 0;
    } catch (_) {
      return state.recoveryCount || 0;
    }
  }

  function bumpRecoveryCount() {
    const next = getRecoveryCount() + 1;
    state.recoveryCount = next;
    try {
      sessionStorage.setItem(`__vlm_rec_cnt_${getVnDayKey()}`, String(next));
    } catch (_) {}
    return next;
  }

  function isManualPaused() {
    return Date.now() < (state.manualPauseUntil || 0);
  }

  function formatPauseRemaining(ms) {
    const sec = Math.max(1, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m${String(s).padStart(2, '0')}s` : `${s}s`;
  }

  // ==================== FPS LIMITER (VSYNC LOCKED 30/60 FPS & SIÊU NHẸ) ====================
  if (!window.__pcStealthInstalled) {
    const nativeRAF = window.requestAnimationFrame.bind(window);
    const nativeCancelRAF = window.cancelAnimationFrame.bind(window);
    let lastDeliveredRafTs = -Infinity;
    let virtualRafId = -1;
    const pendingRafMap = new Map(); // virtualId (< 0) -> { type: 'timer'|'raf', handle }

    function getEffectiveFpsLimit() {
      if (state.antiLagRunning) return 30;
      if (state.inWeeklyBoss) return 30;
      if (state.config.ultraLight) return 1.5;
      if (state.config.isHiddenTab) return 12;
      return Number(state.config.fpsLimit) || 60;
    }

    const wrappedRAF = function (cb) {
      const limit = getEffectiveFpsLimit();
      if (limit >= 58) {
        return nativeRAF(cb);
      }

      const minInterval = 1000 / limit;
      const vid = virtualRafId--;

      // Chế độ Siêu nhẹ (~1.5 FPS): dùng setTimeout để giảm tối đa số lần đánh thức JS
      if (limit <= 5) {
        const elapsed = performance.now() - (lastDeliveredRafTs > 0 ? lastDeliveredRafTs : 0);
        const waitMs = Math.max(16, minInterval - elapsed);
        const timer = setTimeout(() => {
          if (!pendingRafMap.has(vid)) return;
          const nativeId = nativeRAF((ts) => {
            pendingRafMap.delete(vid);
            lastDeliveredRafTs = ts;
            cb(ts);
          });
          pendingRafMap.set(vid, { type: 'raf', handle: nativeId });
        }, waitMs);
        pendingRafMap.set(vid, { type: 'timer', handle: timer });
        return vid;
      }

      // 30 FPS / 12 FPS tab ẩn: chia nhịp trực tiếp trên nativeRAF theo vsync (không dùng setTimeout gây giật nhịp)
      const pump = (ts) => {
        if (!pendingRafMap.has(vid)) return;
        if (ts - lastDeliveredRafTs >= minInterval - 2.0) {
          pendingRafMap.delete(vid);
          lastDeliveredRafTs = ts;
          cb(ts);
        } else {
          const nextId = nativeRAF(pump);
          pendingRafMap.set(vid, { type: 'raf', handle: nextId });
        }
      };
      const firstId = nativeRAF(pump);
      pendingRafMap.set(vid, { type: 'raf', handle: firstId });
      return vid;
    };

    const wrappedCancelRAF = function (id) {
      const entry = pendingRafMap.get(id);
      if (entry) {
        pendingRafMap.delete(id);
        if (entry.type === 'timer') clearTimeout(entry.handle);
        else nativeCancelRAF(entry.handle);
        return;
      }
      nativeCancelRAF(id);
    };

    if (typeof window.__VLM_MASK_NATIVE__ === 'function') {
      window.__VLM_MASK_NATIVE__(wrappedRAF, 'requestAnimationFrame');
      window.__VLM_MASK_NATIVE__(wrappedCancelRAF, 'cancelAnimationFrame');
    }
    window.requestAnimationFrame = wrappedRAF;
    window.cancelAnimationFrame = wrappedCancelRAF;
  }

  // ==================== BASE LAYOUT FIX (HIỂN THỊ ĐỦ TAB TRONG MANAGER) ====================
  function ensureBaseLayoutFix() {
    let fixEl = document.getElementById(LAYOUT_FIX_STYLE_ID);
    if (!fixEl) {
      fixEl = document.createElement('style');
      fixEl.id = LAYOUT_FIX_STYLE_ID;
      fixEl.textContent = `
        body.u20 #panel {
          max-width: calc(100vw - 12px) !important;
          max-height: calc(100vh - 16px) !important;
          overflow: auto !important;
          box-sizing: border-box !important;
        }
        body.u20 #panel .tab,
        body.u2m #panel .tab {
          height: auto !important;
          min-height: 100%;
          overflow: visible !important;
        }
        body.u2m #app {
          width: 100vw !important;
          max-width: 100vw !important;
        }
        body.u2m #panel {
          overflow: auto !important;
        }
        body.u2m #tabs button {
          font-size: 9px !important;
          text-overflow: ellipsis !important;
        }
        body #modal .mbox {
          max-width: calc(100vw - 16px) !important;
          max-height: calc(100vh - 16px) !important;
          overflow: auto !important;
        }
        @media (max-width: 780px) {
          body.u20.u20win[data-u2t=inv] #panel {
            left: 50% !important;
            right: auto !important;
            transform: translateX(-50%) !important;
          }
        }
        @media (max-height: 620px) {
          body.u20 #panel {
            top: 8px !important;
            max-height: calc(100vh - 16px) !important;
          }
        }
        @media (max-width: 540px) {
          body #panel .u2char,
          body #panel .u2forge,
          body #panel .u2quest {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
      `;
      document.head.appendChild(fixEl);
    }
  }
  ensureBaseLayoutFix();

  // ==================== VIEW MODE CSS ====================
  function applyViewMode(mode) {
    let styleEl = document.getElementById(VIEW_MODE_STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = VIEW_MODE_STYLE_ID;
      document.head.appendChild(styleEl);
    }

    if (mode === 'compact') {
      styleEl.textContent = `
        #panel { max-height: 220px !important; }
      `;
    } else if (mode === 'hide-map') {
      styleEl.textContent = `
        canvas, .map-bg, #mapCanvas { opacity: 0.12 !important; }
        * { text-shadow: none !important; box-shadow: none !important; }
      `;
    } else if (mode === 'ultra-light') {
      styleEl.textContent = `
        canvas, .map-bg, #mapCanvas, video { visibility: hidden !important; opacity: 0 !important; }
        *, *::before, *::after {
          animation: none !important;
          transition: none !important;
          text-shadow: none !important;
          box-shadow: none !important;
          backdrop-filter: none !important;
          filter: none !important;
        }
      `;
    } else {
      styleEl.textContent = '';
    }
  }

  // ==================== HELPERS ====================
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function isVisible(el) {
    if (!el) return false;
    if (el.hidden) return false;
    const cs = window.getComputedStyle(el);
    if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function safeClick(el) {
    if (!el) return false;
    try {
      el.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function setInputValue(el, value) {
    if (!el) return;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (setter) {
      setter.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function setAction(text) {
    state.lastActionText = text;
  }

  // ==================== STEALTH MODE & IDLE AUTO-CLOSE ====================
  function enableStealthCss() {
    if (!state.config.autopilot.stealthMode) return;
    if (document.getElementById(STEALTH_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STEALTH_STYLE_ID;
    style.textContent = `
      #modal, #u20zl, #mswMenu {
        opacity: 0 !important;
        pointer-events: none !important;
        transition: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  function disableStealthCss() {
    const el = document.getElementById(STEALTH_STYLE_ID);
    if (el) el.remove();
  }

  function closeAllOverlays() {
    const mClose = document.getElementById('mClose');
    const modal = document.getElementById('modal');
    if (modal && !modal.classList.contains('hidden') && isVisible(mClose)) {
      safeClick(mClose);
    } else if (modal && !modal.classList.contains('hidden')) {
      modal.classList.add('hidden');
    }

    const u20zl = document.getElementById('u20zl');
    if (u20zl && !u20zl.classList.contains('hidden')) {
      u20zl.classList.add('hidden');
    }

    const mswMenu = document.getElementById('mswMenu');
    if (mswMenu && !mswMenu.classList.contains('hidden')) {
      mswMenu.classList.add('hidden');
    }
  }

  async function withStealth(fn) {
    enableStealthCss();
    try {
      return await fn();
    } finally {
      closeAllOverlays();
      await sleep(80);
      disableStealthCss();
    }
  }

  // Theo dõi thao tác thật của người chơi (isTrusted !== false)
  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(
      evt,
      (e) => {
        if (e && e.isTrusted !== false) {
          state.lastHumanAt = Date.now();
        }
      },
      true
    );
  });

  function checkIdleAutoClose() {
    if (state.busy || state.exitingGame || isManualPaused()) return;
    const rawIdle = Number(state.config.autopilot.autoCloseIdleSec);
    const idleSec = Number.isFinite(rawIdle) ? Math.max(0, rawIdle) : 0;
    if (idleSec <= 0) return;
    if (Date.now() - state.lastHumanAt < idleSec * 1000) return;

    // Đóng modal / menu đang mở (không tự bật full màn hình / thu gọn panel theo thời gian)
    const modal = document.getElementById('modal');
    if (modal && !modal.classList.contains('hidden')) {
      const mClose = document.getElementById('mClose');
      if (mClose) safeClick(mClose);
      else modal.classList.add('hidden');
    }

    const u20zl = document.getElementById('u20zl');
    if (u20zl && !u20zl.classList.contains('hidden')) {
      u20zl.classList.add('hidden');
    }

    const mswMenu = document.getElementById('mswMenu');
    if (mswMenu && !mswMenu.classList.contains('hidden')) {
      mswMenu.classList.add('hidden');
    }
  }

  function syncFullscreenMode(ultraOn, prevUltraOn) {
    const compactBtn = document.getElementById('compactBtn');
    if (!compactBtn || !isInGame() || state.exitingGame) return;
    const isCompact = document.body.classList.contains('compact');
    if (ultraOn) {
      if (!isCompact) {
        safeClick(compactBtn);
      }
      closeAllOverlays();
    } else if (prevUltraOn === true && isCompact) {
      safeClick(compactBtn);
    }
  }

  async function gracefulExitGame() {
    if (state.exitingGame) return { triggered: true, already: true };
    const csOut = document.getElementById('csOut');
    const onCharSelect = isVisible(csOut);
    if (!isInGame() && !onCharSelect) {
      return { triggered: false };
    }

    state.exitingGame = true;
    state.busy = true;
    const waitForEl = async (selector, timeoutMs = 1500) => {
      const endAt = Date.now() + timeoutMs;
      while (Date.now() < endAt) {
        const el = document.querySelector(selector);
        if (el && isVisible(el)) return el;
        await sleep(80);
      }
      return null;
    };

    try {
      setAction('Đang đồng bộ & thoát game...');
      if (onCharSelect) {
        safeClick(csOut);
      } else {
        const existingConfirm = document.getElementById('loY');
        if (!isVisible(existingConfirm)) {
          const modal = document.getElementById('modal');
          if (modal && !modal.classList.contains('hidden')) {
            const mClose = document.getElementById('mClose');
            if (mClose) safeClick(mClose);
            else modal.classList.add('hidden');
            await sleep(100);
          }

          let logoutBtn = document.getElementById('bLogout');
          if (!isVisible(logoutBtn)) {
            if (document.body.classList.contains('compact')) {
              const compactBtn = document.getElementById('compactBtn');
              if (compactBtn) {
                safeClick(compactBtn);
                await sleep(150);
              }
            }
            const u20Sys = document.querySelector('#u20menu button[data-u="more"]');
            const classicSys = document.querySelector('#tabs button[data-t="more"]');
            const sysBtn = isVisible(u20Sys) ? u20Sys : (isVisible(classicSys) ? classicSys : (u20Sys || classicSys));
            if (sysBtn) {
              safeClick(sysBtn);
              logoutBtn = await waitForEl('#bLogout', 1500);
            }
          }
          if (isVisible(logoutBtn)) {
            safeClick(logoutBtn);
          }
        }
      }

      const confirmBtn = await waitForEl('#loY', 1500);
      if (confirmBtn) {
        safeClick(confirmBtn);
        return { triggered: true, clickedConfirm: true };
      }
      state.exitingGame = false;
      state.busy = false;
      return { triggered: false, reason: 'confirm_not_found' };
    } catch (err) {
      state.exitingGame = false;
      state.busy = false;
      return { triggered: false, reason: String(err) };
    }
  }

  // ==================== ĐỌC TRẠNG THÁI TRỰC TIẾP TỪ LOCALSTORAGE + DOM ====================
  let cachedSaveKey = '';
  let cachedSaveRaw = null;
  let cachedSaveResult = null;

  function readSaveState() {
    try {
      const slotRaw = sessionStorage.getItem('jxidle_in') || localStorage.getItem('jxidle_slot') || '0';
      const slot = Number(slotRaw) || 0;
      const key = slot === 0 ? 'jxidle' : 'jxidle_' + (slot + 1);
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      if (key === cachedSaveKey && raw === cachedSaveRaw && cachedSaveResult) {
        return cachedSaveResult;
      }
      const parsed = JSON.parse(raw);
      const save = typeof parsed.d === 'string' ? JSON.parse(parsed.d) : parsed;
      cachedSaveKey = key;
      cachedSaveRaw = raw;
      cachedSaveResult = { slot, key, save };
      return cachedSaveResult;
    } catch (_) {
      return null;
    }
  }

  const REWARD_BLOCKER_DEADLOCK_PATTERNS = [
    'Nhân vật đã thay đổi trong lúc nhận thưởng',
    'Tài khoản, nhân vật hoặc dữ liệu đã thay đổi',
    'Tài khoản đã đổi trong lúc nhận thưởng',
    'Save đã thay đổi ở nơi khác',
    'Nhân vật chưa có hồ sơ máy chủ'
  ];
  const REWARD_BLOCKER_ALL_PATTERNS = REWARD_BLOCKER_DEADLOCK_PATTERNS.concat([
    'Giao dịch chưa xác nhận',
    'Đang xác nhận lại giao dịch',
    'Save phần thưởng chưa đồng bộ',
    'chờ máy chủ xác nhận phần thưởng',
    'Phản hồi máy chủ không hợp lệ'
  ]);

  function findRewardBlocker() {
    const retryBtn = document.getElementById('localRewardRetry') ||
                     document.getElementById('christmasRewardRetry') ||
                     document.getElementById('christmasRetry');
    if (retryBtn && isVisible(retryBtn)) {
      const ov = retryBtn.parentElement?.parentElement || retryBtn.parentElement || retryBtn;
      const text = ov?.textContent || '';
      const isDeadlock = REWARD_BLOCKER_DEADLOCK_PATTERNS.some((p) => text.includes(p));
      return { overlay: ov, retryBtn, text, isDeadlock };
    }
    const xmWarnBtn = Array.from(document.querySelectorAll('.christmas-warning button, #mBody button')).find((b) =>
      isVisible(b) && /xác nhận giao dịch phần thưởng|thử xác nhận lại/i.test(b.textContent || '')
    );
    if (xmWarnBtn) {
      const ov = xmWarnBtn.closest('.christmas-warning, #mBody, div') || xmWarnBtn.parentElement || xmWarnBtn;
      return { overlay: ov, retryBtn: xmWarnBtn, text: ov?.textContent || '', isDeadlock: false };
    }
    if (document.body && document.body.children) {
      for (let i = document.body.children.length - 1; i >= 0; i--) {
        const ch = document.body.children[i];
        if (!ch || ch.tagName !== 'DIV' || !isVisible(ch)) continue;
        let zi = '';
        try { zi = (ch.style && ch.style.zIndex) || window.getComputedStyle(ch).zIndex || ''; } catch (_) {}
        if (String(zi) === '2147483647') {
          const text = ch.textContent || '';
          if (REWARD_BLOCKER_ALL_PATTERNS.some((p) => text.includes(p))) {
            const btn = ch.querySelector ? ch.querySelector('#localRewardRetry') : null;
            const isDeadlock = REWARD_BLOCKER_DEADLOCK_PATTERNS.some((p) => text.includes(p));
            return { overlay: ch, retryBtn: btn, text, isDeadlock };
          }
        }
      }
    }
    return null;
  }

  function isInGame() {
    if (findRewardBlocker()) return false;
    const sessionNotice = document.getElementById('sessionEndedNotice');
    if (sessionNotice && isVisible(sessionNotice)) return false;
    const eqNotice = document.getElementById('equipmentRecoveryNotice');
    if (eqNotice && isVisible(eqNotice)) return false;
    const app = document.getElementById('app');
    const loading = document.getElementById('appLoading');
    const gate = document.getElementById('accountGate');
    const csel = document.getElementById('csel');
    const tabLock = document.getElementById('tabLockBox');
    const heroName = document.getElementById('heroName');
    const loadingHidden = !loading || loading.hidden || !isVisible(loading);
    const gateHidden = !gate || !isVisible(gate);
    const cselHidden = !csel || !isVisible(csel);
    const tabLockHidden = !tabLock || !isVisible(tabLock);
    return Boolean(app && loadingHidden && gateHidden && cselHidden && tabLockHidden && heroName && heroName.textContent.trim().length > 0);
  }

  function readBuffState(save) {
    try {
      if (window.__VLM_GAME_BUFFS__ && typeof window.__VLM_GAME_BUFFS__.getState === 'function') {
        const live = window.__VLM_GAME_BUFFS__.getState();
        if (live) return live;
      }
    } catch (_) {}
    if (!save) return null;
    const now = Date.now();
    const buf = save.buf || {};
    const remSec = (k) => {
      const e = buf[k];
      return e && e.until > now ? Math.max(0, Math.round((e.until - now) / 1000)) : 0;
    };
    const countInv = (k) =>
      Array.isArray(save.inv)
        ? save.inv.reduce((acc, it) => acc + (it && it.ktc && it.ktc.k === k ? Number(it.ktc.c) || 0 : 0), 0)
        : 0;
    return {
      ttRem: remSec('tt'),
      tt2Rem: remSec('tt2'),
      luckRem: remSec('luck'),
      ttCount: countInv('tt'),
      ttspCount: countInv('ttsp'),
      qhtCount: countInv('qht')
    };
  }

  function readLiveGameState(save) {
    try {
      if (window.__VLM_GAME_STATE__ && typeof window.__VLM_GAME_STATE__.getLive === 'function') {
        const live = window.__VLM_GAME_STATE__.getLive();
        if (live) return live;
      }
    } catch (_) {}
    return {
      mode: save?.mode || 'farm',
      zone: null,
      alt: 0,
      town: false,
      inDg: save?.mode === 'dg',
      inTower: save?.mode === 'tower',
      dtToday: save?.dt?.today != null ? Number(save.dt.today) : null,
      dtLimit: 140
    };
  }

  function vnDay() {
    return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  }

  function buildWarnings(live) {
    const warns = [];
    if (state.rewardBlockerWarn) warns.push(state.rewardBlockerWarn);
    if (!live) return warns;
    if (live.lvl >= 200 && live.reborn < 10) warns.push('Cấp 200: nên Chuyển sinh');
    if (live.invMax > 0 && live.invCount >= live.invMax) warns.push('Hành trang đầy');
    if (live.pendingTx && !state.rewardBlockerWarn) warns.push('Giao dịch chờ xác nhận');
    if (state.loginBlockedReason) warns.push(state.loginBlockedReason);
    return warns;
  }

  // Còn việc trong chế độ Nhiệm vụ sau Dã Tẩu (Sát Thủ ≤ 20 lệnh bài/ngày, thuyền Phong Lăng Độ)?
  function questExtrasPending(live, now) {
    if (!live || live.lvl < 20) return false;
    const day = vnDay();
    if (state.questExtraGiveUpDay === day) return false;
    const lbReady = live.lb > 0 && live.lbOk;
    const boatReady = live.boatLeft > 0;
    if (!lbReady && !boatReady) {
      state.questExtraKey = '';
      return false;
    }
    const key = `${live.lb}|${live.boatLeft}`;
    if (key !== state.questExtraKey || live.inSat || live.inDg) {
      state.questExtraKey = key;
      state.questExtraSince = now;
    } else if (now - state.questExtraSince > 5 * 60 * 1000) {
      state.questExtraGiveUpDay = day;
      return false;
    }
    return true;
  }

  function isUserBusyWithOverlay() {
    if (Date.now() - state.lastHumanAt < 4000) return true;
    const modal = document.getElementById('modal');
    return Boolean(modal && !modal.classList.contains('hidden'));
  }

  function readTelemetry() {
    const inGame = isInGame();
    const saveWrap = readSaveState();
    const s = saveWrap?.save || null;
    const live = readLiveGameState(s);
    const textOf = (id) => document.getElementById(id)?.textContent?.trim() || '';

    let phase = 'Đang tải...';
    if (inGame) phase = 'Trong game';
    else if (isVisible(document.getElementById('tabLockBox'))) phase = 'Khóa trùng tab';
    else if (isVisible(document.getElementById('csel'))) phase = 'Chọn nhân vật';
    else if (isVisible(document.getElementById('accountGate'))) phase = 'Cổng đăng nhập';
    else if (isVisible(document.getElementById('appLoading'))) {
      const cnt = document.querySelector('#appLoading [data-loading-count]')?.textContent?.trim() || '';
      phase = cnt ? `Đang tải (${cnt})` : 'Đang tải tài nguyên';
    }

    let expPerHourPct = 0;
    const curLvlNum = Number(live?.lvl || s?.lvl || textOf('lv')) || 0;
    const curXpPct = parseFloat(textOf('xpTxt')) || 0;
    if (inGame && curLvlNum > 0) {
      const totalLvlPct = curLvlNum * 100 + curXpPct;
      const nowExp = Date.now();
      if (!state.expBaseline || totalLvlPct < state.expBaseline.total) {
        state.expBaseline = { total: totalLvlPct, at: nowExp };
      } else {
        const elapSec = (nowExp - state.expBaseline.at) / 1000;
        if (elapSec >= 45) {
          expPerHourPct = Math.max(0, Math.round(((totalLvlPct - state.expBaseline.total) / elapSec) * 3600));
        }
      }
    } else if (!inGame) {
      state.expBaseline = null;
    }

    return {
      inGame,
      phase,
      heroName: textOf('heroName'),
      level: s?.lvl ?? textOf('lv'),
      mode: live?.mode || s?.mode || 'farm',
      stage: textOf('stageLbl'),
      gold: textOf('gold'),
      knb: s?.knb ?? textOf('knbTop'),
      hp: textOf('hpTxt'),
      mp: textOf('mpTxt'),
      xp: textOf('xpTxt'),
      power: textOf('pwS'),
      dtToday: live?.dtToday ?? s?.dt?.today ?? null,
      dtLimit: live?.dtLimit ?? 140,
      dgAvailable: Boolean(live?.dgAvailable),
      wbRemaining: live?.wb ? Math.max(0, (live.wbMax || 3) - (live.wb.tries | 0)) : null,
      kph: Math.round((Number(live?.kps) || 0) * 3600),
      expPerHourPct,
      recoveryCount: getRecoveryCount(),
      manualPauseRemSec: Math.max(0, Math.ceil(((state.manualPauseUntil || 0) - Date.now()) / 1000)),
      warnings: buildWarnings(live),
      phucDuyen: s?.rw?.fd ?? null,
      wbTries: s?.rw?.wbTries ?? null,
      wbRank: s?.rw?.wbRank ?? null,
      wbClaimed: s?.rw?.wbClaimed ?? null,
      invCount: Array.isArray(s?.inv) ? s.inv.length : null,
      buffs: readBuffState(s),
      slot: saveWrap?.slot ?? state.config.characterSlot,
      autopilotEnabled: Boolean(state.config.autopilot.enabled),
      loginBlockedReason: state.loginBlockedReason,
      lastActionText: state.lastActionText
    };
  }

  function isGameTxBusy() {
    try {
      if (typeof localRewardBusy !== 'undefined' && localRewardBusy) return true;
      if (typeof localRewardPending === 'function' && localRewardPending()) return true;
      if (window.localGameStorage && window.localGameStorage.frozen) return true;
      if (typeof localEquipmentJobs !== 'undefined' && localEquipmentJobs && localEquipmentJobs.size > 0) return true;
      if (typeof localProgressionPointsQueue !== 'undefined' && localProgressionPointsQueue?.entries?.length > 0) return true;
    } catch (_) {
      return true;
    }
    return false;
  }

  function isInCombatInstance(live) {
    return Boolean(live && (live.inTower || live.inDg || live.inSat || live.inBattlefield));
  }

  async function runWithTxLock(fn, cooldownMs = 2500) {
    if (state.txBusy || Date.now() < state.txCooldownUntil || isGameTxBusy()) return null;
    state.txBusy = true;
    try {
      return await fn();
    } finally {
      state.txBusy = false;
      state.txCooldownUntil = Date.now() + cooldownMs;
    }
  }

  async function waitTxIdle(maxWaitMs = 4000) {
    const end = Date.now() + maxWaitMs;
    while (Date.now() < end && isGameTxBusy()) {
      await sleep(250);
    }
    return !isGameTxBusy();
  }

  function handleSessionAndRecoveryNotices() {
    const now = Date.now();
    const sessionNotice = document.getElementById('sessionEndedNotice');
    if (sessionNotice && isVisible(sessionNotice)) {
      let lastRelAt = 0;
      let relCnt = 0;
      let winStart = 0;
      try {
        lastRelAt = parseInt(sessionStorage.getItem('__vlm_session_reload_at') || '0', 10) || 0;
        relCnt = parseInt(sessionStorage.getItem('__vlm_session_reload_cnt') || '0', 10) || 0;
        winStart = parseInt(sessionStorage.getItem('__vlm_session_reload_win_start') || '0', 10) || 0;
      } catch (_) {}
      if (!winStart || now - winStart > 120000) {
        winStart = now;
        relCnt = 0;
      }
      const cooldownMs = relCnt >= 4 ? 60000 : 8000;
      if (now - lastRelAt < cooldownMs) {
        setAction(relCnt >= 4 ? 'Phiên kết thúc liên tục — tạm nghỉ 60s' : 'Chờ tải lại phiên đăng nhập...');
        return true;
      }
      try {
        sessionStorage.setItem('__vlm_session_reload_at', String(now));
        sessionStorage.setItem('__vlm_session_reload_cnt', String(relCnt + 1));
        sessionStorage.setItem('__vlm_session_reload_win_start', String(winStart));
      } catch (_) {}
      setAction('Phiên chơi kết thúc — tự bấm [Đăng nhập lại]');
      const btns = Array.from(sessionNotice.querySelectorAll('button'));
      const relBtn = btns.find((b) => /đăng nhập lại/i.test(b.textContent || '')) || btns[0];
      if (relBtn) safeClick(relBtn);
      else try { location.reload(); } catch (_) {}
      return true;
    }

    const eqNotice = document.getElementById('equipmentRecoveryNotice');
    if (eqNotice && isVisible(eqNotice)) {
      const sqlTxt = (document.getElementById('sqliteStatus')?.textContent || '').replace(/\s+/g, ' ').trim();
      if (/dữ liệu nhân vật nén.*không hợp lệ|trùng trang bị|đã bị xóa|danh tính nhân vật đã đổi|rương đã thay đổi|thế hệ save đã đổi|không thể tự khôi phục|không còn uid|phiên chơi đã kết thúc/i.test(sqlTxt)) {
        setAction(`Lỗi khôi phục trang bị: ${sqlTxt.slice(0, 60)}`);
        return true;
      }
      let lastEqAt = 0;
      let eqCnt = 0;
      let eqWinStart = 0;
      try {
        lastEqAt = parseInt(sessionStorage.getItem('__vlm_equip_recover_at') || '0', 10) || 0;
        eqCnt = parseInt(sessionStorage.getItem('__vlm_equip_recover_cnt') || '0', 10) || 0;
        eqWinStart = parseInt(sessionStorage.getItem('__vlm_equip_recover_win_start') || '0', 10) || 0;
      } catch (_) {}
      if (!eqWinStart || now - eqWinStart > 600000) {
        eqWinStart = now;
        eqCnt = 0;
      }
      if (eqCnt >= 4) {
        if (now - lastEqAt < 90000) {
          setAction('Khôi phục trang bị tạm nghỉ 90s trước khi thử lại');
          return true;
        }
        eqWinStart = now;
        eqCnt = 0;
      }
      const eqCooldownMs = eqCnt === 0 ? 0 : eqCnt === 1 ? 10000 : eqCnt === 2 ? 20000 : 35000;
      if (lastEqAt && now - lastEqAt < eqCooldownMs) return true;
      const eqBtns = Array.from(eqNotice.querySelectorAll('button'));
      const eqBtn =
        eqBtns.find((b) => /lưu bản gốc và khôi phục trang bị/i.test(b.textContent || '')) ||
        eqBtns.find((b) => /khôi phục trang bị/i.test(b.textContent || ''));
      if (eqBtn) {
        try {
          sessionStorage.setItem('__vlm_equip_recover_at', String(now));
          sessionStorage.setItem('__vlm_equip_recover_cnt', String(eqCnt + 1));
          sessionStorage.setItem('__vlm_equip_recover_win_start', String(eqWinStart));
        } catch (_) {}
        bumpRecoveryCount();
        setAction('Tự lưu bản gốc và khôi phục trang bị...');
        safeClick(eqBtn);
      }
      return true;
    }
    return false;
  }

  // ==================== AUTO LOGIN & LOADING RECOVERY ====================
  function handleLoadingScreen() {
    const loading = document.getElementById('appLoading');
    if (!loading || !isVisible(loading)) {
      state.loadingLastCount = '';
      state.loadingStuckSince = 0;
      state.loadingRetryCount = 0;
      return false;
    }

    const countText = loading.querySelector('[data-loading-count]')?.textContent?.trim() || '';
    const labelText = loading.querySelector('[data-loading-label]')?.textContent?.trim() || '';
    const sig = `${labelText}|${countText}`;
    const now = Date.now();
    if (sig !== state.loadingLastCount) {
      state.loadingLastCount = sig;
      state.loadingStuckSince = now;
      return true;
    }

    const retryBtn = loading.querySelector('button:not([hidden])');
    if (retryBtn && /tải lại trang/i.test(retryBtn.textContent || '')) {
      if (now - state.loadingLastRetryAt >= 12000) {
        state.loadingLastRetryAt = now;
        safeClick(retryBtn);
        setAction('Lỗi tải game — tự tải lại trang...');
      }
      return true;
    }

    const stuckMs = state.loadingStuckSince ? now - state.loadingStuckSince : 0;
    if (retryBtn && stuckMs >= 8000 && state.loadingRetryCount < 2 && now - state.loadingLastRetryAt >= 5000) {
      safeClick(retryBtn);
      state.loadingRetryCount += 1;
      state.loadingLastRetryAt = now;
      setAction(`Thử tải lại tài nguyên (${state.loadingRetryCount}/2)`);
      return true;
    }

    // Bypass sớm nếu đã tải được > 0 tài nguyên mà đứng yên >= 18s (hoặc sau 2 lần retry >= 8s); reload nếu kẹt 0% >= 30s
    const mCnt = countText.match(/(\d+)\s*\/\s*(\d+)/);
    const loadedNum = mCnt ? Number(mCnt[1]) : 0;
    if (loadedNum > 0 && (stuckMs >= 18000 || (state.loadingRetryCount >= 2 && stuckMs >= 8000))) {
      try { window.localGameLoading?.finish?.(); } catch (_) {}
      loading.hidden = true;
      loading.style.display = 'none';
      setAction('Bỏ qua file kẹt, vào thẳng game');
      return true;
    }
    if (loadedNum === 0 && stuckMs >= 30000) {
      let lastLoadRel = 0;
      try { lastLoadRel = parseInt(sessionStorage.getItem('__vlm_loading_reload_at') || '0', 10) || 0; } catch (_) {}
      if (!lastLoadRel || now - lastLoadRel >= 45000) {
        try { sessionStorage.setItem('__vlm_loading_reload_at', String(now)); } catch (_) {}
        bumpRecoveryCount();
        setAction('Tải tài nguyên kẹt 0% (30s) — tự tải lại...');
        try { location.reload(); } catch (_) {}
      }
    }
    return true;
  }

  async function checkServerHealthy() {
    const now = Date.now();
    if (now - state.healthCacheAt < 4000) return state.healthCacheOk;
    let ok = false;
    try {
      const r = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(3500) });
      ok = Boolean(r && r.ok);
    } catch (_) {
      ok = false;
    }
    state.healthCacheAt = Date.now();
    state.healthCacheOk = ok;
    return ok;
  }

  async function checkEmptyMapReload(live) {
    const townBar = document.getElementById('townBar');
    if (!isInGame() || !live || live.town || live.mode === 'town' || (townBar && isVisible(townBar)) ||
        live.dead || live.inTransition || live.inWorldBossArena ||
        live.rewardBusy || live.pendingTx || live.storageFrozen ||
        document.body?.classList?.contains('u20win')) {
      state.emptyMapSince = 0;
      return false;
    }
    if (live.enemyCount !== 0 || live.rawEnemyCount !== 0) {
      state.emptyMapSince = 0;
      return false;
    }
    const now = Date.now();
    if (!state.emptyMapSince) {
      state.emptyMapSince = now;
      return false;
    }
    if (now - state.emptyMapSince < 10000) return false;
    let lastRelAt = 0;
    try {
      lastRelAt = parseInt(sessionStorage.getItem('__vlm_empty_map_reload_at') || '0', 10) || 0;
    } catch (_) {}
    if (lastRelAt && now - lastRelAt < 45000) return false;
    if (!(await checkServerHealthy())) return false;
    try {
      sessionStorage.setItem('__vlm_empty_map_reload_at', String(now));
    } catch (_) {}
    window.__VLM_GAME_ACTIONS__?.flushSaveQuick?.();
    state.emptyMapSince = 0;
    bumpRecoveryCount();
    setAction('Toàn map không có quái (10s) — tự tải lại tab...');
    try { location.reload(); } catch (_) {}
    return true;
  }

  function clearStaleRewardPendingKeys() {
    let cleared = 0;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('vltk_reward_pending:')) keys.push(k);
      }
      for (const k of keys) {
        localStorage.removeItem(k);
        cleared++;
      }
    } catch (_) {}
    try {
      if (window.localGameStorage && typeof window.localGameStorage.unfreeze === 'function') {
        window.localGameStorage.unfreeze();
      }
    } catch (_) {}
    return cleared;
  }

  async function handleRewardBlocker() {
    const blocker = findRewardBlocker();
    if (!blocker) {
      state.rewardBlockerSince = 0;
      state.rewardRetryClickAt = 0;
      state.rewardRetryClicks = 0;
      state.rewardBlockerWarn = '';
      return false;
    }

    const now = Date.now();
    if (!state.rewardBlockerSince) {
      state.rewardBlockerSince = now;
      state.rewardRetryClickAt = 0;
      state.rewardRetryClicks = 0;
    }
    const elapsed = now - state.rewardBlockerSince;

    let cnt = 0;
    let winStart = 0;
    let lastRelAt = 0;
    try {
      cnt = parseInt(sessionStorage.getItem('__vlm_rw_reload_cnt') || '0', 10) || 0;
      winStart = parseInt(sessionStorage.getItem('__vlm_rw_reload_win_start') || '0', 10) || 0;
      lastRelAt = parseInt(sessionStorage.getItem('__vlm_rw_reload_at') || '0', 10) || 0;
    } catch (_) {}

    if (!winStart || now - winStart > 600000) {
      winStart = now;
      cnt = 0;
    }

    if (cnt >= 3) {
      const waitMs = 180000;
      const sinceLastRel = lastRelAt ? (now - lastRelAt) : waitMs;
      if (sinceLastRel >= waitMs && await checkServerHealthy()) {
        clearStaleRewardPendingKeys();
        try {
          sessionStorage.setItem('__vlm_rw_reload_cnt', '0');
          sessionStorage.setItem('__vlm_rw_reload_at', String(now));
          sessionStorage.setItem('__vlm_rw_reload_win_start', String(now));
        } catch (_) {}
        state.rewardBlockerSince = 0;
        state.rewardRetryClickAt = 0;
        state.rewardRetryClicks = 0;
        state.rewardBlockerWarn = '';
        setAction('Tự dọn khóa giao dịch cũ & tải lại tab...');
        try { location.reload(); } catch (_) {}
        return true;
      }
      const remSec = Math.max(1, Math.ceil(Math.max(0, waitMs - sinceLastRel) / 1000));
      state.rewardBlockerWarn = `Khóa giao dịch lặp 3 lần — tự dọn & tải lại sau ${remSec}s`;
      setAction(state.rewardBlockerWarn);
      return true;
    }

    const recordReload = () => {
      bumpRecoveryCount();
      try {
        sessionStorage.setItem('__vlm_rw_reload_cnt', String(cnt + 1));
        sessionStorage.setItem('__vlm_rw_reload_at', String(now));
        sessionStorage.setItem('__vlm_rw_reload_win_start', String(winStart));
      } catch (_) {}
      state.rewardBlockerSince = 0;
      state.rewardRetryClickAt = 0;
      state.rewardRetryClicks = 0;
      state.rewardBlockerWarn = '';
    };

    if (blocker.isDeadlock) {
      const backoffMs = cnt === 0 ? 6000 : (cnt === 1 ? 15000 : 30000);
      const sinceLastRel = lastRelAt ? (now - lastRelAt) : backoffMs;
      if (elapsed >= backoffMs && sinceLastRel >= backoffMs) {
        if (!(await checkServerHealthy())) {
          state.rewardBlockerWarn = 'Máy chủ đang 502/bảo trì — giữ tab chờ kết nối lại...';
          setAction(state.rewardBlockerWarn);
          return true;
        }
        clearStaleRewardPendingKeys();
        recordReload();
        setAction('Lỗi khóa giao dịch — đang tự tải lại tab...');
        try { location.reload(); } catch (_) {}
        return true;
      }
      const remSec = Math.max(1, Math.ceil(Math.max(backoffMs - elapsed, lastRelAt ? Math.max(0, backoffMs - sinceLastRel) : 0) / 1000));
      state.rewardBlockerWarn = `Khóa giao dịch — tự reload sau ${remSec}s`;
      setAction(state.rewardBlockerWarn);
      return true;
    }

    if (elapsed >= 45000 && (!lastRelAt || now - lastRelAt >= 12000)) {
      if (!(await checkServerHealthy())) {
        state.rewardBlockerWarn = 'Máy chủ đang 502/bảo trì — giữ tab chờ kết nối lại...';
        setAction(state.rewardBlockerWarn);
        return true;
      }
      clearStaleRewardPendingKeys();
      recordReload();
      setAction('Giao dịch chưa xác nhận quá 45s — đang tự tải lại tab...');
      try { location.reload(); } catch (_) {}
      return true;
    }

    if (blocker.retryBtn && isVisible(blocker.retryBtn) && !blocker.retryBtn.disabled && state.rewardRetryClicks < 3 && now - state.rewardRetryClickAt >= 6000) {
      if (await checkServerHealthy()) {
        state.rewardRetryClickAt = now;
        state.rewardRetryClicks += 1;
        setAction(`Tự bấm [Thử xác nhận lại] (${state.rewardRetryClicks}/3)`);
        safeClick(blocker.retryBtn);
      } else {
        state.rewardBlockerWarn = 'Máy chủ đang 502/bảo trì — giữ tab chờ kết nối lại...';
        setAction(state.rewardBlockerWarn);
        return true;
      }
    }

    state.rewardBlockerWarn = `Giao dịch chờ xác nhận (${Math.floor(elapsed / 1000)}s/45s)`;
    return true;
  }

  function handleTabLock() {
    const box = document.getElementById('tabLockBox');
    if (!box || !isVisible(box)) return false;
    const btn = document.getElementById('tabGo');
    if (btn) {
      safeClick(btn);
      setAction('Tự mở khóa trùng tab (#tabGo)');
    }
    return true;
  }

  function handleAccountGate() {
    const gate = document.getElementById('accountGate');
    if (!gate || !isVisible(gate)) {
      state.loginBlockedReason = '';
      state.loginBackoffCount = 0;
      state.loginRetryAfter = 0;
      state.loginLastErrMsg = '';
      return false;
    }

    const msgEl = gate.querySelector('.account-message');
    const msgText = msgEl?.textContent?.trim() || '';
    if (/không đúng|không tồn tại|bị khóa vĩnh viễn|sai mật khẩu/i.test(msgText)) {
      state.loginBlockedReason = msgText;
      setAction(`Dừng đăng nhập: ${msgText}`);
      return true;
    }

    const now = Date.now();
    if (msgText && msgText !== state.loginLastErrMsg &&
        /quá nhiều|429|quá chậm|502|503|504|kết nối|timeout|không phản hồi|hết thời gian/i.test(msgText)) {
      state.loginLastErrMsg = msgText;
      state.loginBackoffCount += 1;
      const waitSec = Math.min(45, 15 * state.loginBackoffCount);
      state.loginRetryAfter = now + waitSec * 1000;
      setAction(`Máy chủ bận (${waitSec}s tự thử lại): ${msgText.slice(0, 42)}`);
      return true;
    }

    if (!state.config.autoLogin || !state.config.username || !state.config.password) {
      return true;
    }

    const uInput = document.getElementById('accountUsername') || gate.querySelector('input[name="username"]');
    const pInput = document.getElementById('accountPassword') || gate.querySelector('input[name="password"]');
    const submitBtn = gate.querySelector('#accountForm button.primary[type="submit"], button.primary[type="submit"]');

    if (submitBtn && submitBtn.disabled) return true;
    if (now < state.loginRetryAfter) {
      const rem = Math.max(1, Math.ceil((state.loginRetryAfter - now) / 1000));
      setAction(`Chờ thử lại đăng nhập (${rem}s)...`);
      return true;
    }
    if (now - state.lastLoginSubmitAt < 11000) return true;

    if (uInput && pInput && submitBtn) {
      setInputValue(uInput, state.config.username);
      setInputValue(pInput, state.config.password);
      state.lastLoginSubmitAt = now;
      state.loginLastErrMsg = '';
      safeClick(submitBtn);
      setAction(`Đang tự đăng nhập (${state.config.username})...`);
    }
    return true;
  }

  function handleCharSelect() {
    const csel = document.getElementById('csel');
    if (!csel || !isVisible(csel)) return false;
    if (!state.config.autoLogin) return true;

    const now = Date.now();
    if (now - state.lastCharGoAt < 4000) return true;

    const wantSlot = [0, 1, 2].includes(Number(state.config.characterSlot))
      ? Number(state.config.characterSlot)
      : 0;

    let slotEl = csel.querySelector(`.cs-slot[data-i="${wantSlot}"]:not(.empty)`);
    if (!slotEl) {
      slotEl = csel.querySelector('.cs-slot:not(.empty)');
    }
    const goBtn = document.getElementById('csGo');
    if (slotEl && goBtn) {
      state.lastCharGoAt = now;
      safeClick(slotEl);
      setTimeout(() => safeClick(goBtn), 250);
      setAction(`Vào nhân vật Ô ${wantSlot + 1}`);
    }
    return true;
  }

  // ==================== AUTOPILOT v622 ACTIONS ====================
  async function switchMode(targetMode) {
    const mswBtn = document.getElementById('mswBtn');
    if (!mswBtn) return false;
    safeClick(mswBtn);
    await sleep(180);
    const btn = document.querySelector(`#mswMenu button[data-msw="${targetMode}"]`);
    if (btn) {
      safeClick(btn);
      await sleep(200);
      setAction(`Chuyển chế độ: ${targetMode}`);
      return true;
    }
    return false;
  }

  async function selectFarmMap(zoneIndex, altIndex) {
    const zoneBtn = document.getElementById('u20zone');
    if (!zoneBtn) return false;
    safeClick(zoneBtn);
    await sleep(220);

    const zl = document.getElementById('u20zl');
    if (!zl) return false;

    let target = null;
    if (Number(altIndex) > 0) {
      target = zl.querySelector(`[data-za="${zoneIndex}:${altIndex}"]`);
    }
    if (!target) {
      target = zl.querySelector(`.zrow[data-z="${zoneIndex}"]`);
    }
    if (target) {
      safeClick(target);
      await sleep(200);
      setAction(`Chọn map luyện công (${zoneIndex}:${altIndex})`);
      return true;
    }
    return false;
  }

  async function runDailyGifts() {
    const giftBtn = document.getElementById('giftBtn');
    if (!giftBtn) return;
    const liveNow = readLiveGameState(null);
    if (isGameTxBusy()) return;

    await runWithTxLock(async () => {
      await withStealth(async () => {
        safeClick(giftBtn);
        await sleep(260);

        // 1. Điểm danh
        const loginTab = document.querySelector('#giftTabs button[data-g="login"]');
        if (loginTab) {
          safeClick(loginTab);
          await sleep(220);
          const claimBtns = document.querySelectorAll('#modal button:not(:disabled)');
          claimBtns.forEach((b) => {
            const t = (b.textContent || '').trim();
            if (/điểm danh|nhận/i.test(t) && b.id !== 'mClose') safeClick(b);
          });
          await waitTxIdle(4000);
        }

        // 2. Mốc cấp (#gLvAll)
        const lvmsTab = document.querySelector('#giftTabs button[data-g="lvms"]');
        if (lvmsTab && !isGameTxBusy()) {
          safeClick(lvmsTab);
          await sleep(220);
          const lvAll = document.getElementById('gLvAll');
          if (lvAll && !lvAll.disabled) {
            safeClick(lvAll);
            await waitTxIdle(4000);
          }
        }

        // 3. Mở rương Phúc Duyên (chỉ mở khi đang rảnh ngoài bãi/thành, tránh xung đột khi đang đánh Tháp/Phó bản/Sát thủ)
        const chestTab = document.querySelector('#giftTabs button[data-g="chest"]');
        if (chestTab && !isInCombatInstance(liveNow) && !isGameTxBusy()) {
          safeClick(chestTab);
          await sleep(220);
          const openBtns = document.querySelectorAll('#modal button:not(:disabled)');
          for (const b of openBtns) {
            const t = (b.textContent || '').trim();
            if (/mở|nhận/i.test(t) && b.id !== 'mClose') {
              safeClick(b);
              break;
            }
          }
          await waitTxIdle(4000);
        }
      });
    }, 3000);

    state.lastDailyGiftAt = Date.now();
    setAction('Đã kiểm tra Điểm danh / Mốc cấp / Rương');
  }

  async function runWeeklyBoss(save) {
    const actBtn = document.getElementById('actBtn');
    if (!actBtn) return false;

    let entered = false;
    await withStealth(async () => {
      safeClick(actBtn);
      await sleep(250);
      const wbTab = document.querySelector('#actTabs button[data-a="wb"]');
      if (!wbTab) return;
      safeClick(wbTab);
      await sleep(220);

      const wbClaim = document.getElementById('wbClaim');
      if (wbClaim && !wbClaim.disabled && isVisible(wbClaim)) {
        safeClick(wbClaim);
        await sleep(220);
        setAction('Nhận rương Boss tuần');
      }

      const wbGo = document.getElementById('wbGo');
      if (wbGo && !wbGo.disabled) {
        safeClick(wbGo);
        entered = true;
        await sleep(250);
        setAction('Khiêu chiến Boss tuần');
      }
    });

    state.lastWeeklyBossCheckAt = Date.now();
    return entered;
  }

  async function runDungeonCheck() {
    const actBtn = document.getElementById('actBtn');
    if (!actBtn) return false;

    let entered = false;
    await withStealth(async () => {
      safeClick(actBtn);
      await sleep(250);
      const dgTab = document.querySelector('#actTabs button[data-a="dg"]');
      if (!dgTab) return;
      safeClick(dgTab);
      await sleep(220);

      // Tìm nút vào phó bản khả dụng trong modal
      const btns = Array.from(document.querySelectorAll('#modal button:not(:disabled)'));
      const goBtn = btns.find((b) => b.id !== 'mClose' && /vào|khiêu chiến|bắt đầu/i.test(b.textContent || ''));
      if (goBtn) {
        safeClick(goBtn);
        entered = true;
        await sleep(250);
        setAction('Đang đi Phó bản (dg)');
      }
    });

    state.lastDungeonCheckAt = Date.now();
    return entered;
  }

  function resolveCombatRange() {
    const ap = state.config.autopilot;
    if (ap.towerKiteMode === 'corner') return 'CORNER';
    if (ap.towerKiteMode === 'melee') return 'MELEE';
    if (ap.towerKiteMode === 'ranged') return 'RANGED';
    if (ap.towerKiteMode === 'off') return 'OFF';

    // Tự nhận diện theo danh sách kỹ năng 90/150 trong VLM_GAME_DATA
    const data = window.VLM_GAME_DATA;
    if (data && ap.mainSkillName) {
      const targetName = String(ap.mainSkillName || '').trim().toLowerCase();
      const found = data.ALL_ATTACK_SKILLS.find((s) => String(s.name || '').trim().toLowerCase() === targetName);
      if (found) return found.range;
    }
    return 'RANGED';
  }

  function isGameAutoCombatOn(save) {
    const ctrlBtn = document.getElementById('ctrlBtn');
    if (ctrlBtn) {
      if (ctrlBtn.classList.contains('on')) return true;
      if (ctrlBtn.getAttribute('aria-pressed') === 'true') return true;
    }
    if (save && save.ctrl === 'auto') return true;
    return false;
  }

  function ensureAutoCombatEnabled() {
    if (!state.config.autopilot.ensureAutoCombat) return;
    if (state.antiLagRunning) return;
    const ctrlBtn = document.getElementById('ctrlBtn');
    if (!ctrlBtn) return;
    const txt = (ctrlBtn.textContent || '').trim();
    const isOff =
      ctrlBtn.getAttribute('aria-pressed') === 'false' ||
      (!ctrlBtn.classList.contains('on') && /tự điều khiển|manual|thủ công|tắt/i.test(`${txt} ${ctrlBtn.title || ''}`));
    if (isOff) {
      safeClick(ctrlBtn);
      setAction('Bật lại chiến đấu tự động');
    }
  }

  // ==================== THOÁT GÓC LAG (PHƯƠNG ÁN B: ZICZAC 2 NHỊP) ====================
  const ANTI_LAG_PATTERNS = [
    [['ArrowRight', 'ArrowDown'], ['ArrowRight', 'ArrowUp']],
    [['ArrowLeft', 'ArrowUp'], ['ArrowLeft', 'ArrowDown']],
    [['ArrowRight', 'ArrowUp'], ['ArrowLeft', 'ArrowUp']],
    [['ArrowLeft', 'ArrowDown'], ['ArrowRight', 'ArrowDown']],
    [['ArrowDown'], ['ArrowRight', 'ArrowDown']],
    [['ArrowUp'], ['ArrowLeft', 'ArrowUp']],
    [['ArrowRight'], ['ArrowRight', 'ArrowUp']],
    [['ArrowLeft'], ['ArrowLeft', 'ArrowDown']]
  ];

  function dispatchMoveKey(type, key) {
    try {
      const target = document.body || window;
      target.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
    } catch (_) {}
  }

  async function runAntiLagZigzag() {
    const idx = state.antiLagPatternIdx % ANTI_LAG_PATTERNS.length;
    const [step1Keys, step2Keys] = ANTI_LAG_PATTERNS[idx];
    const saveBefore = readSaveState()?.save || null;
    const wasAuto = isGameAutoCombatOn(saveBefore);

    state.antiLagRunning = true;
    setAction(`Thoát góc lag (${idx + 1}/${ANTI_LAG_PATTERNS.length})`);
    try {
      step1Keys.forEach((k) => dispatchMoveKey('keydown', k));
      await sleep(720);
      step1Keys.forEach((k) => dispatchMoveKey('keyup', k));

      await sleep(60);

      step2Keys.forEach((k) => dispatchMoveKey('keydown', k));
      await sleep(620);
      step2Keys.forEach((k) => dispatchMoveKey('keyup', k));

      await sleep(90);
      if (wasAuto) {
        const ctrlBtn = document.getElementById('ctrlBtn');
        if (ctrlBtn && !ctrlBtn.classList.contains('on')) {
          safeClick(ctrlBtn);
        }
      }
    } finally {
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach((k) => dispatchMoveKey('keyup', k));
      state.antiLagRunning = false;
      state.antiLagPatternIdx = (idx + 1) % ANTI_LAG_PATTERNS.length;
      state.antiLagStuckSince = Date.now();
    }
  }

  function resetAntiLagTracker() {
    state.antiLagStuckSince = 0;
  }

  function confirmSellAskBoxIfVisible() {
    const askBox = document.getElementById('askBox');
    if (!askBox || !isVisible(askBox)) return false;
    const txt = (askBox.textContent || '').replace(/\s+/g, ' ').trim();
    if (!/bán\s+\d+\s+món\s+đồ\s+thừa/i.test(txt)) return false;
    const btns = Array.from(askBox.querySelectorAll('button'));
    const okBtn =
      btns.find((b) => /^\s*(bán|đồng ý|xác nhận|ok)\s*$/i.test(b.textContent || '')) ||
      btns.find((b) => /bán|đồng ý|xác nhận/i.test(b.textContent || '') && !/huỷ|hủy|không|đóng/i.test(b.textContent || ''));
    if (okBtn) {
      safeClick(okBtn);
      return true;
    }
    return false;
  }

  async function checkAntiLagCorner() {
    const ap = state.config.autopilot;
    if (!ap.antiLagCorner || isManualPaused()) {
      resetAntiLagTracker();
      return;
    }
    if (state.busy || state.antiLagRunning || !isInGame()) return;
    if (document.querySelector('.world-boss-native-hud')) {
      resetAntiLagTracker();
      return;
    }

    const save = readSaveState()?.save || null;
    const live = readLiveGameState(save);
    if (live?.inWb || live?.inDg || live?.aroundActive || live?.inTower || save?.mode === 'tower') {
      resetAntiLagTracker();
      return;
    }
    const townBar = document.getElementById('townBar');
    if (townBar && isVisible(townBar)) {
      resetAntiLagTracker();
      return;
    }
    if (save?.mode === 'town' || !isGameAutoCombatOn(save)) {
      resetAntiLagTracker();
      return;
    }

    const hpText = document.getElementById('hpTxt')?.textContent?.trim() || '';
    if (/^0\s*\//.test(hpText)) {
      resetAntiLagTracker();
      return;
    }

    const now = Date.now();
    if (now - state.lastHumanAt < 4000) {
      state.antiLagStuckSince = now;
      return;
    }

    const kills = Number(save?.totalKills ?? 0);
    const xpText = document.getElementById('xpTxt')?.textContent?.trim() || '';
    const stageText = document.getElementById('stageLbl')?.textContent?.trim() || '';

    const changed =
      state.antiLagLastKills === null ||
      kills !== state.antiLagLastKills ||
      xpText !== state.antiLagLastXp ||
      stageText !== state.antiLagLastStage;

    const killedMore = state.antiLagLastKills !== null && kills > state.antiLagLastKills;
    if (changed) {
      state.antiLagLastKills = kills;
      state.antiLagLastXp = xpText;
      state.antiLagLastStage = stageText;
      state.antiLagStuckSince = now;
      if (killedMore) {
        state.antiLagPatternIdx = 0;
      }
      return;
    }

    const delaySec = Math.min(60, Math.max(5, Number(ap.antiLagDelaySec) || 12));
    if (state.antiLagStuckSince && now - state.antiLagStuckSince >= delaySec * 1000) {
      await runAntiLagZigzag();
    }
  }

  async function runAutoPilotTick() {
    if (state.busy) return;
    if (!state.config.autopilot.enabled) return;
    if (!isInGame()) return;
    if (isManualPaused()) {
      resetAntiLagTracker();
      setAction(`Tạm dừng thủ công (${formatPauseRemaining(state.manualPauseUntil - Date.now())})`);
      return;
    }

    state.busy = true;
    try {
      const ap = state.config.autopilot;
      const saveWrap = readSaveState();
      const save = saveWrap?.save || {};
      const live = readLiveGameState(save);
      const currentMode = live?.mode || save.mode || 'farm';
      const dtLimit = Number(live?.dtLimit) || 140;
      const now = Date.now();
      const overlayBusy = isUserBusyWithOverlay();

      state.inWeeklyBoss = Boolean(live?.inWb);
      ensureAutoCombatEnabled();

      // Ưu tiên cao nhất khi đang trong trận Boss tuần (75s): giữ Auto đánh liên tục, không chạy thao tác khác làm gián đoạn
      if (live?.inWb) {
        resetAntiLagTracker();
        state.wbFailCount = 0;
        const elap = Math.floor(Number(live.wbElapsed) || 0);
        const lim = Math.round(Number(live.wbLimit) || 75);
        setAction(`Đang đánh Boss tuần (${elap}/${lim}s — full DPS)`);
        return;
      }

      if (live && (live.rewardBusy || live.pendingTx || live.storageFrozen)) {
        if (!state.txFrozenSince) state.txFrozenSince = now;
        const eqVisible = Boolean(document.getElementById('equipmentRecoveryNotice') && isVisible(document.getElementById('equipmentRecoveryNotice')));
        const sqlEl = document.getElementById('sqliteStatus');
        const sqlErr = Boolean(sqlEl && !sqlEl.hidden && isVisible(sqlEl) && (sqlEl.textContent || '').trim());
        if (eqVisible || sqlErr || now - state.txFrozenSince >= 15000) {
          setAction(live.storageFrozen ? 'Chờ mở khóa lưu dữ liệu...' : 'Chờ máy chủ xác nhận giao dịch...');
        }
        // Tự bấm ngay nút "Xác nhận giao dịch Phần thưởng" / "Thử xác nhận lại" (khớp Clone v1.0.41)
        if (now - (state.lastRewardRetryClickAt || 0) >= 4000) {
          const retryBtn =
            document.getElementById('christmasRewardRetry') ||
            document.getElementById('christmasRetry') ||
            document.getElementById('localRewardRetry') ||
            Array.from(document.querySelectorAll('.christmas-warning button, #mBody button')).find((b) =>
              isVisible(b) && !b.disabled && /xác nhận giao dịch phần thưởng|thử xác nhận lại/i.test((b.textContent || '').trim())
            );
          if (retryBtn && isVisible(retryBtn) && !retryBtn.disabled) {
            state.lastRewardRetryClickAt = now;
            safeClick(retryBtn);
            setAction('Tự xác nhận giao dịch Phần thưởng');
          }
        }
        return;
      }
      state.txFrozenSince = 0;

      // 0a. Boss Hoàng Kim Thế Giới (12:00 & 22:00 GMT+7 + lịch động máy chủ)
      const wbBridge = window.__VLM_WORLD_BOSS__;
      const wbLoc = wbBridge && typeof wbBridge.getLocalState === 'function'
        ? wbBridge.getLocalState()
        : { inArena: Boolean(document.querySelector('.world-boss-native-hud')), hudEnded: false, inTown: Boolean(live?.town) };
      if (ap.doWorldBossHk === false) {
        if (wbLoc.inArena) {
          resetAntiLagTracker();
          setAction('Đang săn Boss Hoàng Kim Thế Giới');
          return;
        }
      } else if (wbBridge && typeof wbBridge.getStatus === 'function') {
        const vnNow = new Date(now + 7 * 3600000);
        const vnMins = vnNow.getUTCHours() * 60 + vnNow.getUTCMinutes();
        const wbNoticeEl = document.getElementById('worldBossNotice');
        const hasWbNotice = Boolean(wbNoticeEl && isVisible(wbNoticeEl) && (wbNoticeEl.textContent || '').trim().length > 0);
        const adHoc = state.adHocWorldBoss;
        if (adHoc && adHoc.endsAt && now > adHoc.endsAt + 120000) {
          state.adHocWorldBoss = null;
        }
        const curAdHoc = state.adHocWorldBoss;
        const inSchedWin = Boolean(curAdHoc && now >= curAdHoc.startsAt - 60000 && now <= curAdHoc.endsAt + 120000);
        const inWbHkWin = (vnMins >= 11 * 60 + 59 && vnMins <= 12 * 60 + 32) ||
                          (vnMins >= 21 * 60 + 59 && vnMins <= 22 * 60 + 32);
        const inActiveBoss = Boolean(wbLoc.inArena || state.worldBossActiveEventId);
        const nearStart = Boolean(curAdHoc && Math.abs(now - curAdHoc.startsAt) <= 60000);

        let shouldPollWb = false;
        if (inActiveBoss) {
          shouldPollWb = wbLoc.hudEnded || now >= state.worldBossNextAt;
        } else if (inWbHkWin || inSchedWin) {
          shouldPollWb = now >= state.worldBossNextAt;
        } else if (hasWbNotice || now >= state.worldBossSchedNextAt) {
          shouldPollWb = true;
          state.worldBossSchedNextAt = now + (hasWbNotice ? 60000 : 300000);
        }

        if (shouldPollWb) {
          state.worldBossNextAt = now + (inActiveBoss ? 3000 : (nearStart ? 5000 : 15000));
          const wbSt = await wbBridge.getStatus().catch(() => null);
          if (wbSt && wbSt.ok) {
            if (wbSt.startsAt && wbSt.endsAt) {
              const offset = now - (Number(wbSt.serverNow) || now);
              state.adHocWorldBoss = { startsAt: wbSt.startsAt + offset, endsAt: wbSt.endsAt + offset };
            }
            const evId = wbSt.eventId || '';
            const alreadyDone = Boolean(evId && evId === state.worldBossDoneEventId);
            if (wbSt.enabled && wbSt.live && !alreadyDone) {
              if (!state.worldBossPrevMode && ['farm', 'tower', 'quest'].includes(currentMode)) {
                state.worldBossPrevMode = currentMode;
              }
              state.worldBossActiveEventId = evId || state.worldBossActiveEventId || 'active';
              resetAntiLagTracker();
              if (!wbSt.participating && !wbSt.inArena && !overlayBusy && typeof wbBridge.openAndJoin === 'function') {
                await withStealth(() => wbBridge.openAndJoin());
              }
              state.worldBossNextAt = now + 3000;
              setAction('Đang săn Boss Hoàng Kim Thế Giới');
              return;
            }
            if ((!wbSt.live || wbSt.dead || wbLoc.hudEnded) &&
                (inActiveBoss || state.worldBossPrevMode || wbSt.inArena)) {
              if (evId) state.worldBossDoneEventId = evId;
              else if (state.worldBossActiveEventId && state.worldBossActiveEventId !== 'active') {
                state.worldBossDoneEventId = state.worldBossActiveEventId;
              }
              state.worldBossActiveEventId = '';
              if (typeof wbBridge.finishAndExitArena === 'function') {
                await wbBridge.finishAndExitArena();
              } else if (typeof wbBridge.closeArenaIfEnded === 'function') {
                wbBridge.closeArenaIfEnded();
              }
              await sleep(250);
              if (!live.dead && !overlayBusy) {
                const afterLoc = wbBridge.getLocalState ? wbBridge.getLocalState() : { inTown: Boolean(wbSt.inTown || live.town) };
                const prevM = state.worldBossPrevMode;
                state.worldBossPrevMode = null;
                state.lastMapCheckAt = 0;
                if (prevM && ['farm', 'tower', 'quest'].includes(prevM)) {
                  const backBtn = document.getElementById('bBack');
                  if (prevM === 'farm' && afterLoc.inTown && backBtn && isVisible(backBtn)) {
                    safeClick(backBtn);
                  } else if (currentMode !== prevM || afterLoc.inTown) {
                    await withStealth(() => switchMode(prevM));
                  }
                  setAction('Boss HK đã hạ — trở lại hoạt động trước đó');
                  state.worldBossNextAt = now + 5000;
                  return;
                }
              }
            }
          }
        }

        if (inActiveBoss) {
          resetAntiLagTracker();
          setAction('Đang săn Boss Hoàng Kim Thế Giới');
          return;
        }
      }

      // 0b. Đồng bộ bảo vệ phôi 5 bộ Hoàng Kim Thu Hồi Sứ + tự đổi đủ bộ lấy KNB + tự bán món trùng dư/bộ không đổi (30s/lần)
      const actionsGoldSell = window.__VLM_GAME_ACTIONS__;
      const keepGoldSetIds = (ap.autoExchangeGoldSets !== false && Array.isArray(ap.exchangeGoldSets))
        ? ap.exchangeGoldSets
        : [];
      if (actionsGoldSell && typeof actionsGoldSell.setGoldSetProtectKeys === 'function') {
        try { actionsGoldSell.setGoldSetProtectKeys(keepGoldSetIds); } catch (_) {}
      }
      if (keepGoldSetIds.length > 0 &&
          !isInCombatInstance(live) && !isGameTxBusy() && now - (state.lastGoldSetAt || 0) >= 30000 &&
          actionsGoldSell && typeof actionsGoldSell.exchangeGoldSets === 'function') {
        state.lastGoldSetAt = now;
        const exRes = await runWithTxLock(() => actionsGoldSell.exchangeGoldSets(keepGoldSetIds).catch(() => null), 5000);
        if (exRes && exRes.exchanged > 0) {
          setAction(`Đổi ${exRes.exchanged} bộ HKC (${(exRes.sets || []).join(', ')}) → +${exRes.kim} KNB`);
          return;
        }
      }
      if (Array.isArray(ap.sellSharedGoldSets) && ap.sellSharedGoldSets.length > 0 &&
          !isInCombatInstance(live) && !isGameTxBusy() && now - (state.lastSellGoldSetsAt || 0) >= 30000) {
        if (actionsGoldSell && typeof actionsGoldSell.sellSharedGoldByGroups === 'function') {
          const fallbackMap = {
            kim_phong: [36], dinh_quoc: [32, 33], thien_hoang: [35], nhu_tinh: [38],
            hiep_cot: [37], an_bang: [34], dong_sat: [30], hong_anh: [40]
          };
          const grps = [];
          const catalog = window.VLM_GAME_DATA?.SHARED_GOLD_SETS;
          for (const sid of ap.sellSharedGoldSets) {
            const found = Array.isArray(catalog) ? catalog.find((x) => x.id === sid) : null;
            const list = found ? found.grps : fallbackMap[sid];
            if (Array.isArray(list)) for (const g of list) grps.push(g);
          }
          if (grps.length > 0) {
            state.lastSellGoldSetsAt = now;
            const gsRes = await runWithTxLock(() => actionsGoldSell.sellSharedGoldByGroups(grps, keepGoldSetIds).catch(() => null), 4000);
            if (gsRes && gsRes.sold > 0) {
              setAction(`Tự bán ${gsRes.sold} món Bộ HK chung (+${gsRes.gold} lượng)`);
              return;
            }
          }
        }
      }

      // 0. Tự bán đồ không khớp lọc nếu hành trang >= 45 món (chỉ ngoài bãi/thành thị, tránh xung đột khi trong Tháp/PB/Sát thủ)
      const invCntNow = live?.invCount != null ? live.invCount : (Array.isArray(save.inv) ? save.inv.length : 0);
      if (ap.autoSellTown && confirmSellAskBoxIfVisible()) {
        state.lastSellAt = Date.now();
        setAction('Xác nhận bán đồ thừa');
        return;
      }
      if (ap.autoSellTown && invCntNow >= 45 &&
          !isInCombatInstance(live) && !isGameTxBusy() && now - state.lastSellAt > 120000) {
        const sellBtn = document.getElementById('bSellTown');
        if (sellBtn && isVisible(sellBtn) && !sellBtn.disabled) {
          await runWithTxLock(async () => {
            safeClick(sellBtn);
            state.lastSellAt = Date.now();
            setAction('Bán đồ không khớp lọc');
            await sleep(350);
            confirmSellAskBoxIfVisible();
            await sleep(150);
          });
        }
      }

      // 1. Điểm danh / Mốc cấp / Rương Phúc Duyên (kiểm tra mỗi 30 phút)
      if (ap.doDailyGifts && !overlayBusy && !isGameTxBusy() && now - state.lastDailyGiftAt > 30 * 60 * 1000) {
        await runDailyGifts();
        return;
      }

      // 1b. Tự đổi KNB hàng ngày từ Bạc (100k lượng / KNB)
      const wantKnbCap = Math.min(1000, Math.max(0, Math.floor(Number(ap.autoBuyKnbQty) || 0)));
      if (wantKnbCap > 0 && now - state.lastKnbAt > 60000 && !isInCombatInstance(live) && !live?.dead && !overlayBusy && !isGameTxBusy()) {
        const actions = window.__VLM_GAME_ACTIONS__;
        if (actions && typeof actions.getKnbStatus === 'function' && typeof actions.buyKnbBatch === 'function') {
          state.lastKnbAt = now;
          const br = await runWithTxLock(async () => {
            const knbSt = await actions.getKnbStatus().catch(() => null);
            if (!knbSt || !knbSt.ok) return null;
            const target = Math.min(wantKnbCap, knbSt.limit || 1000);
            const remain = target - (knbSt.used || 0);
            const canAfford = Math.floor((knbSt.gold || 0) / (knbSt.price || 100000));
            const batch = Math.min(remain, canAfford, 20);
            if (batch <= 0) return null;
            const res = await actions.buyKnbBatch(batch).catch(() => null);
            return res && res.ok ? { ...res, target, baseUsed: knbSt.used || 0 } : null;
          }, 3000);
          if (br && br.ok) {
            setAction(`Tự đổi +${br.bought} KNB (${br.baseUsed + br.bought}/${br.target})`);
            return;
          }
        }
      }

      // 2. Dã Tẩu / Lệnh Bài Dã Tẩu / Sát Thủ (ưu tiên nếu chưa xong giới hạn ngày)
      const dtToday = live?.dtToday != null ? live.dtToday : Number(save?.dt?.today ?? dtLimit);
      const srvLdtCap = (live?.ldtMax | 0) > 0 ? (live.ldtMax | 0) : ((live?.ldtCap | 0) > 0 ? (live.ldtCap | 0) : 100);
      const rawUseQ = Number(ap.useQtyLdt);
      const effUseCap = (ap.autoUseLdt === false) ? 0 : (Number.isFinite(rawUseQ) && rawUseQ > 0 ? Math.min(srvLdtCap, Math.floor(rawUseQ)) : srvLdtCap);
      const rawBuyQ = Number(ap.buyQtyLdt);
      const effBuyCap = !ap.autoBuyLdt ? 0 : (Number.isFinite(rawBuyQ) && rawBuyQ > 0 ? Math.min(srvLdtCap, Math.floor(rawBuyQ)) : srvLdtCap);
      const actionsLdt = window.__VLM_GAME_ACTIONS__;
      const wantAutoLdt = Boolean(ap.doQuestHelper && effUseCap > (live?.ldtUsed | 0));
      if (actionsLdt && typeof actionsLdt.setAutoLdt === 'function' && live && typeof live.autoLdt === 'boolean' && live.autoLdt !== wantAutoLdt) {
        actionsLdt.setAutoLdt(wantAutoLdt);
      }
      if (ap.doQuestHelper && dtToday < 140 && (effUseCap > 0 || effBuyCap > 0) &&
          !isInCombatInstance(live) && !isGameTxBusy() && now - state.lastLdtAt > 20000 && !overlayBusy) {
        const actions = actionsLdt;
        if (actions && typeof actions.useDaTauTicketIfReady === 'function') {
          const needUseNow = dtToday >= dtLimit && effUseCap > 0 && (live?.ldtUsed | 0) < effUseCap;
          const remByBuyCfg = effBuyCap > 0 ? Math.max(0, effBuyCap - (live?.ldtMua | 0)) : 0;
          const wantBuy = effUseCap > 0
            ? Math.min(remByBuyCfg, Math.max(0, effUseCap - (live?.ldtUsed | 0) - (live?.ldtCount | 0)))
            : remByBuyCfg;
          if ((needUseNow && (live?.ldtCount | 0) > 0) ||
              (wantBuy > 0 && (dtToday >= dtLimit || effUseCap === 0) && now - (state.lastLdtBuyFailAt || 0) >= 300000 && typeof actions.buyKtcItem === 'function')) {
            state.lastLdtAt = now;
            const ldtRes = await runWithTxLock(async () => {
              if (wantBuy > 0 && (dtToday >= dtLimit || effUseCap === 0) &&
                  now - (state.lastLdtBuyFailAt || 0) >= 300000 &&
                  typeof actions.buyKtcItem === 'function') {
                const bRes = await actions.buyKtcItem('ldt', wantBuy).catch(() => null);
                if (bRes && bRes.reason === 'limit_or_currency') {
                  state.lastLdtBuyFailAt = Date.now();
                }
                await waitTxIdle(4000);
              }
              if (needUseNow) {
                return actions.useDaTauTicketIfReady(effUseCap).catch(() => null);
              }
              return null;
            }, 3000);
            if (ldtRes && ldtRes.used) {
              setAction(`Dùng Lệnh Bài Dã Tẩu (${ldtRes.ldtUsed || '?'}/${effUseCap}, giới hạn ${ldtRes.limit})`);
              return;
            }
          }
        }
      }
      if (ap.doQuestHelper && dtToday < dtLimit) {
        if (currentMode !== 'quest') {
          state.dtTaskSince = 0;
          if (now - state.lastModeSwitchAt > 6000 && !overlayBusy) {
            state.lastModeSwitchAt = now;
            await withStealth(() => switchMode('quest'));
          }
        } else {
          // Tự động nộp tiền vạn trả nhiệm vụ Dã Tẩu (auto trong game chỉ trả khi vàng >= 20x phí)
          if (live?.dtGoldReady && !isInCombatInstance(live) && !isGameTxBusy() && !overlayBusy &&
              now - (state.lastDtGoldSubmitAt || 0) >= 5000) {
            const actionsGold = window.__VLM_GAME_ACTIONS__;
            if (actionsGold && typeof actionsGold.submitDaTauGoldIfReady === 'function') {
              state.lastDtGoldSubmitAt = now;
              const gRes = await runWithTxLock(() => actionsGold.submitDaTauGoldIfReady().catch(() => null), 2500);
              if (gRes && gRes.submitted) {
                state.dtTaskSince = 0;
                setAction('Dã Tẩu: tự nộp tiền vạn trả nhiệm vụ');
                return;
              }
            }
          }
          const sig = String(live?.dtTaskSig || '');
          if (sig && sig === state.dtTaskSig) {
            if (!state.dtTaskSince) state.dtTaskSince = now;
            if (now - state.dtTaskSince >= 30 * 60 * 1000 &&
                (live?.dtFinishUsed | 0) < 50 &&
                !isInCombatInstance(live) && !isGameTxBusy() && !overlayBusy &&
                now - (state.lastDtFinishAt || 0) >= 30000) {
              const actionsDt = window.__VLM_GAME_ACTIONS__;
              if (actionsDt && typeof actionsDt.useDaTauFinishToken === 'function') {
                state.lastDtFinishAt = now;
                const finRes = await runWithTxLock(async () => {
                  if ((live?.dthtCount | 0) < 1 && typeof actionsDt.buyKtcItem === 'function') {
                    await actionsDt.buyKtcItem('dtht', 1).catch(() => null);
                    await waitTxIdle(4000);
                  }
                  return actionsDt.useDaTauFinishToken().catch(() => null);
                }, 3000);
                if (finRes && finRes.ok) {
                  state.dtTaskSince = 0;
                  setAction('Dã Tẩu kẹt 30p — tự dùng Lệnh Hoàn Thành');
                  return;
                }
              }
            }
          } else {
            state.dtTaskSig = sig;
            state.dtTaskSince = sig ? now : 0;
          }
          setAction(`Đang chạy Dã Tẩu (${dtToday}/${dtLimit})`);
        }
        return;
      }

      // 2b. Sau Dã Tẩu: đi nốt Sát Thủ (≤ 20 lệnh bài/ngày) & thuyền Phong Lăng Độ (game tự xử lý trong chế độ Nhiệm vụ)
      if (ap.doQuestHelper && ap.doAssassinBoat !== false && questExtrasPending(live, now)) {
        if (currentMode !== 'quest') {
          if (now - state.lastModeSwitchAt > 6000 && !overlayBusy) {
            state.lastModeSwitchAt = now;
            await withStealth(() => switchMode('quest'));
          }
        } else {
          setAction(`Đang chạy Sát Thủ / Thuyền (lệnh bài ${live.lb}, thuyền ${live.boatLeft})`);
        }
        return;
      }

      // 3. Phó bản: dùng chế độ Phó Bản của game (tự vào lần lượt các phó bản còn lượt, hết lượt tự luyện công)
      if (live?.inDg) {
        setAction('Đang đánh Phó bản / Boss tuần');
        return;
      }
      if (ap.doDungeon && live?.dgAvailable) {
        if (currentMode !== 'dg') {
          if (now - state.lastModeSwitchAt > 6000 && !overlayBusy) {
            state.lastModeSwitchAt = now;
            await withStealth(() => switchMode('dg'));
          }
        } else {
          setAction('Đang đi Phó bản (chế độ Phó Bản)');
        }
        return;
      }

      // 4. Boss tuần: đánh đủ lượt (rời Tháp nếu cần, không nhảy sang Tháp giữa các lượt, boost FPS đủ 75s)
      const wbInfo = live?.wb;
      const wbCap = live?.wbMax || 3;
      const hasWbTriesLeft = Boolean(
        wbInfo && (live.lvl >= 20 || live.reborn > 0) && wbInfo.tries < wbCap
      );
      const hasWbClaim = Boolean(wbInfo && wbInfo.rank && !wbInfo.claimed);

      if (!ap.doWeeklyBoss || (!hasWbTriesLeft && !hasWbClaim)) {
        if (!hasWbTriesLeft && !hasWbClaim) state.wbFailCount = 0;
      } else {
        const actions = window.__VLM_GAME_ACTIONS__;
        if (hasWbClaim) {
          if (actions && typeof actions.claimWeeklyBoss === 'function') {
            const clRes = actions.claimWeeklyBoss();
            if (clRes && clRes.claimed) {
              setAction(`Nhận rương Boss tuần (Hạng ${clRes.rank})`);
            }
          } else if (!overlayBusy && now - state.lastWeeklyBossCheckAt > 60000) {
            await runWeeklyBoss(save);
          }
        }
        if (hasWbTriesLeft && !live.inDg && !live.inBattlefield) {
          if (now < state.lastWeeklyBossCheckAt && state.wbFailCount >= 3) {
            // Quá 3 lần vào thất bại liên tiếp -> tạm nhả để tránh kẹt vòng lặp
          } else if (now < state.wbRetryWaitUntil) {
            setAction(`Boss tuần: chuẩn bị lượt ${wbInfo.tries + 1}/${wbCap}...`);
            return;
          } else if (live.dead || (live.town && (live.tpCd || 0) > 0)) {
            state.wbRetryWaitUntil = now + 3000;
            setAction('Boss tuần: chờ hồi phục / Thổ Địa Phù...');
            return;
          } else if (live.inTower) {
            if (actions && typeof actions.exitTowerForWb === 'function') {
              actions.exitTowerForWb();
            } else if (!overlayBusy) {
              await withStealth(() => switchMode('farm'));
            }
            state.wbRetryWaitUntil = now + 2000;
            setAction('Rời Tháp tạm để đánh đủ lượt Boss tuần');
            return;
          } else {
            resetAntiLagTracker();
            let entered = false;
            if (actions && typeof actions.challengeWeeklyBoss === 'function') {
              const chRes = actions.challengeWeeklyBoss();
              entered = Boolean(chRes && chRes.challenged);
            } else if (!overlayBusy) {
              entered = await runWeeklyBoss(save);
            }
            if (entered) {
              state.inWeeklyBoss = true;
              state.wbFailCount = 0;
              state.wbRetryWaitUntil = now + 5000;
              setAction(`Khiêu chiến Boss tuần (${wbInfo.tries + 1}/${wbCap})`);
              return;
            }
            state.wbFailCount = (state.wbFailCount || 0) + 1;
            if (state.wbFailCount < 3) {
              state.wbRetryWaitUntil = now + 5000;
              setAction(`Boss tuần: thử lại lượt ${wbInfo.tries + 1}/${wbCap}...`);
              return;
            }
            state.lastWeeklyBossCheckAt = now + 5 * 60 * 1000;
          }
        }
      }

      // 5. Sau khi xong hoạt động ngày -> Luyện công (39 map) hoặc Leo Tháp (có Giới hạn tầng/ngày & Chống kẹt Tháp)
      const curLvlMain = Math.max(1, Number(live?.lvl) || Number(save?.lvl) || 1);
      if (state.towerStuckUntil > 0 && (curLvlMain > state.towerStuckLvl || now >= state.towerStuckUntil)) {
        state.towerStuckUntil = 0;
        state.towerStuckDeaths = 0;
        state.towerStuckSince = 0;
        state.towerMinEnemyHpPct = 101;
        state.towerNoDmgSince = 0;
      }
      const inTowerCooldown = Boolean(ap.towerAntiStuck && state.towerStuckUntil > now);
      const towerCdRemMin = inTowerCooldown ? Math.max(1, Math.ceil((state.towerStuckUntil - now) / 60000)) : 0;

      const liveTowerBest = Math.max(0, Math.floor(Number(live?.towerBest) || 0));
      const liveReadyForTd = Boolean(live && (Number(live.lvl) > 0 || live.characterId));
      const vnDayKey = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
      const tdKey = 'vlm_tower_daily_v1_' + String(live?.characterId || 'default');
      let td = null;
      try {
        const rawTd = localStorage.getItem(tdKey);
        if (rawTd) {
          const parsedTd = JSON.parse(rawTd);
          if (parsedTd && parsedTd.date === vnDayKey && typeof parsedTd.startFloor === 'number' && parsedTd.startFloor >= 0) {
            td = {
              date: vnDayKey,
              startFloor: Math.floor(parsedTd.startFloor),
              maxBest: Math.max(Math.floor(parsedTd.startFloor), Math.floor(Number(parsedTd.maxBest) || 0))
            };
          }
        }
      } catch (_) {}
      if (!td && liveReadyForTd) {
        td = { date: vnDayKey, startFloor: liveTowerBest, maxBest: liveTowerBest };
      }
      if (td && liveTowerBest > td.maxBest) {
        td.maxBest = liveTowerBest;
      }
      if (td) {
        try { localStorage.setItem(tdKey, JSON.stringify(td)); } catch (_) {}
      }
      const effectiveBest = td ? Math.max(liveTowerBest, td.maxBest) : liveTowerBest;
      const towerTodayCount = (td && effectiveBest >= td.startFloor) ? (effectiveBest - td.startFloor) : 0;
      const towerDailyLimit = Math.max(0, Math.floor(Number(ap.towerDailyLimit) || 0));
      const reachedTowerDailyLimit = Boolean(
        ap.afterDailyMode === 'tower' &&
        towerDailyLimit > 0 &&
        (towerTodayCount >= towerDailyLimit || live?.towerDailyCapped === true) &&
        ap.towerAfterLimitMode !== 'keep'
      );

      if (ap.afterDailyMode === 'tower' && !inTowerCooldown && !reachedTowerDailyLimit) {
        if (currentMode !== 'tower') {
          if (now - state.lastModeSwitchAt > 6000 && !overlayBusy) {
            state.lastModeSwitchAt = now;
            await withStealth(() => switchMode('tower'));
          }
        } else {
          if (ap.towerAntiStuck && live?.inTower && !overlayBusy && !live?.inWorldBossArena) {
            const curFl = (Number(live.towerCurFloor) || 0) > 0 ? Number(live.towerCurFloor) : (Number(live.towerBest) || 0);
            if (!state.towerStuckSince || curFl !== state.towerStuckFloor) {
              state.towerStuckFloor = curFl;
              state.towerStuckSince = now;
              state.towerStuckDeaths = 0;
              state.towerMinEnemyHpPct = 101;
              state.towerNoDmgSince = now;
            }
            const hpPct = (typeof live.towerEnemyHpPct === 'number' && Number.isFinite(live.towerEnemyHpPct))
              ? live.towerEnemyHpPct
              : -1;
            if (live.enemyCount <= 0 || live.dead || live.inTransition) {
              state.towerNoDmgSince = now;
            } else if (hpPct >= 0 && (state.towerMinEnemyHpPct > 100 || hpPct <= state.towerMinEnemyHpPct - 2)) {
              state.towerMinEnemyHpPct = hpPct;
              state.towerNoDmgSince = now;
            }
            const isDeadTower = Boolean(live.dead);
            if (isDeadTower && !state.towerLastDead) state.towerStuckDeaths++;
            state.towerLastDead = isDeadTower;
            const maxFloorMin = curFl >= 6000 ? 35 : (curFl >= 3000 ? 25 : (curFl >= 1000 ? 15 : 8));
            const stuckByDeaths = state.towerStuckDeaths >= 3;
            const stuckByNoDmg = hpPct >= 0 && state.towerNoDmgSince > 0 && (now - state.towerNoDmgSince >= 3 * 60000);
            const bossAlmostDead = hpPct >= 0 && hpPct < 20 && (now - (state.towerNoDmgSince || 0) < 90000);
            const stuckByTime = state.towerStuckSince > 0 && (now - state.towerStuckSince >= maxFloorMin * 60000) && !bossAlmostDead;
            if (stuckByDeaths || stuckByNoDmg || stuckByTime) {
              const cdMin = Math.max(2, Math.min(180, Number(ap.towerStuckCooldownMin) || 10));
              state.towerStuckUntil = now + cdMin * 60000;
              state.towerStuckLvl = curLvlMain;
              state.towerStuckReason = stuckByDeaths
                ? `chết ${state.towerStuckDeaths} lần tầng ${curFl}`
                : (stuckByNoDmg ? `3p không giảm HP tầng ${curFl}` : `${maxFloorMin}p kẹt tầng ${curFl}`);
              state.towerStuckDeaths = 0;
              state.towerStuckSince = 0;
              state.towerMinEnemyHpPct = 101;
              state.towerNoDmgSince = 0;
              const actions = window.__VLM_GAME_ACTIONS__;
              if (actions && typeof actions.exitTowerForWb === 'function') actions.exitTowerForWb();
              else await withStealth(() => switchMode('farm'));
              setAction(`Rút khỏi Tháp (${state.towerStuckReason}) · nghỉ ${cdMin}p`);
              return;
            }
          }
          const rangeType = resolveCombatRange();
          const flTag = towerDailyLimit > 0 ? ` · ${towerTodayCount}/${towerDailyLimit}t` : '';
          setAction(
            (rangeType === 'OFF'
              ? 'Đang Leo Tháp (Tắt né)'
              : rangeType === 'CORNER'
                ? 'Đang Leo Tháp (Ôm góc)'
                : `Đang Leo Tháp (Né vòng: ${rangeType})`) + flTag
          );
        }
      } else {
        if (ap.afterDailyMode === 'tower' && (inTowerCooldown || reachedTowerDailyLimit)) {
          if (live?.inTower) {
            const actions = window.__VLM_GAME_ACTIONS__;
            if (actions && typeof actions.exitTowerForWb === 'function') actions.exitTowerForWb();
            else if (now - state.lastModeSwitchAt > 5000 && !overlayBusy) {
              state.lastModeSwitchAt = now;
              await withStealth(() => switchMode('farm'));
            }
            setAction(reachedTowerDailyLimit
              ? `Đủ ${towerTodayCount}/${towerDailyLimit}t Tháp · chuyển Luyện công...`
              : `Rút khỏi Tháp (nghỉ ${towerCdRemMin}p)...`);
            return;
          }
          if (!reachedTowerDailyLimit && ap.doAssassinBoat !== false && live?.lb > 0 && live?.lbOk && !live?.dead) {
            if (currentMode !== 'quest' && now - state.lastModeSwitchAt > 6000 && !overlayBusy) {
              state.lastModeSwitchAt = now;
              await withStealth(() => switchMode('quest'));
            }
            setAction(`Nghỉ kẹt Tháp (${towerCdRemMin}p) · xả Sát Thủ (LB:${live.lb})`);
            return;
          }
        }
        const towerSuffix = reachedTowerDailyLimit
          ? ` · Đủ ${towerTodayCount}/${towerDailyLimit}t Tháp`
          : ((ap.afterDailyMode === 'tower' && inTowerCooldown) ? ` · Nghỉ Tháp ${towerCdRemMin}p` : '');
        if (currentMode !== 'farm') {
          if (now - state.lastModeSwitchAt > 6000 && !overlayBusy) {
            state.lastModeSwitchAt = now;
            await withStealth(() => switchMode('farm'));
          }
        }
        if (live?.aroundActive) {
          setAction('Đang đánh quanh điểm');
          return;
        }
        const isAutoLevel = Boolean(ap.farmAutoByLevel);
        const curLvl = Math.max(1, Number(live?.lvl) || Number(save?.lvl) || 1);
        const resolvedMap = isAutoLevel
          ? (window.VLM_GAME_DATA?.resolveTrainingMapForLevel?.(curLvl) || {
              zone: Math.min(19, Math.max(0, Math.floor(curLvl / 10))),
              alt: 0,
              name: ''
            })
          : null;
        const wantZone = isAutoLevel ? resolvedMap.zone : (Number(ap.farmZone) || 0);
        const wantAlt = isAutoLevel ? 0 : (Number(ap.farmAlt) || 0);
        const mapLabel = isAutoLevel
          ? `Theo cấp Lv.${curLvl}: ${resolvedMap?.name || `Map ${wantZone}:0`}`
          : `Map ${wantZone}:${wantAlt}`;
        const matchesAutoFallback = Boolean(
          isAutoLevel &&
          state.autoLevelFallback &&
          state.autoLevelFallback.idealZone === wantZone &&
          Date.now() - (state.autoLevelFallback.at || 0) < 90000 &&
          live &&
          live.zone === state.autoLevelFallback.actualZone &&
          (Number(live.alt) || 0) === 0
        );
        const alreadyOnMap =
          live &&
          live.zone !== null &&
          !live.town &&
          !live.inDg &&
          !live.inTower &&
          ((live.zone === wantZone && (Number(live.alt) || 0) === wantAlt) || matchesAutoFallback);
        const checkIntervalMs = isAutoLevel ? 15 * 1000 : 60 * 1000;
        if (alreadyOnMap) {
          state.lastMapCheckAt = now;
          if (isAutoLevel && live.zone === wantZone && (Number(live.alt) || 0) === 0) {
            state.autoLevelFallback = null;
          }
          setAction(`Đang Luyện công (${mapLabel})${towerSuffix}`);
        } else if (now - state.lastMapCheckAt > checkIntervalMs) {
          state.lastMapCheckAt = now;
          const actions = window.__VLM_GAME_ACTIONS__;
          let switched = false;
          if (actions && typeof actions.selectZone === 'function') {
            const res = actions.selectZone(wantZone, wantAlt, isAutoLevel);
            if (res && res.ok) {
              switched = true;
              if (isAutoLevel && res.zone !== wantZone) {
                state.autoLevelFallback = { idealZone: wantZone, actualZone: res.zone, at: now };
                setAction(`Luyện công (${res.name || `Map ${res.zone}:0`} — thay cho ${resolvedMap?.name || `Map ${wantZone}:0`})`);
              } else {
                state.autoLevelFallback = null;
                setAction(`Đang Luyện công (${mapLabel})${towerSuffix}`);
              }
            }
          }
          if (!switched && !overlayBusy) {
            await withStealth(() => selectFarmMap(wantZone, wantAlt));
          }
        } else {
          setAction(`Đang Luyện công (${mapLabel})${towerSuffix}`);
        }
      }
    } catch (err) {
      state.lastError = String(err);
    } finally {
      state.busy = false;
    }
  }

  // ==================== TỰ DÙNG & TỰ MUA KTC TIÊN THẢO LỘ / ĐẶC BIỆT / QUẾ HOA TỬU ====================
  async function checkAutoUseBuffs() {
    if (isManualPaused()) return;
    const ap = state.config.autopilot;
    const anyActive = ap.autoUseTtsp || ap.autoUseTt || ap.autoUseQht || ap.autoBuyTtsp || ap.autoBuyTt || ap.autoBuyQht;
    if (!anyActive || state.buffBusy) return;
    if (state.inWeeklyBoss || readLiveGameState(null)?.inWb) return;
    if (!isInGame()) return;
    const bridge = window.__VLM_GAME_BUFFS__;
    if (!bridge || typeof bridge.getState !== 'function' || typeof bridge.useBuffBottle !== 'function') return;

    const st = bridge.getState();
    if (!st) return;

    const now = Date.now();
    const specs = [
      {
        enabled: ap.autoUseTtsp || ap.autoBuyTtsp,
        autoBuy: Boolean(ap.autoBuyTtsp),
        buyQty: Math.min(100, Math.max(1, Math.floor(Number(ap.buyQtyTtsp) || 1))),
        itemKey: 'ttsp',
        rem: st.tt2Rem,
        count: st.ttspCount,
        label: 'Tiên Thảo Lộ Đặc Biệt'
      },
      {
        enabled: ap.autoUseTt || ap.autoBuyTt,
        autoBuy: Boolean(ap.autoBuyTt),
        buyQty: Math.min(100, Math.max(1, Math.floor(Number(ap.buyQtyTt) || 1))),
        itemKey: 'tt',
        rem: st.ttRem,
        count: st.ttCount,
        label: 'Tiên Thảo Lộ'
      },
      {
        enabled: ap.autoUseQht || ap.autoBuyQht,
        autoBuy: Boolean(ap.autoBuyQht),
        buyQty: Math.min(100, Math.max(1, Math.floor(Number(ap.buyQtyQht) || 1))),
        itemKey: 'qht',
        rem: st.luckRem,
        count: st.qhtCount,
        label: 'Quế Hoa Tửu'
      }
    ];

    state.buffBusy = true;
    try {
      for (const s of specs) {
        if (!s.enabled || s.rem > 0) continue;

        // Ưu tiên 1: Dùng bình sẵn có trong Hành trang trước
        if (s.count > 0) {
          if (now - (state.lastBuffUseAt[s.itemKey] || 0) < 6000) continue;
          state.lastBuffUseAt[s.itemKey] = now;
          const res = bridge.useBuffBottle(s.itemKey);
          if (res && res.ok) {
            setAction(`Tự dùng 1 ${s.label}`);
          }
          return;
        }

        // Ưu tiên 2: Hành trang hết (0 bình) -> mới tự mua trong Kỳ Trân Các
        if (s.autoBuy && typeof bridge.buyAndUseFromKtc === 'function') {
          if (isGameTxBusy() || state.txBusy || Date.now() < state.txCooldownUntil) return;
          if (now - (state.lastBuffBuyFailAt[s.itemKey] || 0) < 300000) continue;
          if (now - (state.lastBuffBuyAt[s.itemKey] || 0) < 15000) continue;
          state.lastBuffBuyAt[s.itemKey] = now;
          const buyRes = await runWithTxLock(() => bridge.buyAndUseFromKtc(s.itemKey, s.buyQty), 3000);
          if (buyRes && buyRes.ok) {
            state.lastBuffBuyFailAt[s.itemKey] = 0;
            setAction(`KTC: mua & dùng ${buyRes.bought} ${s.label}`);
            return;
          }
          if (buyRes && buyRes.reason === 'limit_or_currency') {
            state.lastBuffBuyFailAt[s.itemKey] = now;
          }
        }
      }
    } finally {
      state.buffBusy = false;
    }
  }

  // ==================== HOẠT ĐỘNG EV: GIÁNG SINH GIANG HỒ (API + LẬP LỊCH GIỜ SERVER) ====================
  function computeNextChristmasDelayMs(s, ap, slot) {
    const now = Number(s.serverNow) || Date.now();
    const candidates = [];

    if (Number.isSafeInteger(s.nextDayAt) && s.nextDayAt > now) {
      candidates.push(s.nextDayAt + 10000);
    }
    if (ap.evChristmasEscort && s.run && s.run.slot === slot && Number.isSafeInteger(s.run.ready_at)) {
      candidates.push(s.run.ready_at + 3000);
    }
    if (ap.evChristmasBoss && s.boss) {
      const round = s.boss.round;
      if (round && round.phase === 'upcoming' && Number.isSafeInteger(round.startsAt)) {
        candidates.push(round.startsAt + 3000);
      }
      if (round && round.phase === 'active' && !s.boss.escortedToday && s.run && s.run.slot === slot && Number.isSafeInteger(s.run.ready_at)) {
        candidates.push(s.run.ready_at + 3000);
      }
      for (const entry of s.boss.entries || []) {
        if (!entry || entry.claimed || entry.slot !== slot || entry.phase === 'escaped') continue;
        if (entry.readyAt > now) {
          candidates.push(entry.readyAt + 5000);
        } else if (entry.defeatedAt === null && round && round.id === entry.id && round.phase === 'active') {
          candidates.push(now + 60000);
        }
      }
    }

    const future = candidates.filter((t) => Number.isFinite(t) && t > now);
    const baseDelay = future.length ? Math.min(...future) - now : 15 * 60 * 1000;
    const clamped = Math.min(30 * 60 * 1000, Math.max(15000, baseDelay));
    const jitter = (Number(state.config.tabIndex) || 0) * 900 + Math.floor(Math.random() * 2500);
    return clamped + jitter;
  }

  async function checkChristmasEvent() {
    if (isManualPaused()) return;
    const ap = state.config.autopilot;
    if (!(ap.evChristmasCheckIn || ap.evChristmasEscort || ap.evChristmasBoss || ap.evChristmasTree)) return;
    if (state.inWeeklyBoss || readLiveGameState(null)?.inWb) return;
    if (state.christmasBusy || state.txBusy || Date.now() < state.txCooldownUntil || state.exitingGame || !isInGame() || isGameTxBusy()) return;

    const nowWall = Date.now();
    if (nowWall < state.christmasNextCheckAt) return;

    const bridge = window.__VLM_CHRISTMAS__;
    if (!bridge || typeof bridge.getContext !== 'function') return;

    const ctx = bridge.getContext();
    if (!ctx.ok || ctx.panelOpen || ctx.rewardBusy) {
      state.christmasNextCheckAt = nowWall + 15000;
      return;
    }

    state.christmasBusy = true;
    state.txBusy = true;
    try {
      if (ctx.hasPending) {
        if (ctx.pendingSlot === ctx.slot && nowWall - state.christmasLastPendingRetryAt >= 30000) {
          state.christmasLastPendingRetryAt = nowWall;
          const retryRes = await bridge.runAction(null, 'christmas-2026', true);
          if (retryRes && retryRes.ok) {
            setAction('EV Noel: Đã xác nhận giao dịch chờ');
            state.christmasNextCheckAt = Date.now() + 2500;
            return;
          }
        }
        state.christmasNextCheckAt = Date.now() + 30000;
        return;
      }

      const res = await bridge.fetchState();
      if (!res || !res.ok || !res.state) {
        state.christmasNextCheckAt = Date.now() + 60000;
        return;
      }

      const s = res.state;
      const slot = res.slot;
      const sNow = Number(s.serverNow) || Date.now();
      const enabled = s.phase === 'active';
      const canRedeem = (enabled || s.phase === 'redeem') && (!s.redeemUntil || sNow < s.redeemUntil);

      if (s.phase === 'closed' || s.phase === 'draft' || s.phase === 'paused') {
        state.christmasNextCheckAt = Date.now() + 30 * 60 * 1000;
        return;
      }

      // 1. Điểm danh (+ tự nhận mốc 3 / 5 / 7 ngày)
      if (ap.evChristmasCheckIn) {
        const attended = Number(s.wallet?.attendance) || 0;
        if (enabled && !s.daily?.checked_in && attended < 11) {
          const act = await bridge.runAction({ action: 'check-in' }, s.seasonId, false);
          if (act && act.ok) {
            setAction('EV Noel: Điểm danh +10 Chuông');
            state.christmasNextCheckAt = Date.now() + 2500;
            return;
          }
        }
        if (canRedeem && Array.isArray(s.milestones)) {
          const ms = s.milestones.find((e) => e && !e.claimed && attended >= e.days);
          if (ms) {
            const act = await bridge.runAction({ action: 'milestone', days: ms.days }, s.seasonId, false);
            if (act && act.ok) {
              setAction(`EV Noel: Nhận mốc ${ms.days} ngày (Thư)`);
              state.christmasNextCheckAt = Date.now() + 2500;
              return;
            }
          }
        }
      }

      // 1b. Cây Thông: nhận quà mốc đã mở (chỉ khi bạn đã tự góp đủ Chuông tối thiểu, không tự góp)
      if (ap.evChristmasTree && canRedeem && s.tree && Array.isArray(s.tree.milestones) && s.tree.contributed >= s.tree.minimum) {
        const tm = s.tree.milestones.find((e) => e && !e.claimed && s.tree.total >= e.threshold);
        if (tm) {
          const act = await bridge.runAction({ action: 'tree-claim', reward: tm.key }, s.seasonId, false);
          if (act && act.ok) {
            setAction(`EV Noel: Nhận quà Cây Thông (${tm.name || tm.key})`);
            state.christmasNextCheckAt = Date.now() + 2500;
            return;
          }
        }
      }

      // 2. Hộ tống — Nhận Chuông (3 chuyến/ngày)
      if (ap.evChristmasEscort) {
        if (s.run && s.run.slot === slot && sNow >= s.run.ready_at && canRedeem) {
          const act = await bridge.runAction({ action: 'claim', runId: s.run.id }, s.seasonId, false);
          if (act && act.ok) {
            setAction('EV Noel: Nhận 20 Chuông Hộ tống');
            state.christmasNextCheckAt = Date.now() + 2500;
            return;
          }
        }
        const dailyRuns = Number(s.daily?.runs) || 0;
        const totalRuns = Number(s.wallet?.runs_started) || 0;
        if (!s.run && enabled && dailyRuns < 3 && totalRuns < 33) {
          const act = await bridge.runAction({ action: 'start' }, s.seasonId, false);
          if (act && act.ok) {
            setAction(`EV Noel: Bắt đầu Hộ tống (${dailyRuns + 1}/3)`);
            state.christmasNextCheckAt = Date.now() + 2500;
            return;
          }
        }
      }

      // 3. Boss Tuyết Ma (12h & 20h VN)
      if (ap.evChristmasBoss && s.boss) {
        const boss = s.boss;
        const round = boss.round;
        if (
          enabled &&
          round &&
          round.phase === 'active' &&
          boss.escortedToday &&
          sNow + boss.waitMs <= round.endsAt &&
          !(boss.entries || []).some((e) => e && e.id === round.id)
        ) {
          const act = await bridge.runAction({ action: 'boss-join', runId: round.id }, s.seasonId, false);
          if (act && act.ok) {
            setAction('EV Noel: Tham chiến Boss Tuyết Ma (5p)');
            state.christmasNextCheckAt = Date.now() + 2500;
            return;
          }
        }
        if (canRedeem && Array.isArray(boss.entries)) {
          const claimable = boss.entries.find(
            (e) => e && !e.claimed && e.slot === slot && e.readyAt <= sNow && e.defeatedAt !== null
          );
          if (claimable) {
            const act = await bridge.runAction({ action: 'boss-claim', runId: claimable.id }, s.seasonId, false);
            if (act && act.ok) {
              setAction('EV Noel: Nhận quà Boss Tuyết Ma (Thư)');
              state.christmasNextCheckAt = Date.now() + 2500;
              return;
            }
          }
        }
      }

      state.christmasNextCheckAt = Date.now() + computeNextChristmasDelayMs(s, ap, slot);
    } catch (_) {
      state.christmasNextCheckAt = Date.now() + 60000;
    } finally {
      state.christmasBusy = false;
      state.txBusy = false;
      state.txCooldownUntil = Date.now() + 2500;
    }
  }

  // ==================== TỰ MỞ HỒNG BAO / ĐẠI HỒNG BAO & NHẬN THÀNH TỰU (API PHẦN THƯỞNG) ====================
  async function checkRewardsAuto() {
    if (isManualPaused()) return;
    const ap = state.config.autopilot;
    if (!ap.autoRewards || state.rewardsBusy || state.exitingGame || !isInGame()) return;
    if (state.inWeeklyBoss || readLiveGameState(null)?.inWb) return;
    const nowWall = Date.now();
    if (nowWall < state.rewardsNextAt) return;
    const bridge = window.__VLM_EXTRAS__;
    if (!bridge || typeof bridge.getRewardInfo !== 'function') return;
    if (typeof bridge.inCombatInstance === 'function' && bridge.inCombatInstance()) {
      state.rewardsNextAt = nowWall + 30000;
      return;
    }
    if (bridge.busy() || nowWall - state.lastHumanAt < 4000) {
      state.rewardsNextAt = nowWall + 15000;
      return;
    }
    state.rewardsBusy = true;
    state.txBusy = true;
    try {
      const info = await bridge.getRewardInfo();
      if (!info || !info.ok) {
        state.rewardsNextAt = Date.now() + 5 * 60 * 1000;
        return;
      }
      if (info.dhbOpenable) {
        const r = await bridge.openWallet('dhb');
        if (r && r.ok) {
          setAction('Mở Đại Hồng Bao');
          state.rewardsNextAt = Date.now() + 4000;
          return;
        }
      }
      if (info.hbOpenable) {
        const r = await bridge.openWallet('hb');
        if (r && r.ok) {
          setAction('Mở Hồng Bao');
          state.rewardsNextAt = Date.now() + 4000;
          return;
        }
      }
      if (info.achReady > 0) {
        const r = await bridge.claimAchievements();
        if (r && r.ok) {
          setAction(`Nhận Thành tựu (${info.achReady})`);
          state.rewardsNextAt = Date.now() + 4000;
          return;
        }
      }
      state.rewardsNextAt = Date.now() + 30 * 60 * 1000;
    } finally {
      state.rewardsBusy = false;
      state.txBusy = false;
      state.txCooldownUntil = Date.now() + 2500;
    }
  }

  function pruneChatDom() {
    const ids = ['chatLines', 'u20lines', 'logBox', 'u20log'];
    for (const id of ids) {
      const box = document.getElementById(id);
      if (!box || !box.children) continue;
      let extra = box.children.length - 25;
      while (extra > 0 && box.firstElementChild) {
        box.removeChild(box.firstElementChild);
        extra--;
      }
    }
  }

  // ==================== MAIN LOOP ====================
  setInterval(async () => {
    if (state.exitingGame || state.loopRunning) return;
    state.loopRunning = true;
    try {
      // 0. Xử lý màn hình phiên kết thúc / sai lệch trang bị / khóa giao dịch trước mọi bước khác
      if (handleSessionAndRecoveryNotices()) {
        state.inGameCleanSince = 0;
        state.emptyMapSince = 0;
        return;
      }
      if (await handleRewardBlocker()) {
        state.inGameCleanSince = 0;
        state.emptyMapSince = 0;
        return;
      }

      // 1. Xử lý các màn hình trước khi vào game
      if (handleLoadingScreen() || handleTabLock() || handleAccountGate() || handleCharSelect()) {
        state.inGameCleanSince = 0;
        state.emptyMapSince = 0;
        return;
      }

      // 1b. Phát hiện toàn map không có quái liên tục >= 10s -> tải lại tab
      if (await checkEmptyMapReload(readLiveGameState(null))) {
        return;
      }

      // Vào game ổn định liên tục >= 60s -> reset bộ đếm khôi phục trang bị; >= 2 phút -> reset bộ đếm khóa giao dịch
      if (isInGame()) {
        if (!state.inGameCleanSince) state.inGameCleanSince = Date.now();
        else {
          const cleanElapsed = Date.now() - state.inGameCleanSince;
          if (cleanElapsed >= 60000) {
            try {
              sessionStorage.removeItem('__vlm_equip_recover_cnt');
              sessionStorage.removeItem('__vlm_equip_recover_win_start');
            } catch (_) {}
          }
          if (cleanElapsed >= 120000) {
            try {
              if (sessionStorage.getItem('__vlm_rw_reload_cnt') !== '0') {
                sessionStorage.setItem('__vlm_rw_reload_cnt', '0');
              }
            } catch (_) {}
          }
        }
      } else {
        state.inGameCleanSince = 0;
      }

      state.inWeeklyBoss = Boolean(readLiveGameState(null)?.inWb);

      // 2. Trong game: tự đóng modal/menu khi rảnh (không tự bật full màn hình)
      checkIdleAutoClose();
      if (state.config.ultraLight && isInGame() && !state.busy && !document.body.classList.contains('compact')) {
        syncFullscreenMode(true, true);
      }

      // 2b. Dọn DOM chat/log mỗi 30s & xả cache map/canvas/audio cũ mỗi 5 phút
      const memNow = Date.now();
      if (isInGame()) {
        if (!state.lastDomPruneAt || memNow - state.lastDomPruneAt >= 30000) {
          state.lastDomPruneAt = memNow;
          pruneChatDom();
        }
        if (!state.lastMemTrimAt || memNow - state.lastMemTrimAt >= 300000) {
          state.lastMemTrimAt = memNow;
          try { window.__VLM_MEM_TRIM__?.(false); } catch (_) {}
        }
      }

      // 3. Chống kẹt góc lag (chạy độc lập nếu bật trong Tuỳ Chọn)
      checkAntiLagCorner();

      // 4. Chạy tuần tự các tác vụ có tương tác server (tránh bắn song song trong cùng 1 nhịp 2s)
      await checkAutoUseBuffs().catch(() => {});
      await checkChristmasEvent().catch(() => {});
      await checkRewardsAuto().catch(() => {});
      await runAutoPilotTick();
    } finally {
      state.loopRunning = false;
    }
  }, 2000);

  // ==================== BRIDGE API ====================
  window.__VLM_PC_BRIDGE__ = {
    updateConfig(nextCfg) {
      if (!nextCfg) return;
      const prevUltra = Boolean(state.config.ultraLight);
      const prevAp = state.config.autopilot || {};
      const nextAp = nextCfg.autopilot || {};
      const christmasEnabledNow =
        (!prevAp.evChristmasCheckIn && nextAp.evChristmasCheckIn) ||
        (!prevAp.evChristmasEscort && nextAp.evChristmasEscort) ||
        (!prevAp.evChristmasBoss && nextAp.evChristmasBoss) ||
        (!prevAp.evChristmasTree && nextAp.evChristmasTree);
      if (!prevAp.autoRewards && nextAp.autoRewards) state.rewardsNextAt = 0;
      state.config = {
        ...state.config,
        ...nextCfg,
        autopilot: {
          ...state.config.autopilot,
          ...nextAp
        }
      };
      if (christmasEnabledNow) {
        state.christmasNextCheckAt = 0;
      }
      const prevDprCap = window.__VLM_DPR_CAP__;
      const effectiveMode = state.config.ultraLight ? 'ultra-light' : (state.config.viewMode || 'normal');
      ensureBaseLayoutFix();
      applyViewMode(effectiveMode);
      syncFullscreenMode(Boolean(state.config.ultraLight), prevUltra);
      window.__VLM_SKIP_DRAW__ = Boolean(state.config.ultraLight);
      window.__VLM_AUDIO_MUTED__ = Boolean(nextCfg.muted || state.config.ultraLight);
      if (window.__VLM_AUDIO_MUTED__) {
        try { window.__VLM_MEM_TRIM__?.(false); } catch (_) {}
      }
      window.__VLM_DPR_CAP__ = Number(state.config.dprCap) || 1;
      if (prevDprCap !== window.__VLM_DPR_CAP__) {
        try { window.dispatchEvent(new Event('resize')); } catch (_) {}
      }
      window.__VLM_TARGET_PRIO__ = state.config.autopilot.targetPriority || 'near';
      window.__VLM_TOWER_KITE__ = state.config.autopilot.towerKiteMode || 'auto';
      window.__VLM_COMBAT_RANGE__ = resolveCombatRange();
      if (state.config.autopilot.enabled ||
          prevAp.farmAutoByLevel !== nextAp.farmAutoByLevel ||
          prevAp.farmZone !== nextAp.farmZone ||
          prevAp.farmAlt !== nextAp.farmAlt) {
        // Reset mốc map để áp dụng map mới ngay khi người dùng đổi cấu hình
        state.lastMapCheckAt = 0;
        state.autoLevelFallback = null;
      }
    },
    getStatus() {
      return readTelemetry();
    },
    gracefulExitGame() {
      return gracefulExitGame();
    },
    setManualPause(seconds) {
      const sec = Math.max(0, Math.floor(Number(seconds) || 0));
      state.manualPauseUntil = sec > 0 ? Date.now() + sec * 1000 : 0;
      const remSec = Math.max(0, Math.ceil((state.manualPauseUntil - Date.now()) / 1000));
      if (remSec > 0) setAction(`Tạm dừng thủ công (${formatPauseRemaining(remSec * 1000)})`);
      else setAction('Đã hủy tạm dừng thủ công');
      return { paused: remSec > 0, remSec };
    },
    triggerQuickAction(actionName) {
      if (actionName === 'sell') {
        if (!confirmSellAskBoxIfVisible()) {
          safeClick(document.getElementById('bSellTown'));
          setTimeout(() => confirmSellAskBoxIfVisible(), 350);
        }
      }
      else if (actionName === 'back') safeClick(document.getElementById('bBack'));
      else if (actionName === 'ride') safeClick(document.getElementById('rideBtn'));
      else if (actionName === 'ctrl') safeClick(document.getElementById('ctrlBtn'));
      else if (actionName === 'compact') safeClick(document.getElementById('compactBtn'));
      else if (actionName === 'closeModal') closeAllOverlays();
    }
  };
})();
