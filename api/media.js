import { getUploadedMedia } from '../lib/store.js';

export async function GET(request) {
    try {
        const url = new URL(request.url);
        const rawType = url.searchParams.get('type');
        const type = rawType === 'cv' ? 'cv' : (rawType === 'project' ? 'project' : 'avatar');
        const id = url.searchParams.get('id') || '';
        const download = url.searchParams.get('download') === '1';

        const media = await getUploadedMedia(type, id);
        if (!media || !media.base64) {
            return Response.json({ error: 'Uploaded media not found.' }, { status: 404 });
        }

        const buffer = Buffer.from(media.base64, 'base64');
        const headers = {
            'Content-Type': media.contentType || (type === 'cv' ? 'application/pdf' : 'image/jpeg'),
            'Content-Length': String(buffer.length),
            'Cache-Control': 'public, max-age=3600',
            'X-Content-Type-Options': 'nosniff'
        };

        if (type === 'cv' && download) {
            const safeName = String(media.filename || 'Khaled_Bin_A_Rob_CV.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
            headers['Content-Disposition'] = `attachment; filename="${safeName}"`;
        }

        return new Response(buffer, { status: 200, headers });
    } catch (err) {
        console.error('[api/media] GET error:', err);
        return Response.json({ error: 'Failed to serve media.' }, { status: 500 });
    }
}
