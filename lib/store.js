/**
 * Cloud Persistence Layer for Render / Vercel Production + Local Dev / Persistent Disk Adapter
 *
 * Production (Render or Vercel):
 *   - Structured CMS data, admin credentials, rate limits, visitor logs & contact messages -> Upstash Redis REST API
 *   - Uploaded Profile Photo, Project Images & CV PDF -> Vercel Blob (if BLOB_READ_WRITE_TOKEN set) or Upstash Redis
 *   - Optional Render Persistent Disk -> set DATA_DIR=/var/data when using a paid Render Disk
 *
 * Local Dev (`node server.mjs`):
 *   - Uses `globalThis.__LOCAL_CMS_ADAPTER__` injected by server.mjs (.data/portfolio-store.json).
 */

import { createDefaultPortfolioData } from './default-data.js';

const KEY_PREFIX = 'portfolio_cms:v1:';
export const KEYS = {
    PORTFOLIO: `${KEY_PREFIX}data`,
    ADMIN_AUTH: `${KEY_PREFIX}admin_auth`,
    MESSAGES: `${KEY_PREFIX}messages`,
    VISITORS: `${KEY_PREFIX}visitors`,
    MEDIA_AVATAR: `${KEY_PREFIX}media:avatar`,
    MEDIA_CV: `${KEY_PREFIX}media:cv`,
    MEDIA_PROJECT_PREFIX: `${KEY_PREFIX}media:project:`
};

function getUpstashConfig() {
    // 1. Direct standard Upstash or Vercel Marketplace KV env var names
    const directPairs = [
        ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
        ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
        ['REDIS_REST_URL', 'REDIS_REST_TOKEN']
    ];
    for (const [uKey, tKey] of directPairs) {
        const url = (process.env[uKey] || '').trim().replace(/\/+$/, '');
        const token = (process.env[tKey] || '').trim();
        if (url && token) return { url, token, source: uKey };
    }

    // 2. Auto-detect Vercel Marketplace custom-prefixed Redis/KV env vars
    //    (e.g. PORTFOLIO_KV_REST_API_URL + PORTFOLIO_KV_REST_API_TOKEN,
    //     or MYAPP_UPSTASH_REDIS_REST_URL + MYAPP_UPSTASH_REDIS_REST_TOKEN)
    for (const [key, rawVal] of Object.entries(process.env)) {
        if (!rawVal) continue;
        const suffixes = [
            ['_UPSTASH_REDIS_REST_URL', '_UPSTASH_REDIS_REST_TOKEN'],
            ['_KV_REST_API_URL', '_KV_REST_API_TOKEN'],
            ['_REDIS_REST_URL', '_REDIS_REST_TOKEN']
        ];
        for (const [urlSuffix, tokenSuffix] of suffixes) {
            if (key.endsWith(urlSuffix)) {
                const prefix = key.slice(0, -urlSuffix.length);
                const tokenKey = `${prefix}${tokenSuffix}`;
                const url = String(rawVal).trim().replace(/\/+$/, '');
                const token = String(process.env[tokenKey] || '').trim();
                if (url && token) return { url, token, source: key };
            }
        }
    }

    return null;
}

function getBlobToken() {
    if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
    for (const [key, val] of Object.entries(process.env)) {
        if (key.endsWith('_READ_WRITE_TOKEN') && key.includes('BLOB') && val) return val;
    }
    return '';
}

function getLocalAdapter() {
    if (process.env.VERCEL === '1') return null;
    return globalThis.__LOCAL_CMS_ADAPTER__ || null;
}

export function getStorageStatus() {
    const upstash = getUpstashConfig();
    const hasBlob = Boolean(getBlobToken());
    const local = getLocalAdapter();
    const isRender = process.env.RENDER === 'true';

    if (upstash) {
        return {
            configured: true,
            mode: 'upstash-redis',
            mediaMode: hasBlob ? 'vercel-blob' : 'upstash-redis',
            label: hasBlob ? 'Upstash Redis + Vercel Blob' : 'Upstash Redis Cloud'
        };
    }

    if (local?.isPersistentDisk) {
        return {
            configured: true,
            mode: 'persistent-disk',
            mediaMode: 'persistent-disk',
            label: 'Render Persistent Disk'
        };
    }

    if (isRender && local) {
        return {
            configured: false,
            mode: 'render-ephemeral',
            mediaMode: 'render-ephemeral',
            label: 'Render Temp Disk (Add Upstash Redis)'
        };
    }

    if (local) {
        return {
            configured: true,
            mode: 'local-dev',
            mediaMode: 'local-dev',
            label: 'Local Dev Storage (.data/)'
        };
    }

    return {
        configured: false,
        mode: 'unconfigured',
        mediaMode: 'unconfigured',
        label: 'Cloud DB Not Connected (Add Upstash Redis)'
    };
}

async function upstashCommand(args) {
    const cfg = getUpstashConfig();
    if (!cfg) {
        throw new Error('Cloud storage is not configured. Add Upstash Redis credentials in Render/Vercel Environment Variables and redeploy.');
    }

    const res = await fetch(cfg.url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${cfg.token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(args)
    });

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Upstash Redis HTTP ${res.status}: ${text.slice(0, 200)}`);
    }

    const json = await res.json();
    if (json.error) {
        throw new Error(`Upstash Redis error: ${json.error}`);
    }
    return json.result;
}

export async function kvGet(key) {
    const upstash = getUpstashConfig();
    if (upstash) {
        const raw = await upstashCommand(['GET', key]);
        if (raw === null || raw === undefined) return null;
        try {
            return typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch {
            return raw;
        }
    }

    const local = getLocalAdapter();
    if (local) return local.get(key);
    return null;
}

export async function kvSet(key, value, ttlSeconds = null) {
    const serialized = JSON.stringify(value);
    const upstash = getUpstashConfig();
    if (upstash) {
        if (ttlSeconds && Number(ttlSeconds) > 0) {
            await upstashCommand(['SET', key, serialized, 'EX', Math.floor(ttlSeconds)]);
        } else {
            await upstashCommand(['SET', key, serialized]);
        }
        return;
    }

    const local = getLocalAdapter();
    if (local) {
        local.set(key, value, ttlSeconds);
        return;
    }

    throw new Error('Cloud database not configured. Add Upstash Redis credentials (UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN) in Environment Variables.');
}

export async function kvDelete(key) {
    const upstash = getUpstashConfig();
    if (upstash) {
        await upstashCommand(['DEL', key]);
        return;
    }

    const local = getLocalAdapter();
    if (local) {
        local.del(key);
    }
}

export async function kvIncrWithTtl(key, ttlSeconds) {
    const upstash = getUpstashConfig();
    if (upstash) {
        const count = await upstashCommand(['INCR', key]);
        if (Number(count) === 1) {
            await upstashCommand(['EXPIRE', key, Math.floor(ttlSeconds)]);
        }
        return Number(count);
    }

    const local = getLocalAdapter();
    if (local) {
        return local.incr(key, ttlSeconds);
    }
    return 1;
}

/* ==========================================================================
   High-Level Portfolio, Messages & Media Helpers
   ========================================================================== */

function deepMergeDefaults(defaults, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaults;
    const result = { ...defaults };
    for (const key of Object.keys(saved)) {
        const val = saved[key];
        if (val === undefined || val === null) continue;
        if (
            typeof val === 'object' &&
            !Array.isArray(val) &&
            typeof defaults[key] === 'object' &&
            defaults[key] !== null &&
            !Array.isArray(defaults[key])
        ) {
            result[key] = deepMergeDefaults(defaults[key], val);
        } else {
            result[key] = val;
        }
    }
    return result;
}

export async function getPortfolioData() {
    const defaults = createDefaultPortfolioData();
    try {
        const saved = await kvGet(KEYS.PORTFOLIO);
        if (!saved) return defaults;
        return deepMergeDefaults(defaults, saved);
    } catch (err) {
        console.error('[store] getPortfolioData fallback to defaults:', err?.message || err);
        return defaults;
    }
}

export async function savePortfolioData(data) {
    const defaults = createDefaultPortfolioData();
    const merged = deepMergeDefaults(defaults, data);
    await kvSet(KEYS.PORTFOLIO, merged);
    return merged;
}

export async function resetPortfolioData() {
    const defaults = createDefaultPortfolioData();
    await kvSet(KEYS.PORTFOLIO, defaults);
    return defaults;
}

export async function getMessages() {
    const list = await kvGet(KEYS.MESSAGES);
    return Array.isArray(list) ? list : [];
}

export async function saveMessages(list) {
    await kvSet(KEYS.MESSAGES, list.slice(0, 200));
}

export async function getVisitorsData() {
    const raw = await kvGet(KEYS.VISITORS);
    if (raw && typeof raw === 'object' && Array.isArray(raw.ips)) {
        return {
            totalVisits: Number(raw.totalVisits || 0),
            ips: raw.ips,
            recentHits: Array.isArray(raw.recentHits) ? raw.recentHits : []
        };
    }
    return { totalVisits: 0, ips: [], recentHits: [] };
}

export async function saveVisitorsData(data) {
    await kvSet(KEYS.VISITORS, {
        totalVisits: Number(data.totalVisits || 0),
        ips: (data.ips || []).slice(0, 300),
        recentHits: (data.recentHits || []).slice(0, 150)
    });
}

function sanitizeMediaId(raw) {
    return String(raw || 'item').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48) || 'item';
}

export async function saveUploadedMedia(type, { buffer, contentType, filename, projectId = '' }) {
    const safeType = type === 'cv' ? 'cv' : (type === 'project' ? 'project' : 'avatar');
    const safeId = safeType === 'project' ? sanitizeMediaId(projectId) : '';
    const ts = Date.now();

    // Option 1: Vercel Blob (recommended for larger media in production)
    const blobToken = getBlobToken();
    if (blobToken) {
        try {
            const { put } = await import('@vercel/blob');
            const ext = safeType === 'cv' ? 'pdf' : (contentType.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
            const blobPath = safeType === 'project'
                ? `portfolio/project-${safeId}-${ts}.${ext}`
                : `portfolio/${safeType}-${ts}.${ext}`;
            const blob = await put(blobPath, buffer, {
                access: 'public',
                contentType,
                addRandomSuffix: false,
                token: blobToken
            });
            return {
                url: blob.url,
                storage: 'vercel-blob',
                updatedAt: new Date(ts).toISOString()
            };
        } catch (err) {
            console.error('[store] Vercel Blob upload error, falling back to KV:', err?.message || err);
        }
    }

    // Option 2: Upstash Redis / Local Dev Adapter -> served cleanly via /api/media
    const mediaKey = safeType === 'cv'
        ? KEYS.MEDIA_CV
        : (safeType === 'project' ? `${KEYS.MEDIA_PROJECT_PREFIX}${safeId}` : KEYS.MEDIA_AVATAR);

    await kvSet(mediaKey, {
        contentType,
        filename,
        base64: buffer.toString('base64'),
        size: buffer.length,
        updatedAt: new Date(ts).toISOString()
    });

    const query = safeType === 'project'
        ? `type=project&id=${encodeURIComponent(safeId)}&v=${ts}`
        : `type=${safeType}&v=${ts}`;

    return {
        url: `/api/media?${query}`,
        storage: getUpstashConfig()
            ? 'upstash-redis'
            : (getLocalAdapter()?.isPersistentDisk
                ? 'persistent-disk'
                : (process.env.RENDER === 'true' ? 'render-ephemeral' : 'local-dev')),
        updatedAt: new Date(ts).toISOString()
    };
}

export async function getUploadedMedia(type, id = '') {
    if (type === 'cv') return kvGet(KEYS.MEDIA_CV);
    if (type === 'project') {
        const safeId = sanitizeMediaId(id);
        return kvGet(`${KEYS.MEDIA_PROJECT_PREFIX}${safeId}`);
    }
    return kvGet(KEYS.MEDIA_AVATAR);
}
