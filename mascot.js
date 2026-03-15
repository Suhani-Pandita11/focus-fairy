// ============================================================
//  Focus Fairy — mascot.js
//  Injected on: all pages
//  Purpose: Floating animated mascot with motivational quotes
// ============================================================

(function () {
  'use strict';

  if (window.__focusFairyMascotInjected) return;
  window.__focusFairyMascotInjected = true;

  const DEFAULT_QUOTES = [
    "Don't give up! 💪",
    "Just one more problem.",
    "Future you will thank you. 🚀",
    "You're doing amazing!",
    "Every bug fixed = XP gained. ⚔️",
    "Consistency > intensity.",
    "Code a little every day.",
    "You've got this! 🌟",
    "The best time to code is now.",
    "Stay curious, stay coding. 🔍"
  ];

  let quotes     = [...DEFAULT_QUOTES];
  let quoteIndex = 0;
  let bubbleEl   = null;

  // ── Load user quotes from storage then build mascot ──────
  try {
    chrome.storage.local.get('quotes', (data) => {
      if (data.quotes && Array.isArray(data.quotes)) {
        quotes = [...new Set([...data.quotes, ...DEFAULT_QUOTES])];
      }
      createMascot();
    });
  } catch (e) {
    createMascot();
  }

  // ── Build mascot element ──────────────────────────────────
  function createMascot() {
    const mascotEl = document.createElement('div');
    mascotEl.id = 'ff-mascot';
    mascotEl.innerHTML = `
      <div id="ff-mascot-body">
        <span id="ff-mascot-emoji">🧚‍♀️</span>
      </div>
      <div id="ff-mascot-bubble" class="ff-hidden">
        <span id="ff-mascot-quote"></span>
        <button id="ff-mascot-close">✕</button>
      </div>
    `;

    document.body.appendChild(mascotEl);
    bubbleEl = document.getElementById('ff-mascot-bubble');

    // Show first quote after 4 seconds
    setTimeout(() => showQuote(), 4000);

    // Then every 45 seconds
    setInterval(() => showQuote(), 45000);

    // Click mascot to toggle quote
    document.getElementById('ff-mascot-body').addEventListener('click', (e) => {
      e.stopPropagation();
      if (bubbleEl.classList.contains('ff-hidden')) {
        showQuote();
      } else {
        hideBubble();
      }
    });

    // Close button
    document.getElementById('ff-mascot-close').addEventListener('click', (e) => {
      e.stopPropagation();
      hideBubble();
    });

    makeDraggable(mascotEl);
  }

  function showQuote() {
    const quote = quotes[quoteIndex % quotes.length];
    quoteIndex++;
    document.getElementById('ff-mascot-quote').textContent = quote;
    bubbleEl.classList.remove('ff-hidden');
    bubbleEl.classList.add('ff-visible');

    clearTimeout(window.__ffBubbleTimeout);
    window.__ffBubbleTimeout = setTimeout(() => hideBubble(), 6000);
  }

  function hideBubble() {
    bubbleEl.classList.remove('ff-visible');
    bubbleEl.classList.add('ff-hidden');
  }

  // ── Drag to move mascot ───────────────────────────────────
  function makeDraggable(el) {
    let isDragging = false;
    let startX, startY, origRight, origBottom;

    el.addEventListener('mousedown', (e) => {
      if (e.target.id === 'ff-mascot-close') return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;

      const rect = el.getBoundingClientRect();
      origRight  = window.innerWidth  - rect.right;
      origBottom = window.innerHeight - rect.bottom;

      el.style.cursor = 'grabbing';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = startX - e.clientX;
      const dy = startY - e.clientY;
      el.style.right  = Math.max(0, origRight  + dx) + 'px';
      el.style.bottom = Math.max(0, origBottom + dy) + 'px';
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      el.style.cursor = 'grab';
    });
  }

})();