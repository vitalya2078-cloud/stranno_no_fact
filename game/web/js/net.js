// Связь. В приложении — мост Native (Wi-Fi), в обычном браузере — BroadcastChannel между вкладками, чтобы проверять игру без телефона.
const N = globalThis.Native;
const subs = new Set();
export const onNet = (f) => { subs.add(f); return () => subs.delete(f); };
const fire = (e) => { for (const f of [...subs]) f(e); };
globalThis.__native = fire;

function devNative() {
  const ch = new BroadcastChannel("eltar-dev"), me = Math.random().toString(36).slice(2); let hosting = null, scan = false, seq = 1; const conns = new Map(); // id → {peer, their}
  const post = (o) => ch.postMessage({ from: me, ...o });
  ch.onmessage = ({ data: d }) => {
    if (d.to && d.to !== me) return;
    if (d.k === "ask" && hosting) post({ k: "here", to: d.from, info: hosting });
    if (d.k === "here" && scan) fire({ type: "found", ip: d.from, port: 1, info: d.info });
    if (d.k === "dial" && hosting) { const id = seq++; conns.set(id, { peer: d.from, their: d.id }); post({ k: "ok", to: d.from, id: d.id, their: id }); fire({ type: "open", id }); }
    if (d.k === "ok") { conns.set(d.id, { peer: d.from, their: d.their }); fire({ type: "open", id: d.id }); }
    if (d.k === "msg" && conns.has(d.id)) fire({ type: "msg", id: d.id, data: d.data });
    if (d.k === "close" && conns.delete(d.id)) fire({ type: "closed", id: d.id });
  };
  const close = (id) => { const c = conns.get(id); if (c) { conns.delete(id); post({ k: "close", to: c.peer, id: c.their }); fire({ type: "closed", id }); } };
  addEventListener("pagehide", () => [...conns.keys()].forEach(close));
  setInterval(() => scan && post({ k: "ask" }), 800);
  return { host: (i) => { hosting = i; return JSON.stringify({ port: 1, ips: ["192.168.0.10"] }); }, setInfo: (i) => { hosting = i; }, scan: (on) => { scan = on; if (on) post({ k: "ask" }); },
    connect: (ip) => { const id = seq++; post({ k: "dial", to: ip, id }); setTimeout(() => { if (!conns.has(id)) fire({ type: "fail", what: "connect" }); }, 1500); },
    send: (id, data) => { const c = conns.get(id); if (c) post({ k: "msg", to: c.peer, id: c.their, data }); }, close, stop: () => { hosting = null; scan = false; [...conns.keys()].forEach(close); },
    addresses: () => "[]", ready() {}, versions: () => JSON.stringify({ web: 0, apk: 0, apkName: "браузер" }), checkUpdate() {}, installApk() {}, restart: () => location.reload(), exit() {}, vibrate: (ms) => navigator.vibrate?.(ms) };
}
export const native = N || devNative();
export const inApp = !!N;
