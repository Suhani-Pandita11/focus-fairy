// ============================================================
//  Focus Fairy — background.js (Service Worker)
//  Handles: Pomodoro timer, streak logic, notifications,
//           message routing from content scripts.
// ============================================================

// ── Constants ───────────────────────────────────────────────
const POMODORO_WORK_MINS  = 30;
const POMODORO_BREAK_MINS = 5;

// ── On Install ──────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['streakData', 'quotes', 'pomodoroActive'], (data) => {

    if (!data.streakData) {
      chrome.storage.local.set({
        streakData: {
          currentStreak : 0,
          lastSolvedDate: null,
          todayCount    : 0,
          totalSolved   : 0
        }
      });
    }

    if (!data.quotes) {
      chrome.storage.local.set({
        quotes: [
          "Suhani, tum kar sakti ho — I believe in you! 💕",
          "Tum abhi jo effort kar rahi ho na… future wali Suhani tumhe thank you bolegi 🌸",
          "Aaj ka 1% effort = kal ka 100% confidence 🚀",
          "Don't give up — every expert was once a beginner.",
          "Just one more problem. You've got this.",
          "Bugs are just undiscovered features. Keep going!",
          "Every hard problem solved makes the next one easier."
        ]
      });
    }

    if (!data.pomodoroActive) {
      chrome.storage.local.set({ pomodoroActive: false });
    }
  });
});

// ── Alarm Handler ────────────────────────────────────────────
chrome.alarms.onAlarm.addListener((alarm) => {

  if (alarm.name === 'pomodoroWorkEnd') {
    showNotification(
      'break_time',
      '🧚 Time for a Break Suhani!',
      `You have been coding for ${POMODORO_WORK_MINS} minutes — amazing focus! Take a 5 minute breather, you deserve it! 🌸`
    );
    chrome.alarms.create('pomodoroBreakEnd', { delayInMinutes: POMODORO_BREAK_MINS });
    chrome.storage.local.set({ pomodoroPhase: 'break' });
  }

  if (alarm.name === 'pomodoroBreakEnd') {
    showNotification(
      'work_time',
      '💻 Break Over — Let\'s Go Suhani!',
      'Your 5 minute break is done! Time to crush more problems! Aaj ka 1% effort = kal ka 100% confidence! 🔥'
    );
    chrome.alarms.create('pomodoroWorkEnd', { delayInMinutes: POMODORO_WORK_MINS });
    chrome.storage.local.set({ pomodoroPhase: 'work', pomodoroStartTime: Date.now() });
  }
});

// ── Message Handler ───────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === 'LEETCODE_SOLVED') {
    handleLeetCodeSolved(sendResponse);
    return true;
  }

  if (message.type === 'START_POMODORO') {
    startPomodoro(sendResponse);
    return true;
  }

  if (message.type === 'STOP_POMODORO') {
    stopPomodoro(sendResponse);
    return true;
  }

  if (message.type === 'GET_STATS') {
    chrome.storage.local.get(['streakData', 'pomodoroActive', 'pomodoroPhase', 'pomodoroStartTime'], (data) => {
      sendResponse(data);
    });
    return true;
  }
});

// ── Pomodoro Controls ────────────────────────────────────────

function startPomodoro(sendResponse) {
  chrome.alarms.clearAll(() => {
    chrome.alarms.create('pomodoroWorkEnd', { delayInMinutes: POMODORO_WORK_MINS });
    chrome.storage.local.set({
      pomodoroActive   : true,
      pomodoroPhase    : 'work',
      pomodoroStartTime: Date.now()
    }, () => {
      showNotification(
        'pomodoro_start',
        '🧚 Focus Fairy is watching Suhani!',
        `Your ${POMODORO_WORK_MINS} minute focus session has started! Tum kar sakti ho! Let's get coding! 💪`
      );
      if (sendResponse) sendResponse({ ok: true });
    });
  });
}

function stopPomodoro(sendResponse) {
  chrome.alarms.clearAll(() => {
    chrome.storage.local.set({
      pomodoroActive: false,
      pomodoroPhase : 'idle'
    }, () => {
      if (sendResponse) sendResponse({ ok: true });
    });
  });
}

// ── LeetCode Solved Logic ────────────────────────────────────

function handleLeetCodeSolved(sendResponse) {
  chrome.storage.local.get('streakData', (data) => {
    const sd    = data.streakData || { currentStreak: 0, lastSolvedDate: null, todayCount: 0, totalSolved: 0 };
    const today = getTodayString();

    sd.todayCount  = (sd.todayCount  || 0) + 1;
    sd.totalSolved = (sd.totalSolved || 0) + 1;

    const yesterday = getYesterdayString();
    if (sd.lastSolvedDate === today) {
      // already solved today, just update count
    } else if (sd.lastSolvedDate === yesterday) {
      sd.currentStreak  = (sd.currentStreak || 0) + 1;
      sd.lastSolvedDate = today;
    } else {
      sd.currentStreak  = 1;
      sd.lastSolvedDate = today;
    }

    // Fun random reaction messages
    const reactions = [
      "YESSS! 🎉",
      "HURRAY! 🥳",
      "AWESOME! 🔥",
      "SLAY SUHANI! 💅",
      "LET'S GOOO! 🚀",
      "BOOM! 💥",
      "YOU LEGEND! 👑",
      "NAILED IT! 🎯",
      "KILLING IT! ⚔️",
      "UNSTOPPABLE! 🌟"
    ];

    const reaction = reactions[Math.floor(Math.random() * reactions.length)];

    chrome.storage.local.set({ streakData: sd }, () => {

      // Main solved notification
      showNotification(
        'lc_solved',
        `${reaction} Problem #${sd.totalSolved} Solved!`,
        `Today: ${sd.todayCount} problem${sd.todayCount > 1 ? 's' : ''} ✅ | Total: ${sd.totalSolved} problems 🏆 | Streak: ${sd.currentStreak} day${sd.currentStreak > 1 ? 's' : ''} 🔥 — Suhani tum kar sakti ho! Keep going! 💪`
      );

      // Streak notification
      if (sd.currentStreak > 1) {
        setTimeout(() => {
          showNotification(
            'streak',
            `🔥 Day ${sd.currentStreak} Streak! Incredible Suhani!`,
            `${sd.currentStreak} days in a row! Total ${sd.totalSolved} problems crushed so far! Tum abhi jo effort kar rahi ho… future wali Suhani tumhe thank you bolegi! 🌸`
          );
        }, 3000);
      }

      // Milestone every 3 problems today
      if (sd.todayCount % 3 === 0) {
        setTimeout(() => {
          showNotification(
            'milestone',
            `🏆 ${sd.todayCount} Problems Today! On Fire!`,
            `Aaj ka ${sd.todayCount} problems = kal ka 100% confidence! Total solved: ${sd.totalSolved} 🚀 Suhani you are absolutely unstoppable today! 💕`
          );
        }, 6000);
      }

      if (sendResponse) sendResponse({ streakData: sd });
    });
  });
}

// ── Notification Helper ──────────────────────────────────────

function showNotification(id, title, message) {
  chrome.notifications.create(id, {
    type    : 'basic',
    iconUrl : 'icons/icon128.png',
    title   : title,
    message : message,
    priority: 2
  });
}

// ── Date Helpers ─────────────────────────────────────────────

function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

function getYesterdayString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}