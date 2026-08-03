/* 暖暖留言板：本机 / 共创模式，支持点赞与删除自己的留言 */
(function () {
  'use strict';

  const $ = function (s) {
    return document.querySelector(s);
  };

  const KEY = 'nikki.messages';
  const MOODS = ['💖', '😊', '🥰', '😆', '😢', '✨', '💤', '🌙', '🎀', '🐱'];
  const NICK_COLORS = ['#ff7bac', '#a78bfa', '#5ec88a', '#ffb066', '#6fc2ff', '#f76aa2', '#7c5cd6', '#e59346'];

  let items = [];
  let mode = 'local';

  function localItems() {
    return Store.ls(KEY, []);
  }

  function saveLocal(list) {
    Store.setLs(KEY, list);
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function nickColor(name) {
    let h = 0;
    const s = String(name || '暖');
    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return NICK_COLORS[h % NICK_COLORS.length];
  }

  function fillMoodSelect() {
    const sel = $('#msgMood');
    if (!sel || sel.children.length) return;
    sel.innerHTML = MOODS.map(function (m) {
      return '<option value="' + m + '">' + m + '</option>';
    }).join('');
    sel.value = '💖';
  }

  function addMessage() {
    const nick = ($('#msgNick').value || '').trim() || '暖暖旅人';
    const text = ($('#msgText').value || '').trim();
    if (!text) {
      toast('写点什么再发送吧～', 'warn');
      return;
    }
    if (text.length > 300) {
      toast('留言太长啦，最多 300 字', 'warn');
      return;
    }
    const mood = $('#msgMood').value || '💖';
    const rec = {
      id: Store.uid(),
      nickname: nick.slice(0, 16),
      mood: mood,
      text: text,
      date: new Date().toISOString(),
      likes: 0,
      owner: Store.ownerId()
    };

    Shared.detect().then(function (shared) {
      if (shared) {
        mode = 'shared';
        return Shared.addMessage(rec).then(function () {
          return Shared.getMessages();
        });
      }
      mode = 'local';
      const list = localItems();
      list.unshift(rec);
      saveLocal(list);
      return list;
    }).then(function (list) {
      items = list;
      render();
      refreshHomePreview();
      $('#msgText').value = '';
      $('#msgCount').textContent = '0';
      toast('留言发送成功 💌');
    }).catch(function (e) {
      toast('发送失败：' + e.message, 'warn');
    });
  }

  function render() {
    const box = $('#msgList');
    if (!box) return;
    if (!items.length) {
      box.innerHTML = '<p class="empty">还没有留言，来说第一句吧～</p>';
      return;
    }
    const me = Store.ownerId();
    box.innerHTML = items.map(function (m, i) {
      const canDel = mode === 'shared' ? m.owner === me : true;
      return '<div class="msg-item" data-index="' + i + '">' +
        '<div class="msg-avatar" style="background:' + nickColor(m.nickname) + '">' + esc((m.nickname || '暖').slice(0, 1)) + '</div>' +
        '<div class="msg-body">' +
        '<div class="msg-head">' +
        '<span class="msg-nick" style="color:' + nickColor(m.nickname) + '">' + esc(m.nickname || '暖暖旅人') + '</span>' +
        '<span class="msg-mood">' + (m.mood || '💖') + '</span>' +
        '<span class="msg-time">' + Store.fmtDateTime(m.date) + '</span>' +
        '</div>' +
        '<div class="msg-text">' + esc(m.text) + '</div>' +
        '</div>' +
        '<div class="msg-actions">' +
        '<button class="mini-btn" data-msg-like="' + i + '">❤️ ' + (m.likes || 0) + '</button>' +
        (canDel ? '<button class="mini-btn" data-msg-del="' + i + '" title="删除">🗑️</button>' : '') +
        '</div></div>';
    }).join('');
  }

  async function likeMessage(index) {
    const m = items[index];
    if (!m) return;
    if (mode === 'shared') {
      try {
        await Shared.likeMessage(m.id);
        m.likes = (m.likes || 0) + 1;
        render();
      } catch (e) {
        toast('点赞失败：' + e.message, 'warn');
      }
    } else {
      const list = localItems();
      const found = list.find(function (x) {
        return x.id === m.id;
      });
      if (found) {
        found.likes = (found.likes || 0) + 1;
        saveLocal(list);
        m.likes = found.likes;
        render();
      }
    }
  }

  async function deleteMessage(index) {
    const m = items[index];
    if (!m) return;
    const ok = await askConfirm('删除这条留言？', '这条留言会被移除。');
    if (!ok) return;
    if (mode === 'shared') {
      try {
        await Shared.deleteMessage(m.id, Store.ownerId());
      } catch (e) {
        toast('删除失败：' + e.message, 'warn');
        return;
      }
    } else {
      saveLocal(localItems().filter(function (x) {
        return x.id !== m.id;
      }));
    }
    items.splice(index, 1);
    render();
    refreshHomePreview();
    toast('已删除');
  }

  function refreshHomePreview() {
    const box = $('#homeMsgPreview');
    if (!box) return;
    if (!items.length) {
      box.innerHTML = '<li class="empty">还没有留言～</li>';
      return;
    }
    box.innerHTML = items.slice(0, 3).map(function (m) {
      const txt = (m.text || '').length > 26 ? (m.text.slice(0, 26) + '…') : m.text;
      return '<li><b>' + esc(m.nickname || '暖暖旅人') + '</b> ' + (m.mood || '') + '：' + esc(txt) +
        '<div class="p-time">' + Store.fmtDateTime(m.date) + '</div></li>';
    }).join('');
  }

  async function refresh() {
    fillMoodSelect();
    const shared = await Shared.detect();
    if (shared) {
      mode = 'shared';
      try {
        items = await Shared.getMessages();
      } catch (e) {
        items = [];
      }
    } else {
      mode = 'local';
      items = localItems();
    }
    render();
    refreshHomePreview();
  }

  function bindEvents() {
    const send = $('#msgSend');
    if (send) send.addEventListener('click', addMessage);
    const text = $('#msgText');
    if (text) {
      text.addEventListener('input', function () {
        $('#msgCount').textContent = text.value.length;
      });
      text.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addMessage();
      });
    }
    const list = $('#msgList');
    if (list) {
      list.addEventListener('click', function (e) {
        const like = e.target.closest('[data-msg-like]');
        if (like) {
          likeMessage(parseInt(like.dataset.msgLike, 10));
          return;
        }
        const del = e.target.closest('[data-msg-del]');
        if (del) deleteMessage(parseInt(del.dataset.msgDel, 10));
      });
    }
  }

  function init() {
    bindEvents();
    refresh();
  }

  window.MessagesPage = {
    init: init,
    refresh: refresh,
    refreshHomePreview: refreshHomePreview
  };
})();
