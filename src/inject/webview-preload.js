// Preload cho <webview> — Chạy trước bootstrap.js để hỗ trợ chọn mục tiêu ưu tiên (Gần nhất / Nhiệm vụ / Boss 3 cấp)
const { webFrame, ipcRenderer } = require('electron');

function patchGameScriptSource(code) {
  let patched = String(code || '').replace(/\r\n/g, '\n');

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
var __vlmGetTowerCorners = function () {
  const g = typeof Z0 !== "undefined" && Z0 ? Z0.g : null;
  const key = (typeof Z0 !== "undefined" && Z0 && Z0.key) || (g ? (g.gw + "x" + g.gh) : "default");
  if (l.__vlmCornerCache && l.__vlmCornerCache.key === key && l.__vlmCornerCache.corners.length === 4) {
    return l.__vlmCornerCache.corners;
  }
  const canPlace = (x, y) => {
    if (typeof wt !== "function") return true;
    return wt(x, y) && wt(x + 14, y) && wt(x - 14, y) && wt(x, y + 8) && wt(x, y - 8);
  };
  let corners = [];
  if (g && g.ok && g.gw > 0 && g.gh > 0) {
    let sumX = 0, sumY = 0, cnt = 0;
    let minY = 1e9, maxY = -1, minX = 1e9, maxX = -1;
    let minSum = 1e9, maxSum = -1e9, minDiff = 1e9, maxDiff = -1e9;
    let ptT = null, ptB = null, ptL = null, ptR = null;
    let ptTL = null, ptTR = null, ptBL = null, ptBR = null;
    for (let r = 0; r < g.gh; r++) {
      const rowOff = r * g.gw;
      const y = (r + 0.5) * g.ch;
      for (let c = 0; c < g.gw; c++) {
        if (g.ok[rowOff + c] !== 1) continue;
        const x = (c + 0.5) * g.cw;
        sumX += x; sumY += y; cnt++;
        if (y < minY) { minY = y; ptT = { x, y }; }
        if (y > maxY) { maxY = y; ptB = { x, y }; }
        if (x < minX) { minX = x; ptL = { x, y }; }
        if (x > maxX) { maxX = x; ptR = { x, y }; }
        if (x + y < minSum) { minSum = x + y; ptTL = { x, y }; }
        if (x + y > maxSum) { maxSum = x + y; ptBR = { x, y }; }
        if (x - y < minDiff) { minDiff = x - y; ptBL = { x, y }; }
        if (x - y > maxDiff) { maxDiff = x - y; ptTR = { x, y }; }
      }
    }
    if (cnt > 0) {
      const cx = sumX / cnt, cy = sumY / cnt;
      const isDiamond = ptT && ptB && ptL && ptR &&
        Math.hypot(ptT.x - ptL.x, ptT.y - ptL.y) >= 200 &&
        Math.hypot(ptB.x - ptR.x, ptB.y - ptR.y) >= 200 &&
        Math.hypot(ptT.x - ptR.x, ptT.y - ptR.y) >= 200;
      const raw = isDiamond ? [ptT, ptR, ptB, ptL] : [ptTL, ptTR, ptBR, ptBL];
      corners = raw.filter(Boolean).map((p) => {
        const dx = cx - p.x, dy = cy - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        for (const stepIn of [20, 32, 48, 64, 80]) {
          const tx = p.x + ux * stepIn, ty = p.y + uy * stepIn;
          if (canPlace(tx, ty)) return { x: Math.round(tx), y: Math.round(ty) };
        }
        return { x: Math.round(p.x + ux * 32), y: Math.round(p.y + uy * 32) };
      });
    }
  }
  if (corners.length < 4) {
    const bw = (typeof O0 !== "undefined" && O0 && O0.w) || (Z0 && Z0.bounds && Z0.bounds.w) || 3584;
    const bh = (typeof O0 !== "undefined" && O0 && O0.h) || (Z0 && Z0.bounds && Z0.bounds.h) || 3584;
    const padX = Math.min(180, bw * 0.14), padY = Math.min(180, bh * 0.14);
    corners = [
      { x: Math.round(bw * 0.5), y: Math.round(padY) },
      { x: Math.round(bw - padX), y: Math.round(bh * 0.5) },
      { x: Math.round(bw * 0.5), y: Math.round(bh - padY) },
      { x: Math.round(padX), y: Math.round(bh * 0.5) }
    ];
  }
  l.__vlmCornerCache = { key, corners };
  return corners;
};

var __vlmGetTowerArena = function () {
  const g = typeof Z0 !== "undefined" && Z0 ? Z0.g : null;
  const key = (typeof Z0 !== "undefined" && Z0 && Z0.key) || (g ? (g.gw + "x" + g.gh) : "default");
  if (l.__vlmArenaCache && l.__vlmArenaCache.key === key) {
    return l.__vlmArenaCache;
  }
  let cx = null, cy = null, wallIsoR = 900;
  if (g && g.ok && g.gw > 0 && g.gh > 0) {
    let sumX = 0, sumY = 0, cnt = 0;
    for (let r = 0; r < g.gh; r++) {
      const rowOff = r * g.gw;
      const y = (r + 0.5) * g.ch;
      for (let c = 0; c < g.gw; c++) {
        if (g.ok[rowOff + c] !== 1) continue;
        sumX += (c + 0.5) * g.cw;
        sumY += y;
        cnt++;
      }
    }
    if (cnt > 0) {
      cx = sumX / cnt;
      cy = sumY / cnt;
      let minWallIso = Infinity;
      for (let r = 0; r < g.gh; r++) {
        const rowOff = r * g.gw;
        const y = (r + 0.5) * g.ch;
        for (let c = 0; c < g.gw; c++) {
          if (g.ok[rowOff + c] === 1) continue;
          const x = (c + 0.5) * g.cw;
          const dIso = Math.hypot(x - cx, (y - cy) * 2) / QA;
          if (dIso < minWallIso) minWallIso = dIso;
        }
      }
      if (Number.isFinite(minWallIso) && minWallIso > 120) wallIsoR = minWallIso;
    }
  }
  if (cx == null || cy == null) {
    const fw = (typeof O0 !== "undefined" && O0 && O0.w) ? O0.w * 0.5 : 1792;
    const fh = (typeof O0 !== "undefined" && O0 && O0.h) ? O0.h * 0.5 : 1792;
    if (typeof X0 === "function") {
      const resolved = X0(fw, fh);
      cx = resolved && Number.isFinite(resolved[0]) ? resolved[0] : fw;
      cy = resolved && Number.isFinite(resolved[1]) ? resolved[1] : fh;
    } else {
      cx = fw;
      cy = fh;
    }
  }
  const arena = { key, cx, cy, wallIsoR };
  l.__vlmArenaCache = arena;
  return arena;
};

var __vlmIsSafeTowerPos = function (x, y) {
  const arena = __vlmGetTowerArena();
  if (q0({ x, y }, { x: arena.cx, y: arena.cy }) > Math.max(220, arena.wallIsoR - 140)) return false;
  if (typeof wt === "function") {
    if (!wt(x, y)) return false;
    if (!wt(x + 26, y) || !wt(x - 26, y) || !wt(x, y + 16) || !wt(x, y - 16)) return false;
  }
  return true;
};

var __vlmTowerAuthMode = function () {
  return {
    auth: typeof localEquipmentSourceAuthoritative === "function" && localEquipmentSourceAuthoritative(),
    pred: typeof localEquipmentSourcePredicting === "function" && localEquipmentSourcePredicting()
  };
};

var __vlmBlockTowerMount = function () {
  const km = window.__VLM_TOWER_KITE__ || "off";
  if (!l.tower || l.town || km === "off" || km === "corner") return false;
  const ms = l.P && l.P.main;
  return Boolean(ms && typeof T !== "undefined" && T[ms.id] && typeof E3 === "function" && !E3(T[ms.id], true));
};

var __vlmClearOwnMoveTarget = function () {
  if (typeof Y !== "undefined" && Y && Y.__vlmAutoTarget) {
    Y.target = null;
    Y.tmp = false;
    Y.__vlmAutoTarget = false;
  }
};

var __vlmSetAuthMoveTarget = function (x, y) {
  if (typeof Y !== "undefined" && Y) {
    Y.target = { x: Math.round(x), y: Math.round(y) };
    Y.tmp = true;
    Y.__vlmAutoTarget = true;
  }
};

var __vlmTowerKiteStep = function (dt) {
  const kiteMode = window.__VLM_TOWER_KITE__ || "off";
  if (kiteMode === "off" || !l.tower || l.town || l.dg || l.battlefield || l.deadT > 0 || l.stunT > 0) {
    __vlmClearOwnMoveTarget();
    l.__vlmKiteGoal = null;
    return;
  }
  if (typeof Y !== "undefined" && Y) {
    if (Y.__vlmAutoTarget && !Y.target) {
      Y.tmp = false;
      Y.__vlmAutoTarget = false;
    }
    const userMoving = (Y.active && Y.moved) ||
      (typeof T1 !== "undefined" && (T1.v[0] || T1.v[1])) ||
      !!(Y.keys && (Y.keys.ArrowRight || Y.keys.d || Y.keys.ArrowLeft || Y.keys.a || Y.keys.ArrowDown || Y.keys.s || Y.keys.ArrowUp || Y.keys.w)) ||
      (Y.target && !Y.__vlmAutoTarget && Math.hypot(Y.target.x - v.x, Y.target.y - v.y) >= 6);
    if (userMoving) {
      Y.__vlmAutoTarget = false;
      l.__vlmKiteGoal = null;
      return;
    }
  }
  const authMode = __vlmTowerAuthMode();
  const live = _1().filter((e) => !e.dead && e.hp > 0);
  if (kiteMode === "corner") {
    if ($1() || hA() || actorActionLocked(v)) return;
    const corners = __vlmGetTowerCorners();
    if (!corners.length) return;
    const mapKey = (typeof Z0 !== "undefined" && Z0 && Z0.key) || "tower";
    if (l.__vlmCornerKey !== mapKey || l.__vlmCornerIdx == null || !corners[l.__vlmCornerIdx]) {
      let bestIdx = 0;
      let bestScore = Infinity;
      for (let i = 0; i < corners.length; i++) {
        const c = corners[i];
        let sc = Math.hypot(c.x - v.x, c.y - v.y);
        for (const e of live) {
          if (Math.hypot(e.x - c.x, e.y - c.y) < 160) sc += 220;
        }
        if (sc < bestScore) {
          bestScore = sc;
          bestIdx = i;
        }
      }
      l.__vlmCornerIdx = bestIdx;
      l.__vlmCornerKey = mapKey;
    }
    const corner = corners[l.__vlmCornerIdx];
    const distCorner = Math.hypot(corner.x - v.x, corner.y - v.y);
    if (live.length) {
      const mainSkillC = l.P && l.P.main;
      const rawReachC = mainSkillC
        ? (mainSkillC.geo && mainSkillC.geo.k === "self" ? (mainSkillC.geo.r || mainSkillC.rad) : mainSkillC.rad)
        : 140;
      const effSkillRC = Math.max(85, rawReachC || 180);
      let minDC = Infinity;
      for (const e of live) {
        const d = q0(v, e);
        if (d < minDC) minDC = d;
      }
      if (minDC > effSkillRC * 0.96 && (l.clock || 0) - (l.tgtHitT || 0) >= 4.5) {
        __vlmClearOwnMoveTarget();
        l.moveTo = null;
        return;
      }
    }
    if (distCorner <= 18) {
      __vlmClearOwnMoveTarget();
      l.moveTo = null;
      return;
    }
    l.moveTo = null;
    if (authMode.auth) {
      __vlmSetAuthMoveTarget(corner.x, corner.y);
      if (!authMode.pred) return;
    }
    const stepC = 150 * Ra() * dt;
    const bx = v.x, by = v.y;
    if (typeof wa === "function") wa(v, corner.x, corner.y, stepC);
    if (Math.hypot(v.x - bx, v.y - by) < 0.1 && typeof gt === "function") {
      const uxC = (corner.x - v.x) / distCorner;
      const uyC = (corner.y - v.y) / distCorner;
      gt(v, v.x + uxC * stepC, v.y + uyC * stepC);
    }
    const dxC = corner.x - v.x;
    v.face = dxC >= 0 ? 1 : -1;
    if (typeof kn === "function" && v.act !== "at") v.dir = kn(dxC, corner.y - v.y);
    return;
  }

  const arena = __vlmGetTowerArena();
  const arenaCx = arena.cx;
  const arenaCy = arena.cy;
  const dCenterNow = q0(v, { x: arenaCx, y: arenaCy });

  const mainSkill = l.P && l.P.main;
  const rawReach = mainSkill
    ? (mainSkill.geo && mainSkill.geo.k === "self" ? (mainSkill.geo.r || mainSkill.rad) : mainSkill.rad)
    : 140;

  let isRanged = false;
  if (kiteMode === "melee") isRanged = false;
  else if (kiteMode === "ranged") isRanged = true;
  else isRanged = mainSkill ? (!mainSkill.melee && rawReach >= 130) : (window.__VLM_COMBAT_RANGE__ !== "MELEE");

  // Với cận chiến: giữ nguyên nhịp Hit & Run, khi sắp ra chiêu thì dừng chạy để áp sát đánh
  if (live.length > 0 && !isRanged && l.atkT <= 0.08) {
    __vlmClearOwnMoveTarget();
    l.__vlmKiteGoal = null;
    return;
  }

  if (typeof Y !== "undefined" && Y && Y.__vlmAutoTarget && Y.target) {
    const remOwn = Math.hypot(Y.target.x - v.x, Y.target.y - v.y);
    const goalAge = (l.clock || 0) - (l.__vlmKiteGoalAt || 0);
    const staleBetweenFloors = !live.length && (dCenterNow <= 220 || Math.hypot(Y.target.x - arenaCx, Y.target.y - arenaCy) > 60);
    if (remOwn < 14 || goalAge >= 2.4 || goalAge < -0.5 || staleBetweenFloors) {
      __vlmClearOwnMoveTarget();
      l.__vlmKiteGoal = null;
      if (remOwn < 14 && live.length > 0) {
        l.__vlmKiteLastEndAt = l.clock || 0;
        l.__vlmKiteLastHitRef = l.tgtHitT || 0;
        return;
      }
    } else if (!actorActionLocked(v)) {
      if (l.__vlmKiteLastX == null) {
        l.__vlmKiteLastX = v.x;
        l.__vlmKiteLastY = v.y;
      }
      l.__vlmKiteStuckT = (l.__vlmKiteStuckT || 0) + dt;
      if (l.__vlmKiteStuckT >= 0.55) {
        const movedS = Math.hypot(v.x - l.__vlmKiteLastX, v.y - l.__vlmKiteLastY);
        l.__vlmKiteLastX = v.x;
        l.__vlmKiteLastY = v.y;
        l.__vlmKiteStuckT = 0;
        if (movedS < 6) {
          l.__vlmKiteDir = -(l.__vlmKiteDir || 1);
          l.__vlmKiteFlipT = l.clock || 0;
          l.__vlmKiteEscapeT = 0.7;
          __vlmClearOwnMoveTarget();
          l.__vlmKiteGoal = null;
        } else {
          return;
        }
      } else {
        return;
      }
    } else {
      return;
    }
  }

  if ($1() || hA() || actorActionLocked(v)) return;
  if (l.__vlmKiteEscapeT > 0) l.__vlmKiteEscapeT = Math.max(0, l.__vlmKiteEscapeT - dt);

  if (!live.length) {
    if (dCenterNow > 220) {
      const dxC = arenaCx - v.x;
      const dyC = arenaCy - v.y;
      const distC = Math.hypot(dxC, dyC);
      if (distC >= 14) {
        l.__vlmKiteGoal = { x: arenaCx, y: arenaCy, at: l.clock || 0 };
        l.__vlmKiteGoalAt = l.clock || 0;
        l.__vlmKiteLastX = v.x;
        l.__vlmKiteLastY = v.y;
        l.__vlmKiteStuckT = 0;
        __vlmSetAuthMoveTarget(arenaCx, arenaCy);
        return;
      }
    }
    __vlmClearOwnMoveTarget();
    l.__vlmKiteGoal = null;
    return;
  }

  if (l.mounted && __vlmBlockTowerMount() && (l.rideCd || 0) <= 0 && typeof Ka === "function") {
    Ka(false, true);
  }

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

  const effSkillR = Math.max(135, rawReach || 220);
  const orbitR = isRanged
    ? Math.max(105, Math.min(effSkillR * 0.85, Math.max(maxMReach + 55, effSkillR * 0.72)))
    : Math.max(95, Math.min(145, maxMReach + 42));
  const safeMin = isRanged
    ? Math.min(orbitR - 12, maxMReach + 34)
    : Math.max(70, maxMReach + 22);

  const ringR = isRanged
    ? Math.min(arena.wallIsoR * 0.40, Math.max(290, Math.min(355, effSkillR * 1.25)))
    : Math.min(arena.wallIsoR * 0.34, Math.max(210, Math.min(265, orbitR * 1.85)));
  const homeMaxR = Math.min(arena.wallIsoR - 240, ringR + 115);
  const chaseStray = (l.clock || 0) - (l.tgtHitT || 0) >= 4.0 && q0(v, focusTgt) > effSkillR * 0.96;
  const effHomeMaxR = chaseStray ? arena.wallIsoR - 180 : homeMaxR;

  // Neo tâm vòng tròn chặt quanh trung tâm thật của bản đồ (tránh bị kéo sát tường qua nhiều tầng)
  let ox, oy;
  if (!chaseStray) {
    const packX = focusTgt.x * 0.6 + cx * 0.4;
    const packY = focusTgt.y * 0.6 + cy * 0.4;
    let offX = (packX - arenaCx) * 0.15;
    let offY = (packY - arenaCy) * 0.15;
    const offIso = Math.hypot(offX, offY * 2) / QA;
    const maxOffIso = Math.min(85, arena.wallIsoR * 0.10);
    if (offIso > maxOffIso && offIso > 0) {
      const sc = maxOffIso / offIso;
      offX *= sc;
      offY *= sc;
    }
    ox = arenaCx + offX;
    oy = arenaCy + offY;
  } else {
    ox = (arenaCx + focusTgt.x) * 0.5;
    oy = (arenaCy + focusTgt.y) * 0.5;
  }

  // Nếu quái áp sát quá gần vòng nguy hiểm, không để l.moveTo kéo nhân vật lao thẳng vào quái
  if (isRanged && l.moveTo && minD < safeMin && q0(v, focusTgt) <= effSkillR * 0.94) {
    l.moveTo = null;
  }

  // Chỉ di chuyển né vòng khi quái áp sát mức nguy hiểm cao hoặc dạt khỏi vùng trung tâm;
  // sau mỗi bước né luôn đảm bảo đánh ít nhất 1 chiêu (trừ khi quái áp sát quá gần)
  const dangerR = isRanged
    ? (nearest.ranged
      ? Math.min(effSkillR * 0.65, Math.max(115, safeMin * 0.72))
      : Math.max(115, Math.min(155, maxMReach + 65)))
    : safeMin;
  if (isRanged) {
    const nowC = l.clock || 0;
    const sinceEnd = nowC - (l.__vlmKiteLastEndAt || -99);
    const hitSinceLastStride = (l.tgtHitT || 0) > (l.__vlmKiteLastHitRef || -1) + 0.01;
    const pointBlank = minD < Math.max(62, maxMReach + 12);
    if (!hitSinceLastStride && sinceEnd < 1.15 && !pointBlank && !chaseStray) {
      __vlmClearOwnMoveTarget();
      l.__vlmKiteGoal = null;
      return;
    }
    if (minD >= dangerR && dCenterNow <= homeMaxR && !chaseStray) {
      __vlmClearOwnMoveTarget();
      l.__vlmKiteGoal = null;
      return;
    }
  } else if (minD >= dangerR && dCenterNow <= homeMaxR && !chaseStray) {
    __vlmClearOwnMoveTarget();
    l.__vlmKiteGoal = null;
    return;
  }

  l.__vlmKiteDir = l.__vlmKiteDir || 1;
  l.__vlmKiteFlipT = l.__vlmKiteFlipT || 0;
  l.__vlmKiteStuckT = l.__vlmKiteStuckT || 0;

  let goalX = null, goalY = null;
  if (goalX == null) {
    const ix = (v.x - ox) / QA;
    const iy = ((v.y - oy) * 2) / QA;
    const baseAng = Math.atan2(iy, ix);
    const targetStepPx = isRanged ? 275 : 165;
    const pxPerRad = ringR * QA * Math.hypot(Math.sin(baseAng), 0.5 * Math.cos(baseAng));
    const stepAng = Math.max(0.85, Math.min(1.60, targetStepPx / Math.max(70, pxPerRad)));
    const outerR = Math.min(effHomeMaxR - 20, ringR + 65);
    const desiredR = minD < safeMin ? Math.min(outerR, ringR + 35) : ringR;
    const dir = l.__vlmKiteDir;

    const candidates = [
      { tx: ox + Math.cos(baseAng + dir * stepAng) * desiredR * QA, ty: oy + Math.sin(baseAng + dir * stepAng) * desiredR * QA * 0.5, dir: dir, bias: 22 },
      { tx: ox + Math.cos(baseAng + dir * Math.min(1.75, stepAng * 1.15)) * outerR * QA, ty: oy + Math.sin(baseAng + dir * Math.min(1.75, stepAng * 1.15)) * outerR * QA * 0.5, dir: dir, bias: 14 },
      { tx: ox + Math.cos(baseAng + dir * (stepAng * 0.78)) * desiredR * QA, ty: oy + Math.sin(baseAng + dir * (stepAng * 0.78)) * desiredR * QA * 0.5, dir: dir, bias: 8 },
      { tx: ox + Math.cos(baseAng - dir * stepAng) * desiredR * QA, ty: oy + Math.sin(baseAng - dir * stepAng) * desiredR * QA * 0.5, dir: -dir, bias: 2 },
      { tx: ox + Math.cos(baseAng - dir * Math.min(1.75, stepAng * 1.15)) * outerR * QA, ty: oy + Math.sin(baseAng - dir * Math.min(1.75, stepAng * 1.15)) * outerR * QA * 0.5, dir: -dir, bias: -2 }
    ];

    // Ứng viên kéo cong về vùng trung tâm bản đồ nếu đang dạt ra xa tâm hoặc bị kẹt
    const toCx = arenaCx - v.x;
    const toCy = arenaCy - v.y;
    const toCDist = Math.hypot(toCx, toCy) || 1;
    const retAng = Math.atan2(toCy, toCx) + dir * 0.35;
    const retDist = Math.min(targetStepPx, Math.max(60, toCDist));
    candidates.push({
      tx: v.x + Math.cos(retAng) * retDist,
      ty: v.y + Math.sin(retAng) * retDist,
      dir: dir,
      bias: dCenterNow > homeMaxR || l.__vlmKiteEscapeT > 0 ? 36 : -8
    });

    let best = null;
    let bestScore = -1e9;
    const maxSkillCap = isRanged ? effSkillR * 0.95 : orbitR * 1.3;

    for (const c of candidates) {
      const tx = c.tx;
      const ty = c.ty;
      if (typeof wt === "function" && !wt(tx, ty)) continue;
      if (typeof $5 === "function" && !$5(v.x, v.y, tx, ty)) continue;

      let score = c.bias;
      if (__vlmIsSafeTowerPos(tx, ty)) score += 45;
      else score -= 60;

      let segMinD = Infinity;
      for (const frac of [0.35, 0.65, 1.0]) {
        const px = v.x + (tx - v.x) * frac;
        const py = v.y + (ty - v.y) * frac;
        for (const e of live) {
          const d = q0({ x: px, y: py }, e);
          if (d < segMinD) segMinD = d;
        }
      }
      if (segMinD >= safeMin) score += 48;
      else score -= (safeMin - segMinD) * 2.2;

      const dCandCenter = q0({ x: tx, y: ty }, { x: arenaCx, y: arenaCy });
      if (dCandCenter <= effHomeMaxR) score += 65 - Math.abs(dCandCenter - ringR) * 0.12;
      else score -= 130 + (dCandCenter - effHomeMaxR) * 1.4;

      const stepPx = Math.hypot(tx - v.x, ty - v.y);
      if (stepPx >= targetStepPx * 0.72) score += 24;
      else if (stepPx < targetStepPx * 0.45) score -= 40;

      const dFoc = q0({ x: tx, y: ty }, focusTgt);
      if (dFoc <= maxSkillCap) score += 12;
      else score -= Math.min(35, (dFoc - maxSkillCap) * 0.15);

      if (score > bestScore) {
        bestScore = score;
        best = { tx, ty, dir: c.dir };
      }
    }

    if (best) {
      if (best.dir !== l.__vlmKiteDir && (l.clock || 0) - l.__vlmKiteFlipT > 0.7) {
        l.__vlmKiteDir = best.dir;
        l.__vlmKiteFlipT = l.clock || 0;
      }
      goalX = best.tx;
      goalY = best.ty;
    } else {
      const toDist = Math.hypot(arenaCx - v.x, arenaCy - v.y) || 1;
      const pullDist = Math.min(targetStepPx, toDist);
      goalX = v.x + ((arenaCx - v.x) / toDist) * pullDist;
      goalY = v.y + ((arenaCy - v.y) / toDist) * pullDist;
    }

    const distCheck = Math.hypot(goalX - v.x, goalY - v.y);
    if (distCheck < 4) {
      __vlmClearOwnMoveTarget();
      l.__vlmKiteGoal = null;
      return;
    }
    l.__vlmKiteGoal = { x: goalX, y: goalY, at: l.clock || 0 };
    l.__vlmKiteGoalAt = l.clock || 0;
    l.__vlmKiteLastX = v.x;
    l.__vlmKiteLastY = v.y;
    l.__vlmKiteStuckT = 0;

    __vlmSetAuthMoveTarget(goalX, goalY);
    return;
  }
};
`;

  const tdCombatAnchor =
    '  l.atkT = Math.max(0, (l.atkT || 0) - A);\n' +
    '  ($1() && Ah(A),';
  const tdCombatRepl =
    '  l.atkT = Math.max(0, (l.atkT || 0) - A);\n' +
    '  __vlmTowerKiteStep(A);\n' +
    '  ($1() && Ah(A),';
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
    if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (window.localGameStorage && window.localGameStorage.frozen) ||
        (typeof localEquipmentJobs !== "undefined" && localEquipmentJobs && localEquipmentJobs.size > 0)) {
      return { ok: false, reason: "reward_busy" };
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
    if (typeof localRewardBusy !== "undefined" && localRewardBusy) return { ok: false, reason: "reward_busy" };
    if (typeof localRewardPending === "function" && localRewardPending()) return { ok: false, reason: "reward_pending" };
    if (window.localGameStorage && window.localGameStorage.frozen) return { ok: false, reason: "storage_frozen" };
    if (typeof J0 === "undefined" || (typeof Ba !== "function" && typeof u6 !== "function")) {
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
      if (entry.knb && typeof Ba === "function" && window.localGameAuth && window.localGameStorage) {
        const beforeQty = typeof E4 === "function" ? E4(itemKey) : 0;
        const res = await Ba(itemKey, actualQty);
        const afterQty = typeof E4 === "function" ? E4(itemKey) : beforeQty;
        const delta = Math.max(0, afterQty - beforeQty);
        return { ok: Boolean(res || delta > 0), bought: delta || (res ? actualQty : 0) };
      }
      const bought = entry.knb && typeof AB === "function" && !window.localGameAuth
        ? await AB(entry.knb * actualQty, function () {
            return u6(itemKey, actualQty, true);
          }, "KTC " + itemKey)
        : (entry.knb && typeof Ba === "function" ? await Ba(itemKey, actualQty) : u6(itemKey, actualQty, true));
      return { ok: Boolean(bought && (typeof bought !== "number" || bought > 0)), bought: typeof bought === "number" ? bought : (bought ? actualQty : 0) };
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
    const safe = function (fn, fallback) {
      try {
        const v = fn();
        return v === undefined ? fallback : v;
      } catch (_) {
        return fallback;
      }
    };
    const curZone = typeof DA === "function" && typeof d0 !== "undefined"
      ? DA(Math.min(o.stage || 1, d0))
      : null;
    const curAlt = curZone !== null && o.zalt ? (Number(o.zalt[curZone]) || 0) : 0;
    const dtProg = safe(function () { return typeof nA === "function" ? nA() : (o.dt || {}); }, o.dt || {});
    const dtLimit = safe(function () { return typeof Qe === "function" ? (Number(Qe()) || 40) : 40; }, 40);
    const dtToday = dtProg && dtProg.today != null ? (Number(dtProg.today) || 0) : 0;
    const ldtCount = safe(function () { return typeof N === "function" ? (N("misc", "ldt") | 0) : 0; }, 0);
    const ldtUsed = safe(function () {
      if (typeof localDaTauTokenUses === "function") return Number(localDaTauTokenUses(dtProg)) || 0;
      const byDay = (dtProg && dtProg.ldtDay && dtProg.ldtDay === dtProg.day) ? (Number(dtProg.ldtUsed) || 0) : 0;
      const byExtra = Math.ceil((Number(dtProg && dtProg.extra) || 0) / 20);
      return Math.max(byDay, byExtra);
    }, 0);
    const dtHardCap = 140;
    const ldtCap = (typeof T4 === "number" && T4 > 0) ? (T4 | 0) : 100;
    const dthtCount = safe(function () { return typeof N === "function" ? (N("misc", "dtht") | 0) : 0; }, 0);
    const dtFinishUsed = safe(function () { return dtProg ? (Number(dtProg.finishUsed) || 0) : 0; }, 0);
    const dtTaskSig = safe(function () {
      const t = dtProg && dtProg.cur;
      if (!t) return "";
      return [dtProg.today | 0, t.t || "", t.z != null ? t.z : "", t.c || "", t.k || "", t.n || "", t.p || 0].join("|");
    }, "");
    const dtTaskType = safe(function () {
      return dtProg && dtProg.cur ? String(dtProg.cur.t || "") : "";
    }, "");
    const dtGoldCost = safe(function () {
      return dtProg && dtProg.cur && dtProg.cur.t === "gold" ? (Number(dtProg.cur.cost) || 0) : 0;
    }, 0);
    const dtGoldReady = safe(function () {
      return Boolean(dtTaskType === "gold" && dtGoldCost > 0 && (Number(o.gold) || 0) >= dtGoldCost);
    }, false);
    const autoLdt = o.autoLdt !== false;
    const minDtLv = typeof kA === "number" ? kA : 20;
    const dtCanUseLdt = (o.lvl >= minDtLv) && (ldtCount > 0) && (ldtUsed < ldtCap) && (dtToday < dtHardCap);
    const dtRemaining = (o.lvl >= minDtLv) && ((dtToday < dtLimit) || dtCanUseLdt);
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
    const rewardBusy = safe(function () { return typeof localRewardBusy !== "undefined" && !!localRewardBusy; }, false);
    const storageFrozen = safe(function () { return !!(window.localGameStorage && window.localGameStorage.frozen); }, false);
    const aroundActive = safe(function () { return typeof localAroundEnabled === "function" && !!localAroundEnabled(); }, false);
    const ldtMua = safe(function () { return typeof C4 === "function" ? (C4().n | 0) : 0; }, 0);
    const ldtMax = safe(function () { return typeof T4 === "number" ? (T4 | 0) : 100; }, 100);
    const knbBoughtToday = safe(function () { return typeof Ji === "function" ? (Ji().n | 0) : 0; }, 0);
    const knbDailyLimit = safe(function () { return typeof q7 === "number" ? (q7 | 0) : 1000; }, 1000);
    const dgRunsLeft = safe(function () {
      if (typeof l2 === "undefined" || !Array.isArray(l2) || typeof Io !== "function" || typeof So !== "function") return -1;
      let total = 0;
      for (let i = 0; i < l2.length; i++) {
        const d = l2[i];
        if (d && Io(d) && !(typeof l !== "undefined" && l && l.dgSkip && l.dgSkip[d.id])) {
          total += Math.max(0, Number(So(d)) || 0);
        }
      }
      return total;
    }, -1);
    const deadNow = Boolean(typeof l !== "undefined" && l && (l.deadT > 0 || l.trongThuong));
    const inWbNow = Boolean(typeof l !== "undefined" && l && l.dg && l.dg.kind === "wb");
    const inBattleNow = Boolean(typeof l !== "undefined" && l && l.battlefield);
    const tpCdNow = (typeof l !== "undefined" && l && typeof l.tpCd === "number") ? l.tpCd : 0;
    const enemyCount = safe(function () {
      return typeof _1 === "function"
        ? _1().filter(function (e) { return e && !e.dead && e.hp > 0; }).length
        : -1;
    }, -1);
    const rawEnemyCount = safe(function () {
      return typeof l !== "undefined" && l && Array.isArray(l.enemies) ? l.enemies.length : -1;
    }, -1);
    const inTransition = Boolean(
      (document.getElementById("sceneTransition") && !document.getElementById("sceneTransition").hidden) ||
      (window.localGameLoading && window.localGameLoading.active)
    );
    const inWorldBossArena = Boolean(
      document.querySelector(".world-boss-native-hud") ||
      document.getElementById("worldBossArena") ||
      (typeof l !== "undefined" && l && l.worldBoss && l.worldBoss.eventId)
    );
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
      ldtCount: ldtCount,
      ldtUsed: ldtUsed,
      ldtCap: ldtCap,
      dtHardCap: dtHardCap,
      dtCanUseLdt: dtCanUseLdt,
      dtRemaining: dtRemaining,
      ldtMua: ldtMua,
      ldtMax: ldtMax,
      dthtCount: dthtCount,
      dtFinishUsed: dtFinishUsed,
      dtTaskSig: dtTaskSig,
      dtTaskType: dtTaskType,
      dtGoldCost: dtGoldCost,
      dtGoldReady: dtGoldReady,
      knbBoughtToday: knbBoughtToday,
      knbDailyLimit: knbDailyLimit,
      gold: Number(o.gold) || 0,
      knb: Number(o.knb) || 0,
      dgRunsLeft: dgRunsLeft,
      aroundActive: aroundActive,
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
      characterId: String(o.characterId || ""),
      towerBest: safe(function () {
        const p = typeof Q === "function" ? Q() : null;
        return Math.max(0, Math.floor(Number(p && p.stat && p.stat.towerBest) || 0));
      }, 0),
      towerCurFloor: safe(function () {
        return (typeof l !== "undefined" && l && l.tower && Number.isFinite(Number(l.tower.floor)))
          ? Math.max(0, Math.floor(Number(l.tower.floor)))
          : 0;
      }, 0),
      towerEnemyHpPct: safe(function () {
        if (typeof l === "undefined" || !l || !l.tower || !Array.isArray(l.enemies)) return -1;
        let hpSum = 0, maxSum = 0;
        for (const e of l.enemies) {
          if (!e || e.dead) continue;
          const mx = Number(e.max) || Number(e.hpMax) || 0;
          if (mx > 0) {
            maxSum += mx;
            hpSum += Math.max(0, Number(e.hp) || 0);
          }
        }
        return maxSum > 0 ? Math.max(0, Math.min(100, Math.round((hpSum / maxSum) * 100))) : -1;
      }, -1),
      pendingTx: pendingTx,
      rewardBusy: rewardBusy,
      storageFrozen: storageFrozen,
      enemyCount: enemyCount,
      rawEnemyCount: rawEnemyCount,
      inTransition: inTransition,
      inWorldBossArena: inWorldBossArena,
      towerDailyCapped: Boolean(
        window.__VLM_TOWER_DAILY_CAPPED__ &&
        window.__VLM_TOWER_DAILY_CAPPED__.day === new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
      ),
      kps: Number(o.kps) || 0
    };
  }
};

window.__VLM_GAME_ACTIONS__ = {
  setGoldSetProtectKeys: function (setIds) {
    const map = {
      kim_phong: "kimphong",
      thien_hoang: "thienhoang",
      dinh_quoc: "dinhquoc",
      dong_sat: "dongsat",
      an_bang: "anbang"
    };
    const keys = [];
    if (Array.isArray(setIds)) {
      for (const id of setIds) {
        const k = map[String(id || "").trim()];
        if (k && !keys.includes(k)) keys.push(k);
      }
    }
    window.__VLM_PROTECT_GOLD_SET_KEYS__ = keys;
    return { ok: true, keys: keys.slice() };
  },
  sellSharedGoldByGroups: async function (grpList, keepSetIds) {
    if (typeof o === "undefined" || !o || !o.fac || !Array.isArray(o.inv)) {
      return { ok: false, reason: "no_char", sold: 0, gold: 0 };
    }
    if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (window.localGameStorage && window.localGameStorage.frozen) ||
        (typeof localEquipmentJobs !== "undefined" && localEquipmentJobs && localEquipmentJobs.size > 0)) {
      return { ok: false, reason: "tx_busy", sold: 0, gold: 0 };
    }
    const grpSet = new Set(
      (Array.isArray(grpList) ? grpList : [])
        .map(function (g) { return Number(g) | 0; })
        .filter(function (g) { return g > 0; })
    );
    if (!grpSet.size) return { ok: true, sold: 0, gold: 0 };
    const idToKey = {
      kim_phong: "kimphong",
      thien_hoang: "thienhoang",
      dinh_quoc: "dinhquoc",
      dong_sat: "dongsat",
      an_bang: "anbang"
    };
    let keepKeys = [];
    if (Array.isArray(keepSetIds)) {
      for (const sid of keepSetIds) {
        const k = idToKey[String(sid || "").trim()] || String(sid || "").trim();
        if (k && !keepKeys.includes(k)) keepKeys.push(k);
      }
      window.__VLM_PROTECT_GOLD_SET_KEYS__ = keepKeys.filter(function (k) {
        return ["kimphong", "thienhoang", "dinhquoc", "dongsat", "anbang"].includes(k);
      });
    } else if (Array.isArray(window.__VLM_PROTECT_GOLD_SET_KEYS__)) {
      keepKeys = window.__VLM_PROTECT_GOLD_SET_KEYS__.slice();
    }
    const keepKeySet = new Set(keepKeys);
    const rej = window.__VLM_GOLD_SET_REJECTED__ instanceof Set ? window.__VLM_GOLD_SET_REJECTED__ : null;
    const keptUids = new Set();
    const seenPieceKeys = new Set();
    if (keepKeySet.size > 0 && typeof goldSetOf === "function") {
      for (const it of o.inv) {
        if (!it || it.lock || (Number(it.enh) || 0) > 0) continue;
        if (typeof goldSetRefusal === "function" && goldSetRefusal(it)) continue;
        const eid = String(it.equipmentId || it.uid || "");
        if (rej && eid && rej.has(eid)) continue;
        const gs = goldSetOf(it);
        if (!gs || !keepKeySet.has(gs.key)) continue;
        const pk = gs.key + "::" + String(it.n || "");
        if (!seenPieceKeys.has(pk)) {
          seenPieceKeys.add(pk);
          keptUids.add(it.uid);
        }
      }
    }
    const candidates = o.inv.filter(function (item) {
      if (!item || !item.set || item.set.kind !== "gold") return false;
      if (keptUids.has(item.uid)) return false;
      if (item.lock || (Number(item.enh) || 0) > 0) return false;
      if (typeof lootAlwaysProtected === "function" && lootAlwaysProtected(item)) return false;
      if (typeof autoLootEquipment === "function" && !autoLootEquipment(item)) return false;
      const isCommon = typeof autoLootCommonGold === "function"
        ? autoLootCommonGold(item)
        : !(Array.isArray(item.req) && item.req.some(function (r) { return r && r[0] === 39; }));
      if (!isCommon) return false;
      return grpSet.has(Number(item.set.grp));
    });
    if (!candidates.length) return { ok: true, sold: 0, gold: 0, kept: keptUids.size };
    if (typeof localEquipmentAuthority === "function" && localEquipmentAuthority() &&
        typeof localEquipmentRun === "function" && typeof localEquipmentSell === "function") {
      try {
        const res = await localEquipmentRun("sell-shared-gold", function () {
          return localEquipmentSell(candidates);
        });
        return { ok: true, sold: Number(res && res.n) || 0, gold: Number(res && res.gold) || 0, kept: keptUids.size };
      } catch (err) {
        return { ok: false, reason: String(err && err.message ? err.message : err), sold: 0, gold: 0 };
      }
    }
    return { ok: false, reason: "no_sell_api", sold: 0, gold: 0 };
  },
  getGoldSetStatus: async function (forceRefresh) {
    if (typeof o === "undefined" || !o || !o.fac || !Array.isArray(o.inv)) {
      return { ok: false, reason: "no_char" };
    }
    const dayNow = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    const slotNow = typeof m0 === "undefined" ? "" : String(m0);
    const dailyFallback = (typeof GOLD_SET_EXCHANGE_DAILY === "number" && GOLD_SET_EXCHANGE_DAILY > 0) ? GOLD_SET_EXCHANGE_DAILY : 10;
    let quota = window.__VLM_GOLD_SET_QUOTA__;
    if (!quota || quota.day !== dayNow || quota.slot !== slotNow) {
      quota = { used: 0, daily: dailyFallback, day: dayNow, slot: slotNow, at: 0 };
    }
    if ((forceRefresh || Date.now() - (quota.at || 0) >= 45000) &&
        window.localGameAuth && typeof localTradeApi === "function") {
      try {
        const res = await localTradeApi("/api/equipment/shard-exchange?slot=" + encodeURIComponent(slotNow));
        if (res && Number.isSafeInteger(res.goldSetUsed) && Number.isSafeInteger(res.goldSetDaily)) {
          quota = { used: res.goldSetUsed, daily: res.goldSetDaily, day: dayNow, slot: slotNow, at: Date.now() };
          window.__VLM_GOLD_SET_QUOTA__ = quota;
        }
      } catch {}
    }
    const keyToId = {
      kimphong: "kim_phong",
      thienhoang: "thien_hoang",
      dinhquoc: "dinh_quoc",
      dongsat: "dong_sat",
      anbang: "an_bang"
    };
    const rej = window.__VLM_GOLD_SET_REJECTED__ instanceof Set ? window.__VLM_GOLD_SET_REJECTED__ : null;
    const list = [];
    if (typeof GOLD_SET_EXCHANGE !== "undefined" && Array.isArray(GOLD_SET_EXCHANGE) &&
        typeof goldSetOf === "function" && typeof goldSetPieces === "function") {
      for (const set of GOLD_SET_EXCHANGE) {
        const pieces = goldSetPieces(set);
        let have = 0;
        for (const piece of pieces) {
          const found = o.inv.find(function (it) {
            if (!it || goldSetOf(it) !== set || it.n !== piece.n) return false;
            if (typeof goldSetRefusal === "function" && goldSetRefusal(it)) return false;
            const eid = String(it.equipmentId || it.uid || "");
            if (rej && eid && rej.has(eid)) return false;
            return true;
          });
          if (found) have++;
        }
        list.push({
          id: keyToId[set.key] || set.key,
          key: set.key,
          name: set.n,
          kim: set.kim,
          have: have,
          total: pieces.length,
          complete: pieces.length > 0 && have >= pieces.length
        });
      }
    }
    return { ok: true, used: quota.used, daily: quota.daily, sets: list };
  },
  exchangeGoldSets: async function (setIds) {
    if (typeof o === "undefined" || !o || !o.fac || !Array.isArray(o.inv)) {
      return { ok: false, reason: "no_char", exchanged: 0, kim: 0 };
    }
    if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (window.localGameStorage && window.localGameStorage.frozen) ||
        (typeof localEquipmentJobs !== "undefined" && localEquipmentJobs && localEquipmentJobs.size > 0)) {
      return { ok: false, reason: "tx_busy", exchanged: 0, kim: 0 };
    }
    if (typeof GOLD_SET_EXCHANGE === "undefined" || !Array.isArray(GOLD_SET_EXCHANGE) ||
        typeof goldSetOf !== "function" || typeof goldSetPieces !== "function" ||
        typeof goldSetCheck !== "function" || typeof localEquipmentCommand !== "function") {
      return { ok: false, reason: "no_gold_set_api", exchanged: 0, kim: 0 };
    }
    const idToKey = {
      kim_phong: "kimphong",
      thien_hoang: "thienhoang",
      dinh_quoc: "dinhquoc",
      dong_sat: "dongsat",
      an_bang: "anbang"
    };
    const enabledKeys = [];
    if (Array.isArray(setIds)) {
      for (const sid of setIds) {
        const k = idToKey[String(sid || "").trim()] || String(sid || "").trim();
        if (k && !enabledKeys.includes(k)) enabledKeys.push(k);
      }
    }
    window.__VLM_PROTECT_GOLD_SET_KEYS__ = enabledKeys.slice();
    if (!enabledKeys.length) return { ok: true, exchanged: 0, kim: 0, sets: [] };
    if (!(window.__VLM_GOLD_SET_REJECTED__ instanceof Set)) {
      window.__VLM_GOLD_SET_REJECTED__ = new Set();
    }
    const rej = window.__VLM_GOLD_SET_REJECTED__;
    const st = await this.getGoldSetStatus(false);
    let used = st && Number.isSafeInteger(st.used) ? st.used : 0;
    const daily = st && Number.isSafeInteger(st.daily) && st.daily > 0 ? st.daily : 10;
    if (used >= daily) {
      return { ok: true, exchanged: 0, kim: 0, used: used, daily: daily, capped: true, sets: [] };
    }
    let exchanged = 0;
    let totalKim = 0;
    const doneSets = [];
    const errors = [];
    const dayNow = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    const slotNow = typeof m0 === "undefined" ? "" : String(m0);
    for (const set of GOLD_SET_EXCHANGE) {
      if (exchanged >= 2 || used >= daily) break;
      if (!enabledKeys.includes(set.key)) continue;
      const pieces = goldSetPieces(set);
      if (!pieces.length) continue;
      const picked = [];
      let complete = true;
      for (const piece of pieces) {
        const found = o.inv.find(function (it) {
          if (!it || goldSetOf(it) !== set || it.n !== piece.n) return false;
          if (typeof goldSetRefusal === "function" && goldSetRefusal(it)) return false;
          const eid = String(it.equipmentId || it.uid || "");
          if (eid && rej.has(eid)) return false;
          return true;
        });
        if (!found) { complete = false; break; }
        picked.push(found);
      }
      if (!complete) continue;
      const chk = goldSetCheck(picked);
      if (!chk || chk.error) continue;
      const ids = picked.map(function (it) { return it.equipmentId; });
      try {
        const res = await localEquipmentCommand("gold-set-exchange", [ids], function () {
          const r = typeof goldSetExchange === "function" ? goldSetExchange(picked) : { ok: false, msg: "no_fn" };
          if (r && r.ok) o.knb = (o.knb || 0) + (Number(r.kim) || set.kim || 0);
          return r;
        });
        if (res && res.ok) {
          exchanged++;
          totalKim += Number(res.kim) || set.kim || 0;
          used++;
          doneSets.push(set.n);
          window.__VLM_GOLD_SET_QUOTA__ = { used: used, daily: daily, day: dayNow, slot: slotNow, at: Date.now() };
        } else {
          const msg = String((res && (res.msg || res.error)) || "");
          errors.push(set.n + ": " + msg);
          if (/tối đa|giới hạn|10 bộ|hôm nay/i.test(msg)) {
            used = daily;
            window.__VLM_GOLD_SET_QUOTA__ = { used: daily, daily: daily, day: dayNow, slot: slotNow, at: Date.now() };
            break;
          }
          if (/giftcode|gm|quà|không nhận/i.test(msg)) {
            for (const it of picked) {
              const eid = String(it.equipmentId || it.uid || "");
              if (eid) rej.add(eid);
            }
          }
        }
      } catch (err) {
        const msg = String((err && err.message) || err);
        errors.push(set.n + ": " + msg);
        if (/tối đa|giới hạn|10 bộ|hôm nay/i.test(msg)) {
          used = daily;
          window.__VLM_GOLD_SET_QUOTA__ = { used: daily, daily: daily, day: dayNow, slot: slotNow, at: Date.now() };
          break;
        }
        if (/giftcode|gm|quà|không nhận/i.test(msg)) {
          for (const it of picked) {
            const eid = String(it.equipmentId || it.uid || "");
            if (eid) rej.add(eid);
          }
        }
      }
    }
    return { ok: true, exchanged: exchanged, kim: totalKim, used: used, daily: daily, sets: doneSets, errors: errors };
  },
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
    if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (window.localGameStorage && window.localGameStorage.frozen)) {
      return { ok: false, reason: "tx_busy" };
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
      const serverAuth = typeof localEquipmentSourceActive === "function" && localEquipmentSourceActive();
      const enterZone = function (z, a, reasonMsg) {
        if (!isUnlocked(z)) return false;
        if (a > 0 && typeof Un !== "undefined" && Un[z] && Un[z][a - 1] &&
            typeof MapsEngine !== "undefined" && MapsEngine.isMapAvailable &&
            !MapsEngine.isMapAvailable(Un[z][a - 1].id)) {
          return false;
        }
        if (o.mode === "quest" || o.mode === "dg") o.mode = "farm";
        o.autoMap = false;
        if (!serverAuth) {
          (o.zalt || (o.zalt = {}))[z] = a;
        }
        const ok = !!On(z, reasonMsg, false, true, a);
        if (ok) {
          if (!serverAuth && typeof $ === "function") $();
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
  },
  setAutoLdt: function (enabled) {
    if (typeof o === "undefined" || !o || !o.fac) {
      return { ok: false, reason: "no_char" };
    }
    try {
      const want = Boolean(enabled);
      const changed = (o.autoLdt !== false) !== want;
      o.autoLdt = want;
      const serverAuth = typeof localEquipmentSourceActive === "function" && localEquipmentSourceActive();
      if (changed && !serverAuth && typeof $ === "function") $();
      return { ok: true, changed, autoLdt: want };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  useDaTauTicketIfReady: async function (maxUses) {
    if (typeof o === "undefined" || !o || !o.fac || typeof nA !== "function" || typeof Qe !== "function" || typeof N !== "function" || typeof f2 !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    try {
      if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
          (typeof localRewardPending === "function" && localRewardPending()) ||
          (window.localGameStorage && window.localGameStorage.frozen)) {
        return { ok: false, reason: "busy" };
      }
      const minLv = typeof kA === "number" ? kA : 20;
      if ((o.lvl | 0) < minLv) return { ok: false, reason: "low_lvl" };
      const serverCap = (typeof T4 === "number" && T4 > 0) ? (T4 | 0) : 100;
      const capUses = maxUses > 0 ? Math.min(serverCap, Math.floor(Number(maxUses) || serverCap)) : serverCap;
      const dt = nA();
      const ldtNow = N("misc", "ldt") | 0;
      const beforeLim = Qe();
      const beforeUsed = typeof localDaTauTokenUses === "function"
        ? (Number(localDaTauTokenUses(dt)) || 0)
        : Math.max((dt.ldtDay === dt.day ? (dt.ldtUsed | 0) : 0), Math.ceil((dt.extra || 0) / 20));
      if (beforeUsed >= capUses || beforeUsed >= serverCap || (dt.today | 0) >= 140 || (dt.today | 0) < beforeLim || ldtNow <= 0) {
        return { ok: true, used: false, today: dt.today | 0, limit: beforeLim, ldt: ldtNow, ldtUsed: beforeUsed };
      }
      const res = await Promise.resolve(f2(true));
      const dtAfter = nA();
      const afterLim = Qe();
      const afterLdt = N("misc", "ldt") | 0;
      const afterUsed = typeof localDaTauTokenUses === "function"
        ? (Number(localDaTauTokenUses(dtAfter)) || 0)
        : Math.max((dtAfter.ldtDay === dtAfter.day ? (dtAfter.ldtUsed | 0) : 0), Math.ceil((dtAfter.extra || 0) / 20));
      return { ok: true, used: Boolean(res !== false && (afterLim > beforeLim || afterLdt < ldtNow)), today: dtAfter.today | 0, limit: afterLim, ldt: afterLdt, ldtUsed: afterUsed };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  useDaTauFinishToken: async function () {
    if (typeof o === "undefined" || !o || !o.fac || typeof useDaTauCompletionToken !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    try {
      if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
          (typeof localRewardPending === "function" && localRewardPending()) ||
          (window.localGameStorage && window.localGameStorage.frozen)) {
        return { ok: false, reason: "busy" };
      }
      const res = await Promise.resolve(useDaTauCompletionToken());
      return { ok: res !== false, res: res };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  submitDaTauGoldIfReady: async function () {
    if (typeof o === "undefined" || !o || !o.fac || typeof nA !== "function" || typeof Gs !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    if (o.mode !== "quest") return { ok: false, reason: "not_quest_mode" };
    try {
      if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
          (typeof localRewardPending === "function" && localRewardPending()) ||
          (window.localGameStorage && window.localGameStorage.frozen)) {
        return { ok: false, reason: "busy" };
      }
      const dt = nA();
      const cur = dt && dt.cur;
      if (!cur || cur.t !== "gold") return { ok: true, submitted: false, reason: "not_gold_task" };
      const cost = Number(cur.cost) || 0;
      if (cost <= 0 || (Number(o.gold) || 0) < cost) {
        return { ok: true, submitted: false, reason: "not_enough_gold", cost: cost, gold: Number(o.gold) || 0 };
      }
      const serverAuth = typeof localEquipmentSourceActive === "function" && localEquipmentSourceActive();
      const res = await Promise.resolve(Gs(false));
      if (!serverAuth && typeof $ === "function") $();
      if (typeof V === "function") V();
      return { ok: res !== false, submitted: res !== false, cost: cost };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  buyKtcItem: async function (itemKey, reqQty) {
    if (typeof o === "undefined" || !o || !o.fac || typeof J0 === "undefined" || typeof Ba !== "function") {
      return { ok: false, reason: "no_fn" };
    }
    if (window.__vlmKtcBuyBusy) return { ok: false, reason: "busy" };
    if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (window.localGameStorage && window.localGameStorage.frozen)) {
      return { ok: false, reason: "reward_busy" };
    }
    const key = String(itemKey || "");
    const entry = J0.find(function (x) { return x && x.k === key; });
    if (!entry) return { ok: false, reason: "not_found" };
    const want = Math.max(1, Math.min(100, Math.floor(Number(reqQty) || 1)));
    let maxCan = want;
    if (entry.knb > 0) maxCan = Math.min(maxCan, Math.floor((Number(o.knb) || 0) / entry.knb));
    else if (entry.gold > 0) maxCan = Math.min(maxCan, Math.floor((Number(o.gold) || 0) / entry.gold));
    if (key === "ldt" && typeof T4 === "number" && typeof C4 === "function") {
      maxCan = Math.min(maxCan, Math.max(0, (T4 | 0) - (C4().n | 0)));
    }
    if (maxCan <= 0) return { ok: false, reason: "limit_or_currency", n: 0 };
    window.__vlmKtcBuyBusy = true;
    try {
      const prevLdt = typeof N === "function" && key === "ldt" ? (N("misc", "ldt") | 0) : 0;
      const res = await Ba(key, maxCan);
      if (res === false || res === 0) return { ok: false, reason: "rejected", n: 0 };
      const afterLdt = typeof N === "function" && key === "ldt" ? (N("misc", "ldt") | 0) : 0;
      const bought = typeof res === "number" ? res : (key === "ldt" && afterLdt > prevLdt ? (afterLdt - prevLdt) : maxCan);
      return { ok: bought > 0, n: bought, ldt: afterLdt };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err), n: 0 };
    } finally {
      window.__vlmKtcBuyBusy = false;
    }
  },
  getKnbStatus: async function () {
    if (typeof o === "undefined" || !o || !o.fac) return { ok: false, reason: "no_char" };
    const price = typeof $4 === "number" ? $4 : 100000;
    let gold = Number(o.gold) || 0, knb = Number(o.knb) || 0;
    let used = typeof Ji === "function" ? (Ji().n | 0) : 0;
    let limit = typeof q7 === "number" ? (q7 | 0) : 1000;
    if (window.localGameAuth && typeof localTradeApi === "function" && typeof m0 === "number") {
      try {
        const res = await localTradeApi("/api/gold/exchange?slot=" + m0);
        if (res && typeof res === "object") {
          if (typeof res.gold === "number") gold = res.gold;
          if (typeof res.balance === "number") knb = res.balance;
          if (typeof res.used === "number") used = res.used | 0;
          if (typeof res.limit === "number") limit = res.limit | 0;
        }
      } catch (_) {}
    }
    return { ok: true, gold: gold, knb: knb, used: used, limit: limit, price: price };
  },
  buyKnbBatch: async function (amount) {
    if (typeof o === "undefined" || !o || !o.fac || typeof Ba !== "function") return { ok: false, reason: "no_fn" };
    if (window.__vlmKnbBuyBusy) return { ok: false, reason: "busy" };
    if ((typeof localRewardBusy !== "undefined" && localRewardBusy) ||
        (typeof localRewardPending === "function" && localRewardPending()) ||
        (window.localGameStorage && window.localGameStorage.frozen)) {
      return { ok: false, reason: "reward_busy" };
    }
    const limit = typeof q7 === "number" ? (q7 | 0) : 1000;
    const amt = Math.max(1, Math.min(limit, Math.floor(Number(amount) || 0)));
    const price = typeof $4 === "number" ? $4 : 100000;
    if ((Number(o.gold) || 0) < amt * price) return { ok: false, reason: "not_enough_gold" };
    window.__vlmKnbBuyBusy = true;
    try {
      const res = await Ba("knb", amt);
      return { ok: Boolean(res && (typeof res !== "number" || res > 0)), bought: amt };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    } finally {
      window.__vlmKnbBuyBusy = false;
    }
  },
  flushSaveQuick: function () {
    try {
      if ((typeof localEquipmentSourceActive === "function" && localEquipmentSourceActive()) ||
          (typeof localRewardBusy !== "undefined" && localRewardBusy) ||
          (typeof localRewardPending === "function" && localRewardPending()) ||
          (window.localGameStorage && window.localGameStorage.frozen)) {
        return;
      }
      if (typeof $ === "function") $();
    } catch (_) {}
  }
};

window.__VLM_WORLD_BOSS__ = {
  getLocalState: function () {
    const hud = document.querySelector(".world-boss-native-hud");
    let hudEnded = false;
    if (hud) {
      const prog = hud.querySelector("progress[data-hp]");
      const msg = (hud.querySelector("[data-message]")?.textContent || "").trim();
      const maxVal = prog ? Number(prog.max) : 0;
      const curVal = prog ? Number(prog.value) : 0;
      if ((maxVal > 0 && curVal <= 0) || /kết thúc|tiêu diệt|hết giờ/i.test(msg)) {
        hudEnded = true;
      }
    }
    const nativeActive = Boolean(
      typeof worldBossNativeClient !== "undefined" &&
      worldBossNativeClient &&
      typeof worldBossNativeClient.active === "function" &&
      worldBossNativeClient.active()
    );
    const inArena = Boolean(
      hud ||
      document.querySelector(".world-boss-world") ||
      document.getElementById("worldBossArena") ||
      nativeActive ||
      (typeof l !== "undefined" && l && l.worldBoss && l.worldBoss.eventId)
    );
    const inTown = Boolean(typeof l !== "undefined" && l && l.town);
    const backBtn = document.getElementById("bBack");
    const hasBackBtn = Boolean(backBtn && !backBtn.hidden && backBtn.offsetParent !== null);
    return { inArena, nativeActive, hudEnded, inTown, hasBackBtn };
  },
  getStatus: async function () {
    if (typeof o === "undefined" || !o || !o.fac || typeof localTradeApi !== "function" || typeof m0 !== "number") {
      return { ok: false, reason: "not_ready" };
    }
    try {
      const native = Boolean(window.localGameConfig && window.localGameConfig.worldBossNative === true);
      const data = await localTradeApi((native ? "/api/world-boss/native/status?" : "/api/world-boss/status?") +
        new URLSearchParams({ slot: m0, characterId: o.characterId }));
      const boss = data && data.boss;
      const sched = data && data.schedule;
      const serverNow = Number(data && data.serverNow) || Date.now();
      const hp = boss && Number.isFinite(Number(boss.hp)) ? Number(boss.hp) : 0;
      const maxHp = boss && Number.isFinite(Number(boss.maxHp)) ? Number(boss.maxHp) : 0;
      const reason = boss && boss.reason ? String(boss.reason) : "";
      const eventId = boss && boss.id ? String(boss.id) : "";
      const dead = Boolean(
        boss && (
          boss.phase === "ended" ||
          reason === "killed" ||
          (maxHp > 0 && hp <= 0) ||
          (Number(boss.endsAt) > 0 && serverNow >= Number(boss.endsAt))
        )
      );
      const live = Boolean(boss && boss.phase === "active" && !dead && serverNow < boss.endsAt);
      const refTimes = live ? boss : (sched || boss || {});
      const loc = this.getLocalState();
      return {
        ok: true,
        enabled: Boolean(data && data.enabled),
        native: native,
        live: live,
        dead: dead,
        eventId: eventId,
        hp: hp,
        maxHp: maxHp,
        reason: reason,
        continuous: Boolean(data && data.continuous),
        serverNow: serverNow,
        startsAt: Number(refTimes && refTimes.startsAt) || 0,
        endsAt: Number(refTimes && refTimes.endsAt) || 0,
        phase: boss ? boss.phase : "none",
        participating: Boolean(data && data.me && data.me.participating),
        inArena: loc.inArena,
        nativeActive: loc.nativeActive,
        hudEnded: loc.hudEnded,
        inTown: loc.inTown
      };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  leaveInstanceIfNeeded: function () {
    if (typeof l === "undefined" || !l) return false;
    let exited = false;
    if (l.tower && typeof Cs === "function") { Cs(false); exited = true; }
    if (l.dg && typeof Qt === "function") { Qt(); exited = true; }
    if (l.sat && typeof zs === "function") { zs(); exited = true; }
    return exited;
  },
  openAndJoin: async function () {
    if (typeof N1 !== "function") return { ok: false, reason: "no_fn" };
    this.leaveInstanceIfNeeded();
    N1("world-boss");
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const btn = document.getElementById("worldBossJoin");
      if (btn && !btn.disabled) {
        btn.click();
        return { ok: true, joined: true };
      }
      if (document.getElementById("worldBossArena") || document.querySelector(".world-boss-native-hud")) {
        return { ok: true, alreadyIn: true };
      }
    }
    return { ok: false, reason: "join_btn_unavailable" };
  },
  closeArenaIfEnded: function () {
    try {
      if (typeof worldBossPresence !== "undefined" && worldBossPresence && typeof worldBossPresence.stop === "function") {
        worldBossPresence.stop();
      }
      if (typeof worldBossBattle !== "undefined" && worldBossBattle && typeof worldBossBattle.close === "function") {
        worldBossBattle.close();
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: String(err && err.message ? err.message : err) };
    }
  },
  finishAndExitArena: async function () {
    const loc = this.getLocalState();
    let synced = false;
    if ((loc.nativeActive || loc.inArena) &&
        typeof localEquipmentSourceCommand === "function" &&
        typeof localEquipmentSourceActive === "function" &&
        localEquipmentSourceActive()) {
      try {
        await localEquipmentSourceCommand("sync");
        synced = true;
      } catch (_) {}
    }
    this.closeArenaIfEnded();
    try {
      if (document.getElementById("worldBossPanel") && typeof n0 === "function") n0();
    } catch (_) {}
    let exitedTown = false;
    if (typeof l !== "undefined" && l && l.town) {
      const backBtn = document.getElementById("bBack");
      if (backBtn) {
        try { backBtn.click(); exitedTown = true; } catch (_) {}
      }
    }
    return { ok: true, synced, exitedTown };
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
      return Boolean(typeof l !== "undefined" && l && (l.tower || l.dg || l.sat || l.battlefield));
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
        try { localStorage.removeItem(key); } catch (__) {}
        return { ok: false, reason: "pending_corrupt_cleared" };
      }
      if (!operation || operation.url !== "/api/events/christmas/action" || !operation.payload ||
          operation.payload.accountId !== ctx.accountId || operation.payload.generation !== ctx.generation ||
          operation.payload.slot !== ctx.slot || typeof operation.payload.requestId !== "string") {
        try { localStorage.removeItem(key); } catch (__) {}
        return { ok: false, reason: "pending_mismatch_cleared" };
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
      const isClientReject = Boolean(err && typeof err.status === "number" && err.status >= 400 && err.status < 500);
      if (isClientReject && !acknowledged) {
        try {
          if (localStorage.getItem(key) === JSON.stringify(operation)) {
            localStorage.removeItem(key);
          }
        } catch (_) {}
      }
      return {
        ok: false,
        uncertain: Boolean(!isClientReject || err?.uncertain || acknowledged),
        error: String(err && err.message ? err.message : err)
      };
    } finally {
      window.__vlmChristmasActionBusy = false;
    }
  }
};

var __vlmClearU3 = function () {
  if (typeof U3 !== "undefined" && U3 && U3.size) {
    for (const c of U3.values()) {
      if (c && typeof c.width === "number") {
        c.width = 0;
        c.height = 0;
      }
    }
    U3.clear();
  }
  if (typeof Xa !== "undefined" && Xa && typeof Xa.width === "number") { Xa.width = 0; Xa.height = 0; }
  if (typeof Q3 !== "undefined" && Q3 && typeof Q3.width === "number") { Q3.width = 0; Q3.height = 0; }
};

var __vlmPruneMapImages = function () {
  if (typeof of === "undefined" || !of) return 0;
  const keep = new Set();
  const addUrl = (u) => {
    if (!u || typeof u !== "string") return;
    keep.add(u);
    try {
      const parsed = new URL(u, location.href);
      keep.add(parsed.href);
      keep.add(parsed.pathname.replace(/^\\/+/, ""));
    } catch (_) {}
  };
  const addAnimKey = (key) => {
    if (!key || typeof E0 === "undefined" || !E0 || !E0.anim) return;
    const anim = E0.anim[key];
    if (!anim) return;
    for (const sp of Object.values(anim)) {
      if (sp && sp.f) addUrl("img/a/" + sp.f);
    }
  };
  try {
    if (typeof l !== "undefined" && l && l.bgImg) {
      addUrl(l.bgImg.currentSrc);
      addUrl(l.bgImg.src);
    }
    if (typeof Jt === "function") {
      const hero = Jt();
      if (hero) {
        if (hero.img) addUrl(hero.img);
        if (hero.anim) addAnimKey(hero.anim);
      }
    }
    if (typeof _1 === "function") {
      const liveEnemies = _1();
      if (Array.isArray(liveEnemies)) {
        for (const e of liveEnemies) {
          if (e && e.anim) addAnimKey(e.anim);
        }
      }
    }
    if (typeof AA === "function" && typeof o !== "undefined" && o && typeof d0 !== "undefined" &&
        typeof l !== "undefined" && l && !l.town && !l.tower && !l.dg && typeof r0 !== "undefined" && r0) {
      const zone = AA(Math.min(o.stage || 1, d0));
      if (zone) {
        const ids = Array.isArray(zone.m) ? zone.m.slice() : [];
        if (zone.boss != null) ids.push(zone.boss);
        for (const id of ids) {
          const mon = r0[id];
          if (mon) {
            if (mon.img) addUrl(mon.img);
            if (mon.anim) addAnimKey(mon.anim);
          }
        }
      }
    }
    if (typeof MapsEngine !== "undefined" && MapsEngine && typeof MapsEngine.getMap === "function") {
      const mapId = (typeof l !== "undefined" && l && l.town && typeof E0 !== "undefined" && E0.town)
        ? E0.town.id
        : (typeof l !== "undefined" && l && l.tower && typeof Hn !== "undefined" && Hn)
          ? Hn.id
          : (typeof Z0 !== "undefined" && Z0 && Z0.key != null) ? Z0.key : null;
      const map = mapId != null ? MapsEngine.getMap(mapId) : null;
      if (map && Array.isArray(map.layers)) {
        for (const layer of map.layers) {
          if (layer && "image" in layer) addUrl(MapsEngine.resolveMapAsset(map.id, layer.image));
          if (layer && layer.type === "world" && Array.isArray(layer.objects)) {
            for (const obj of layer.objects) {
              if (obj && obj.image) addUrl(MapsEngine.resolveMapAsset(map.id, obj.image));
            }
          }
        }
      }
    }
  } catch (_) {}
  let freed = 0;
  for (const k of Object.keys(of)) {
    if (!/(?:^|\\/)(?:maps|img\\/bg|bg|img\\/a)\\//i.test(k)) continue;
    const img = of[k];
    if (!img) { delete of[k]; continue; }
    if (typeof l !== "undefined" && l && img === l.bgImg) continue;
    let inKeep = keep.has(k);
    if (!inKeep) {
      try {
        const s = img.currentSrc || img.src || "";
        if (s && (keep.has(s) || keep.has(new URL(s, location.href).pathname.replace(/^\\/+/, "")))) {
          inKeep = true;
        }
      } catch (_) {}
    }
    if (inKeep) continue;
    try { img.src = ""; } catch (_) {}
    delete of[k];
    freed++;
  }
  return freed;
};

var __vlmTrimAudioCache = function () {
  if (!window.__VLM_AUDIO_MUTED__) return 0;
  let freed = 0;
  if (typeof c0 !== "undefined" && c0 && c0.buf) {
    for (const k of Object.keys(c0.buf)) { delete c0.buf[k]; freed++; }
    if (c0.loading) {
      for (const k of Object.keys(c0.loading)) delete c0.loading[k];
    }
  }
  return freed;
};

window.__VLM_MEM_TRIM__ = function (force) {
  try {
    const freedMaps = __vlmPruneMapImages();
    if (force || (typeof U3 !== "undefined" && U3 && U3.size > 120)) __vlmClearU3();
    const freedAudio = __vlmTrimAudioCache();
    return {
      freedMaps,
      freedAudio,
      ofKeys: typeof of !== "undefined" && of ? Object.keys(of).length : -1,
      u3Size: typeof U3 !== "undefined" && U3 ? U3.size : -1,
      audioKeys: typeof c0 !== "undefined" && c0 && c0.buf ? Object.keys(c0.buf).length : -1
    };
  } catch (_) {
    return null;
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
  const nPMountAnchor = '  !l.mounted && !n && (v.moving || l.town) && Ka(!0, !0);';
  const nPMountRepl = '  !l.mounted && !n && (v.moving || l.town) && !__vlmBlockTowerMount() && Ka(!0, !0);';
  if (patched.includes(nPMountAnchor)) {
    patched = patched.replace(nPMountAnchor, () => nPMountRepl);
  }
  const oDMountAnchor = '  if (a > e.rad + 300 && S3()) Ka(!0, !0);';
  const oDMountRepl = '  if (a > e.rad + 300 && S3() && !__vlmBlockTowerMount()) Ka(!0, !0);';
  if (patched.includes(oDMountAnchor)) {
    patched = patched.replace(oDMountAnchor, () => oDMountRepl);
  }
  const tdAuthAnchor =
    '  if (!prediction && typeof localEquipmentSourceAuthoritative === "function" && localEquipmentSourceAuthoritative()) {\n' +
    '    localEquipmentSourceFrame(A);\n' +
    '    return;\n' +
    '  }';
  const tdAuthRepl =
    '  if (!prediction && typeof localEquipmentSourceAuthoritative === "function" && localEquipmentSourceAuthoritative()) {\n' +
    '    if (typeof __vlmTowerKiteStep === "function") __vlmTowerKiteStep(A);\n' +
    '    localEquipmentSourceFrame(A);\n' +
    '    return;\n' +
    '  }';
  if (patched.includes(tdAuthAnchor)) {
    patched = patched.replace(tdAuthAnchor, () => tdAuthRepl);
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

  const u3ClearAnchor = '    U3.size > 600 && U3.clear(),';
  const u3ClearRepl = '    U3.size > 160 && __vlmClearU3(),';
  if (patched.includes(u3ClearAnchor)) {
    patched = patched.replace(u3ClearAnchor, () => u3ClearRepl);
  }

  const renderMapKeyAnchor = '    if (renderMapKey !== Z0.key) { renderImages.clear(); renderMapKey = Z0.key; }';
  const renderMapKeyRepl = '    if (renderMapKey !== Z0.key) { renderImages.clear(); if (typeof __vlmPruneMapImages === "function") __vlmPruneMapImages(); if (typeof __vlmClearU3 === "function") __vlmClearU3(); renderMapKey = Z0.key; }';
  if (patched.includes(renderMapKeyAnchor)) {
    patched = patched.replace(renderMapKeyAnchor, () => renderMapKeyRepl);
  }

  const z8HeadAnchor = 'var z8 = function (A) {\n  c0.buf[A] ||';
  const z8HeadRepl = 'var z8 = function (A) {\n  if (window.__VLM_AUDIO_MUTED__) return;\n  c0.buf[A] ||';
  if (patched.includes(z8HeadAnchor)) {
    patched = patched.replace(z8HeadAnchor, () => z8HeadRepl);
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

  const tradeApiRe = /var localTradeApi = async function \(url, options\) \{[\s\S]*?throw new Error\("Không thể kết nối máy chủ\."\);\n\};/;
  const tradeApiRepl =
    'var localTradeApi = async function (url, options) {\n' +
    '  const isPost = Boolean(options && options.method === "POST");\n' +
    '  const retryablePost = isPost && (typeof url === "string") && (\n' +
    '    url.indexOf("/api/equipment/sources") === 0 || url.indexOf("/api/storage") === 0 ||\n' +
    '    (options && typeof options.body === "string" && options.body.indexOf("\\"requestId\\"") >= 0)\n' +
    '  );\n' +
    '  const attempts = isPost ? (retryablePost ? 4 : 1) : 4;\n' +
    '  for (let attempt = 0; attempt < attempts; attempt++) {\n' +
    '    let response;\n' +
    '    try {\n' +
    '      response = await fetch(url, {\n' +
    '        cache: "no-store",\n' +
    '        credentials: "same-origin",\n' +
    '        signal: AbortSignal.timeout(isPost ? 15000 : 12000),\n' +
    '        ...options,\n' +
    '      });\n' +
    '    } catch (error) {\n' +
    '      if (attempt + 1 < attempts) {\n' +
    '        await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));\n' +
    '        continue;\n' +
    '      }\n' +
    '      const message = error && error.name === "TimeoutError" ? "Máy chủ phản hồi quá chậm" : String(error && error.message || error);\n' +
    '      throw Object.assign(new Error(message), { uncertain: isPost });\n' +
    '    }\n' +
    '    if ([502, 503, 504].includes(response.status) && attempt + 1 < attempts && (!isPost || retryablePost)) {\n' +
    '      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));\n' +
    '      continue;\n' +
    '    }\n' +
    '    let result;\n' +
    '    try {\n' +
    '      result = await response.json();\n' +
    '    } catch {\n' +
    '      if (attempt + 1 < attempts && (!isPost || retryablePost)) {\n' +
    '        await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));\n' +
    '        continue;\n' +
    '      }\n' +
    '      throw Object.assign(new Error("Phản hồi máy chủ không hợp lệ."), { uncertain: isPost });\n' +
    '    }\n' +
    '    if (!response.ok)\n' +
    '      throw Object.assign(new Error(result.error || `HTTP ${response.status}`),\n' +
    '        { uncertain: response.status >= 500, status: response.status });\n' +
    '    return result;\n' +
    '  }\n' +
    '  throw new Error("Không thể kết nối máy chủ.");\n' +
    '};';
  if (tradeApiRe.test(patched)) {
    patched = patched.replace(tradeApiRe, () => tradeApiRepl);
  }

  const flushAnchor = '    if (!retry && !sourceBatchId) await storage.flush();';
  const flushRepl =
    '    if (!combatIndependent && typeof localEquipmentJobs !== "undefined" && localEquipmentJobs && localEquipmentJobs.size > 0) {\n' +
    '      try { await Promise.allSettled(Array.from(localEquipmentJobs.values())); } catch (_) {}\n' +
    '    }\n' +
    '    if (!retry && !sourceBatchId) await storage.flush();';
  if (patched.includes(flushAnchor)) {
    patched = patched.replace(flushAnchor, () => flushRepl);
  }

  // Hook A: Protect collected Common Gold set pieces from game's built-in autoSellSharedGold
  const sharedGoldSellAnchor =
    'var lootSharedGoldSellable = item =>\n' +
    '  WA().autoSellSharedGold === true && autoLootEquipment(item) && !lootAlwaysProtected(item) &&\n' +
    '  autoLootCommonGold(item) && [32,33,35,36,37,38].includes(item.set.grp);';
  const sharedGoldSellRepl =
    'var __vlmShouldKeepGoldSetPiece = function (item) {\n' +
    '  try {\n' +
    '    const keys = window.__VLM_PROTECT_GOLD_SET_KEYS__;\n' +
    '    if (!Array.isArray(keys) || !keys.length) return false;\n' +
    '    if (typeof goldSetOf !== "function" || typeof goldSetRefusal !== "function") return false;\n' +
    '    const set = goldSetOf(item);\n' +
    '    if (!set || !keys.includes(set.key)) return false;\n' +
    '    if (item.lock || (Number(item.enh) || 0) > 0) return false;\n' +
    '    const rej = window.__VLM_GOLD_SET_REJECTED__;\n' +
    '    const eid = String(item.equipmentId || item.uid || "");\n' +
    '    if (rej && eid && rej.has(eid)) return false;\n' +
    '    const inv = Array.isArray(o && o.inv) ? o.inv : [];\n' +
    '    const validCopies = inv.filter(x => x && goldSetOf(x) === set && x.n === item.n && !goldSetRefusal(x) && !(rej && rej.has(String(x.equipmentId || x.uid || ""))));\n' +
    '    if (!inv.includes(item)) return validCopies.length === 0;\n' +
    '    return validCopies.length > 0 && validCopies[0] === item;\n' +
    '  } catch { return false; }\n' +
    '};\n' +
    'var lootSharedGoldSellable = item =>\n' +
    '  WA().autoSellSharedGold === true && autoLootEquipment(item) && !lootAlwaysProtected(item) &&\n' +
    '  autoLootCommonGold(item) && [32,33,35,36,37,38].includes(item.set.grp) && !__vlmShouldKeepGoldSetPiece(item);';
  if (patched.includes(sharedGoldSellAnchor)) {
    patched = patched.replace(sharedGoldSellAnchor, () => sharedGoldSellRepl);
  }

  // Hook B: Capture server's authoritative 500-floor daily tower reward cap flag
  const towerCapAnchor = 'if (Number.isSafeInteger(outcome.towerDailyCapped)) {';
  const towerCapRepl =
    'if (Number.isSafeInteger(outcome.towerDailyCapped)) {\n' +
    '    try { window.__VLM_TOWER_DAILY_CAPPED__ = { count: outcome.towerDailyCapped, day: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), at: Date.now() }; } catch {}';
  if (patched.includes(towerCapAnchor)) {
    patched = patched.replace(towerCapAnchor, () => towerCapRepl);
  }

  return patched;
}

const mainWorldBootstrap = `
(function () {
  if (window.__VLM_GAME_PATCHER__) return;
  window.__VLM_GAME_PATCHER__ = true;
  window.__VLM_TARGET_PRIO__ = window.__VLM_TARGET_PRIO__ || 'near';

  // Mask Function.prototype.toString for wrapped native APIs
  try {
    const nativeToStringMap = new WeakMap();
    const origFnToString = Function.prototype.toString;
    const maskedFnToString = function () {
      if (nativeToStringMap.has(this)) return nativeToStringMap.get(this);
      return origFnToString.apply(this, arguments);
    };
    nativeToStringMap.set(maskedFnToString, 'function toString() { [native code] }');
    Function.prototype.toString = maskedFnToString;
    window.__VLM_MASK_NATIVE__ = function (fn, name) {
      if (typeof fn !== 'function') return fn;
      const sig = 'function ' + (name || fn.name || '') + '() { [native code] }';
      nativeToStringMap.set(fn, sig);
      try {
        Object.defineProperty(fn, 'toString', {
          value: function () { return sig; },
          configurable: true,
          writable: true
        });
      } catch (_) {}
      return fn;
    };
  } catch (_) {}

  // Guard WebRTC STUN/host IP leak
  try {
    ['RTCPeerConnection', 'webkitRTCPeerConnection'].forEach(function (rtcName) {
      const OrigRtc = window[rtcName];
      if (typeof OrigRtc !== 'function') return;
      const WrappedRtc = function (cfg, mediaConstraints) {
        const safeCfg = (cfg && typeof cfg === 'object') ? Object.assign({}, cfg) : {};
        safeCfg.iceServers = [];
        safeCfg.iceTransportPolicy = 'relay';
        return new OrigRtc(safeCfg, mediaConstraints);
      };
      WrappedRtc.prototype = OrigRtc.prototype;
      try { Object.setPrototypeOf(WrappedRtc, OrigRtc); } catch (_) {}
      if (typeof window.__VLM_MASK_NATIVE__ === 'function') {
        window.__VLM_MASK_NATIVE__(WrappedRtc, rtcName);
      }
      window[rtcName] = WrappedRtc;
    });
  } catch (_) {}

  const fetchSharedGameJs = (srcUrl) => new Promise((resolve, reject) => {
    const reqId = 'gjs_' + Math.random().toString(36).slice(2);
    let done = false;
    const onResp = (ev) => {
      const d = ev && ev.detail;
      if (!d || d.reqId !== reqId) return;
      done = true;
      window.removeEventListener('__vlm_game_js_res__', onResp);
      if (d.ok && typeof d.code === 'string' && d.code.length > 10000) resolve(d.code);
      else reject(new Error(d && d.error ? d.error : 'cache_miss'));
    };
    window.addEventListener('__vlm_game_js_res__', onResp);
    try {
      window.dispatchEvent(new CustomEvent('__vlm_game_js_req__', { detail: { reqId, url: srcUrl } }));
    } catch (e) {
      window.removeEventListener('__vlm_game_js_res__', onResp);
      reject(e);
      return;
    }
    setTimeout(() => {
      if (done) return;
      window.removeEventListener('__vlm_game_js_res__', onResp);
      reject(new Error('cache_timeout'));
    }, 8000);
  });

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
      fetchSharedGameJs(srcUrl)
        .catch(() =>
          fetch(srcUrl, { credentials: 'same-origin' }).then((res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
          })
        )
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
  window.addEventListener('__vlm_game_js_req__', async (ev) => {
    const d = ev && ev.detail;
    if (!d || !d.reqId || !d.url) return;
    try {
      const res = await ipcRenderer.invoke('cache:fetchGameJs', d.url);
      window.dispatchEvent(new CustomEvent('__vlm_game_js_res__', {
        detail: { reqId: d.reqId, ok: Boolean(res && res.ok), code: res && res.code, error: res && res.error }
      }));
    } catch (err) {
      window.dispatchEvent(new CustomEvent('__vlm_game_js_res__', {
        detail: { reqId: d.reqId, ok: false, error: String(err) }
      }));
    }
  });
} catch (_) {}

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
