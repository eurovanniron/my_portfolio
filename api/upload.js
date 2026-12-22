import { requireAdmin } from '../lib/auth.js';
import { getPortfolioData, savePortfolioData, saveUploadedMedia } from '../lib/store.js';
import { recordMetric } from '../lib/metrics.js';

const MAX_AVATAR_BYTES = 2.5 * 1024 * 1024; // 2.5 MB (safe inside Vercel's 4.5 MB limit)
const MAX_CV_BYTES = 3.2 * 1024 * 1024;     // 3.2 MB

const ALLOWED_IMAGES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function matchesMagicBytes(type, buf) {
    if (!buf || buf.length < 8) return false;
    if (type === 'cv') {
        return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    // JPEG (FF D8 FF), PNG (89 50 4E 47), WebP (RIFF....WEBP)
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isWebp = buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP';
    return isJpeg || isPng || isWebp;
}

export async function POST(request) {
    const startedAt = performance.now();
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const ct = request.headers.get('content-type') || '';
        let type = 'avatar';
        let filename = 'upload';
        let contentType = '';
        let buffer = null;

        if (ct.includes('multipart/form-data')) {
            const form = await request.formData();
            type = form.get('type') === 'cv' ? 'cv' : 'avatar';
            const file = form.get('file');
            if (!file || typeof file.arrayBuffer !== 'function') {
                return Response.json({ error: 'No file provided.' }, { status: 400 });
            }
            filename = String(file.name || (type === 'cv' ? 'cv.pdf' : 'avatar.jpg')).slice(0, 120);
            contentType = String(file.type || '').toLowerCase();
            buffer = Buffer.from(await file.arrayBuffer());
        } else {
            const body = await request.json().catch(() => null);
            if (!body?.base64) {
                return Response.json({ error: 'File payload missing.' }, { status: 400 });
            }
            type = body.type === 'cv' ? 'cv' : 'avatar';
            filename = String(body.filename || (type === 'cv' ? 'cv.pdf' : 'avatar.jpg')).slice(0, 120);
            contentType = String(body.contentType || '').toLowerCase();
            const cleanB64 = String(body.base64).replace(/^data:[^;]+;base64,/, '');
            buffer = Buffer.from(cleanB64, 'base64');
        }

        if (type === 'cv') {
            if (contentType !== 'application/pdf' || !matchesMagicBytes('cv', buffer)) {
                return Response.json({ error: 'Invalid CV file. Please upload a valid PDF document.' }, { status: 400 });
            }
            if (buffer.length > MAX_CV_BYTES) {
                return Response.json({ error: 'CV PDF must be 3.2 MB or smaller.' }, { status: 413 });
            }
        } else {
            if (!ALLOWED_IMAGES.has(contentType) || !matchesMagicBytes('avatar', buffer)) {
                return Response.json({ error: 'Invalid image file. Only JPG, PNG, or WebP images are allowed.' }, { status: 400 });
            }
            if (buffer.length > MAX_AVATAR_BYTES) {
                return Response.json({ error: 'Profile image must be 2.5 MB or smaller.' }, { status: 413 });
            }
        }

        const savedMedia = await saveUploadedMedia(type, { buffer, contentType, filename });

        // Persist updated media URL inside portfolio data immediately
        const portfolio = await getPortfolioData();
        portfolio.media = portfolio.media || {};
        if (type === 'cv') {
            portfolio.media.cvUrl = savedMedia.url;
            portfolio.media.cvUpdatedAt = savedMedia.updatedAt;
        } else {
            portfolio.media.avatarUrl = savedMedia.url;
            portfolio.media.avatarUpdatedAt = savedMedia.updatedAt;
        }
        await savePortfolioData(portfolio);

        recordMetric('admin.media.upload', 1, { outcome: 'success', type });
        return Response.json({
            ok: true,
            type,
            url: savedMedia.url,
            storage: savedMedia.storage,
            updatedAt: savedMedia.updatedAt,
            data: portfolio
        });
    } catch (err) {
        console.error('[api/upload] POST error:', err);
        recordMetric('admin.media.upload', 1, { outcome: 'error' });
        return Response.json({ error: err?.message || 'File upload failed.' }, { status: 500 });
    } finally {
        recordMetric('admin.media.upload_duration_ms', performance.now() - startedAt);
    }
}
