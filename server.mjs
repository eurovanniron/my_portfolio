/**
 * Production & Local Node.js Server for Render (onrender.com), VPS, and Localhost
 * Run: node server.mjs
 * Binds 0.0.0.0:$PORT (Render standard) with /healthz, /admin, /api/*, and security headers.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

// Load .env.local or .env in local dev (without external deps)
if (process.env.RENDER !== 'true' && process.env.VERCEL !== '1') {
    for (const envName of ['.env.local', '.env']) {
        const envPath = path.join(__dirname, envName);
        if (!fs.existsSync(envPath)) continue;
        const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq === -1) continue;
            const k = trimmed.slice(0, eq).trim();
            const v = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
            if (k && !(k in process.env)) process.env[k] = v;
        }
    }
}

// Persistent Disk (Render DATA_DIR) or Local Dev (.data/) Adapter
const DATA_DIR = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(__dirname, '.data');
const STORE_FILE = path.join(DATA_DIR, 'portfolio-store.json');

function readStoreFile() {
    try {
        if (!fs.existsSync(STORE_FILE)) return {};
        return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) || {};
    } catch {
        return {};
    }
}

function writeStoreFile(obj) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(obj, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
}

globalThis.__LOCAL_CMS_ADAPTER__ = {
    isPersistentDisk: Boolean(process.env.DATA_DIR),
    dataDir: DATA_DIR,
    get(key) {
        const store = readStoreFile();
        const entry = store[key];
        if (!entry) return null;
        if (entry.exp && Date.now() > entry.exp) {
            delete store[key];
            writeStoreFile(store);
            return null;
        }
        return entry.val;
    },
    set(key, val, ttlSeconds = null) {
        const store = readStoreFile();
        store[key] = {
            val,
            exp: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null
        };
        writeStoreFile(store);
    },
    del(key) {
        const store = readStoreFile();
        if (key in store) {
            delete store[key];
            writeStoreFile(store);
        }
    },
    incr(key, ttlSeconds) {
        const store = readStoreFile();
        const existing = store[key];
        const valid = existing && (!existing.exp || Date.now() <= existing.exp);
        const nextVal = valid ? Number(existing.val || 0) + 1 : 1;
        store[key] = {
            val: nextVal,
            exp: valid ? existing.exp : Date.now() + ttlSeconds * 1000
        };
        writeStoreFile(store);
        return nextVal;
    }
};

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.pdf': 'application/pdf',
    '.ico': 'image/x-icon'
};

const API_ROUTES = {
    '/api/portfolio': path.join(__dirname, 'api/portfolio.js'),
    '/api/messages': path.join(__dirname, 'api/messages.js'),
    '/api/visitors': path.join(__dirname, 'api/visitors.js'),
    '/api/upload': path.join(__dirname, 'api/upload.js'),
    '/api/media': path.join(__dirname, 'api/media.js'),
    '/api/auth/login': path.join(__dirname, 'api/auth/login.js'),
    '/api/auth/logout': path.join(__dirname, 'api/auth/logout.js'),
    '/api/auth/session': path.join(__dirname, 'api/auth/session.js'),
    '/api/auth/password': path.join(__dirname, 'api/auth/password.js')
};

const moduleCache = new Map();

async function getApiModule(filePath) {
    if (!moduleCache.has(filePath)) {
        moduleCache.set(filePath, await import(pathToFileURL(filePath).href));
    }
    return moduleCache.get(filePath);
}

function readRequestBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
            total += chunk.length;
            if (total > MAX_BODY_BYTES) {
                reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

const server = http.createServer(async (req, res) => {
    try {
        const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
        const host = req.headers.host || `127.0.0.1:${PORT}`;
        const parsedUrl = new URL(req.url || '/', `${proto}://${host}`);
        const pathname = decodeURIComponent(parsedUrl.pathname);

        // 1. Render Health Check Endpoint
        if (pathname === '/healthz') {
            const { getStorageStatus } = await getApiModule(path.join(__dirname, 'lib/store.js'));
            res.writeHead(200, {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store'
            });
            res.end(JSON.stringify({
                ok: true,
                uptimeSec: Math.round(process.uptime()),
                storage: getStorageStatus()
            }));
            return;
        }

        // 2. API Routes
        if (API_ROUTES[pathname]) {
            const mod = await getApiModule(API_ROUTES[pathname]);
            const method = (req.method || 'GET').toUpperCase();
            const handler = mod[method];
            if (typeof handler !== 'function') {
                res.writeHead(405, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: `Method ${method} not allowed.` }));
                return;
            }

            const hasBody = !['GET', 'HEAD'].includes(method);
            const rawBody = hasBody ? await readRequestBody(req) : undefined;
            const headers = new Headers();
            for (const [k, v] of Object.entries(req.headers)) {
                if (v === undefined) continue;
                headers.set(k, Array.isArray(v) ? v.join(', ') : v);
            }
            if (!headers.has('x-forwarded-for') && req.socket?.remoteAddress) {
                headers.set('x-real-ip', req.socket.remoteAddress.replace(/^::ffff:/, ''));
            }

            const webReq = new Request(parsedUrl.toString(), {
                method,
                headers,
                body: hasBody && rawBody?.length ? rawBody : undefined
            });

            const webRes = await handler(webReq);
            const outHeaders = {
                'X-Content-Type-Options': 'nosniff',
                'Cache-Control': 'no-store'
            };
            webRes.headers.forEach((val, key) => {
                outHeaders[key] = val;
            });
            const setCookies = typeof webRes.headers.getSetCookie === 'function'
                ? webRes.headers.getSetCookie()
                : [];
            if (setCookies.length) {
                outHeaders['set-cookie'] = setCookies;
            }

            res.writeHead(webRes.status, outHeaders);
            const arrBuf = await webRes.arrayBuffer();
            res.end(Buffer.from(arrBuf));
            return;
        }

        // 3. Static Route Rewrites (/ and /admin)
        let relPath = pathname;
        if (relPath === '/' || relPath === '') relPath = '/index.html';
        else if (relPath === '/admin' || relPath === '/admin/') relPath = '/admin/index.html';

        // Block direct public access to server/config/private files
        const blockedPattern = /^\/(\.data|\.git|lib|api|\.env|server\.mjs|dev-server\.mjs|package(-lock)?\.json|render\.yaml|vercel\.json)/i;
        if (blockedPattern.test(relPath) || relPath.includes('..')) {
            res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Forbidden');
            return;
        }

        const absPath = path.resolve(__dirname, '.' + relPath);
        if (!absPath.startsWith(__dirname) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not Found');
            return;
        }

        const ext = path.extname(absPath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        const isAdminAsset = relPath.startsWith('/admin/');
        const isStaticMedia = ['.png', '.jpg', '.jpeg', '.webp', '.ico', '.pdf'].includes(ext);

        const headers = {
            'Content-Type': mime,
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Cache-Control': isStaticMedia ? 'public, max-age=3600' : 'no-cache'
        };

        if (isAdminAsset) {
            headers['X-Robots-Tag'] = 'noindex, nofollow';
            headers['X-Frame-Options'] = 'DENY';
        }

        res.writeHead(200, headers);
        if ((req.method || 'GET').toUpperCase() === 'HEAD') {
            res.end();
            return;
        }
        fs.createReadStream(absPath).pipe(res);
    } catch (err) {
        if (err?.statusCode === 413) {
            res.writeHead(413, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Uploaded file exceeds the 5 MB limit.' }));
            return;
        }
        console.error('[server] error:', err);
        if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Internal server error' }));
        }
    }
});

server.listen(PORT, HOST, () => {
    const mode = process.env.RENDER === 'true' ? 'Render Production' : 'Local / Node Server';
    console.log(`\n  [${mode}] Portfolio running on http://${HOST}:${PORT}`);
    console.log(`  Admin Panel : /admin  |  Health Check : /healthz\n`);
});

// Graceful shutdown for Render zero-downtime deploys
for (const sig of ['SIGTERM', 'SIGINT']) {
    process.on(sig, () => {
        server.close(() => process.exit(0));
        setTimeout(() => process.exit(0), 5000).unref();
    });
}
