/* 本地存储工具：localStorage + IndexedDB */
(function () {
  'use strict';

  function ls(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function setLs(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('localStorage 写入失败', e);
      return false;
    }
  }

  function removeLs(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      /* 忽略 */
    }
  }

  let dbPromise = null;

  function db() {
    if (!dbPromise) {
      dbPromise = new Promise(function (resolve, reject) {
        let settled = false;
        const timer = setTimeout(function () {
          if (!settled) {
            settled = true;
            reject(new Error('本地存储打开超时，请关闭其他标签页后刷新重试'));
          }
        }, 4000);
        const req = indexedDB.open('nikkiDream', 2);
        req.onupgradeneeded = function () {
          const d = req.result;
          if (!d.objectStoreNames.contains('album')) {
            d.createObjectStore('album');
          }
          if (!d.objectStoreNames.contains('momoCustom')) {
            d.createObjectStore('momoCustom');
          }
        };
        req.onblocked = function () {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(new Error('本地存储被其他页面占用，请关闭旧标签页后刷新重试'));
          }
        };
        req.onsuccess = function () {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(req.result);
          }
        };
        req.onerror = function () {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(req.error);
          }
        };
      });
    }
    return dbPromise;
  }

  function idbPut(storeName, key, value) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        const t = d.transaction(storeName, 'readwrite');
        t.objectStore(storeName).put(value, key);
        t.oncomplete = function () {
          resolve();
        };
        t.onerror = function () {
          reject(t.error);
        };
        t.onabort = function () {
          reject(t.error || new Error('事务中止'));
        };
      });
    });
  }

  function idbGet(storeName, key) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        const t = d.transaction(storeName, 'readonly');
        const req = t.objectStore(storeName).get(key);
        req.onsuccess = function () {
          resolve(req.result);
        };
        req.onerror = function () {
          reject(req.error);
        };
      });
    });
  }

  function idbDelete(storeName, key) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        const t = d.transaction(storeName, 'readwrite');
        t.objectStore(storeName).delete(key);
        t.oncomplete = function () {
          resolve();
        };
        t.onerror = function () {
          reject(t.error);
        };
        t.onabort = function () {
          reject(t.error || new Error('事务中止'));
        };
      });
    });
  }

  function uid() {
    if (window.crypto && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function ownerId() {
    const KEY = 'nikki.owner';
    let id = ls(KEY, null);
    if (!id) {
      id = uid();
      setLs(KEY, id);
    }
    return id;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function fmtDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return fmtDate(iso) + ' ' + hh + ':' + mm;
  }

  window.Store = {
    ls: ls,
    setLs: setLs,
    removeLs: removeLs,
    idbPut: idbPut,
    idbGet: idbGet,
    idbDelete: idbDelete,
    uid: uid,
    ownerId: ownerId,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime
  };
})();
