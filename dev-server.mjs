/**
 * Zero-Dependency Local Dev Server for Portfolio + /admin + Vercel /api/** Routes
 * Run: node dev-server.mjs
 * Opens: http://localhost:3000  |  Admin Panel: http://localhost:3000/admin
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, '.data');
const STORE_FILE = path.join(DATA_DIR, 'local-store.json');

// Load .env.local or .env if present (without external deps)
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

// Local Dev Persistence Adapter (only used when UPSTASH_REDIS_REST_URL is unset locally)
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
    fs.writeFileSync(STORE_FILE, JSON.stringify(obj, null, 2), 'utf8');
}

globalThis.__LOCAL_CMS_ADAPTER__ = {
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
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

const server = http.createServer(async (req, res) => {
    try {
        const parsedUrl = new URL(req.url, `http://${req.headers.host || `localhost:${PORT}`}`);
        const pathname = decodeURIComponent(parsedUrl.pathname);

        // 1. Handle Vercel Serverless API routes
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

            const webReq = new Request(parsedUrl.toString(), {
                method,
                headers,
                body: hasBody && rawBody?.length ? rawBody : undefined
            });

            const webRes = await handler(webReq);
            const outHeaders = {};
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

        // 2. Rewrite /admin -> /admin/index.html & / -> /index.html
        let relPath = pathname;
        if (relPath === '/' || relPath === '') relPath = '/index.html';
        else if (relPath === '/admin' || relPath === '/admin/') relPath = '/admin/index.html';

        // Block direct serving of private folders
        if (/^\/(\.data|lib|api|\.env)/.test(relPath) || relPath.includes('..')) {
            res.writeHead(403, { 'Content-Type': 'text/plain' });
            res.end('Forbidden');
            return;
        }

        const absPath = path.resolve(__dirname, '.' + relPath);
        if (!absPath.startsWith(__dirname) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
            return;
        }

        const ext = path.extname(absPath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
        fs.createReadStream(absPath).pipe(res);
    } catch (err) {
        console.error('[dev-server] error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal server error' }));
    }
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`\n  Portfolio Live : http://127.0.0.1:${PORT}`);
    console.log(`  Admin Panel    : http://127.0.0.1:${PORT}/admin`);
    console.log(`  Local Dev Auth : ${process.env.ADMIN_USERNAME || 'admin'} / ${process.env.ADMIN_PASSWORD ? '(from env)' : 'admin1234'}\n`);
});
