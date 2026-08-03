/* 梦幻暖暖小站 · 共创服务器
 * 使用 Node.js 内置模块，无第三方依赖。
 * 运行：node server.js  然后访问 http://localhost:8787
 * 端口可通过环境变量 PORT 修改，例如：$env:PORT=9000; node server.js
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const ALBUM_FILE = path.join(DATA_DIR, 'album.json');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
const PORT = Number(process.env.PORT) || 8787;
const MAX_BODY = 40 * 1024 * 1024;

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.map': 'application/json'
};

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on('data', function (c) {
      size += c.length;
      if (size > MAX_BODY) {
        const err = new Error('数据过大');
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', function () {
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function parseBody(req) {
  return readBody(req).then(function (raw) {
    try {
      return JSON.parse(raw || '{}');
    } catch (e) {
      const err = new Error('JSON 格式不正确');
      err.status = 400;
      throw err;
    }
  });
}

function endsWithAny(pathname, suffixes) {
  return suffixes.some(function (s) {
    return pathname === s || pathname.endsWith(s);
  });
}

/* 精确匹配某个 API 路径（允许带尾部，如 /api/messages/xxx） */
function matchesBase(pathname, base) {
  return pathname === base || pathname.startsWith(base + '/');
}

function serveFile(res, filePath) {
  fs.readFile(filePath, function (err, data) {
    if (err) {
      sendJson(res, 404, { error: '文件不存在' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}

function resolveStatic(pathname) {
  let rel = String(pathname).replace(/^\/+/, '');
  if (rel.startsWith('infinity-nikki/')) {
    rel = rel.slice('infinity-nikki/'.length);
  }
  if (!rel) rel = 'index.html';
  if (rel === 'server.js' || rel.startsWith('data/')) {
    return null;
  }
  /* 图册图片存放在 data/uploads，通过 /uploads/xxx 对外访问 */
  if (rel.startsWith('uploads/')) {
    const p = path.normalize(path.join(DATA_DIR, rel));
    const relCheck = path.relative(DATA_DIR, p);
    if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) return null;
    return p;
  }
  const filePath = path.normalize(path.join(ROOT, rel));
  const relCheck = path.relative(ROOT, filePath);
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) return null;
  return filePath;
}

const server = http.createServer(async function (req, res) {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch (e) {
    sendJson(res, 400, { error: '地址无效' });
    return;
  }
  const pathname = decodeURIComponent(url.pathname);
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  try {
    /* ---------- 健康检查 ---------- */
    if (endsWithAny(pathname, ['/api/health'])) {
      sendJson(res, 200, { ok: true, name: '梦幻暖暖小站', time: new Date().toISOString() });
      return;
    }

    /* ---------- 图册 ---------- */
    if (endsWithAny(pathname, ['/api/album/like']) && method === 'POST') {
      const body = await parseBody(req);
      const album = readJson(ALBUM_FILE, []);
      const rec = album.find(function (r) {
        return r.id === body.id;
      });
      if (!rec) {
        sendJson(res, 404, { error: '图片不存在' });
        return;
      }
      rec.likes = (rec.likes || 0) + 1;
      writeJson(ALBUM_FILE, album);
      sendJson(res, 200, { ok: true, likes: rec.likes });
      return;
    }

    if (matchesBase(pathname, '/api/album') && method === 'DELETE') {
      const body = await parseBody(req);
      const album = readJson(ALBUM_FILE, []);
      const idx = album.findIndex(function (r) {
        return r.id === body.id;
      });
      if (idx === -1) {
        sendJson(res, 404, { error: '图片不存在' });
        return;
      }
      const rec = album[idx];
      if (rec.owner && rec.owner !== body.owner) {
        sendJson(res, 403, { error: '只有上传者可以删除' });
        return;
      }
      album.splice(idx, 1);
      writeJson(ALBUM_FILE, album);
      if (rec.url) {
        try {
          fs.unlinkSync(path.join(ROOT, rec.url));
        } catch (e) {
          /* 文件可能已被删除，忽略 */
        }
      }
      sendJson(res, 200, { ok: true });
      return;
    }

    if (endsWithAny(pathname, ['/api/album']) && method === 'GET') {
      sendJson(res, 200, readJson(ALBUM_FILE, []));
      return;
    }

    if (endsWithAny(pathname, ['/api/album']) && method === 'POST') {
      const body = await parseBody(req);
      const dataUrl = String(body.dataUrl || '');
      const m = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
      if (!m) {
        sendJson(res, 400, { error: '图片数据无效' });
        return;
      }
      const mime = m[1];
      const buf = Buffer.from(m[2], 'base64');
      const ext = (mime.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '') || 'jpg';
      const filename = Date.now() + '-' + uid().slice(0, 8) + '.' + ext;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
      const album = readJson(ALBUM_FILE, []);
      const rec = {
        id: uid(),
        title: String(body.title || '梦幻瞬间').slice(0, 60),
        uploader: String(body.uploader || '暖暖旅人').slice(0, 30),
        date: new Date().toISOString(),
        likes: 0,
        owner: String(body.owner || ''),
        mime: mime,
        size: buf.length,
        url: 'uploads/' + filename
      };
      album.unshift(rec);
      writeJson(ALBUM_FILE, album);
      sendJson(res, 200, rec);
      return;
    }

    /* ---------- 留言板 ---------- */
    if (endsWithAny(pathname, ['/api/messages/like']) && method === 'POST') {
      const body = await parseBody(req);
      const list = readJson(MESSAGES_FILE, []);
      const rec = list.find(function (r) {
        return r.id === body.id;
      });
      if (!rec) {
        sendJson(res, 404, { error: '留言不存在' });
        return;
      }
      rec.likes = (rec.likes || 0) + 1;
      writeJson(MESSAGES_FILE, list);
      sendJson(res, 200, { ok: true, likes: rec.likes });
      return;
    }

    if (matchesBase(pathname, '/api/messages') && method === 'DELETE') {
      const body = await parseBody(req);
      const list = readJson(MESSAGES_FILE, []);
      const idx = list.findIndex(function (r) {
        return r.id === body.id;
      });
      if (idx === -1) {
        sendJson(res, 404, { error: '留言不存在' });
        return;
      }
      const rec = list[idx];
      if (rec.owner && rec.owner !== body.owner) {
        sendJson(res, 403, { error: '只有留言者可以删除' });
        return;
      }
      list.splice(idx, 1);
      writeJson(MESSAGES_FILE, list);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (endsWithAny(pathname, ['/api/messages']) && method === 'GET') {
      sendJson(res, 200, readJson(MESSAGES_FILE, []));
      return;
    }

    if (endsWithAny(pathname, ['/api/messages']) && method === 'POST') {
      const body = await parseBody(req);
      const text = String(body.text || '').trim();
      if (!text) {
        sendJson(res, 400, { error: '留言内容不能为空' });
        return;
      }
      const rec = {
        id: uid(),
        nickname: String(body.nickname || '暖暖旅人').slice(0, 16),
        mood: String(body.mood || '💖').slice(0, 4),
        text: text.slice(0, 300),
        date: new Date().toISOString(),
        likes: 0,
        owner: String(body.owner || '')
      };
      const list = readJson(MESSAGES_FILE, []);
      list.unshift(rec);
      writeJson(MESSAGES_FILE, list);
      sendJson(res, 200, rec);
      return;
    }

    /* ---------- 静态文件 ---------- */
    const filePath = resolveStatic(pathname);
    if (!filePath) {
      sendJson(res, 403, { error: '禁止访问' });
      return;
    }
    let stat = null;
    try {
      stat = fs.statSync(filePath);
    } catch (e) {
      stat = null;
    }
    if (stat && stat.isDirectory()) {
      const idx = path.join(filePath, 'index.html');
      if (fs.existsSync(idx)) {
        serveFile(res, idx);
      } else {
        sendJson(res, 404, { error: '目录下没有 index.html' });
      }
      return;
    }
    if (stat && stat.isFile()) {
      serveFile(res, filePath);
      return;
    }
    sendJson(res, 404, { error: '页面不存在' });
  } catch (e) {
    const code = e.status || 500;
    sendJson(res, code, { error: e.message || '服务器内部错误' });
  }
});

server.listen(PORT, function () {
  console.log('梦幻暖暖小站已启动 ✨');
  console.log('  本机访问:  http://localhost:' + PORT);
  const os = require('os');
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach(function (name) {
    (nets[name] || []).forEach(function (net) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log('  局域网访问: http://' + net.address + ':' + PORT + '（同一 Wi-Fi 的伙伴也能共创）');
      }
    });
  });
  console.log('  按 Ctrl+C 停止服务。');
});
