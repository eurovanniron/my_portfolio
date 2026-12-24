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
        // Validate allowed themes, background modes, intensity & cursor styles
        const VALID_THEMES = new Set([
            'blue', 'green', 'red', 'cyan', 'purple', 'amber', 'orange', 'pink', 'teal', 'slate',
            'cyberpunk', 'aurora', 'synthwave', 'gold', 'bloodmoon', 'hacker-lime'
        ]);
        const VALID_BG_MODES = new Set([
            'topology', 'matrix', 'radar', 'packets', 'hexgrid', 'constellation',
            'circuit', 'cyberwave', 'dna', 'minimal'
        ]);
        const VALID_INTENSITIES = new Set(['subtle', 'balanced', 'intense']);
        const VALID_CURSORS = new Set(['aura', 'cyber-ring', 'crosshair', 'neon-trail', 'terminal-block', 'native']);
        const VALID_SOUND_PACKS = new Set(['obsidian-glass', 'cyber-ops', 'mech-tactile', 'synth-neon', 'stealth-sonar', 'matrix-modem', 'zen-chime']);
        const VALID_SOUND_VOLS = new Set(['subtle', 'balanced', 'crisp']);

        if (incoming.meta) {
            if (incoming.meta.defaultTheme && !VALID_THEMES.has(incoming.meta.defaultTheme)) {
                incoming.meta.defaultTheme = 'blue';
            }
            if (incoming.meta.backgroundMode && !VALID_BG_MODES.has(incoming.meta.backgroundMode)) {
                incoming.meta.backgroundMode = 'topology';
            }
            if (incoming.meta.backgroundIntensity && !VALID_INTENSITIES.has(incoming.meta.backgroundIntensity)) {
                incoming.meta.backgroundIntensity = 'balanced';
            }
            if (incoming.meta.cursorTheme && !VALID_CURSORS.has(incoming.meta.cursorTheme)) {
                incoming.meta.cursorTheme = 'aura';
            }
            if (incoming.meta.soundPack && !VALID_SOUND_PACKS.has(incoming.meta.soundPack)) {
                incoming.meta.soundPack = 'obsidian-glass';
            }
            if (incoming.meta.soundVolume && !VALID_SOUND_VOLS.has(incoming.meta.soundVolume)) {
                incoming.meta.soundVolume = 'balanced';
            }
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
