import {
    verifyAdminCredentials,
    createSessionToken,
    buildSessionCookie,
    checkLoginRateLimit,
    recordFailedLogin,
    clearFailedLogin
} from '../../lib/auth.js';
import { getStorageStatus } from '../../lib/store.js';
import { recordMetric } from '../../lib/metrics.js';

export async function POST(request) {
    const startedAt = performance.now();
    try {
        const rate = await checkLoginRateLimit(request);
        if (!rate.allowed) {
            recordMetric('admin.auth.login', 1, { outcome: 'rate_limited' });
            return Response.json(
                { error: 'Too many failed login attempts. Please wait 15 minutes and try again.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            );
        }

        const body = await request.json().catch(() => null);
        const username = String(body?.username || '').trim();
        const password = String(body?.password || '');

        if (!username || !password) {
            return Response.json({ error: 'Username and password are required.' }, { status: 400 });
        }

        const check = await verifyAdminCredentials(username, password);
        if (!check.ok) {
            await recordFailedLogin(rate.key);
            recordMetric('admin.auth.login', 1, { outcome: 'invalid_credentials' });
            return Response.json({ error: check.error }, { status: 401 });
        }

        await clearFailedLogin(rate.key);
        const token = createSessionToken(check.record.username, check.record.tokenVersion || 1);
        const cookie = buildSessionCookie(token, false);
        recordMetric('admin.auth.login', 1, { outcome: 'success' });

        return new Response(
            JSON.stringify({
                ok: true,
                user: { username: check.record.username, authSource: check.record.source },
                storage: getStorageStatus()
            }),
            {
                status: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Set-Cookie': cookie,
                    'Cache-Control': 'no-store'
                }
            }
        );
    } catch (err) {
        console.error('[api/auth/login] error:', err);
        recordMetric('admin.auth.login', 1, { outcome: 'error' });
        return Response.json({ error: err?.message || 'Login failed.' }, { status: 500 });
    } finally {
        recordMetric('admin.auth.login_duration_ms', performance.now() - startedAt);
    }
}
