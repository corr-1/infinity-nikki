/* 共享模式：当检测到配套小服务器运行时，图册与留言板使用服务器数据，实现多人共创 */
(function () {
  'use strict';

  let active = false;
  let checked = false;

  function detect() {
    if (checked) return Promise.resolve(active);
    checked = true;
    const ctrl = new AbortController();
    const timer = setTimeout(function () {
      ctrl.abort();
    }, 2500);
    return fetch('api/health', { cache: 'no-store', signal: ctrl.signal })
      .then(function (res) {
        active = res.ok;
        return active;
      })
      .catch(function () {
        active = false;
        return false;
      })
      .finally(function () {
        clearTimeout(timer);
      });
  }

  function api(url, options) {
    const opts = options || {};
    opts.headers = Object.assign({}, opts.headers);
    if (opts.body && typeof opts.body === 'string') {
      opts.headers['Content-Type'] = 'application/json; charset=utf-8';
    }
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () {
        return {};
      }).then(function (data) {
        if (!res.ok) {
          const err = new Error((data && data.error) || ('请求失败 ' + res.status));
          throw err;
        }
        return data;
      });
    });
  }

  window.Shared = {
    detect: detect,
    isActive: function () {
      return active;
    },
    getAlbum: function () {
      return api('api/album');
    },
    addAlbum: function (payload) {
      return api('api/album', { method: 'POST', body: JSON.stringify(payload) });
    },
    deleteAlbum: function (id, owner) {
      return api('api/album/' + encodeURIComponent(id), {
        method: 'DELETE',
        body: JSON.stringify({ id: id, owner: owner })
      });
    },
    likeAlbum: function (id) {
      return api('api/album/like', { method: 'POST', body: JSON.stringify({ id: id }) });
    },
    getMessages: function () {
      return api('api/messages');
    },
    addMessage: function (payload) {
      return api('api/messages', { method: 'POST', body: JSON.stringify(payload) });
    },
    likeMessage: function (id) {
      return api('api/messages/like', { method: 'POST', body: JSON.stringify({ id: id }) });
    },
    deleteMessage: function (id, owner) {
      return api('api/messages/' + encodeURIComponent(id), {
        method: 'DELETE',
        body: JSON.stringify({ id: id, owner: owner })
      });
    }
  };
})();
