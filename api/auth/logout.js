import { buildSessionCookie } from '../../lib/auth.js';

export async function POST() {
    return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': buildSessionCookie('', true),
            'Cache-Control': 'no-store'
        }
    });
}
