/* ==========================================================================
   Khaled Bin A. Rob — Interactive Portfolio Script
   Features: Theme Engine, 3D Spring Portrait Tilt, SVG Language Rings,
   Spotlight Card Glow, Ctrl+K Command Palette, CV Modal, Live CLI Terminal
   ========================================================================== */

(() => {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let CV_URL = 'My%20CV.pdf';
    let CV_DOWNLOAD_NAME = 'Khaled_Bin_A_Rob_CV.pdf';
    let liveCmsData = null;
    let viewerThemeSwitchEnabled = false;
    let viewerModeSwitchEnabled = false;

    /* ======================================================================
       1. Utilities & Toast Feedback
       ====================================================================== */
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    const toastContainer = document.getElementById('toast-container');

    function showToast(message) {
        if (!toastContainer) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<i class="fas fa-check-circle"></i><span>${escapeHtml(message)}</span>`;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 260);
        }, 2600);
    }

    async function copyToClipboard(text, label = 'Text') {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const temp = document.createElement('textarea');
                temp.value = text;
                temp.style.position = 'fixed';
                temp.style.opacity = '0';
                document.body.appendChild(temp);
                temp.select();
                document.execCommand('copy');
                temp.remove();
            }
            showToast(`${label} copied: ${text}`);
            playCyberTick('success');
        } catch {
            showToast(`Value: ${text}`);
        }
    }

    function triggerCvDownload() {
        const a = document.createElement('a');
        a.href = CV_URL;
        a.download = CV_DOWNLOAD_NAME;
        document.body.appendChild(a);
        a.click();
        a.remove();
        playCyberTick('success');
        showToast(`Downloading ${CV_DOWNLOAD_NAME}...`);
    }

    document.querySelectorAll('.cv-download-trigger').forEach((el) => {
        el.addEventListener('click', () => {
            playCyberTick('success');
            showToast(`Downloading ${CV_DOWNLOAD_NAME}...`);
        });
    });

    /* ======================================================================
       2. 10-Theme Color Engine & Admin-Controlled Popover Switcher
       ====================================================================== */
    const themeLabels = {
        blue: 'Sapphire Blue',
        green: 'Emerald Matrix',
        red: 'Crimson Red',
        cyan: 'Arctic Cyan',
        purple: 'Cyber Violet',
        amber: 'Solar Amber',
        orange: 'Blaze Orange',
        pink: 'Neon Magenta',
        teal: 'Deep Teal',
        slate: 'Stealth Mono',
        cyberpunk: 'Cyberpunk 2077',
        aurora: 'Northern Aurora',
        synthwave: 'Synthwave 84',
        gold: 'Obsidian Gold',
        bloodmoon: 'Blood Moon',
        'hacker-lime': 'Zero-Day Acid'
    };

    const themeButtons = document.querySelectorAll('.theme-dot[data-set-theme]');
    const viewerThemeSwitcher = document.getElementById('viewer-theme-switcher');
    const themePopoverTrigger = document.getElementById('theme-popover-trigger');
    let activeThemeName = 'blue';
    let themeRgb = { primary: '59, 130, 246', secondary: '56, 189, 248', base: '5, 9, 20' };

    function closeThemePopover() {
        viewerThemeSwitcher?.classList.remove('open');
        themePopoverTrigger?.setAttribute('aria-expanded', 'false');
    }

    function setViewerThemeSwitchVisibility(enabled) {
        viewerThemeSwitchEnabled = Boolean(enabled);
        viewerThemeSwitcher?.classList.toggle('cms-hidden', !viewerThemeSwitchEnabled);
        if (!viewerThemeSwitchEnabled) closeThemePopover();
    }

    themePopoverTrigger?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!viewerThemeSwitchEnabled) return;
        const willOpen = !viewerThemeSwitcher?.classList.contains('open');
        viewerThemeSwitcher?.classList.toggle('open', willOpen);
        themePopoverTrigger.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#viewer-theme-switcher')) closeThemePopover();
    });

    function readThemeRgb() {
        const styles = getComputedStyle(document.documentElement);
        themeRgb = {
            primary: styles.getPropertyValue('--rgb-primary').trim() || '59, 130, 246',
            secondary: styles.getPropertyValue('--rgb-secondary').trim() || '56, 189, 248',
            base: styles.getPropertyValue('--rgb-base').trim() || '5, 9, 20'
        };
    }

    function applyTheme(themeName, notify = false, persist = true) {
        if (!themeLabels[themeName]) return;
        activeThemeName = themeName;
        document.documentElement.setAttribute('data-theme', themeName);
        if (persist) {
            try {
                localStorage.setItem('khaled_portfolio_theme', themeName);
            } catch { /* ignore storage errors */ }
        }

        themeButtons.forEach((btn) => {
            const isActive = btn.dataset.setTheme === themeName;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', String(isActive));
        });

        readThemeRgb();
        recolorNodes();

        if (notify) {
            showToast(`Theme switched: ${themeLabels[themeName]}`);
        }
    }

    themeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!viewerThemeSwitchEnabled) return;
            applyTheme(btn.dataset.setTheme, true, true);
            closeThemePopover();
        });
    });

    /* ======================================================================
       3. 7 Admin-Controlled Visual Background Engines (Visitor Locked by Default)
       Modes: topology | matrix | radar | packets | hexgrid | constellation | minimal
       ====================================================================== */
    const BG_MODE_META = {
        topology:      { label: 'Network Topology',     badge: 'TOPOLOGY',  icon: 'fa-diagram-project' },
        matrix:        { label: 'Matrix Rain',          badge: 'MATRIX',    icon: 'fa-code' },
        radar:         { label: 'SOC Threat Radar',     badge: 'SOC RADAR', icon: 'fa-satellite-dish' },
        packets:       { label: 'Live Packet Flow',     badge: 'PACKETS',   icon: 'fa-wave-square' },
        hexgrid:       { label: 'Cyber Hex Mesh',       badge: 'HEX MESH',  icon: 'fa-shield-halved' },
        constellation: { label: 'Orbital Starfield',    badge: 'ORBITAL',   icon: 'fa-meteor' },
        circuit:       { label: 'PCB Circuit Traces',   badge: 'CIRCUIT',   icon: 'fa-microchip' },
        cyberwave:     { label: '3D Cyber Horizon',     badge: 'CYBERWAVE', icon: 'fa-mountain' },
        dna:           { label: 'Neural Helix Wave',    badge: 'HELIX',     icon: 'fa-dna' },
        minimal:       { label: 'Stealth Static',       badge: 'STEALTH',   icon: 'fa-moon' }
    };

    const INTENSITY_FACTORS = {
        subtle: 0.62,
        balanced: 1.0,
        intense: 1.42
    };

    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas?.getContext ? canvas.getContext('2d') : null;

    let canvasMode = BG_MODE_META[window.__BOOT_BG_MODE__] ? window.__BOOT_BG_MODE__ : 'topology';
    let bgIntensity = INTENSITY_FACTORS[window.__BOOT_BG_INTENSITY__] ? window.__BOOT_BG_INTENSITY__ : 'balanced';
    let canvasRafId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointer = { x: -9999, y: -9999 };

    // Shared / Per-mode state
    let nodes = [];
    let topoPackets = [];
    const matrixChars = '01ABCDEF#$%<>/{}[]アイウエオカキクケコKHALEDNOCSEC';
    const matrixFontSize = 15;
    let matrixDrops = [];
    let lastMatrixTick = 0;

    let radarAngle = 0;
    let radarBlips = [];

    let packetStreams = [];
    const packetTags = ['SYN', 'ACK', 'TLS', '443', 'BGP', 'SSH', 'ICMP', 'DNS'];

    let hexCells = [];
    let hexPulses = [];
    let hexRadius = 34;

    let stars = [];
    let circuitTraces = [];
    let cyberWaveOffset = 0;

    function getIntensityScale() {
        return INTENSITY_FACTORS[bgIntensity] || 1.0;
    }

    function recolorNodes() {
        nodes.forEach((n, idx) => {
            n.color = idx % 2 === 0
                ? `rgba(${themeRgb.primary}, 0.78)`
                : `rgba(${themeRgb.secondary}, 0.78)`;
        });
    }

    function buildModeState() {
        const scale = getIntensityScale();
        const area = width * height;

        // 1. Topology nodes + animated edge packets
        const nodeCount = Math.min(72, Math.max(22, Math.floor((area / 24000) * Math.sqrt(scale))));
        nodes = Array.from({ length: nodeCount }, (_, idx) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.42 * Math.sqrt(scale),
            vy: (Math.random() - 0.5) * 0.42 * Math.sqrt(scale),
            radius: Math.random() * 1.8 + 1.2,
            pulse: Math.random() * Math.PI * 2,
            color: idx % 2 === 0
                ? `rgba(${themeRgb.primary}, 0.78)`
                : `rgba(${themeRgb.secondary}, 0.78)`
        }));
        topoPackets = Array.from({ length: Math.min(18, Math.max(6, Math.floor(nodeCount / 4))) }, () => ({
            a: Math.floor(Math.random() * nodeCount),
            b: Math.floor(Math.random() * nodeCount),
            t: Math.random(),
            speed: 0.008 + Math.random() * 0.012
        }));

        // 2. Matrix rain columns
        const cols = Math.max(1, Math.floor(width / matrixFontSize));
        const maxRows = Math.max(1, Math.floor(height / matrixFontSize));
        matrixDrops = Array.from({ length: cols }, () => ({
            y: Math.floor(Math.random() * maxRows) - maxRows * 0.3,
            speed: 0.65 + Math.random() * 0.85,
            bright: Math.random() > 0.72
        }));

        // 3. SOC Threat Radar blips
        const blipCount = Math.floor(14 * scale);
        radarBlips = Array.from({ length: blipCount }, () => ({
            angle: Math.random() * Math.PI * 2,
            distRatio: 0.16 + Math.random() * 0.76,
            glow: 0,
            isAlert: Math.random() > 0.76,
            tag: `${10 + Math.floor(Math.random() * 180)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
        }));

        // 4. Live Packet Flow fiber streams
        const laneCount = Math.min(34, Math.max(12, Math.floor((height / 44) * Math.sqrt(scale))));
        packetStreams = Array.from({ length: laneCount }, (_, idx) => {
            const laneY = ((idx + 0.5) / laneCount) * height;
            const dir = idx % 3 === 0 ? -1 : 1;
            return {
                y: laneY,
                x: Math.random() * width,
                dir,
                speed: (1.2 + Math.random() * 2.8) * Math.sqrt(scale),
                len: 46 + Math.random() * 115,
                secondary: idx % 2 === 1,
                tag: Math.random() > 0.58 ? packetTags[idx % packetTags.length] : ''
            };
        });

        // 5. Cyber Hex Mesh grid
        hexRadius = width < 640 ? 28 : 36;
        const hexH = Math.sqrt(3) * hexRadius;
        const hexW = hexRadius * 1.5;
        hexCells = [];
        const colsH = Math.ceil(width / hexW) + 2;
        const rowsH = Math.ceil(height / hexH) + 2;
        for (let c = -1; c < colsH; c++) {
            for (let r = -1; r < rowsH; r++) {
                hexCells.push({
                    x: c * hexW,
                    y: r * hexH + (c % 2 === 0 ? 0 : hexH / 2),
                    phase: (c * 0.35) + (r * 0.28),
                    flash: Math.random() > 0.94 ? Math.random() : 0
                });
            }
        }
        hexPulses = [{ x: width * 0.5, y: height * 0.4, r: 40, speed: 1.8 }];

        // 6. Orbital Starfield
        const starCount = Math.min(130, Math.max(48, Math.floor((area / 12000) * scale)));
        stars = Array.from({ length: starCount }, (_, idx) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            z: 0.3 + Math.random() * 1.2,
            r: 0.7 + Math.random() * 1.6,
            twinkle: Math.random() * Math.PI * 2,
            twinkleSpeed: 0.015 + Math.random() * 0.03,
            secondary: idx % 3 === 0
        }));

        // 7. PCB Circuit Traces (90/45-degree routed paths + traveling signal pulses)
        const traceCount = Math.min(28, Math.max(12, Math.floor(18 * Math.sqrt(scale))));
        const step = 36;
        circuitTraces = Array.from({ length: traceCount }, (_, idx) => {
            let cx = Math.floor(Math.random() * Math.ceil(width / step)) * step;
            let cy = Math.floor(Math.random() * Math.ceil(height / step)) * step;
            const pts = [{ x: cx, y: cy }];
            const segs = 4 + Math.floor(Math.random() * 4);
            let dir = Math.floor(Math.random() * 4);
            for (let s = 0; s < segs; s++) {
                const len = (2 + Math.floor(Math.random() * 4)) * step;
                if (dir === 0) cx += len;
                else if (dir === 1) cy += len;
                else if (dir === 2) cx -= len;
                else cy -= len;
                pts.push({ x: cx, y: cy });
                // 45-degree chamfer jog on alternate turns
                if (s % 2 === 0) {
                    cx += (Math.random() > 0.5 ? 1 : -1) * step;
                    cy += (Math.random() > 0.5 ? 1 : -1) * step;
                    pts.push({ x: cx, y: cy });
                }
                dir = (dir + (Math.random() > 0.5 ? 1 : 3)) % 4;
            }
            return {
                pts,
                progress: Math.random(),
                speed: (0.0028 + Math.random() * 0.004) * Math.sqrt(scale),
                secondary: idx % 2 === 1
            };
        });
    }

    function initCanvas() {
        if (!canvas || !ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildModeState();
    }

    function drawTopology(ts) {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        const maxDist = 148;

        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;

            for (let j = i + 1; j < nodes.length; j++) {
                const other = nodes[j];
                const dist = Math.hypot(n.x - other.x, n.y - other.y);
                if (dist < maxDist) {
                    const alpha = Math.min(0.32, (1 - dist / maxDist) * 0.15 * scale);
                    ctx.strokeStyle = `rgba(${themeRgb.primary}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(n.x, n.y);
                    ctx.lineTo(other.x, other.y);
                    ctx.stroke();
                }
            }

            const pDist = Math.hypot(n.x - pointer.x, n.y - pointer.y);
            if (pDist < 185) {
                const pAlpha = Math.min(0.45, (1 - pDist / 185) * 0.28 * scale);
                ctx.strokeStyle = `rgba(${themeRgb.secondary}, ${pAlpha.toFixed(3)})`;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(pointer.x, pointer.y);
                ctx.stroke();
            }

            ctx.fillStyle = n.color;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
            ctx.fill();

            // Subtle router heartbeat ring on select hub nodes
            if (i % 7 === 0) {
                const ring = ((ts * 0.0008 + n.pulse) % 1);
                ctx.strokeStyle = `rgba(${themeRgb.secondary}, ${((1 - ring) * 0.24 * scale).toFixed(3)})`;
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.radius + ring * 13, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        // Glowing packets gliding between connected nodes
        for (const pkt of topoPackets) {
            const a = nodes[pkt.a];
            const b = nodes[pkt.b];
            if (!a || !b || pkt.a === pkt.b || Math.hypot(a.x - b.x, a.y - b.y) > maxDist * 1.4) {
                pkt.a = Math.floor(Math.random() * nodes.length);
                pkt.b = Math.floor(Math.random() * nodes.length);
                pkt.t = 0;
                continue;
            }
            pkt.t += pkt.speed;
            if (pkt.t >= 1) {
                pkt.a = pkt.b;
                pkt.b = Math.floor(Math.random() * nodes.length);
                pkt.t = 0;
            }
            const px = a.x + (b.x - a.x) * pkt.t;
            const py = a.y + (b.y - a.y) * pkt.t;
            ctx.fillStyle = `rgba(${themeRgb.secondary}, ${Math.min(0.92, 0.72 * scale).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawMatrix(timestamp) {
        const scale = getIntensityScale();
        const interval = bgIntensity === 'intense' ? 34 : (bgIntensity === 'subtle' ? 56 : 42);
        if (timestamp - lastMatrixTick < interval) return;
        lastMatrixTick = timestamp;

        ctx.fillStyle = `rgba(${themeRgb.base}, ${bgIntensity === 'subtle' ? '0.2' : '0.14'})`;
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${matrixFontSize}px "JetBrains Mono", monospace`;

        for (let i = 0; i < matrixDrops.length; i++) {
            const drop = matrixDrops[i];
            const text = matrixChars.charAt(Math.floor(Math.random() * matrixChars.length));
            const x = i * matrixFontSize;
            const y = drop.y * matrixFontSize;

            if (drop.bright) {
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.75, 0.56 * scale).toFixed(3)})`;
            } else {
                ctx.fillStyle = i % 3 === 0
                    ? `rgba(${themeRgb.secondary}, ${Math.min(0.7, 0.48 * scale).toFixed(3)})`
                    : `rgba(${themeRgb.primary}, ${Math.min(0.65, 0.44 * scale).toFixed(3)})`;
            }
            ctx.fillText(text, x, y);

            if (y > height && Math.random() > 0.972) {
                drop.y = 0;
                drop.bright = Math.random() > 0.74;
            }
            drop.y += drop.speed;
        }
    }

    function drawRadar() {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        const cx = width > 900 ? width * 0.64 : width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.min(width, height) * 0.58;

        // Concentric range rings
        const ringCount = 5;
        for (let r = 1; r <= ringCount; r++) {
            const radius = (maxR / ringCount) * r;
            ctx.strokeStyle = `rgba(${themeRgb.primary}, ${(0.11 * scale).toFixed(3)})`;
            ctx.lineWidth = r === ringCount ? 1.3 : 1;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Crosshairs & degree ticks
        ctx.strokeStyle = `rgba(${themeRgb.primary}, ${(0.08 * scale).toFixed(3)})`;
        ctx.lineWidth = 1;
        for (let a = 0; a < 4; a++) {
            const ang = (a * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(ang) * maxR, cy - Math.sin(ang) * maxR);
            ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
            ctx.stroke();
        }

        // Rotating sonar phosphor wedge
        radarAngle = (radarAngle + 0.011 * Math.sqrt(scale)) % (Math.PI * 2);
        const sweepSpan = 0.62;
        const slices = 18;
        for (let s = 0; s < slices; s++) {
            const start = radarAngle - (sweepSpan * (s + 1)) / slices;
            const end = radarAngle - (sweepSpan * s) / slices;
            const alpha = ((1 - s / slices) * 0.14 * scale);
            ctx.fillStyle = `rgba(${themeRgb.secondary}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, maxR, start, end);
            ctx.closePath();
            ctx.fill();
        }

        // Crisp leading sweep needle
        ctx.strokeStyle = `rgba(${themeRgb.secondary}, ${Math.min(0.75, 0.5 * scale).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(radarAngle) * maxR, cy + Math.sin(radarAngle) * maxR);
        ctx.stroke();

        // Target / NOC Blips illuminated by sweep arm
        ctx.font = '10px "JetBrains Mono", monospace';
        for (const blip of radarBlips) {
            let diff = radarAngle - blip.angle;
            while (diff < 0) diff += Math.PI * 2;
            if (diff < 0.09) {
                blip.glow = 1;
            } else {
                blip.glow = Math.max(0, blip.glow - 0.008);
            }
            if (blip.glow <= 0.02) continue;

            const bx = cx + Math.cos(blip.angle) * (blip.distRatio * maxR);
            const by = cy + Math.sin(blip.angle) * (blip.distRatio * maxR);
            const col = blip.isAlert ? themeRgb.secondary : themeRgb.primary;

            ctx.fillStyle = `rgba(${col}, ${(blip.glow * 0.8 * scale).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = `rgba(${col}, ${(blip.glow * 0.42 * scale).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(bx, by, 2.6 + (1 - blip.glow) * 14, 0, Math.PI * 2);
            ctx.stroke();

            if (blip.glow > 0.35 && width > 640) {
                ctx.fillStyle = `rgba(${col}, ${(blip.glow * 0.55 * scale).toFixed(3)})`;
                ctx.fillText(blip.tag, bx + 8, by + 3);
            }
        }
    }

    function drawPackets() {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        ctx.font = '10px "JetBrains Mono", monospace';

        for (const st of packetStreams) {
            // Subtle backbone fiber rail
            ctx.strokeStyle = `rgba(${themeRgb.primary}, ${(0.055 * scale).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, st.y);
            ctx.lineTo(width, st.y);
            ctx.stroke();

            // Move packet streak
            st.x += st.speed * st.dir;
            if (st.dir > 0 && st.x - st.len > width) st.x = -20;
            if (st.dir < 0 && st.x + st.len < 0) st.x = width + 20;

            const tailX = st.x - st.len * st.dir;
            const col = st.secondary ? themeRgb.secondary : themeRgb.primary;
            const grad = ctx.createLinearGradient(tailX, st.y, st.x, st.y);
            grad.addColorStop(0, `rgba(${col}, 0)`);
            grad.addColorStop(0.75, `rgba(${col}, ${(0.32 * scale).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${col}, ${Math.min(0.85, 0.65 * scale).toFixed(3)})`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(tailX, st.y);
            ctx.lineTo(st.x, st.y);
            ctx.stroke();

            // Bright packet head
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.8, 0.55 * scale).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(st.x, st.y, 2, 0, Math.PI * 2);
            ctx.fill();

            if (st.tag && width > 640) {
                ctx.fillStyle = `rgba(${col}, ${(0.36 * scale).toFixed(3)})`;
                ctx.fillText(st.tag, st.x + (st.dir > 0 ? 7 : -32), st.y - 4);
            }
        }
    }

    function drawHexPath(cx, cy, r) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const ang = (Math.PI / 3) * i;
            const px = cx + r * Math.cos(ang);
            const py = cy + r * Math.sin(ang);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawHexGrid(ts) {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        const t = ts * 0.0012;

        // Expanding security scan ripple
        for (const p of hexPulses) {
            p.r += p.speed * Math.sqrt(scale);
            if (p.r > Math.hypot(width, height) * 0.9) {
                p.r = 20;
                p.x = width * (0.25 + Math.random() * 0.5);
                p.y = height * (0.25 + Math.random() * 0.5);
            }
        }

        for (const cell of hexCells) {
            const wave = (Math.sin(cell.phase + t) + 1) * 0.5;
            const pDist = Math.hypot(cell.x - pointer.x, cell.y - pointer.y);
            const hoverBoost = pDist < 170 ? (1 - pDist / 170) * 0.45 : 0;

            let rippleBoost = 0;
            for (const p of hexPulses) {
                const d = Math.abs(Math.hypot(cell.x - p.x, cell.y - p.y) - p.r);
                if (d < 55) rippleBoost = Math.max(rippleBoost, (1 - d / 55) * 0.34);
            }

            if (cell.flash > 0) {
                cell.flash = Math.max(0, cell.flash - 0.01);
            } else if (Math.random() > 0.9994) {
                cell.flash = 0.7;
            }

            const strokeAlpha = Math.min(0.42, (0.045 + wave * 0.045 + rippleBoost + hoverBoost) * scale);
            drawHexPath(cell.x, cell.y, hexRadius - 2);
            ctx.strokeStyle = `rgba(${hoverBoost > 0.1 || rippleBoost > 0.1 ? themeRgb.secondary : themeRgb.primary}, ${strokeAlpha.toFixed(3)})`;
            ctx.lineWidth = hoverBoost > 0.15 ? 1.2 : 0.85;
            ctx.stroke();

            const fillEnergy = hoverBoost * 0.42 + rippleBoost * 0.25 + cell.flash * 0.22;
            if (fillEnergy > 0.03) {
                ctx.fillStyle = `rgba(${themeRgb.primary}, ${Math.min(0.24, fillEnergy * scale).toFixed(3)})`;
                ctx.fill();
            }
        }
    }

    function drawConstellation(ts) {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        const cx = width * 0.5;
        const cy = height * 0.5;
        const pxOff = pointer.x > -1000 ? ((pointer.x - cx) / width) * 18 : 0;
        const pyOff = pointer.y > -1000 ? ((pointer.y - cy) / height) * 18 : 0;

        // Subtle orbital telemetry arcs
        ctx.strokeStyle = `rgba(${themeRgb.primary}, ${(0.075 * scale).toFixed(3)})`;
        ctx.lineWidth = 1;
        for (let k = 1; k <= 3; k++) {
            const rad = Math.min(width, height) * (0.22 * k);
            const rot = ts * 0.00009 * (k % 2 === 0 ? -1 : 1);
            ctx.beginPath();
            ctx.arc(cx - pxOff * 0.4, cy - pyOff * 0.4, rad, rot, rot + Math.PI * 1.15);
            ctx.stroke();
        }

        for (const s of stars) {
            s.twinkle += s.twinkleSpeed;
            s.y -= 0.08 * s.z * Math.sqrt(scale);
            if (s.y < -4) {
                s.y = height + 4;
                s.x = Math.random() * width;
            }
            const alpha = Math.min(0.85, (0.24 + (Math.sin(s.twinkle) + 1) * 0.28) * scale);
            const col = s.secondary ? themeRgb.secondary : themeRgb.primary;
            ctx.fillStyle = `rgba(${col}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(s.x - pxOff * s.z, s.y - pyOff * s.z, s.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawCircuit() {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();

        for (const tr of circuitTraces) {
            const pts = tr.pts;
            const col = tr.secondary ? themeRgb.secondary : themeRgb.primary;

            // Copper trace line
            ctx.strokeStyle = `rgba(${col}, ${(0.14 * scale).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();

            // Solder pads at ends
            for (const endPt of [pts[0], pts[pts.length - 1]]) {
                ctx.fillStyle = `rgba(${col}, ${(0.28 * scale).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(endPt.x, endPt.y, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(${col}, ${(0.45 * scale).toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // Moving electric signal pulse along segments
            tr.progress = (tr.progress + tr.speed) % 1;
            const totalSegs = pts.length - 1;
            const scaled = tr.progress * totalSegs;
            const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
            const localT = scaled - segIdx;
            const a = pts[segIdx];
            const b = pts[segIdx + 1];
            const px = a.x + (b.x - a.x) * localT;
            const py = a.y + (b.y - a.y) * localT;

            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, 0.65 * scale).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 2.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(${col}, ${(0.26 * scale).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 7.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawCyberWave() {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        const horizonY = height * 0.44;
        const vanishX = width * 0.5 + (pointer.x > -1000 ? (pointer.x - width * 0.5) * 0.08 : 0);

        // Glowing horizon haze
        const haze = ctx.createLinearGradient(0, horizonY - 70, 0, horizonY + 120);
        haze.addColorStop(0, 'rgba(0, 0, 0, 0)');
        haze.addColorStop(0.5, `rgba(${themeRgb.primary}, ${(0.12 * scale).toFixed(3)})`);
        haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, horizonY - 70, width, 190);

        // Horizon baseline
        ctx.strokeStyle = `rgba(${themeRgb.secondary}, ${(0.34 * scale).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.stroke();

        // Perspective radiating longitude grid lines
        const cols = 18;
        ctx.strokeStyle = `rgba(${themeRgb.primary}, ${(0.15 * scale).toFixed(3)})`;
        ctx.lineWidth = 1;
        for (let i = -cols; i <= cols; i++) {
            const bottomX = vanishX + i * (width / 7.5);
            ctx.beginPath();
            ctx.moveTo(vanishX + i * 18, horizonY);
            ctx.lineTo(bottomX, height + 20);
            ctx.stroke();
        }

        // Flowing perspective latitude rows
        cyberWaveOffset = (cyberWaveOffset + 0.014 * Math.sqrt(scale)) % 1;
        const rows = 14;
        for (let r = 0; r < rows; r++) {
            const t = (r + cyberWaveOffset) / rows;
            const depth = Math.pow(t, 2.35);
            const y = horizonY + depth * (height - horizonY + 24);
            const alpha = Math.min(0.45, (0.06 + depth * 0.28) * scale);
            ctx.strokeStyle = r % 3 === 0
                ? `rgba(${themeRgb.secondary}, ${alpha.toFixed(3)})`
                : `rgba(${themeRgb.primary}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.8 + depth * 0.9;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
    }

    function drawDnaHelix(ts) {
        ctx.clearRect(0, 0, width, height);
        const scale = getIntensityScale();
        const t = ts * 0.0014 * Math.sqrt(scale);
        const count = width < 640 ? 22 : 36;
        const amp = Math.min(115, height * 0.16);
        const midY = height * 0.52;
        const padX = -20;
        const spanX = width + 40;

        for (let i = 0; i < count; i++) {
            const frac = i / (count - 1);
            const x = padX + frac * spanX;
            const phase = frac * Math.PI * 3.4 - t;
            const y1 = midY + Math.sin(phase) * amp;
            const y2 = midY + Math.sin(phase + Math.PI) * amp;
            const depth1 = (Math.cos(phase) + 1) * 0.5;
            const depth2 = (Math.cos(phase + Math.PI) + 1) * 0.5;

            // Cross-link rung
            ctx.strokeStyle = `rgba(${themeRgb.primary}, ${(0.11 * scale).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, y1);
            ctx.lineTo(x, y2);
            ctx.stroke();

            // Strand 1 node
            ctx.fillStyle = `rgba(${themeRgb.primary}, ${(Math.min(0.85, (0.22 + depth1 * 0.52) * scale)).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y1, 2.2 + depth1 * 2.6, 0, Math.PI * 2);
            ctx.fill();

            // Strand 2 node
            ctx.fillStyle = `rgba(${themeRgb.secondary}, ${(Math.min(0.85, (0.22 + depth2 * 0.52) * scale)).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y2, 2.2 + depth2 * 2.6, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function animateCanvas(timestamp) {
        if (!ctx || canvasMode === 'minimal') {
            canvasRafId = null;
            return;
        }
        if (!document.hidden) {
            switch (canvasMode) {
                case 'matrix': drawMatrix(timestamp); break;
                case 'radar': drawRadar(); break;
                case 'packets': drawPackets(); break;
                case 'hexgrid': drawHexGrid(timestamp); break;
                case 'constellation': drawConstellation(timestamp); break;
                case 'circuit': drawCircuit(); break;
                case 'cyberwave': drawCyberWave(); break;
                case 'dna': drawDnaHelix(timestamp); break;
                case 'topology':
                default:
                    drawTopology(timestamp);
                    break;
            }
        }
        canvasRafId = requestAnimationFrame(animateCanvas);
    }

    function applyBackgroundMode(mode, intensity = null, notify = false) {
        const nextMode = BG_MODE_META[mode] ? mode : 'topology';
        const nextIntensity = intensity && INTENSITY_FACTORS[intensity] ? intensity : bgIntensity;
        const intensityChanged = nextIntensity !== bgIntensity;
        const modeChanged = nextMode !== canvasMode;

        canvasMode = nextMode;
        bgIntensity = nextIntensity;

        if (ctx) {
            if (modeChanged || intensityChanged) {
                ctx.clearRect(0, 0, width, height);
                buildModeState();
                lastMatrixTick = 0;
            }

            if (canvasMode === 'minimal' || prefersReducedMotion) {
                if (canvasRafId) {
                    cancelAnimationFrame(canvasRafId);
                    canvasRafId = null;
                }
                ctx.clearRect(0, 0, width, height);
            } else if (!canvasRafId) {
                canvasRafId = requestAnimationFrame(animateCanvas);
            }
        }

        if (notify) {
            showToast(`Visual mode: ${BG_MODE_META[canvasMode].label}`);
        }
        return canvasMode;
    }

    // Boot theme & background mode cleanly from <head> pre-resolved snapshot
    const preResolvedTheme = document.documentElement.getAttribute('data-theme');
    applyTheme(themeLabels[preResolvedTheme] ? preResolvedTheme : 'blue', false, false);

    if (canvas && ctx && !prefersReducedMotion) {
        initCanvas();
        applyBackgroundMode(canvasMode, bgIntensity, false);

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(initCanvas, 150);
        });
    }

    /* ======================================================================
       4. True 3D Interactive Responsive Portrait (Spring Physics + Glare)
       ====================================================================== */
    const portraitStage = document.getElementById('portrait-3d-stage');
    const portraitGlare = document.getElementById('portrait-glare');

    if (portraitStage && !prefersReducedMotion) {
        let targetRX = 0;
        let targetRY = 0;
        let currentRX = 0;
        let currentRY = 0;
        let targetGX = 50;
        let targetGY = 30;
        let currentGX = 50;
        let currentGY = 30;
        let isInteracting = false;
        let isDragging = false;
        let hasInteracted = false;

        const maxTilt = 12.5;

        function markInteracted() {
            hasInteracted = true;
        }

        function setTiltFromPoint(clientX, clientY) {
            const rect = portraitStage.getBoundingClientRect();
            const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
            const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

            targetRY = nx * maxTilt;
            targetRX = -ny * maxTilt;
            targetGX = ((nx + 1) / 2) * 100;
            targetGY = ((ny + 1) / 2) * 100;
            markInteracted();
        }

        portraitStage.addEventListener('pointerenter', (e) => {
            if (e.pointerType === 'mouse') {
                isInteracting = true;
                portraitStage.style.setProperty('--glare-opacity', '0.52');
            }
        });

        portraitStage.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse' || isDragging) {
                isInteracting = true;
                setTiltFromPoint(e.clientX, e.clientY);
            }
        });

        portraitStage.addEventListener('pointerdown', (e) => {
            isDragging = true;
            isInteracting = true;
            portraitStage.classList.add('is-dragging');
            portraitStage.style.setProperty('--glare-opacity', '0.58');
            setTiltFromPoint(e.clientX, e.clientY);
        });

        const releaseTilt = () => {
            isDragging = false;
            isInteracting = false;
            portraitStage.classList.remove('is-dragging');
            portraitStage.style.setProperty('--glare-opacity', '0.18');
            targetRX = 0;
            targetRY = 0;
            targetGX = 50;
            targetGY = 28;
        };

        portraitStage.addEventListener('pointerleave', releaseTilt);
        window.addEventListener('pointerup', () => {
            if (isDragging) releaseTilt();
        });

        // Keyboard accessibility for 3D tilt
        portraitStage.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') { isInteracting = true; targetRY = maxTilt * 0.75; }
            else if (e.key === 'ArrowLeft') { isInteracting = true; targetRY = -maxTilt * 0.75; }
            else if (e.key === 'ArrowUp') { isInteracting = true; targetRX = maxTilt * 0.75; }
            else if (e.key === 'ArrowDown') { isInteracting = true; targetRX = -maxTilt * 0.75; }
            else return;
            e.preventDefault();
            markInteracted();
        });

        portraitStage.addEventListener('blur', releaseTilt);

        function animatePortrait(ts) {
            if (!document.hidden) {
                let desiredRX = targetRX;
                let desiredRY = targetRY;

                // Subtle idle 3D ambient breathing when not actively hovered
                if (!isInteracting) {
                    const t = ts * 0.0011;
                    desiredRX = Math.sin(t) * 2.4;
                    desiredRY = Math.cos(t * 0.85) * 3.1;
                    targetGX = 50 + Math.cos(t * 0.85) * 18;
                    targetGY = 32 + Math.sin(t) * 12;
                }

                currentRX += (desiredRX - currentRX) * 0.1;
                currentRY += (desiredRY - currentRY) * 0.1;
                currentGX += (targetGX - currentGX) * 0.12;
                currentGY += (targetGY - currentGY) * 0.12;

                portraitStage.style.transform =
                    `rotateX(${currentRX.toFixed(2)}deg) rotateY(${currentRY.toFixed(2)}deg)`;

                if (portraitGlare) {
                    portraitGlare.style.setProperty('--gx', `${currentGX.toFixed(1)}%`);
                    portraitGlare.style.setProperty('--gy', `${currentGY.toFixed(1)}%`);
                }
            }
            requestAnimationFrame(animatePortrait);
        }

        requestAnimationFrame(animatePortrait);
    }

    /* ======================================================================
       5. Admin-Controlled Desktop Cursor Themes & Card Spotlight Tracking
       Themes: aura | cyber-ring | crosshair | neon-trail | terminal-block | native
       ====================================================================== */
    const VALID_CURSOR_THEMES = new Set(['aura', 'cyber-ring', 'crosshair', 'neon-trail', 'terminal-block', 'native']);
    let activeCursorTheme = VALID_CURSOR_THEMES.has(window.__BOOT_CURSOR_THEME__) ? window.__BOOT_CURSOR_THEME__ : 'aura';

    const isTouchOnlyDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const canUseCustomCursor = !prefersReducedMotion && !isTouchOnlyDevice;
    let cursorGlowEl = null;
    let cursorLayerEl = null;
    let cursorOuterEl = null;
    let cursorDotEl = null;
    let cursorCrossEl = null;
    let cursorTermEl = null;
    let trailCanvas = null;
    let trailCtx = null;
    let trailParticles = [];
    let cursorRafId = null;
    let smoothX = -999;
    let smoothY = -999;
    let mouseVisible = false;

    function resizeTrailCanvas() {
        if (!trailCanvas || !trailCtx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        trailCanvas.width = Math.floor(window.innerWidth * dpr);
        trailCanvas.height = Math.floor(window.innerHeight * dpr);
        trailCanvas.style.width = `${window.innerWidth}px`;
        trailCanvas.style.height = `${window.innerHeight}px`;
        trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ensureCursorDom() {
        if (!canUseCustomCursor || cursorLayerEl) return;

        cursorGlowEl = document.createElement('div');
        cursorGlowEl.className = 'cursor-glow';
        cursorGlowEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(cursorGlowEl);

        trailCanvas = document.createElement('canvas');
        trailCanvas.className = 'cursor-trail-canvas';
        trailCanvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(trailCanvas);
        trailCtx = trailCanvas.getContext('2d');
        resizeTrailCanvas();
        window.addEventListener('resize', resizeTrailCanvas);

        cursorLayerEl = document.createElement('div');
        cursorLayerEl.className = 'cursor-layer';
        cursorLayerEl.setAttribute('aria-hidden', 'true');
        cursorLayerEl.innerHTML = `
            <div class="cursor-ring-outer" style="opacity:0"></div>
            <div class="cursor-ring-dot" style="opacity:0"></div>
            <div class="cursor-crosshair" style="opacity:0"><span class="cursor-crosshair-ring"></span></div>
            <div class="cursor-term-block" style="opacity:0"><span>&gt;_</span><span class="ctb-caret"></span></div>
        `;
        document.body.appendChild(cursorLayerEl);

        cursorOuterEl = cursorLayerEl.querySelector('.cursor-ring-outer');
        cursorDotEl = cursorLayerEl.querySelector('.cursor-ring-dot');
        cursorCrossEl = cursorLayerEl.querySelector('.cursor-crosshair');
        cursorTermEl = cursorLayerEl.querySelector('.cursor-term-block');
    }

    function setCursorHoverState(isHovering) {
        cursorOuterEl?.classList.toggle('is-hover', isHovering);
        cursorCrossEl?.classList.toggle('is-hover', isHovering);
        cursorTermEl?.classList.toggle('is-hover', isHovering);
    }

    function spawnClickRipple(x, y) {
        if (!canUseCustomCursor) return;
        if (!['cyber-ring', 'crosshair', 'neon-trail', 'terminal-block'].includes(activeCursorTheme)) return;
        const rip = document.createElement('span');
        rip.className = 'cursor-click-ripple';
        rip.style.left = `${x}px`;
        rip.style.top = `${y}px`;
        document.body.appendChild(rip);
        setTimeout(() => rip.remove(), 460);
    }

    function animateCursorLoop() {
        if (!canUseCustomCursor || activeCursorTheme === 'native') {
            cursorRafId = null;
            return;
        }

        if (!document.hidden) {
            if (mouseVisible) {
                smoothX += (pointer.x - smoothX) * 0.2;
                smoothY += (pointer.y - smoothY) * 0.2;

                if (activeCursorTheme === 'cyber-ring' && cursorOuterEl) {
                    cursorOuterEl.style.transform = `translate3d(${smoothX.toFixed(1)}px, ${smoothY.toFixed(1)}px, 0)`;
                } else if (activeCursorTheme === 'terminal-block' && cursorTermEl) {
                    cursorTermEl.style.transform = `translate3d(${smoothX.toFixed(1)}px, ${smoothY.toFixed(1)}px, 0)`;
                }
            }

            if (activeCursorTheme === 'neon-trail' && trailCtx) {
                trailCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
                for (let i = trailParticles.length - 1; i >= 0; i--) {
                    const p = trailParticles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.life -= 0.038;
                    p.size *= 0.96;
                    if (p.life <= 0.02) {
                        trailParticles.splice(i, 1);
                        continue;
                    }
                    const col = p.secondary ? themeRgb.secondary : themeRgb.primary;
                    trailCtx.fillStyle = `rgba(${col}, ${(p.life * 0.85).toFixed(3)})`;
                    trailCtx.beginPath();
                    trailCtx.arc(p.x, p.y, Math.max(0.8, p.size), 0, Math.PI * 2);
                    trailCtx.fill();
                }
            }
        }

        cursorRafId = requestAnimationFrame(animateCursorLoop);
    }

    function applyCursorTheme(themeName) {
        const next = VALID_CURSOR_THEMES.has(themeName) ? themeName : 'aura';
        activeCursorTheme = next;

        if (!canUseCustomCursor) return;
        ensureCursorDom();

        const hideNative = next === 'cyber-ring' || next === 'crosshair';
        document.documentElement.classList.toggle('custom-cursor-hide', hideNative);

        if (cursorGlowEl) cursorGlowEl.style.display = next === 'aura' ? 'block' : 'none';
        if (trailCanvas) {
            trailCanvas.style.display = next === 'neon-trail' ? 'block' : 'none';
            if (next !== 'neon-trail' && trailCtx) {
                trailParticles = [];
                trailCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            }
        }

        if (cursorOuterEl) cursorOuterEl.style.display = next === 'cyber-ring' ? 'block' : 'none';
        if (cursorDotEl) cursorDotEl.style.display = next === 'cyber-ring' ? 'block' : 'none';
        if (cursorCrossEl) cursorCrossEl.style.display = next === 'crosshair' ? 'block' : 'none';
        if (cursorTermEl) cursorTermEl.style.display = next === 'terminal-block' ? 'inline-flex' : 'none';

        if (['cyber-ring', 'neon-trail', 'terminal-block'].includes(next)) {
            if (!cursorRafId) cursorRafId = requestAnimationFrame(animateCursorLoop);
        } else if (cursorRafId) {
            cancelAnimationFrame(cursorRafId);
            cursorRafId = null;
        }
    }

    if (canUseCustomCursor) {
        applyCursorTheme(activeCursorTheme);

        const interactiveSel = 'a, button, [role="button"], .term-chip, .filter-btn, .tab-btn, .project-card, input[type="submit"], label.toggle-row';

        document.addEventListener('mousemove', (e) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            if (!mouseVisible) {
                mouseVisible = true;
                smoothX = e.clientX;
                smoothY = e.clientY;
                if (cursorOuterEl) cursorOuterEl.style.opacity = '1';
                if (cursorDotEl) cursorDotEl.style.opacity = '1';
                if (cursorCrossEl) cursorCrossEl.style.opacity = '1';
                if (cursorTermEl) cursorTermEl.style.opacity = '1';
            }

            if (activeCursorTheme === 'aura' && cursorGlowEl) {
                cursorGlowEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
            } else if (activeCursorTheme === 'cyber-ring' && cursorDotEl) {
                cursorDotEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
            } else if (activeCursorTheme === 'crosshair' && cursorCrossEl) {
                cursorCrossEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
            } else if (activeCursorTheme === 'neon-trail') {
                for (let k = 0; k < 2; k++) {
                    trailParticles.push({
                        x: e.clientX + (Math.random() - 0.5) * 4,
                        y: e.clientY + (Math.random() - 0.5) * 4,
                        vx: (Math.random() - 0.5) * 1.1,
                        vy: (Math.random() - 0.5) * 1.1,
                        size: 2.2 + Math.random() * 2.6,
                        life: 1,
                        secondary: Math.random() > 0.45
                    });
                }
                if (trailParticles.length > 75) trailParticles.splice(0, trailParticles.length - 75);
            }

            setCursorHoverState(Boolean(e.target?.closest?.(interactiveSel)));
        }, { passive: true });

        document.addEventListener('mousedown', (e) => {
            cursorOuterEl?.classList.add('is-down');
            cursorCrossEl?.classList.add('is-down');
            spawnClickRipple(e.clientX, e.clientY);
        });

        document.addEventListener('mouseup', () => {
            cursorOuterEl?.classList.remove('is-down');
            cursorCrossEl?.classList.remove('is-down');
        });

        document.addEventListener('mouseleave', () => {
            pointer.x = -9999;
            pointer.y = -9999;
            mouseVisible = false;
            if (cursorOuterEl) cursorOuterEl.style.opacity = '0';
            if (cursorDotEl) cursorDotEl.style.opacity = '0';
            if (cursorCrossEl) cursorCrossEl.style.opacity = '0';
            if (cursorTermEl) cursorTermEl.style.opacity = '0';
        });

        document.querySelectorAll('.spotlight-card').forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
                card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
            }, { passive: true });
        });
    }

    /* ======================================================================
       6. Typing Role Animation
       ====================================================================== */
    const typingEl = document.querySelector('.typing-text');
        let roles = [
            'NOC Operations Engineer',
            'Software Tester (SQA) @ BornoSoft',
            'Full-Stack MERN Developer',
            'Aspiring Penetration Tester',
            'Aspiring DevOps Engineer'
        ];
        window.__setTypingRoles = (nextRoles) => {
            if (Array.isArray(nextRoles) && nextRoles.length) {
                roles = nextRoles.filter(Boolean);
            }
        };

    if (typingEl) {
        if (prefersReducedMotion) {
            typingEl.textContent = roles[0] || '';
        } else {
            let roleIdx = 0;
            let charIdx = 0;
            let deleting = false;

            const tickTyping = () => {
                if (!roles.length) return;
                roleIdx = roleIdx % roles.length;
                const current = roles[roleIdx];
                charIdx = deleting ? Math.max(0, charIdx - 1) : Math.min(current.length, charIdx + 1);
                typingEl.textContent = current.slice(0, charIdx);

                if (!deleting && charIdx === current.length) {
                    deleting = true;
                    setTimeout(tickTyping, 1900);
                } else if (deleting && charIdx === 0) {
                    deleting = false;
                    roleIdx = (roleIdx + 1) % roles.length;
                    setTimeout(tickTyping, 380);
                } else {
                    setTimeout(tickTyping, deleting ? 36 : 80);
                }
            };

            setTimeout(tickTyping, 450);
        }
    }

    /* ======================================================================
       7. Modals: Project Dossier & CV Preview
       ====================================================================== */
    const projectDetails = {
        barter: {
            category: 'FULL STACK // MERN',
            title: 'BARTER',
            subtitle: 'Decentralized Peer-to-Peer Skill Exchange Platform',
            description: 'BARTER empowers individuals to exchange expertise directly without monetary barriers. Users list skills they offer, discover skills they want to learn, and match seamlessly through a structured peer-to-peer workflow.',
            highlights: [
                'Full MERN architecture with modular REST API endpoints and schema validation',
                'Peer-to-peer skill discovery, user profile matching, and exchange request flows',
                'Responsive React interface designed for smooth onboarding and session tracking',
                'Zero-currency barter model built to promote community learning and collaboration'
            ],
            tech: ['MongoDB', 'Express.js', 'React', 'Node.js', 'REST API'],
            github: 'https://barter-nvob4yher-rob2305341207-gifs-projects.vercel.app/',
            ctaLabel: 'Open Live Demo'
        },
        shopper: {
            category: 'SYSTEMS // PURE C',
            title: 'SHOPPER',
            subtitle: 'Lightweight Retail Billing & Accounting Software',
            description: 'SHOPPER is a fast, low-overhead desktop billing and inventory utility written in pure C for retail shopkeepers who need reliable point-of-sale accounting even on minimal hardware.',
            highlights: [
                'Engineered in pure C with deterministic memory handling and instant CLI execution',
                'Persistent binary/text File I/O storage for product catalogs, invoices, and sales records',
                'Automated bill generation, item lookup, totals, and daily transaction summaries',
                'Zero external runtime dependencies — runs smoothly on lightweight desktop systems'
            ],
            tech: ['C Programming', 'File I/O', 'Data Structures', 'Desktop CLI'],
            github: 'https://github.com/rob2305341207'
        },
        onudaan: {
            category: 'FULL STACK // VERIFICATION',
            title: 'ONUDAAN',
            subtitle: 'QR-Based Beneficiary Verification & Story Tracking',
            description: 'ONUDAAN brings transparency and accountability to charitable aid distribution by combining secure authentication, unique QR identity verification, and verified beneficiary story tracking.',
            highlights: [
                'Unique QR code generation & scanning workflow to verify beneficiary identities quickly',
                'Role-based authentication to safeguard sensitive beneficiary records and distribution logs',
                'Full-stack MERN backend ensuring transparent tracking from onboarding to aid delivery',
                'Designed to prevent duplicate claims and strengthen donor trust through verified stories'
            ],
            tech: ['MongoDB', 'Express.js', 'React', 'Node.js', 'QR Code', 'Auth'],
            github: 'https://github.com/rob2305341207'
        }
    };

    const projectModal = document.getElementById('project-modal');
    const modalCloseBtn = document.getElementById('modal-close');
    const modalCategory = document.getElementById('modal-category');
    const modalTitle = document.getElementById('modal-title');
    const modalSubtitle = document.getElementById('modal-subtitle');
    const modalCoverWrap = document.getElementById('modal-cover-wrap');
    const modalCoverImg = document.getElementById('modal-cover-img');
    const modalDesc = document.getElementById('modal-desc');
    const modalHighlights = document.getElementById('modal-highlights');
    const modalTech = document.getElementById('modal-tech');
    const modalGithub = document.getElementById('modal-github');
    const modalContactBtn = document.querySelector('.modal-contact-btn');

    const cvModal = document.getElementById('cv-modal');
    const openCvModalBtn = document.getElementById('open-cv-modal-btn');
    const cvModalCloseBtn = document.getElementById('cv-modal-close');

    let activeModalProject = null;

    function syncBodyScrollLock() {
        const anyOpen = document.querySelector('.modal-backdrop.open');
        document.body.style.overflow = anyOpen ? 'hidden' : '';
    }

    function openProjectModal(projectKey) {
        const data = projectDetails[projectKey];
        if (!data || !projectModal) return;

        activeModalProject = data.title;
        modalCategory.textContent = data.category;
        modalTitle.textContent = data.title;
        modalSubtitle.textContent = data.subtitle;
        if (modalCoverWrap && modalCoverImg) {
            if (data.imageUrl) {
                modalCoverImg.src = data.imageUrl;
                modalCoverImg.alt = `${data.title} preview`;
                modalCoverWrap.classList.remove('cms-hidden');
            } else {
                modalCoverImg.src = '';
                modalCoverWrap.classList.add('cms-hidden');
            }
        }
        modalDesc.textContent = data.description;
        modalGithub.href = data.github;
        const modalCtaSpan = modalGithub.querySelector('span');
        if (modalCtaSpan) modalCtaSpan.textContent = data.ctaLabel || 'View on GitHub';
        modalHighlights.innerHTML = data.highlights.map(i => `<li>${escapeHtml(i)}</li>`).join('');
        modalTech.innerHTML = data.tech.map(t => `<span>${escapeHtml(t)}</span>`).join('');

        projectModal.classList.add('open');
        projectModal.setAttribute('aria-hidden', 'false');
        syncBodyScrollLock();
        modalCloseBtn?.focus();
    }

    function closeProjectModal() {
        projectModal?.classList.remove('open');
        projectModal?.setAttribute('aria-hidden', 'true');
        syncBodyScrollLock();
    }

    function openCvModal() {
        if (!cvModal) return;
        cvModal.classList.add('open');
        cvModal.setAttribute('aria-hidden', 'false');
        syncBodyScrollLock();
        cvModalCloseBtn?.focus();
    }

    function closeCvModal() {
        cvModal?.classList.remove('open');
        cvModal?.setAttribute('aria-hidden', 'true');
        syncBodyScrollLock();
    }

    document.querySelectorAll('.open-modal-btn').forEach((btn) => {
        btn.addEventListener('click', () => openProjectModal(btn.dataset.project));
    });

    modalCloseBtn?.addEventListener('click', closeProjectModal);
    projectModal?.addEventListener('click', (e) => {
        if (e.target === projectModal) closeProjectModal();
    });

    modalContactBtn?.addEventListener('click', () => {
        closeProjectModal();
        const subjectInput = document.getElementById('sender-subject');
        if (subjectInput && activeModalProject) {
            subjectInput.value = `Inquiry regarding ${activeModalProject} project`;
        }
    });

    openCvModalBtn?.addEventListener('click', openCvModal);
    cvModalCloseBtn?.addEventListener('click', closeCvModal);
    cvModal?.addEventListener('click', (e) => {
        if (e.target === cvModal) closeCvModal();
    });

    /* ======================================================================
       8. Spotlight Command Palette (Ctrl + K / ⌘K)
       ====================================================================== */
    const cmdBackdrop = document.getElementById('cmd-palette');
    const cmdSearchInput = document.getElementById('cmd-search-input');
    const cmdList = document.getElementById('cmd-list');
    const openCmdBtn = document.getElementById('open-cmd-btn');

    const cmdItems = [
        { label: 'Download CV (PDF)', tag: 'Resume', icon: 'fa-file-arrow-down', run: triggerCvDownload },
        { label: 'Preview CV / Resume', tag: 'Resume', icon: 'fa-file-lines', run: openCvModal },
        { label: 'Copy Email Address', tag: 'Action', icon: 'fa-envelope', run: () => copyToClipboard(liveCmsData?.contact?.email || 'khaledbinarob@gmail.com', 'Email') },
        { label: 'Copy Phone Number', tag: 'Action', icon: 'fa-phone', run: () => copyToClipboard(liveCmsData?.contact?.phone || '+880 1608-253426', 'Phone') },
        { label: 'Focus Interactive Terminal', tag: 'CLI', icon: 'fa-terminal', run: () => {
            const term = document.getElementById('interactive-terminal');
            term?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => terminalInput?.focus(), 420);
        }},
        { label: 'Terminal: Run Nmap Port Scan', tag: 'CLI', icon: 'fa-radar', run: () => {
            document.getElementById('interactive-terminal')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            runTerminalCommand('nmap');
        }},
        { label: 'Terminal: Run NOC Traceroute', tag: 'CLI', icon: 'fa-route', run: () => {
            document.getElementById('interactive-terminal')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            runTerminalCommand('traceroute');
        }},
        { label: 'Terminal: Expand Fullscreen Console', tag: 'CLI', icon: 'fa-expand', run: () => toggleTerminalExpand(true) },
        ...Object.entries(themeLabels).map(([key, label]) => ({
            label: `Theme: ${label}`,
            tag: 'Color',
            icon: 'fa-palette',
            run: () => applyTheme(key, true, true)
        })),
        ...Object.entries(BG_MODE_META).map(([key, meta]) => ({
            label: `Visual Mode: ${meta.label}`,
            tag: 'Effect',
            icon: meta.icon,
            run: () => applyBackgroundMode(key, null, true)
        })),
        { label: 'Open Project: BARTER', tag: 'Project', icon: 'fa-exchange-alt', run: () => openProjectModal('barter') },
        { label: 'Open Project: SHOPPER', tag: 'Project', icon: 'fa-calculator', run: () => openProjectModal('shopper') },
        { label: 'Open Project: ONUDAAN', tag: 'Project', icon: 'fa-qrcode', run: () => openProjectModal('onudaan') },
        { label: 'Go to About & Journey', tag: 'Section', icon: 'fa-user', run: () => document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth' }) },
        { label: 'Go to Services & Capabilities', tag: 'Section', icon: 'fa-layer-group', run: () => document.querySelector('#capabilities')?.scrollIntoView({ behavior: 'smooth' }) },
        { label: 'Go to Featured Projects', tag: 'Section', icon: 'fa-folder-open', run: () => document.querySelector('#projects')?.scrollIntoView({ behavior: 'smooth' }) },
        { label: 'Go to Skills & Languages', tag: 'Section', icon: 'fa-microchip', run: () => document.querySelector('#skills')?.scrollIntoView({ behavior: 'smooth' }) },
        { label: 'Go to Contact Form', tag: 'Section', icon: 'fa-paper-plane', run: () => document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' }) }
    ];

    let filteredCmds = [...cmdItems];
    let selectedCmdIdx = 0;

    function renderCmdList() {
        if (!cmdList) return;
        if (filteredCmds.length === 0) {
            cmdList.innerHTML = `<li class="cmd-empty">No matching command found.</li>`;
            return;
        }
        cmdList.innerHTML = filteredCmds.map((item, idx) => `
            <li class="cmd-item ${idx === selectedCmdIdx ? 'selected' : ''}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === selectedCmdIdx}">
                <div class="cmd-item-left">
                    <i class="fas ${item.icon}"></i>
                    <span>${escapeHtml(item.label)}</span>
                </div>
                <span class="cmd-item-tag">${escapeHtml(item.tag)}</span>
            </li>
        `).join('');

        cmdList.querySelectorAll('.cmd-item').forEach((li) => {
            li.addEventListener('click', () => {
                const idx = Number(li.dataset.cmdIdx);
                executeCmd(idx);
            });
            li.addEventListener('mouseenter', () => {
                selectedCmdIdx = Number(li.dataset.cmdIdx);
                cmdList.querySelectorAll('.cmd-item').forEach((el, i) => {
                    el.classList.toggle('selected', i === selectedCmdIdx);
                });
            });
        });
    }

    function executeCmd(idx) {
        const chosen = filteredCmds[idx];
        closeCmdPalette();
        if (chosen) chosen.run();
    }

    function getVisibleCmdItems() {
        return cmdItems.filter(item => {
            if (!viewerThemeSwitchEnabled && item.tag === 'Color') return false;
            if (!viewerModeSwitchEnabled && item.tag === 'Effect') return false;
            return true;
        });
    }

    function openCmdPalette() {
        if (!cmdBackdrop) return;
        filteredCmds = getVisibleCmdItems();
        selectedCmdIdx = 0;
        if (cmdSearchInput) cmdSearchInput.value = '';
        renderCmdList();
        cmdBackdrop.classList.add('open');
        cmdBackdrop.setAttribute('aria-hidden', 'false');
        syncBodyScrollLock();
        playCyberTick('open');
        setTimeout(() => cmdSearchInput?.focus(), 60);
    }

    function closeCmdPalette() {
        if (cmdBackdrop?.classList.contains('open')) playCyberTick('close');
        cmdBackdrop?.classList.remove('open');
        cmdBackdrop?.setAttribute('aria-hidden', 'true');
        syncBodyScrollLock();
    }

    openCmdBtn?.addEventListener('click', openCmdPalette);
    cmdBackdrop?.addEventListener('click', (e) => {
        if (e.target === cmdBackdrop) closeCmdPalette();
    });

    cmdSearchInput?.addEventListener('input', () => {
        const q = cmdSearchInput.value.trim().toLowerCase();
        filteredCmds = getVisibleCmdItems().filter(
            item => item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)
        );
        selectedCmdIdx = 0;
        renderCmdList();
    });

    cmdSearchInput?.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (filteredCmds.length) {
                selectedCmdIdx = (selectedCmdIdx + 1) % filteredCmds.length;
                renderCmdList();
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (filteredCmds.length) {
                selectedCmdIdx = (selectedCmdIdx - 1 + filteredCmds.length) % filteredCmds.length;
                renderCmdList();
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            executeCmd(selectedCmdIdx);
        }
    });

    // Global keyboard shortcuts (Ctrl+K / Cmd+K & Escape)
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (cmdBackdrop?.classList.contains('open')) {
                closeCmdPalette();
            } else {
                closeProjectModal();
                closeCvModal();
                openCmdPalette();
            }
        } else if (e.key === 'Escape') {
            if (terminalWindow?.classList.contains('is-expanded')) toggleTerminalExpand(false);
            if (cmdBackdrop?.classList.contains('open')) closeCmdPalette();
            if (projectModal?.classList.contains('open')) closeProjectModal();
            if (cvModal?.classList.contains('open')) closeCvModal();
            closeThemePopover();
            closeMobileMenu();
        }
    });

    /* ======================================================================
       9. Advanced Interactive Hero Terminal (Virtual FS + Cyber/NOC Tools)
       ====================================================================== */
    const terminalWindow = document.getElementById('interactive-terminal');
    const terminalOutput = document.getElementById('terminal-output');
    const terminalForm = document.getElementById('terminal-form');
    const terminalInput = document.getElementById('terminal-input');
    const terminalGhost = document.getElementById('terminal-ghost');
    const terminalInputPrompt = document.getElementById('terminal-input-prompt');
    const terminalClearBtn = document.getElementById('terminal-clear-btn');
    const terminalExpandBtn = document.getElementById('terminal-expand-btn');
    const terminalChips = document.querySelectorAll('.term-chip');

    const commandHistory = [];
    let historyCursor = -1;
    let currentDir = '~';
    let activeStreamTimers = [];
    const terminalBootTime = Date.now();

    const sectionAliases = {
        home: '#home',
        about: '#about',
        services: '#capabilities',
        capabilities: '#capabilities',
        skills: '#skills',
        projects: '#projects',
        contact: '#contact'
    };

    const availableCommands = [
        'help', 'neofetch', 'whoami', 'nmap', 'scan', 'pentest', 'traceroute', 'cidr',
        'htop', 'netstat', 'whois', 'hash', 'base64', 'b64', 'quote', 'sfx', 'banner',
        'ls', 'll', 'pwd', 'cd', 'cat', 'tree', 'skills', 'experience',
        'education', 'projects', 'open', 'cv', 'resume', 'theme', 'mode',
        'matrix', 'awards', 'languages', 'contact', 'social', 'goto',
        'ping', 'history', 'date', 'uptime', 'sudo', 'clear'
    ];

    function toggleTerminalExpand(forceState = null) {
        if (!terminalWindow) return;
        const next = forceState === null ? !terminalWindow.classList.contains('is-expanded') : Boolean(forceState);
        terminalWindow.classList.toggle('is-expanded', next);
        const icon = terminalExpandBtn?.querySelector('i');
        if (icon) {
            icon.className = next ? 'fas fa-compress' : 'fas fa-expand';
        }
        terminalExpandBtn?.setAttribute('title', next ? 'Collapse terminal (Esc)' : 'Expand terminal');
        document.body.style.overflow = next ? 'hidden' : '';
        if (next) setTimeout(() => terminalInput?.focus(), 60);
    }

    terminalExpandBtn?.addEventListener('click', () => toggleTerminalExpand());

    function getPromptString() {
        return `guest@khaled:${currentDir}$`;
    }

    function updatePromptUi() {
        if (terminalInputPrompt) terminalInputPrompt.textContent = getPromptString();
    }

    function abortRunningStreams(silent = false) {
        if (!activeStreamTimers.length) return false;
        activeStreamTimers.forEach(id => clearTimeout(id));
        activeStreamTimers = [];
        if (!silent) {
            appendTerminalEntry(null, `<div class="term-warn">^C Process terminated by user.</div>`);
        }
        return true;
    }

    function streamTerminalLines(rawCmd, lines, delayMs = 155) {
        abortRunningStreams(true);
        if (!terminalOutput) return;

        const cmdLine = document.createElement('div');
        cmdLine.className = 'term-line';
        cmdLine.innerHTML = `<span class="term-prompt">${escapeHtml(getPromptString())}</span> <span class="term-cmd">${escapeHtml(rawCmd)}</span>`;
        terminalOutput.appendChild(cmdLine);

        const block = document.createElement('div');
        block.className = 'term-block';
        terminalOutput.appendChild(block);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;

        lines.forEach((html, idx) => {
            const id = setTimeout(() => {
                const row = document.createElement('div');
                row.innerHTML = html;
                block.appendChild(row);
                terminalOutput.scrollTop = terminalOutput.scrollHeight;
                if (idx === lines.length - 1) activeStreamTimers = [];
            }, idx * delayMs);
            activeStreamTimers.push(id);
        });
    }

    function getVirtualFilesystem() {
        const email = liveCmsData?.contact?.email || 'khaledbinarob@gmail.com';
        const phone = liveCmsData?.contact?.phone || '+880 1608-253426';
        const loc = liveCmsData?.contact?.location || 'Ashulia, Savar, Dhaka (1349)';
        const projItems = liveCmsData?.projects?.items || Object.entries(projectDetails).map(([id, p]) => ({
            id,
            title: p.title,
            subtitle: p.subtitle,
            summary: p.description,
            tech: p.tech,
            url: p.github
        }));

        const projectsDir = {};
        projItems.forEach((p) => {
            const slug = String(p.id || p.title || 'project').toLowerCase().replace(/[^a-z0-9_-]/g, '');
            projectsDir[`${slug}.md`] = `# ${p.title} — ${p.subtitle || ''}\nStack : ${(p.tech || []).join(', ')}\nURL   : ${p.url || 'N/A'}\n\n${p.description || p.summary || ''}`;
        });

        const stack = (liveCmsData?.skills?.coreStack || ['Winbox', 'Wireshark', 'Burp Suite', 'Nmap', 'MERN', 'Linux', 'SQA']).join(', ');

        return {
            'README.md': `# Khaled Bin A. Rob\nRole      : Software Tester (SQA) @ BornoSoft | 3.5+ yrs NOC Ops\nEducation : B.Sc. in SWE (Cyber Security Major) @ DIU\nLocation  : ${loc}\nFocus     : Penetration Testing, Network Security, DevOps & Full-Stack\n\nTip: Run 'nmap', 'traceroute', 'cidr 192.168.10.45/26', or 'cv'.`,
            'profile.json': JSON.stringify({
                name: 'Khaled Bin A. Rob',
                role: 'Software Tester @ BornoSoft',
                nocExperience: '3.5+ years',
                degree: 'B.Sc. SWE (Cyber Security) @ DIU',
                theme: activeThemeName,
                status: 'ONLINE'
            }, null, 2),
            'skills.yml': `noc_networking:\n  - Winbox, OLT Config, Billing Server, Cisco Packet Tracer, Nmap\ncybersecurity:\n  - Wireshark, Burp Suite, SQLmap, Nikto, Autopsy, Metasploit, OWASP Top 10\nengineering_sqa:\n  - ${stack}`,
            'certs.txt': `[CERT] Cybersecurity & Ethical Hacking — Ostad\n[CERT] Intro to Hacking & Bug Bounty — Ostad\n[HONOR] Idea Poster Presentation — Data Science Club, DIU\n[HONOR] Robo Soccer Competition — BUET Robotics Club`,
            'contact.vcard': `BEGIN:VCARD\nFN:Khaled Bin A. Rob\nEMAIL:${email}\nTEL:${phone}\nADR:${loc}\nURL:https://khaledbinarob.onrender.com/\nEND:VCARD`,
            'Khaled_Bin_A_Rob_CV.pdf': '__CV_BINARY__',
            '.secret': '__HONEYPOT__',
            'projects': projectsDir
        };
    }

    function calculateCidr(cidrInput) {
        const clean = String(cidrInput || '192.168.10.45/26').trim();
        const match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
        if (!match) return null;
        const octets = match.slice(1, 5).map(Number);
        const prefix = Number(match[5]);
        if (octets.some(o => o < 0 || o > 255) || prefix < 0 || prefix > 32) return null;

        const ipInt = (((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0);
        const maskInt = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
        const wildcardInt = (~maskInt) >>> 0;
        const networkInt = (ipInt & maskInt) >>> 0;
        const broadcastInt = (networkInt | wildcardInt) >>> 0;

        const toIp = (n) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
        const totalAddrs = Math.pow(2, 32 - prefix);
        const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalAddrs - 2);
        const firstHost = prefix >= 31 ? networkInt : (networkInt + 1) >>> 0;
        const lastHost = prefix >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;

        let ipClass = 'A';
        if (octets[0] >= 128 && octets[0] <= 191) ipClass = 'B';
        else if (octets[0] >= 192 && octets[0] <= 223) ipClass = 'C';
        else if (octets[0] >= 224 && octets[0] <= 239) ipClass = 'D (Multicast)';
        else if (octets[0] >= 240) ipClass = 'E (Reserved)';

        const isPrivate =
            octets[0] === 10 ||
            (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
            (octets[0] === 192 && octets[1] === 168);

        return {
            input: `${toIp(ipInt)}/${prefix}`,
            network: `${toIp(networkInt)}/${prefix}`,
            broadcast: toIp(broadcastInt),
            netmask: toIp(maskInt),
            wildcard: toIp(wildcardInt),
            range: `${toIp(firstHost)} — ${toIp(lastHost)}`,
            usable: usableHosts.toLocaleString(),
            scope: isPrivate ? 'RFC1918 Private' : (octets[0] === 127 ? 'Loopback' : 'Public Routable'),
            ipClass
        };
    }

    function getAutocompleteSuggestion(rawVal) {
        if (!rawVal) return '';
        const lower = rawVal.toLowerCase();
        const parts = rawVal.split(/\s+/);

        if (parts.length === 1 && !rawVal.endsWith(' ')) {
            const match = availableCommands.find(c => c.startsWith(lower));
            return match && match !== lower ? match : '';
        }

        const cmd = parts[0].toLowerCase();
        const partialArg = parts.slice(1).join(' ').toLowerCase();

        let candidates = [];
        if (cmd === 'open') candidates = Object.keys(projectDetails);
        else if (cmd === 'goto') candidates = Object.keys(sectionAliases);
        else if (cmd === 'theme' && viewerThemeSwitchEnabled) candidates = Object.keys(themeLabels);
        else if (cmd === 'mode' && viewerModeSwitchEnabled) candidates = Object.keys(BG_MODE_META);
        else if (cmd === 'cat') {
            const vfs = getVirtualFilesystem();
            if (currentDir === '~/projects') {
                candidates = Object.keys(vfs.projects);
            } else {
                candidates = [
                    ...Object.keys(vfs).filter(k => k !== 'projects' && !k.startsWith('.')),
                    ...Object.keys(vfs.projects).map(f => `projects/${f}`)
                ];
            }
        } else if (cmd === 'cd') {
            candidates = currentDir === '~/projects' ? ['..', '~'] : ['projects', '~'];
        } else if (cmd === 'base64' || cmd === 'b64') {
            candidates = ['encode ', 'decode '];
        } else if (cmd === 'cv' || cmd === 'resume') {
            candidates = ['download'];
        }

        const found = candidates.find(c => c.toLowerCase().startsWith(partialArg));
        if (!found) return '';
        return `${parts[0]} ${found}`;
    }

    function updateGhostHint() {
        if (!terminalGhost || !terminalInput) return;
        const val = terminalInput.value;
        const suggestion = getAutocompleteSuggestion(val);
        if (suggestion && suggestion.toLowerCase().startsWith(val.toLowerCase()) && suggestion.length > val.length) {
            terminalGhost.textContent = val + suggestion.slice(val.length);
        } else {
            terminalGhost.textContent = '';
        }
    }

    function appendTerminalEntry(rawCmd, htmlContent) {
        if (!terminalOutput) return;
        if (rawCmd !== null) {
            const cmdLine = document.createElement('div');
            cmdLine.className = 'term-line';
            cmdLine.innerHTML = `<span class="term-prompt">${escapeHtml(getPromptString())}</span> <span class="term-cmd">${escapeHtml(rawCmd)}</span>`;
            terminalOutput.appendChild(cmdLine);
        }

        if (htmlContent) {
            const block = document.createElement('div');
            block.className = 'term-block';
            block.innerHTML = htmlContent;
            terminalOutput.appendChild(block);
        }

        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }

    function renderAsciiBar(pct, widthChars = 16) {
        const filled = Math.round((pct / 100) * widthChars);
        return `[${'█'.repeat(filled)}${'░'.repeat(Math.max(0, widthChars - filled))}] ${pct}%`;
    }

    async function runTerminalCommand(rawInput) {
        const trimmed = rawInput.trim();
        if (!trimmed) return;

        commandHistory.push(trimmed);
        historyCursor = commandHistory.length;
        updateGhostHint();

        const parts = trimmed.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const rawArg = parts.slice(1).join(' ');
        const arg = rawArg.toLowerCase();

        switch (cmd) {
            case 'help':
                appendTerminalEntry(trimmed, `
                    <div class="term-highlight">Core Portfolio Commands:</div>
                    <div class="term-grid-row"><span class="term-key">neofetch</span><span>System specs &amp; engineer card</span></div>
                    <div class="term-grid-row"><span class="term-key">whoami / whois</span><span>Identity card or domain registry dossier</span></div>
                    <div class="term-grid-row"><span class="term-key">cv [download]</span><span>Preview CV modal or trigger instant PDF download</span></div>
                    <div class="term-grid-row"><span class="term-key">projects / open</span><span>List builds or run <span class="term-highlight">open barter</span></span></div>
                    <div class="term-grid-row"><span class="term-key">skills / awards</span><span>Tech stack, certs &amp; competition honors</span></div>
                    <div class="term-grid-row"><span class="term-key">experience</span><span>BornoSoft (SQA) &amp; Explore Online ISP (NOC)</span></div>
                    <div class="term-grid-row"><span class="term-key">education</span><span>DIU B.Sc. SWE (Cyber Security) &amp; HSC</span></div>
                    <div class="term-grid-row"><span class="term-key">contact / goto</span><span>Contact details or jump (<span class="term-highlight">goto projects</span>)</span></div>
                    <div class="term-highlight" style="margin-top:8px;">Advanced Cyber &amp; NOC Lab Tools:</div>
                    <div class="term-grid-row"><span class="term-key">nmap / pentest</span><span>Live animated port scan or OWASP security audit</span></div>
                    <div class="term-grid-row"><span class="term-key">traceroute</span><span>Animated 6-hop BGP/NOC packet trace</span></div>
                    <div class="term-grid-row"><span class="term-key">cidr &lt;ip/pfx&gt;</span><span>Real IPv4 subnet calculator (<span class="term-highlight">cidr 10.0.0.1/24</span>)</span></div>
                    <div class="term-grid-row"><span class="term-key">hash &lt;text&gt;</span><span>Live Web Crypto SHA-256 &amp; SHA-1 digest</span></div>
                    <div class="term-grid-row"><span class="term-key">b64 enc/dec</span><span>Base64 encoder &amp; decoder (<span class="term-highlight">b64 encode hi</span>)</span></div>
                    <div class="term-grid-row"><span class="term-key">htop / quote</span><span>Live telemetry load meters or cyber engineering quote</span></div>
                    <div class="term-grid-row"><span class="term-key">sfx on / off</span><span>Toggle subtle sci-fi UI micro-sound effects</span></div>
                    <div class="term-grid-row"><span class="term-key">ls / cd / cat</span><span>Virtual Linux filesystem (<span class="term-highlight">cat README.md</span>, <span class="term-highlight">tree</span>)</span></div>
                    <div class="term-info" style="margin-top:6px;">Shortcuts: <span class="term-highlight">Tab</span> autocomplete &bull; <span class="term-highlight">&uarr;/&darr;</span> history &bull; <span class="term-highlight">Ctrl+L</span> clear &bull; <span class="term-highlight">Ctrl+C</span> abort</div>
                `);
                break;

            case 'banner':
                appendTerminalEntry(trimmed, `
                    <pre class="term-pre"> _  ___   _    _    _     _____ ____    ____   ___  ____
| |/ / | | |  / \\  | |   | ____|  _ \\  |  _ \\ / _ \\| __ )
| ' /| |_| | / _ \\ | |   |  _| | | | | | |_) | | | |  _ \\
| . \\|  _  |/ ___ \\| |___| |___| |_| |_|  _ &lt;| |_| | |_) |
|_|\\_\\_| |_/_/   \\_\\_____|_____|____/(_)_| \\_\\\\___/|____/
    [ NOC OPERATIONS // SQA // CYBER SECURITY // MERN ]</pre>
                `);
                break;

            case 'neofetch':
                appendTerminalEntry(trimmed, `
                    <pre class="term-pre"> _  __ ____   khaled@midnight-ops
| |/ /|  _ \\  -------------------
| ' / | |_) | Role    : NOC Ops &amp; SQA Tester @ BornoSoft
| . \\ |  _ &lt;  Degree  : B.Sc. SWE (Cyber Security) @ DIU
|_|\\_\\|_| \\_\\ Exp     : 3.5+ yrs ISP Network Ops
              Theme   : ${escapeHtml(themeLabels[activeThemeName] || activeThemeName)}
              Stack   : MERN, C, Linux, SQA, Security
              Resume  : ${escapeHtml(CV_DOWNLOAD_NAME)}</pre>
                `);
                break;

            case 'nmap':
            case 'scan': {
                const target = rawArg.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 48) || 'khaledbinarob.onrender.com';
                streamTerminalLines(trimmed, [
                    `<span class="term-info">Starting Nmap 7.95 ( https://nmap.org ) — scanning <span class="term-highlight">${escapeHtml(target)}</span></span>`,
                    `<span class="term-info">Initiating SYN Stealth Scan against ${escapeHtml(target)} [6 ports]...</span>`,
                    `<div class="term-table-row"><span class="term-key">PORT</span><span class="term-key">STATE</span><span class="term-key">SERVICE / CAPABILITY</span></div>`,
                    `<div class="term-table-row"><span class="term-highlight">22/tcp</span><span class="term-ok">open</span><span>ssh-noc (MikroTik Winbox, OLT, ISP Ops)</span></div>`,
                    `<div class="term-table-row"><span class="term-highlight">80/tcp</span><span class="term-ok">open</span><span>http-mern (React, Node.js, Express, MongoDB)</span></div>`,
                    `<div class="term-table-row"><span class="term-highlight">443/tcp</span><span class="term-ok">open</span><span>https-tls13 (Hardened Portfolio &amp; /admin CMS)</span></div>`,
                    `<div class="term-table-row"><span class="term-highlight">8080/tcp</span><span class="term-ok">open</span><span>sqa-runner (Functional, Regression &amp; API QA)</span></div>`,
                    `<div class="term-table-row"><span class="term-highlight">8443/tcp</span><span class="term-ok">open</span><span>sec-lab (Burp Suite, Wireshark, OWASP Top 10)</span></div>`,
                    `<div class="term-table-row"><span class="term-highlight">9090/tcp</span><span class="term-ok">open</span><span>devops-metrics (Linux, CI/CD, Upstash Redis)</span></div>`,
                    `<span class="term-ok">[OK] Nmap done: 1 IP address (1 host up) — 0 critical CVEs found.</span>`
                ], 140);
                break;
            }

            case 'pentest': {
                const target = rawArg.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 48) || 'khaledbinarob.onrender.com';
                streamTerminalLines(trimmed, [
                    `<span class="term-highlight">[RECON] Launching OWASP Top 10 Passive Audit on ${escapeHtml(target)}...</span>`,
                    `<span class="term-info">[1/5] TLS/HTTPS Cipher Check .................. <span class="term-ok">PASS (TLS 1.3 + Secure Cookies)</span></span>`,
                    `<span class="term-info">[2/5] Auth &amp; Rate-Limit Probe ................. <span class="term-ok">PASS (scrypt + HMAC-SHA256 + IP Limit)</span></span>`,
                    `<span class="term-info">[3/5] Injection &amp; XSS Sanitization ............ <span class="term-ok">PASS (Strict Output Escaping)</span></span>`,
                    `<span class="term-info">[4/5] Sensitive File Exposure (/lib, .env) .... <span class="term-ok">PASS (403 Forbidden Enforced)</span></span>`,
                    `<span class="term-info">[5/5] Media Magic-Byte Upload Verification .... <span class="term-ok">PASS (MIME + Binary Signature)</span></span>`,
                    `<span class="term-ok">[RESULT] Security Score: A+ (99/100) — Hardened by Khaled Bin A. Rob.</span>`
                ], 200);
                break;
            }

            case 'quote': {
                const quotes = [
                    '“Security is not a product, it is a continuous process.” — Bruce Schneier',
                    '“First, solve the problem. Then, write the code.” — John Johnson',
                    '“Amateurs hack systems, professionals hack people — engineers defend both.”',
                    '“Uptime is earned in the quiet hours of monitoring, not during outages.” — NOC Ethos',
                    '“Quality is never an accident; it is always the result of intelligent effort.” — SQA Craft'
                ];
                const pick = quotes[Math.floor(Math.random() * quotes.length)];
                appendTerminalEntry(trimmed, `<div class="term-highlight">${escapeHtml(pick)}</div>`);
                break;
            }

            case 'sfx': {
                const eng = window.KhaledSoundEngine;
                if (arg === 'on' || arg === 'enable') {
                    soundFxEnabled = true;
                    userMutedSfx = false;
                    eng?.configure({ enabled: true, userMuted: false });
                    syncHudSfxBtn();
                    playCyberTick('success');
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Premium UI sound effects enabled.</div>`);
                } else if (arg === 'off' || arg === 'disable' || arg === 'mute') {
                    userMutedSfx = true;
                    eng?.configure({ userMuted: true });
                    syncHudSfxBtn();
                    appendTerminalEntry(trimmed, `<div class="term-info">[OK] UI sound effects muted.</div>`);
                } else if (arg === 'test') {
                    eng?.previewPack(eng.getState().pack);
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Playing preview sample...</div>`);
                } else {
                    userMutedSfx = !userMutedSfx;
                    if (!userMutedSfx && !soundFxEnabled) soundFxEnabled = true;
                    eng?.configure({ enabled: soundFxEnabled, userMuted: userMutedSfx });
                    syncHudSfxBtn();
                    if (!userMutedSfx) playCyberTick('success');
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] UI sound effects: ${!userMutedSfx ? 'ON' : 'MUTED'} (run <span class="term-highlight">sfx on</span>, <span class="term-highlight">sfx off</span>, or <span class="term-highlight">sfx test</span>).</div>`);
                }
                break;
            }

            case 'traceroute': {
                const dest = rawArg.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 48) || 'khaledbinarob.onrender.com';
                streamTerminalLines(trimmed, [
                    `<span class="term-info">traceroute to <span class="term-highlight">${escapeHtml(dest)}</span>, 6 hops max, 60 byte packets</span>`,
                    `<span class="term-info"> 1  visitor-gateway.local (192.168.1.1)       <span class="term-ok">1.42 ms</span>  1.18 ms</span>`,
                    `<span class="term-info"> 2  bdix-edge-rtr01.dhaka.net (103.4.145.1)   <span class="term-ok">6.84 ms</span>  6.51 ms</span>`,
                    `<span class="term-info"> 3  explore-isp-noc.core (10.35.0.12)         <span class="term-ok">11.20 ms</span> 10.95 ms [3.5+ yrs NOC]</span>`,
                    `<span class="term-info"> 4  bornosoft-sqa-lab.savar (10.88.4.2)       <span class="term-ok">14.63 ms</span> 14.12 ms [SQA Active]</span>`,
                    `<span class="term-info"> 5  diu-cybersec-swe.edu (172.16.23.90)       <span class="term-ok">18.04 ms</span> 17.88 ms [B.Sc. SWE]</span>`,
                    `<span class="term-ok"> 6  ${escapeHtml(dest)} [TLS 1.3]  21.37 ms — Trace complete (0% loss).</span>`
                ], 190);
                break;
            }

            case 'cidr': {
                const res = calculateCidr(rawArg || '192.168.10.45/26');
                if (!res) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: cidr &lt;ipv4/prefix&gt; &mdash; Example: <span class="term-highlight">cidr 192.168.10.45/26</span> or <span class="term-highlight">cidr 10.0.0.1/22</span></div>`);
                } else {
                    appendTerminalEntry(trimmed, `
                        <div class="term-highlight">IPv4 CIDR Subnet Analysis (${escapeHtml(res.input)}):</div>
                        <div class="term-grid-row"><span class="term-key">Network ID</span><span class="term-ok">${escapeHtml(res.network)}</span></div>
                        <div class="term-grid-row"><span class="term-key">Subnet Mask</span><span>${escapeHtml(res.netmask)}</span></div>
                        <div class="term-grid-row"><span class="term-key">Wildcard</span><span>${escapeHtml(res.wildcard)}</span></div>
                        <div class="term-grid-row"><span class="term-key">Broadcast</span><span>${escapeHtml(res.broadcast)}</span></div>
                        <div class="term-grid-row"><span class="term-key">Host Range</span><span class="term-highlight">${escapeHtml(res.range)}</span></div>
                        <div class="term-grid-row"><span class="term-key">Usable Hosts</span><span>${escapeHtml(res.usable)} &nbsp;(${escapeHtml(res.scope)}, Class ${escapeHtml(res.ipClass)})</span></div>
                    `);
                }
                break;
            }

            case 'hash': {
                if (!rawArg) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: hash &lt;text&gt; &mdash; Example: <span class="term-highlight">hash khaled-noc-sec</span></div>`);
                    break;
                }
                if (window.crypto?.subtle) {
                    const bytes = new TextEncoder().encode(rawArg);
                    const [sha256Buf, sha1Buf] = await Promise.all([
                        crypto.subtle.digest('SHA-256', bytes),
                        crypto.subtle.digest('SHA-1', bytes)
                    ]);
                    const toHex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
                    appendTerminalEntry(trimmed, `
                        <div class="term-highlight">Cryptographic Digest for "${escapeHtml(rawArg)}":</div>
                        <div class="term-grid-row"><span class="term-key">SHA-256</span><span class="term-ok" style="word-break:break-all;">${toHex(sha256Buf)}</span></div>
                        <div class="term-grid-row"><span class="term-key">SHA-1</span><span class="term-info" style="word-break:break-all;">${toHex(sha1Buf)}</span></div>
                    `);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Web Crypto requires HTTPS or localhost.</div>`);
                }
                break;
            }

            case 'base64':
            case 'b64': {
                const sub = (parts[1] || '').toLowerCase();
                const payload = parts.slice(2).join(' ');
                if (!payload || !['encode', 'enc', 'decode', 'dec'].includes(sub)) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: b64 &lt;encode|decode&gt; &lt;text&gt; &mdash; Example: <span class="term-highlight">b64 encode Hello NOC</span></div>`);
                    break;
                }
                try {
                    if (sub === 'encode' || sub === 'enc') {
                        const encoded = btoa(unescape(encodeURIComponent(payload)));
                        appendTerminalEntry(trimmed, `<div class="term-ok">[ENCODED] <span class="term-highlight" style="word-break:break-all;">${escapeHtml(encoded)}</span></div>`);
                    } else {
                        const decoded = decodeURIComponent(escape(atob(payload)));
                        appendTerminalEntry(trimmed, `<div class="term-ok">[DECODED] <span class="term-highlight" style="word-break:break-all;">${escapeHtml(decoded)}</span></div>`);
                    }
                } catch {
                    appendTerminalEntry(trimmed, `<div class="term-err">[ERR] Invalid Base64 input string.</div>`);
                }
                break;
            }

            case 'htop':
            case 'netstat':
            case 'uptime': {
                const upSec = Math.max(1, Math.floor((Date.now() - terminalBootTime) / 1000));
                const conn = navigator.connection || {};
                const netDesc = conn.effectiveType ? `${conn.effectiveType.toUpperCase()} (${conn.rtt || '?'}ms RTT)` : 'Broadband / Active';
                const screenDesc = `${window.innerWidth}x${window.innerHeight} @ ${window.devicePixelRatio || 1}x`;
                appendTerminalEntry(trimmed, `
                    <div class="term-highlight">NOC Live Telemetry &amp; Capability Load:</div>
                    <div class="term-meter-row"><span class="term-meter-label">NOC &amp; Routing</span><span class="term-meter-bar">${renderAsciiBar(95)}</span></div>
                    <div class="term-meter-row"><span class="term-meter-label">SQA &amp; QA Ops</span><span class="term-meter-bar">${renderAsciiBar(92)}</span></div>
                    <div class="term-meter-row"><span class="term-meter-label">Cyber Security</span><span class="term-meter-bar">${renderAsciiBar(88)}</span></div>
                    <div class="term-meter-row"><span class="term-meter-label">MERN Stack</span><span class="term-meter-bar">${renderAsciiBar(86)}</span></div>
                    <div class="term-meter-row"><span class="term-meter-label">DevOps &amp; AI</span><span class="term-meter-bar">${renderAsciiBar(82)}</span></div>
                    <div class="term-info" style="margin-top:6px;">
                        Session: <span class="term-ok">${upSec}s</span> &bull;
                        Viewport: <span class="term-highlight">${escapeHtml(screenDesc)}</span> &bull;
                        Link: <span class="term-ok">${escapeHtml(netDesc)}</span>
                    </div>
                `);
                break;
            }

            case 'whois':
                appendTerminalEntry(trimmed, `
                    <div class="term-highlight">WHOIS Record: khaledbinarob.onrender.com</div>
                    <div class="term-grid-row"><span class="term-key">Registrant</span><span>Khaled Bin A. Rob</span></div>
                    <div class="term-grid-row"><span class="term-key">Organization</span><span>BornoSoft (SQA) / Daffodil International University (SWE)</span></div>
                    <div class="term-grid-row"><span class="term-key">Location</span><span>Ashulia, Savar, Dhaka-1349, Bangladesh (BD)</span></div>
                    <div class="term-grid-row"><span class="term-key">Hosting</span><span>Render Cloud + Upstash Redis CMS</span></div>
                    <div class="term-grid-row"><span class="term-key">Status</span><span class="term-ok">ACTIVE // VERIFIED // OPEN_FOR_WORK</span></div>
                `);
                break;

            case 'pwd':
                appendTerminalEntry(trimmed, `<div class="term-info">/home/khaled${currentDir === '~/projects' ? '/projects' : ''}</div>`);
                break;

            case 'ls':
            case 'll': {
                const vfs = getVirtualFilesystem();
                const showAll = arg.includes('-a') || cmd === 'll';
                if (currentDir === '~/projects') {
                    const files = Object.keys(vfs.projects).map(f => `<span class="term-highlight">${escapeHtml(f)}</span>`).join(' &nbsp; ');
                    appendTerminalEntry(trimmed, `<div class="term-info">${files || '(empty)'}</div>`);
                } else {
                    const entries = Object.keys(vfs)
                        .filter(k => showAll || !k.startsWith('.'))
                        .map(k => k === 'projects'
                            ? `<span class="term-ok">projects/</span>`
                            : (k.endsWith('.pdf') ? `<span class="term-warn">${escapeHtml(k)}</span>` : `<span class="term-highlight">${escapeHtml(k)}</span>`))
                        .join(' &nbsp; ');
                    appendTerminalEntry(trimmed, `<div class="term-info">${entries}</div><div class="term-info" style="font-size:0.74rem;opacity:0.78;">Tip: Try <span class="term-highlight">cat README.md</span>, <span class="term-highlight">cat profile.json</span>, or <span class="term-highlight">cd projects</span></div>`);
                }
                break;
            }

            case 'tree': {
                const vfs = getVirtualFilesystem();
                const pFiles = Object.keys(vfs.projects);
                const treeLines = [
                    '.',
                    '├── README.md',
                    '├── profile.json',
                    '├── skills.yml',
                    '├── certs.txt',
                    '├── contact.vcard',
                    '├── Khaled_Bin_A_Rob_CV.pdf',
                    '└── projects/'
                ];
                pFiles.forEach((f, i) => {
                    treeLines.push(`    ${i === pFiles.length - 1 ? '└──' : '├──'} ${f}`);
                });
                appendTerminalEntry(trimmed, `<pre class="term-pre">${escapeHtml(treeLines.join('\n'))}</pre>`);
                break;
            }

            case 'cd': {
                if (!arg || arg === '~' || arg === '/' || (arg === '..' && currentDir === '~/projects')) {
                    currentDir = '~';
                    updatePromptUi();
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Moved to /home/khaled</div>`);
                } else if (arg === 'projects' || arg === 'projects/' || arg === './projects') {
                    currentDir = '~/projects';
                    updatePromptUi();
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Moved to /home/khaled/projects (run <span class="term-highlight">ls</span>)</div>`);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-err">cd: no such directory: ${escapeHtml(rawArg)}</div>`);
                }
                break;
            }

            case 'cat': {
                if (!rawArg) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: cat &lt;filename&gt; &mdash; Example: <span class="term-highlight">cat README.md</span></div>`);
                    break;
                }
                const vfs = getVirtualFilesystem();
                let content = null;
                if (currentDir === '~/projects') {
                    content = vfs.projects[rawArg] || vfs.projects[`${rawArg}.md`];
                } else if (rawArg.startsWith('projects/')) {
                    const subFile = rawArg.slice('projects/'.length);
                    content = vfs.projects[subFile] || vfs.projects[`${subFile}.md`];
                } else {
                    content = vfs[rawArg];
                }

                if (content === '__CV_BINARY__') {
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Binary PDF detected &mdash; launching CV Viewer...</div>`);
                    openCvModal();
                } else if (content === '__HONEYPOT__') {
                    appendTerminalEntry(trimmed, `<div class="term-err">[IDS ALERT] Honeyfile '.secret' triggered! Recon logged — nice try, ethical hacker ;)</div>`);
                } else if (typeof content === 'string') {
                    appendTerminalEntry(trimmed, `<pre class="term-pre">${escapeHtml(content)}</pre>`);
                } else if (content && typeof content === 'object') {
                    appendTerminalEntry(trimmed, `<div class="term-err">cat: ${escapeHtml(rawArg)}: Is a directory (use <span class="term-highlight">cd ${escapeHtml(rawArg)}</span>)</div>`);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-err">cat: ${escapeHtml(rawArg)}: No such file (run <span class="term-highlight">ls</span>)</div>`);
                }
                break;
            }

            case 'whoami':
                appendTerminalEntry(trimmed, `
                    <div class="term-ok">Khaled Bin A. Rob</div>
                    <div class="term-info">NOC Professional (3.5+ yrs) &bull; Software Tester @ BornoSoft &bull; B.Sc. SWE @ DIU</div>
                    <div class="term-info">Location: ${escapeHtml(liveCmsData?.contact?.location || 'Ashulia, Savar, Dhaka (1349)')}</div>
                `);
                break;

            case 'cv':
            case 'resume':
                if (arg === 'download' || arg === '-d') {
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Initiating PDF download: ${escapeHtml(CV_DOWNLOAD_NAME)}...</div>`);
                    triggerCvDownload();
                } else {
                    appendTerminalEntry(trimmed, `
                        <div class="term-ok">[OK] Opening interactive CV preview...</div>
                        <div class="term-info">Direct file: <a class="term-link" href="${escapeHtml(CV_URL)}" download="${escapeHtml(CV_DOWNLOAD_NAME)}">${escapeHtml(CV_DOWNLOAD_NAME)}</a> (or run <span class="term-highlight">cv download</span>)</div>
                    `);
                    openCvModal();
                }
                break;

            case 'theme':
                if (!viewerThemeSwitchEnabled) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">[LOCKED] Theme selection is controlled by the site administrator. Active: <span class="term-highlight">${escapeHtml(themeLabels[activeThemeName] || activeThemeName)}</span>.</div>`);
                } else if (themeLabels[arg]) {
                    applyTheme(arg, true, true);
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Active theme updated to ${escapeHtml(themeLabels[arg])}.</div>`);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: theme &lt;${Object.keys(themeLabels).join(' | ')}&gt;</div>`);
                }
                break;

            case 'mode':
            case 'matrix': {
                const targetMode = cmd === 'matrix'
                    ? (canvasMode === 'matrix' ? 'topology' : 'matrix')
                    : arg;
                if (!viewerModeSwitchEnabled) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">[LOCKED] Visual background mode is controlled by the site administrator. Active: <span class="term-highlight">${escapeHtml(BG_MODE_META[canvasMode]?.label || canvasMode)}</span>.</div>`);
                } else if (BG_MODE_META[targetMode]) {
                    applyBackgroundMode(targetMode, null, true);
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Visual background switched to ${escapeHtml(BG_MODE_META[targetMode].label)}.</div>`);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: mode &lt;${Object.keys(BG_MODE_META).join(' | ')}&gt;</div>`);
                }
                break;
            }

            case 'skills':
                appendTerminalEntry(trimmed, `
                    <div class="term-grid-row"><span class="term-key">Network/NOC</span><span>Winbox, OLT Config, Billing Server, Cisco Packet Tracer, Nmap</span></div>
                    <div class="term-grid-row"><span class="term-key">Cyber Sec</span><span class="term-highlight">Wireshark, Burp Suite, SQLmap, Nikto, Autopsy, Metasploit, OWASP Top 10</span></div>
                    <div class="term-grid-row"><span class="term-key">AI &amp; Dev</span><span>PyTorch, Pandas, Computer Vision, Deep Learning, MERN, C, SQA</span></div>
                `);
                break;

            case 'experience':
                appendTerminalEntry(trimmed, `
                    <div><span class="term-ok">[Feb 2026 - Present]</span> <strong>Software Tester</strong> @ <a class="term-link" href="https://bornosoftnr.com/" target="_blank" rel="noopener noreferrer">BornoSoft</a> (Savar, Dhaka)</div>
                    <div><span class="term-highlight">[Dec 2019 - Jun 2023]</span> <strong>Network Operator (NOC)</strong> @ <a class="term-link" href="https://www.exploreonlinebd.net/" target="_blank" rel="noopener noreferrer">Explore Online ISP</a> (Mohammadpur, Dhaka)</div>
                `);
                break;

            case 'education':
                appendTerminalEntry(trimmed, `
                    <div><span class="term-highlight">[Jun 2023 - Present]</span> B.Sc. Software Engineering (Cyber Security Major, CGPA 3.20) &mdash; <a class="term-link" href="https://www.daffodilvarsity.edu.bd/" target="_blank" rel="noopener noreferrer">DIU</a></div>
                    <div><span class="term-info">[May 2018 - Jun 2020]</span> HSC Science (GPA 3.92) &mdash; <a class="term-link" href="https://www.hajigonjdc.edu.bd/" target="_blank" rel="noopener noreferrer">Haziganj Degree College</a></div>
                `);
                break;

            case 'projects':
                if (liveCmsData?.projects?.items?.length) {
                    const rows = liveCmsData.projects.items.map((p, i) =>
                        `<div><span class="term-highlight">${i + 1}. ${escapeHtml(p.title)}</span> &mdash; ${escapeHtml(p.subtitle)} (${escapeHtml((p.tech || []).join(', '))})</div>`
                    ).join('');
                    const firstSlug = escapeHtml(String(liveCmsData.projects.items[0].id || '').toLowerCase());
                    appendTerminalEntry(trimmed, `${rows}<div class="term-ok">Tip: Run <span class="term-highlight">open ${firstSlug}</span> for full specs.</div>`);
                } else {
                    appendTerminalEntry(trimmed, `
                        <div><span class="term-highlight">1. BARTER</span> &mdash; Skill Exchange Platform (MERN, REST API)</div>
                        <div><span class="term-highlight">2. SHOPPER</span> &mdash; Retail Billing Software (Pure C, File I/O)</div>
                        <div><span class="term-highlight">3. ONUDAAN</span> &mdash; QR Beneficiary Verification (MERN, QR, Auth)</div>
                        <div class="term-ok">Tip: Run <span class="term-highlight">open barter</span>, <span class="term-highlight">open shopper</span>, or <span class="term-highlight">open onudaan</span>.</div>
                    `);
                }
                break;

            case 'open':
                if (projectDetails[arg]) {
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Opening project dossier: ${escapeHtml(arg.toUpperCase())}...</div>`);
                    openProjectModal(arg);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: open &lt;${Object.keys(projectDetails).join(' | ')}&gt;</div>`);
                }
                break;

            case 'awards':
                appendTerminalEntry(trimmed, `
                    <div><span class="term-ok">&#10003;</span> Cybersecurity &amp; Ethical Hacking &mdash; Ostad</div>
                    <div><span class="term-ok">&#10003;</span> Intro to Hacking &amp; Bug Bounty &mdash; Ostad</div>
                    <div><span class="term-warn">&#9733;</span> Idea Poster Presentation &mdash; Data Science Club, DIU</div>
                    <div><span class="term-highlight">&#9733;</span> Robo Soccer Competition &mdash; BUET Robotics Club</div>
                `);
                break;

            case 'languages':
                appendTerminalEntry(trimmed, `
                    <div class="term-info">Bangla [Native] &bull; English [Fluent] &bull; Arabic [Working] &bull; Hindi [Conversational] &bull; Urdu [Conversational]</div>
                `);
                break;

            case 'contact': {
                const em = liveCmsData?.contact?.email || 'khaledbinarob@gmail.com';
                const ph = liveCmsData?.contact?.phone || '+880 1608-253426';
                const loc = liveCmsData?.contact?.location || 'Ashulia, Savar, Dhaka (1349)';
                appendTerminalEntry(trimmed, `
                    <div class="term-grid-row"><span class="term-key">Email</span><a class="term-link" href="mailto:${escapeHtml(em)}">${escapeHtml(em)}</a></div>
                    <div class="term-grid-row"><span class="term-key">Phone</span><a class="term-link" href="tel:${escapeHtml(ph.replace(/[^+\d]/g, ''))}">${escapeHtml(ph)}</a></div>
                    <div class="term-grid-row"><span class="term-key">Location</span><span>${escapeHtml(loc)}</span></div>
                `);
                break;
            }

            case 'social':
                appendTerminalEntry(trimmed, `
                    <div class="term-info">
                        <a class="term-link" href="https://github.com/rob2305341207" target="_blank" rel="noopener noreferrer">GitHub</a> &bull;
                        <a class="term-link" href="https://www.linkedin.com/in/khaled-bin-a-rob-2178a1277/" target="_blank" rel="noopener noreferrer">LinkedIn</a> &bull;
                        <a class="term-link" href="https://x.com/EurovanN8531" target="_blank" rel="noopener noreferrer">X (Twitter)</a> &bull;
                        <a class="term-link" href="https://www.facebook.com/fahim.muntasir.597481/" target="_blank" rel="noopener noreferrer">Facebook</a>
                    </div>
                `);
                break;

            case 'goto':
                if (sectionAliases[arg]) {
                    if (terminalWindow?.classList.contains('is-expanded')) toggleTerminalExpand(false);
                    const targetEl = document.querySelector(sectionAliases[arg]);
                    if (targetEl) {
                        targetEl.scrollIntoView({ behavior: 'smooth' });
                        appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Navigating to ${escapeHtml(sectionAliases[arg])}...</div>`);
                    }
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: goto &lt;home | about | services | projects | skills | contact&gt;</div>`);
                }
                break;

            case 'ping': {
                const startMs = performance.now();
                let rtt = '1.12';
                try {
                    if (location.protocol !== 'file:') {
                        await fetch('/healthz', { cache: 'no-store' });
                        rtt = (performance.now() - startMs).toFixed(1);
                    }
                } catch { /* fallback */ }
                appendTerminalEntry(trimmed, `
                    <div class="term-info">PING khaledbinarob.onrender.com: 56 data bytes</div>
                    <div class="term-ok">64 bytes from server: icmp_seq=0 ttl=64 time=${escapeHtml(rtt)} ms</div>
                    <div class="term-highlight">--- 0% packet loss | NOC status: ONLINE ---</div>
                `);
                break;
            }

            case 'history':
                appendTerminalEntry(trimmed, commandHistory.slice(-15).map((h, i) =>
                    `<div class="term-info"><span class="term-key" style="min-width:30px;">${i + 1}</span> ${escapeHtml(h)}</div>`
                ).join(''));
                break;

            case 'date':
                appendTerminalEntry(trimmed, `<div class="term-info">${escapeHtml(new Date().toLocaleString())}</div>`);
                break;

            case 'sudo':
                playCyberTick('error');
                appendTerminalEntry(trimmed, `<div class="term-err">[ACCESS DENIED] guest is not in the sudoers file. This incident will be reported to Khaled ;)</div>`);
                break;

            case 'clear':
                abortRunningStreams(true);
                if (terminalOutput) {
                    terminalOutput.innerHTML = `<div class="term-info">[OK] Console cleared. Type <span class="term-highlight">help</span> for commands.</div>`;
                }
                break;

            default:
                playCyberTick('error');
                appendTerminalEntry(trimmed, `<div class="term-err">bash: ${escapeHtml(cmd)}: command not found. Type <span class="term-highlight">help</span>.</div>`);
        }
    }

    terminalForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!terminalInput) return;
        const value = terminalInput.value;
        terminalInput.value = '';
        updateGhostHint();
        if (value.trim()) playCyberTick('enter');
        runTerminalCommand(value);
    });

    terminalInput?.addEventListener('input', updateGhostHint);

    terminalInput?.addEventListener('keydown', (e) => {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            playCyberTick('key');
        } else if (e.key === 'Backspace') {
            playCyberTick('key');
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
            e.preventDefault();
            runTerminalCommand('clear');
            return;
        }
        if (e.ctrlKey && e.key.toLowerCase() === 'c') {
            e.preventDefault();
            if (!abortRunningStreams(false) && terminalInput.value) {
                appendTerminalEntry(terminalInput.value + '^C', '');
                terminalInput.value = '';
                updateGhostHint();
            }
            return;
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!commandHistory.length) return;
            historyCursor = Math.max(0, historyCursor - 1);
            terminalInput.value = commandHistory[historyCursor];
            updateGhostHint();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!commandHistory.length) return;
            historyCursor = Math.min(commandHistory.length, historyCursor + 1);
            terminalInput.value = commandHistory[historyCursor] || '';
            updateGhostHint();
        } else if (e.key === 'Tab' || (e.key === 'ArrowRight' && terminalInput.selectionStart === terminalInput.value.length && terminalGhost?.textContent)) {
            const suggestion = getAutocompleteSuggestion(terminalInput.value);
            if (suggestion && suggestion.length > terminalInput.value.length) {
                e.preventDefault();
                terminalInput.value = suggestion;
                updateGhostHint();
            }
        }
    });

    terminalChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            const cmd = chip.dataset.cmd;
            if (cmd) {
                runTerminalCommand(cmd);
                terminalInput?.focus();
            }
        });
    });

    terminalClearBtn?.addEventListener('click', () => {
        runTerminalCommand('clear');
        terminalInput?.focus();
    });

    terminalOutput?.addEventListener('click', (e) => {
        if (e.target.closest('a, button')) return;
        if (window.getSelection && window.getSelection().toString().length > 0) return;
        terminalInput?.focus();
    });

    /* ======================================================================
       10. Navigation, Active Scroll Spy & Circular Scroll-Top Ring
       ====================================================================== */
    const navbar = document.getElementById('navbar');
    const menuToggle = document.getElementById('menu-toggle');
    const navLinksContainer = document.getElementById('nav-links');
    const navLinks = document.querySelectorAll('.nav-link');
    const scrollProgress = document.querySelector('.scroll-progress');
    const scrollTopBtn = document.getElementById('scroll-top');
    const scrollRingFg = document.getElementById('scroll-ring-fg');
    const sections = document.querySelectorAll('main section[id]');
    const scrollRingCirc = 2 * Math.PI * 21; // ~131.947

    function closeMobileMenu() {
        navLinksContainer?.classList.remove('active');
        menuToggle?.setAttribute('aria-expanded', 'false');
        const icon = menuToggle?.querySelector('i');
        if (icon) {
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        }
    }

    menuToggle?.addEventListener('click', () => {
        const isOpen = navLinksContainer?.classList.toggle('active');
        menuToggle.setAttribute('aria-expanded', String(Boolean(isOpen)));
        const icon = menuToggle.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars', !isOpen);
            icon.classList.toggle('fa-times', Boolean(isOpen));
        }
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                closeMobileMenu();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    function handleScroll() {
        const scrollY = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;

        if (scrollProgress) scrollProgress.style.width = `${(ratio * 100).toFixed(2)}%`;
        if (scrollRingFg) {
            scrollRingFg.style.strokeDashoffset = (scrollRingCirc * (1 - ratio)).toFixed(2);
        }

        navbar?.classList.toggle('scrolled', scrollY > 40);
        scrollTopBtn?.classList.toggle('active', scrollY > 380);

        let activeId = 'home';
        const offset = scrollY + 145;
        sections.forEach((section) => {
            if (offset >= section.offsetTop) {
                activeId = section.id;
            }
        });

        navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
        });
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    /* ======================================================================
       11. Timeline & Project Filters
       ====================================================================== */
    const timelineTabs = document.querySelectorAll('.tab-btn[data-timeline]');

    timelineTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const filter = tab.dataset.timeline;
            timelineTabs.forEach((btn) => {
                const active = btn === tab;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-selected', String(active));
            });

            document.querySelectorAll('.timeline-entry').forEach((entry) => {
                entry.classList.toggle('is-hidden', filter !== 'all' && entry.dataset.type !== filter);
            });
        });
    });

    const projectFilterBtns = document.querySelectorAll('.filter-btn[data-filter]');
    const projectCards = document.querySelectorAll('.project-card[data-category]');

    projectFilterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            projectFilterBtns.forEach(b => b.classList.toggle('active', b === btn));
            projectCards.forEach((card) => {
                card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.category !== filter);
            });
        });
    });

    /* ======================================================================
       12. Copy Triggers & Contact Form
       ====================================================================== */
    document.querySelectorAll('.copy-trigger').forEach((btn) => {
        btn.addEventListener('click', () => {
            const text = btn.dataset.copy;
            const label = btn.dataset.label || 'Copied';
            if (text) copyToClipboard(text, label);
        });
    });

    const contactForm = document.getElementById('contact-form');
    const formFeedback = document.getElementById('form-feedback');

    contactForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!formFeedback) return;

        const name = document.getElementById('sender-name')?.value.trim() || '';
        const email = document.getElementById('sender-email')?.value.trim() || '';
        const subject = document.getElementById('sender-subject')?.value.trim() || '';
        const message = document.getElementById('sender-message')?.value.trim() || '';
        const website = document.getElementById('sender-website')?.value.trim() || '';
        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (!name || !email || !subject || !message) {
            formFeedback.className = 'form-feedback error';
            formFeedback.textContent = '[ERR] Please complete all fields before transmitting.';
            return;
        }

        if (!emailValid) {
            formFeedback.className = 'form-feedback error';
            formFeedback.textContent = '[ERR] Please enter a valid email address.';
            return;
        }

        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalBtnHtml = submitBtn?.innerHTML || '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Transmitting...</span>';
        }

        // Send directly to /api/messages when served over HTTP(S)
        if (window.location.protocol !== 'file:') {
            try {
                const res = await fetch('/api/messages', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, subject, message, website })
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json.error || 'Could not send message.');

                formFeedback.className = 'form-feedback success';
                formFeedback.textContent = `[OK] ${json.message || 'Message delivered directly to inbox!'}`;
                showToast('Message delivered to Khaled\'s inbox!');
                contactForm.reset();
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnHtml;
                }
                return;
            } catch (err) {
                formFeedback.className = 'form-feedback error';
                formFeedback.textContent = `[ERR] ${err.message}`;
                showToast(err.message, true);
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnHtml;
                }
                return;
            }
        }

        // Offline file:// fallback
        const targetEmail = liveCmsData?.contact?.email || 'khaledbinarob@gmail.com';
        const bodyText = `Hello,\n\n${message}\n\n---\nFrom: ${name}\nReply Email: ${email}`;
        const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
        formFeedback.className = 'form-feedback success';
        formFeedback.textContent = '[OK] Opening your email client...';
        showToast('Opening email client');
        window.location.href = mailtoUrl;
        contactForm.reset();
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
        }
    });

    /* ======================================================================
       13. Scroll Reveal, Radial SVG Language Rings & Animated Stat Counters
       ====================================================================== */
    document.querySelectorAll('.stagger-group').forEach((group) => {
        group.querySelectorAll('.stagger-item').forEach((item, idx) => {
            item.style.transitionDelay = `${idx * 85}ms`;
        });
    });

    const revealElements = document.querySelectorAll('.reveal');
    const languagePanel = document.getElementById('language-panel');
    const statsStrip = document.getElementById('stats-strip');
    const langRingCirc = 2 * Math.PI * 36; // ~226.195

    let ringsAnimated = false;
    let statsAnimated = false;

    function animateLanguageRings() {
        if (ringsAnimated || !languagePanel) return;
        ringsAnimated = true;

        languagePanel.querySelectorAll('.lang-card').forEach((card, idx) => {
            const pct = Math.min(100, Math.max(0, Number(card.dataset.percent) || 0));
            const ring = card.querySelector('.ring-fill');
            if (!ring) return;
            const offset = langRingCirc * (1 - pct / 100);
            setTimeout(() => {
                ring.style.strokeDashoffset = offset.toFixed(2);
            }, idx * 90);
        });
    }

    function animateStats() {
        if (statsAnimated || !statsStrip) return;
        statsAnimated = true;
        if (prefersReducedMotion) return;

        statsStrip.querySelectorAll('.stat-value[data-target]').forEach((el) => {
            const target = parseFloat(el.dataset.target);
            const suffix = el.dataset.suffix || '';
            const decimals = parseInt(el.dataset.decimals || '0', 10);
            const duration = 950;
            const start = performance.now();

            const step = (now) => {
                const progress = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
                if (progress < 1) {
                    requestAnimationFrame(step);
                } else {
                    el.textContent = `${target.toFixed(decimals)}${suffix}`;
                }
            };
            requestAnimationFrame(step);
        });
    }

    function revealElement(el) {
        if (!el || el.classList.contains('in-view')) return;
        el.classList.add('in-view');
        if (el === languagePanel) animateLanguageRings();
        if (el === statsStrip) animateStats();
        const heading = el.querySelector?.('.section-title');
        if (heading) triggerCyberDecrypt(heading);
    }

    function revealVisibleNow() {
        const vh = window.innerHeight || document.documentElement.clientHeight;
        revealElements.forEach((el) => {
            if (el.classList.contains('in-view')) return;
            const rect = el.getBoundingClientRect();
            if (rect.top < vh + 60 && rect.bottom > -60) {
                revealElement(el);
            }
        });
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        revealElements.forEach(revealElement);
        animateLanguageRings();
        animateStats();
    } else {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                revealElement(entry.target);
                obs.unobserve(entry.target);
            });
        }, {
            threshold: 0.04,
            rootMargin: '0px 0px -10px 0px'
        });

        revealElements.forEach((el) => {
            if (el.closest('#home')) {
                requestAnimationFrame(() => revealElement(el));
            } else {
                observer.observe(el);
            }
        });

        window.addEventListener('scroll', revealVisibleNow, { passive: true });
        window.addEventListener('hashchange', () => setTimeout(revealVisibleNow, 80));
        window.addEventListener('load', () => setTimeout(revealVisibleNow, 100));
        setTimeout(revealVisibleNow, 120);
    }

    /* ======================================================================
       13B. Advanced Interactive FX (Cyber Decrypt, 3D Tilt Cards, Magnetic CTAs,
            Live Telemetry HUD & Studio Web Audio Engine Integration)
       ====================================================================== */
    let textDecryptEnabled = true;
    let card3dTiltEnabled = true;
    let soundFxEnabled = false;
    let userMutedSfx = false;

    const hudSfxBtn = document.getElementById('hud-sfx-btn');

    function syncHudSfxBtn() {
        if (!hudSfxBtn) return;
        hudSfxBtn.classList.toggle('cms-hidden', !soundFxEnabled);
        const icon = hudSfxBtn.querySelector('i');
        if (icon) {
            icon.className = userMutedSfx ? 'fas fa-volume-xmark' : 'fas fa-volume-high';
        }
        hudSfxBtn.setAttribute('title', userMutedSfx ? 'Unmute Sound Effects' : 'Mute Sound Effects');
    }

    hudSfxBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        userMutedSfx = !userMutedSfx;
        window.KhaledSoundEngine?.configure({ userMuted: userMutedSfx });
        syncHudSfxBtn();
        if (!userMutedSfx) window.KhaledSoundEngine?.play('click', { force: true });
    });

    function playCyberTick(kind = 'click') {
        const mapped = kind === 'tap' ? 'click' : (kind === 'confirm' ? 'success' : kind);
        window.KhaledSoundEngine?.play(mapped);
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest('#hud-sfx-btn')) return;
        if (e.target.closest('button, .btn, .nav-cv-btn, .term-chip, .nav-link, .filter-btn, .tab-btn, .social-links a')) {
            playCyberTick('click');
        }
    });

    let lastHoverTarget = null;
    if (!isTouchOnlyDevice) {
        document.addEventListener('pointerover', (e) => {
            const target = e.target.closest('button, .btn, .nav-cv-btn, .term-chip, .nav-link, .filter-btn, .tab-btn, .project-card, .capability-card, .social-links a, .cmd-item');
            if (!target || target === lastHoverTarget) return;
            lastHoverTarget = target;
            playCyberTick('hover');
        }, { passive: true });
    }

    // Cyber Character Decrypt Animation (preserves nested spans like .gradient-text)
    const DECRYPT_GLYPHS = '01ABCDEF#$%<>/_';
    function decryptTextNode(node, durationMs = 420) {
        const finalStr = node.nodeValue || '';
        if (!finalStr.trim()) return;
        const start = performance.now();
        const step = (now) => {
            const p = Math.min(1, (now - start) / durationMs);
            const resolved = Math.floor(p * finalStr.length);
            let out = '';
            for (let i = 0; i < finalStr.length; i++) {
                const ch = finalStr[i];
                if (ch === ' ' || ch === '\n' || i < resolved) out += ch;
                else out += DECRYPT_GLYPHS[(Math.floor(now / 36) + i * 7) % DECRYPT_GLYPHS.length];
            }
            node.nodeValue = out;
            if (p < 1) requestAnimationFrame(step);
            else node.nodeValue = finalStr;
        };
        requestAnimationFrame(step);
    }

    function triggerCyberDecrypt(el) {
        if (!textDecryptEnabled || prefersReducedMotion || !el || el.dataset.decrypting === '1') return;
        el.dataset.decrypting = '1';
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let cur;
        while ((cur = walker.nextNode())) {
            if (cur.nodeValue && cur.nodeValue.trim()) textNodes.push(cur);
        }
        textNodes.forEach(n => decryptTextNode(n, 430));
        setTimeout(() => { delete el.dataset.decrypting; }, 480);
    }

    document.querySelectorAll('.logo').forEach((logoEl) => {
        logoEl.addEventListener('mouseenter', () => triggerCyberDecrypt(logoEl));
    });

    // Tactile 3D Micro-Tilt on Project & Service Cards + Magnetic CTA Buttons
    function bindInteractive3dFx(root = document) {
        if (prefersReducedMotion || isTouchOnlyDevice) return;

        root.querySelectorAll('.project-card, .capability-card').forEach((card) => {
            if (card.dataset.tiltFxBound) return;
            card.dataset.tiltFxBound = '1';
            card.addEventListener('pointermove', (e) => {
                if (!card3dTiltEnabled) return;
                const rect = card.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                card.classList.add('tilt-active');
                card.style.transform = `perspective(900px) rotateX(${(-ny * 4.2).toFixed(2)}deg) rotateY(${(nx * 4.2).toFixed(2)}deg) translateY(-4px)`;
            }, { passive: true });
            card.addEventListener('pointerleave', () => {
                card.style.transform = '';
                setTimeout(() => card.classList.remove('tilt-active'), 160);
            });
        });

        root.querySelectorAll('.btn-primary, .nav-cv-btn, .social-links a').forEach((btn) => {
            if (btn.dataset.magBound) return;
            btn.dataset.magBound = '1';
            btn.classList.add('magnetic-active');
            btn.addEventListener('pointermove', (e) => {
                if (!card3dTiltEnabled) return;
                const rect = btn.getBoundingClientRect();
                const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
                const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
                btn.style.transform = `translate3d(${Math.max(-6, Math.min(6, dx)).toFixed(1)}px, ${Math.max(-6, Math.min(6, dy)).toFixed(1)}px, 0)`;
            }, { passive: true });
            btn.addEventListener('pointerleave', () => {
                btn.style.transform = '';
            });
        });
    }
    bindInteractive3dFx();

    // Live Telemetry HUD (Dhaka Time + Live FPS + Quick Terminal Button)
    const telemetryHud = document.getElementById('telemetry-hud');
    const hudClock = document.getElementById('hud-clock');
    const hudFps = document.getElementById('hud-fps');
    const hudTermBtn = document.getElementById('hud-term-btn');

    hudTermBtn?.addEventListener('click', () => {
        const term = document.getElementById('interactive-terminal');
        term?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => terminalInput?.focus(), 420);
    });

    if (hudClock) {
        const updateDhakaClock = () => {
            try {
                hudClock.textContent = new Intl.DateTimeFormat('en-GB', {
                    timeZone: 'Asia/Dhaka',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false
                }).format(new Date());
            } catch {
                hudClock.textContent = new Date().toTimeString().slice(0, 8);
            }
        };
        updateDhakaClock();
        setInterval(updateDhakaClock, 1000);
    }

    if (hudFps && !prefersReducedMotion) {
        let frames = 0;
        let lastFpsTs = performance.now();
        const trackFps = (now) => {
            frames++;
            if (now - lastFpsTs >= 1000) {
                const fps = Math.min(144, Math.round((frames * 1000) / (now - lastFpsTs)));
                if (hudFps && !telemetryHud?.classList.contains('cms-hidden')) {
                    hudFps.textContent = `${fps} FPS`;
                }
                frames = 0;
                lastFpsTs = now;
            }
            requestAnimationFrame(trackFps);
        };
        requestAnimationFrame(trackFps);
    }

    /* ======================================================================
       14. Dynamic Footer Year & Live CMS Hydration (/api/portfolio)
       ====================================================================== */
    const yearEl = document.getElementById('current-year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    function bindSpotlightHover(root = document) {
        if (prefersReducedMotion || !window.matchMedia('(pointer: fine)').matches) return;
        root.querySelectorAll('.spotlight-card').forEach((card) => {
            if (card.dataset.spotlightBound) return;
            card.dataset.spotlightBound = '1';
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
                card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
            }, { passive: true });
        });
    }

    function bindCopyButtons(root = document) {
        root.querySelectorAll('.copy-trigger').forEach((btn) => {
            if (btn.dataset.copyBound) return;
            btn.dataset.copyBound = '1';
            btn.addEventListener('click', () => {
                const text = btn.dataset.copy;
                const label = btn.dataset.label || 'Copied';
                if (text) copyToClipboard(text, label);
            });
        });
    }

    function applyCmsData(data) {
        if (!data || typeof data !== 'object') return;
        liveCmsData = data;

        // 1. Meta & Default Theme
        if (data.meta) {
            if (data.meta.siteTitle) document.title = data.meta.siteTitle;
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc && data.meta.metaDescription) metaDesc.setAttribute('content', data.meta.metaDescription);

            document.querySelectorAll('.logo').forEach((logo) => {
                const t = logo.querySelector('.logo-text');
                const a = logo.querySelector('.logo-accent');
                if (t && data.meta.logoPrimary) t.textContent = data.meta.logoPrimary;
                if (a && data.meta.logoAccent !== undefined) a.textContent = data.meta.logoAccent;
            });

            const footBrandP = document.querySelector('.footer-brand p');
            if (footBrandP && data.meta.footerCopyright) {
                footBrandP.innerHTML = `&copy; <span id="current-year">${new Date().getFullYear()}</span> ${escapeHtml(data.meta.footerCopyright)}`;
            }
            const footStatus = document.querySelector('.footer-status strong');
            if (footStatus && data.meta.footerStatusText) footStatus.textContent = data.meta.footerStatusText;

            // Admin-controlled Viewer Theme Switcher & Active Theme
            const allowSwitch = Boolean(data.meta.allowViewerThemeSwitch);
            setViewerThemeSwitchVisibility(allowSwitch);
            const adminTheme = themeLabels[data.meta.defaultTheme] ? data.meta.defaultTheme : 'blue';

            if (!allowSwitch) {
                applyTheme(adminTheme, false, false);
            } else {
                const urlTheme = new URLSearchParams(window.location.search).get('theme')?.toLowerCase();
                let storedTheme = null;
                try { storedTheme = localStorage.getItem('khaled_portfolio_theme'); } catch { /* ignore */ }
                if (urlTheme && themeLabels[urlTheme]) {
                    applyTheme(urlTheme, false, false);
                } else if (storedTheme && themeLabels[storedTheme]) {
                    applyTheme(storedTheme, false, false);
                } else {
                    applyTheme(adminTheme, false, false);
                }
            }

            // Admin-controlled Background Visual Mode, Intensity, Cursor & Interactive FX
            viewerModeSwitchEnabled = Boolean(data.meta.allowViewerModeSwitch);
            const adminBgMode = BG_MODE_META[data.meta.backgroundMode] ? data.meta.backgroundMode : 'topology';
            const adminBgIntensity = INTENSITY_FACTORS[data.meta.backgroundIntensity] ? data.meta.backgroundIntensity : 'balanced';
            applyBackgroundMode(adminBgMode, adminBgIntensity, false);
            applyCursorTheme(data.meta.cursorTheme || 'aura');

            textDecryptEnabled = data.meta.enableTextDecrypt !== false;
            card3dTiltEnabled = data.meta.enable3dCards !== false;
            soundFxEnabled = Boolean(data.meta.enableSoundFx);
            window.KhaledSoundEngine?.configure({
                enabled: soundFxEnabled,
                userMuted: userMutedSfx,
                pack: data.meta.soundPack || 'obsidian-glass',
                volume: data.meta.soundVolume || 'balanced',
                onHover: data.meta.soundOnHover !== false,
                onTyping: data.meta.soundOnTyping !== false
            });
            syncHudSfxBtn();
            telemetryHud?.classList.toggle('cms-hidden', data.meta.showTelemetryHud === false);
        }

        // 2. Section Visibility Toggles
        if (data.sections) {
            const s = data.sections;
            const toggleEl = (sel, show) => {
                document.querySelectorAll(sel).forEach(el => el.classList.toggle('cms-hidden', show === false));
            };
            toggleEl('#stats-strip', s.showStats);
            toggleEl('#interactive-terminal', s.showTerminal);
            toggleEl('.floating-badge', s.showPortraitBadges);
            toggleEl('#about, .nav-link[href="#about"], .footer-links a[href="#about"]', s.showAbout);
            toggleEl('#capabilities, .nav-link[href="#capabilities"], .footer-links a[href="#capabilities"]', s.showCapabilities);
            toggleEl('#skills, .nav-link[href="#skills"], .footer-links a[href="#skills"]', s.showSkills);
            toggleEl('#language-panel', s.showLanguages);
            toggleEl('#certifications-panel', s.showCertifications);
            toggleEl('#projects, .nav-link[href="#projects"], .footer-links a[href="#projects"]', s.showProjects);
            toggleEl('#contact, .nav-link[href="#contact"]', s.showContact);
        }

        // 3. Media (Profile Photo & CV PDF)
        if (data.media) {
            if (data.media.avatarUrl) {
                document.querySelectorAll('.profile-img').forEach(img => { img.src = data.media.avatarUrl; });
            }
            if (data.media.cvUrl) {
                CV_URL = data.media.cvUrl;
                CV_DOWNLOAD_NAME = data.media.cvDownloadName || 'Khaled_Bin_A_Rob_CV.pdf';
                const dlUrl = CV_URL.startsWith('/api/media') ? `${CV_URL}${CV_URL.includes('?') ? '&' : '?'}download=1` : CV_URL;
                document.querySelectorAll('.cv-download-trigger').forEach((link) => {
                    link.setAttribute('href', dlUrl);
                    link.setAttribute('download', CV_DOWNLOAD_NAME);
                });
                const openTabLink = document.querySelector('#cv-modal a[target="_blank"]');
                if (openTabLink) openTabLink.setAttribute('href', CV_URL);
            }
        }

        // 4. Hero & Stats
        if (data.hero) {
            const h = data.hero;
            const pillSpan = document.querySelector('.status-pill span:last-child');
            if (pillSpan && h.statusText) pillSpan.textContent = h.statusText;

            const heroTitle = document.querySelector('.hero-title');
            if (heroTitle && (h.namePlain || h.nameGradient)) {
                heroTitle.innerHTML = `${escapeHtml(h.greeting || "Hi, I'm")} ${escapeHtml(h.namePlain || '')} <span class="gradient-text">${escapeHtml(h.nameGradient || '')}</span>`;
            }

            const heroDesc = document.querySelector('.hero-desc');
            if (heroDesc && h.description) heroDesc.textContent = h.description;

            const termTitle = document.querySelector('.terminal-title');
            if (termTitle && h.terminalHost) termTitle.textContent = `${h.terminalHost} — interactive bash`;

            const bootLines = document.querySelectorAll('#terminal-output .term-ok');
            if (bootLines[0] && h.terminalBootLine1) bootLines[0].textContent = `[OK] ${h.terminalBootLine1}`;
            if (bootLines[1] && h.terminalBootLine2) bootLines[1].textContent = `[OK] ${h.terminalBootLine2}`;

            if (Array.isArray(h.roles) && h.roles.length && typeof window.__setTypingRoles === 'function') {
                window.__setTypingRoles(h.roles);
            }

            const locTag = document.querySelector('.caption-tag');
            if (locTag && h.locationTag) locTag.textContent = h.locationTag;

            const bTop = document.querySelector('.badge-top');
            if (bTop) {
                const st = bTop.querySelector('strong');
                const sp = bTop.querySelector('span');
                if (st && h.badgeTopTitle) st.textContent = h.badgeTopTitle;
                if (sp && h.badgeTopSub) sp.textContent = h.badgeTopSub;
            }
            const bBot = document.querySelector('.badge-bottom');
            if (bBot) {
                const st = bBot.querySelector('strong');
                const sp = bBot.querySelector('span');
                if (st && h.badgeBottomTitle) st.textContent = h.badgeBottomTitle;
                if (sp && h.badgeBottomSub) sp.textContent = h.badgeBottomSub;
            }

            if (Array.isArray(h.stats) && statsStrip) {
                statsStrip.style.removeProperty('grid-template-columns');
                statsStrip.innerHTML = h.stats.map((st) => `
                    <div class="stat-item">
                        <span class="stat-value" data-target="${escapeHtml(st.value)}" data-suffix="${escapeHtml(st.suffix || '')}" data-decimals="${escapeHtml(st.decimals || 0)}">${Number(st.value).toFixed(Number(st.decimals || 0))}${escapeHtml(st.suffix || '')}</span>
                        <span class="stat-label">${escapeHtml(st.label)}</span>
                    </div>
                `).join('');
            }
        }

        // 5. About & Timeline
        if (data.about) {
            const ab = data.about;
            const aboutSec = document.getElementById('about');
            if (aboutSec) {
                const eb = aboutSec.querySelector('.section-eyebrow');
                const ti = aboutSec.querySelector('.section-title');
                const sub = aboutSec.querySelector('.section-subtitle');
                if (eb && ab.eyebrow) eb.textContent = ab.eyebrow;
                if (ti && ab.titlePlain) ti.innerHTML = `${escapeHtml(ab.titlePlain)} <span class="gradient-text">${escapeHtml(ab.titleGradient || '')}</span>`;
                if (sub && ab.subtitle) sub.textContent = ab.subtitle;

                const hd = aboutSec.querySelector('.identity-card .card-heading');
                if (hd && ab.headline) hd.textContent = ab.headline;

                const copies = aboutSec.querySelectorAll('.identity-card .body-copy');
                if (copies[0] && ab.bioParagraph1) copies[0].textContent = ab.bioParagraph1;
                if (copies[1] && ab.bioParagraph2) copies[1].textContent = ab.bioParagraph2;

                const metaList = aboutSec.querySelector('.profile-meta-list');
                if (metaList && Array.isArray(ab.metaRows)) {
                    metaList.innerHTML = ab.metaRows.map(r => `
                        <div class="meta-row">
                            <span class="meta-key"><i class="${escapeHtml(r.icon || 'fas fa-circle')}"></i> ${escapeHtml(r.label)}</span>
                            <span class="meta-val">${escapeHtml(r.value)}</span>
                        </div>
                    `).join('');
                }

                const tlList = aboutSec.querySelector('.timeline-list');
                if (tlList && Array.isArray(ab.timeline)) {
                    tlList.innerHTML = ab.timeline.map(item => `
                        <article class="timeline-entry" data-type="${escapeHtml(item.type || 'work')}">
                            <div class="timeline-marker ${item.marker === 'active' ? 'marker-active' : (item.marker === 'secondary' ? 'marker-secondary' : '')}"></div>
                            <div class="timeline-content">
                                <div class="timeline-top">
                                    <span class="timeline-badge ${item.type === 'education' ? 'badge-edu' : 'badge-work'}">${escapeHtml(item.badge || item.type)}</span>
                                    <span class="timeline-date">${escapeHtml(item.date)}</span>
                                </div>
                                <h4>${escapeHtml(item.title)}</h4>
                                <div class="timeline-org">
                                    ${item.orgUrl
                                        ? `<a href="${escapeHtml(item.orgUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.org)} <i class="fas fa-arrow-up-right-from-square"></i></a>`
                                        : `<span>${escapeHtml(item.org)}</span>`}
                                    ${item.location ? `<span class="timeline-loc">&bull; ${escapeHtml(item.location)}</span>` : ''}
                                </div>
                                <p>${escapeHtml(item.description)}</p>
                            </div>
                        </article>
                    `).join('');

                    // Re-apply active timeline tab filter
                    const activeTab = aboutSec.querySelector('.tab-btn.active');
                    if (activeTab) {
                        const f = activeTab.dataset.timeline;
                        tlList.querySelectorAll('.timeline-entry').forEach((entry) => {
                            entry.classList.toggle('is-hidden', f !== 'all' && entry.dataset.type !== f);
                        });
                    }
                }
            }
        }

        // 6. Services / Capabilities
        if (data.capabilities) {
            const capSec = document.getElementById('capabilities');
            if (capSec) {
                const eb = capSec.querySelector('.section-eyebrow');
                const ti = capSec.querySelector('.section-title');
                const sub = capSec.querySelector('.section-subtitle');
                if (eb && data.capabilities.eyebrow) eb.textContent = data.capabilities.eyebrow;
                if (ti && data.capabilities.titlePlain) ti.innerHTML = `${escapeHtml(data.capabilities.titlePlain)} <span class="gradient-text">${escapeHtml(data.capabilities.titleGradient || '')}</span>`;
                if (sub && data.capabilities.subtitle) sub.textContent = data.capabilities.subtitle;

                const grid = capSec.querySelector('.capabilities-grid');
                if (grid && Array.isArray(data.capabilities.items)) {
                    grid.innerHTML = data.capabilities.items.map(c => `
                        <article class="glass-card spotlight-card capability-card reveal fade-up in-view">
                            <div class="cap-icon icon-${escapeHtml(c.accent || 'primary')}">
                                <i class="${escapeHtml(c.icon || 'fas fa-bolt')}"></i>
                            </div>
                            <h3>${escapeHtml(c.title)}</h3>
                            <p>${escapeHtml(c.description)}</p>
                            <ul class="cap-list">
                                ${(c.bullets || []).map(b => `<li>${escapeHtml(b)}</li>`).join('')}
                            </ul>
                        </article>
                    `).join('');
                    bindSpotlightHover(grid);
                    bindInteractive3dFx(grid);
                }
            }
        }

        // 7. Skills, Languages & Certifications
        if (data.skills) {
            const sk = data.skills;
            const chipsBox = document.querySelector('.skill-chips');
            if (chipsBox && Array.isArray(sk.coreStack)) {
                chipsBox.innerHTML = sk.coreStack.map(s => `<span class="skill-chip">${escapeHtml(s)}</span>`).join('');
            }

            const specBox = document.querySelector('.specialization-cards');
            if (specBox && Array.isArray(sk.specializations)) {
                specBox.innerHTML = sk.specializations.map(sp => `
                    <div class="spec-item">
                        <div class="spec-head">
                            <i class="${escapeHtml(sp.icon || 'fas fa-shield-halved')}"></i>
                            <h4>${escapeHtml(sp.title)}</h4>
                        </div>
                        <p>${escapeHtml(sp.description)}</p>
                    </div>
                `).join('');
            }

            const langGrid = document.querySelector('.language-cards-grid');
            if (langGrid && Array.isArray(sk.languages)) {
                langGrid.innerHTML = sk.languages.map(l => `
                    <div class="lang-card">
                        <div class="lang-info">
                            <h4>${escapeHtml(l.name)}</h4>
                            ${l.nativeScript ? `<span class="lang-native">${escapeHtml(l.nativeScript)}</span>` : ''}
                        </div>
                        <span class="lang-tier-pill tier-${escapeHtml(l.tierStyle || 'conv')}">${escapeHtml(l.tier)}</span>
                    </div>
                `).join('');
            }

            const awardsBox = document.querySelector('.awards-grid');
            if (awardsBox && Array.isArray(sk.certifications)) {
                awardsBox.innerHTML = sk.certifications.map(c => `
                    <div class="award-card">
                        <div class="award-icon ${c.accent === 'warm' ? 'award-warm' : (c.accent === 'secondary' ? 'award-secondary' : `icon-${escapeHtml(c.accent || 'primary')}`)}">
                            <i class="${escapeHtml(c.icon || 'fas fa-award')}"></i>
                        </div>
                        <div class="award-body">
                            <h4>${escapeHtml(c.title)}</h4>
                            <span class="award-org">${escapeHtml(c.org)}</span>
                            <p>${escapeHtml(c.description)}</p>
                        </div>
                    </div>
                `).join('');
            }
        }

        // 8. Projects Repository + Modal Map
        if (data.projects && Array.isArray(data.projects.items)) {
            const items = data.projects.items;
            // Sync projectDetails map for modals & terminal 'open <slug>'
            Object.keys(projectDetails).forEach(k => delete projectDetails[k]);
            items.forEach((p) => {
                const key = String(p.id || p.title || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
                if (!key) return;
                projectDetails[key] = {
                    category: `${String(p.badge || p.category || 'PROJECT').toUpperCase()}`,
                    title: p.title,
                    subtitle: p.modalSubtitle || p.subtitle,
                    imageUrl: p.imageUrl || '',
                    description: p.description || p.summary,
                    highlights: p.highlights || [],
                    tech: p.tech || [],
                    github: p.url || 'https://github.com/rob2305341207',
                    ctaLabel: p.ctaLabel || 'View Link'
                };
            });

            // Rebuild filter buttons dynamically across all supported project categories
            const catLabels = {
                fullstack: 'Full Stack',
                frontend: 'Frontend / UI',
                backend: 'Backend / API',
                systems: 'Systems / C',
                networking: 'Networking / NOC',
                security: 'Cyber Security',
                sqa: 'SQA / Testing',
                devops: 'DevOps / Cloud',
                ai: 'AI / ML',
                robotics: 'Robotics / IoT',
                mobile: 'Mobile App',
                desktop: 'Desktop App',
                other: 'Other'
            };
            const presentCats = [...new Set(items.map(p => p.category).filter(Boolean))];
            const filtersBox = document.querySelector('.project-filters');
            if (filtersBox) {
                filtersBox.innerHTML = `
                    <button type="button" class="filter-btn active" data-filter="all">All (${items.length})</button>
                    ${presentCats.map(cat => `<button type="button" class="filter-btn" data-filter="${escapeHtml(cat)}">${escapeHtml(catLabels[cat] || cat)}</button>`).join('')}
                `;
            }

            const pGrid = document.querySelector('.projects-grid');
            if (pGrid) {
                pGrid.innerHTML = items.map((p) => {
                    const key = String(p.id || p.title || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
                    const isGithub = String(p.url || '').includes('github.com');
                    const hasImg = Boolean(p.imageUrl && String(p.imageUrl).trim());
                    return `
                        <article class="glass-card spotlight-card project-card reveal fade-up in-view" data-category="${escapeHtml(p.category || 'fullstack')}" data-project="${escapeHtml(key)}">
                            <div class="project-banner ${hasImg ? 'has-image' : `banner-${escapeHtml(p.banner || 'primary')}`}">
                                ${hasImg
                                    ? `<img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.title)} cover" class="project-banner-img" loading="lazy"><div class="project-banner-scrim" aria-hidden="true"></div>`
                                    : `<div class="banner-pattern" aria-hidden="true"></div><div class="project-icon"><i class="${escapeHtml(p.icon || 'fas fa-code')}"></i></div>`}
                                <span class="project-badge">${escapeHtml(p.badge || p.category)}</span>
                            </div>
                            <div class="project-body">
                                <div class="project-meta-top">
                                    <h3>${escapeHtml(p.title)}</h3>
                                    <span class="project-type">${escapeHtml(p.subtitle)}</span>
                                </div>
                                <p>${escapeHtml(p.summary)}</p>
                                <div class="project-tech">${(p.tech || []).map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
                                <div class="project-footer">
                                    <button type="button" class="project-link-btn open-modal-btn" data-project="${escapeHtml(key)}">
                                        <i class="fas fa-circle-info"></i>
                                        <span>View Details</span>
                                    </button>
                                    <a href="${escapeHtml(p.url || '#')}" target="_blank" rel="noopener noreferrer" class="project-ext-link">
                                        <i class="${isGithub ? 'fab fa-github' : 'fas fa-arrow-up-right-from-square'}"></i>
                                        <span>${escapeHtml(p.ctaLabel || 'Open')}</span>
                                    </a>
                                </div>
                            </div>
                        </article>
                    `;
                }).join('');

                pGrid.querySelectorAll('.open-modal-btn').forEach((btn) => {
                    btn.addEventListener('click', () => openProjectModal(btn.dataset.project));
                });
                bindSpotlightHover(pGrid);
                bindInteractive3dFx(pGrid);
            }

            // Re-wire dynamic project filters
            filtersBox?.querySelectorAll('.filter-btn[data-filter]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const f = btn.dataset.filter;
                    filtersBox.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b === btn));
                    document.querySelectorAll('.project-card[data-category]').forEach((card) => {
                        card.classList.toggle('is-hidden', f !== 'all' && card.dataset.category !== f);
                    });
                });
            });
        }

        // 9. Contact & Social Links
        if (data.contact) {
            const c = data.contact;
            const cSec = document.getElementById('contact');
            if (cSec) {
                const hd = cSec.querySelector('.contact-info-card h3');
                const intro = cSec.querySelector('.contact-info-card .body-copy');
                if (hd && c.heading) hd.textContent = c.heading;
                if (intro && c.intro) intro.textContent = c.intro;

                const channels = cSec.querySelectorAll('.contact-channel');
                if (channels[0] && c.location) {
                    channels[0].querySelectorAll('a').forEach(a => {
                        if (c.locationMapUrl) a.href = c.locationMapUrl;
                        if (!a.classList.contains('channel-icon')) a.textContent = c.location;
                    });
                }
                if (channels[1] && c.phone) {
                    const telHref = `tel:${c.phone.replace(/[^+\d]/g, '')}`;
                    channels[1].querySelectorAll('a').forEach(a => {
                        a.href = telHref;
                        if (!a.classList.contains('channel-icon')) a.textContent = c.phone;
                    });
                    const cp = channels[1].querySelector('.copy-trigger');
                    if (cp) cp.dataset.copy = c.phone;
                }
                if (channels[2] && c.email) {
                    channels[2].querySelectorAll('a').forEach(a => {
                        a.href = `mailto:${c.email}`;
                        if (!a.classList.contains('channel-icon')) a.textContent = c.email;
                    });
                    const cp = channels[2].querySelector('.copy-trigger');
                    if (cp) cp.dataset.copy = c.email;
                }
            }

            // Sync hero & about quick email buttons
            if (c.email) {
                document.querySelectorAll('.copy-trigger[data-label="Email"]').forEach((btn) => {
                    btn.dataset.copy = c.email;
                    const sp = btn.querySelector('span');
                    if (sp) sp.textContent = c.email;
                });
            }

            if (Array.isArray(c.socials)) {
                const html = c.socials.map(s => `
                    <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(s.name)}">
                        <i class="${escapeHtml(s.icon)}"></i>
                    </a>
                `).join('');
                document.querySelectorAll('.social-links').forEach(box => { box.innerHTML = html; });
            }
            bindCopyButtons();
        }
    }

    // 1. Immediately hydrate synchronously from local cached snapshot (0ms reload, zero flash!)
    let lastAppliedSnapshotStr = '';
    if (window.__CMS_BOOT_SNAPSHOT__) {
        try {
            lastAppliedSnapshotStr = JSON.stringify(window.__CMS_BOOT_SNAPSHOT__);
            applyCmsData(window.__CMS_BOOT_SNAPSHOT__);
        } catch { /* ignore corrupt cache */ }
    }

    // 2. Refresh live from /api/portfolio, update snapshot cache, and release first-visit cloak
    if (window.location.protocol !== 'file:') {
        fetch('/api/portfolio', { cache: 'no-store' })
            .then(r => (r.ok ? r.json() : null))
            .then(json => {
                if (json?.ok && json.data) {
                    const freshStr = JSON.stringify(json.data);
                    if (freshStr !== lastAppliedSnapshotStr) {
                        lastAppliedSnapshotStr = freshStr;
                        applyCmsData(json.data);
                    }
                    try {
                        localStorage.setItem('khaled_cms_snapshot_v1', freshStr);
                    } catch { /* ignore quota errors */ }
                }
            })
            .catch(() => { /* silently keep cached/static fallback */ })
            .finally(() => {
                document.documentElement.classList.remove('cms-booting');
            });

        // 3. Log lightweight visitor IP telemetry (once per 60s per tab session)
        try {
            const lastPing = Number(sessionStorage.getItem('khaled_visit_ping_ts') || 0);
            if (Date.now() - lastPing > 60000) {
                sessionStorage.setItem('khaled_visit_ping_ts', String(Date.now()));
                fetch('/api/visitors', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    keepalive: true,
                    body: JSON.stringify({
                        path: window.location.pathname || '/',
                        referrer: document.referrer || ''
                    })
                }).catch(() => {});
            }
        } catch { /* ignore */ }
    } else {
        document.documentElement.classList.remove('cms-booting');
    }
})();
