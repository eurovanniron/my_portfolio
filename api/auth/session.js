import { getSessionFromRequest, getAdminRecord } from '../../lib/auth.js';
import { getStorageStatus } from '../../lib/store.js';

export async function GET(request) {
    try {
        const session = await getSessionFromRequest(request);
        const storage = getStorageStatus();
        const adminRec = await getAdminRecord();

        return Response.json({
            authenticated: Boolean(session),
            user: session ? { username: session.username, expiresAt: session.expiresAt, authSource: session.authSource } : null,
            storage,
            setupRequired: !adminRec,
            usingLocalDefaultPassword: adminRec?.source === 'local-default'
        }, {
            headers: { 'Cache-Control': 'no-store' }
        });
    } catch (err) {
        console.error('[api/auth/session] error:', err);
        return Response.json({ authenticated: false, error: err?.message || 'Session check failed.' }, { status: 500 });
    }
}
