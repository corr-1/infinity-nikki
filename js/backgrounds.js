/* 梦幻背景系统：星空 / 大海 / 花园三大类主题 + 自定义背景上传 */
(function () {
  'use strict';

  const KEY_THEME = 'nikki.bg.theme';
  const KEY_CUSTOM = 'nikki.bg.custom';

  const GROUPS = ['星空', '大海', '花园'];

  const THEMES = [
    /* ---------- 星空 ---------- */
    {
      id: 'star-night', group: '星空', name: '星夜粉金', emoji: '🌌',
      preview: 'linear-gradient(160deg,#151a3b,#3b2359,#6b2f63)',
      chars: ['✦', '✧', '❀', '✿', '★', '·'],
      colors: ['#ffd166', '#ffd9e8', '#ffffff', '#f5b8d6'],
      count: 26, min: 9, max: 21
    },
    {
      id: 'lavender', group: '星空', name: '薰衣草星海', emoji: '💜',
      preview: 'linear-gradient(160deg,#2a1e4e,#4a2f7a,#7c5cd6)',
      chars: ['✦', '✧', '·', '✩'],
      colors: ['#d5bcff', '#ffffff', '#f0e8ff', '#ffd166'],
      count: 30, min: 9, max: 20
    },
    {
      id: 'aurora', group: '星空', name: '紫罗兰极光', emoji: '🎆',
      preview: 'linear-gradient(160deg,#14143a,#2d2a63,#4b2a6b,#7a3f7a)',
      chars: ['✦', '✧', '✩', '·', '❀'],
      colors: ['#8affd1', '#ff9ec4', '#d5bcff', '#ffffff', '#ffd166'],
      count: 32, min: 9, max: 22
    },
    {
      id: 'galaxy', group: '星空', name: '深蓝银河', emoji: '🌠',
      preview: 'linear-gradient(160deg,#0a0f2e,#16255e,#2f3a8f)',
      chars: ['✦', '✧', '·', '✩', '★'],
      colors: ['#9cc4ff', '#ffffff', '#e6f1ff', '#ffd166'],
      count: 34, min: 9, max: 22
    },
    /* ---------- 大海 ---------- */
    {
      id: 'mint', group: '大海', name: '薄荷海岸', emoji: '🌊',
      preview: 'linear-gradient(160deg,#0e2f3d,#1c4a5a,#2e6b63)',
      chars: ['✦', '✧', '·', '❄'],
      colors: ['#9be8d8', '#d9fff5', '#ffd166', '#7dd3fc'],
      count: 26, min: 9, max: 20
    },
    {
      id: 'ocean', group: '大海', name: '蔚蓝浅海', emoji: '🏖️',
      preview: 'linear-gradient(160deg,#0d5a78,#2a9db0,#8fd9d4)',
      chars: ['✦', '·', '✧', '❀'],
      colors: ['#d9fff5', '#ffffff', '#ffd166', '#9be8d8'],
      count: 28, min: 10, max: 21
    },
    {
      id: 'ocean-night', group: '大海', name: '深海星辰', emoji: '🐬',
      preview: 'linear-gradient(160deg,#051a33,#0d2f55,#12406b)',
      chars: ['✦', '✧', '·', '✩'],
      colors: ['#7df1e0', '#bfe9ff', '#ffffff', '#ffd166'],
      count: 32, min: 9, max: 21
    },
    /* ---------- 花园 ---------- */
    {
      id: 'sakura', group: '花园', name: '樱花梦境', emoji: '🌸',
      preview: 'linear-gradient(160deg,#ffe9f3,#ffcfe4,#f3ddff)',
      chars: ['🌸', '❀', '✿', '❁', '·', '✦'],
      colors: ['#ff8ab8', '#ffffff', '#ffd9e8', '#f76aa2'],
      count: 34, min: 10, max: 22
    },
    {
      id: 'garden-rose', group: '花园', name: '蔷薇花园', emoji: '🌹',
      preview: 'linear-gradient(160deg,#fdeef4,#f6c6dd,#dfa3c8)',
      chars: ['🌹', '❀', '✿', '·', '✦'],
      colors: ['#ff7fae', '#ffffff', '#ffd9e8', '#ffd166'],
      count: 32, min: 10, max: 22
    },
    {
      id: 'garden-meadow', group: '花园', name: '晨曦花海', emoji: '🌼',
      preview: 'linear-gradient(160deg,#fff6e3,#ffe3b3,#e2f2c9)',
      chars: ['🌼', '❀', '✿', '·', '✦'],
      colors: ['#ffd166', '#ffffff', '#ffe9b8', '#9ec98a'],
      count: 30, min: 10, max: 21
    }
  ];

  let current = Store.ls(KEY_THEME, 'star-night');
  let custom = Store.ls(KEY_CUSTOM, null);

  function themeById(id) {
    return THEMES.find(function (t) {
      return t.id === id;
    });
  }

  function clearSparkles() {
    const field = document.getElementById('sparkles');
    if (field) field.innerHTML = '';
  }

  function makeSparkles(cfg) {
    const field = document.getElementById('sparkles');
    if (!field) return;
    for (let i = 0; i < cfg.count; i++) {
      const s = document.createElement('span');
      s.className = 'sparkle';
      s.textContent = cfg.chars[i % cfg.chars.length];
      s.style.left = (Math.random() * 100) + '%';
      s.style.top = (Math.random() * 100) + '%';
      const size = cfg.min + Math.random() * (cfg.max - cfg.min);
      s.style.fontSize = size + 'px';
      s.style.color = cfg.colors[i % cfg.colors.length];
      s.style.setProperty('--d', (2.4 + Math.random() * 3.2) + 's');
      s.style.setProperty('--dl', (Math.random() * 4) + 's');
      field.appendChild(s);
    }
  }

  function applyBody() {
    document.body.dataset.theme = current;
    const layer = document.getElementById('customBgLayer');
    if (layer) {
      if (custom) {
        layer.style.backgroundImage = 'url("' + custom + '")';
        layer.style.display = 'block';
      } else {
        layer.style.backgroundImage = '';
        layer.style.display = 'none';
      }
    }
    clearSparkles();
    const theme = themeById(current) || THEMES[0];
    makeSparkles(theme);
    renderPanel();
  }

  function setTheme(id) {
    if (!themeById(id)) return;
    current = id;
    Store.setLs(KEY_THEME, id);
    applyBody();
  }

  function renderPanel() {
    const box = document.getElementById('bgThemes');
    if (!box) return;
    box.innerHTML = GROUPS.map(function (g) {
      const items = THEMES.filter(function (t) {
        return t.group === g;
      });
      return '<div class="bg-group">' +
        '<div class="bg-group-name">' + g + '</div>' +
        '<div class="bg-themes">' +
        items.map(function (t) {
          return '<button class="bg-theme-btn ' + (current === t.id ? 'active' : '') + '" data-theme="' + t.id + '">' +
            '<div class="bg-prev" style="background:' + t.preview + '">' + t.emoji + '</div>' +
            '<div class="bg-name">' + t.name + '</div>' +
            '</button>';
        }).join('') +
        '</div></div>';
    }).join('');
  }

  function readAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () {
        resolve(r.result);
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  async function compressBg(file) {
    const original = await readAsDataURL(file);
    try {
      const img = await loadImage(original);
      const maxDim = 1920;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', 0.85);
    } catch (e) {
      return original;
    }
  }

  async function uploadBg(file) {
    if (!file.type || file.type.indexOf('image/') !== 0) {
      toast('请选择图片文件', 'warn');
      return;
    }
    try {
      const dataUrl = await compressBg(file);
      custom = dataUrl;
      Store.setLs(KEY_CUSTOM, dataUrl);
      applyBody();
      toast('背景已换成你的图片 ✨');
    } catch (e) {
      toast('背景处理失败：' + e.message, 'warn');
    }
  }

  function resetCustom() {
    custom = null;
    Store.removeLs(KEY_CUSTOM);
    applyBody();
    toast('已恢复主题背景');
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-theme]');
      if (btn) {
        setTheme(btn.dataset.theme);
        const t = themeById(btn.dataset.theme);
        toast('已切换背景：' + (t ? t.name : ''));
      }
    });
    const uploadBtn = document.getElementById('bgUploadBtn');
    const uploadInput = document.getElementById('bgUploadInput');
    if (uploadBtn && uploadInput) {
      uploadBtn.addEventListener('click', function () {
        uploadInput.click();
      });
      uploadInput.addEventListener('change', function () {
        if (uploadInput.files && uploadInput.files[0]) {
          uploadBg(uploadInput.files[0]);
        }
        uploadInput.value = '';
      });
    }
    const resetBtn = document.getElementById('bgResetBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetCustom);
  }

  function init() {
    bindEvents();
    applyBody();
  }

  window.Backgrounds = {
    init: init,
    setTheme: setTheme,
    THEMES: THEMES,
    GROUPS: GROUPS
  };
})();
