import { getPortfolioData, savePortfolioData, resetPortfolioData, getStorageStatus } from '../lib/store.js';
import { requireAdmin } from '../lib/auth.js';
import { recordMetric } from '../lib/metrics.js';

export async function GET() {
    const startedAt = performance.now();
    try {
        const data = await getPortfolioData();
        recordMetric('portfolio.read', 1, { outcome: 'success' });
        return Response.json(
            { ok: true, data, storage: getStorageStatus() },
            { headers: { 'Cache-Control': 'no-store' } }
        );
    } catch (err) {
        console.error('[api/portfolio] GET error:', err);
        recordMetric('portfolio.read', 1, { outcome: 'error' });
        return Response.json({ error: 'Failed to load portfolio data.' }, { status: 500 });
    } finally {
        recordMetric('portfolio.read_duration_ms', performance.now() - startedAt);
    }
}

export async function PUT(request) {
    const startedAt = performance.now();
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
        }

        if (body.action === 'reset') {
            const reset = await resetPortfolioData();
            recordMetric('portfolio.write', 1, { outcome: 'reset' });
            return Response.json({ ok: true, data: reset, message: 'Portfolio reset to factory defaults.' });
        }

        const incoming = body.data && typeof body.data === 'object' ? body.data : body;
        // Validate allowed theme
        if (incoming.meta?.defaultTheme && !['red', 'green', 'blue'].includes(incoming.meta.defaultTheme)) {
            incoming.meta.defaultTheme = 'blue';
        }

        const saved = await savePortfolioData(incoming);
        recordMetric('portfolio.write', 1, { outcome: 'success' });
        return Response.json({ ok: true, data: saved, message: 'Portfolio changes saved live!' });
    } catch (err) {
        console.error('[api/portfolio] PUT error:', err);
        recordMetric('portfolio.write', 1, { outcome: 'error' });
        return Response.json({ error: err?.message || 'Failed to save portfolio data.' }, { status: 500 });
    } finally {
        recordMetric('portfolio.write_duration_ms', performance.now() - startedAt);
    }
}
