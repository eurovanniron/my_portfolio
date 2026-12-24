import { getVisitorsData, saveVisitorsData } from '../lib/store.js';
import { requireAdmin, getClientIp } from '../lib/auth.js';
import { recordMetric } from '../lib/metrics.js';

function parseUserAgent(uaRaw) {
    const ua = String(uaRaw || '');
    let os = 'Unknown OS';
    if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
    else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
    else if (/curl|wget|python|bot|crawler|spider/i.test(ua)) browser = 'Bot / CLI';

    const deviceType = /Mobile|Android|iPhone|iPod/i.test(ua)
        ? 'Mobile'
        : (/iPad|Tablet/i.test(ua) ? 'Tablet' : 'Desktop');

    return { os, browser, deviceType };
}

function decodeHeader(val) {
    if (!val) return '';
    try {
        return decodeURIComponent(String(val)).slice(0, 80);
    } catch {
        return String(val).slice(0, 80);
    }
}

function normalizeReferrer(ref) {
    const raw = String(ref || '').trim();
    if (!raw) return 'Direct';
    try {
        const u = new URL(raw);
        return u.hostname.replace(/^www\./, '').slice(0, 100) || 'Direct';
    } catch {
        return raw.slice(0, 100);
    }
}

const geoCache = new Map();

function isPrivateOrLocalIp(ip) {
    const clean = String(ip || '').trim().toLowerCase();
    if (!clean || clean === 'local' || clean === 'localhost' || clean === '::1' || clean === '0.0.0.0') return true;
    if (clean.startsWith('127.') || clean.startsWith('10.') || clean.startsWith('192.168.') || clean.startsWith('169.254.')) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)) return true;
    if (clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) return true;
    return false;
}

async function lookupGeoByIp(ip) {
    if (isPrivateOrLocalIp(ip)) return null;
    if (geoCache.has(ip)) return geoCache.get(ip);

    try {
        const res = await fetch(`https://get.geojs.io/v1/ip/geo/${encodeURIComponent(ip)}.json`, {
            signal: AbortSignal.timeout(1500),
            headers: { Accept: 'application/json' }
        });
        if (!res.ok) return null;
        const json = await res.json();
        const geo = {
            country: String(json?.country_code || json?.country || '').slice(0, 60),
            city: String(json?.city || '').slice(0, 60),
            region: String(json?.region || '').slice(0, 60)
        };
        if (geoCache.size >= 250) {
            const firstKey = geoCache.keys().next().value;
            if (firstKey) geoCache.delete(firstKey);
        }
        geoCache.set(ip, geo);
        return geo;
    } catch {
        return null;
    }
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => ({}));
        const path = String(body?.path || '/').slice(0, 120);
        // Never log admin panel visits
        if (path.startsWith('/admin')) {
            return Response.json({ ok: true, skipped: true });
        }

        const ip = getClientIp(request);
        let country = decodeHeader(request.headers.get('x-vercel-ip-country') || request.headers.get('cf-ipcountry'));
        let city = decodeHeader(request.headers.get('x-vercel-ip-city'));
        let region = decodeHeader(request.headers.get('x-vercel-ip-country-region'));
        const ua = request.headers.get('user-agent') || '';
        const { os, browser, deviceType } = parseUserAgent(ua);
        const referrer = normalizeReferrer(body?.referrer);
        const nowIso = new Date().toISOString();
        const nowMs = Date.now();

        const data = await getVisitorsData();

        // Deduplicate rapid hits from the exact same IP within 15 seconds
        const existingIdx = data.ips.findIndex(entry => entry.ip === ip);
        if (existingIdx !== -1) {
            const lastMs = Date.parse(data.ips[existingIdx].lastSeen || 0);
            if (Number.isFinite(lastMs) && nowMs - lastMs < 15000) {
                return Response.json({ ok: true, deduped: true });
            }
        }

        // On Render (no Vercel geo headers), reuse stored geo or do a fast 1.5s GeoJS lookup
        if (!country && !isPrivateOrLocalIp(ip)) {
            const prev = existingIdx !== -1 ? data.ips[existingIdx] : null;
            if (prev?.country) {
                country = prev.country;
                city = city || prev.city || '';
            } else {
                const geo = await lookupGeoByIp(ip);
                if (geo) {
                    country = geo.country || '';
                    city = city || geo.city || '';
                    region = region || geo.region || '';
                }
            }
        }

        data.totalVisits = Number(data.totalVisits || 0) + 1;

        const locationLabel = [city, region, country].filter(Boolean).join(', ') || (isPrivateOrLocalIp(ip) ? 'Localhost' : 'Unknown');

        if (existingIdx !== -1) {
            const existing = data.ips[existingIdx];
            existing.visits = Number(existing.visits || 1) + 1;
            existing.lastSeen = nowIso;
            existing.location = locationLabel;
            existing.country = country || existing.country || '';
            existing.city = city || existing.city || '';
            existing.os = os;
            existing.browser = browser;
            existing.deviceType = deviceType;
            existing.lastPath = path;
            if (referrer !== 'Direct') existing.referrer = referrer;
            // Move to front (most recently active)
            data.ips.splice(existingIdx, 1);
            data.ips.unshift(existing);
        } else {
            data.ips.unshift({
                ip,
                visits: 1,
                firstSeen: nowIso,
                lastSeen: nowIso,
                location: locationLabel,
                country,
                city,
                os,
                browser,
                deviceType,
                referrer,
                lastPath: path
            });
        }

        data.recentHits.unshift({
            ip,
            time: nowIso,
            location: locationLabel,
            os,
            browser,
            deviceType,
            referrer,
            path
        });

        await saveVisitorsData(data);
        recordMetric('portfolio.visit', 1, { device: deviceType.toLowerCase() });

        return Response.json({ ok: true }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
        console.error('[api/visitors] POST error:', err?.message || err);
        return Response.json({ ok: false }, { status: 200 });
    }
}

export async function GET(request) {
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const data = await getVisitorsData();
        const todayPrefix = new Date().toISOString().slice(0, 10);
        const todayVisits = data.recentHits.filter(h => String(h.time || '').startsWith(todayPrefix)).length;

        return Response.json({
            ok: true,
            totalVisits: data.totalVisits,
            uniqueIpCount: data.ips.length,
            todayVisits,
            ips: data.ips,
            recentHits: data.recentHits
        }, {
            headers: { 'Cache-Control': 'no-store' }
        });
    } catch (err) {
        console.error('[api/visitors] GET error:', err);
        return Response.json({ error: err?.message || 'Failed to load visitor logs.' }, { status: 500 });
    }
}

export async function DELETE(request) {
    try {
        const auth = await requireAdmin(request);
        if (!auth.ok) return auth.response;

        const url = new URL(request.url);
        const clearAll = url.searchParams.get('all') === '1';
        const ip = url.searchParams.get('ip');

        let data = await getVisitorsData();
        if (clearAll) {
            data = { totalVisits: 0, ips: [], recentHits: [] };
        } else if (ip) {
            data.ips = data.ips.filter(e => e.ip !== ip);
            data.recentHits = data.recentHits.filter(h => h.ip !== ip);
        } else {
            return Response.json({ error: 'Specify ?ip=<address> or ?all=1.' }, { status: 400 });
        }

        await saveVisitorsData(data);
        return Response.json({
            ok: true,
            totalVisits: data.totalVisits,
            uniqueIpCount: data.ips.length,
            ips: data.ips,
            recentHits: data.recentHits
        });
    } catch (err) {
        console.error('[api/visitors] DELETE error:', err);
        return Response.json({ error: err?.message || 'Failed to clear visitor logs.' }, { status: 500 });
    }
}
