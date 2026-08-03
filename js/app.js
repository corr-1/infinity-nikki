/* 主控：导航、生日倒计时、首页概览、烟花、弹窗、Toast */
(function () {
  'use strict';

  const $ = function (s) {
    return document.querySelector(s);
  };
  const $$ = function (s) {
    return Array.from(document.querySelectorAll(s));
  };

  const PAGES = ['home', 'birthday', 'momo', 'ledger', 'album', 'messages'];
  const BIRTHDAY_KEY = 'nikki.birthday';
  const DEFAULT_BIRTHDAY = { month: 12, day: 6 };

  function birthdaySetting() {
    return Object.assign({}, DEFAULT_BIRTHDAY, Store.ls(BIRTHDAY_KEY, {}));
  }

  function startOfToday() {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function birthdayInfo() {
    const b = birthdaySetting();
    const now = startOfToday();
    let next = new Date(now.getFullYear(), b.month - 1, b.day);
    if (next.getTime() < now.getTime()) {
      next = new Date(now.getFullYear() + 1, b.month - 1, b.day);
    }
    const ms = next.getTime() - now.getTime();
    const days = Math.round(ms / 86400000);
    return {
      month: b.month,
      day: b.day,
      next: next,
      days: days,
      isToday: ms === 0
    };
  }

  function renderBirthday() {
    const info = birthdayInfo();
    const dateText = $('#birthdayDateText');
    if (dateText) {
      dateText.textContent = '生日：' + info.month + '月' + info.day + '日';
    }
    const count = $('#birthdayCountdown');
    if (count) {
      count.innerHTML = info.isToday
        ? '<span class="count-num">🎉</span><span class="count-unit">就是今天！</span>'
        : '<span class="count-num">' + info.days + '</span><span class="count-unit">天</span>';
    }
    const note = $('#birthdayNote');
    if (note) {
      if (info.isToday) {
        note.textContent = '今天是暖暖的生日！愿所有美好都如约而至，生日快乐呀！';
      } else if (info.days <= 7) {
        note.textContent = '生日快到啦！准备好礼物和蛋糕了吗？🎁';
      } else {
        note.textContent = '愿所有美好都如期而至，别忘了给暖暖准备惊喜～';
      }
    }
    const chip = $('#homeBirthdayText');
    if (chip) {
      if (info.isToday) {
        chip.innerHTML = '🎉 今天是暖暖的生日！';
      } else {
        chip.innerHTML = '🎂 距离暖暖生日还有 <b>' + info.days + '</b> 天';
      }
    }
  }

  function fillBirthdaySelects() {
    const mSel = $('#birthdayMonth');
    const dSel = $('#birthdayDay');
    if (!mSel || !dSel) return;
    const b = birthdaySetting();
    if (!mSel.children.length) {
      for (let m = 1; m <= 12; m++) {
        const op = document.createElement('option');
        op.value = String(m);
        op.textContent = m + ' 月';
        mSel.appendChild(op);
      }
    }
    if (!dSel.children.length) {
      for (let d = 1; d <= 31; d++) {
        const op = document.createElement('option');
        op.value = String(d);
        op.textContent = d + ' 日';
        dSel.appendChild(op);
      }
    }
    mSel.value = String(b.month);
    dSel.value = String(b.day);
  }

  function saveBirthday() {
    const b = {
      month: parseInt($('#birthdayMonth').value, 10) || DEFAULT_BIRTHDAY.month,
      day: parseInt($('#birthdayDay').value, 10) || DEFAULT_BIRTHDAY.day
    };
    Store.setLs(BIRTHDAY_KEY, b);
    renderBirthday();
    toast('生日设置已保存 🎂');
  }

  function confetti() {
    const layer = $('#confettiLayer');
    if (!layer) return;
    const colors = ['#ff8ab8', '#ffd166', '#a78bfa', '#6fc2ff', '#5ec88a', '#ff6f91', '#ff9ec4', '#fff'];
    const N = 90;
    for (let i = 0; i < N; i++) {
      const el = document.createElement('div');
      el.className = 'confetti';
      el.style.left = Math.random() * 100 + 'vw';
      el.style.background = colors[Math.floor(Math.random() * colors.length)];
      el.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      el.style.setProperty('--dur', (2.2 + Math.random() * 2.2) + 's');
      el.style.setProperty('--dl', (Math.random() * 0.8) + 's');
      layer.appendChild(el);
    }
    setTimeout(function () {
      layer.innerHTML = '';
    }, 6000);
  }

  function toast(msg, kind) {
    const wrap = $('#toastWrap');
    if (!wrap) return;
    const icon = kind === 'warn' ? '⚠️' : '✨';
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>' + icon + '</span><span>' + msg + '</span>';
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('hide');
      setTimeout(function () {
        el.remove();
      }, 320);
    }, 2600);
  }

  function askConfirm(title, text) {
    return new Promise(function (resolve) {
      const mask = $('#confirmMask');
      if (!mask) {
        resolve(window.confirm(title + '\n' + text));
        return;
      }
      const ok = $('#confirmOk');
      const cancel = $('#confirmCancel');
      const finish = function (val) {
        mask.hidden = true;
        ok.onclick = null;
        cancel.onclick = null;
        mask.onclick = null;
        resolve(val);
      };
      $('#confirmTitle').textContent = title || '确定吗？';
      $('#confirmText').textContent = text || '这个操作无法撤销哦。';
      ok.onclick = function () {
        finish(true);
      };
      cancel.onclick = function () {
        finish(false);
      };
      mask.onclick = function (e) {
        if (e.target === mask) finish(false);
      };
      mask.hidden = false;
    });
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return '夜深了，暖暖旅人 🌙';
    if (h < 11) return '早上好呀，暖暖旅人 🌸';
    if (h < 14) return '中午好，暖暖旅人 🍰';
    if (h < 18) return '下午好，暖暖旅人 ☁️';
    return '晚上好，暖暖旅人 🌙';
  }

  function refreshHome() {
    const g = $('#homeGreet');
    if (g) g.textContent = greeting();
    renderBirthday();

    // 最近记账
    const ledgerBox = $('#homeLedgerPreview');
    if (ledgerBox) {
      const recs = window.LedgerPage.records().slice(0, 4);
      if (!recs.length) {
        ledgerBox.innerHTML = '<li class="empty">还没有记录～</li>';
      } else {
        ledgerBox.innerHTML = recs.map(function (r) {
          const sign = r.type === 'in' ? '+' : '-';
          const cls = r.type === 'in' ? '' : 'p-amount';
          return '<li>' + (r.category || '其他') + ' <span class="' + cls + '">' + sign + '¥' + Number(r.amount).toFixed(2) + '</span>' +
            '<div class="p-time">' + r.date + (r.note ? ' · ' + r.note : '') + '</div></li>';
        }).join('');
      }
    }

    window.AlbumPage.refreshHomePreviews();
    window.MessagesPage.refreshHomePreview();
  }

  function showPage(name) {
    if (PAGES.indexOf(name) === -1) return;
    PAGES.forEach(function (p) {
      const el = document.getElementById('page-' + p);
      if (el) el.classList.toggle('active', p === name);
    });
    $$('.nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.page === name);
    });
    try {
      history.replaceState(null, '', '#' + name);
    } catch (e) {
      /* 忽略 */
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'birthday') renderBirthday();
    if (name === 'home') refreshHome();
  }

  function bindNav() {
    $$('.nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showPage(btn.dataset.page);
      });
    });
    document.addEventListener('click', function (e) {
      const jump = e.target.closest('[data-jump]');
      if (jump) showPage(jump.dataset.jump);
    });
    window.addEventListener('hashchange', function () {
      const h = location.hash.replace('#', '');
      if (PAGES.indexOf(h) > -1) showPage(h);
    });
    const party = $('#birthdayPartyBtn');
    if (party) party.addEventListener('click', confetti);
    const save = $('#birthdaySave');
    if (save) save.addEventListener('click', saveBirthday);
  }

  function init() {
    window.Backgrounds.init();
    fillBirthdaySelects();
    bindNav();
    window.MomoPage.init();
    window.LedgerPage.init();
    window.AlbumPage.init();
    window.MessagesPage.init();
    const year = $('#footYear');
    if (year) year.textContent = String(new Date().getFullYear());
    const h = location.hash.replace('#', '');
    showPage(PAGES.indexOf(h) > -1 ? h : 'home');
  }

  window.showToast = toast;
  window.askConfirm = askConfirm;
  window.birthdayInfo = birthdayInfo;

  document.addEventListener('DOMContentLoaded', init);
})();
