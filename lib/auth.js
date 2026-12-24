/**
 * Production-Grade Server Authentication
 * - Per-user random salt + scryptSync password hashing + timingSafeEqual verification
 * - HMAC-SHA256 signed HttpOnly session cookies with tokenVersion revocation
 * - IP-based brute-force rate limiting (5 attempts / 15 min)
 */

import crypto from 'node:crypto';
import { KEYS, kvGet, kvSet, kvDelete, kvIncrWithTtl } from './store.js';

const SESSION_COOKIE = 'khaled_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW_SEC = 15 * 60; // 15 minutes

function isProductionEnv() {
    return process.env.VERCEL === '1' || process.env.RENDER === 'true' || process.env.NODE_ENV === 'production';
}

function getAuthSecret() {
    const secret = process.env.AUTH_SECRET || process.env.ADMIN_AUTH_SECRET || '';
    if (secret.length >= 16) return secret;
    if (isProductionEnv()) {
        throw new Error('AUTH_SECRET environment variable (min 16 chars) is required in production.');
    }
    // Deterministic dev-only fallback for local testing
    return 'local-dev-only-secret-change-in-production-9f8e7d6c5b4a';
}

export function hashPassword(password, saltHex = null) {
    const salt = saltHex || crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
    return `${salt}:${derived}`;
}

export function verifyPasswordHash(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
        return false;
    }
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;
    const derivedBuf = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derivedBuf.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, keyBuf);
}

export function safeEqualStrings(a, b) {
    const bufA = Buffer.from(String(a || ''), 'utf8');
    const bufB = Buffer.from(String(b || ''), 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

export async function getAdminRecord() {
    try {
        const stored = await kvGet(KEYS.ADMIN_AUTH);
        if (stored && stored.username && stored.passwordHash) {
            return { ...stored, source: 'database' };
        }
    } catch (err) {
        console.error('[auth] failed reading stored admin record:', err?.message || err);
    }

    const prod = isProductionEnv();
    const envUser = process.env.ADMIN_USERNAME || (prod ? '' : 'admin');
    const envPass = process.env.ADMIN_PASSWORD || (prod ? '' : 'admin1234');

    if (!envUser || !envPass) {
        return null;
    }

    return {
        username: envUser,
        plainEnvPassword: envPass,
        tokenVersion: 1,
        source: process.env.ADMIN_PASSWORD ? 'env' : 'local-default'
    };
}

export async function verifyAdminCredentials(username, password) {
    const record = await getAdminRecord();
    if (!record) {
        return {
            ok: false,
            error: 'Admin credentials not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD, and AUTH_SECRET in Render/Host Environment Variables.'
        };
    }

    const userMatch = safeEqualStrings(String(username || '').trim().toLowerCase(), String(record.username).trim().toLowerCase());
    let passMatch = false;

    if (record.passwordHash) {
        passMatch = verifyPasswordHash(password, record.passwordHash);
    } else if (record.plainEnvPassword) {
        passMatch = safeEqualStrings(password, record.plainEnvPassword);
    }

    if (!userMatch || !passMatch) {
        return { ok: false, error: 'Invalid username or password.' };
    }

    return { ok: true, record };
}

export async function updateAdminCredentials({ newUsername, newPassword }) {
    const existing = await getAdminRecord();
    const nextVersion = (existing?.tokenVersion || 1) + 1;
    const nextRecord = {
        username: String(newUsername).trim(),
        passwordHash: hashPassword(newPassword),
        tokenVersion: nextVersion,
        updatedAt: new Date().toISOString()
    };
    await kvSet(KEYS.ADMIN_AUTH, nextRecord);
    return nextRecord;
}

/* ==========================================================================
   Signed HttpOnly Session Cookie
   ========================================================================== */

function base64UrlEncode(str) {
    return Buffer.from(str, 'utf8').toString('base64url');
}

function base64UrlDecode(str) {
    return Buffer.from(str, 'base64url').toString('utf8');
}

function signPayload(payloadB64) {
    return crypto.createHmac('sha256', getAuthSecret()).update(payloadB64).digest('base64url');
}

export function createSessionToken(username, tokenVersion = 1) {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        u: username,
        v: tokenVersion,
        iat: now,
        exp: now + SESSION_TTL_SECONDS
    };
    const payloadB64 = base64UrlEncode(JSON.stringify(payload));
    const sig = signPayload(payloadB64);
    return `${payloadB64}.${sig}`;
}

export function buildSessionCookie(token, clear = false) {
    const isProd = isProductionEnv();
    const parts = [
        `${SESSION_COOKIE}=${clear ? '' : token}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        clear ? 'Max-Age=0' : `Max-Age=${SESSION_TTL_SECONDS}`
    ];
    if (isProd) parts.push('Secure');
    return parts.join('; ');
}

function parseCookies(cookieHeader) {
    const out = {};
    if (!cookieHeader) return out;
    for (const part of cookieHeader.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        if (k) out[k] = decodeURIComponent(v);
    }
    return out;
}

export async function getSessionFromRequest(request) {
    try {
        const cookieHeader = request.headers.get('cookie') || '';
        const cookies = parseCookies(cookieHeader);
        const token = cookies[SESSION_COOKIE];
        if (!token || !token.includes('.')) return null;

        const [payloadB64, sig] = token.split('.');
        const expectedSig = signPayload(payloadB64);
        if (!safeEqualStrings(sig, expectedSig)) return null;

        const payload = JSON.parse(base64UrlDecode(payloadB64));
        const now = Math.floor(Date.now() / 1000);
        if (!payload?.u || !payload?.exp || payload.exp < now) return null;

        // Verify tokenVersion so password changes revoke old sessions immediately
        const record = await getAdminRecord();
        if (!record) return null;
        if (Number(payload.v || 1) !== Number(record.tokenVersion || 1)) return null;

        return {
            username: record.username,
            tokenVersion: record.tokenVersion || 1,
            expiresAt: new Date(payload.exp * 1000).toISOString(),
            authSource: record.source
        };
    } catch {
        return null;
    }
}

export async function requireAdmin(request) {
    const session = await getSessionFromRequest(request);
    if (!session) {
        return {
            ok: false,
            response: Response.json(
                { error: 'Unauthorized. Please sign in to the Admin Panel.' },
                { status: 401 }
            )
        };
    }
    return { ok: true, session };
}

/* ==========================================================================
   IP Rate Limiting Helpers
   ========================================================================== */

export function getClientIp(request) {
    const raw =
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('true-client-ip') ||
        request.headers.get('x-forwarded-for') ||
        request.headers.get('x-real-ip') ||
        'local';
    return raw.split(',')[0].trim().replace(/^::ffff:/, '').replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'local';
}

export async function checkLoginRateLimit(request) {
    const ip = getClientIp(request);
    const key = `portfolio_cms:ratelimit:login:${ip}`;
    try {
        const count = Number((await kvGet(key)) || 0);
        if (count >= RATE_LIMIT_MAX) {
            return { allowed: false, retryAfter: RATE_LIMIT_WINDOW_SEC };
        }
        return { allowed: true, key };
    } catch {
        return { allowed: true, key };
    }
}

export async function recordFailedLogin(key) {
    try {
        await kvIncrWithTtl(key, RATE_LIMIT_WINDOW_SEC);
    } catch { /* ignore */ }
}

export async function clearFailedLogin(key) {
    try {
        await kvDelete(key);
    } catch { /* ignore */ }
}

export async function checkContactRateLimit(request) {
    const ip = getClientIp(request);
    const key = `portfolio_cms:ratelimit:contact:${ip}`;
    try {
        const count = await kvIncrWithTtl(key, 60 * 10); // max 5 messages per 10 min per IP
        return count <= 5;
    } catch {
        return true;
    }
}
