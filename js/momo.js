/* 大喵换装：PDF 原图造型 + 支持上传自己的大喵图（保存在浏览器本地） */
(function () {
  'use strict';

  const $ = function (s) {
    return document.querySelector(s);
  };

  const LOOK_KEY = 'nikki.momo.look';
  const FAV_KEY = 'nikki.momo.favorites';
  const CUSTOM_KEY = 'nikki.momo.customs';
  const MAX_CUSTOM = 4;

  /* 从《大喵.pdf》抠出的透明背景大喵 */
  const LOOKS = [
    { id: '1', src: 'images/momo-1.png', name: '金斗篷大喵' },
    { id: '2', src: 'images/momo-2.png', name: '蜜金斗篷大喵' }
  ];

  let customLooks = [];
  let current = loadLook();
  let favorites = loadFavorites();

  function loadLook() {
    const n = Store.ls(LOOK_KEY, 1);
    const s = String(n);
    return LOOKS.some(function (l) {
      return l.id === s;
    }) ? s : '1';
  }

  function loadFavorites() {
    const list = Store.ls(FAV_KEY, []);
    return Array.isArray(list) ? list.map(String) : [];
  }

  function loadCustomLooks() {
    const list = Store.ls(CUSTOM_KEY, []);
    customLooks = Array.isArray(list) ? list.filter(function (l) {
      return l && l.id && l.src;
    }) : [];
    const valid = new Set(allLooks().map(function (l) {
      return l.id;
    }));
    favorites = favorites.filter(function (id) {
      return valid.has(id);
    });
    save();
  }

  function allLooks() {
    return LOOKS.concat(customLooks);
  }

  function lookById(id) {
    return allLooks().find(function (l) {
      return l.id === id;
    });
  }

  function save() {
    Store.setLs(LOOK_KEY, current);
    Store.setLs(FAV_KEY, favorites);
  }

  function saveCustom() {
    return Store.setLs(CUSTOM_KEY, customLooks);
  }

  function paint() {
    let look = lookById(current);
    if (!look) {
      current = LOOKS[0].id;
      look = LOOKS[0];
      save();
    }
    const img = $('#momoRealImg');
    if (img) {
      img.src = look.src;
      if (img.decode) {
        img.decode().catch(function () {
          /* 解码失败不影响展示 */
        });
      }
    }
    const home = $('#homeMomo');
    if (home) home.src = look.src;
    const name = $('#momoOutfitName');
    if (name) name.textContent = look.name;
    renderThumbs();
    renderFavorites();
    const favBtn = $('#momoFav');
    if (favBtn) {
      favBtn.textContent = favorites.indexOf(current) > -1 ? '💔 取消收藏' : '💗 收藏这套';
    }
    // 确保新缩略图立即可见
    requestAnimationFrame(function () {
      const active = document.querySelector('.look-thumb.active');
      if (active) {
        active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      }
    });
  }

  function renderThumbs() {
    const box = $('#lookThumbs');
    if (!box) return;
    const items = allLooks();
    box.innerHTML = items.map(function (l) {
      const isCustom = customLooks.some(function (c) {
        return c.id === l.id;
      });
      return '<div class="look-thumb-wrap">' +
        '<button class="look-thumb ' + (current === l.id ? 'active' : '') + '" data-look="' + l.id + '">' +
        (isCustom ? '<span class="lt-badge">我的</span>' : '') +
        '<img src="' + l.src + '" alt="' + l.name + '" />' +
        '<div class="lt-name">' + l.name + '</div>' +
        '</button>' +
        (isCustom ? '<button class="mini-btn lt-del" data-delcustom="' + l.id + '" title="删除">🗑️</button>' : '') +
        '</div>';
    }).join('');
    void box.offsetHeight; /* 强制回流，确保新图片立即重绘 */
  }

  function renderFavorites() {
    const box = $('#outfitGallery');
    if (!box) return;
    const favs = favorites.map(lookById).filter(Boolean);
    if (!favs.length) {
      box.innerHTML = '<p class="empty">还没收藏造型，点「💗 收藏这套」把喜欢的原图收进来～</p>';
      return;
    }
    box.innerHTML = favs.map(function (l) {
      const isCustom = customLooks.some(function (c) {
        return c.id === l.id;
      });
      return '<div class="outfit-card" data-id="' + l.id + '">' +
        '<img src="' + l.src + '" alt="' + l.name + '" loading="lazy" />' +
        '<div class="o-name">' + l.name + '</div>' +
        '<div class="o-date">' + (isCustom ? '我上传的大喵' : '《大喵.pdf》原图') + '</div>' +
        '<div class="o-btns">' +
        '<button class="mini-btn" data-apply="' + l.id + '">👗 换上</button>' +
        '<button class="mini-btn" data-del="' + l.id + '">🗑️</button>' +
        '</div></div>';
    }).join('');
  }

  function setLook(id, announce) {
    const l = lookById(id);
    if (!l) return;
    current = l.id;
    save();
    paint();
    if (announce) toast('已换上「' + l.name + '」✨');
  }

  function randomLook() {
    const items = allLooks();
    const pick = items[Math.floor(Math.random() * items.length)];
    setLook(pick.id, true);
  }

  function resetLook() {
    setLook(LOOKS[0].id, true);
  }

  function toggleFavorite() {
    const idx = favorites.indexOf(current);
    if (idx > -1) {
      favorites.splice(idx, 1);
      toast('已取消收藏');
    } else {
      favorites.unshift(current);
      toast('已收藏「' + lookById(current).name + '」💗');
    }
    save();
    paint();
  }

  function removeFavorite(id) {
    favorites = favorites.filter(function (x) {
      return x !== id;
    });
    save();
    renderFavorites();
    toast('已移除');
  }

  function openLook(look) {
    if (look.src.indexOf('data:') === 0) {
      const a = document.createElement('a');
      a.href = look.src;
      a.download = (look.name || 'momo') + '.jpg';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      window.open(look.src, '_blank');
    }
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

  /* 统一压缩：动图保留原样，其余转成 JPEG，避免把超大图片塞进浏览器存储 */
  async function compressImage(file) {
    if (file.type === 'image/gif') {
      return readAsDataURL(file);
    }
    const original = await readAsDataURL(file);
    try {
      const img = await loadImage(original);
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', 0.82);
    } catch (e) {
      return original;
    }
  }

  async function addCustomLook(file) {
    if (!file.type || file.type.indexOf('image/') !== 0) {
      toast('请选择图片文件', 'warn');
      return;
    }
    const btn = $('#momoUploadBtn');
    const oldText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ 处理中…';
    }
    try {
      const dataUrl = await compressImage(file);
      const rec = {
        id: Store.uid(),
        src: dataUrl,
        name: '我的大喵 ' + (customLooks.length + 1),
        date: new Date().toISOString()
      };
      customLooks.unshift(rec);
      while (customLooks.length > MAX_CUSTOM) {
        const old = customLooks.pop();
        favorites = favorites.filter(function (f) {
          return f !== old.id;
        });
      }
      const ok = saveCustom();
      if (!ok) {
        customLooks = customLooks.filter(function (l) {
          return l.id !== rec.id;
        });
        toast('保存失败：浏览器存储空间不足，请换小一点的图片', 'warn');
        return;
      }
      current = rec.id;
      save();
      paint();
      toast('已上传并切换到大喵图 ✨');
    } catch (e) {
      console.error('上传失败', e);
      toast('上传失败：' + e.message, 'warn');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = oldText;
      }
    }
  }

  async function deleteCustomLook(id) {
    const ok = await askConfirm('删除这张上传的大喵图？', '它会从造型列表里移除。');
    if (!ok) return;
    customLooks = customLooks.filter(function (l) {
      return l.id !== id;
    });
    favorites = favorites.filter(function (f) {
      return f !== id;
    });
    saveCustom();
    if (current === id) current = LOOKS[0].id;
    save();
    paint();
    toast('已删除');
  }

  function bindEvents() {
    const stage = $('#momoStage');
    if (stage) {
      stage.addEventListener('click', function () {
        const look = lookById(current);
        if (look) openLook(look);
      });
    }
    document.addEventListener('click', function (e) {
      const thumb = e.target.closest('[data-look]');
      if (thumb) {
        setLook(thumb.dataset.look, true);
        return;
      }
      const delc = e.target.closest('[data-delcustom]');
      if (delc) {
        deleteCustomLook(delc.dataset.delcustom);
        return;
      }
      const apply = e.target.closest('[data-apply]');
      if (apply) {
        setLook(apply.dataset.apply, true);
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        removeFavorite(del.dataset.del);
      }
    });
    const rand = $('#momoRandom');
    if (rand) rand.addEventListener('click', randomLook);
    const reset = $('#momoReset');
    if (reset) reset.addEventListener('click', resetLook);
    const fav = $('#momoFav');
    if (fav) fav.addEventListener('click', toggleFavorite);
    const upBtn = $('#momoUploadBtn');
    const upInput = $('#momoUploadInput');
    if (upBtn && upInput) {
      upBtn.addEventListener('click', function () {
        upInput.click();
      });
      upInput.addEventListener('change', function () {
        if (upInput.files && upInput.files[0]) {
          addCustomLook(upInput.files[0]);
        }
        upInput.value = '';
      });
    }
  }

  function init() {
    bindEvents();
    loadCustomLooks();
    paint();
  }

  function refresh() {
    loadCustomLooks();
    paint();
  }

  window.MomoPage = {
    init: init,
    refresh: refresh,
    LOOKS: LOOKS,
    getCurrent: function () {
      return lookById(current);
    }
  };
})();
