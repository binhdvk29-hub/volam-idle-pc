// Preload cho <webview> — Chạy trước bootstrap.js để hỗ trợ chọn mục tiêu ưu tiên (Gần nhất / Nhiệm vụ / Boss 3 cấp)
const { webFrame, ipcRenderer } = require('electron');

function patchGameScriptSource(code) {
  let patched = code;

  const isSatThuHelper =
    'var __vlmIsSatThu = (s) => Boolean(s && (s.sat || s.satG || /sát thủ/i.test(s.n || "") || /^hộ vệ\\s*·/i.test(s.n || "")));\n' +
    'var __vlmDoingSatThu = () => o.mode === "quest" && !!l.sat && !l.dg && !l.tower && !l.battlefield;\n';

  const oDAnchor =
    '  const A = l.P,\n    n = _1().filter(target => !(typeof arenaSimulator !== "undefined" && arenaSimulator?.isHidden?.(target)));\n  if (!n.length) return 0.3;';
  const oDRepl =
    '  const A = l.P,\n' +
    '    n = _1().filter(target => !(typeof arenaSimulator !== "undefined" && arenaSimulator?.isHidden?.(target)) && (__vlmDoingSatThu() || !__vlmIsSatThu(target)));\n' +
    '  if (!n.length) { if (l.moveTo && !__vlmDoingSatThu() && __vlmIsSatThu(l.moveTo)) l.moveTo = null; return 0.3; }';
  if (patched.includes(oDAnchor)) {
    patched = patched.replace(oDAnchor, oDRepl);
  }

  const qsSatAnchor = '  if (A && (A.sat || A.satG)) return !0;';
  const qsSatRepl = '  if (A && (A.sat || A.satG)) return __vlmDoingSatThu();';
  if (patched.includes(qsSatAnchor)) {
    patched = patched.replace(qsSatAnchor, qsSatRepl);
  }

  const iDAnchor = '  let a = A,\n    i = !1;';
  const iDRepl =
    '  let a = __vlmDoingSatThu() ? A : A.filter((w) => !__vlmIsSatThu(w)),\n    i = !1;\n  if (!a.length) a = A;';
  if (patched.includes(iDAnchor)) {
    patched = patched.replace(iDAnchor, iDRepl);
  }

  const questAnchor = 'if (n && o.mode === "quest" && typeof Qs == "function") {';
  const questRepl = 'if (n && (window.__VLM_TARGET_PRIO__ === "quest" || (window.__VLM_TARGET_PRIO__ !== "boss" && o.mode === "quest")) && typeof Qs == "function") {';
  if (patched.includes(questAnchor)) {
    patched = patched.replace(questAnchor, questRepl);
  }

  const questConcatAnchor = '((a = w.length ? u.concat(w) : u), (i = !0));';
  const questConcatRepl = '((a = window.__VLM_TARGET_PRIO__ === "quest" ? u : (w.length ? u.concat(w) : u)), (i = !0));';
  if (patched.includes(questConcatAnchor)) {
    patched = patched.replace(questConcatAnchor, questConcatRepl);
  }

  const jdAnchor = 'var jd = () => (o.tgtPri === "near" ? "near" : o.tgtPri || o.bossFirst ? "hk" : "near");';
  const jdRepl =
    isSatThuHelper +
    'var jd = () => { const p = window.__VLM_TARGET_PRIO__; if (p === "boss") return "boss3tier"; if (p === "quest") return "near"; if (p === "near") return "near"; return (o.tgtPri === "near" ? "near" : o.tgtPri || o.bossFirst ? "hk" : "near"); };';
  if (patched.includes(jdAnchor)) {
    patched = patched.replace(jdAnchor, jdRepl);
  }

  const jDAnchor = '  hk: (s) => (s.goldBoss ? 2 : s.cls === "boss" ? 1 : 0),';
  const jDRepl =
    '  boss3tier: (s) => (s.goldBoss ? 3 : s.cls === "boss" ? 2 : s.cls === "elite" ? 1 : 0),\n  hk: (s) => (s.goldBoss ? 2 : s.cls === "boss" ? 1 : 0),';
  if (patched.includes(jDAnchor)) {
    patched = patched.replace(jDAnchor, jDRepl);
  }

  const towerKiteHelper = `
var __vlmIsSafeTowerPos = function (x, y) {
  const bw = (Z0 && Z0.bounds && Z0.bounds.w) || 3072;
  const bh = (Z0 && Z0.bounds && Z0.bounds.h) || 3072;
  const padX = Math.min(175, bw * 0.14);
  const padY = Math.min(145, bh * 0.14);
  if (x < padX || x > bw - padX || y < padY + 30 || y > bh - padY) return false;
  if (typeof wt === "function") {
    if (!wt(x, y)) return false;
    if (!wt(x + 26, y) || !wt(x - 26, y) || !wt(x, y + 16) || !wt(x, y - 16)) return false;
  }
  return true;
};

var __vlmTowerKiteStep = function (dt) {
  const kiteMode = window.__VLM_TOWER_KITE__ || "auto";
  if (kiteMode === "off" || !l.tower || l.town || l.dg || l.battlefield || l.deadT > 0 || l.stunT > 0) return;
  if ($1() || hA() || actorActionLocked(v)) return;
  if (typeof Y !== "undefined" && Y.hasMovementInput && Y.hasMovementInput()) return;

  const live = _1().filter((e) => !e.dead && e.hp > 0);
  if (!live.length) return;

  const mainSkill = l.P && l.P.main;
  const rawReach = mainSkill
    ? (mainSkill.geo && mainSkill.geo.k === "self" ? (mainSkill.geo.r || mainSkill.rad) : mainSkill.rad)
    : 140;

  let isRanged = false;
  if (kiteMode === "melee") isRanged = false;
  else if (kiteMode === "ranged") isRanged = true;
  else isRanged = mainSkill ? (!mainSkill.melee && rawReach >= 130) : (window.__VLM_COMBAT_RANGE__ !== "MELEE");

  // Với cận chiến: chỉ chạy vòng né trong lúc hồi chiêu; khi sắp ra chiêu thì để auto áp sát đánh
  if (!isRanged && l.atkT <= 0.08) return;

  let sumX = 0, sumY = 0, minD = Infinity, nearest = live[0], maxMReach = 60;
  for (const e of live) {
    sumX += e.x;
    sumY += e.y;
    const d = q0(v, e);
    const mr = e.ranged ? (e.reach || 200) : Math.max(((e.r || 17) + 24) / QA, Math.min(e.reach || 0, 90));
    if (d < minD) {
      minD = d;
      nearest = e;
      maxMReach = mr;
    }
  }

  const focusTgt = (l.tgt && !l.tgt.dead && l.tgt.hp > 0 && live.includes(l.tgt)) ? l.tgt : nearest;
  const cx = sumX / live.length;
  const cy = sumY / live.length;
  // Tâm quây quái: kết hợp mục tiêu chính (65%) và tâm đàn quái (35%) để vừa gom quái vừa không mất tầm chiêu
  const ox = focusTgt.x * 0.65 + cx * 0.35;
  const oy = focusTgt.y * 0.65 + cy * 0.35;

  const effSkillR = Math.max(135, rawReach || 220);
  const orbitR = isRanged
    ? Math.max(105, Math.min(effSkillR * 0.85, Math.max(maxMReach + 55, effSkillR * 0.72)))
    : Math.max(95, Math.min(145, maxMReach + 42));
  const safeMin = isRanged
    ? Math.min(orbitR - 12, maxMReach + 34)
    : Math.max(70, maxMReach + 22);

  // Nếu quái áp sát quá gần vòng nguy hiểm, không để l.moveTo kéo nhân vật lao thẳng vào quái
  if (isRanged && l.moveTo && minD < safeMin && q0(v, focusTgt) <= effSkillR * 0.94) {
    l.moveTo = null;
  }

  l.__vlmKiteDir = l.__vlmKiteDir || 1;
  l.__vlmKiteFlipT = l.__vlmKiteFlipT || 0;
  l.__vlmKiteStuckT = l.__vlmKiteStuckT || 0;
  if (l.__vlmKiteLastX == null) {
    l.__vlmKiteLastX = v.x;
    l.__vlmKiteLastY = v.y;
  }
  l.__vlmKiteStuckT += dt;
  if (l.__vlmKiteStuckT >= 0.45) {
    const moved = Math.hypot(v.x - l.__vlmKiteLastX, v.y - l.__vlmKiteLastY);
    l.__vlmKiteLastX = v.x;
    l.__vlmKiteLastY = v.y;
    l.__vlmKiteStuckT = 0;
    if (moved < 4) {
      l.__vlmKiteDir *= -1;
      l.__vlmKiteFlipT = l.clock || 0;
      l.__vlmKiteEscapeT = 0.7;
    }
  }
  if (l.__vlmKiteEscapeT > 0) l.__vlmKiteEscapeT = Math.max(0, l.__vlmKiteEscapeT - dt);

  const bw = (Z0 && Z0.bounds && Z0.bounds.w) || 3072;
  const bh = (Z0 && Z0.bounds && Z0.bounds.h) || 3072;
  const arenaCx = bw * 0.5;
  const arenaCy = bh * 0.5;

  const ix = (v.x - ox) / QA;
  const iy = ((v.y - oy) * 2) / QA;
  const baseAng = Math.atan2(iy, ix);
  const desiredR = minD < safeMin ? orbitR + 22 : orbitR;

  const candidates = [
    { ang: baseAng + l.__vlmKiteDir * 0.55, rad: desiredR, dir: l.__vlmKiteDir, bias: 18 },
    { ang: baseAng + l.__vlmKiteDir * 0.95, rad: desiredR, dir: l.__vlmKiteDir, bias: 10 },
    { ang: baseAng + l.__vlmKiteDir * 0.45, rad: Math.max(95, desiredR - 25), dir: l.__vlmKiteDir, bias: 6 },
    { ang: baseAng - l.__vlmKiteDir * 0.65, rad: desiredR, dir: -l.__vlmKiteDir, bias: 0 },
    { ang: baseAng - l.__vlmKiteDir * 1.05, rad: desiredR, dir: -l.__vlmKiteDir, bias: -4 }
  ];

  // Bổ sung điểm kéo về tâm đấu trường nếu nhân vật đang gần góc/mép tường
  const centerAng = Math.atan2(((arenaCy - oy) * 2) / QA, (arenaCx - ox) / QA);
  candidates.push({ ang: centerAng, rad: desiredR, dir: l.__vlmKiteDir, bias: !__vlmIsSafeTowerPos(v.x, v.y) || l.__vlmKiteEscapeT > 0 ? 28 : -10 });

  let best = null;
  let bestScore = -1e9;
  const maxSkillCap = isRanged ? effSkillR * 0.95 : orbitR * 1.3;

  for (const c of candidates) {
    const tx = ox + Math.cos(c.ang) * c.rad * QA;
    const ty = oy + Math.sin(c.ang) * c.rad * QA * 0.5;
    if (typeof wt === "function" && !wt(tx, ty)) continue;
    if (typeof $5 === "function" && !$5(v.x, v.y, tx, ty)) continue;

    let score = c.bias;
    if (__vlmIsSafeTowerPos(tx, ty)) score += 60;
    else score -= 45;

    const dNear = q0({ x: tx, y: ty }, nearest);
    if (dNear >= safeMin) score += 35;
    else score -= (safeMin - dNear) * 1.2;

    const dFoc = q0({ x: tx, y: ty }, focusTgt);
    if (dFoc <= maxSkillCap) score += 20;
    else score -= (dFoc - maxSkillCap) * 0.6;

    // Ưu tiên điểm gần tâm bản đồ hơn nếu đang ở rìa
    const distFromCenter = Math.hypot(tx - arenaCx, ty - arenaCy);
    score -= distFromCenter * 0.015;

    if (score > bestScore) {
      bestScore = score;
      best = { tx, ty, dir: c.dir };
    }
  }

  let goalX, goalY;
  if (best) {
    if (best.dir !== l.__vlmKiteDir && (l.clock || 0) - l.__vlmKiteFlipT > 0.7) {
      l.__vlmKiteDir = best.dir;
      l.__vlmKiteFlipT = l.clock || 0;
    }
    goalX = best.tx;
    goalY = best.ty;
  } else {
    // Dự phòng: chạy về trung tâm đấu trường nếu tất cả hướng quanh quái bị kẹt
    goalX = arenaCx;
    goalY = arenaCy;
  }

  const dx = goalX - v.x;
  const dy = goalY - v.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;

  const step = 150 * Ra() * dt;
  const ux = dx / dist;
  const uy = dy / dist;
  const moved = typeof gt === "function"
    ? gt(v, v.x + ux * step, v.y + uy * step)
    : false;
  if (moved) {
    v.face = ux >= 0 ? 1 : -1;
    if (typeof kn === "function" && v.act !== "at") v.dir = kn(ux, uy);
  } else if (typeof wa === "function") {
    wa(v, goalX, goalY, step);
  }
};
`;

  const tdCombatAnchor =
    '      !(l.stunT > 0) && !actorActionLocked(v) &&\n' +
    '        !(hA() && !l.manTgt) &&\n' +
    '        (l.atkT <= 0 && (l.atkT = oD()))));';
  const tdCombatRepl =
    tdCombatAnchor + '\n  __vlmTowerKiteStep(A);';
  const rDAnchor = 'var rD = function () {';
  const buffBridgeHelper = `
window.__VLM_GAME_BUFFS__ = {
  getState: function () {
    if (typeof o === "undefined" || !o || !o.fac) return null;
    const now = Date.now();
    const buf = o.buf || {};
    const remSec = function (k) {
      const e = buf[k];
      return e && e.until > now ? Math.max(0, Math.round((e.until - now) / 1000)) : 0;
    };
    const countInv = function (k) {
      if (!Array.isArray(o.inv)) return 0;
      let total = 0;
      for (const it of o.inv) {
        if (it && it.ktc && it.ktc.k === k) total += (it.ktc.c | 0);
      }
      return total;
    };
    return {
      ttRem: remSec("tt"),
      tt2Rem: remSec("tt2"),
      luckRem: remSec("luck"),
      ttCount: countInv("tt"),
      ttspCount: countInv("ttsp"),
      qhtCount: countInv("qht")
    };
  },
  useBuffBottle: function (itemKey) {
    if (typeof o === "undefined" || !o || !o.fac || !Array.isArray(o.inv)) {
      return { ok: false, reason: "no_char" };
    }
    if (typeof c6 !== "function") return { ok: false, reason: "no_fn" };
    const item = o.inv.find(function (a) {
      return a && a.ktc && a.ktc.k === itemKey && (a.ktc.c | 0) > 0;
    });
    if (!item) return { ok: false, reason: "empty" };
    return { ok: !!c6(item) };
  },
  buyAndUseFromKtc: async function (itemKey, reqQty) {
    if (typeof o === "undefined" || !o || !o.fac) {
      return { ok: false, reason: "no_char" };
    }
    if (window.__vlmKtcBuyBusy) return { ok: false, reason: "busy" };
    if (typeof J0 === "undefined" || typeof u6 !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    const entry = J0.find(function (x) {
      return x && x.k === itemKey;
    });
    if (!entry) return { ok: false, reason: "not_found" };
    const inShop = typeof e5 !== "undefined" && Array.isArray(e5)
      ? e5.some(function (cat) {
          return Array.isArray(cat[1]) && cat[1].includes(itemKey);
        })
      : false;
    if (entry.hide || !inShop || !(entry.knb > 0 || entry.gold > 0)) {
      return { ok: false, reason: "not_in_ktc" };
    }
    if (typeof es === "function" && !es(entry)) {
      return { ok: false, reason: "restricted" };
    }
    const want = Math.max(1, Math.min(100, Math.floor(Number(reqQty) || 1)));
    const affordable = entry.knb
      ? Math.floor((o.knb || 0) / entry.knb)
      : Math.floor((o.gold || 0) / entry.gold);
    const actualQty = Math.min(want, affordable);
    if (actualQty <= 0) {
      return { ok: false, reason: "not_enough_currency" };
    }
    if (typeof ie === "function" && !ie(entry, actualQty)) {
      return { ok: false, reason: "cannot_buy" };
    }
    window.__vlmKtcBuyBusy = true;
    try {
      const bought = entry.knb && typeof AB === "function"
        ? await AB(entry.knb * actualQty, function () {
            return u6(itemKey, actualQty, true);
          }, "KTC " + itemKey)
        : u6(itemKey, actualQty, true);
      return { ok: Boolean(bought && bought > 0), bought: bought || 0 };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    } finally {
      window.__vlmKtcBuyBusy = false;
    }
  }
};

window.__VLM_GAME_STATE__ = {
  getLive: function () {
    if (typeof o === "undefined" || !o || !o.fac) return null;
    const curZone = typeof DA === "function" && typeof d0 !== "undefined"
      ? DA(Math.min(o.stage || 1, d0))
      : null;
    const curAlt = curZone !== null && o.zalt ? (Number(o.zalt[curZone]) || 0) : 0;
    const dtLimit = typeof Qe === "function" ? (Number(Qe()) || 140) : 140;
    const dtToday = o.dt && o.dt.today != null ? (Number(o.dt.today) || 0) : 0;
    const safe = function (fn, fallback) {
      try {
        const v = fn();
        return v === undefined ? fallback : v;
      } catch (_) {
        return fallback;
      }
    };
    const lb = safe(function () { return typeof N === "function" ? (Number(N("misc", "lb")) || 0) : 0; }, 0);
    const lbOk = safe(function () {
      if (o.lvl < 20) return false;
      if (typeof localDaTauClockDay === "function" && typeof localAssassinCanUse === "function") {
        const day = localDaTauClockDay();
        if (!day || !localAssassinCanUse(day, true)) return false;
      }
      if (typeof sourceAssassinBudget !== "undefined" && sourceAssassinBudget &&
          sourceAssassinBudget.characterId === o.characterId && sourceAssassinBudget.remaining <= 0 &&
          Date.now() < sourceAssassinBudget.resetAt) return false;
      return true;
    }, false);
    const boatLeft = safe(function () {
      return (typeof Xo === "function" && Xo() && typeof y0 === "function" && y0() && typeof Ve === "function") ? Ve() : 0;
    }, 0);
    const dgAvailable = safe(function () { return typeof qo === "function" && !!qo(); }, false);
    const wb = safe(function () {
      const r = I1();
      return { tries: r.wbTries | 0, rank: r.wbRank || "", claimed: !!r.wbClaimed };
    }, null);
    const wbMax = safe(function () { return typeof qe === "number" ? qe : 3; }, 3);
    const reborn = safe(function () { return Q().stat.reborn | 0; }, 0);
    const invCount = Array.isArray(o.inv) ? o.inv.length : 0;
    const invMax = safe(function () { return typeof INV_MAX === "number" ? INV_MAX : 0; }, 0);
    const pendingTx = safe(function () { return typeof localRewardPending === "function" && !!localRewardPending(); }, false);
    const deadNow = Boolean(typeof l !== "undefined" && l && (l.deadT > 0 || l.trongThuong));
    const inWbNow = Boolean(typeof l !== "undefined" && l && l.dg && l.dg.kind === "wb");
    const inBattleNow = Boolean(typeof l !== "undefined" && l && l.battlefield);
    const tpCdNow = (typeof l !== "undefined" && l && typeof l.tpCd === "number") ? l.tpCd : 0;
    const wbCanChallenge = safe(function () {
      return typeof d2 === "function" && !d2() && !(typeof l !== "undefined" && l && l.town && (l.tpCd || 0) > 0) &&
        !(typeof l !== "undefined" && l && l.battlefield) &&
        (o.lvl >= 20 || (typeof Q === "function" && Q().stat && Q().stat.reborn > 0)) &&
        typeof I1 === "function" && (I1().wbTries | 0) < (typeof qe === "number" ? qe : 3);
    }, false);
    return {
      mode: o.mode || "farm",
      zone: curZone,
      alt: curAlt,
      town: Boolean(typeof l !== "undefined" && l && l.town),
      dead: deadNow,
      inDg: Boolean(typeof l !== "undefined" && l && l.dg),
      inWb: inWbNow,
      wbElapsed: inWbNow ? (Number(l.dg.t) || 0) : 0,
      wbLimit: inWbNow ? (Number(l.dg.limit) || 75) : 75,
      inTower: Boolean(typeof l !== "undefined" && l && l.tower),
      inSat: Boolean(typeof l !== "undefined" && l && l.sat),
      inBattlefield: inBattleNow,
      tpCd: tpCdNow,
      dtToday: dtToday,
      dtLimit: dtLimit,
      lvl: o.lvl | 0,
      reborn: reborn,
      lb: lb,
      lbOk: lbOk,
      boatLeft: boatLeft,
      dgAvailable: dgAvailable,
      wb: wb,
      wbMax: wbMax,
      wbCanChallenge: wbCanChallenge,
      invCount: invCount,
      invMax: invMax,
      pendingTx: pendingTx,
      kps: Number(o.kps) || 0
    };
  }
};

window.__VLM_GAME_ACTIONS__ = {
  exitTowerForWb: function () {
    if (typeof o === "undefined" || !o || !o.fac) {
      return { ok: false, reason: "no_char" };
    }
    try {
      if (o.mode === "tower" && typeof rg === "function") {
        rg("farm");
      }
      if (typeof l !== "undefined" && l && l.tower && typeof Cs === "function") {
        Cs(false);
      }
      if (typeof V === "function") V();
      return { ok: true, exited: !(typeof l !== "undefined" && l && l.tower) };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  claimWeeklyBoss: function () {
    if (typeof o === "undefined" || !o || !o.fac || typeof I1 !== "function" || typeof Pu !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    try {
      const r = I1();
      if (r && r.wbRank && !r.wbClaimed) {
        Pu();
        return { ok: true, claimed: true, rank: r.wbRank };
      }
      return { ok: true, claimed: false };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  challengeWeeklyBoss: function () {
    if (typeof o === "undefined" || !o || !o.fac || typeof d2 !== "function" || typeof wu !== "function" || typeof I1 !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    try {
      const r = I1();
      const cap = typeof qe === "number" ? qe : 3;
      const lvlOk = o.lvl >= 20 || (typeof Q === "function" && Q().stat && Q().stat.reborn > 0);
      const tpBlocked = Boolean(typeof l !== "undefined" && l && l.town && (l.tpCd || 0) > 0);
      const inBf = Boolean(typeof l !== "undefined" && l && l.battlefield);
      if (!d2() && !tpBlocked && !inBf && lvlOk && r && (r.wbTries | 0) < cap) {
        wu();
        return { ok: true, challenged: true };
      }
      return { ok: true, challenged: false };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  selectZone: function (zoneIdx, altIdx, allowFallbackDown) {
    if (typeof o === "undefined" || !o || !o.fac || typeof On !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    if (typeof l !== "undefined" && l && (l.dg || l.tower)) {
      return { ok: false, reason: "in_instance" };
    }
    try {
      const zStart = Math.max(0, zoneIdx | 0);
      const aWant = Math.max(0, altIdx | 0);
      const isUnlocked = function (z) {
        return typeof Wo === "function" ? !!Wo(z) : true;
      };
      const enterZone = function (z, a, reasonMsg) {
        if (!isUnlocked(z)) return false;
        if (a > 0 && typeof Un !== "undefined" && Un[z] && Un[z][a - 1] &&
            typeof MapsEngine !== "undefined" && MapsEngine.isMapAvailable &&
            !MapsEngine.isMapAvailable(Un[z][a - 1].id)) {
          return false;
        }
        if (o.mode === "quest" || o.mode === "dg") o.mode = "farm";
        o.autoMap = false;
        (o.zalt || (o.zalt = {}))[z] = a;
        const ok = !!On(z, reasonMsg, false, true);
        if (ok) {
          if (typeof $ === "function") $();
          if (typeof V === "function") V();
        }
        return ok;
      };
      if (allowFallbackDown) {
        for (let z = zStart; z >= 0; z--) {
          if (enterZone(z, 0, "Tự đổi map theo cấp")) {
            const zName = (typeof k0 !== "undefined" && k0[z]) ? k0[z].n : "";
            return { ok: true, zone: z, alt: 0, name: zName };
          }
        }
        return { ok: false, reason: "no_available_zone" };
      }
      if (enterZone(zStart, aWant, "Chọn bãi luyện công")) {
        const zName = (typeof k0 !== "undefined" && k0[zStart]) ? k0[zStart].n : "";
        return { ok: true, zone: zStart, alt: aWant, name: zName };
      }
      return { ok: false, reason: "zone_locked_or_unavailable" };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  }
};

window.__VLM_EXTRAS__ = {
  ready: function () {
    const auth = window.localGameAuth;
    const storage = window.localGameStorage;
    return Boolean(auth && storage && typeof o !== "undefined" && o && o.fac && typeof m0 === "number");
  },
  busy: function () {
    const modal = document.getElementById("modal");
    const storage = window.localGameStorage;
    try {
      return Boolean(
        (typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (storage && storage.frozen) ||
        (modal && !modal.classList.contains("hidden"))
      );
    } catch (_) {
      return true;
    }
  },
  inCombatInstance: function () {
    try {
      return Boolean(typeof l !== "undefined" && l && (l.tower || l.dg || l.battlefield));
    } catch (_) {
      return false;
    }
  },
  getRewardInfo: async function () {
    if (!this.ready()) return { ok: false, reason: "not_ready" };
    try {
      if (typeof ka === "function" && typeof oe !== "undefined" && !oe.localLoading &&
          (!oe.wallet || Date.now() - (oe.t || 0) > 60000)) {
        await ka();
      }
    } catch (_) {}
    const w = typeof oe !== "undefined" ? oe.wallet : null;
    if (!w) return { ok: false, reason: "no_wallet" };
    const limHb = (w.dailyLimits && w.dailyLimits.hb) ?? (w.dailyLimit ?? 20);
    const limDhb = (w.dailyLimits && w.dailyLimits.dhb) ?? (w.dailyLimit ?? 20);
    const usedHb = w.dailyUsed ? (w.dailyUsed.hb | 0) : 0;
    const usedDhb = w.dailyUsed ? (w.dailyUsed.dhb | 0) : 0;
    let achReady = 0;
    try {
      if (typeof localClaimableAchievements === "function") achReady = localClaimableAchievements(Q()).length;
    } catch (_) {}
    return {
      ok: true,
      hb: w.hb | 0,
      dhb: w.dhb | 0,
      hbOpenable: (w.hb | 0) > 0 && usedHb < limHb,
      dhbOpenable: (w.dhb | 0) > 0 && usedDhb < limDhb,
      achReady: achReady
    };
  },
  openWallet: async function (kind) {
    if (!this.ready() || this.busy() || this.inCombatInstance()) return { ok: false, reason: "busy" };
    try {
      const r = await localRewardAction("/api/reward-wallet/open", { slot: m0, kind: kind, all: true });
      return { ok: Boolean(r && r.ok !== false) };
    } catch (err) {
      return { ok: false, error: String(err && err.message ? err.message : err) };
    }
  },
  claimAchievements: async function () {
    if (!this.ready() || this.busy() || this.inCombatInstance()) return { ok: false, reason: "busy" };
    try {
      const r = await localRewardAction("/api/reward-wallet/claim", { slot: m0, mode: "achievement" });
      return { ok: Boolean(r && r.ok !== false) };
    } catch (err) {
      return { ok: false, error: String(err && err.message ? err.message : err) };
    }
  }
};

window.__VLM_CHRISTMAS__ = {
  getContext: function () {
    const auth = window.localGameAuth;
    const storage = window.localGameStorage;
    if (!auth || !auth.user || auth.user.id == null || !storage || typeof o === "undefined" || !o || !o.fac || typeof m0 !== "number") {
      return { ok: false, reason: "not_ready" };
    }
    if (typeof localTradeApi !== "function") {
      return { ok: false, reason: "no_api" };
    }
    const key = "vltk_christmas_pending:" + auth.user.id + ":" + storage.generation;
    const rawPending = localStorage.getItem(key);
    let pendingSlot = null;
    if (rawPending) {
      try {
        const parsed = JSON.parse(rawPending);
        if (parsed && parsed.payload && Number.isInteger(parsed.payload.slot)) {
          pendingSlot = parsed.payload.slot;
        }
      } catch (_) {}
    }
    const modal = document.getElementById("modal");
    const panelOpen = Boolean(document.getElementById("christmasPanel") && modal && !modal.classList.contains("hidden"));
    const rewardBusy = Boolean(
      (typeof localRewardBusy !== "undefined" && localRewardBusy) ||
      (typeof localRewardPending === "function" && localRewardPending()) ||
      storage.frozen
    );
    return {
      ok: true,
      slot: m0,
      accountId: auth.user.id,
      generation: storage.generation,
      pendingKey: key,
      hasPending: Boolean(rawPending),
      pendingSlot: pendingSlot,
      panelOpen: panelOpen,
      rewardBusy: rewardBusy
    };
  },
  fetchState: async function () {
    const ctx = this.getContext();
    if (!ctx.ok) return ctx;
    try {
      const data = await localTradeApi("/api/events/christmas/state");
      if (!data || data.seasonId !== "christmas-2026") {
        return { ok: false, reason: "invalid_state" };
      }
      return { ok: true, state: data, slot: ctx.slot, receivedAt: performance.now() };
    } catch (err) {
      return { ok: false, error: String(err && err.message ? err.message : err) };
    }
  },
  runAction: async function (actionPayload, seasonId, retryPendingOnly) {
    const ctx = this.getContext();
    if (!ctx.ok) return ctx;
    if (ctx.panelOpen) return { ok: false, reason: "panel_open" };
    if (ctx.rewardBusy) return { ok: false, reason: "reward_busy" };
    if (window.__vlmChristmasActionBusy) return { ok: false, reason: "busy" };
    const key = ctx.pendingKey;
    const existingRaw = localStorage.getItem(key);
    let operation = null;
    if (existingRaw) {
      if (!retryPendingOnly) return { ok: false, reason: "pending_exists" };
      try {
        operation = JSON.parse(existingRaw);
      } catch (_) {
        return { ok: false, reason: "pending_corrupt" };
      }
      if (!operation || operation.url !== "/api/events/christmas/action" || !operation.payload ||
          operation.payload.accountId !== ctx.accountId || operation.payload.generation !== ctx.generation ||
          operation.payload.slot !== ctx.slot || typeof operation.payload.requestId !== "string") {
        return { ok: false, reason: "pending_mismatch" };
      }
    } else {
      if (retryPendingOnly) return { ok: false, reason: "no_pending" };
      if (!window.crypto || typeof window.crypto.randomUUID !== "function") {
        return { ok: false, reason: "no_uuid" };
      }
      operation = {
        url: "/api/events/christmas/action",
        payload: {
          ...actionPayload,
          slot: ctx.slot,
          accountId: ctx.accountId,
          generation: ctx.generation,
          seasonId: seasonId || "christmas-2026",
          requestId: window.crypto.randomUUID()
        }
      };
      localStorage.setItem(key, JSON.stringify(operation));
    }
    window.__vlmChristmasActionBusy = true;
    let acknowledged = false;
    try {
      const result = await localTradeApi(operation.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(operation.payload)
      });
      if (!result || result.ok !== true || result.action !== operation.payload.action) {
        throw Object.assign(new Error("Máy chủ chưa xác nhận kết quả."), { uncertain: true });
      }
      acknowledged = true;
      if (localStorage.getItem(key) === JSON.stringify(operation)) {
        localStorage.removeItem(key);
      }
      return { ok: true, result: result };
    } catch (err) {
      if (!err?.uncertain && !acknowledged) {
        try {
          if (localStorage.getItem(key) === JSON.stringify(operation)) {
            localStorage.removeItem(key);
          }
        } catch (_) {}
      }
      return {
        ok: false,
        uncertain: Boolean(err?.uncertain || acknowledged),
        error: String(err && err.message ? err.message : err)
      };
    } finally {
      window.__vlmChristmasActionBusy = false;
    }
  }
};

var __vlmCaptureScrolls = function (selectors) {
  const saved = [];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.scrollTop > 0) saved.push([el, el.scrollTop]);
  }
  return saved;
};
var __vlmRestoreScrolls = function (saved) {
  for (const [el, top] of saved) {
    if (el && el.isConnected) el.scrollTop = top;
  }
};
`;
  if (patched.includes(tdCombatAnchor) && patched.includes(rDAnchor)) {
    patched = patched.replace(rDAnchor, () => towerKiteHelper + '\n' + buffBridgeHelper + '\n' + rDAnchor);
    patched = patched.replace(tdCombatAnchor, () => tdCombatRepl);
  }

  const dprAnchor = '  const requested = Math.min(2, window.devicePixelRatio || 1) * $8();';
  const dprRepl = '  const requested = Math.min(window.__VLM_DPR_CAP__ || 1.25, window.devicePixelRatio || 1) * $8();';
  if (patched.includes(dprAnchor)) {
    patched = patched.replace(dprAnchor, () => dprRepl);
  }

  const drawFnAnchor = 'var D_ = function (A) {';
  const drawFnRepl = 'var D_ = function (A) {\n  if (window.__VLM_SKIP_DRAW__) return;';
  if (patched.includes(drawFnAnchor)) {
    patched = patched.replace(drawFnAnchor, () => drawFnRepl);
  }

  const sourceLootAnchor =
    '  if (result.equipmentIds.length) {\n' +
    '    localEquipmentRun("source-loot", async () => {\n' +
    '      await localEquipmentAutoEquip();\n' +
    '      await localEquipmentLoot(true, false, true);\n' +
    '      await localEquipmentAutoFuse(true);\n' +
    '      await localEquipmentAutoStable();\n' +
    '      await localEquipmentAutoJunk();\n' +
    '    });\n' +
    '  }';
  const sourceLootRepl =
    '  if (result.equipmentIds.length) {\n' +
    '    localEquipmentRun("source-loot", async () => {\n' +
    '      window.__vlmBgLootDepth = (window.__vlmBgLootDepth || 0) + 1;\n' +
    '      try {\n' +
    '        await localEquipmentAutoEquip();\n' +
    '        await localEquipmentLoot(true, false, true);\n' +
    '        await localEquipmentAutoFuse(true);\n' +
    '        await localEquipmentAutoStable();\n' +
    '        await localEquipmentAutoJunk();\n' +
    '      } finally {\n' +
    '        window.__vlmBgLootDepth = Math.max(0, (window.__vlmBgLootDepth || 1) - 1);\n' +
    '      }\n' +
    '    });\n' +
    '  }';
  if (patched.includes(sourceLootAnchor)) {
    patched = patched.replace(sourceLootAnchor, () => sourceLootRepl);
  }

  const anAnchor =
    'var An = function () {\n' +
    '  renderLootInventory();\n' +
    '};';
  const anRepl =
    'var An = function () {\n' +
    '  const __s = typeof __vlmCaptureScrolls === "function" ? __vlmCaptureScrolls(["#panel", "#u2bagw", "#t-inv"]) : [];\n' +
    '  renderLootInventory();\n' +
    '  if (typeof __vlmRestoreScrolls === "function") __vlmRestoreScrolls(__s);\n' +
    '};';
  if (patched.includes(anAnchor)) {
    patched = patched.replace(anAnchor, () => anRepl);
  }

  const vAnchor =
    'var V = function () {\n' +
    '  (typeof cg == "function" && cg(),\n' +
    '    o.fac &&\n' +
    '      (l.dirty && D0(),\n' +
    '      { log: yv, char: Bs, skill: Zn, inv: An, forge: ll, quest: m2, more: Ao }[PA](),\n' +
    '      PA !== "inv" && typeof dn == "function" && dn() && ((R = !1), An()),\n' +
    '      qA(),\n' +
    '      _s()));\n' +
    '};';
  const vRepl =
    'var V = function () {\n' +
    '  typeof cg == "function" && cg();\n' +
    '  if (!o.fac) return;\n' +
    '  l.dirty && D0();\n' +
    '  const __bgLoot = (window.__vlmBgLootDepth || 0) > 0;\n' +
    '  if (__bgLoot && PA !== "inv" && PA !== "char") {\n' +
    '    if (typeof dn == "function" && dn()) R = !0;\n' +
    '  } else {\n' +
    '    const __s = typeof __vlmCaptureScrolls === "function" ? __vlmCaptureScrolls(["#panel", "#t-" + PA, "#u2bagw"]) : [];\n' +
    '    ({ log: yv, char: Bs, skill: Zn, inv: An, forge: ll, quest: m2, more: Ao }[PA]());\n' +
    '    PA !== "inv" && typeof dn == "function" && dn() && ((R = !1), An());\n' +
    '    if (typeof __vlmRestoreScrolls === "function") __vlmRestoreScrolls(__s);\n' +
    '  }\n' +
    '  qA();\n' +
    '  _s();\n' +
    '};';
  if (patched.includes(vAnchor)) {
    patched = patched.replace(vAnchor, () => vRepl);
  }

  const pInvAnchor = 'R && (PA === "inv" || (typeof dn == "function" && dn())) && An());';
  const pInvRepl = 'R && (PA === "inv" || (typeof dn == "function" && dn())) && (performance.now() - (window.__vlmLastAnAt || 0) >= 350) && ((window.__vlmLastAnAt = performance.now()), An()));';
  if (patched.includes(pInvAnchor)) {
    patched = patched.replace(pInvAnchor, () => pInvRepl);
  }

  return patched;
}

const mainWorldBootstrap = `
(function () {
  if (window.__VLM_GAME_PATCHER__) return;
  window.__VLM_GAME_PATCHER__ = true;
  window.__VLM_TARGET_PRIO__ = window.__VLM_TARGET_PRIO__ || 'near';

  const patchGameCode = ${patchGameScriptSource.toString()};
  const origAppendChild = Node.prototype.appendChild;

  Node.prototype.appendChild = function (node) {
    if (
      node &&
      node.tagName === 'SCRIPT' &&
      typeof node.src === 'string' &&
      /\\/app\\/game\\.js(\\?|$)/.test(node.src) &&
      !node.__vlmPatched
    ) {
      const srcUrl = node.src;
      fetch(srcUrl, { credentials: 'same-origin' })
        .then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then((code) => {
          const patched = patchGameCode(code);
          const blobUrl = URL.createObjectURL(new Blob([patched], { type: 'application/javascript' }));
          const s = document.createElement('script');
          s.__vlmPatched = true;
          s.src = blobUrl;
          s.onload = () => {
            URL.revokeObjectURL(blobUrl);
            if (typeof node.onload === 'function') node.onload.call(node);
          };
          s.onerror = (err) => {
            URL.revokeObjectURL(blobUrl);
            if (typeof node.onerror === 'function') node.onerror.call(node, err);
          };
          origAppendChild.call(this, s);
        })
        .catch(() => {
          node.__vlmPatched = true;
          origAppendChild.call(this, node);
        });
      return node;
    }
    return origAppendChild.call(this, node);
  };
})();
`;

try {
  webFrame.executeJavaScript(mainWorldBootstrap);
} catch (_) {}

if (ipcRenderer && typeof window !== 'undefined') {
  try {
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e && e.isTrusted !== false) {
          ipcRenderer.sendToHost('vlm-webview-pointerdown');
        }
      },
      { capture: true, passive: true }
    );
  } catch (_) {}
}

if (typeof module === 'object' && module.exports) {
  module.exports = { patchGameScriptSource };
}
