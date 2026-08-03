/* 星图册：上传图片（本机 localStorage / 共创服务器），大图预览，点赞与删除 */
(function () {
  'use strict';

  const $ = function (s) {
    return document.querySelector(s);
  };

  const ALBUM_KEY = 'nikki.album.items';
  const OLD_META_KEY = 'nikki.album.meta';
  const MAX_LOCAL = 12;

  let items = [];
  let mode = 'local';
  let lightboxIndex = -1;

  function localItems() {
    const list = Store.ls(ALBUM_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveLocalItems(list) {
    return Store.setLs(ALBUM_KEY, list);
  }

  /* 把旧版 IndexedDB 里的图尽量搬过来（失败也不影响新上传） */
  async function migrateIfNeeded() {
    if (Store.ls(ALBUM_KEY, null) !== null) return;
    const oldMeta = Store.ls(OLD_META_KEY, null);
    if (!Array.isArray(oldMeta) || !oldMeta.length) return;
    const list = [];
    for (let i = 0; i < oldMeta.length; i++) {
      const m = oldMeta[i];
      try {
        const src = await Store.idbGet('album', m.id);
        if (src) list.push(Object.assign({}, m, { src: src }));
      } catch (e) {
        /* 跳过旧数据 */
      }
    }
    if (list.length) saveLocalItems(list);
    Store.removeLs(OLD_META_KEY);
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  async function compressImage(file) {
    if (file.type === 'image/gif') {
      return readAsDataURL(file);
    }
    const original = await readAsDataURL(file);
    if (file.size < 250 * 1024) {
      return original;
    }
    try {
      const img = await loadImage(original);
      const maxDim = 1400;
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

  function updateModeBanner() {
    const banner = $('#albumMode');
    if (!banner) return;
    if (mode === 'shared') {
      banner.innerHTML = '✨ <b>共创模式</b>：已连接小服务器，大家上传的图片、点赞都会同步共享。';
    } else {
      banner.innerHTML = '💗 <b>本机模式</b>：图片保存在当前浏览器（最多约 ' + MAX_LOCAL + ' 张，满了先传先得）。想让大家一起传？运行 <code>node server.js</code> 开启共创模式（详见 README）。';
    }
  }

  async function refresh() {
    const shared = await Shared.detect();
    if (shared) {
      mode = 'shared';
      try {
        items = await Shared.getAlbum();
      } catch (e) {
        items = [];
      }
    } else {
      mode = 'local';
      items = localItems();
    }
    updateModeBanner();
    renderGrid();
    refreshHomePreviews();
  }

  function renderGrid() {
    const grid = $('#albumGrid');
    if (!grid) return;
    if (!items.length) {
      grid.innerHTML = '<p class="empty">还没有图片，来传第一张吧～</p>';
      return;
    }
    const me = Store.ownerId();
    grid.innerHTML = items.map(function (it, i) {
      const canDel = mode === 'shared' ? (it.owner === me) : true;
      return '<div class="album-card" data-index="' + i + '">' +
        '<div class="album-thumb" data-open="' + i + '"><img src="' + esc(it.src || it.url) + '" alt="' + esc(it.title) + '"/></div>' +
        '<div class="album-info">' +
        '<div class="album-title" title="' + esc(it.title) + '">' + esc(it.title || '梦幻瞬间') + '</div>' +
        '<div class="album-meta">👤 ' + esc(it.uploader || '暖暖旅人') + ' · ' + Store.fmtDate(it.date) + '</div>' +
        '<div class="album-actions">' +
        '<button class="mini-btn" data-like="' + i + '">❤️ ' + (it.likes || 0) + '</button>' +
        (canDel ? '<button class="mini-btn" data-delalbum="' + i + '" title="删除">🗑️</button>' : '') +
        '</div></div></div>';
    }).join('');
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const titleInput = $('#albumTitle');
    const uploaderInput = $('#albumUploader');
    const title = (titleInput && titleInput.value.trim()) || '梦幻瞬间';
    const uploader = (uploaderInput && uploaderInput.value.trim()) || '暖暖旅人';
    const owner = Store.ownerId();
    const shared = await Shared.detect();
    let okCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type || file.type.indexOf('image/') !== 0) {
        toast('「' + file.name + '」不是图片哦', 'warn');
        continue;
      }
      let dataUrl;
      try {
        dataUrl = await compressImage(file);
      } catch (e) {
        toast('处理「' + file.name + '」时出错了', 'warn');
        continue;
      }
      try {
        if (shared) {
          await Shared.addAlbum({
            title: title,
            uploader: uploader,
            dataUrl: dataUrl,
            mime: file.type,
            owner: owner
          });
        } else {
          const list = localItems();
          if (list.length >= MAX_LOCAL) {
            toast('本机最多存 ' + MAX_LOCAL + ' 张，请先删除一些，或运行 node server.js 开启共创模式', 'warn');
            continue;
          }
          const rec = {
            id: Store.uid(),
            title: title,
            uploader: uploader,
            date: new Date().toISOString(),
            likes: 0,
            owner: owner,
            mime: file.type,
            src: dataUrl
          };
          list.unshift(rec);
          const ok = saveLocalItems(list);
          if (!ok) {
            toast('保存失败：浏览器存储空间不足，请换小一点的图片', 'warn');
            continue;
          }
        }
        okCount++;
      } catch (e) {
        toast('上传「' + file.name + '」失败：' + e.message, 'warn');
      }
    }
    if (okCount > 0) {
      if (shared) {
        await refresh();
      } else {
        mode = 'local';
        items = localItems();
        renderGrid();
        refreshHomePreviews();
      }
      toast('上传成功 ' + okCount + ' 张 ✨');
    }
    if (titleInput) titleInput.value = '';
  }

  async function likeItem(index) {
    const it = items[index];
    if (!it) return;
    if (mode === 'shared') {
      try {
        await Shared.likeAlbum(it.id);
        it.likes = (it.likes || 0) + 1;
        renderGrid();
      } catch (e) {
        toast('点赞失败：' + e.message, 'warn');
      }
    } else {
      const list = localItems();
      const m = list.find(function (x) {
        return x.id === it.id;
      });
      if (m) {
        m.likes = (m.likes || 0) + 1;
        saveLocalItems(list);
        it.likes = m.likes;
        renderGrid();
      }
    }
  }

  async function deleteItem(index) {
    const it = items[index];
    if (!it) return;
    const ok = await askConfirm('删除这张图片？', '「' + (it.title || '梦幻瞬间') + '」会被移出图册。');
    if (!ok) return;
    if (mode === 'shared') {
      try {
        await Shared.deleteAlbum(it.id, Store.ownerId());
      } catch (e) {
        toast('删除失败：' + e.message, 'warn');
        return;
      }
    } else {
      saveLocalItems(localItems().filter(function (x) {
        return x.id !== it.id;
      }));
    }
    items.splice(index, 1);
    renderGrid();
    toast('已删除');
  }

  function openLightbox(index) {
    if (!items.length) return;
    lightboxIndex = ((index % items.length) + items.length) % items.length;
    const it = items[lightboxIndex];
    const lb = $('#lightbox');
    const img = $('#lbImg');
    img.src = it.src || it.url || '';
    $('#lbTitle').textContent = it.title || '梦幻瞬间';
    $('#lbMeta').textContent = '👤 ' + (it.uploader || '暖暖旅人') + ' · ' + Store.fmtDate(it.date) + ' · ❤️ ' + (it.likes || 0);
    const dl = $('#lbDownload');
    dl.href = img.src;
    dl.download = (it.title || 'nikki-photo') + '.jpg';
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    $('#lightbox').hidden = true;
    document.body.style.overflow = '';
  }

  function refreshHomePreviews() {
    const box = $('#homeAlbumPreview');
    if (!box) return;
    if (!items.length) {
      box.innerHTML = '<p class="empty">还没有美图～</p>';
      return;
    }
    const it = items[0];
    box.innerHTML = '<div class="latest-photo">' +
      '<div class="latest-photo-frame">' +
      '<img src="' + esc(it.src || it.url) + '" alt="' + esc(it.title || '梦幻瞬间') + '"/>' +
      '<span class="latest-badge">最新</span>' +
      '</div>' +
      '<div class="latest-photo-title" title="' + esc(it.title || '梦幻瞬间') + '">' + esc(it.title || '梦幻瞬间') + '</div>' +
      '</div>';
  }

  function bindEvents() {
    const drop = $('#albumDrop');
    const fileInput = $('#albumFiles');
    if (drop && fileInput) {
      drop.addEventListener('click', function () {
        fileInput.click();
      });
      drop.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInput.click();
        }
      });
      drop.addEventListener('dragover', function (e) {
        e.preventDefault();
        drop.classList.add('drag');
      });
      drop.addEventListener('dragleave', function () {
        drop.classList.remove('drag');
      });
      drop.addEventListener('drop', function (e) {
        e.preventDefault();
        drop.classList.remove('drag');
        handleFiles(e.dataTransfer.files);
      });
      fileInput.addEventListener('change', function () {
        handleFiles(fileInput.files);
        fileInput.value = '';
      });
    }

    const grid = $('#albumGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        const open = e.target.closest('[data-open]');
        if (open) {
          openLightbox(parseInt(open.dataset.open, 10));
          return;
        }
        const like = e.target.closest('[data-like]');
        if (like) {
          likeItem(parseInt(like.dataset.like, 10));
          return;
        }
        const del = e.target.closest('[data-delalbum]');
        if (del) {
          deleteItem(parseInt(del.dataset.delalbum, 10));
        }
      });
    }

    const lb = $('#lightbox');
    const lbClose = $('#lbClose');
    const lbPrev = $('#lbPrev');
    const lbNext = $('#lbNext');
    if (lb && lbClose && lbPrev && lbNext) {
      lbClose.addEventListener('click', closeLightbox);
      lb.addEventListener('click', function (e) {
        if (e.target === lb) closeLightbox();
      });
      lbPrev.addEventListener('click', function () {
        openLightbox(lightboxIndex - 1);
      });
      lbNext.addEventListener('click', function () {
        openLightbox(lightboxIndex + 1);
      });
      document.addEventListener('keydown', function (e) {
        if (lb.hidden) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') openLightbox(lightboxIndex - 1);
        if (e.key === 'ArrowRight') openLightbox(lightboxIndex + 1);
      });
    }
  }

  function init() {
    bindEvents();
    migrateIfNeeded().then(function () {
      refresh();
    });
  }

  window.AlbumPage = {
    init: init,
    refresh: refresh,
    handleFiles: handleFiles,
    refreshHomePreviews: refreshHomePreviews
  };
})();
