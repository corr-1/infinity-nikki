/* 暖暖小账本：收支记录、统计、图表、备份 */
(function () {
  'use strict';

  const $ = function (s) {
    return document.querySelector(s);
  };

  const KEY = 'nikki.ledger';

  const CATS = {
    in: ['生活费', '奖学金', '稿费', '兼职', '红包', '礼金', '其他'],
    out: ['穿搭', '美妆', '美食', '手账周边', '游戏礼包', '交通', '话费', '人情', '其他']
  };

  const EMOJI = {
    生活费: '💝', 奖学金: '🎓', 稿费: '✍️', 兼职: '💼', 红包: '🧧', 礼金: '💐', 其他: '✨',
    穿搭: '👗', 美妆: '💄', 美食: '🍰', 手账周边: '📒', 游戏礼包: '🎁', 交通: '🚌', 话费: '📱', 人情: '🤝'
  };

  function records() {
    return Store.ls(KEY, []);
  }

  function save(recs) {
    Store.setLs(KEY, recs);
  }

  function monthKey(dateStr) {
    return String(dateStr).slice(0, 7);
  }

  function currentMonth() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function fmtMoney(n) {
    return '¥' + Number(n || 0).toFixed(2);
  }

  function moneyInput(el) {
    const v = parseFloat(el.value);
    return isNaN(v) || v <= 0 ? null : Math.round(v * 100) / 100;
  }

  function addRecord() {
    const type = $('#ledgerType') ? $('#ledgerType').value : 'out';
    const amount = moneyInput($('#ledgerAmount'));
    if (amount == null) {
      toast('请输入正确的金额哦', 'warn');
      return;
    }
    const category = $('#ledgerCategory').value || '其他';
    const date = $('#ledgerDate').value || currentMonth() + '-01';
    const note = $('#ledgerNote').value.trim();
    const recs = records();
    recs.unshift({
      id: Store.uid(),
      type: type,
      category: category,
      amount: amount,
      date: date,
      note: note,
      ts: Date.now()
    });
    save(recs);
    $('#ledgerAmount').value = '';
    $('#ledgerNote').value = '';
    toast('记好啦，钱钱又少/多了一点点 💗');
    refresh();
  }

  function fillCategorySelect(type) {
    const sel = $('#ledgerCategory');
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = CATS[type].map(function (c) {
      return '<option value="' + c + '">' + (EMOJI[c] || '') + ' ' + c + '</option>';
    }).join('');
    if (CATS[type].indexOf(cur) > -1) sel.value = cur;
  }

  function summary() {
    const month = $('#ledgerMonth').value || currentMonth();
    const recs = records().filter(function (r) {
      return monthKey(r.date) === month;
    });
    let inc = 0;
    let exp = 0;
    recs.forEach(function (r) {
      if (r.type === 'in') inc += r.amount;
      else exp += r.amount;
    });
    return { inc: inc, exp: exp, balance: inc - exp, count: recs.length };
  }

  function renderSummary() {
    const s = summary();
    const incEl = $('#ledgerIncome');
    const expEl = $('#ledgerExpense');
    const balEl = $('#ledgerBalance');
    if (incEl) incEl.textContent = fmtMoney(s.inc);
    if (expEl) expEl.textContent = fmtMoney(s.exp);
    if (balEl) balEl.textContent = fmtMoney(s.balance);
  }

  function renderChart() {
    const box = $('#ledgerChart');
    if (!box) return;
    const month = $('#ledgerMonth').value || currentMonth();
    const recs = records().filter(function (r) {
      return r.type === 'out' && monthKey(r.date) === month;
    });
    const map = {};
    recs.forEach(function (r) {
      map[r.category] = (map[r.category] || 0) + r.amount;
    });
    const rows = Object.keys(map).map(function (c) {
      return { cat: c, total: Math.round(map[c] * 100) / 100 };
    }).sort(function (a, b) {
      return b.total - a.total;
    });
    if (!rows.length) {
      box.innerHTML = '<p class="empty">这个月还没有支出记录～</p>';
      return;
    }
    const max = rows[0].total;
    const colors = ['#ff8ab8', '#a78bfa', '#ffd166', '#6fc2ff', '#5ec88a', '#ff9ec4', '#f76aa2', '#d5bcff', '#ffb066'];
    box.innerHTML = rows.map(function (r, i) {
      const pct = Math.max(4, Math.round((r.total / max) * 100));
      return '<div class="chart-row">' +
        '<div class="chart-cat" title="' + r.cat + '">' + (EMOJI[r.cat] || '') + ' ' + r.cat + '</div>' +
        '<div class="chart-bar"><i style="width:' + pct + '%;background:' + colors[i % colors.length] + '"></i></div>' +
        '<div class="chart-amt">' + fmtMoney(r.total) + '</div>' +
        '</div>';
    }).join('');
  }

  function renderList() {
    const box = $('#ledgerList');
    if (!box) return;
    const month = $('#ledgerMonth').value || currentMonth();
    const type = $('#ledgerFilterType').value;
    let recs = records().filter(function (r) {
      return monthKey(r.date) === month && (!type || r.type === type);
    });
    recs = recs.sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date)) || (b.ts || 0) - (a.ts || 0);
    });
    if (!recs.length) {
      box.innerHTML = '<p class="empty">这个月还没有这笔类型的记录～</p>';
      return;
    }
    box.innerHTML = recs.map(function (r) {
      const isIn = r.type === 'in';
      return '<div class="ledger-row" data-id="' + r.id + '">' +
        '<div class="ledger-emoji">' + (EMOJI[r.category] || (isIn ? '💝' : '✨')) + '</div>' +
        '<div class="ledger-main">' +
        '<div class="ledger-cat">' + (isIn ? '收入' : '支出') + ' · ' + r.category + '</div>' +
        (r.note ? '<div class="ledger-note">' + esc(r.note) + '</div>' : '') +
        '</div>' +
        '<div class="ledger-date">' + r.date + '</div>' +
        '<div class="ledger-amt ' + (isIn ? 'in' : 'out') + '">' + (isIn ? '+' : '-') + fmtMoney(r.amount) + '</div>' +
        '<button class="mini-btn" data-ledger-del="' + r.id + '" title="删除">🗑️</button>' +
        '</div>';
    }).join('');
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function deleteRecord(id) {
    const r = records().find(function (x) {
      return x.id === id;
    });
    const ok = await askConfirm('删除这笔记录？', r ? (r.type === 'in' ? '+' : '-') + fmtMoney(r.amount) + ' · ' + r.category : '');
    if (!ok) return;
    save(records().filter(function (x) {
      return x.id !== id;
    }));
    refresh();
    toast('已删除');
  }

  function exportBackup() {
    const data = { app: '梦幻暖暖小账本', version: 1, exportedAt: new Date().toISOString(), records: records() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '暖暖小账本-' + currentMonth() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 300);
    toast('备份已导出 📤');
  }

  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(reader.result);
        const list = Array.isArray(data) ? data : (data.records || []);
        if (!list.length) {
          toast('备份里没有记录哦', 'warn');
          return;
        }
        const valid = list.filter(function (r) {
          return r && typeof r.amount === 'number' && (r.type === 'in' || r.type === 'out') && r.date;
        }).map(function (r) {
          return {
            id: r.id || Store.uid(),
            type: r.type,
            category: r.category || '其他',
            amount: Math.round(r.amount * 100) / 100,
            date: r.date,
            note: r.note || '',
            ts: r.ts || Date.now()
          };
        });
        const merged = [];
        const seen = {};
        valid.concat(records()).forEach(function (r) {
          if (seen[r.id]) return;
          seen[r.id] = true;
          merged.push(r);
        });
        save(merged);
        refresh();
        toast('导入成功，共 ' + valid.length + ' 条 ✨');
      } catch (e) {
        toast('备份文件格式不对哦', 'warn');
      }
    };
    reader.readAsText(file);
  }

  async function clearAll() {
    const ok = await askConfirm('清空账本？', '所有收支记录都会被删除，建议先导出备份。');
    if (!ok) return;
    save([]);
    refresh();
    toast('账本已清空');
  }

  function refresh() {
    renderSummary();
    renderChart();
    renderList();
  }

  function init() {
    const typeToggle = document.querySelector('.type-toggle');
    if (typeToggle) {
      typeToggle.addEventListener('click', function (e) {
        const btn = e.target.closest('.type-btn');
        if (!btn) return;
        typeToggle.querySelectorAll('.type-btn').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        fillCategorySelect(btn.dataset.type);
      });
    }

    const add = $('#ledgerAdd');
    if (add) {
      add.addEventListener('click', function () {
        const active = document.querySelector('.type-toggle .type-btn.active');
        const type = active ? active.dataset.type : 'out';
        fillCategorySelect(type);
        addRecord();
      });
    }

    const month = $('#ledgerMonth');
    if (month) {
      month.value = currentMonth();
      month.addEventListener('change', refresh);
    }
    const filter = $('#ledgerFilterType');
    if (filter) filter.addEventListener('change', refresh);

    const amount = $('#ledgerAmount');
    if (amount) {
      amount.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          const active = document.querySelector('.type-toggle .type-btn.active');
          fillCategorySelect(active ? active.dataset.type : 'out');
          addRecord();
        }
      });
    }

    const date = $('#ledgerDate');
    if (date && !date.value) {
      const d = new Date();
      date.value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    const exp = $('#ledgerExport');
    if (exp) exp.addEventListener('click', exportBackup);
    const impBtn = $('#ledgerImportBtn');
    const imp = $('#ledgerImport');
    if (impBtn && imp) {
      impBtn.addEventListener('click', function () {
        imp.click();
      });
      imp.addEventListener('change', function () {
        if (imp.files && imp.files[0]) importBackup(imp.files[0]);
        imp.value = '';
      });
    }
    const clear = $('#ledgerClear');
    if (clear) clear.addEventListener('click', clearAll);

    document.addEventListener('click', function (e) {
      const del = e.target.closest('[data-ledger-del]');
      if (del) deleteRecord(del.dataset.ledgerDel);
    });

    fillCategorySelect('out');
    refresh();
  }

  window.LedgerPage = {
    init: init,
    refresh: refresh,
    records: records,
    summary: summary
  };
})();
