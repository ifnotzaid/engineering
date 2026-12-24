// Everything that moves on the page. Without this file, or with motion
// switched off, the page shows the same content standing still.
// motion.js decides whether things may move (calm.matches means they may not).

const $ = (sel, from = document) => from.querySelector(sel);
const $$ = (sel, from = document) => [...from.querySelectorAll(sel)];
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const phone = matchMedia("(max-width: 700px)");
const seen = (node, run, options) => new IntersectionObserver(([e]) => run(e.isIntersecting), options).observe(node);

/* ---------- Motion switch ---------- */

{
  const button = el(`<button class="motion" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="pause" d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/><path class="play" d="M4.5 2.2v11.6L13.5 8z"/></svg><span>Play motion</span></button>`);
  const label = () => { button.title = calm.matches ? "Play motion" : "Pause motion"; button.setAttribute("aria-label", button.title); };
  button.onclick = () => calm.toggle();
  calm.addEventListener("change", label);
  label();
  $(".top nav").append(button);
}

/* ---------- Headline: push the letters, they spring back ---------- */

{
  const h1 = $("h1"), letters = [];
  h1.setAttribute("aria-label", h1.textContent.trim().replace(/\s+/g, " "));
  for (const line of $$(".line", h1)) {
    line.setAttribute("aria-hidden", "true");
    line.innerHTML = line.textContent.trim().split(" ").map((w) => `<span class="word">${[...w].map((c) => `<span class="letter">${c}</span>`).join("")}</span>`).join(" ");
  }
  for (const node of $$(".letter", h1)) letters.push({ node, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0 });

  let frame = 0, last = 0, px = -9999, py = -9999, reach = 150;
  const measure = () => {
    const box = h1.getBoundingClientRect();
    reach = Math.max(70, parseFloat(getComputedStyle(h1).fontSize) * 1.15);
    for (const l of letters) { const r = l.node.getBoundingClientRect(); l.cx = r.left - box.left + r.width / 2 - l.x; l.cy = r.top - box.top + r.height / 2 - l.y; }
  };
  const step = (now) => {
    const dt = Math.min(0.03, (now - last) / 1000 || 0.016);
    last = now;
    let moving = false;
    for (const l of letters) {
      const dx = l.cx - px, dy = l.cy - py, d = Math.hypot(dx, dy) || 1, push = d < reach ? (1 - d / reach) ** 2 * reach * 0.42 : 0;
      l.vx += ((dx / d) * push - l.x) * 210 * dt - l.vx * 13 * dt;
      l.vy += ((dy / d) * push - l.y) * 210 * dt - l.vy * 13 * dt;
      l.x += l.vx * dt; l.y += l.vy * dt;
      if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.vx) + Math.abs(l.vy) > 0.15) moving = true;
      l.node.style.transform = `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) rotate(${(l.x * 0.22).toFixed(2)}deg)`;
    }
    frame = moving || px > -9999 ? requestAnimationFrame(step) : 0;
    if (!frame) for (const l of letters) l.node.style.transform = "";
  };
  const poke = (e) => {
    if (calm.matches) return;
    const box = h1.getBoundingClientRect();
    if (px < -999) measure();
    px = e.clientX - box.left; py = e.clientY - box.top;
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
  };
  const leave = () => { px = py = -9999; };
  h1.addEventListener("pointermove", poke);
  h1.addEventListener("pointerdown", poke);
  for (const type of ["pointerleave", "pointerup", "pointercancel"]) h1.addEventListener(type, leave);
}

/* ---------- Pay in 4 on the opening screen: two requests, one charge ---------- */

{
  const stage = $(".stage.pay");
  const live = el(`<div class="lamp-live" aria-hidden="true">
    <span class="press"></span>
    <svg class="lamp" viewBox="0 0 200 224"><clipPath id="shade"><path d="M18 124C18 12 182 12 182 124Z"/></clipPath>
      <path class="metal" d="M84 124h32l12 84H72zM60 208h80a8 8 0 0 1 8 8v4H52v-4a8 8 0 0 1 8-8z"/>
      <g clip-path="url(#shade)">${[0, 1, 2, 3].map((i) => `<rect class="band" style="--i:${i}" x="0" width="200" y="${103 - 21 * i}" height="${i < 3 ? 19 : 21}"/>`).join("")}</g></svg>
    <div class="score"><b class="sent">0</b><span>requests sent</span><b class="charged">0</b><span>charges at the bank</span></div>
    <p class="because"></p></div>`);
  stage.append(live);
  const press = $(".press", live), lamp = $(".lamp", live), sent = $(".sent", live), charged = $(".charged", live), because = $(".because", live);
  const STORIES = [
    ["Double-click Pay", 170, "Same key, so the second click gets the first answer."],
    ["Pay from two tabs", 60, "The order is locked, so the second tab is refused."],
    ["Lose the connection", 1000, "The retry gets the saved answer."],
    ["Lose the bank’s answer", 1300, "Same reference, so the bank does not charge again."],
  ];
  let visible = false, turn = 0, run = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const count = (node, n) => {
    node.textContent = n;
    node.animate([{ transform: "scale(1.35)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,1.6,.4,1)" });
  };
  const words = () => {
    $(".sent + span", live).textContent = sent.textContent === "1" ? "request sent" : "requests sent";
    $(".charged + span", live).textContent = charged.textContent === "1" ? "charge at the bank" : "charges at the bank";
  };

  // A request flies from the button to the lamp. The second one bounces off.
  function fly(second) {
    const dot = el(`<i class="request"></i>`), box = live.getBoundingClientRect(), a = press.getBoundingClientRect(), b = lamp.getBoundingClientRect();
    live.append(dot);
    const x0 = a.left + a.width / 2 - box.left, y0 = a.bottom - box.top, x1 = b.left + b.width * 0.5 - box.left, y1 = b.top + b.height * 0.2 - box.top;
    const at = (x, y, s = 1) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
    const way = dot.animate([{ transform: at(x0, y0, 0.4), opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: at(x1, y1), opacity: 1 }], { duration: 520, easing: "cubic-bezier(.5,0,.8,.6)" }).finished;
    return way.then(() => {
      if (!second) { dot.remove(); return; }
      const w = box.width;
      dot.animate([{ transform: at(x1, y1) }, { transform: at(x1 - w * 0.13, y1 - w * 0.07), offset: 0.35, easing: "ease-in" }, { transform: at(x1 - w * 0.24, y1 + w * 0.5, 0.8), opacity: 0 }], { duration: 950, easing: "ease-out" }).finished.then(() => dot.remove());
      lamp.animate([{ transform: "none" }, { transform: "rotate(2.4deg)" }, { transform: "rotate(-1.4deg)" }, { transform: "none" }], { duration: 420 });
    });
  }

  async function loop() {
    const mine = ++run, on = () => mine === run && visible && !calm.matches && !document.hidden;
    while (on()) {
      const [name, gap, why] = STORIES[turn++ % STORIES.length];
      live.classList.remove("lit", "told");
      sent.textContent = charged.textContent = "0"; words();
      press.textContent = name;
      press.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 350 });
      await wait(900); if (!on()) break;
      press.animate([{ transform: "none" }, { transform: "scale(.93)" }, { transform: "none" }], { duration: 220 });
      count(sent, 1); words();
      const first = fly(false).then(() => { if (mine !== run) return; live.classList.add("lit"); count(charged, 1); words(); });
      await wait(gap); if (!on()) break;
      if (turn % STORIES.length !== 0) press.animate([{ transform: "none" }, { transform: "scale(.93)" }, { transform: "none" }], { duration: 220 });
      count(sent, 2); words();
      await Promise.all([first, fly(true)]); if (!on()) break;
      because.textContent = why; live.classList.add("told");
      await wait(3000);
    }
  }
  const still = () => { run++; press.textContent = STORIES[3][0]; sent.textContent = "2"; charged.textContent = "1"; words(); because.textContent = STORIES[3][2]; live.classList.add("lit", "told"); };
  const update = () => { if (calm.matches) still(); else if (visible && !document.hidden) loop(); else run++; };
  seen(stage, (v) => { visible = v; update(); }, { threshold: 0.15 });
  calm.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  still();
}

/* ---------- Bank assistant: its own scene, drawn live ---------- */

{
  const tile = $(".stage.bank");
  const canvas = el(`<canvas aria-hidden="true"></canvas>`);
  tile.append(canvas, el(`<img class="paper" src="img/receipt.webp" alt="" aria-hidden="true">`));
  startScene(canvas);
}
{
  const screen = $("#bank-assistant .screen"), picture = $("picture", screen);
  const canvas = el(`<canvas aria-hidden="true"></canvas>`), ui = el(`<img class="layer" alt="" aria-hidden="true">`);
  const load = () => { ui.src = phone.matches ? "img/bank-ui-phone.webp" : "img/bank-ui.webp"; };
  ui.onload = () => screen.classList.add("ready");
  phone.addEventListener("change", load);
  seen(screen, (v) => { if (v && !ui.src) { picture.after(canvas, ui); load(); startScene(canvas); } }, { rootMargin: "600px" });
}

/* ---------- Real screens that follow the chosen run ---------- */

// Buttons on the screenshots, in percent of the picture: x, y, width, height.
const SPOTS = {
  pay: { wide: { double: [3.75, 62.7, 25.8, 14.9], tabs: [30.5, 62.7, 25.8, 14.9], drop: [3.75, 79.6, 25.8, 14.9], bank: [30.5, 79.6, 25.8, 14.9] },
    phone: { double: [4.1, 51.2, 44.9, 11.1], tabs: [51, 51.2, 44.9, 11.1], drop: [4.1, 63.4, 44.9, 13.7], bank: [51, 63.4, 44.9, 13.7] } },
  ask: { wide: { loan: [3.1, 81, 10.7, 5.7], id: [14.5, 81, 12.7, 5.7], refuse: [27.7, 81, 18.4, 5.7] }, phone: {} },
};

function follower(screen, spots, file) {
  const layers = {};
  let current = "";
  const show = async (name) => {
    current = name;
    if (name && !layers[name]) {
      const img = el(`<img class="layer shot" alt="" aria-hidden="true">`);
      img.src = file(name);
      layers[name] = img;
      $("picture", screen).parentElement.append(img);
    }
    if (name) await layers[name].decode().catch(() => {});
    if (current !== name) return;
    for (const [n, img] of Object.entries(layers)) img.classList.toggle("on", n === name);
  };
  const place = () => {
    $$(".spot", screen).forEach((s) => s.remove());
    for (const [name, [x, y, w, h]] of Object.entries(spots[phone.matches ? "phone" : "wide"])) {
      const spot = el(`<span class="spot" aria-hidden="true" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></span>`);
      spot.onclick = () => screen.dispatchEvent(new CustomEvent("pick", { detail: name }));
      screen.append(spot);
    }
  };
  phone.addEventListener("change", () => { for (const n in layers) { layers[n].remove(); delete layers[n]; } show(""); place(); });
  place();
  return show;
}

/* ---------- Logs that play back in real time ---------- */

function player(section, screen, show, kind) {
  const again = el(`<button class="again" type="button">Play again</button>`);
  $(".choose", section).append(again);
  let timers = [], clock = 0, ready = false;
  const chosen = () => $("input:checked", section).id.split("-")[1];
  const later = (ms, run) => timers.push(setTimeout(run, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(clock); };

  function finish(log) {
    stop();
    log.classList.remove("playing");
    $$("li", log).forEach((r) => r.classList.add("on"));
    const h4 = $("h4", log);
    if (h4.dataset.text) h4.textContent = h4.dataset.text;
    $(".ms", log)?.remove();
  }

  // Pay in 4: every line appears when it really happened.
  function playRun(log, name) {
    const h4 = $("h4", log), rows = $$("li", log), total = parseInt($("time", rows.at(-1)).textContent);
    h4.dataset.text ||= h4.textContent;
    let sent = 0, charged = 0;
    const ms = el(`<span class="ms" aria-hidden="true">0 ms</span>`);
    h4.before(ms);
    const say = () => { h4.textContent = `${sent} request${sent === 1 ? "" : "s"}, ${charged} charge${charged === 1 ? "" : "s"}`; };
    say();
    show(`${name}-start`);
    let lit = false;
    for (const row of rows) later(parseInt($("time", row).textContent), () => {
      row.classList.add("on");
      const text = $("span", row).textContent;
      if (text === "Request received.") sent++;
      if (row.matches(".bad") || / done\.$/.test(text)) charged = 1; // the bank charged, whether or not we heard back
      say();
      if (sent === 2 && charged && !lit) { lit = true; show(`${name}-end`); }
    });
    later(total + 60, () => finish(log));
    const began = performance.now();
    const tick = () => { ms.textContent = `${Math.min(total, Math.round(performance.now() - began))} ms`; clock = requestAnimationFrame(tick); };
    tick();
  }

  // Bank assistant: the question is typed, the steps follow, then the answer.
  function playAnswer(log, name, picked) {
    const split = (node, tag) => {
      if (node.dataset.split) return;
      node.dataset.split = "1";
      const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), texts = [];
      while (walk.nextNode()) texts.push(walk.currentNode);
      for (const t of texts) t.replaceWith(...t.textContent.split(tag === "c" ? /(?=[\s\S])/ : /(?<=\s)/).map((c) => { const s = document.createElement("span"); s.className = "bit"; s.textContent = c; return s; }));
    };
    const h4 = $("h4", log), answer = $(".answer", log), rows = $$("li", log);
    split(h4, "w"); split(answer, "w");
    let at = 150;
    for (const b of [...$$(".bit", h4), ...$$(".bit", answer)]) b.classList.remove("on");
    for (const b of $$(".bit", h4)) { later(at, () => b.classList.add("on")); at += 55; }
    at += 250;
    for (const row of rows.slice(0, -1)) { later(at, () => row.classList.add("on")); at += 420; }
    if (picked) later(at - 200, () => show(name));
    for (const b of $$(".bit", answer)) { later(at, () => b.classList.add("on")); at += 38; }
    later(at + 100, () => finish(log));
  }

  function play(picked) {
    const name = chosen(), log = $(`#log-${name}`, section);
    $$(".log", section).forEach((l) => { if (l.classList.contains("playing")) finish(l); });
    stop();
    if (calm.matches) { finish(log); $$(".bit", log).forEach((b) => b.classList.add("on")); if (kind === "run") show(`${name}-end`); else if (picked && !phone.matches) show(name); return; }
    log.classList.add("playing");
    $$("li", log).forEach((r) => r.classList.remove("on"));
    if (kind === "run") playRun(log, name); else playAnswer(log, name, picked && !phone.matches);
  }

  section.addEventListener("change", () => { ready = true; play(true); });
  again.onclick = () => { ready = true; play(true); };
  screen.addEventListener("pick", (e) => { ready = true; $(`#${kind}-${e.detail}`).checked = true; play(true); });
  // Until somebody picks a run, the big checkout screen goes through all of them.
  if (kind === "run") {
    const names = Object.keys(SPOTS.pay.wide);
    let visible = false, turn = 0, timer = 0;
    const next = () => {
      clearTimeout(timer);
      if (ready || !visible || calm.matches || document.hidden) return;
      const name = names[turn++ % names.length];
      show(`${name}-start`);
      timer = setTimeout(() => { if (!ready && !calm.matches) show(`${name}-end`); timer = setTimeout(next, 2600); }, 1100);
    };
    seen(screen, (v) => { visible = v; next(); }, { threshold: 0.4 });
    calm.addEventListener("change", next);
    document.addEventListener("visibilitychange", next);
  }
  calm.addEventListener("change", () => { if (calm.matches) { stop(); $$(".log.playing", section).forEach(finish); } });
  seen($(".logs", section), (v) => { if (v && !ready) { ready = true; play(false); } }, { threshold: 0.3 });
}

{
  const pay = $("#pay-in-4 .screen"), ask = $("#bank-assistant .screen");
  player($("#pay-in-4 .replay"), pay, follower(pay, SPOTS.pay, (n) => `img/run-${n}${phone.matches ? "-phone" : ""}.webp`), "run");
  player($("#bank-assistant .replay"), ask, follower(ask, SPOTS.ask, (n) => `img/answer-${n}.webp`), "ask");
}

/* ---------- Real examples from the smaller projects ---------- */

for (const box of $$(".sample")) {
  const lines = $$("li", box);
  let i = 0, visible = false;
  box.classList.add("cycling");
  lines[0].classList.add("on");
  seen(box, (v) => { visible = v; });
  setInterval(() => {
    if (!visible || calm.matches || document.hidden) return;
    lines[i].classList.remove("on");
    i = (i + 1) % lines.length;
    lines[i].classList.add("on");
  }, 3200);
}

/* ---------- Things that arrive as you scroll ---------- */

for (const lead of $$(".lead")) {
  const words = lead.textContent.trim().split(/\s+/);
  lead.innerHTML = words.map((w, i) => `<span class="ink" style="--p:${(i / words.length).toFixed(3)}">${w}</span>`).join(" ");
}
for (const node of $$(".product h2, .links, .links + .fine, .facts > div, .more h2, .more > ul > li, .contact > h2, .contact > p, .choose h3, .choose label")) {
  if (node.getBoundingClientRect().top < innerHeight) continue;
  node.classList.add("rise");
  node.style.setProperty("--d", `${[...node.parentElement.children].indexOf(node) % 5 * 70}ms`);
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { node.classList.add("in"); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
  io.observe(node);
}
