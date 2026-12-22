/**
 * Safe wrapper for Vercel Custom Metrics (@vercel/functions).
 * Emits metrics on Vercel deployments; safely no-ops in local zero-dep Node dev.
 */

let metricFn = null;
let loaded = false;

async function ensureMetric() {
    if (loaded) return metricFn;
    loaded = true;
    try {
        const mod = await import('@vercel/functions');
        if (typeof mod.metric === 'function') {
            metricFn = mod.metric;
        }
    } catch {
        metricFn = null;
    }
    return metricFn;
}

// Kick off eager load without blocking startup
ensureMetric();

export function recordMetric(name, value, tags) {
    if (!metricFn) return;
    try {
        metricFn(name, value, tags);
    } catch {
        // Never allow observability calls to fail business requests
    }
}
