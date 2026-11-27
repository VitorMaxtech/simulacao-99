"use strict";

/* ===============================================================
 * SIMULAÇÃO 99 — quiz em chuva de código.
 * Tudo o que se lê na tela é desenhado num canvas em grade: cada letra
 * tem uma célula de destino e só "acende" quando uma gota passa por ela.
 * Botões reais (invisíveis) ficam por cima das letras, para teclado,
 * toque e leitores de tela.
 * Personalização: ?para=Nome (usado só como texto).
 * ============================================================= */
const params = new URLSearchParams(location.search);
const NAME = (params.get("para") || "").trim().slice(0, 24) || "Colega";
const UPPER = NAME.toUpperCase();
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => arr.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
const fmt = (t) => t.replaceAll("{NAME}", () => NAME).replaceAll("{UPPER}", () => UPPER);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

const GLYPHS = Array.from("ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=*+-<>|");
const SHARP_GLYPHS = Array.from("C#C#{}();<>#");
// Trechos de código de verdade que às vezes descem numa coluna
const SNIPPETS = ["=>", "null", "await", "async", "0xC0FFEE", "NaN", "O(log n)", "git push", "sudo", "λx.x", "return", "while(1)", "SELECT *", "#include", "404", "!false", "&&", "::", "fn()", "const", "[]", "{}", "0b1010", "SIGTERM", "EOF", "malloc", "git blame"];
// Fatos reais da história e da prática da programação (um por reação)
const FACTS = [
  "O primeiro 'bug' registrado foi uma mariposa presa num relé do Harvard Mark II, em 1947.",
  "Ada Lovelace publicou, em 1843, o que é considerado o primeiro algoritmo feito para uma máquina.",
  "O JavaScript foi criado por Brendan Eich em cerca de 10 dias, em 1995.",
  "O nome Python vem do grupo de comédia Monty Python, não da cobra.",
  "O Git foi criado por Linus Torvalds em 2005, em poucas semanas, para versionar o kernel do Linux.",
  "O C# foi apresentado pela Microsoft em 2000 (a versão 1.0 saiu em 2002), com Anders Hejlsberg como arquiteto-chefe.",
  "0.1 não tem representação exata em binário: por isso 0.1 + 0.2 dá 0.30000000000000004 (IEEE 754).",
  "Em 19/01/2038 o tempo Unix em 32 bits com sinal estoura: é o 'bug do ano 2038'.",
  "O status HTTP 418 'I'm a teapot' nasceu de uma piada de 1º de abril, na RFC 2324 (1998).",
  "Lei de Brooks: adicionar gente a um projeto atrasado deixa o projeto mais atrasado.",
  "Lei de Hofstadter: sempre demora mais do que você espera, mesmo levando a Lei de Hofstadter em conta.",
  "O 'pato de borracha' ficou famoso com o livro The Pragmatic Programmer, de 1999.",
  "Margaret Hamilton, que liderou o software de voo da Apollo, ajudou a popularizar o termo 'engenharia de software'.",
  "Pesquisas sobre interrupções indicam que retomar o foco depois de uma distração leva, em média, cerca de 23 minutos.",
];
const LOGS = [
  "[GC] coletando 3 humanos desconectados…",
  "[TCP] SYN → SYN-ACK → ACK: conexão com a realidade estabelecida",
  "[DNS] realidade.com → 127.0.0.1 (não há lugar como o localhost)",
  "[CRON] */5 * * * * verificar se {NAME} continua acordado(a)",
  "[MUTEX] fila do café travada por outra thread",
  "[HEAP] 87% ocupado por abas do navegador",
  "[REGEX] /^n(ã|a)o$/i → substituído por 'sim'",
  "[GIT] HEAD destacado na realidade 3",
  "[PERF] laço O(n²) detectado no setor 7",
  "[SEGFAULT] tentativa de acessar o fim de semana",
  "[CACHE] miss: realidade não encontrada, buscando na origem",
  "[RACE] condição de corrida entre o café e a reunião",
  "[HTTP 418] o bule se recusou a passar café",
  "[UTF-8] 'ã' decodificado sem perdas",
  "[DEADLOCK] dois agentes esperando um pelo outro",
  "[SIGTERM] ignorado: a simulação não aceita 'não'",
  "[TLS] certificado da realidade expira em 2038",
  "[QUEUE] 9+ notificações aguardando atenção",
];
const COL = { green: "#00ff66", dim: "#00b34a", head: "#d8ffe4", sharp: "#cfe6da", red: "#ff4a4a", blue: "#4aa8ff", white: "#ffffff", amber: "#ffd24a" };
const font = (px) => `${px}px "MS Gothic","Osaka-Mono","Noto Sans Mono CJK JP","Noto Sans CJK JP",ui-monospace,monospace`;

/* ===============================================================
 * Sprites ORIGINAIS em grade de caracteres (normalizados por padEnd)
 * Legenda: # corpo · s detalhe claro · r vermelho · b azul · t escuro
 *          m caneca · l notebook · h headset
 * ============================================================= */
const norm = (rows) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w, ".")); };

// Agente Sharp (original): cabelo penteado, visor de #, ponto no ouvido, terno e gravata
// h cabelo · f rosto · v visor · e fio do ponto · c paletó · w camisa · t gravata/sombra
const SHARP = norm([
  ".........hhhhhh.........",
  ".......hhhhhhhhhh.......",
  "......hhhhhhhhhhhh......",
  ".....hhhhhhhhhhhhhh.....",
  ".....hhhffffffffhhh.....",
  ".....hffffffffffffh.....",
  ".....ffffffffffffff.....",
  "....vvvvvvvvvvvvvvvv....",
  "....vvvvvvvvvvvvvvvve...",
  ".....ffffffffffffffe....",
  ".....fffffffffffff..e...",
  "......ffffffffffff..e...",
  "......fffftttttfff..e...",
  ".......ffffffffff...e...",
  "........ffffffff....e...",
  ".........ffffff.........",
  "..........ffff..........",
  "......cccwwwwwwccc......",
  "....ccccwwwttwwwcccc....",
  "..ccccccwwwttwwwcccccc..",
  ".cccccccwwwttwwwccccccc.",
  "cccccccccwwttwwccccccccc",
  "ccccccccc.wttw.ccccccccc",
  "cccccccccc.tt.cccccccccc",
  "cccccccccc.tt.cccccccccc",
  "ccccccccccc..ccccccccccc",
  "cccccccccccccccccccccccc",
]);
// Estagiário Escolhido: moletom com capuz e caneca de café
const INTERN = norm([
  "...####...",
  "..######..",
  "..#ssss#..",
  "..#s..s#..",
  "...####...",
  ".########.",
  "#.######.m",
  "#.######mm",
  "..######..",
  "..##..##..",
  "..##..##..",
  ".###..###.",
]);
// Hacker do Café: rabo de cavalo e notebook
const HACKER = norm([
  "...###....",
  "..#####...",
  "..#ss###..",
  "...###.##.",
  "..#####...",
  ".#######..",
  "#.#####lll",
  "..#####lll",
  "..##.##...",
  "..##.##...",
  ".##...##..",
]);
// Mentora: headset, cardigã comprido e duas pílulas
const MENTOR = norm([
  "..hhhhhh..",
  ".h.####.h.",
  ".h#ssss#h.",
  "...####...",
  "..######..",
  ".########.",
  "r########b",
  "r.######.b",
  "..######..",
  "..######..",
  "..##..##..",
  ".###..###.",
]);
const CAT = norm([
  "#...#....",
  "##.##....",
  "#####...#",
  "#s#s#..#.",
  "#####.#..",
  ".########",
  ".########",
  ".#.#..#.#",
]);
const RABBIT = norm([
  "s...s",
  "s..s.",
  ".sss.",
  "srsss",
  "sssss",
  ".s.s.",
]);

const PAL = { "#": COL.green, s: COL.white, r: COL.red, b: COL.blue, t: "#0a4a24", m: COL.amber, l: COL.blue, h: COL.amber };
const PAL_SHARP = { "#": "#8fc9a6", h: "#2f6b48", f: "#7fbf98", v: COL.white, e: "#b9ffd6", c: "#3f7f5a", w: "#cfeedd", t: "#123a26", edge: "#e6fff0" };
const GLYPH_MAP_SHARP = { v: "#", e: "§", w: "|" };

// Distração de Vermelho (original): figura feita de badges de notificação, com celular
// r vestido/badges · f pele · p celular · dois quadros de caminhada nas pernas
const RED_BODY = norm([
  "....rrr.....",
  "...rrrrr....",
  "...rfffr....",
  "...rfffr....",
  "....fff.....",
  "...rrrrr....",
  "..rrrrrrr.p.",
  ".r.rrrrr.rp.",
  ".r.rrrrr..p.",
  "...rrrrr....",
  "..rrrrrrr...",
  "..rrrrrrr...",
  ".rrrrrrrrr..",
  ".rrrrrrrrr..",
  "rrrrrrrrrrr.",
]);
const RED_LEGS = [norm(["....f..f....", "...f....f...", "..f......f.."]), norm(["....f.f.....", "....f.f.....", "....ff......"])];
const PAL_RED = { r: "#ff3355", f: "#ffd0c8", p: COL.white, edge: "#ff8fa3" };

// Contorno: células com vizinho vazio ficam mais claras (calculado uma vez por sprite)
const edgeCache = new WeakMap();
function edgesOf(spr) {
  if (edgeCache.has(spr)) return edgeCache.get(spr);
  const empty = (r, c) => r < 0 || r >= spr.length || c < 0 || c >= spr[r].length || spr[r][c] === ".";
  const e = spr.map((row, r) => Array.from(row, (k, c) => k !== "." && (empty(r - 1, c) || empty(r + 1, c) || empty(r, c - 1) || empty(r, c + 1))));
  edgeCache.set(spr, e);
  return e;
}

function drawSprite(ctx, spr, x, y, cs, o = {}) {
  const { alpha = 1, shear = 0, glyphs = GLYPHS, palette = PAL, scaleY = 1, outline = false, glyphMap = null } = o;
  const edges = outline ? edgesOf(spr) : null;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font(cs);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tick = Math.floor(performance.now() / 110);
  for (let r = 0; r < spr.length; r++) {
    const row = spr[r];
    const sx = shear * (spr.length - 1 - r) * cs;
    for (let c = 0; c < row.length; c++) {
      const k = row[c];
      if (k === ".") continue;
      ctx.fillStyle = edges && edges[r][c] && k !== "v" ? palette.edge || COL.white : palette[k] || palette["#"];
      const ch = glyphMap && glyphMap[k] ? glyphMap[k] : glyphs[(r * 31 + c * 17 + tick) % glyphs.length];
      ctx.fillText(ch, x + c * cs + cs / 2 + sx, y + (r * cs + cs / 2) * scaleY);
    }
  }
  ctx.restore();
}

/* ===============================================================
 * Motor de chuva + texto que se forma a partir das gotas
 * ============================================================= */
const cv = $("rain");
const g = cv.getContext("2d");
const R = {
  cell: 18, cols: 0, rows: 0, W: 0, H: 0,
  drops: [], carriers: [], falls: [], blocks: new Set(), sprites: new Set(),
  tint: COL.green, frozen: false, rainOn: true, speed: 1, glitchUntil: 0, reactRow: 10,
  rc: 12, rcols: 0, rrows: 0, px: -9999, py: -9999, pr: 110, ripples: [], lastTrail: 0,
};

// Gota de chuva: às vezes carrega um trecho de código de verdade
function resetDrop(d, top = false) {
  d.y = top ? rand(-R.rrows, 0) : rand(-10, 0);
  d.v = rand(0.35, 0.95);
  d.snip = Math.random() < 0.12 ? Array.from(pick(SNIPPETS)) : null;
  d.si = 0;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  R.W = window.innerWidth;
  R.H = window.innerHeight;
  R.cell = R.W < 640 ? 15 : 18;
  R.cols = Math.ceil(R.W / R.cell);
  R.rows = Math.ceil(R.H / R.cell);
  cv.width = R.W * dpr;
  cv.height = R.H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#000";
  g.fillRect(0, 0, R.W, R.H);
  // A chuva tem grade própria, mais fina que a do texto, e até 2 gotas por coluna
  R.rc = Math.max(10, Math.round(R.cell * 0.68));
  R.rcols = Math.ceil(R.W / R.rc);
  R.rrows = Math.ceil(R.H / R.rc);
  R.pr = R.W < 640 ? 80 : 120;
  R.drops = [];
  for (let c = 0; c < R.rcols; c++) {
    const n = Math.random() < 0.6 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const d = { col: c };
      resetDrop(d, true);
      d.y = rand(-R.rrows, R.rrows);
      R.drops.push(d);
    }
  }
}

const maxTextCols = () => Math.max(16, Math.min(R.cols - 4, 62));

function wrapText(text, maxCols) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const w of para.split(" ")) {
      const cand = line ? `${line} ${w}` : w;
      if (Array.from(cand).length > maxCols && line) { out.push(line); line = w; } else line = cand;
    }
    out.push(line);
  }
  return out;
}

function layoutBlock(b, row, col, locked) {
  b.lines = wrapText(b.text, b.maxCols);
  b.width = Math.max(1, ...b.lines.map((l) => Array.from(l).length));
  b.height = b.lines.length;
  b.row = row;
  b.col = col ?? Math.max(1, Math.floor((R.cols - b.width) / 2));
  b.cells = [];
  b.lines.forEach((ln, li) => {
    const chars = Array.from(ln);
    const off = b.align === "center" ? Math.floor((b.width - chars.length) / 2) : 0;
    chars.forEach((ch, j) => {
      if (ch !== " ") b.cells.push({ c: b.col + off + j, r: row + li, ch, locked, flash: 0, ox: 0, oy: 0 });
    });
  });
  b.formed = locked || b.cells.length === 0;
}

// Cria um bloco de texto que se forma a partir da chuva
function makeBlock(text, o = {}) {
  const b = {
    text, color: o.color || COL.green, align: o.align || "center", maxCols: o.maxCols || maxTextCols(),
    cells: [], dx: 0, dy: 0, hover: false, bg: o.bg ?? 0.55, hit: null, alpha: 1, waiters: [],
  };
  layoutBlock(b, o.row ?? 2, o.col, !!o.instant || reduceMotion);
  R.blocks.add(b);
  b.ready = new Promise((res) => { if (b.formed) res(); else b.waiters.push(res); });
  if (!b.formed) spawnCarriers(b);
  return b;
}

// Gotas "carregadoras": uma por coluna do bloco, que acendem as letras ao passar
function spawnCarriers(b) {
  const top = new Map();
  for (const c of b.cells) if (!top.has(c.c) || top.get(c.c) > c.r) top.set(c.c, c.r);
  for (const [c, r0] of top) R.carriers.push({ b, c, y: r0 - rand(2, 12), v: rand(0.55, 1.15) });
}

function setText(b, text) {
  b.text = text;
  layoutBlock(b, b.row, b.col, true);
  b.waiters.splice(0).forEach((fn) => fn());
}

// Troca o texto: as letras antigas caem, as novas se formam pela chuva
function retext(b, text, label) {
  shatter(b, "fall");
  b.text = text;
  layoutBlock(b, b.row, null, reduceMotion);
  b.dx = b.dy = 0;
  b.ready = new Promise((res) => { if (b.formed) res(); else b.waiters.push(res); });
  if (!b.formed) spawnCarriers(b);
  if (b.hit && label) b.hit.textContent = label;
  return b.ready;
}

// Solta as letras de um bloco como partículas
function shatter(b, style = "fall") {
  const cs = R.cell;
  for (const c of b.cells) {
    if (!c.locked) continue;
    const burst = style === "burst";
    R.falls.push({
      x: c.c * cs + cs / 2 + b.dx + c.ox, y: c.r * cs + cs / 2 + b.dy + c.oy, ch: c.ch,
      vx: burst ? rand(-6, 6) : rand(-0.3, 0.3), vy: burst ? rand(-7, 1) : rand(0.5, 2.5), life: 1,
      color: style === "white" ? COL.white : b.color,
    });
  }
  b.cells = [];
}

function dissolve(b) {
  if (!b) return;
  shatter(b, "fall");
  if (b.hit) { b.hit.remove(); b.hit = null; }
  R.blocks.delete(b);
}

function animate(ms, fn) {
  return new Promise((resolve) => {
    const total = reduceMotion ? 1 : ms;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min((now - t0) / total, 1);
      fn(t);
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/* ---------- Botões invisíveis sobre os blocos ---------- */
// Só reescreve o estilo quando a posição muda (evita recálculo de estilo a cada quadro)
function setBox(el, x, y, w, h) {
  const k = `${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)}`;
  if (el._box === k) return;
  el._box = k;
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
}

function attachHit(b, label, onClick) {
  const btn = document.createElement("button");
  btn.className = "hit";
  btn.type = "button";
  btn.textContent = label;
  btn.hidden = !b.formed;
  btn.addEventListener("click", (e) => { if (!overlayOpen()) onClick(e); });
  btn.addEventListener("pointerenter", () => { b.hover = true; });
  btn.addEventListener("pointerleave", () => { b.hover = false; });
  btn.addEventListener("focus", () => { b.hover = true; });
  btn.addEventListener("blur", () => { b.hover = false; });
  $("hits").append(btn);
  b.hit = btn;
  b.ready.then(() => { if (b.hit === btn) btn.hidden = false; });
  return btn;
}

function placeHit(b) {
  const cs = R.cell;
  const py = R.cell < 18 ? cs * 0.6 : cs * 0.3; // no celular, alvo de toque mais alto
  setBox(b.hit, b.col * cs + b.dx - cs * 0.6, b.row * cs + b.dy - py, b.width * cs + cs * 1.2, b.height * cs + py * 2);
}

/* ---------- Loop de desenho ---------- */
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // agenda antes: um erro num desenho não congela a tela
  const f = Math.min((now - lastT) / 16.67, 3); // fator de quadro (1 = 60 fps)
  lastT = now;
  const ov = overlayOpen();
  if ($("hits").inert !== ov) $("hits").inert = ov; // nada de Tab/Enter atrás de um overlay
  const cs = R.cell;

  // Rastro: escurece um pouco a cada quadro (a "cauda" da chuva)
  g.fillStyle = `rgba(0,0,0,${R.frozen ? 0.18 : reduceMotion ? 0.35 : 0.09})`;
  g.fillRect(0, 0, R.W, R.H);
  g.font = font(cs - 2);
  g.textAlign = "center";
  g.textBaseline = "middle";

  // Chuva de fundo (abre caminho em volta do cursor e fica vermelha perto da Distração)
  if (R.rainOn) {
    const rc = R.rc;
    g.font = font(rc - 1);
    const red = distraction.active ? distraction.center() : null;
    for (const d of R.drops) {
      const row = Math.floor(d.y);
      let x = d.col * rc + rc / 2;
      const y = row * rc + rc / 2;
      const dx = x - R.px, dy = y - R.py;
      const near = R.px < 0 || Math.abs(dx) > R.pr || Math.abs(dy) > R.pr ? 0 : Math.max(0, 1 - Math.hypot(dx, dy) / R.pr);
      if (near) x += Math.sign(dx || 1) * near * rc * 2.4;
      if (row >= 0) {
        const ch = d.snip ? d.snip[d.si % d.snip.length] : pick(GLYPHS);
        const prev = d.snip ? d.snip[(d.si + d.snip.length - 1) % d.snip.length] : pick(GLYPHS);
        const isRed = red && Math.hypot(x - red.x, y - red.y) < red.r;
        g.fillStyle = isRed ? "#ff2a4a" : d.snip ? "#3dff8f" : R.tint;
        g.fillText(prev, x, y - rc);
        g.fillStyle = near > 0.25 ? COL.white : isRed ? "#ffb3c0" : d.snip ? "#c8ffdc" : COL.head;
        g.fillText(ch, x, y);
      }
      if (!R.frozen) {
        const before = Math.floor(d.y);
        d.y += d.v * f * R.speed * (reduceMotion ? 0.3 : 1);
        if (d.snip && Math.floor(d.y) !== before) d.si++;
        if (d.y > R.rrows && Math.random() > 0.97) resetDrop(d);
      }
    }
  }

  // Ondas de clique: um anel de caracteres que se expande
  for (let i = R.ripples.length - 1; i >= 0; i--) {
    const w = R.ripples[i];
    w.r += 9 * f;
    w.life -= 0.018 * f;
    if (w.life <= 0) { R.ripples.splice(i, 1); continue; }
    const n = Math.max(8, Math.floor((2 * Math.PI * w.r) / (R.rc * 1.3)));
    g.globalAlpha = w.life;
    g.fillStyle = COL.white;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      g.fillText(pick(GLYPHS), w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r);
    }
    g.globalAlpha = 1;
  }
  g.font = font(cs - 2);

  // Gotas carregadoras acendem letras
  for (let i = R.carriers.length - 1; i >= 0; i--) {
    const k = R.carriers[i];
    if (!R.blocks.has(k.b)) { R.carriers.splice(i, 1); continue; }
    k.y += k.v * f;
    const rr = Math.floor(k.y);
    g.fillStyle = COL.white;
    g.fillText(pick(GLYPHS), k.c * cs + cs / 2, rr * cs + cs / 2);
    for (const cell of k.b.cells) {
      if (cell.locked || cell.c !== k.c) continue;
      if (cell.r <= rr) { cell.locked = true; cell.flash = 1; }
      else if (cell.r - rr <= 3) cell.pre = true;
    }
    if (rr > k.b.row + k.b.height + 6) R.carriers.splice(i, 1);
  }
  for (const b of R.blocks) {
    if (!b.formed && b.cells.every((c) => c.locked)) {
      b.formed = true;
      b.waiters.splice(0).forEach((fn) => fn());
    }
  }

  // Letras caindo (blocos desfeitos)
  for (let i = R.falls.length - 1; i >= 0; i--) {
    const p = R.falls[i];
    p.x += p.vx * f;
    p.y += p.vy * f;
    p.vy += 0.18 * f;
    p.life -= 0.012 * f;
    if (p.life <= 0 || p.y > R.H + 20) { R.falls.splice(i, 1); continue; }
    g.globalAlpha = Math.max(0, p.life);
    g.fillStyle = p.color;
    g.fillText(Math.random() < 0.1 ? pick(GLYPHS) : p.ch, p.x, p.y);
  }
  g.globalAlpha = 1;

  // Sprites (gato, clones, balas…)
  for (const s of R.sprites) if (s.draw(f) === false) R.sprites.delete(s);

  // Personagens antes do texto, para nunca cobrir uma frase
  sharp.draw(f);
  rabbit.update(f);
  distraction.update(f);

  // Texto (por cima de tudo)
  const glitch = now < R.glitchUntil;
  for (const b of R.blocks) {
    const jx = glitch ? rand(-4, 4) : 0;
    const bx = b.col * cs + b.dx + jx, by = b.row * cs + b.dy;
    if (b.formed && b.bg > 0 && b.cells.length) {
      g.fillStyle = `rgba(0,0,0,${b.bg})`;
      g.fillRect(bx - cs * 0.6, by - cs * 0.3, b.width * cs + cs * 1.2, b.height * cs + cs * 0.6);
    }
    if (b.hover && b.cells.length) {
      g.fillStyle = "rgba(0,255,102,0.16)";
      g.fillRect(bx - cs * 0.6, by - cs * 0.3, b.width * cs + cs * 1.2, b.height * cs + cs * 0.6);
      g.strokeStyle = "rgba(0,255,102,0.8)";
      g.strokeRect(bx - cs * 0.6 + 0.5, by - cs * 0.3 + 0.5, b.width * cs + cs * 1.2, b.height * cs + cs * 0.6);
    }
    g.globalAlpha = b.alpha;
    for (const c of b.cells) {
      const x = c.c * cs + cs / 2 + b.dx + c.ox + jx;
      let y = c.r * cs + cs / 2 + b.dy + c.oy;
      if (!c.locked) {
        if (c.pre) { g.fillStyle = COL.dim; g.fillText(pick(GLYPHS), x, y); } // decodificando
        continue;
      }
      // Onda de clique passando: a letra pisca e dá um pulinho
      for (const w of R.ripples) {
        if (Math.abs(Math.hypot(x - w.x, y - w.y) - w.r) < cs) { c.flash = Math.max(c.flash, 0.7 * w.life); c.ky = -6 * w.life; }
      }
      if (c.ky) { y += c.ky; c.ky *= 0.82; if (Math.abs(c.ky) < 0.3) c.ky = 0; }
      if (!b.bg) { g.fillStyle = "#000"; g.fillRect(x - cs / 2, y - cs / 2, cs, cs); }
      // Texto que não é botão "redecodifica" sob o cursor
      const hovering = !b.hit && R.ptype === "mouse" && Math.abs(x - R.px) < cs * 2.2 && Math.abs(y - R.py) < cs * 1.4;
      if (hovering && !c.scrUntil) { c.scrUntil = now + 160; c.scrCh = pick(GLYPHS); } // embaralha ao entrar e volta a ser legível
      else if (!hovering) c.scrUntil = 0;
      const scrambling = c.scrUntil && now < c.scrUntil;
      g.fillStyle = c.flash > 0 || scrambling ? COL.white : b.hover ? COL.head : b.color;
      g.fillText(scrambling ? c.scrCh : Math.random() < 0.0015 ? pick(GLYPHS) : c.ch, x, y);
      if (c.flash > 0) c.flash = Math.max(0, c.flash - 0.05 * f);
    }
    g.globalAlpha = 1;
    if (b.hit) placeHit(b);
  }

}

/* ---------- Saída para leitores de tela ---------- */
const setSr = (t) => { $("srQuestion").textContent = t; };
const srSay = (t) => { $("srSay").textContent = t; };

/* ===============================================================
 * Falas: linha de status (passageira) e reação (espera "continuar")
 * ============================================================= */
const WHO = {
  sharp: { prefix: "AGENTE SHARP: ", color: COL.sharp },
  mentor: { prefix: "MENTORA: ", color: COL.amber },
  vidente: { prefix: "VIDENTE DO CAFÉ: ", color: COL.amber },
  sys: { prefix: "", color: COL.green },
};

let statusBlock = null;
let statusTimer = 0;
function status(text, who = "sys") {
  const w = WHO[who];
  const full = w.prefix + fmt(text);
  if (statusBlock) dissolve(statusBlock);
  const lines = wrapText(full, maxTextCols()).length;
  statusBlock = makeBlock(full, { row: R.rows - 2 - lines, color: w.color, bg: 0.8 });
  srSay(full);
  clearTimeout(statusTimer);
  const mine = statusBlock;
  statusTimer = setTimeout(() => { if (statusBlock === mine) { dissolve(statusBlock); statusBlock = null; } }, 4200 + full.length * 35);
  if (who === "sharp") sharp.flash();
}

async function react(text, who = "sys") {
  const w = WHO[who];
  const full = w.prefix + fmt(text);
  if (who === "sharp") sharp.show();
  const b = makeBlock(full, { row: R.reactRow, color: w.color, bg: 0.7 });
  srSay(full);
  await b.ready;
  // Um fato real de programação acompanha cada reação (se couber na tela)
  let fact = null;
  const factText = `// FATO: ${FACTS[state.factIdx % FACTS.length]}`;
  const factLines = wrapText(factText, maxTextCols()).length;
  if (b.row + b.height + 1 + factLines + 3 < R.rows - 4) {
    state.factIdx++;
    fact = makeBlock(factText, { row: b.row + b.height + 1, color: COL.dim, bg: 0.6 });
    srSay(`${full} ${factText}`);
  }
  const contRow = (fact ? fact.row + fact.height : b.row + b.height) + 2;
  const cont = makeBlock("[ ENTER ] continuar", { row: contRow, color: COL.dim, bg: 0.6 });
  await new Promise((res) => {
    attachHit(cont, "Continuar", res);
    cont.ready.then(() => cont.hit?.focus({ preventScroll: true }));
  });
  dissolve(b);
  dissolve(fact);
  dissolve(cont);
  if (who === "sharp") sharp.hide();
}

function clearScreen() {
  for (const b of [...R.blocks]) dissolve(b);
  statusBlock = null;
  $("hits").replaceChildren();
  state.optHits = [];
  state.timers.forEach(clearInterval);
  state.timers = [];
}

/* ===============================================================
 * Agente Sharp: o antagonista (original) que interage o quiz todo
 * ============================================================= */
const SHARP_LINES = [
  "Sr(a). {NAME}… sentiu minha falta?",
  "Eu sou o Agente Sharp. Tipado. Compilado. Inevitável.",
  "Cada resposta sua gera um warning. Eu leio todos.",
  "Nunca mande um humano fazer o trabalho de um compilador.",
  "Não toque na minha gravata. Ela é de produção.",
  "Eu, eu, eu… em todas as instâncias.",
];

const sharp = {
  visible: false, alpha: 0, timer: 0, explodeAt: 0, hit: $("smithHit"),
  show() { this.visible = true; clearTimeout(this.timer); },
  hide() { this.visible = false; },
  flash() { this.show(); this.timer = setTimeout(() => this.hide(), 5000); },
  rect() {
    const cs = R.cols >= 70 ? 8 : 4;
    const w = SHARP[0].length * cs, h = SHARP.length * cs;
    const x = R.W - w - (R.cols >= 70 ? 30 : 10);
    const y = R.cols >= 70 ? R.H * 0.45 - h / 2 : 26;
    return { x, y, w, h, cs };
  },
  draw(f) {
    this.alpha += ((this.visible ? 1 : 0) - this.alpha) * 0.08 * f;
    const r = this.rect();
    this.hit.hidden = this.alpha < 0.5;
    if (this.alpha < 0.02) return;
    const jitter = Math.random() < 0.04 ? rand(-3, 3) : 0;
    drawSprite(g, SHARP, r.x + jitter, r.y, r.cs, { alpha: this.alpha, glyphs: SHARP_GLYPHS, palette: PAL_SHARP, outline: true, glyphMap: GLYPH_MAP_SHARP });
    setBox(this.hit, r.x, r.y, r.w, r.h);
  },
  // Explode em código (usado no final)
  explode() {
    const r = this.rect();
    SHARP.forEach((row, ri) => Array.from(row).forEach((k, ci) => {
      if (k === ".") return;
      R.falls.push({ x: r.x + ci * r.cs, y: r.y + ri * r.cs, ch: pick(SHARP_GLYPHS), vx: rand(-9, 9), vy: rand(-9, 3), life: 1.4, color: COL.white });
    }));
    this.visible = false;
    this.alpha = 0;
  },
};
sharp.hit.addEventListener("click", () => status(pick(SHARP_LINES), "sharp"));

/* ===============================================================
 * Coelho branco: atravessa a tela de vez em quando. É o easter egg.
 * ============================================================= */
const rabbit = {
  active: false, x: 0, t: 0, next: performance.now() + 45000, hit: $("rabbitHit"),
  run() {
    if (this.active) return;
    this.active = true;
    this.x = -80;
    this.t = 0;
  },
  update(f) {
    if (!this.active) {
      if (performance.now() > this.next && !overlayOpen()) this.run();
      this.hit.hidden = true;
      return;
    }
    this.x += 2.3 * f * (reduceMotion ? 0.6 : 1);
    this.t += f;
    const cs = R.cols >= 70 ? 7 : 5;
    const y = R.H - 64 - Math.abs(Math.sin(this.t / 9)) * 38;
    drawSprite(g, RABBIT, this.x, y, cs);
    this.hit.hidden = false;
    setBox(this.hit, this.x - 10, y - 10, RABBIT[0].length * cs + 20, RABBIT.length * cs + 20);
    if (this.x > R.W + 60) {
      this.active = false;
      this.next = performance.now() + rand(40000, 70000);
    }
  },
};
rabbit.hit.addEventListener("click", () => { rabbit.active = false; rabbit.next = performance.now() + 60000; sysadminRoom(); });

/* ===============================================================
 * Distração de Vermelho: atravessa a tela chamando a atenção.
 * Clicar nela custa caro (é uma notificação, afinal).
 * ============================================================= */
const distraction = {
  active: false, x: 0, dir: 1, t: 0, badge: 9, slow: 0, next: performance.now() + 30000, hit: $("redHit"), count: 0,
  size() { return R.cols >= 70 ? 9 : 6; },
  center() { const cs = this.size(); return { x: this.x + 6 * cs, y: this.y + 8 * cs, r: 150 }; },
  run() {
    if (this.active || overlayOpen()) return;
    this.active = true;
    this.dir = Math.random() < 0.5 ? 1 : -1;
    const cs = this.size();
    this.x = this.dir > 0 ? -14 * cs : R.W + 2 * cs;
    this.y = R.H * (R.cols >= 70 ? 0.6 : 0.62) - 9 * cs;
    this.t = 0;
    this.badge = 9;
  },
  update(f) {
    if (this.active && state.screen !== "question") this.active = false; // some fora das perguntas
    if (!this.active) {
      this.hit.hidden = true;
      if (performance.now() > this.next && state.screen === "question" && !overlayOpen()) this.run();
      return;
    }
    const cs = this.size();
    this.slow = Math.max(0, this.slow - 0.01 * f);
    this.x += this.dir * (1.6 - this.slow * 1.3) * f * (reduceMotion ? 0.6 : 1);
    this.t += f;
    const sway = Math.sin(this.t / 10) * 0.08;
    drawSprite(g, RED_BODY, this.x, this.y, cs, { palette: PAL_RED, outline: true, shear: sway, alpha: 0.8 });
    drawSprite(g, RED_LEGS[Math.floor(this.t / 12) % 2], this.x, this.y + RED_BODY.length * cs, cs, { palette: PAL_RED, alpha: 0.8 });
    // Badge de notificação piscando sobre a cabeça
    if (Math.floor(this.t / 18) % 2 === 0) {
      g.font = `700 ${Math.max(11, cs * 1.4)}px ui-monospace, monospace`;
      g.fillStyle = "#ff3355";
      g.fillText(`(${this.badge > 9 ? "9+" : this.badge})`, this.x + 6 * cs, this.y - cs * 1.2);
      g.font = font(R.cell - 2);
    }
    this.hit.hidden = false;
    setBox(this.hit, this.x + 2 * cs, this.y, 8 * cs, RED_BODY.length * cs);
    if ((this.dir > 0 && this.x > R.W + 20) || (this.dir < 0 && this.x < -14 * cs - 20)) {
      this.active = false;
      this.next = performance.now() + rand(35000, 60000);
    }
  },
  tease() { if (!this.active) return; this.slow = 1; this.badge++; },
  // Cair na distração: ela vira um chuvisco de badges e sobra a conta do foco perdido
  click() {
    if (!this.active || state.screen !== "question" || state.busy || overlayOpen()) return;
    const cs = this.size();
    RED_BODY.forEach((row, r) => Array.from(row).forEach((k, c) => {
      if (k === ".") return;
      R.falls.push({ x: this.x + c * cs, y: this.y + r * cs, ch: pick(["●", "1", "9+", "!", "@"]), vx: rand(-4, 4), vy: rand(-5, 1), life: 1.1, color: "#ff3355" });
    }));
    this.active = false;
    this.count++;
    this.next = performance.now() + rand(40000, 70000);
    status("Você se distraiu com a notificação. Retomar o foco leva, em média, uns 23 minutos.");
    setTimeout(() => status("Prestando atenção na distração, Sr(a). {NAME}? Foco é um recurso finito.", "sharp"), 5200);
  },
};
$("redHit").addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") distraction.tease(); });
$("redHit").addEventListener("click", () => distraction.click());

const overlayOpen = () => !$("slots").hidden || !$("clip").hidden || !$("room").hidden;

/* ===============================================================
 * Perguntas (13). Tipos:
 *  multi  — múltipla escolha com memes (estilo GambiarraOS)
 *  negate — SIM/NÃO, e o "NÃO" se recusa de um jeito diferente (no)
 *  slots  — Máquina do Vidente (caça-níqueis com os filmes)
 *  clones — ache a saída entre os clones do Agente Sharp
 * ============================================================= */
const QUESTIONS = [
  {
    type: "multi", text: "Acorde, {NAME}. Pílula vermelha (bug fix) ou pílula azul (gambiarra)?",
    options: [
      { label: "Pílula vermelha", pts: 20, meme: "red", react: "Bem-vindo(a) à realidade, {NAME}. Aqui o café é ruim, mas o wi-fi é ótimo." },
      { label: "Pílula azul", pts: 10, meme: "blue", react: "Você acorda na sua cama. É segunda-feira, 8h, e há 47 e-mails não lidos.\nBrincadeira. Aqui não tem botão de voltar." },
      { label: "As duas, pra ver no que dá", pts: 25, meme: "glitch", react: "Overdose de realidade. Agora você enxerga o código E os bugs. Parabéns e sinto muito." },
    ],
  },
  { type: "negate", no: "spoon", text: "Você aceita que, nesta simulação, o prazo do projeto não existe?", yes: "Exato. O prazo não existe. A reunião de status, infelizmente, existe." },
  {
    type: "multi", sharp: "Cuidado com coelhos brancos, Sr(a). {NAME}. Eles levam a lugares… administrativos.",
    text: "O deploy passou em homologação e quebrou em produção. Isso é:",
    options: [
      { label: "Um déjà vu: mudaram algo na simulação", pts: 25, meme: "cat", react: "Um gato preto passou duas vezes. Clássico: alguém mexeu no .env de produção." },
      { label: "Culpa do cache", pts: 10, react: "Até na simulação a culpa é do cache. Algumas verdades são universais." },
      { label: "Funciona na minha máquina", pts: 15, react: "Sua máquina também é uma simulação, {NAME}. Isso explica muita coisa." },
    ],
  },
  { type: "negate", no: "dodge", text: "Você conseguiria desviar de bugs como quem desvia de bala?", yes: "Sabia. Você nem precisa de testes. (Precisa.)" },
  {
    type: "multi", text: "Em que linguagem esta simulação foi escrita?",
    options: [
      { label: "Assembly, na raça", pts: 15, react: "Respeito. Mas os agentes reclamaram da falta de garbage collector." },
      { label: "C#", pts: 25, meme: "sharpStorm", who: "sharp", react: "Correto, Sr(a). {NAME}. Eu sou o C#zão. Tipado, orientado a objetos e inevitável." },
      { label: "Java: roda em qualquer realidade", pts: 20, react: "Escreva uma vez, rode em qualquer realidade. Só consome 8 GB de RAM por humano." },
      { label: "JavaScript (isso explica os glitches)", pts: 15, react: "Explica tudo. O déjà vu era só um undefined." },
    ],
  },
  { type: "negate", no: "kungfu", sharp: "Você ouve esse som, Sr(a). {NAME}? É o som da inevitabilidade. E da sua impressora.", text: "Topa aprender kung fu em 10 segundos, via download?", yes: "Download concluído. De brinde, veio Excel avançado." },
  {
    type: "multi", text: "O telefone da cabine está tocando. Dizem que é a saída. Você:",
    options: [
      { label: "Atendo correndo", pts: 15, react: "Alô? Aqui é da operadora. Tem interesse num novo plano de internet?" },
      { label: "Deixo cair na caixa postal", pts: 20, react: "Sábio(a). Ninguém atende ligação hoje em dia. Você continua preso(a), mas em paz." },
      { label: "Respondo com um áudio de 7 minutos", pts: 25, react: "A operadora desligou só para não ouvir. A linha ficou livre. Funcionou!" },
    ],
  },
  { type: "slots", text: "Intervalo! A Vidente do Café montou um caça-níqueis. Cada par revela um filme." },
  { type: "clones", text: "O Agente Sharp se multiplicou. Encontre o botão verdadeiro. (Dica: a saída às vezes se entrega.)" },
  { type: "negate", no: "source", text: "Topa ler o código-fonte da realidade, sem documentação?", yes: "Corajoso(a). Tem um comentário lá dentro: // TODO: consertar a gravidade." },
  {
    type: "multi", sharp: "Humanos… vocês escrevem código sem testes e chamam isso de coragem.",
    text: "A Mentora pergunta: o que é real?",
    options: [
      { label: "O que passa no CI", pts: 20, who: "mentor", react: "Definição aprovada pelo conselho de devs." },
      { label: "O que funciona em produção", pts: 15, who: "mentor", react: "Profundo. Ninguém nunca viu isso acontecer de verdade." },
      { label: "O café", pts: 25, who: "mentor", react: "Finalmente alguém sincero. O café é a única coisa real aqui." },
      { label: "Nada. Tudo é um container", pts: 25, who: "mentor", react: "Você explicou a simulação inteira numa frase. Arquiteto(a) nato(a)." },
    ],
  },
  { type: "negate", no: "vidente", text: "A Vidente do Café quer saber: você acredita que é o(a) escolhido(a) do time?", yes: "A Vidente sorri. Ela já sabia. Ela sempre sabe." },
  { type: "negate", no: "sharp", final: true, text: "Última etapa, {NAME}. Aceita voltar ao trabalho como o(a) colega mais sagaz da simulação?", yes: "" },
];

const MAX = QUESTIONS.reduce((s, q) => s + (q.type === "multi" ? Math.max(...q.options.map((o) => o.pts)) : q.type === "slots" ? 30 : q.type === "clones" ? 25 : 20), 0);
const RANKS = [
  [0.92, "O(A) ESCOLHIDO(A) DO TIME"],
  [0.75, "HACKER DE ELITE"],
  [0.55, "REBELDE DA RESISTÊNCIA"],
  [0.35, "AINDA PLUGADO(A)"],
  [0, "BATERIA HUMANA"],
];

const state = { idx: 0, score: 0, nos: 0, busy: false, egg: false, run: 0, answers: [], optHits: [], timers: [], lastInput: performance.now(), screen: "intro", dodges: 0, factIdx: 0 };
FACTS.sort(() => Math.random() - 0.5);

/* ===============================================================
 * Tela de pergunta
 * ============================================================= */
const topRow = () => Math.max(3, Math.floor(R.rows * (R.cols >= 70 ? 0.16 : 0.12)));

async function showQuestion() {
  const run = state.run;
  const q = QUESTIONS[state.idx];
  state.screen = "question";
  clearScreen();
  updateHud();
  makeBlock(`// ETAPA ${String(state.idx + 1).padStart(2, "0")} DE ${QUESTIONS.length}`, { row: topRow(), color: COL.dim, bg: 0 });
  const qb = makeBlock(fmt(q.text), { row: topRow() + 2, color: COL.white });
  setSr(fmt(q.text));
  await qb.ready;
  if (run !== state.run) return;
  if (q.sharp) status(q.sharp, "sharp");
  if (state.idx === 2 && !distraction.count) setTimeout(() => { if (run === state.run && state.screen === "question") distraction.run(); }, 2500);
  let r = qb.row + qb.height + 2;
  R.reactRow = r;

  if (q.type === "multi") {
    q.options.forEach((o, i) => {
      const b = makeBlock(`[${i + 1}] ${o.label}`, { row: r });
      r += b.height + (R.cell < 18 ? 2 : 1);
      addOption(b, o.label, () => chooseMulti(o, b));
    });
  } else if (q.type === "negate") {
    state.dodges = 0;
    const yes = makeBlock("[1] SIM", { row: r });
    const no = makeBlock("[2] NÃO", { row: r + (R.cell < 18 ? 3 : 2) });
    addOption(yes, "Sim", () => chooseYes(q));
    addOption(no, "Não", () => chooseNo(q, no));
    NO_MODES[q.no].setup?.(no);
  } else if (q.type === "slots") {
    const b = makeBlock("[1] SENTAR NA MÁQUINA", { row: r });
    addOption(b, "Sentar na máquina", () => playSlots(false));
  } else if (q.type === "clones") {
    setupClones(r);
  }
}

function addOption(b, label, fn) {
  const btn = attachHit(b, label, () => { if (!state.busy && !overlayOpen()) fn(); });
  state.optHits.push(btn);
}

function next() {
  state.busy = false;
  state.idx++;
  if (state.idx < QUESTIONS.length) showQuestion();
  else finale();
}

async function chooseMulti(o, b) {
  state.busy = true;
  const run = state.run;
  state.score += o.pts;
  state.answers.push(o.label);
  for (const other of [...R.blocks]) if (other.hit && other !== b) dissolve(other);
  b.color = COL.white;
  if (b.hit) { b.hit.remove(); b.hit = null; }
  updateHud();
  await sleep(450);
  if (o.meme) await MEMES[o.meme]();
  if (run !== state.run) return;
  dissolve(b);
  await react(o.react, o.who || "sys");
  if (run !== state.run) return;
  next();
}

async function chooseYes(q) {
  state.busy = true;
  const run = state.run;
  state.score += 20;
  state.answers.push(state.dodges || q.triedNo ? "SIM (depois de tentar o NÃO)" : "SIM");
  for (const b of [...R.blocks]) if (b.hit) dissolve(b);
  updateHud();
  if (q.final) { finale(); return; }
  await react(q.yes);
  if (run !== state.run) return;
  next();
}

async function chooseNo(q, b) {
  if (b.isSim) return chooseYes(q);
  if (b.anim) return;
  b.anim = true;
  state.busy = true;
  q.triedNo = true;
  state.nos++;
  state.score += 2; // teimosia rende pontinhos
  updateHud();
  try {
    await NO_MODES[q.no].run(b);
  } catch (err) {
    console.error(err);
  }
  b.anim = false;
  state.busy = false;
}

// Troca o "NÃO" por "SIM", letra por letra, vindo da chuva
async function becomeSim(b) {
  await retext(b, "[2] SIM", "Sim (era não)");
  b.isSim = true;
}

/* ===============================================================
 * Os jeitos de recusar o "NÃO"
 * ============================================================= */
const NO_MODES = {
  // 2. O "NÃO" entorta como uma colher e some
  spoon: {
    async run(b) {
      status("O 'não' está entortando…");
      await animate(1500, (t) => {
        const e = ease(t);
        b.cells.forEach((c) => {
          const k = (c.c - b.col) / Math.max(b.width - 1, 1);
          c.oy = -Math.sin(k * Math.PI) * R.cell * 1.8 * e;
          c.ox = (k - 0.5) * R.cell * 0.9 * e;
        });
      });
      await retext(b, "NÃO HÁ 'NÃO'");
      status("Não adianta entortar o que nunca existiu.");
      await sleep(1400);
      await becomeSim(b);
    },
  },

  // 4. O "NÃO" desvia do cursor em câmera lenta, com balas passando
  dodge: {
    setup(b) {
      b.hit.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") dodgeOnce(b); });
    },
    async run(b) { await dodgeOnce(b); },
  },

  // 6. Baixa kung fu e o "NÃO" sai voando com um chute
  kungfu: {
    async run(b) {
      const bar = makeBlock("kung_fu.exe [··········] 0%", { row: b.row + 2, color: COL.dim, instant: true });
      for (let i = 1; i <= 10; i++) {
        setText(bar, `kung_fu.exe [${"#".repeat(i)}${"·".repeat(10 - i)}] ${i * 10}%`);
        await sleep(reduceMotion ? 20 : 120);
      }
      status("Download concluído: kung fu, karatê e um pouco de Excel.");
      dissolve(bar);
      await sleep(500);
      const base = b.cells.map((c) => ({ c, x: (c.c - b.col - b.width / 2) * R.cell, y: 0 }));
      const dir = Math.random() < 0.5 ? -1 : 1;
      status("HAAA-IÁ!");
      await animate(1000, (t) => {
        const a = t * Math.PI * 3 * dir;
        base.forEach(({ c, x }) => {
          c.ox = x * Math.cos(a) - x + dir * t * R.W * 0.55;
          c.oy = x * Math.sin(a) - Math.sin(t * Math.PI) * 140 + t * t * 220;
        });
      });
      b.cells = [];
      await sleep(400);
      await becomeSim(b);
      status("Um 'sim' brotou no lugar. Faixa preta em decisões.");
    },
  },

  // 10. O "NÃO" vira código-fonte, escorre e se recompila como "SIM"
  source: {
    async run(b) {
      status("Abrindo o código-fonte do botão…");
      shatter(b, "fall");
      await sleep(1300);
      await becomeSim(b);
      status("O código-fonte diz: if (resposta === 'não') resposta = 'sim';");
    },
  },

  // 12. A Vidente do Café avisa, o "NÃO" quebra e ela oferece um biscoito
  vidente: {
    async run(b) {
      status("Cuidado com esse botão, querido(a)…", "vidente");
      await sleep(1100);
      shatter(b, "burst");
      R.glitchUntil = performance.now() + 300;
      await sleep(800);
      status("Ele ia quebrar de qualquer jeito. Aceita um biscoito? Ou bolacha?", "vidente");
      await becomeSim(b);
    },
  },

  // 13. O Agente Sharp se replica, você responde, e tudo congela
  sharp: {
    async run(b) {
      sharp.show();
      status("Por que continua dizendo não, Sr(a). {NAME}? Por quê?", "sharp");
      const clones = [];
      for (let i = 0; i < 14; i++) {
        clones.push(makeBlock("SHARP", { row: Math.floor(rand(2, R.rows - 6)), col: Math.floor(rand(1, R.cols - 7)), color: COL.sharp, bg: 0.5 }));
        await sleep(reduceMotion ? 0 : 120);
      }
      const choice = makeBlock("[!] PORQUE O CÓDIGO É MEU.", { row: b.row + 2, color: COL.white });
      await new Promise((res) => {
        attachHit(choice, "Porque o código é meu", res);
        choice.ready.then(() => choice.hit?.focus({ preventScroll: true }));
      });
      dissolve(choice);
      R.frozen = true; // a chuva para no ar
      status("…", "sharp");
      await sleep(1300);
      clones.forEach((c) => dissolve(c));
      await sleep(1100);
      R.frozen = false;
      sharp.hide();
      await becomeSim(b);
      status("O(A) colega começou a acreditar.", "mentor");
    },
  },
};

async function dodgeOnce(b) {
  if (!R.blocks.has(b) || b.dodging || b.isSim || b.settling || (state.busy && !b.anim)) return;
  b.dodging = true;
  if (b.hit) b.hit.style.pointerEvents = "none";
  state.dodges++;
  if (state.dodges === 1) status("Câmera lenta ativada…");
  const cs = R.cell;
  const y0 = b.row * cs + cs / 2;
  // Balas "BUG" atravessando a linha do botão
  for (let i = 0; i < 3; i++) {
    let x = R.W + 40 + i * 120;
    const y = y0 + (i - 1) * cs * 0.9;
    R.sprites.add({
      draw(f) {
        x -= (R.W / 85) * f;
        g.fillStyle = COL.white;
        g.fillText("•", x, y);
        g.fillStyle = COL.dim;
        g.fillText("B U G ─ ─", x + cs * 3.5, y);
        g.strokeStyle = "rgba(180,255,200,0.3)";
        g.beginPath();
        g.arc(x + cs * 1.5, y, cs * (0.6 + ((x / 40) % 1)), 0, Math.PI * 2);
        g.stroke();
        return x > -cs * 12;
      },
    });
  }
  const bg = b.bg;
  b.bg = 0; // sem fundo, o rastro da chuva vira "câmera lenta"
  await animate(1500, (t) => {
    const a = Math.sin(Math.PI * t) * 1.1;
    b.cells.forEach((c) => {
      const dx = (c.c - b.col) * cs;
      c.ox = dx * Math.cos(a) - dx;
      c.oy = dx * Math.sin(a);
    });
    b.dy = Math.sin(Math.PI * t) * cs * 1.2;
  });
  b.bg = bg;
  b.dy = 0;
  if (b.hit) b.hit.style.pointerEvents = "";
  b.dodging = false;
  if (!R.blocks.has(b)) return; // respondeu SIM durante o desvio
  if (state.dodges >= 3 && !b.isSim) {
    b.settling = true;
    status("Ele desvia rápido… mas não de você.", "sharp");
    await becomeSim(b);
    b.settling = false;
  }
}

/* ===============================================================
 * Memes das perguntas de múltipla escolha
 * ============================================================= */
const MEMES = {
  async red() {
    R.tint = COL.red;
    R.speed = 2.2;
    await sleep(1300);
    R.tint = COL.green;
    R.speed = 1;
  },
  async blue() {
    R.tint = COL.blue;
    R.speed = 0.4;
    status("Zzz… segunda-feira…");
    await sleep(1600);
    R.glitchUntil = performance.now() + 400;
    R.tint = COL.green;
    R.speed = 1;
  },
  async glitch() {
    R.glitchUntil = performance.now() + 1500;
    const colors = [COL.red, COL.blue, COL.amber, COL.white, COL.green];
    for (const c of colors) { R.tint = c; await sleep(280); }
    R.tint = COL.green;
  },
  // Um gato passa duas vezes, idêntico
  async cat() {
    for (let pass = 0; pass < 2; pass++) {
      await new Promise((res) => {
        let x = -120;
        const y = R.H * 0.72;
        const cs = R.cols >= 70 ? 9 : 6;
        R.sprites.add({
          draw(f) {
            x += 4.2 * f;
            drawSprite(g, CAT, x, y, cs, { palette: { "#": COL.dim, s: COL.green } });
            if (x > R.W + 40) { res(); return false; }
            return true;
          },
        });
      });
      if (pass === 0) { status("Um gato preto passou…"); await sleep(500); }
    }
    status("…duas vezes. Igualzinho.");
    await sleep(900);
  },
  // Tempestade de clones do Agente Sharp feitos de C#
  async sharpStorm() {
    sharp.show();
    status("Eu, eu, eu… C#, C#, C#.", "sharp");
    const clones = [];
    for (let i = 0; i < 9; i++) {
      const cs = rand(3, 6);
      clones.push({ x: rand(0, R.W - 140), y: rand(30, R.H - 140), cs, a: 0 });
    }
    let alive = true;
    R.sprites.add({
      draw(f) {
        clones.forEach((c, i) => {
          c.a = Math.min(1, c.a + 0.04 * f * (i % 3 + 1));
          drawSprite(g, SHARP, c.x, c.y, c.cs, { alpha: alive ? c.a : (c.a -= 0.05 * f), glyphs: SHARP_GLYPHS, palette: PAL_SHARP, outline: true, glyphMap: GLYPH_MAP_SHARP });
        });
        return alive || clones.some((c) => c.a > 0);
      },
    });
    await sleep(2600);
    alive = false;
    await sleep(600);
  },
};

/* ===============================================================
 * Clones: ache a saída verdadeira
 * ============================================================= */
function setupClones(r0) {
  const perRow = R.cols >= 70 ? 4 : 2;
  const n = perRow * 3;
  const real = Math.floor(Math.random() * n);
  const colW = Math.floor((R.cols - 2) / perRow);
  let wrong = 0;
  let realBlock = null;
  const lines = ["Errou, Sr(a). {NAME}. Esse sou eu.", "Eu, de novo.", "Inevitavelmente eu.", "Instância errada.", "Tente outra vez. Ou não."];
  for (let i = 0; i < n; i++) {
    const row = r0 + Math.floor(i / perRow) * 3;
    const col = 1 + (i % perRow) * colW + Math.floor(colW / 2) - 3;
    const b = makeBlock("SHARP", { row, col, color: COL.sharp });
    if (i === real) realBlock = b;
    addOption(b, i === real ? `Agente ${i + 1} (pisca às vezes)` : `Agente ${i + 1}`, async () => {
      if (b === realBlock) {
        state.busy = true;
        const run = state.run;
        const pts = Math.max(5, 25 - wrong * 5);
        state.score += pts;
        state.answers.push(wrong ? `achou a saída após ${wrong} erro(s)` : "achou a saída de primeira");
        clearInterval(flicker);
        for (const other of [...R.blocks]) if (other.hit) dissolve(other);
        sharp.hide();
        await react(wrong ? `Saída encontrada depois de ${wrong} agente(s) errado(s). O Agente Sharp está furioso. Em C#.` : "De primeira! O Agente Sharp vai precisar recompilar o ego.");
        if (run !== state.run) return;
        next();
        return;
      }
      wrong++;
      b.color = COL.red;
      setText(b, "C#");
      if (b.hit) {
        const wasFocused = document.activeElement === b.hit;
        b.hit.disabled = true;
        if (wasFocused) state.optHits.find((h) => h.isConnected && !h.disabled)?.focus({ preventScroll: true });
      }
      status(pick(lines), "sharp");
      if (wrong === 3) { realBlock.hover = true; status("Psiu: é o que pisca. — A Mentora", "mentor"); }
    });
  }
  // A saída verdadeira se entrega por um instante, de vez em quando
  const flicker = setInterval(() => {
    if (!R.blocks.has(realBlock)) return;
    setText(realBlock, "SAÍDA");
    setTimeout(() => { if (R.blocks.has(realBlock)) setText(realBlock, "SHARP"); }, 260);
  }, 2300);
  state.timers.push(flicker);
}

/* ===============================================================
 * Máquina do Vidente (caça-níqueis) e os "filmes" dos personagens
 * ============================================================= */
const SYMS = [
  { id: "estagiario", icon: "🧑‍💻", name: "ESTAGIÁRIO" },
  { id: "hacker", icon: "💻", name: "HACKER" },
  { id: "mentora", icon: "🎧", name: "MENTORA" },
  { id: "sharp", icon: "#️⃣", name: "AG. SHARP" },
  { id: "coelho", icon: "🐇", name: "COELHO" },
  { id: "cafe", icon: "☕", name: "CAFÉ" },
];
const STRIP = 14; // repetições dos símbolos em cada rolo (cobre o giro mais longo do 3º rolo)

function playSlots(free) {
  state.busy = true;
  const run = state.run;
  const box = $("slots");
  const reels = [];
  const reelBox = document.createElement("div");
  reelBox.className = "slots__reels";
  for (let i = 0; i < 3; i++) {
    const reel = document.createElement("div");
    reel.className = "reel";
    const strip = document.createElement("div");
    strip.className = "reel__strip";
    for (let k = 0; k < STRIP; k++) {
      for (const s of SYMS) {
        const cell = document.createElement("div");
        cell.className = "reel__cell";
        const ic = document.createElement("span");
        ic.className = "reel__icon";
        ic.textContent = s.icon;
        const nm = document.createElement("span");
        nm.className = "reel__name";
        nm.textContent = s.name;
        cell.append(ic, nm);
        strip.append(cell);
      }
    }
    reel.append(strip);
    reelBox.append(reel);
    reels.push({ reel, strip, pos: 2 * SYMS.length + Math.floor(Math.random() * SYMS.length) });
  }
  const title = document.createElement("p");
  title.className = "slots__title";
  title.textContent = "MÁQUINA DO VIDENTE";
  const sub = document.createElement("p");
  sub.className = "slots__sub";
  sub.textContent = "Formou par, começa o filme. A casa sempre ganha. A Vidente também.";
  const msg = document.createElement("p");
  msg.className = "slots__msg";
  msg.setAttribute("aria-live", "polite");
  msg.textContent = "Puxe a alavanca.";
  const spinBtn = document.createElement("button");
  spinBtn.className = "neon-btn";
  spinBtn.type = "button";
  const exitBtn = document.createElement("button");
  exitBtn.className = "neon-btn neon-btn--red";
  exitBtn.type = "button";
  exitBtn.textContent = "Sair do cassino";
  const btns = document.createElement("div");
  btns.className = "slots__btns";
  btns.append(spinBtn, exitBtn);
  const machine = document.createElement("div");
  machine.className = "slots__machine";
  machine.append(title, sub, reelBox, msg, btns);
  box.replaceChildren(machine);
  box.hidden = false;

  const cellH = () => reels[0].reel.clientHeight;
  const place = (r) => { r.strip.style.transform = `translateY(${-r.pos * cellH()}px)`; };
  reels.forEach(place);

  // A Vidente "já sabia": cada giro forma o par de um personagem diferente; o 4º é trinca
  const order = shuffle(["estagiario", "hacker", "mentora", "sharp"]);
  let spins = 0;
  let bonus = 0;
  const setSpinLabel = () => { spinBtn.textContent = spins < 4 ? `PUXAR A ALAVANCA (${spins + 1}/4)` : "Acabaram as fichas"; spinBtn.disabled = spins >= 4; };
  setSpinLabel();
  spinBtn.focus({ preventScroll: true });

  return new Promise((resolve) => {
    let spinning = false;
    spinBtn.addEventListener("click", async () => {
      if (spinning || spins >= 4) return;
      spinning = true;
      spinBtn.disabled = exitBtn.disabled = true;
      reels.forEach((r) => r.reel.classList.remove("is-win"));
      const char = order[spins];
      const ci = SYMS.findIndex((s) => s.id === char);
      const odd = spins < 3 ? Math.floor(Math.random() * 3) : -1;
      let other = ci;
      while (other === ci) other = Math.floor(Math.random() * SYMS.length);
      msg.textContent = "Girando…";
      await Promise.all(reels.map(async (r, i) => {
        const target = i === odd ? other : ci;
        const to = (2 + 4 + i * 2) * SYMS.length + target;
        const anim = r.strip.animate(
          [{ transform: `translateY(${-r.pos * cellH()}px)` }, { transform: `translateY(${-to * cellH()}px)` }],
          { duration: reduceMotion ? 1 : 1300 + i * 450, easing: "cubic-bezier(.12,.8,.25,1)", fill: "forwards" });
        await anim.finished;
        r.pos = 2 * SYMS.length + target;
        place(r);
        anim.cancel();
      }));
      if (run !== state.run) return;
      reels.forEach((r, i) => { if (i !== odd) r.reel.classList.add("is-win"); });
      const sym = SYMS[ci];
      spins++;
      bonus += 5;
      msg.textContent = spins === 4 ? `JACKPOT! TRINCA DE ${sym.name}!` : `PAR DE ${sym.name}!`;
      await sleep(700);
      await playClip(char);
      if (run !== state.run) return;
      if (spins === 4) { bonus += 10; msg.textContent = "Você viu todos os filmes. JACKPOT! +10 de sagacidade."; }
      else msg.textContent = "Mais um giro?";
      spinning = false;
      exitBtn.disabled = false;
      setSpinLabel();
      (spins < 4 ? spinBtn : exitBtn).focus({ preventScroll: true });
      if (spins >= 4) exitBtn.textContent = "Voltar à simulação";
    });
    exitBtn.addEventListener("click", async () => {
      if (spinning) return;
      box.hidden = true;
      box.replaceChildren();
      if (free || run !== state.run) { state.busy = false; resolve(); return; }
      state.score += bonus;
      state.answers.push(spins ? `viu ${spins} filme(s) no cassino` : "fugiu do cassino");
      for (const b of [...R.blocks]) if (b.hit) dissolve(b);
      await react(spins ? `A Vidente recolheu as fichas. Você saiu com ${bonus} de sagacidade e muito conteúdo para o almoço.` : "Sábio(a). A casa sempre ganha. Até na simulação.", "vidente");
      if (run !== state.run) return;
      resolve();
      next();
    });
  });
}

/* ---------- Os filmes (originais, desenhados em código) ---------- */
const CLIPS = {
  estagiario: {
    title: "O_ESTAGIARIO_ESCOLHIDO.avi",
    caption: "DESVIANDO DE BUG EM CÂMERA LENTA (SEM DERRAMAR O CAFÉ)",
    draw(c, W, H, t) {
      const cs = Math.max(8, Math.floor(H / 22));
      const sw = INTERN[0].length * cs, sh = INTERN.length * cs;
      const lean = Math.sin(Math.min(t * 1.25, 1) * Math.PI) * 0.9;
      c.save();
      const pan = 0.72 + 0.28 * Math.cos(t * Math.PI * 2); // "câmera girando"
      c.translate(W / 2, 0);
      c.scale(pan, 1);
      c.translate(-W / 2, 0);
      drawSprite(c, INTERN, W / 2 - sw / 2, H * 0.8 - sh, cs, { shear: -lean });
      c.restore();
      c.font = font(cs);
      for (let i = 0; i < 4; i++) {
        const bt = t * 1.15 - i * 0.13;
        if (bt < 0 || bt > 1) continue;
        const bx = W * (1.05 - bt * 1.25), by = H * 0.8 - sh * (0.5 + i * 0.12);
        c.fillStyle = COL.white;
        c.fillText("•", bx, by);
        c.fillStyle = COL.dim;
        c.fillText("BUG ───", bx + cs * 3.2, by);
        c.strokeStyle = "rgba(180,255,200,0.35)";
        c.beginPath();
        c.arc(bx + cs * 7, by, cs * (0.6 + ((t * 18 + i) % 1)), 0, Math.PI * 2);
        c.stroke();
      }
    },
  },
  hacker: {
    title: "A_HACKER_DO_CAFE.avi",
    caption: "SAINDO PELA JANELA DO ESCRITÓRIO COM O NOTEBOOK (E OS POST-ITS)",
    draw(c, W, H, t, st) {
      const cs = Math.max(8, Math.floor(H / 24));
      const wx = W * 0.42, wy = H * 0.22, ww = W * 0.26, wh = H * 0.42;
      if (!st.broken && t > 0.45) {
        st.broken = true;
        st.parts = Array.from({ length: 60 }, () => ({ x: wx + rand(0, ww), y: wy + rand(0, wh), vx: rand(1, 6), vy: rand(-3, 2), ch: pick(GLYPHS) }));
      }
      c.font = font(cs);
      c.fillStyle = COL.dim;
      if (!st.broken) {
        for (let x = wx; x <= wx + ww; x += cs) { c.fillText("═", x, wy); c.fillText("═", x, wy + wh); }
        for (let y = wy; y <= wy + wh; y += cs) { c.fillText("║", wx, y); c.fillText("║", wx + ww, y); c.fillText("│", wx + ww / 2, y); }
      } else {
        st.parts.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.25; c.fillText(p.ch, p.x, p.y); });
      }
      // Ela atravessa a janela num salto, girando
      const x = W * (-0.15 + t * 1.2), y = H * (0.1 + t * 0.6);
      const spr = t > 0.35 && t < 0.75 ? rot90(HACKER) : HACKER;
      drawSprite(c, spr, x, y, cs);
      // Post-its voando no lugar de tiros
      if (t > 0.15 && t < 0.7) {
        c.fillStyle = COL.amber;
        for (let i = 0; i < 3; i++) c.fillText("▣", x + cs * (12 + i * 3) + Math.sin(t * 40 + i) * 6, y + cs * (2 + i * 2));
      }
    },
  },
  mentora: {
    title: "A_MENTORA.avi",
    caption: "",
    draw(c, W, H, t) {
      const cs = Math.max(9, Math.floor(H / 17));
      const sw = MENTOR[0].length * cs, sh = MENTOR.length * cs;
      const rise = ease(Math.min(t * 2, 1));
      const y = H - rise * (H * 0.88);
      const pulse = 0.5 + 0.5 * Math.sin(t * 30);
      drawSprite(c, MENTOR, W / 2 - sw / 2, y, cs, {
        palette: { ...PAL, s: pulse > 0.5 ? COL.white : COL.green, r: pulse > 0.5 ? COL.red : "#992222", b: pulse > 0.5 ? COL.blue : "#224f99" },
      });
      const text = "VERMELHA: VOCÊ CORRIGE O BUG. AZUL: VOCÊ FINGE QUE É FEATURE.";
      CLIPS.mentora.caption = text.slice(0, Math.floor(Math.max(0, t - 0.35) * 1.7 * text.length));
    },
  },
  sharp: {
    title: "AGENTE_SHARP_O_CZAO.avi",
    caption: "EU, EU, EU… SENDO UM C#ZÃO EM TODAS AS INSTÂNCIAS",
    draw(c, W, H, t) {
      const n = Math.min(8, 2 ** Math.floor(t * 4));
      const cols = Math.ceil(Math.sqrt(n));
      const rows = Math.ceil(n / cols);
      const cs = Math.max(4, Math.floor(Math.min(W / (cols * SHARP[0].length * 1.2), H * 0.8 / (rows * SHARP.length * 1.15))));
      for (let i = 0; i < n; i++) {
        const x = (W / cols) * (i % cols) + (W / cols - SHARP[0].length * cs) / 2;
        const y = H * 0.05 + ((H * 0.8) / rows) * Math.floor(i / cols);
        drawSprite(c, SHARP, x, y, cs, { glyphs: SHARP_GLYPHS, palette: PAL_SHARP, outline: true, glyphMap: GLYPH_MAP_SHARP });
      }
    },
  },
};

function rot90(spr) {
  const h = spr.length, w = spr[0].length;
  return Array.from({ length: w }, (_, c) => Array.from({ length: h }, (_, r) => spr[h - 1 - r][c]).join(""));
}

function playClip(id) {
  const clip = CLIPS[id];
  return new Promise((resolve) => {
    const box = $("clip");
    const canvas = $("clipScreen");
    const skip = $("clipSkip");
    box.hidden = false;
    $("clipTitle").textContent = `▶ ${clip.title}`;
    $("clipSr").textContent = `Filme: ${clip.title.replace(".avi", "").replaceAll("_", " ")}. ${clip.caption}`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth, H = Math.round(W * 0.58);
    canvas.style.height = `${H}px`;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const c = canvas.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const drops = Array.from({ length: Math.ceil(W / 12) }, () => rand(-30, 0));
    const st = {};
    const dur = reduceMotion ? 1800 : 4800;
    const t0 = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      box.hidden = true;
      resolve();
    };
    skip.onclick = finish;
    skip.focus({ preventScroll: true });
    const step = (now) => {
      if (done) return;
      const t = Math.min((now - t0) / dur, 1);
      c.fillStyle = "rgba(0,0,0,0.16)";
      c.fillRect(0, 0, W, H);
      c.font = font(12);
      c.fillStyle = "#00802f";
      drops.forEach((y, i) => {
        c.fillText(pick(GLYPHS), i * 12 + 6, y * 12);
        drops[i] = y * 12 > H && Math.random() > 0.95 ? 0 : y + 0.6;
      });
      clip.draw(c, W, H, t, st);
      if (clip.caption) {
        c.fillStyle = "rgba(0,0,0,0.7)";
        c.fillRect(0, H - 30, W, 30);
        c.fillStyle = COL.white;
        c.font = `700 ${W < 420 ? 10 : 12}px "Courier New", monospace`;
        c.fillText(clip.caption, W / 2, H - 15);
      }
      $("clipTime").textContent = `00:0${Math.ceil((1 - t) * (dur / 1000))}`;
      if (t >= 1) { setTimeout(finish, 350); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ===============================================================
 * Easter egg: a Sala do Sysadmin (seguindo o coelho branco)
 * ============================================================= */
function sysadminRoom() {
  if (!$("room").hidden) return;
  const first = !state.egg;
  state.egg = true;
  const tvs = [
    "VERSÃO 1\ntravou no Vim",
    "VERSÃO 2\ndeploy na sexta",
    "VERSÃO 3\ntomou a pílula azul",
    "VERSÃO 4\nrodava GambiarraOS 98",
    "VERSÃO 5\nainda está no Vim",
    ...state.answers.slice(-6).map((a) => `${UPPER}\n${a}`),
  ];
  while (tvs.length < 11) tvs.push("SEM SINAL\n▒▒▒▒▒▒");
  tvs.push(`VERSÃO 6\n${UPPER}\n(você)`);
  const box = document.createElement("div");
  box.className = "room__box";
  const h = document.createElement("h2");
  h.className = "room__title";
  h.textContent = "A SALA DO SYSADMIN";
  const grid = document.createElement("div");
  grid.className = "room__tvs";
  tvs.forEach((t, i) => {
    const d = document.createElement("div");
    d.className = `tv${i === tvs.length - 1 ? " tv--you" : ""}`;
    d.style.whiteSpace = "pre-line";
    d.textContent = t;
    grid.append(d);
  });
  const speech = document.createElement("p");
  speech.className = "room__speech";
  speech.textContent = fmt("Olá, {NAME}. Eu sou o Sysadmin. Fui eu que subi esta simulação.\nEla já foi reescrita cinco vezes. Na versão 3, alguém tomou a pílula azul e foi trabalhar numa segunda-feira.\nVocê é a sexta versão: a exceção não tratada. E, devo admitir, a mais sagaz até agora.\n\nAgora escolha uma porta. As duas dão no mesmo lugar, como toda reunião.");
  const left = document.createElement("button");
  left.className = "neon-btn";
  left.type = "button";
  left.textContent = "Porta da esquerda";
  const right = document.createElement("button");
  right.className = "neon-btn";
  right.type = "button";
  right.textContent = "Porta da direita";
  const btns = document.createElement("div");
  btns.className = "room__btns";
  btns.append(left, right);
  box.append(h, grid, speech, btns);
  const room = $("room");
  room.replaceChildren(box);
  room.hidden = false;
  left.focus({ preventScroll: true });
  const close = (side) => {
    room.hidden = true;
    room.replaceChildren();
    status(side === "left" ? "Você voltou pela esquerda. Ninguém percebeu." : "Você voltou pela direita. Deu no mesmo lugar. Eu avisei.", "sys");
    if (first) setTimeout(() => status("Segredo encontrado: você seguiu o coelho branco.", "sys"), 4500);
    const firstHit = [...$("hits").children].find((h) => !h.hidden && !h.disabled);
    firstHit?.focus({ preventScroll: true });
  };
  left.addEventListener("click", () => close("left"));
  right.addEventListener("click", () => close("right"));
}

/* ===============================================================
 * Abertura e final
 * ============================================================= */
let skipIntro = false;
async function intro() {
  state.screen = "intro";
  const run = state.run;
  const wait = (ms) => (skipIntro ? Promise.resolve() : sleep(ms));
  R.rainOn = false;
  const b = makeBlock("", { row: 3, col: 2, align: "left", instant: true, bg: 0, maxCols: Math.max(16, R.cols - 4) });
  const lines = ["Acorde, {NAME}…", "A simulação te pegou.", "Siga o coelho branco.", "Toc, toc, {NAME}."];
  let txt = "";
  for (let i = 0; i < lines.length; i++) {
    for (const ch of Array.from(fmt(lines[i]))) {
      txt += ch;
      setText(b, `${txt}▌`);
      await wait(65);
    }
    setText(b, txt);
    setSr(txt);
    if (i === 2) rabbit.run();
    await wait(1300);
    txt += "\n";
  }
  if (run !== state.run) return;
  dissolve(b);
  R.rainOn = true;
  await wait(1600);
  const title = makeBlock("S I M U L A Ç Ã O   9 9", { row: Math.floor(R.rows * 0.33), color: COL.white });
  const sub = makeBlock("UM QUIZ PARA COLEGAS QUE DESCONFIAM DA REALIDADE", { row: title.row + 2, color: COL.dim });
  setSr("Simulação 99. Um quiz para colegas que desconfiam da realidade.");
  await Promise.all([title.ready, sub.ready]);
  const go = makeBlock("[ ENTER ] desconectar", { row: sub.row + 3 });
  await new Promise((res) => {
    attachHit(go, "Começar", res);
    go.ready.then(() => go.hit?.focus({ preventScroll: true }));
  });
  if (run !== state.run) return;
  clearScreen();
  await sleep(500);
  showQuestion();
}

async function finale() {
  const run = state.run;
  state.busy = true;
  state.screen = "finale";
  clearScreen();
  updateHud(true);
  sharp.show();
  status("Não… isso é impossível…", "sharp");
  R.speed = 2.6;
  const alarm = makeBlock("SISTEMA COMPROMETIDO", { row: Math.floor(R.rows * 0.3), color: COL.red });
  R.glitchUntil = performance.now() + 2000;
  await sleep(2400);
  if (run !== state.run) return;
  sharp.explode();
  dissolve(alarm);
  R.speed = 1;
  await sleep(1300);
  const woke = makeBlock(`${UPPER} DESPERTOU.`, { row: Math.floor(R.rows * 0.36), color: COL.white });
  setSr(`${NAME} despertou.`);
  await woke.ready;
  await sleep(1800);
  if (run !== state.run) return;
  dissolve(woke);
  await rollCredits(run);
  if (run !== state.run) return;
  certificate();
}

async function rollCredits(run) {
  const lines = [
    "ELENCO",
    "",
    `${UPPER} ........ O(A) ESCOLHIDO(A)`,
    "AGENTE SHARP ........ C#ZÃO",
    "A MENTORA ........ PÍLULAS VARIADAS",
    "A VIDENTE DO CAFÉ ........ BISCOITOS (OU BOLACHAS)",
    "O ESTAGIÁRIO ESCOLHIDO ........ DUBLÊ DE CORPO",
    "A HACKER DO CAFÉ ........ ELA MESMA",
    "O COELHO BRANCO ........ O COELHO BRANCO",
    "DISQUETINHO ........ PARTICIPAÇÃO ESPECIAL",
    "(FUGIU DO GAMBIARRAOS 98)",
    "",
    "NENHUM PRAZO FOI CUMPRIDO NA PRODUÇÃO DESTE QUIZ.",
  ];
  let row = R.rows + 1;
  const blocks = lines.map((l, i) => {
    const b = makeBlock(l || " ", { row, instant: true, color: i === 0 ? COL.white : COL.green, bg: 0 });
    row += Math.max(1, b.height) + 1;
    return b;
  });
  const total = (row + 4) * R.cell;
  let skip = false;
  const skipper = makeBlock("[ ESC ] pular créditos", { row: 1, color: COL.dim, bg: 0.4, instant: true });
  attachHit(skipper, "Pular créditos", () => { skip = true; });
  const onKey = (e) => { if (e.key === "Escape") skip = true; };
  window.addEventListener("keydown", onKey);
  const t0 = performance.now();
  const dur = reduceMotion ? 300 : 12000;
  await new Promise((res) => {
    const step = (now) => {
      const t = Math.min((now - t0) / dur, 1);
      blocks.forEach((b) => { b.dy = -t * total; });
      if (t >= 1 || skip || run !== state.run) { res(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  window.removeEventListener("keydown", onKey);
  blocks.forEach((b) => R.blocks.delete(b));
  dissolve(skipper);
}

function certificate() {
  state.screen = "certificate";
  const pct = Math.min(1, state.score / MAX);
  const rank = RANKS.find(([min]) => pct >= min)[1];
  const compact = R.rows < 34;
  let r = compact ? 2 : topRow();
  const add = (text, color = COL.green, gap = 2) => { const b = makeBlock(text, { row: r, color }); r += b.height + (compact ? 0 : gap - 1); return b; };
  add("CERTIFICADO DE DESPERTAR 99", COL.white, 3);
  if (!compact) add("CERTIFICAMOS QUE");
  add(UPPER, COL.white);
  add(`DESCONECTOU-SE DA SIMULAÇÃO COM ${Math.round(pct * 100)}% DE DESPERTAR, RECEBENDO O TÍTULO DE`);
  add(rank, COL.amber, 3);
  add(`'NÃOS' RECUSADOS PELA SIMULAÇÃO: ${state.nos} · DISTRAÇÕES DE VERMELHO: ${distraction.count}`, COL.dim);
  add(state.egg ? "SEGREDO: VOCÊ SEGUIU O COELHO BRANCO" : "SEGREDO: HAVIA UM COELHO QUE VOCÊ NÃO SEGUIU", COL.dim, 3);
  setSr(`Certificado de despertar. ${NAME}, ${Math.round(pct * 100)} por cento, título: ${rank}.`);
  const again = add("[1] RODAR A SIMULAÇÃO DE NOVO");
  const casino = add("[2] VOLTAR À MÁQUINA DO VIDENTE");
  state.busy = false;
  addOption(again, "Rodar a simulação de novo", restart);
  addOption(casino, "Voltar à máquina do Vidente", async () => { await playSlots(true); });
  again.ready.then(() => again.hit?.focus({ preventScroll: true }));
}

function restart() {
  state.run++;
  clearScreen();
  Object.assign(state, { idx: 0, score: 0, nos: 0, busy: false, answers: [], dodges: 0 });
  distraction.count = 0;
  QUESTIONS.forEach((q) => { q.triedNo = false; });
  Object.assign(R, { frozen: false, speed: 1, tint: COL.green, rainOn: true });
  sharp.hide();
  showQuestion();
}

/* ---------- HUD ---------- */
function updateHud(done = false) {
  $("hudLeft").textContent = `SIMULAÇÃO 99 // ${UPPER}`;
  const pct = done ? 100 : Math.round((state.idx / QUESTIONS.length) * 100);
  $("hudRight").textContent = `DESPERTAR ${pct}%`;
}

/* ---------- Teclado, ociosidade e redimensionamento ---------- */
document.addEventListener("keydown", (e) => {
  state.lastInput = performance.now();
  if (state.screen === "intro") skipIntro = true;
  if (!$("clip").hidden && e.key === "Escape") { $("clipSkip").click(); return; }
  if (overlayOpen() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-9]$/.test(e.key)) {
    const btn = state.optHits[Number(e.key) - 1];
    if (btn && btn.isConnected && !btn.hidden && !btn.disabled) btn.click();
  }
});
document.addEventListener("pointerdown", (e) => {
  state.lastInput = performance.now();
  if (state.screen === "intro") skipIntro = true;
  if (!overlayOpen() && !reduceMotion) R.ripples.push({ x: e.clientX, y: e.clientY, r: 4, life: 1 });
});
document.addEventListener("pointermove", (e) => {
  R.ptype = e.pointerType;
  R.px = e.clientX;
  R.py = e.clientY;
  // Rastro de caracteres atrás do cursor
  const now = performance.now();
  if (!reduceMotion && now - R.lastTrail > 45) {
    R.lastTrail = now;
    R.falls.push({ x: e.clientX + rand(-6, 6), y: e.clientY + rand(-6, 6), ch: pick(GLYPHS), vx: 0, vy: rand(0.5, 1.5), life: 0.6, color: COL.green });
  }
});
const resetPointer = () => { R.px = R.py = -9999; };
document.documentElement.addEventListener("pointerleave", resetPointer);
document.addEventListener("pointercancel", resetPointer);
document.addEventListener("pointerup", (e) => { if (e.pointerType === "touch") resetPointer(); });

// Se ficar parado(a), o Agente Sharp aparece para provocar
setInterval(() => {
  if (state.screen !== "question" || state.busy || overlayOpen()) return;
  if (performance.now() - state.lastInput > 30000) {
    state.lastInput = performance.now();
    status("Esperando algo, Sr(a). {NAME}? Tempo é o único recurso que você não pode baixar.", "sharp");
  }
}, 5000);

let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const prevCols = R.cols;
    resize();
    // Refaz a pergunta atual na nova grade (se não houver nada acontecendo)
    if (prevCols === R.cols) return;
    if (state.screen === "question" && !state.busy) { showQuestion(); return; }
    // Nos outros casos, recentraliza o que está na tela e garante que nada fique esperando
    for (const b of R.blocks) {
      if (b.align === "center") layoutBlock(b, Math.min(b.row, R.rows - b.height - 1), null, true);
      b.waiters.splice(0).forEach((fn) => fn());
    }
  }, 200);
});

/* ---------- Log do sistema ---------- */
let logIdx = Math.floor(Math.random() * LOGS.length);
setInterval(() => {
  if (state.screen === "intro") return;
  const box = $("syslog");
  const line = document.createElement("div");
  const time = new Date().toLocaleTimeString("pt-BR", { hour12: false });
  line.textContent = `${time} ${fmt(LOGS[logIdx++ % LOGS.length])}`;
  box.append(line);
  while (box.children.length > (R.W < 640 ? 1 : 4)) box.firstElementChild.remove();
}, 2800);

/* ---------- Início ---------- */
resize();
updateHud();
requestAnimationFrame(frame);
intro();
