let lines = LYRICS.map(l => l.text);
const markMode = new URLSearchParams(location.search).has('mark');

const audio     = document.getElementById('song');
const intro     = document.getElementById('intro');
const stage     = document.getElementById('stage');
const prevEl    = document.getElementById('prev-line');
const currEl    = document.getElementById('current-line');
const nextEl    = document.getElementById('next-line');
const progress  = document.getElementById('progress-bar');
const toggleBtn = document.getElementById('toggle');
const heartsBox = document.getElementById('hearts');

// Тайминги: свои или равномерные
let times = LYRICS.map(l => l.time + SHIFT);

/* ---------- Сердечки ---------- */
const HEARTS = ['❤', '💗', '💖', '💕', '💘', '💓', '🤍', '💞'];
const COLORS = ['#c9184a', '#a3243b', '#ffffff', '#e8a0b0', '#800020'];

function spawnHeart() {
  const h = document.createElement('span');
  h.className = 'heart';
  h.textContent = HEARTS[Math.floor(Math.random() * HEARTS.length)];
  h.style.left = Math.random() * 100 + 'vw';
  h.style.fontSize = 14 + Math.random() * 30 + 'px';
  h.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
  h.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
  const dur = 6 + Math.random() * 6;
  h.style.animationDuration = dur + 's';
  heartsBox.appendChild(h);
  setTimeout(() => h.remove(), dur * 1000);
}

let heartTimer = setInterval(spawnHeart, 500);

function burst(x, y, count = 14) {
  for (let i = 0; i < count; i++) {
    const b = document.createElement('span');
    b.className = 'burst';
    b.textContent = HEARTS[Math.floor(Math.random() * HEARTS.length)];
    b.style.left = x + 'px';
    b.style.top = y + 'px';
    b.style.fontSize = 14 + Math.random() * 20 + 'px';
    const angle = (Math.PI * 2 * i) / count;
    const dist = 60 + Math.random() * 80;
    b.style.setProperty('--x', Math.cos(angle) * dist + 'px');
    b.style.setProperty('--y', Math.sin(angle) * dist + 'px');
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1000);
  }
}

/* ---------- Запуск ---------- */
let started = false;

function start() {
  if (started) return;
  started = true;
  intro.classList.add('gone');
  stage.classList.remove('hidden');
  audio.play().catch(() => {});
  clearInterval(heartTimer);
  heartTimer = setInterval(spawnHeart, 250); // больше сердечек, когда играет музыка
}

// Пробуем запустить сразу (сработает, если браузер разрешит автоплей)
if (!markMode) audio.play().then(start).catch(() => { /* ждём клика по интро */ });

/* ---------- Клики ---------- */
const bigHeart = document.querySelector('.big-heart');
const progressBox = document.querySelector('.progress');

document.addEventListener('click', (e) => {
  if (e.target === toggleBtn) return;
  if (e.target.closest('.mark-panel')) return;
  if (markMode && !started) return; // в разметке старт — кнопкой
  if (!started) { burst(e.clientX, e.clientY, 20); start(); return; }
  if (markMode) { markLine(); return; }
  if (e.target.closest('.progress, .big-heart, .heart, #cat')) return; // у них свои обработчики
  burst(e.clientX, e.clientY);
});

function togglePlay() {
  if (audio.paused) { audio.play(); toggleBtn.textContent = '❚❚'; }
  else { audio.pause(); toggleBtn.textContent = '▶'; }
}
toggleBtn.addEventListener('click', togglePlay);

// Пробел — пауза/плей
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && started && !markMode) { e.preventDefault(); togglePlay(); }
});

/* ---------- Перемотка по полоске ---------- */
progressBox.addEventListener('click', (e) => {
  if (!audio.duration) return;
  const r = progressBox.getBoundingClientRect();
  const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  audio.currentTime = k * audio.duration;
  burst(e.clientX, r.top + r.height / 2, 8);
});

/* ---------- Ловля сердечек ---------- */
const scoreBox = document.getElementById('score');
const scoreNum = document.getElementById('score-num');
const hint     = document.getElementById('hint');
const toast    = document.getElementById('toast');
let score = 0;

const MILESTONES = {
  5:   'Поймано 5 сердечек — разминка 😏',
  15:  '15! Ты ловишь их так же, как моё сердце 💘',
  30:  '30 сердечек — и все они твои 💞',
  50:  '50!! Столько раз я думаю о тебе за час 🤍',
  100: '100 сердечек. Ты официально мой человек ❤'
};

function showToast(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 2800);
}

heartsBox.addEventListener('click', (e) => {
  const h = e.target.closest('.heart');
  if (!h || !started) return;
  const r = h.getBoundingClientRect();
  h.remove();
  burst(r.left + r.width / 2, r.top + r.height / 2, 7);
  score++;
  scoreNum.textContent = score;
  scoreBox.classList.remove('hidden');
  hint.classList.add('gone');
  scoreBox.classList.add('bump');
  setTimeout(() => scoreBox.classList.remove('bump'), 150);
  if (MILESTONES[score]) showToast(MILESTONES[score]);
});

/* ---------- Большое сердце: комплименты ---------- */
const COMPLIMENTS = [
  'ты лучше всех', 'с тобой тепло', 'ты мой человек', 'обожаю твою улыбку',
  'мне с тобой повезло', 'ты — моё всё', 'хочу к тебе', 'ты чудо',
  'думаю о тебе', 'мой самый любимый человек', 'с тобой спокойно', 'навсегда 🤍'
];
const BASE_SIZE = 110;
let heartSize = BASE_SIZE;
let lastCompliment = -1;

bigHeart.addEventListener('click', () => {
  // сердце "накачивается" от кликов и потом медленно сдувается
  heartSize = Math.min(heartSize + 8, 180);
  bigHeart.style.fontSize = heartSize + 'px';

  let i;
  do { i = Math.floor(Math.random() * COMPLIMENTS.length); } while (i === lastCompliment);
  lastCompliment = i;

  const r = bigHeart.getBoundingClientRect();
  const c = document.createElement('div');
  c.className = 'compliment';
  c.textContent = COMPLIMENTS[i];
  c.style.left = r.left + r.width / 2 + 'px';
  c.style.top = r.top + 'px';
  c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
  document.body.appendChild(c);
  setTimeout(() => c.remove(), 2400);

  burst(r.left + r.width / 2, r.top + r.height / 2, heartSize >= 180 ? 30 : 10);
  if (heartSize >= 180) { showToast('Сердце переполнено любовью 💥❤'); heartSize = BASE_SIZE + 20; }
  hint.classList.add('gone');
});

setInterval(() => {
  if (heartSize > BASE_SIZE) {
    heartSize = Math.max(BASE_SIZE, heartSize - 3);
    bigHeart.style.fontSize = heartSize + 'px';
  }
}, 300);

/* ---------- Пиксельный котик ---------- */
// k — контур, g — серый, l — светлый, d — тень, e — глаз, . — прозрачно
const CAT = [
  '..........kk...kk...',
  '.........kggkkkggk..',
  '.........kgggggggk..',
  '.kkk.....kgegggegk..',
  'kgggk....kgggdgggk..',
  'kgkkk....klggggglk..',
  'kgk..kkkkkgggggggk..',
  'kgk.kggggggggggggk..',
  'kgkkgggggggggllggk..',
  '.kggggdggggggllggk..',
  '..kkgggdggggglgggk..',
  '....kgggdgggggkggk..',
  '....kggkkggkggkggk..',
  '....kkkkkkkkkkkkkk..'
];
const CAT_COLORS = { k: '#1b1b22', g: '#8d8f9c', l: '#b8bac6', d: '#5f6170', e: '#1b1b22' };
const catBox = document.getElementById('cat');

(function drawCat() {
  const px = (x, y, c, h = 1, dy = 0) =>
    `<rect x="${x}" y="${y + dy}" width="1.02" height="${h}" fill="${c}"/>`;
  let body = '', tail = '', open = '', closed = '';
  CAT.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    if (ch === 'e') {
      open   += px(x, y, CAT_COLORS.e);
      closed += px(x, y, CAT_COLORS.g) + px(x, y, CAT_COLORS.k, 0.35, 0.65);
      return;
    }
    const isTail = (y <= 7 && x <= 3) || (y === 8 && x <= 2);
    if (isTail) tail += px(x, y, CAT_COLORS[ch]); else body += px(x, y, CAT_COLORS[ch]);
  }));
  catBox.innerHTML =
    `<svg viewBox="0 0 20 14" shape-rendering="crispEdges" aria-label="котик">
       <g class="tail">${tail}</g>${body}
       <g class="eyes-open">${open}</g><g class="eyes-closed">${closed}</g>
     </svg>`;
})();

// моргание
(function blinkLoop() {
  setTimeout(() => {
    catBox.classList.add('blink');
    setTimeout(() => { catBox.classList.remove('blink'); blinkLoop(); }, 160);
  }, 1800 + Math.random() * 3000);
})();

// клик по котику — прыжок, «мяу» и сердечки
const MEOWS = ['мяу 💗', 'мур-мур', 'мяу?', 'муррр 🤍', 'мяу!!'];
catBox.addEventListener('click', () => {
  catBox.classList.remove('jump');
  void catBox.offsetWidth;
  catBox.classList.add('jump');
  const r = catBox.getBoundingClientRect();
  const m = document.createElement('div');
  m.className = 'compliment';
  m.textContent = MEOWS[Math.floor(Math.random() * MEOWS.length)];
  m.style.left = r.left + r.width / 2 + 'px';
  m.style.top = r.top + 'px';
  m.style.setProperty('--dx', (Math.random() * 100 - 50) + 'px');
  document.body.appendChild(m);
  setTimeout(() => m.remove(), 2400);
  burst(r.left + r.width / 2, r.top + r.height / 2, 10);
});

/* ---------- След за курсором / пальцем ---------- */
const TRAIL = ['✦', '·', '❤', '✧'];
let lastSpark = 0;

function spark(x, y) {
  const now = performance.now();
  if (now - lastSpark < 35) return;
  lastSpark = now;
  const s = document.createElement('span');
  s.className = 'spark';
  s.textContent = TRAIL[Math.floor(Math.random() * TRAIL.length)];
  s.style.left = x + 'px';
  s.style.top = y + 'px';
  s.style.fontSize = 8 + Math.random() * 10 + 'px';
  s.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 900);
}

document.addEventListener('mousemove', (e) => spark(e.clientX, e.clientY));
document.addEventListener('touchmove', (e) => {
  const t = e.touches[0];
  if (t) spark(t.clientX, t.clientY);
}, { passive: true });

/* ---------- Текст по времени ---------- */
let currentIndex = -2;

function showLine(i) {
  if (i === currentIndex) return;
  currentIndex = i;
  prevEl.textContent = lines[i - 1] || '';
  currEl.textContent = i >= 0 ? lines[i] : '';
  nextEl.textContent = lines[i + 1] || '';
  currEl.classList.remove('pop');
  void currEl.offsetWidth;          // перезапуск анимации
  currEl.classList.add('pop');
  if (i >= 0) burst(window.innerWidth / 2, window.innerHeight / 2 - 120, 8);
}

audio.addEventListener('timeupdate', () => {
  const t = audio.currentTime;
  progress.style.width = (t / audio.duration) * 100 + '%';
  if (markMode) return;
  let i = -1;
  for (let k = 0; k < times.length; k++) if (t >= times[k]) i = k;
  showLine(i);
});

audio.addEventListener('ended', () => {
  currEl.textContent = '💗';
  prevEl.textContent = nextEl.textContent = '';
});

/* ---------- Режим разметки таймингов (?mark) ----------
   Открой index.html?mark, вставь текст песни, нажимай пробел
   (или тапай по экрану) в начале каждой строки.
   Backspace — отменить последнюю отметку.
   В конце можно скачать готовый lyrics.js.
   ------------------------------------------------------- */
let marked = [];

function markLine() {
  if (marked.length >= lines.length) return;
  marked.push(+audio.currentTime.toFixed(2));
  showLine(marked.length - 1);
  updateMarkInfo();
  if (marked.length === lines.length) finishMarking();
}

function undoMark() {
  if (!marked.length) return;
  marked.pop();
  currentIndex = -2;
  showLine(marked.length - 1);
  updateMarkInfo();
}

function updateMarkInfo() {
  const info = document.getElementById('mark-info');
  if (info) info.textContent = `Отмечено ${marked.length} из ${lines.length} · пробел — строка, Backspace — отмена`;
}

function buildLyricsFile() {
  const rows = marked.map((t, i) => `  { time: ${t.toFixed(2)}, text: ${JSON.stringify(lines[i])} },`);
  return '/* Текст песни с таймингами (сделано в режиме ?mark).\n' +
         '   Если строка появляется рано или поздно — поправь её time. */\n' +
         'const LYRICS = [\n' + rows.join('\n') + '\n];\n\n' +
         '// Сдвиг всего текста сразу: +0.5 = позже на полсекунды, -0.5 = раньше\n' +
         'const SHIFT = 0;\n';
}

let finished = false;
function finishMarking() {
  if (finished || !marked.length) return;
  finished = true;
  audio.pause();
  const code = buildLyricsFile();
  document.getElementById('mark-result').classList.remove('hidden');
  document.getElementById('mark-code').value = code;

  document.getElementById('mark-download').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    a.download = 'lyrics.js';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  document.getElementById('mark-copy').onclick = async (e) => {
    try { await navigator.clipboard.writeText(code); }
    catch { const t = document.getElementById('mark-code'); t.select(); document.execCommand('copy'); }
    e.target.textContent = 'Скопировано ✓';
  };
}

if (markMode) {
  intro.classList.add('gone');
  const setup = document.getElementById('mark-setup');
  setup.classList.remove('hidden');
  // если текст уже есть в lyrics.js — подставляем его, остаётся только жать пробел
  if (LYRICS.length) document.getElementById('mark-text').value = LYRICS.map(l => l.text).join('\n');

  document.getElementById('mark-start').addEventListener('click', () => {
    const text = document.getElementById('mark-text').value;
    lines = text.split('\n').map(s => s.trim()).filter(Boolean);
    if (!lines.length) { alert('Сначала вставь текст песни — каждая строка с новой строки'); return; }
    times = [];
    setup.classList.add('hidden');
    document.getElementById('mark-info').classList.remove('hidden');
    updateMarkInfo();
    audio.currentTime = 0;
    start();
    nextEl.textContent = lines[0];
  });

  document.addEventListener('keydown', (e) => {
    if (!started || finished || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') { e.preventDefault(); markLine(); }
    if (e.code === 'Backspace') { e.preventDefault(); undoMark(); }
  });

  audio.addEventListener('ended', finishMarking);
}
