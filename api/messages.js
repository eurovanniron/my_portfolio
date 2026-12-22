import crypto from 'node:crypto';
import { getMessages, saveMessages } from '../lib/store.js';
import { requireAdmin, checkContactRateLimit } from '../lib/auth.js';
import { recordMetric } from '../lib/metrics.js';

export async function GET(request) {
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const messages = await getMessages();
        const unreadCount = messages.filter(m => !m.read).length;
        return Response.json({ ok: true, messages, unreadCount }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
        console.error('[api/messages] GET error:', err);
        return Response.json({ error: err?.message || 'Failed to load messages.' }, { status: 500 });
    }
}

export async function POST(request) {
    const startedAt = performance.now();
    try {
        const allowed = await checkContactRateLimit(request);
        if (!allowed) {
            recordMetric('portfolio.contact', 1, { outcome: 'rate_limited' });
            return Response.json({ error: 'Too many messages sent. Please wait a few minutes.' }, { status: 429 });
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return Response.json({ error: 'Invalid request body.' }, { status: 400 });
        }

        // Silent honeypot check for spam bots
        if (body.website) {
            return Response.json({ ok: true, message: 'Message received.' });
        }

        const name = String(body.name || '').trim().slice(0, 120);
        const email = String(body.email || '').trim().slice(0, 160);
        const subject = String(body.subject || '').trim().slice(0, 180);
        const message = String(body.message || '').trim().slice(0, 4000);

        if (!name || !email || !subject || !message) {
            return Response.json({ error: 'All fields are required.' }, { status: 400 });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return Response.json({ error: 'Please provide a valid email address.' }, { status: 400 });
        }

        const newMsg = {
            id: crypto.randomUUID(),
            name,
            email,
            subject,
            message,
            read: false,
            createdAt: new Date().toISOString()
        };

        const existing = await getMessages();
        existing.unshift(newMsg);
        await saveMessages(existing);

        recordMetric('portfolio.contact', 1, { outcome: 'success' });
        return Response.json({ ok: true, id: newMsg.id, message: 'Message delivered directly to Khaled\'s inbox!' }, { status: 201 });
    } catch (err) {
        console.error('[api/messages] POST error:', err);
        recordMetric('portfolio.contact', 1, { outcome: 'error' });
        return Response.json({ error: err?.message || 'Failed to deliver message.' }, { status: 500 });
    } finally {
        recordMetric('portfolio.contact_duration_ms', performance.now() - startedAt);
    }
}

export async function PATCH(request) {
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const body = await request.json().catch(() => null);
        const messages = await getMessages();

        if (body?.markAllRead) {
            messages.forEach(m => { m.read = true; });
        } else if (body?.id) {
            const target = messages.find(m => m.id === body.id);
            if (!target) {
                return Response.json({ error: 'Message not found.' }, { status: 404 });
            }
            target.read = Boolean(body.read);
        } else {
            return Response.json({ error: 'Specify id or markAllRead.' }, { status: 400 });
        }

        await saveMessages(messages);
        const unreadCount = messages.filter(m => !m.read).length;
        return Response.json({ ok: true, messages, unreadCount });
    } catch (err) {
        console.error('[api/messages] PATCH error:', err);
        return Response.json({ error: err?.message || 'Failed to update message.' }, { status: 500 });
    }
}

export async function DELETE(request) {
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const url = new URL(request.url);
        const id = url.searchParams.get('id');
        const clearAll = url.searchParams.get('all') === '1';

        let messages = await getMessages();
        if (clearAll) {
            messages = [];
        } else if (id) {
            messages = messages.filter(m => m.id !== id);
        } else {
            return Response.json({ error: 'Specify ?id=<id> or ?all=1.' }, { status: 400 });
        }

        await saveMessages(messages);
        return Response.json({ ok: true, messages, unreadCount: messages.filter(m => !m.read).length });
    } catch (err) {
        console.error('[api/messages] DELETE error:', err);
        return Response.json({ error: err?.message || 'Failed to delete message.' }, { status: 500 });
    }
}
