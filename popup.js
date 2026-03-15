// ============================================================
//  Focus Fairy — popup.js
//  Controls the popup UI:
//  - Stats (streak, today, total)
//  - Pomodoro timer controls + live countdown
//  - Custom quotes (add / delete / persist)
// ============================================================

// ── DOM refs ──────────────────────────────────────────────────
const statStreak  = document.getElementById('stat-streak');
const statToday   = document.getElementById('stat-today');
const statTotal   = document.getElementById('stat-total');
const timerDisp   = document.getElementById('timer-display');
const timerPhase  = document.getElementById('timer-phase');
const btnStart    = document.getElementById('btn-start-pomodoro');
const btnStop     = document.getElementById('btn-stop-pomodoro');
const quotesList  = document.getElementById('quotes-list');
const quoteInput  = document.getElementById('quote-input');
const btnAddQuote = document.getElementById('btn-add-quote');
const quoteHint   = document.getElementById('quote-hint');

let countdownInterval = null;

const WORK_SECS  = 30 * 60;
const BREAK_SECS =  5 * 60;

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadStats();
  loadQuotes();

  btnStart.addEventListener('click', startPomodoro);
  btnStop.addEventListener('click', stopPomodoro);
  btnAddQuote.addEventListener('click', addQuote);

  quoteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addQuote();
  });
});

// ── Stats ─────────────────────────────────────────────────────
function loadStats() {
  chrome.runtime.sendMessage({ type: 'GET_STATS' }, (data) => {
    if (chrome.runtime.lastError) return;

    const sd = data?.streakData || {};
    statStreak.textContent = sd.currentStreak ?? '0';
    statToday.textContent  = sd.todayCount    ?? '0';
    statTotal.textContent  = sd.totalSolved   ?? '0';

    if (data?.pomodoroActive && data?.pomodoroStartTime) {
      restoreTimer(data.pomodoroPhase, data.pomodoroStartTime);
    } else {
      setTimerIdle();
    }
  });
}

// ── Pomodoro ──────────────────────────────────────────────────
function startPomodoro() {
  chrome.runtime.sendMessage({ type: 'START_POMODORO' }, (res) => {
    if (res?.ok) startCountdown('work', Date.now());
  });
}

function stopPomodoro() {
  chrome.runtime.sendMessage({ type: 'STOP_POMODORO' }, () => {
    clearInterval(countdownInterval);
    setTimerIdle();
  });
}

function restoreTimer(phase, startTime) {
  startCountdown(phase, startTime);
}

function startCountdown(phase, startTime) {
  clearInterval(countdownInterval);
  const totalSecs = phase === 'work' ? WORK_SECS : BREAK_SECS;

  function tick() {
    const elapsed   = Math.floor((Date.now() - startTime) / 1000);
    const remaining = totalSecs - elapsed;

    if (remaining <= 0) {
      clearInterval(countdownInterval);
      setTimerDisplay(0, phase);
      return;
    }
    setTimerDisplay(remaining, phase);
  }

  tick();
  countdownInterval = setInterval(tick, 1000);
}

function setTimerDisplay(seconds, phase) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  timerDisp.textContent = `${m}:${s}`;

  if (phase === 'work') {
    timerPhase.textContent = '🔥 Focus session in progress!';
    document.body.classList.add('timer-active');
  } else {
    timerPhase.textContent = '🌸 Break time — stretch a little!';
    document.body.classList.remove('timer-active');
  }

  btnStart.disabled    = true;
  btnStart.textContent = 'Running… 💕';
  btnStop.style.color  = '#e75480';
}

function setTimerIdle() {
  clearInterval(countdownInterval);
  timerDisp.textContent  = '30:00';
  timerPhase.textContent = 'Ready to focus 🌷';
  btnStart.disabled      = false;
  btnStart.textContent   = 'Start Focus ✨';
  btnStop.style.color    = '';
  document.body.classList.remove('timer-active');
}

// ── Quotes ────────────────────────────────────────────────────
function loadQuotes() {
  chrome.storage.local.get('quotes', (data) => {
    renderQuotes(data.quotes || []);
  });
}

function renderQuotes(quotes) {
  quotesList.innerHTML = '';

  if (quotes.length === 0) {
    quotesList.innerHTML = `<p style="color:#c9909f;font-size:12px;padding:4px 2px;font-weight:600;">No custom quotes yet! Add one below 🌸</p>`;
    return;
  }

  quotes.forEach((q, index) => {
    const item = document.createElement('div');
    item.className = 'quote-item';
    item.innerHTML = `
      <span class="quote-text">🌷 ${escapeHTML(q)}</span>
      <button class="quote-delete" data-index="${index}">✕</button>
    `;
    quotesList.appendChild(item);
  });

  quotesList.querySelectorAll('.quote-delete').forEach((btn) => {
    btn.addEventListener('click', () => deleteQuote(parseInt(btn.dataset.index, 10)));
  });
}

function addQuote() {
  const text = quoteInput.value.trim();
  if (!text) {
    showHint('Please type a quote first! 🌸');
    return;
  }

  chrome.storage.local.get('quotes', (data) => {
    const quotes = data.quotes || [];
    if (quotes.includes(text)) {
      showHint('That quote already exists! 💕');
      return;
    }
    quotes.unshift(text);
    chrome.storage.local.set({ quotes }, () => {
      quoteInput.value = '';
      renderQuotes(quotes);
      showHint('Quote saved! 🧚‍♀️');
    });
  });
}

function deleteQuote(index) {
  chrome.storage.local.get('quotes', (data) => {
    const quotes = data.quotes || [];
    quotes.splice(index, 1);
    chrome.storage.local.set({ quotes }, () => renderQuotes(quotes));
  });
}

// ── Helpers ───────────────────────────────────────────────────
function showHint(msg) {
  quoteHint.textContent = msg;
  setTimeout(() => { quoteHint.textContent = ''; }, 2500);
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}