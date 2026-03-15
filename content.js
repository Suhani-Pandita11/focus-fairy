// ============================================================
//  Focus Fairy — content.js
//  Injected on: https://leetcode.com/*
//  Purpose: Detect when a LeetCode solution is accepted.
// ============================================================

(function () {
  'use strict';

  if (window.__focusFairyLCInjected) return;
  window.__focusFairyLCInjected = true;

  // ── Patch fetch to catch GraphQL submission responses ─────
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);

    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
      if (url.includes('leetcode.com/graphql') || url.includes('/submit/')) {
        const clone = response.clone();
        clone.json().then((data) => {
          checkSubmissionResult(data);
        }).catch(() => {});
      }
    } catch (e) {}

    return response;
  };

  // ── Patch XMLHttpRequest as backup ────────────────────────
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._lcUrl = url;
    return originalOpen.apply(this, [method, url, ...rest]);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener('load', function () {
      try {
        if (this._lcUrl && (this._lcUrl.includes('submit') || this._lcUrl.includes('graphql'))) {
          const data = JSON.parse(this.responseText);
          checkSubmissionResult(data);
        }
      } catch (e) {}
    });
    return originalSend.apply(this, args);
  };

  // ── DOM Observer — watches for green "Accepted" banner ───
  let lastNotifiedTimestamp = 0;

  const observer = new MutationObserver(() => {
    const acceptedEls = document.querySelectorAll('[data-e2e-locator="submission-result"]');
    acceptedEls.forEach((el) => {
      if (el.textContent.trim().toLowerCase() === 'accepted') {
        triggerSolvedNotification('dom');
      }
    });

    const resultTexts = document.querySelectorAll('.text-green-s, .text-green-600');
    resultTexts.forEach((el) => {
      if (el.textContent.trim().toLowerCase().includes('accepted')) {
        triggerSolvedNotification('dom-class');
      }
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // ── Check API response for accepted status ────────────────
  function checkSubmissionResult(data) {
    const statusMsg = (
      data?.data?.submissionDetails?.statusDisplay ||
      data?.data?.submitQuestion?.submission?.status ||
      data?.status_msg ||
      ''
    ).toLowerCase();

    if (statusMsg === 'accepted') {
      triggerSolvedNotification('api');
    }
  }

  // ── Notify background (debounced 5 sec) ──────────────────
  function triggerSolvedNotification(source) {
    const now = Date.now();
    if (now - lastNotifiedTimestamp < 5000) return;
    lastNotifiedTimestamp = now;

    try {
      chrome.runtime.sendMessage({ type: 'LEETCODE_SOLVED' }, (response) => {
        if (chrome.runtime.lastError) {
          // Extension was reloaded — safe to ignore
          return;
        }
      });
    } catch (e) {
      // Context invalidated — safe to ignore
    }
  }

})();