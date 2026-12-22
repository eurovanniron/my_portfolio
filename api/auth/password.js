import {
    requireAdmin,
    verifyAdminCredentials,
    updateAdminCredentials,
    createSessionToken,
    buildSessionCookie
} from '../../lib/auth.js';
import { recordMetric } from '../../lib/metrics.js';

export async function POST(request) {
    const startedAt = performance.now();
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const body = await request.json().catch(() => null);
        const currentPassword = String(body?.currentPassword || '');
        const newUsername = String(body?.newUsername || auth.session.username).trim();
        const newPassword = String(body?.newPassword || '');

        if (!currentPassword || !newPassword) {
            return Response.json({ error: 'Current password and new password are required.' }, { status: 400 });
        }
        if (newUsername.length < 3 || newUsername.length > 40) {
            return Response.json({ error: 'Username must be between 3 and 40 characters.' }, { status: 400 });
        }
        if (newPassword.length < 8) {
            return Response.json({ error: 'New password must be at least 8 characters long.' }, { status: 400 });
        }

        const verify = await verifyAdminCredentials(auth.session.username, currentPassword);
        if (!verify.ok) {
            recordMetric('admin.auth.password_change', 1, { outcome: 'wrong_current' });
            return Response.json({ error: 'Current password is incorrect.' }, { status: 403 });
        }

        const updated = await updateAdminCredentials({ newUsername, newPassword });
        const token = createSessionToken(updated.username, updated.tokenVersion);
        const cookie = buildSessionCookie(token, false);
        recordMetric('admin.auth.password_change', 1, { outcome: 'success' });

        return new Response(
            JSON.stringify({
                ok: true,
                message: 'Admin credentials updated successfully. Previous sessions have been revoked.',
                user: { username: updated.username }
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
        console.error('[api/auth/password] error:', err);
        recordMetric('admin.auth.password_change', 1, { outcome: 'error' });
        return Response.json({ error: err?.message || 'Could not update credentials.' }, { status: 500 });
    } finally {
        recordMetric('admin.auth.password_change_duration_ms', performance.now() - startedAt);
    }
}
