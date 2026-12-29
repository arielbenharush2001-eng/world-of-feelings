"use strict";
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const W = Object.fromEntries(WORDS.map(x => [x.w, x]));
const pic = (w, n) => `img/${w}-${n}.jpg`;
/* In the one-file version every picture, sound and PDF is packed inside the page (window.PACK). */
const A = p => (window.PACK && PACK[p]) || p;
const T = h => h.replace(/(src|href)="((?:img|audio|worksheets)\/[^"]+)"/g, (m, k, p) => `${k}="${A(p)}"`);
const cap = s => s[0].toUpperCase() + s.slice(1);
const long = w => w.length > 7 ? " long" : "";
const view = $("#view"), body = document.body;

const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  home: svg('<path d="M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10M10.5 19.5v-5h3v5"/>'),
  full: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  note: svg('<path d="M6 4h12v16H6zM9.5 9h5M9.5 13h5"/>'),
  ear: svg('<path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>'),
  next: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  prev: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  again: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3.5V8H15"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.6v14.8c0 .9 1 1.4 1.7.9l10.7-7.4c.6-.4.6-1.4 0-1.8L8.700 3.700C8 3.200 7 3.700 7 4.600z"/></svg>',
  tick: svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
  swap: svg('<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>'),
  print: svg('<path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z"/>'),
  down: svg('<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>'),
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#F2A900" stroke="#D98A00" stroke-width="1.200" stroke-linejoin="round" d="m12 2.500 2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z"/></svg>'
};

/* ---------- sound ----------
   One Web Audio context plays everything. Browsers (Safari above all) block sounds that start by themselves;
   the first tap, on Start, unlocks this context and it stays unlocked for the whole lesson. */
let ac = null;
const AC = window.AudioContext || window.webkitAudioContext;
function ctx() { if (!ac && AC) { try { ac = new AC(); } catch (e) {} } return ac; }
const wake = [];
function unlock() {
  const c = ctx(); if (!c) return;
  if (c.state !== "running") {
    try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
    const p = c.resume(); if (p && p.then) p.then(woke, () => {});
  } else woke();
}
function woke() { if (ac && ac.state === "running") wake.splice(0).forEach(f => f()); }
["pointerdown", "pointerup", "touchend", "mousedown", "click", "keydown"].forEach(e => addEventListener(e, unlock, true));
const running = () => new Promise(r => { if (ac && ac.state === "running") return r(); wake.push(r); if (ac) { const p = ac.resume(); if (p && p.then) p.then(woke, () => {}); } });

const bufs = {};
function bytes(k) {
  const p = `audio/${k}.mp3`, raw = window.PACK_RAW && PACK_RAW[p];
  if (raw) return Promise.resolve(raw.slice().buffer);
  return fetch(p).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
}
const load = k => bufs[k] || (bufs[k] = bytes(k).then(b => new Promise((ok, no) => { const q = ctx().decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); })).catch(e => { delete bufs[k]; throw e; }));

let sayId = 0, live = null;
/* say("w-happy","i-happy") plays the clips one after another; a new call always replaces the old one. */
async function say(...keys) {
  const id = ++sayId;
  if (live) { const stop = live; live = null; stop(); }
  for (const k of keys) {
    if (typeof k === "number") { await new Promise(r => setTimeout(r, k)); if (id !== sayId) return false; continue; }
    const ok = await playClip(k, id);
    if (id !== sayId) return false;
    if (!ok) console.warn("sound did not play:", k);
  }
  live = null; return true;
}
async function playClip(k, id) {
  let buf = null;
  if (ctx()) try { buf = await load(k); } catch (e) {}
  if (id !== sayId) return false;
  if (buf) {
    await running(); if (id !== sayId) return false;
    return new Promise(res => {
      const n = ac.createBufferSource(); let t = 0; n.buffer = buf; n.connect(ac.destination);
      const end = v => { clearTimeout(t); n.onended = null; res(v); };
      n.onended = () => end(true); t = setTimeout(() => end(true), buf.duration * 1000 + 700);
      live = () => { end(false); try { n.stop(); } catch (e) {} };
      n.start();
    });
  }
  /* fallback: a plain audio element (only when the page is opened from a folder of separate files) */
  return new Promise(res => {
    const a = new Audio(A(`audio/${k}.mp3`)), end = v => { a.onended = a.onerror = null; res(v); };
    live = () => { end(false); a.pause(); };
    a.onended = () => end(true); a.onerror = () => end(false); a.play().catch(() => end(false));
  });
}
function tone(notes, type = "triangle", vol = .16) {
  try {
    if (!ctx() || ac.state !== "running") return;
    notes.forEach(([f, t, d]) => {
      const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .015); g.gain.exponentialRampToValueAtTime(.001, s + d);
      o.start(s); o.stop(s + d + .05);
    });
  } catch (e) {}
}
const fx = {
  good: () => tone([[659, 0, .25], [784, .1, .25], [1047, .2, .5]]),
  soft: () => tone([[330, 0, .2], [294, .13, .3]], "sine", .13),
  flip: () => tone([[520, 0, .09]], "sine", .1),
  win: () => tone([[523, 0, .2], [659, .13, .2], [784, .26, .2], [1047, .39, .7], [1319, .52, .8]])
};

/* ---------- stars and confetti ---------- */
const mem = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
let stars = +mem.get("wof-stars") || 0;
const starred = new Set();               // each question earns its star once per game
function addStar(key) {
  if (key && starred.has(key)) return;
  if (key) starred.add(key);
  stars++; mem.set("wof-stars", stars); $("#jarN").textContent = stars;
  const j = $("#jar"); j.classList.remove("pop"); void j.offsetWidth; j.classList.add("pop");
}
const unstar = p => [...starred].forEach(k => k.startsWith(p) && starred.delete(k));
const cv = $("#fx"), cx = cv.getContext("2d"); let bits = [], raf = 0;
function confetti(n = 60, x = .5, y = .45) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  cv.width = innerWidth; cv.height = innerHeight;
  const k = innerHeight / 900, col = ["#F2A900", "#E4572E", "#0F8FA8", "#7A4FA8", "#D1448A", "#3E8E5A"];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (5 + Math.random() * 13) * k; bits.push({ x: x * cv.width, y: y * cv.height, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 7 * k, r: (9 + Math.random() * 13) * k, a, s: (Math.random() - .5) * .3, c: pick(col), star: Math.random() < .5, l: 95 + Math.random() * 40, g: .38 * k }); }
  if (!raf) raf = requestAnimationFrame(draw);
}
function draw() {
  cx.clearRect(0, 0, cv.width, cv.height);
  bits = bits.filter(b => b.l-- > 0 && b.y < cv.height + 40);
  for (const b of bits) {
    b.x += b.vx; b.y += b.vy; b.vy += b.g; b.vx *= .985; b.a += b.s;
    cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.globalAlpha = Math.min(1, b.l / 25); cx.fillStyle = b.c;
    if (b.star) { cx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? b.r * .45 : b.r, t = i * .6283; cx.lineTo(Math.sin(t) * r, -Math.cos(t) * r); } cx.fill(); } else cx.fillRect(-b.r / 2, -b.r / 4, b.r, b.r / 2);
    cx.restore();
  }
  raf = bits.length ? requestAnimationFrame(draw) : 0;
  if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
}

/* ---------- frame ---------- */
function fit() { const s = Math.min(innerWidth / 1600, innerHeight / 900); $("#stage").style.transform = `scale(${s})`; }
addEventListener("resize", fit); fit();
let step = -1, nav = { next: null, prev: null }, runId = 0;
function tint(w) { const r = document.documentElement.style; if (w) { r.setProperty("--c", w.c); r.setProperty("--tint", w.bg); } }
/* Draws a screen. fn wires it up. next/prev are what the arrow keys do. */
function show(html, cls = "") { runId++; view.innerHTML = T(`<section class="scr ${cls}">${html}</section>`); return view.firstElementChild; }
function bar() {
  body.classList.toggle("home", step < 0);
  $("#path").innerHTML = STEPS.map((s, i) => `<button style="--s:${s.c}" class="${i === step ? "now" : i < step ? "done" : ""}" data-i="${i}" aria-label="${s.t}" title="${s.t}" ${i === step ? 'aria-current="step"' : ""}>${i === step ? `${i + 1}. ${s.t}` : i + 1}</button>`).join("");
  $$("#path button").forEach(b => b.onclick = () => go(+b.dataset.i));
}
const SCREENS = {};
function go(i) {
  say(); step = Math.max(-1, Math.min(STEPS.length - 1, i));
  nav = { next: () => go(step + 1), prev: () => go(step - 1) };
  $("#note").hidden = true; $("#bNote").classList.remove("on"); clock.stop();
  bar();
  if (step < 0) return home();
  const s = STEPS[step]; tint({ c: s.c, bg: "#FFF6E0" });
  $("#sky").style.background = `linear-gradient(color-mix(in srgb,${s.c} 26%,#fff),color-mix(in srgb,${s.c} 9%,#fff) 60%,#FFF3D6)`;
  SCREENS[s.id]();
}
const stepNext = label => `<button class="btn sm white" data-go>${label || STEPS[step + 1].t} ${I.next}</button>`;
const wireGo = r => { const b = $("[data-go]", r); if (b) b.onclick = () => go(step + 1); };

$("#bHome").innerHTML = I.home; $("#bFull").innerHTML = I.full; $("#bNote").innerHTML = I.note; $("#jarIcon").innerHTML = I.star; $("#jarN").textContent = stars;
$("#bHome").onclick = () => go(-1);
const full = () => { const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const f = e.requestFullscreen || e.webkitRequestFullscreen; if (f) { const p = f.call(e); if (p && p.catch) p.catch(() => {}); } } };
$("#bFull").onclick = full;
$("#bNote").onclick = () => { const n = $("#note"); n.hidden = !n.hidden; $("#bNote").classList.toggle("on", !n.hidden); if (!n.hidden) drawNote(); };

/* countdown shared by the teacher note and the practice screen */
const clock = {
  left: 0, t: 0,
  set(m) { this.stop(); this.left = m * 60; this.paint(); },
  paint() { const s = `${this.left / 60 | 0}:${String(this.left % 60).padStart(2, "0")}`; $$("[data-clock]").forEach(e => e.textContent = s); $$("[data-clockgo]").forEach(e => e.textContent = this.t ? e.dataset.off : e.dataset.on); },
  stop() { clearInterval(this.t); this.t = 0; },
  toggle() { if (this.t) this.stop(); else { if (!this.left) this.left = STEPS[step].min * 60; this.t = setInterval(() => { if (--this.left <= 0) { this.left = 0; this.stop(); fx.win(); } this.paint(); }, 1000); } this.paint(); }
};
function drawNote() {
  const n = $("#note"), s = STEPS[step];
  if (!s) {
    n.innerHTML = `<h3>לפני שמתחילים</h3><ul><li>השיעור: 45 דקות, שמונה תחנות.</li><li>מעבר בין מסכים: הכפתורים שעל המסך, או מקשי החצים.</li><li>מסך מלא: הכפתור למעלה, או המקש <q>F</q>.</li><li>בדיקת רמקולים: לוחצים על הכפתור <b>בדיקת קול</b> כאן למטה.</li><li>מדפיסים מראש את דפי העבודה ואת דף המורה. הם נמצאים בתחנה 7.</li></ul><div class="tm"><button id="snd">בדיקת קול</button><button id="rs">איפוס הכוכבים</button></div>`;
    $("#snd").onclick = () => say("hello");
    $("#rs").onclick = () => { stars = 0; starred.clear(); mem.set("wof-stars", 0); $("#jarN").textContent = 0; $("#rs").textContent = "אופס ✓"; };
    return;
  }
  if (!clock.t && !clock.left || clock.of !== step) { clock.of = step; clock.set(s.min); }
  n.innerHTML = `<h3><span>תחנה ${step + 1}</span><span>${s.min} דקות</span></h3><ul>${s.note.map(x => `<li>${x}</li>`).join("")}</ul><div class="tm"><span data-clock></span><button data-clockgo data-on="הפעלת שעון" data-off="עצירה"></button><button id="ck0">מההתחלה</button></div>`;
  $("[data-clockgo]", n).onclick = () => clock.toggle(); $("#ck0").onclick = () => clock.set(s.min); clock.paint();
}
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|VIDEO/.test(e.target.tagName)) return;
  const pop = $(".veil"); if (e.key === "Escape" && pop) return pop.remove();
  if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); pop ? pop.remove() : nav.next && nav.next(); }
  else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); pop ? pop.remove() : nav.prev && nav.prev(); }
  else if (e.key.toLowerCase() === "f") full();
});

/* ---------- home ---------- */
function home() {
  const r = show(`<div class="hero"><img src="img/hero.jpg" alt="Ruby and Max in a world of floating islands, each island with a different feeling"><h1>The World of Feelings</h1><button class="btn">${I.play} Start</button><p class="copy">© 2026 Ariel Ben Harush. All rights reserved.<br>Video and original game: Pirchy’s English Fun</p></div>`);
  let started = false;
  const start = async () => { if (started) return go(0); started = true; const id = runId; const b = $(".btn", r); b.innerHTML = `${I.next} Go`; await say("title", 200, "hello"); if (id === runId) go(0); };
  $(".btn", r).onclick = start; nav.next = start; nav.prev = null;
}

/* ---------- 1 hello (also closes the lesson) ---------- */
function popCard(w, n, onClose) {
  const x = W[w]; tint(x);
  const v = document.createElement("div"); v.className = "veil";
  v.innerHTML = T(`<div class="card" role="dialog" aria-label="${w}"><div class="pic"><img src="${pic(w, n)}" alt=""></div><div class="side"><div class="word${long(w)}">${w}</div><div class="sent">I am <b>${w}</b>.</div><button class="btn" data-say>${I.ear} Listen</button><button class="btn white" data-x>${I.prev} Back</button></div></div>`);
  view.firstElementChild.append(v);
  const close = () => { say(); v.remove(); onClose && onClose(); };
  const talk = () => say("w-" + w, 250, "i-" + w);
  $("[data-say]", v).onclick = talk; $("[data-x]", v).onclick = close; v.onclick = e => e.target === v && close();
  $("[data-x]", v).focus({ preventScroll: true }); talk();
}
function askYou(last) {
  const order = shuffle(WORDS);
  const r = show(`<div class="ask"><h2>How are you today?</h2><button class="ib" data-q aria-label="Listen to the question">${I.ear}</button></div>
   <div class="ten">${order.map((x, i) => `<button class="pic" data-w="${x.w}" data-n="${i % 2 + 1}" aria-label="${x.w}"><img src="${pic(x.w, i % 2 + 1)}" alt=""></button>`).join("")}</div>
   <div class="foot"><span></span>${last ? `<button class="btn sm" data-bye>Goodbye ${I.next}</button>` : stepNext()}</div>`);
  $("[data-q]", r).onclick = () => say("q-you");
  $$(".ten .pic", r).forEach(b => b.onclick = () => popCard(b.dataset.w, b.dataset.n));
  wireGo(r); if (last) $("[data-bye]", r).onclick = bye;
  say(300, "q-you");
}
SCREENS.hello = () => askYou(false);

/* ---------- 2 watch ---------- */
SCREENS.watch = () => {
  let found = 0;
  const r = show(`<div class="watch"><div><div class="tv"><video controls playsinline preload="metadata" src="${LINKS.video}"></video><div class="fall" hidden><span>The video opens on Pirchy’s site</span><a class="btn" href="${LINKS.video}" target="_blank" rel="noopener">${I.play} Open the video</a></div></div>
    <div class="row" style="margin-top:22px;justify-content:flex-start"><a class="btn sm white" href="${LINKS.video}" target="_blank" rel="noopener">${I.play} Open the video</a><a class="btn sm white" href="${LINKS.game}" target="_blank" rel="noopener">Original game</a><a class="btn sm white" href="${LINKS.topic}" target="_blank" rel="noopener">Original site</a></div></div>
    <div><div class="row" style="justify-content:space-between;margin-bottom:12px"><strong style="font-size:38px">Can you find 10?</strong><strong style="font-size:42px"><span data-f>0</span>/10</strong></div><div class="spot">${WORDS.map(x => `<button class="pic" data-w="${x.w}" aria-label="${x.w}"><img src="${pic(x.w, 2)}" alt=""></button>`).join("")}</div></div></div>
    <div class="foot"><span></span>${stepNext()}</div>`);
  const v = $("video", r); v.onerror = () => $(".fall", r).hidden = false; v.onplay = () => say();
  $$(".spot .pic", r).forEach(b => b.onclick = () => {
    if (b.classList.toggle("hit")) { b.insertAdjacentHTML("beforeend", `<span class="tick">${I.tick}</span>`); found++; fx.good(); if (v.paused) say(250, "w-" + b.dataset.w); if (found === 10) { addStar("watch"); confetti(120); } }
    else { $(".tick", b).remove(); found--; }
    $("[data-f]", r).textContent = found;
  });
  wireGo(r); say("watch");
};

/* ---------- 3 learn ---------- */
SCREENS.learn = () => learn(0);
function learn(i) {
  const x = WORDS[i], w = x.w; let n = 1; tint(x);
  const r = show(`<div class="learn"><button class="pic" data-pic aria-label="Another picture"><img src="${pic(w, 1)}" alt="${w}"><span class="flipimg ib">${I.swap}</span></button>
    <div class="side"><div class="word${long(w)}">${w}</div><button class="btn" data-a>${I.ear} Word</button><div class="sent">I am <b>${w}</b>.</div><button class="btn" data-b>${I.ear} Sentence</button>
    <div class="act"><button class="btn sm" data-c>Show me!</button><div class="he" lang="he">${x.act}</div></div></div></div>
    <div class="foot"><button class="btn sm white" data-p ${i ? "" : "disabled"}>${I.prev} Back</button><div class="dots">${WORDS.map((y, k) => `<button data-k="${k}" class="${k === i ? "now" : ""}" aria-label="${y.w}"><img src="${pic(y.w, 1)}" alt=""></button>`).join("")}</div>${i < 9 ? `<button class="btn sm" data-n>Next ${I.next}</button>` : `<button class="btn sm" data-n>Let’s play ${I.next}</button>`}</div>`);
  const next = () => i < 9 ? learn(i + 1) : go(step + 1), prev = () => i ? learn(i - 1) : go(step - 1);
  $("[data-a]", r).onclick = () => say("w-" + w); $("[data-b]", r).onclick = () => say("i-" + w); $("[data-c]", r).onclick = () => say("show-" + w);
  $("[data-pic]", r).onclick = () => { n = 3 - n; const im = $("[data-pic] img", r); im.src = A(pic(w, n)); im.animate && im.animate([{ opacity: .2 }, { opacity: 1 }], 350); say("w-" + w); };
  $("[data-n]", r).onclick = next; $("[data-p]", r).onclick = prev; $$(".dots button", r).forEach(b => b.onclick = () => learn(+b.dataset.k));
  nav = { next, prev };
  say(...(i ? [250] : ["learn", 300]), "w-" + w, 700, "w-" + w, 500, "i-" + w);
}

/* ---------- 4 listen ---------- */
const others = (w, n) => shuffle(WORDS.filter(x => x.w !== w && !CLOSE[w].includes(x.w) && !CLOSE[x.w].includes(w))).slice(0, n).map(x => x.w);
const praise = () => pick(["good1", "good2", "good3", "good4"]);
const PRAISE = { good1: "Well done!", good2: "Great job!", good3: "Super!", good4: "Yes! That’s right!" };
const dotsHtml = (n, i, ok) => `<div class="prog">${Array.from({ length: n }, (_, k) => `<i class="${ok.has(k) ? "ok" : ""} ${k === i ? "now" : ""}"></i>`).join("")}</div>`;
SCREENS.listen = () => { unstar("L"); listen(0, shuffle(WORDS).map(x => { const o = others(x.w, 2); return { w: x.w, o: shuffle([x.w, ...o]).map(w => [w, 1 + (Math.random() * 2 | 0)]) }; }), new Set()); };
function listen(i, qs, ok) {
  if (i >= qs.length) return finish("listen", () => SCREENS.listen(), () => listen(qs.length - 1, qs, ok));
  const q = qs[i], w = q.w; let done = false;
  const r = show(`<div class="ask"><h2>Listen and choose</h2><button class="btn" data-q>${I.ear} Listen</button></div>
    <div class="three">${q.o.map(([o, n], k) => `<button class="pic" data-w="${o}" aria-label="Picture ${k + 1}"><img src="${pic(o, n)}" alt=""><span class="num">${k + 1}</span></button>`).join("")}</div><div class="msg" aria-live="polite" style="margin-top:12px"></div>
    <div class="foot"><button class="btn sm white" data-p ${i ? "" : "disabled"}>${I.prev} Back</button><button class="btn sm white" data-r>${I.again} Again</button><span data-dots>${dotsHtml(qs.length, i, ok)}</span><button class="btn sm" data-n>Next ${I.next}</button></div>`);
  const msg = $(".msg", r), talk = () => say("w-" + w, 700, "w-" + w);
  $("[data-q]", r).onclick = talk;
  $$(".three .pic", r).forEach(b => b.onclick = () => {
    if (done) return say("w-" + b.dataset.w);
    if (b.dataset.w === w) {
      done = true; b.classList.add("yes"); $$(".three .pic", r).forEach(o => o !== b && o.classList.add("dim"));
      const p = praise(); msg.className = "msg"; msg.textContent = PRAISE[p]; fx.good(); confetti(70); addStar("L" + w); ok.add(i); $("[data-dots]", r).innerHTML = dotsHtml(qs.length, i, ok);
      say(400, p, 250, "w-" + w);
    } else { b.classList.add("no"); msg.className = "msg try"; msg.textContent = "Try again!"; fx.soft(); say(200, "try", 300, "w-" + w); }
  });
  const next = () => listen(i + 1, qs, ok), prev = () => i ? listen(i - 1, qs, ok) : go(step - 1);
  $("[data-n]", r).onclick = next; $("[data-p]", r).onclick = prev; $("[data-r]", r).onclick = () => listen(i, qs, ok);
  nav = { next, prev };
  i ? say(350, "w-" + w, 700, "w-" + w) : say("listen", 500, "w-" + w, 700, "w-" + w);
}

/* ---------- 5 detectives ---------- */
SCREENS.detect = () => { unstar("D"); detect(0, CASES.map(c => ({ ...c, o: shuffle([c.w, ...others(c.w, 2)]) })), new Set()); };
function detect(i, qs, ok) {
  if (i >= qs.length) return finish("detect", () => SCREENS.detect(), () => detect(qs.length - 1, qs, ok));
  const q = qs[i], He = cap(q.g); let done = false;
  const r = show(`<div class="det"><div class="pic"><img src="img/${q.img}.jpg" alt=""></div><div class="opts"><div class="row" style="justify-content:flex-start;gap:16px"><h2 style="font-size:50px;white-space:nowrap">How does ${q.g} feel?</h2><button class="ib" data-q aria-label="Listen to the question">${I.ear}</button></div>
    ${q.o.map(w => `<div class="opt" data-w="${w}" style="--tint:${W[w].bg}"><button class="pickw" aria-label="${w}"><img src="${pic(w, W[w].g1 === q.g ? 2 : 1)}" alt=""><span style="color:${W[w].c}">${w}</span></button><button class="ib" data-h="${w}" aria-label="Listen: ${w}">${I.ear}</button></div>`).join("")}
    <div class="he" lang="he">${q.he}</div></div></div>
    <div class="foot"><button class="btn sm white" data-p ${i ? "" : "disabled"}>${I.prev} Back</button><button class="btn sm white" data-r>${I.again} Again</button><span data-dots>${dotsHtml(qs.length, i, ok)}</span><button class="btn sm" data-n>Next ${I.next}</button></div>`);
  const ask = () => say("q-" + q.g); $("[data-q]", r).onclick = ask;
  $$("[data-h]", r).forEach(b => b.onclick = e => { e.stopPropagation(); say("w-" + b.dataset.h); });
  $$(".opt", r).forEach(b => b.onclick = () => {
    const w = b.dataset.w; if (done) return say("w-" + w);
    if (w === q.w) {
      done = true; tint(W[w]); b.classList.add("yes"); $$(".opt", r).forEach(o => o !== b && o.classList.add("dim"));
      $(".det>.pic", r).insertAdjacentHTML("beforeend", `<div class="full">${He} is <b>${w}</b>.</div>`);
      fx.good(); confetti(70, .3); addStar("D" + i); ok.add(i); $("[data-dots]", r).innerHTML = dotsHtml(qs.length, i, ok); say(400, q.g + "-" + w, 600, q.g + "-" + w);
    } else { b.classList.add("no"); fx.soft(); say(200, "try", 250, "q-" + q.g); }
  });
  const next = () => detect(i + 1, qs, ok), prev = () => i ? detect(i - 1, qs, ok) : go(step - 1);
  $("[data-n]", r).onclick = next; $("[data-p]", r).onclick = prev; $("[data-r]", r).onclick = () => detect(i, qs, ok);
  nav = { next, prev }; tint({ c: STEPS[step].c, bg: "#EADFF6" });
  i ? say(350, "q-" + q.g) : say("detectives", 400, "q-" + q.g);
}
function finish(id, again, back) {
  tint({ c: STEPS[step].c, bg: "#FFF6E0" });
  const r = show(`<div class="party"><div class="pic"><img src="img/party.jpg" alt="Ruby and Max celebrate"></div><h2>Hooray!</h2><div class="row"><button class="btn white" data-a>${I.again} Play again</button><button class="btn" data-go>${STEPS[step + 1].t} ${I.next}</button></div></div>`);
  $("[data-a]", r).onclick = again; wireGo(r); nav = { next: () => go(step + 1), prev: back || again };
  fx.win(); confetti(160); say(500, "hooray");
}

/* ---------- 6 memory ---------- */
SCREENS.memory = () => {
  const r = show(`<h2>Memory Challenge</h2><div class="levels">
    <button class="lvl" data-l="1"><strong>Level 1</strong><span class="duo"><span><img src="${pic("cold", 1)}" alt=""></span><span><img src="${pic("cold", 2)}" alt=""></span></span><span style="font-size:34px">Picture + Picture</span></button>
    <button class="lvl" data-l="2"><strong>Level 2</strong><span class="duo"><span><img src="${pic("cold", 1)}" alt=""></span><span style="color:${W.cold.c}">cold</span></span><span style="font-size:34px">Picture + Word</span></button></div><div class="foot"><span></span>${stepNext()}</div>`);
  $$(".lvl", r).forEach(b => b.onclick = () => memory(+b.dataset.l)); wireGo(r); say("memory");
};
function memory(level) {
  const ws = shuffle(WORDS).slice(0, 6).map(x => x.w), score = [0, 0]; let turn = 0, open = [], lock = false, got = 0;
  const cards = shuffle(ws.flatMap(w => [{ w, f: `<img src="${pic(w, 1)}" alt="">` }, { w, f: level === 1 ? `<img src="${pic(w, 2)}" alt="">` : `<span style="color:${W[w].c}">${w}</span>`, bg: W[w].bg }]));
  const team = (k, n) => `<div class="team" data-t="${k}"><img src="img/face-${n.toLowerCase()}.jpg" alt=""><span>Team ${n}</span><b>0</b></div>`;
  const r = show(`<div class="mem">${team(0, "Ruby")}<div class="grid">${cards.map((c, k) => `<button class="mc" data-k="${k}" aria-label="Card ${k + 1}"><span class="bk"></span><span class="fr" ${c.bg ? `style="background:${c.bg}"` : ""}>${c.f}<span class="tick">${I.tick}</span></span></button>`).join("")}</div><div style="display:grid;align-content:center;gap:22px">${team(1, "Max")}<button class="btn sm white" data-a>${I.again} New</button><button class="btn sm white" data-l>Levels</button></div></div>`);
  const id = runId, paint = () => $$(".team", r).forEach(t => { const k = +t.dataset.t; t.classList.toggle("turn", k === turn); $("b", t).textContent = score[k]; });
  $("[data-a]", r).onclick = () => memory(level); $("[data-l]", r).onclick = () => SCREENS.memory();
  nav = { next: () => go(step + 1), prev: () => SCREENS.memory() };
  $$(".mc", r).forEach(b => b.onclick = async () => {
    const c = cards[b.dataset.k];
    if (b.classList.contains("got")) return say("w-" + c.w);
    if (lock || b.classList.contains("up")) return;
    b.classList.add("up"); b.setAttribute("aria-label", c.w); fx.flip(); open.push(b);
    if (open.length < 2) return say(200, "w-" + c.w);
    lock = true; const [a, z] = open; open = [];
    const match = cards[a.dataset.k].w === c.w;
    const heard = say(200, "w-" + c.w);
    await Promise.race([heard, new Promise(s => setTimeout(s, 2500))]);
    if (id !== runId) return;
    if (match) {
      a.classList.add("got"); z.classList.add("got"); score[turn]++; got++; paint(); fx.good(); confetti(50); addStar();
      lock = false; if (got === 6) { await say(300, "good4"); if (id === runId) memoryEnd(level, score); }
    } else {
      await new Promise(s => setTimeout(s, 900)); if (id !== runId) return;
      [a, z].forEach(m => { m.classList.remove("up"); m.setAttribute("aria-label", "Card " + (+m.dataset.k + 1)); }); turn = 1 - turn; paint(); lock = false;
    }
  });
  paint();
}
function memoryEnd(level, score) {
  const r = show(`<div class="party"><div class="pic"><img src="img/party.jpg" alt="Ruby and Max celebrate"></div><h2>Hooray! You did it!</h2><div class="row"><button class="btn white" data-a>${I.again} Play again</button><button class="btn" data-l>${level === 1 ? "Level 2" : "Level 1"} ${I.next}</button><button class="btn white" data-go>${STEPS[step + 1].t} ${I.next}</button></div></div>`);
  $("[data-a]", r).onclick = () => memory(level); $("[data-l]", r).onclick = () => memory(3 - level); wireGo(r);
  nav = { next: () => go(step + 1), prev: () => SCREENS.memory() }; fx.win(); confetti(200); say(500, "hooray");
}

/* ---------- 7 practice ---------- */
const HOSTED = !!window.HOSTED;             // the claude.ai preview cannot open PDF files
function zoom(n) {
  let k = 1; const v = document.createElement("div"); v.className = "veil";
  const draw = () => { v.innerHTML = T(`<div class="pageview"><img src="worksheets/worksheet-${n}-color-${k}.jpg" alt="Worksheet ${n}, page ${k}"><div class="side"><button class="btn" data-k>Page ${3 - k} ${I.swap}</button><button class="btn white" data-x>${I.prev} Back</button></div></div>`); $("[data-k]", v).onclick = () => { k = 3 - k; draw(); }; $("[data-x]", v).onclick = () => v.remove(); };
  v.onclick = e => e.target === v && v.remove(); draw(); view.firstElementChild.append(v);
}
SCREENS.practice = () => {
  const pdf = (f, icon, t, cls) => HOSTED ? "" : `<a class="btn sm ${cls}" href="worksheets/${f}.pdf" target="_blank" rel="noopener">${icon} ${t}</a>`;
  const sh = (n, he) => `<div class="sheet"><button class="pv" data-z="${n}" aria-label="Show worksheet ${n}"><img src="worksheets/worksheet-${n}-color-1.jpg" alt=""></button><div class="in"><h3>Worksheet ${n}</h3><div class="he" lang="he">${he}</div>${pdf(`worksheet-${n}-color`, I.print, "Color", "")}${pdf(`worksheet-${n}-bw`, I.print, "Black and white", "white")}<button class="btn sm white" data-z="${n}">Show on the board</button></div></div>`;
  const r = show(`<div class="sheets">${sh(1, "תמונות בלבד, בלי קריאה")}${sh(2, "מילים קצרות עם תמונה")}</div>
    <div class="row" style="margin-top:34px"><span class="clock" data-clock></span><button class="btn sm" data-clockgo data-on="Start the clock" data-off="Stop"></button><button class="btn sm white" data-0>${I.again} 10:00</button></div>
    <div class="foot">${HOSTED ? "<span></span>" : `<a class="btn sm white" href="worksheets/teacher-answer-key.pdf" target="_blank" rel="noopener"><span class="he" lang="he" style="font-size:28px">דף תשובות למורה</span></a>`}${stepNext()}</div>`);
  $$("[data-z]", r).forEach(b => b.onclick = () => zoom(b.dataset.z));
  clock.of = step; clock.set(10); $("[data-clockgo]", r).onclick = () => clock.toggle(); $("[data-0]", r).onclick = () => clock.set(10); clock.paint(); wireGo(r); say("practice");
};

/* ---------- 8 exit ---------- */
SCREENS.exit = () => exitPic(0);
function exitPic(i) {
  const q = EXIT[i], x = W[q.w]; tint(x); let shown = false;
  const next = () => i + 1 < EXIT.length ? exitPic(i + 1) : askYou2(), prev = () => i ? exitPic(i - 1) : go(step - 1);
  const r = show(`<div class="exitp"><div class="pic"><img src="img/${q.img}.jpg" alt=""></div><div class="side"><h2 style="text-align:left">How does ${q.g} feel?</h2><button class="btn white" data-q>${I.ear} Listen</button><div class="sent" data-s style="font-size:62px;font-weight:700">${cap(q.g)} is …</div><button class="btn" data-c>${I.tick} Check</button></div></div>
    <div class="foot"><button class="btn sm white" data-p>${I.prev} Back</button><button class="btn sm" data-n>Next ${I.next}</button></div>`);
  $("[data-q]", r).onclick = () => say("q-" + q.g);
  $("[data-c]", r).onclick = () => { $("[data-s]", r).innerHTML = `${cap(q.g)} is <b>${q.w}</b>.`; if (!shown) { shown = true; fx.good(); confetti(70); addStar("E" + i); } say(300, q.g + "-" + q.w); };
  $("[data-n]", r).onclick = next; $("[data-p]", r).onclick = prev; nav = { next, prev };
  i ? say(300, "q-" + q.g) : say("exit", 400, "q-" + q.g);
}
function askYou2() { tint({ c: STEPS[7].c, bg: "#FFF6E0" }); askYou(true); nav = { next: bye, prev: () => exitPic(EXIT.length - 1) }; }
function bye() {
  const r = show(`<div class="party"><div class="pic"><img src="img/party.jpg" alt="Ruby and Max celebrate"></div><h2>Goodbye!</h2><div class="row"><button class="btn white" data-a>${I.home} Home</button></div></div>`);
  $("[data-a]", r).onclick = () => go(-1); nav = { next: null, prev: askYou2 }; fx.win(); confetti(220); say(500, "bye");
}

/* ---------- start ---------- */
go(-1);
addEventListener("load", () => {
  const p = ["party", "face-ruby", "face-max"].concat(CASES.map(c => c.img), EXIT.map(c => c.img)).map(n => `img/${n}.jpg`).concat(WORDS.flatMap(x => [pic(x.w, 1), pic(x.w, 2)]));
  p.forEach(s => { const i = new Image(); i.src = A(s); (window._keep = window._keep || []).push(i); });
  WORDS.forEach(x => ["w-", "i-"].forEach(k => load(k + x.w).catch(() => {})));
});
