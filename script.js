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
        showToast(`Downloading ${CV_DOWNLOAD_NAME}...`);
    }

    document.querySelectorAll('.cv-download-trigger').forEach((el) => {
        el.addEventListener('click', () => {
            showToast(`Downloading ${CV_DOWNLOAD_NAME}...`);
        });
    });

    /* ======================================================================
       2. Theme Engine (Crimson Red / Emerald Green / Sapphire Blue)
       ====================================================================== */
    const themeLabels = {
        red: 'Crimson Red',
        green: 'Emerald Green',
        blue: 'Sapphire Blue'
    };

    const themeButtons = document.querySelectorAll('.theme-dot[data-set-theme]');
    const viewerThemeSwitcher = document.getElementById('viewer-theme-switcher');
    let themeRgb = { primary: '59, 130, 246', secondary: '56, 189, 248', base: '5, 9, 20' };

    function setViewerThemeSwitchVisibility(enabled) {
        viewerThemeSwitchEnabled = Boolean(enabled);
        viewerThemeSwitcher?.classList.toggle('cms-hidden', !viewerThemeSwitchEnabled);
    }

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
        });
    });

    /* ======================================================================
       3. Theme-Aware Dual-Mode Background Canvas (Network + Matrix Mode)
       ====================================================================== */
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas?.getContext ? canvas.getContext('2d') : null;

    let canvasMode = 'network';
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointer = { x: -9999, y: -9999 };

    let nodes = [];
    const matrixChars = '01ABCDEF#$%<>/{}[]KHALEDNOCSEC';
    const matrixFontSize = 15;
    let matrixDrops = [];
    let lastMatrixTick = 0;

    function recolorNodes() {
        nodes.forEach((n, idx) => {
            n.color = idx % 2 === 0
                ? `rgba(${themeRgb.primary}, 0.72)`
                : `rgba(${themeRgb.secondary}, 0.72)`;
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

        const nodeCount = Math.min(60, Math.max(22, Math.floor((width * height) / 25000)));
        nodes = Array.from({ length: nodeCount }, (_, idx) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.38,
            vy: (Math.random() - 0.5) * 0.38,
            radius: Math.random() * 1.7 + 1.1,
            color: idx % 2 === 0
                ? `rgba(${themeRgb.primary}, 0.72)`
                : `rgba(${themeRgb.secondary}, 0.72)`
        }));

        const cols = Math.floor(width / matrixFontSize);
        matrixDrops = Array.from({ length: cols }, () => Math.floor(Math.random() * -30));
    }

    function drawNetwork() {
        ctx.clearRect(0, 0, width, height);
        const maxDist = 142;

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
                    const alpha = (1 - dist / maxDist) * 0.14;
                    ctx.strokeStyle = `rgba(${themeRgb.primary}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(n.x, n.y);
                    ctx.lineTo(other.x, other.y);
                    ctx.stroke();
                }
            }

            const pDist = Math.hypot(n.x - pointer.x, n.y - pointer.y);
            if (pDist < 175) {
                const pAlpha = (1 - pDist / 175) * 0.25;
                ctx.strokeStyle = `rgba(${themeRgb.secondary}, ${pAlpha.toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(pointer.x, pointer.y);
                ctx.stroke();
            }

            ctx.fillStyle = n.color;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawMatrix(timestamp) {
        if (timestamp - lastMatrixTick < 42) return;
        lastMatrixTick = timestamp;

        ctx.fillStyle = `rgba(${themeRgb.base}, 0.14)`;
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${matrixFontSize}px "JetBrains Mono", monospace`;

        for (let i = 0; i < matrixDrops.length; i++) {
            const text = matrixChars.charAt(Math.floor(Math.random() * matrixChars.length));
            ctx.fillStyle = i % 3 === 0
                ? `rgba(${themeRgb.secondary}, 0.54)`
                : `rgba(${themeRgb.primary}, 0.5)`;
            ctx.fillText(text, i * matrixFontSize, matrixDrops[i] * matrixFontSize);

            if (matrixDrops[i] * matrixFontSize > height && Math.random() > 0.975) {
                matrixDrops[i] = 0;
            }
            matrixDrops[i]++;
        }
    }

    function animateCanvas(timestamp) {
        if (!document.hidden && ctx) {
            if (canvasMode === 'matrix') {
                drawMatrix(timestamp);
            } else {
                drawNetwork();
            }
        }
        requestAnimationFrame(animateCanvas);
    }

    function toggleMatrixMode() {
        if (!ctx) return 'unavailable';
        canvasMode = canvasMode === 'network' ? 'matrix' : 'network';
        ctx.clearRect(0, 0, width, height);
        if (canvasMode === 'matrix') {
            const cols = Math.max(1, Math.floor(width / matrixFontSize));
            const maxRows = Math.max(1, Math.floor(height / matrixFontSize));
            matrixDrops = Array.from({ length: cols }, () => Math.floor(Math.random() * maxRows));
            lastMatrixTick = 0;
            drawMatrix(performance.now());
        } else {
            drawNetwork();
        }
        return canvasMode;
    }

    let modeToastEl = null;
    let modeToastTimer = null;

    function showModeToast(mode) {
        if (!toastContainer) return;
        if (modeToastTimer) clearTimeout(modeToastTimer);
        if (!modeToastEl || !modeToastEl.isConnected) {
            modeToastEl = document.createElement('div');
            modeToastEl.className = 'toast';
            toastContainer.appendChild(modeToastEl);
        } else {
            modeToastEl.classList.remove('fade-out');
        }
        const label = mode === 'matrix' ? 'Matrix Mode Active' : 'Network Topology Active';
        modeToastEl.innerHTML = `<i class="fas ${mode === 'matrix' ? 'fa-code' : 'fa-diagram-project'}"></i><span>${label}</span>`;
        modeToastTimer = setTimeout(() => {
            if (!modeToastEl) return;
            modeToastEl.classList.add('fade-out');
            setTimeout(() => {
                modeToastEl?.remove();
                modeToastEl = null;
            }, 240);
        }, 1400);
    }

    // Toggle Matrix <-> Network Topology on any click across the site
    if (canvas && ctx && !prefersReducedMotion) {
        document.addEventListener('click', (e) => {
            if (window.getSelection && window.getSelection().toString().length > 0) return;
            if (e.target.closest('input, textarea, select, [data-cmd="matrix"], .modal-backdrop.open')) return;
            const nextMode = toggleMatrixMode();
            if (nextMode !== 'unavailable') {
                showModeToast(nextMode);
            }
        });
    }

    // Boot theme cleanly from <head> pre-resolved attribute before API hydrates
    const preResolvedTheme = document.documentElement.getAttribute('data-theme');
    applyTheme(themeLabels[preResolvedTheme] ? preResolvedTheme : 'blue', false, false);

    if (canvas && ctx && !prefersReducedMotion) {
        initCanvas();
        requestAnimationFrame(animateCanvas);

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
    const portraitHint = document.getElementById('portrait-3d-hint');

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
            if (hasInteracted) return;
            hasInteracted = true;
            portraitHint?.classList.add('interacted');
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
       5. Desktop Cursor Glow & Card Spotlight Tracking
       ====================================================================== */
    if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
        const glow = document.createElement('div');
        glow.className = 'cursor-glow';
        glow.setAttribute('aria-hidden', 'true');
        document.body.appendChild(glow);

        document.addEventListener('mousemove', (e) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            glow.style.left = `${e.clientX}px`;
            glow.style.top = `${e.clientY}px`;
        }, { passive: true });

        document.addEventListener('mouseleave', () => {
            pointer.x = -9999;
            pointer.y = -9999;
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
        { label: 'Copy Email Address', tag: 'Action', icon: 'fa-envelope', run: () => copyToClipboard('khaledbinarob@gmail.com', 'Email') },
        { label: 'Copy Phone Number', tag: 'Action', icon: 'fa-phone', run: () => copyToClipboard('+880 1608-253426', 'Phone') },
        { label: 'Focus Interactive Terminal', tag: 'CLI', icon: 'fa-terminal', run: () => {
            const term = document.getElementById('interactive-terminal');
            term?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => terminalInput?.focus(), 420);
        }},
        { label: 'Theme: Crimson Red', tag: 'Color', icon: 'fa-palette', run: () => applyTheme('red', true) },
        { label: 'Theme: Emerald Green', tag: 'Color', icon: 'fa-palette', run: () => applyTheme('green', true) },
        { label: 'Theme: Sapphire Blue', tag: 'Color', icon: 'fa-palette', run: () => applyTheme('blue', true) },
        { label: 'Toggle Matrix Rain Background', tag: 'Effect', icon: 'fa-code', run: () => {
            const m = toggleMatrixMode();
            showToast(m === 'matrix' ? 'Matrix mode enabled' : 'Network topology restored');
        }},
        { label: 'Open Project: BARTER', tag: 'Project', icon: 'fa-exchange-alt', run: () => openProjectModal('barter') },
        { label: 'Open Project: SHOPPER', tag: 'Project', icon: 'fa-calculator', run: () => openProjectModal('shopper') },
        { label: 'Open Project: ONUDAAN', tag: 'Project', icon: 'fa-qrcode', run: () => openProjectModal('onudaan') },
        { label: 'Go to About & Journey', tag: 'Section', icon: 'fa-user', run: () => document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth' }) },
        { label: 'Go to Services & Capabilities', tag: 'Section', icon: 'fa-layer-group', run: () => document.querySelector('#capabilities')?.scrollIntoView({ behavior: 'smooth' }) },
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
        return cmdItems.filter(item => viewerThemeSwitchEnabled || item.tag !== 'Color');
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
        setTimeout(() => cmdSearchInput?.focus(), 60);
    }

    function closeCmdPalette() {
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
            if (cmdBackdrop?.classList.contains('open')) closeCmdPalette();
            if (projectModal?.classList.contains('open')) closeProjectModal();
            if (cvModal?.classList.contains('open')) closeCvModal();
            closeMobileMenu();
        }
    });

    /* ======================================================================
       9. Interactive Hero Terminal (CLI + History + Tab Autocomplete)
       ====================================================================== */
    const terminalOutput = document.getElementById('terminal-output');
    const terminalForm = document.getElementById('terminal-form');
    const terminalInput = document.getElementById('terminal-input');
    const terminalClearBtn = document.getElementById('terminal-clear-btn');
    const terminalChips = document.querySelectorAll('.term-chip');

    const commandHistory = [];
    let historyCursor = -1;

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
        'help', 'neofetch', 'whoami', 'skills', 'experience', 'education',
        'projects', 'open', 'cv', 'resume', 'theme', 'awards', 'languages',
        'contact', 'social', 'goto', 'matrix', 'ping', 'date', 'clear'
    ];

    function appendTerminalEntry(rawCmd, htmlContent) {
        if (!terminalOutput) return;
        if (rawCmd !== null) {
            const cmdLine = document.createElement('div');
            cmdLine.className = 'term-line';
            cmdLine.innerHTML = `<span class="term-prompt">guest@khaled:~$</span> <span class="term-cmd">${escapeHtml(rawCmd)}</span>`;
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

    function runTerminalCommand(rawInput) {
        const trimmed = rawInput.trim();
        if (!trimmed) return;

        commandHistory.push(trimmed);
        historyCursor = commandHistory.length;

        const parts = trimmed.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts.slice(1).join(' ').toLowerCase();

        switch (cmd) {
            case 'help':
                appendTerminalEntry(trimmed, `
                    <div class="term-highlight">Available Commands:</div>
                    <div class="term-grid-row"><span class="term-key">neofetch</span><span>System &amp; developer specs card</span></div>
                    <div class="term-grid-row"><span class="term-key">whoami</span><span>Profile overview &amp; status</span></div>
                    <div class="term-grid-row"><span class="term-key">cv / resume</span><span>Preview CV (or run <span class="term-highlight">cv download</span>)</span></div>
                    <div class="term-grid-row"><span class="term-key">theme &lt;name&gt;</span><span>Switch theme: red, green, blue</span></div>
                    <div class="term-grid-row"><span class="term-key">skills</span><span>Technical stack &amp; specializations</span></div>
                    <div class="term-grid-row"><span class="term-key">experience</span><span>BornoSoft &amp; Explore Online ISP</span></div>
                    <div class="term-grid-row"><span class="term-key">education</span><span>DIU B.Sc. SWE &amp; Haziganj Degree College</span></div>
                    <div class="term-grid-row"><span class="term-key">projects</span><span>Featured builds (or <span class="term-highlight">open barter</span>)</span></div>
                    <div class="term-grid-row"><span class="term-key">languages</span><span>5 spoken languages (CEFR levels)</span></div>
                    <div class="term-grid-row"><span class="term-key">awards</span><span>DIU &amp; BUET competition honors</span></div>
                    <div class="term-grid-row"><span class="term-key">contact</span><span>Email, phone &amp; location</span></div>
                    <div class="term-grid-row"><span class="term-key">goto &lt;sec&gt;</span><span>Navigate to any section</span></div>
                    <div class="term-grid-row"><span class="term-key">matrix</span><span>Toggle Matrix Rain background mode</span></div>
                    <div class="term-grid-row"><span class="term-key">ping / clear</span><span>Status telemetry or clear console</span></div>
                `);
                break;

            case 'neofetch':
                appendTerminalEntry(trimmed, `
                    <pre class="term-pre"> _  __ ____   khaled@midnight-ops
| |/ /|  _ \\  -------------------
| ' / | |_) | Role    : NOC Ops &amp; SQA Tester @ BornoSoft
| . \\ |  _ &lt;  Degree  : B.Sc. SWE (Cyber Security) @ DIU
|_|\\_\\|_| \\_\\ Exp     : 3.5+ yrs ISP Network Ops
              Stack   : MERN, C, Linux, SQA, Security
              Focus   : Pentesting, DevOps &amp; AI
              Resume  : Khaled_Bin_A_Rob_CV.pdf</pre>
                `);
                break;

            case 'whoami':
                appendTerminalEntry(trimmed, `
                    <div class="term-ok">Khaled Bin A. Rob</div>
                    <div class="term-info">NOC Professional (3.5+ yrs) &bull; Software Tester @ BornoSoft &bull; B.Sc. SWE @ DIU</div>
                    <div class="term-info">Location: Ashulia, Savar, Dhaka (1349)</div>
                `);
                break;

            case 'cv':
            case 'resume':
                if (arg === 'download' || arg === '-d') {
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Initiating PDF download: ${CV_DOWNLOAD_NAME}...</div>`);
                    triggerCvDownload();
                } else {
                    appendTerminalEntry(trimmed, `
                        <div class="term-ok">[OK] Opening interactive CV preview...</div>
                        <div class="term-info">Direct file: <a class="term-link" href="${CV_URL}" download="${CV_DOWNLOAD_NAME}">${CV_DOWNLOAD_NAME}</a> (or run <span class="term-highlight">cv download</span>)</div>
                    `);
                    openCvModal();
                }
                break;

            case 'theme':
                if (!viewerThemeSwitchEnabled) {
                    appendTerminalEntry(trimmed, `<div class="term-warn">[LOCKED] Theme selection is controlled by the site administrator.</div>`);
                } else if (themeLabels[arg]) {
                    applyTheme(arg, true, true);
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Active theme updated to ${themeLabels[arg]}.</div>`);
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: theme &lt;red | green | blue&gt;</div>`);
                }
                break;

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
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: open &lt;barter | shopper | onudaan&gt;</div>`);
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
                    <div class="term-info">Bangla [C2 Native] &bull; English [C1 Pro] &bull; Arabic [B2 Working] &bull; Hindi [B1] &bull; Urdu [B1]</div>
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
                    const targetEl = document.querySelector(sectionAliases[arg]);
                    if (targetEl) {
                        targetEl.scrollIntoView({ behavior: 'smooth' });
                        appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Navigating to ${escapeHtml(sectionAliases[arg])}...</div>`);
                    }
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-warn">Usage: goto &lt;home | about | services | skills | projects | contact&gt;</div>`);
                }
                break;

            case 'matrix': {
                const mode = toggleMatrixMode();
                if (mode === 'matrix') {
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Matrix Rain activated. Run <span class="term-highlight">matrix</span> again to restore Network Topology.</div>`);
                    showToast('Matrix mode enabled');
                } else {
                    appendTerminalEntry(trimmed, `<div class="term-ok">[OK] Network Constellation topology restored.</div>`);
                    showToast('Network topology restored');
                }
                break;
            }

            case 'ping':
                appendTerminalEntry(trimmed, `
                    <div class="term-info">PING khaled.rob (127.0.0.1): 56 data bytes</div>
                    <div class="term-ok">64 bytes from khaled.rob: icmp_seq=0 ttl=64 time=1.12 ms</div>
                    <div class="term-highlight">--- 0% packet loss | NOC status: ONLINE ---</div>
                `);
                break;

            case 'date':
                appendTerminalEntry(trimmed, `<div class="term-info">${escapeHtml(new Date().toLocaleString())}</div>`);
                break;

            case 'sudo':
                appendTerminalEntry(trimmed, `<div class="term-err">[ACCESS DENIED] guest is not in the sudoers file. Nice try, pentester ;)</div>`);
                break;

            case 'ls':
                appendTerminalEntry(trimmed, `<div class="term-info">Khaled_Bin_A_Rob_CV.pdf &nbsp; about.md &nbsp; skills.json &nbsp; projects/ &nbsp; contact.enc</div>`);
                break;

            case 'clear':
                if (terminalOutput) {
                    terminalOutput.innerHTML = `<div class="term-info">[OK] Console cleared. Type <span class="term-highlight">help</span> for commands.</div>`;
                }
                break;

            default:
                appendTerminalEntry(trimmed, `<div class="term-err">bash: ${escapeHtml(cmd)}: command not found. Type <span class="term-highlight">help</span>.</div>`);
        }
    }

    terminalForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!terminalInput) return;
        const value = terminalInput.value;
        terminalInput.value = '';
        runTerminalCommand(value);
    });

    terminalInput?.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!commandHistory.length) return;
            historyCursor = Math.max(0, historyCursor - 1);
            terminalInput.value = commandHistory[historyCursor];
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!commandHistory.length) return;
            historyCursor = Math.min(commandHistory.length, historyCursor + 1);
            terminalInput.value = commandHistory[historyCursor] || '';
        } else if (e.key === 'Tab') {
            e.preventDefault();
            const partial = terminalInput.value.trim().toLowerCase();
            if (!partial) return;
            const match = availableCommands.find(c => c.startsWith(partial));
            if (match) terminalInput.value = match;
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
                // Admin controls viewer theme directly -> always apply Admin's theme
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
                statsStrip.style.gridTemplateColumns = h.stats.map(() => '1fr').join(' auto ');
                statsStrip.innerHTML = h.stats.map((st, idx) => `
                    ${idx > 0 ? '<div class="stat-divider" aria-hidden="true"></div>' : ''}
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
                    <div class="lang-card" data-percent="${escapeHtml(l.percent)}">
                        <div class="lang-ring-wrap">
                            <svg class="lang-ring" viewBox="0 0 88 88" aria-hidden="true">
                                <circle class="ring-track" cx="44" cy="44" r="36" />
                                <circle class="ring-fill" cx="44" cy="44" r="36" />
                            </svg>
                            <div class="ring-center">
                                <span class="ring-cefr">${escapeHtml(l.cefr)}</span>
                                <span class="ring-pct">${escapeHtml(l.percent)}%</span>
                            </div>
                        </div>
                        <div class="lang-info">
                            <h4>${escapeHtml(l.name)}</h4>
                            <span class="lang-native">${escapeHtml(l.nativeScript || '')}</span>
                            <span class="lang-tier-pill tier-${escapeHtml(l.tierStyle || 'conv')}">${escapeHtml(l.tier)}</span>
                        </div>
                    </div>
                `).join('');
                ringsAnimated = false;
                if (languagePanel?.classList.contains('in-view')) animateLanguageRings();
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

            // Rebuild filter buttons dynamically
            const catLabels = { fullstack: 'Full Stack', systems: 'Systems / C', security: 'Cyber Security', ai: 'AI / ML' };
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
