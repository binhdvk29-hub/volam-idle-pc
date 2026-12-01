// Preload cho <webview> — Chạy trước bootstrap.js để hỗ trợ chọn mục tiêu ưu tiên (Gần nhất / Nhiệm vụ / Boss 3 cấp)
const { webFrame } = require('electron');

function patchGameScriptSource(code) {
  let patched = code;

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

if (typeof module === 'object' && module.exports) {
  module.exports = { patchGameScriptSource };
}
