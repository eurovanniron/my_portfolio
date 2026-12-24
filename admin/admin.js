/* ==========================================================================
   Khaled Portfolio — A-Z Admin Control Center SPA (/admin)
   ========================================================================== */

(() => {
    'use strict';

    let portfolioData = null;
    let messagesData = [];
    let visitorsData = { totalVisits: 0, uniqueIpCount: 0, todayVisits: 0, ips: [], recentHits: [] };
    let visitorView = 'ips';
    let visitorSearchQuery = '';
    let msgFilter = 'all';
    let isDirty = false;
    let currentUser = null;

    const $ = (id) => document.getElementById(id);

    const SECTION_TOGGLE_LABELS = [
        { key: 'showStats', label: 'Hero Stats Strip' },
        { key: 'showTerminal', label: 'Interactive Hero Terminal' },
        { key: 'showPortraitBadges', label: '3D Portrait Floating Badges' },
        { key: 'showAbout', label: 'About & Timeline Section' },
        { key: 'showCapabilities', label: 'Services / What I Bring' },
        { key: 'showSkills', label: 'Technical Arsenal & Skills' },
        { key: 'showLanguages', label: 'Language Protocols' },
        { key: 'showCertifications', label: 'Certifications & Awards' },
        { key: 'showProjects', label: 'Featured Projects Section' },
        { key: 'showContact', label: 'Contact & Message Form' }
    ];

    const TAB_TITLES = {
        overview: 'Overview',
        messages: 'Visitor Messages Inbox',
        visitors: 'Visitor IPs & Telemetry',
        site: 'Site, Theme & Sections',
        hero: 'Hero, Terminal & Stats',
        media: 'Profile Photo & CV Upload',
        about: 'About & Career Timeline',
        capabilities: 'Services & Capabilities',
        skills: 'Skills, Languages & Certifications',
        projects: 'Projects Repository',
        contact: 'Contact & Social Links',
        security: 'Security & Backup'
    };

    /* ======================================================================
       Helpers & API Client
       ====================================================================== */
    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function showToast(msg, isError = false) {
        const box = $('toast-container');
        if (!box) return;
        const el = document.createElement('div');
        el.className = `toast ${isError ? 'error' : ''}`;
        el.innerHTML = `<i class="fas ${isError ? 'fa-circle-exclamation' : 'fa-check-circle'}"></i><span>${esc(msg)}</span>`;
        box.appendChild(el);
        setTimeout(() => el.remove(), 3200);
    }

    function markDirty(dirty = true) {
        isDirty = dirty;
        const badge = $('save-state-badge');
        const mobileBar = $('mobile-save-bar');
        if (mobileBar) mobileBar.classList.toggle('visible', dirty);
        if (!badge) return;
        if (dirty) {
            badge.className = 'save-state dirty';
            badge.innerHTML = '<i class="fas fa-circle-dot"></i> Unsaved changes';
        } else {
            badge.className = 'save-state synced';
            badge.innerHTML = '<i class="fas fa-circle-check"></i> All changes synced live';
        }
    }

    function getPath(obj, path) {
        return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : ''), obj);
    }

    function setPath(obj, path, value) {
        const parts = path.split('.');
        let cur = obj;
        for (let i = 0; i < parts.length - 1; i++) {
            if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
            cur = cur[parts[i]];
        }
        cur[parts[parts.length - 1]] = value;
    }

    async function apiFetch(url, options = {}) {
        const res = await fetch(url, {
            credentials: 'same-origin',
            ...options
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 && url !== '/api/auth/login' && url !== '/api/auth/session') {
            showAuthScreen();
            throw new Error(data.error || 'Session expired. Please sign in again.');
        }
        if (!res.ok) {
            throw new Error(data.error || `Request failed (${res.status})`);
        }
        return data;
    }

    function resolvePreviewUrl(url) {
        if (!url) return '';
        if (/^(https?:|\/|data:)/i.test(url)) return url;
        return `/${url}`;
    }

    /* ======================================================================
       Auth Screen & Session Lifecycle
       ====================================================================== */
    function showAuthScreen(setupMsg = '') {
        $('admin-app')?.classList.add('hidden');
        $('auth-screen')?.classList.remove('hidden');
        const banner = $('auth-setup-banner');
        if (banner) {
            if (setupMsg) {
                banner.textContent = setupMsg;
                banner.classList.remove('hidden');
            } else {
                banner.classList.add('hidden');
            }
        }
        setTimeout(() => $('login-username')?.focus(), 80);
    }

    function showAdminShell() {
        $('auth-screen')?.classList.add('hidden');
        $('admin-app')?.classList.remove('hidden');
    }

    async function boot() {
        try {
            const session = await apiFetch('/api/auth/session');
            updateStoragePill(session.storage);

            if (session.authenticated) {
                currentUser = session.user;
                $('sidebar-username').textContent = currentUser?.username || 'admin';
                $('sec-new-username').value = currentUser?.username || 'admin';
                showAdminShell();
                await loadAllAdminData();
            } else {
                let notice = '';
                if (session.setupRequired) {
                    notice = 'Setup required: Add ADMIN_USERNAME, ADMIN_PASSWORD, and AUTH_SECRET in Render / Vercel Environment Variables, then redeploy.';
                } else if (session.usingLocalDefaultPassword) {
                    notice = 'Local dev mode active. Default credentials: admin / admin1234 (Change inside Security tab or set ADMIN_USERNAME / ADMIN_PASSWORD).';
                }
                showAuthScreen(notice);
            }
        } catch (err) {
            showAuthScreen(`Could not connect to /api backend. Run locally with "node server.mjs" or deploy to Render / Vercel. (${err.message})`);
        }
    }

    function updateStoragePill(storage) {
        const pill = $('storage-pill');
        const label = $('storage-label');
        const warn = $('storage-warning-banner');
        if (!storage) return;

        if (label) label.textContent = storage.label || 'Connected';
        if (pill) pill.classList.toggle('warn', !storage.configured);

        if (warn) {
            if (!storage.configured) {
                if (storage.mode === 'render-ephemeral') {
                    warn.innerHTML = '<strong>Temporary Disk on Render Free Tier:</strong> Changes will reset when Render restarts or sleeps. Add <code>UPSTASH_REDIS_REST_URL</code> &amp; <code>UPSTASH_REDIS_REST_TOKEN</code> (or <code>KV_REST_API_URL</code> &amp; <code>KV_REST_API_TOKEN</code>) in <strong>Render &rarr; Environment</strong> for permanent cloud storage.';
                } else {
                    warn.innerHTML = '<strong>Cloud Database Not Connected:</strong> Add <code>Upstash Redis</code> credentials (<code>UPSTASH_REDIS_REST_URL</code> &amp; <code>UPSTASH_REDIS_REST_TOKEN</code>) in your hosting Environment Variables to save edits permanently.';
                }
                warn.classList.remove('hidden');
            } else {
                warn.classList.add('hidden');
            }
        }
    }

    $('toggle-login-pass')?.addEventListener('click', () => {
        const input = $('login-password');
        const icon = $('toggle-login-pass')?.querySelector('i');
        if (!input) return;
        const isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        if (icon) {
            icon.classList.toggle('fa-eye', !isPass);
            icon.classList.toggle('fa-eye-slash', isPass);
        }
    });

    $('login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = $('login-error');
        const btn = $('login-submit-btn');
        errBox?.classList.add('hidden');

        const username = $('login-username').value.trim();
        const password = $('login-password').value;

        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Verifying...</span>';

        try {
            const res = await apiFetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            currentUser = res.user;
            $('sidebar-username').textContent = currentUser?.username || username;
            $('sec-new-username').value = currentUser?.username || username;
            $('login-password').value = '';
            updateStoragePill(res.storage);
            showAdminShell();
            showToast(`Welcome back, ${currentUser?.username || 'Admin'}!`);
            await loadAllAdminData();
        } catch (err) {
            if (errBox) {
                errBox.textContent = err.message;
                errBox.classList.remove('hidden');
            }
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-right-to-bracket"></i><span>Authenticate &amp; Enter</span>';
        }
    });

    $('logout-btn')?.addEventListener('click', async () => {
        try {
            await apiFetch('/api/auth/logout', { method: 'POST' });
        } catch { /* ignore */ }
        markDirty(false);
        showAuthScreen();
        showToast('Signed out cleanly.');
    });

    /* ======================================================================
       Load & Save Full Portfolio + Messages
       ====================================================================== */
    function syncLocalBootSnapshot(data) {
        if (!data) return;
        try {
            localStorage.setItem('khaled_cms_snapshot_v1', JSON.stringify(data));
        } catch { /* ignore */ }
    }

    async function loadAllAdminData() {
        const [portRes, msgRes, visRes] = await Promise.all([
            apiFetch('/api/portfolio'),
            apiFetch('/api/messages').catch(() => ({ messages: [], unreadCount: 0 })),
            apiFetch('/api/visitors').catch(() => ({ totalVisits: 0, uniqueIpCount: 0, todayVisits: 0, ips: [], recentHits: [] }))
        ]);

        portfolioData = portRes.data;
        syncLocalBootSnapshot(portfolioData);
        messagesData = msgRes.messages || [];
        visitorsData = {
            totalVisits: visRes.totalVisits || 0,
            uniqueIpCount: visRes.uniqueIpCount || (visRes.ips || []).length,
            todayVisits: visRes.todayVisits || 0,
            ips: visRes.ips || [],
            recentHits: visRes.recentHits || []
        };
        updateStoragePill(portRes.storage);
        applyAdminTheme(portfolioData.meta?.defaultTheme || 'blue');
        renderEverything();
        markDirty(false);
    }

    async function savePortfolioLive() {
        if (!portfolioData) return;
        const btn = $('global-save-btn');
        const mBtn = $('mobile-save-btn');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Saving...</span>';
        }
        if (mBtn) {
            mBtn.disabled = true;
            mBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Saving...</span>';
        }
        try {
            const res = await apiFetch('/api/portfolio', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: portfolioData })
            });
            portfolioData = res.data;
            syncLocalBootSnapshot(portfolioData);
            markDirty(false);
            renderOverview();
            showToast(res.message || 'All changes published live!');
        } catch (err) {
            showToast(err.message, true);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-floppy-disk"></i><span>Save &amp; Publish</span>';
            }
            if (mBtn) {
                mBtn.disabled = false;
                mBtn.innerHTML = '<i class="fas fa-floppy-disk"></i><span>Save &amp; Publish</span>';
            }
        }
    }

    $('global-save-btn')?.addEventListener('click', savePortfolioLive);
    $('mobile-save-btn')?.addEventListener('click', savePortfolioLive);

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('admin-app')?.classList.contains('hidden')) {
            e.preventDefault();
            savePortfolioLive();
        }
    });

    window.addEventListener('beforeunload', (e) => {
        if (isDirty) {
            e.preventDefault();
            e.returnValue = '';
        }
    });

    /* ======================================================================
       Navigation, Mobile Drawer, Swipe Gestures & Theme Preview
       ====================================================================== */
    const DOCK_TABS = new Set(['overview', 'messages', 'projects', 'media']);

    function switchTab(tabId) {
        document.querySelectorAll('.side-link[data-tab]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.tab === tabId);
        });
        document.querySelectorAll('.mq-pill[data-tab]').forEach((pill) => {
            const isActive = pill.dataset.tab === tabId;
            pill.classList.toggle('active', isActive);
            if (isActive && window.innerWidth <= 860) {
                pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        });
        document.querySelectorAll('.mb-item[data-tab]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.tab === tabId);
        });
        $('mobile-menu-trigger')?.classList.toggle('active', !DOCK_TABS.has(tabId));

        document.querySelectorAll('.tab-panel').forEach((panel) => {
            panel.classList.toggle('active', panel.id === `tab-${tabId}`);
        });
        $('topbar-title').textContent = TAB_TITLES[tabId] || 'Admin';
        closeMobileSidebar();
        if (window.innerWidth <= 860) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    document.querySelectorAll('.side-link[data-tab], .mq-pill[data-tab], .mb-item[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('[data-jump]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.jump));
    });

    function openMobileSidebar() {
        $('admin-sidebar')?.classList.add('open');
        $('sidebar-backdrop')?.classList.add('open');
        if (window.innerWidth <= 860) document.body.style.overflow = 'hidden';
    }

    function closeMobileSidebar() {
        $('admin-sidebar')?.classList.remove('open');
        $('sidebar-backdrop')?.classList.remove('open');
        document.body.style.overflow = '';
    }

    $('open-sidebar-btn')?.addEventListener('click', openMobileSidebar);
    $('mobile-menu-trigger')?.addEventListener('click', () => {
        if ($('admin-sidebar')?.classList.contains('open')) closeMobileSidebar();
        else openMobileSidebar();
    });
    $('close-sidebar-btn')?.addEventListener('click', closeMobileSidebar);
    $('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

    // Touch swipe-left to dismiss mobile drawer smoothly
    let drawerTouchStartX = 0;
    const sidebarEl = $('admin-sidebar');
    sidebarEl?.addEventListener('touchstart', (e) => {
        drawerTouchStartX = e.touches?.[0]?.clientX || 0;
    }, { passive: true });
    sidebarEl?.addEventListener('touchend', (e) => {
        const endX = e.changedTouches?.[0]?.clientX || 0;
        if (drawerTouchStartX - endX > 60) closeMobileSidebar();
    }, { passive: true });

    const ADMIN_THEME_META = {
        blue:          { label: 'Sapphire Blue',   bg: '#050914' },
        green:         { label: 'Emerald Matrix',  bg: '#040b08' },
        red:           { label: 'Crimson Red',     bg: '#0c0507' },
        cyan:          { label: 'Arctic Cyan',     bg: '#040a0e' },
        purple:        { label: 'Cyber Violet',    bg: '#080512' },
        amber:         { label: 'Solar Amber',     bg: '#0c0904' },
        orange:        { label: 'Blaze Orange',    bg: '#0d0704' },
        pink:          { label: 'Neon Magenta',    bg: '#0d050b' },
        teal:          { label: 'Deep Teal',       bg: '#040b0b' },
        slate:         { label: 'Stealth Mono',    bg: '#07090d' },
        cyberpunk:     { label: 'Cyberpunk 2077',  bg: '#07060c' },
        aurora:        { label: 'Northern Aurora', bg: '#040910' },
        synthwave:     { label: 'Synthwave 84',    bg: '#0b0414' },
        gold:          { label: 'Obsidian Gold',   bg: '#080705' },
        bloodmoon:     { label: 'Blood Moon',      bg: '#0a040a' },
        'hacker-lime': { label: 'Zero-Day Acid',   bg: '#030804' }
    };

    const ADMIN_MODE_LABELS = {
        topology: 'Network Topology',
        matrix: 'Matrix Rain',
        radar: 'SOC Threat Radar',
        packets: 'Live Packet Flow',
        hexgrid: 'Cyber Hex Mesh',
        constellation: 'Orbital Starfield',
        circuit: 'PCB Circuit Traces',
        cyberwave: '3D Cyber Horizon',
        dna: 'Neural Helix Wave',
        minimal: 'Stealth Static'
    };

    const ADMIN_CURSOR_LABELS = {
        aura: 'Ambient Glow',
        'cyber-ring': 'Cyber Magnetic Ring',
        crosshair: 'Tactical Crosshair',
        'neon-trail': 'Neon Particle Trail',
        'terminal-block': 'Hacker Block',
        native: 'System Native'
    };

    const ADMIN_SOUND_LABELS = {
        'obsidian-glass': 'Obsidian Glass',
        'cyber-ops': 'Cyber SOC Ops',
        'mech-tactile': 'Mechanical Tactile',
        'synth-neon': 'Synthwave Neon',
        'stealth-sonar': 'Stealth Sonar',
        'matrix-modem': 'Terminal Matrix',
        'zen-chime': 'Zen Acoustic'
    };

    function applyAdminTheme(theme) {
        const valid = ADMIN_THEME_META[theme] ? theme : 'blue';
        document.documentElement.setAttribute('data-theme', valid);
        $('admin-theme-color-meta')?.setAttribute('content', ADMIN_THEME_META[valid].bg);
        document.querySelectorAll('.theme-choice[data-pick-theme]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.pickTheme === valid);
        });
    }

    function applyAdminVisualModeUi(mode, intensity, cursorTheme, soundPack, soundVolume) {
        const validMode = ADMIN_MODE_LABELS[mode] ? mode : 'topology';
        const validInt = ['subtle', 'balanced', 'intense'].includes(intensity) ? intensity : 'balanced';
        const validCursor = ADMIN_CURSOR_LABELS[cursorTheme] ? cursorTheme : 'aura';
        const validSound = ADMIN_SOUND_LABELS[soundPack] ? soundPack : 'obsidian-glass';
        const validVol = ['subtle', 'balanced', 'crisp'].includes(soundVolume) ? soundVolume : 'balanced';

        document.querySelectorAll('.mode-choice[data-pick-mode]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.pickMode === validMode);
        });
        document.querySelectorAll('[data-pick-intensity]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.pickIntensity === validInt);
        });
        document.querySelectorAll('.mode-choice[data-pick-cursor]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.pickCursor === validCursor);
        });
        document.querySelectorAll('.mode-choice[data-pick-sound]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.pickSound === validSound);
        });
        document.querySelectorAll('[data-pick-volume]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.pickVolume === validVol);
        });
        window.KhaledSoundEngine?.configure({ pack: validSound, volume: validVol });
    }

    /* ======================================================================
       Collapsible Repeater Accordions (Clean & Compact on Mobile)
       ====================================================================== */
    function wireRepeaterAccordions(container, { collapseExtraOnMobile = true, keepOpenIdx = -1 } = {}) {
        if (!container) return;
        const isMobile = window.innerWidth <= 860;
        const items = container.querySelectorAll('.repeater-item');
        items.forEach((item, idx) => {
            const head = item.querySelector('.repeater-head');
            const titleEl = head?.querySelector('.repeater-title');
            if (!head || !titleEl || head.dataset.accWired) return;
            head.dataset.accWired = '1';

            const wrapBtn = document.createElement('button');
            wrapBtn.type = 'button';
            wrapBtn.className = 'repeater-title-btn';
            wrapBtn.innerHTML = `<i class="fas fa-chevron-down repeater-chevron" aria-hidden="true"></i>`;
            titleEl.parentNode.insertBefore(wrapBtn, titleEl);
            wrapBtn.appendChild(titleEl);

            if (isMobile && collapseExtraOnMobile && idx > 0 && idx !== keepOpenIdx) {
                item.classList.add('is-collapsed');
            }

            head.addEventListener('click', (e) => {
                if (e.target.closest('.repeater-actions, .btn, .icon-btn')) return;
                item.classList.toggle('is-collapsed');
            });
        });
    }

    document.querySelectorAll('.theme-choice[data-pick-theme]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!portfolioData) return;
            const theme = btn.dataset.pickTheme;
            portfolioData.meta.defaultTheme = theme;
            applyAdminTheme(theme);
            markDirty(true);
            renderOverview();
        });
    });

    document.querySelectorAll('.mode-choice[data-pick-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!portfolioData) return;
            const mode = btn.dataset.pickMode;
            portfolioData.meta.backgroundMode = mode;
            applyAdminVisualModeUi(mode, portfolioData.meta.backgroundIntensity, portfolioData.meta.cursorTheme, portfolioData.meta.soundPack, portfolioData.meta.soundVolume);
            markDirty(true);
            renderOverview();
            showToast(`Background engine set to ${ADMIN_MODE_LABELS[mode]} — click Save & Publish.`);
        });
    });

    document.querySelectorAll('[data-pick-intensity]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!portfolioData) return;
            const intensity = btn.dataset.pickIntensity;
            portfolioData.meta.backgroundIntensity = intensity;
            applyAdminVisualModeUi(portfolioData.meta.backgroundMode, intensity, portfolioData.meta.cursorTheme, portfolioData.meta.soundPack, portfolioData.meta.soundVolume);
            markDirty(true);
        });
    });

    document.querySelectorAll('.mode-choice[data-pick-cursor]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!portfolioData) return;
            const cursor = btn.dataset.pickCursor;
            portfolioData.meta.cursorTheme = cursor;
            applyAdminVisualModeUi(portfolioData.meta.backgroundMode, portfolioData.meta.backgroundIntensity, cursor, portfolioData.meta.soundPack, portfolioData.meta.soundVolume);
            markDirty(true);
            renderOverview();
            showToast(`Cursor theme set to ${ADMIN_CURSOR_LABELS[cursor]} — click Save & Publish.`);
        });
    });

    document.querySelectorAll('.mode-choice[data-pick-sound]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!portfolioData) return;
            const pack = btn.dataset.pickSound;
            portfolioData.meta.soundPack = pack;
            if (!portfolioData.meta.enableSoundFx) {
                portfolioData.meta.enableSoundFx = true;
                if ($('toggle-fx-sound')) $('toggle-fx-sound').checked = true;
            }
            const vol = portfolioData.meta.soundVolume || 'balanced';
            applyAdminVisualModeUi(portfolioData.meta.backgroundMode, portfolioData.meta.backgroundIntensity, portfolioData.meta.cursorTheme, pack, vol);
            window.KhaledSoundEngine?.previewPack(pack, vol);
            markDirty(true);
            showToast(`Sound Pack: ${ADMIN_SOUND_LABELS[pack]} — click Save & Publish.`);
        });
    });

    document.querySelectorAll('[data-pick-volume]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!portfolioData) return;
            const vol = btn.dataset.pickVolume;
            portfolioData.meta.soundVolume = vol;
            const pack = portfolioData.meta.soundPack || 'obsidian-glass';
            applyAdminVisualModeUi(portfolioData.meta.backgroundMode, portfolioData.meta.backgroundIntensity, portfolioData.meta.cursorTheme, pack, vol);
            window.KhaledSoundEngine?.configure({ pack, volume: vol });
            window.KhaledSoundEngine?.play('click', { force: true, packOverride: pack });
            markDirty(true);
        });
    });

    document.querySelectorAll('[data-test-sfx]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const kind = btn.dataset.testSfx;
            const pack = portfolioData?.meta?.soundPack || 'obsidian-glass';
            const vol = portfolioData?.meta?.soundVolume || 'balanced';
            window.KhaledSoundEngine?.configure({ pack, volume: vol });
            window.KhaledSoundEngine?.play(kind, { force: true, packOverride: pack });
        });
    });

    $('toggle-viewer-theme-switch')?.addEventListener('change', (e) => {
        if (!portfolioData) return;
        portfolioData.meta.allowViewerThemeSwitch = Boolean(e.target.checked);
        markDirty(true);
        showToast(
            portfolioData.meta.allowViewerThemeSwitch
                ? 'Viewer theme switcher enabled — click Save & Publish.'
                : 'Viewer theme locked to Admin selection — click Save & Publish.'
        );
    });

    $('toggle-viewer-mode-switch')?.addEventListener('change', (e) => {
        if (!portfolioData) return;
        portfolioData.meta.allowViewerModeSwitch = Boolean(e.target.checked);
        markDirty(true);
        renderOverview();
        showToast(
            portfolioData.meta.allowViewerModeSwitch
                ? 'Visitors can now preview modes — click Save & Publish.'
                : 'Background mode locked to Admin only — click Save & Publish.'
        );
    });

    [
        ['toggle-fx-decrypt', 'enableTextDecrypt'],
        ['toggle-fx-hud', 'showTelemetryHud'],
        ['toggle-fx-3dcards', 'enable3dCards'],
        ['toggle-fx-sound', 'enableSoundFx'],
        ['toggle-sfx-hover', 'soundOnHover'],
        ['toggle-sfx-typing', 'soundOnTyping']
    ].forEach(([elId, metaKey]) => {
        $(elId)?.addEventListener('change', (e) => {
            if (!portfolioData) return;
            portfolioData.meta[metaKey] = Boolean(e.target.checked);
            if (metaKey === 'enableSoundFx' && e.target.checked) {
                window.KhaledSoundEngine?.previewPack(portfolioData.meta.soundPack || 'obsidian-glass', portfolioData.meta.soundVolume || 'balanced');
            }
            markDirty(true);
        });
    });

    /* ======================================================================
       Scalar Two-Way Data Binding
       ====================================================================== */
    function hydrateBoundInputs() {
        document.querySelectorAll('[data-bind]').forEach((el) => {
            const path = el.dataset.bind;
            el.value = getPath(portfolioData, path) ?? '';
        });
    }

    document.querySelectorAll('[data-bind]').forEach((el) => {
        el.addEventListener('input', () => {
            if (!portfolioData) return;
            setPath(portfolioData, el.dataset.bind, el.value);
            markDirty(true);
        });
    });

    /* ======================================================================
       Render All Editors
       ====================================================================== */
    function renderEverything() {
        if (!portfolioData) return;
        hydrateBoundInputs();
        renderOverview();
        renderSectionToggles();
        renderMediaPreviews();
        renderHeroRoles();
        renderHeroStats();
        renderAboutMeta();
        renderTimeline();
        renderCapabilities();
        renderCoreStack();
        renderSpecializations();
        renderLanguages();
        renderCertifications();
        renderProjects();
        renderSocials();
        renderMessages();
        renderVisitors();
    }

    function renderOverview() {
        const unread = messagesData.filter(m => !m.read).length;
        const themeName = ADMIN_THEME_META[portfolioData.meta?.defaultTheme || 'blue']?.label || 'Sapphire Blue';
        const modeName = ADMIN_MODE_LABELS[portfolioData.meta?.backgroundMode || 'topology'] || 'Network Topology';

        $('overview-kpis').innerHTML = `
            <div class="kpi-card glass">
                <div class="kpi-top"><span>VISITOR IPS</span><i class="fas fa-network-wired"></i></div>
                <div class="kpi-num">${visitorsData.uniqueIpCount || 0}</div>
                <div class="kpi-sub">${visitorsData.totalVisits || 0} total visits (${visitorsData.todayVisits || 0} today)</div>
            </div>
            <div class="kpi-card glass">
                <div class="kpi-top"><span>PROJECTS</span><i class="fas fa-folder-open"></i></div>
                <div class="kpi-num">${(portfolioData.projects?.items || []).length}</div>
                <div class="kpi-sub">${(portfolioData.skills?.coreStack || []).length} skills &bull; ${(portfolioData.skills?.languages || []).length} langs</div>
            </div>
            <div class="kpi-card glass">
                <div class="kpi-top"><span>UNREAD INBOX</span><i class="fas fa-envelope"></i></div>
                <div class="kpi-num">${unread}</div>
                <div class="kpi-sub">${messagesData.length} total visitor messages</div>
            </div>
            <div class="kpi-card glass">
                <div class="kpi-top"><span>THEME &amp; VISUALS</span><i class="fas fa-wand-magic-sparkles"></i></div>
                <div class="kpi-num" style="font-size:1.18rem;padding-top:6px;">${esc(themeName)}</div>
                <div class="kpi-sub">${esc(modeName)} &bull; ${portfolioData.meta?.allowViewerModeSwitch ? 'Viewer unlocked' : 'Admin locked'}</div>
            </div>
        `;

        const recentBox = $('overview-recent-messages');
        if (messagesData.length === 0) {
            recentBox.innerHTML = '<div class="empty-state">No visitor messages yet. Submissions from your contact form will appear here.</div>';
        } else {
            recentBox.innerHTML = messagesData.slice(0, 3).map(m => `
                <div class="msg-card ${m.read ? '' : 'unread'}">
                    <div class="msg-top">
                        <div class="msg-sender">
                            ${m.read ? '' : '<span class="msg-unread-dot"></span>'}
                            <strong>${esc(m.name)}</strong>
                            <span class="msg-email">&lt;${esc(m.email)}&gt;</span>
                        </div>
                        <span class="msg-date">${new Date(m.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div class="msg-subject">${esc(m.subject)}</div>
                </div>
            `).join('');
        }
    }

    function renderSectionToggles() {
        const viewerToggle = $('toggle-viewer-theme-switch');
        if (viewerToggle) {
            viewerToggle.checked = Boolean(portfolioData.meta?.allowViewerThemeSwitch);
        }
        const modeToggle = $('toggle-viewer-mode-switch');
        if (modeToggle) {
            modeToggle.checked = Boolean(portfolioData.meta?.allowViewerModeSwitch);
        }
        if ($('toggle-fx-decrypt')) $('toggle-fx-decrypt').checked = portfolioData.meta?.enableTextDecrypt !== false;
        if ($('toggle-fx-hud')) $('toggle-fx-hud').checked = portfolioData.meta?.showTelemetryHud !== false;
        if ($('toggle-fx-3dcards')) $('toggle-fx-3dcards').checked = portfolioData.meta?.enable3dCards !== false;
        if ($('toggle-fx-sound')) $('toggle-fx-sound').checked = Boolean(portfolioData.meta?.enableSoundFx);
        if ($('toggle-sfx-hover')) $('toggle-sfx-hover').checked = portfolioData.meta?.soundOnHover !== false;
        if ($('toggle-sfx-typing')) $('toggle-sfx-typing').checked = portfolioData.meta?.soundOnTyping !== false;

        applyAdminVisualModeUi(
            portfolioData.meta?.backgroundMode || 'topology',
            portfolioData.meta?.backgroundIntensity || 'balanced',
            portfolioData.meta?.cursorTheme || 'aura',
            portfolioData.meta?.soundPack || 'obsidian-glass',
            portfolioData.meta?.soundVolume || 'balanced'
        );

        const grid = $('section-toggles-grid');
        grid.innerHTML = SECTION_TOGGLE_LABELS.map(({ key, label }) => {
            const checked = portfolioData.sections?.[key] !== false;
            return `
                <label class="toggle-row">
                    <span>${esc(label)}</span>
                    <span class="switch">
                        <input type="checkbox" data-section-toggle="${key}" ${checked ? 'checked' : ''}>
                        <span class="slider"></span>
                    </span>
                </label>
            `;
        }).join('');

        grid.querySelectorAll('[data-section-toggle]').forEach((cb) => {
            cb.addEventListener('change', () => {
                portfolioData.sections[cb.dataset.sectionToggle] = cb.checked;
                markDirty(true);
            });
        });
    }

    /* ---------- Hero Roles & Stats ---------- */
    function renderHeroRoles() {
        const box = $('hero-roles-editor');
        const roles = portfolioData.hero.roles || [];
        box.innerHTML = roles.map((role, idx) => `
            <span class="tag-pill">
                <span>${esc(role)}</span>
                <button type="button" data-del-role="${idx}" aria-label="Remove role">&times;</button>
            </span>
        `).join('');

        box.querySelectorAll('[data-del-role]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.hero.roles.splice(Number(btn.dataset.delRole), 1);
                renderHeroRoles();
                markDirty(true);
            });
        });
    }

    function addRole() {
        const input = $('add-role-input');
        const val = input.value.trim();
        if (!val) return;
        portfolioData.hero.roles.push(val);
        input.value = '';
        renderHeroRoles();
        markDirty(true);
    }

    $('add-role-btn')?.addEventListener('click', addRole);
    $('add-role-input')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addRole(); }
    });

    function renderHeroStats() {
        const box = $('hero-stats-editor');
        const stats = portfolioData.hero.stats || [];
        box.innerHTML = stats.map((st, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">Stat #${idx + 1}</span>
                    <div class="repeater-actions">
                        <button type="button" class="btn btn-danger btn-sm" data-del-stat="${idx}"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <div class="field-row cols-3">
                    <div class="field">
                        <label>Number</label>
                        <input type="number" step="0.1" value="${esc(st.value)}" data-stat-field="${idx}:value">
                    </div>
                    <div class="field">
                        <label>Suffix (+, %, K)</label>
                        <input type="text" value="${esc(st.suffix)}" data-stat-field="${idx}:suffix">
                    </div>
                    <div class="field">
                        <label>Decimals (0 or 1)</label>
                        <input type="number" min="0" max="2" value="${esc(st.decimals)}" data-stat-field="${idx}:decimals">
                    </div>
                </div>
                <div class="field">
                    <label>Label</label>
                    <input type="text" value="${esc(st.label)}" data-stat-field="${idx}:label">
                </div>
            </div>
        `).join('');

        box.querySelectorAll('[data-stat-field]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.statField.split(':');
                const val = (field === 'value' || field === 'decimals') ? Number(inp.value) : inp.value;
                portfolioData.hero.stats[Number(idx)][field] = val;
                markDirty(true);
            });
        });

        box.querySelectorAll('[data-del-stat]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.hero.stats.splice(Number(btn.dataset.delStat), 1);
                renderHeroStats();
                markDirty(true);
            });
        });
    }

    $('add-stat-btn')?.addEventListener('click', () => {
        portfolioData.hero.stats.push({ value: 10, suffix: '+', decimals: 0, label: 'New Metric' });
        renderHeroStats();
        markDirty(true);
    });

    /* ---------- Media & CV Upload ---------- */
    function renderMediaPreviews() {
        const media = portfolioData.media || {};
        $('admin-avatar-preview').src = resolvePreviewUrl(media.avatarUrl || 'profile.jpg');
        $('avatar-url-label').textContent = media.avatarUrl || 'profile.jpg';
        $('avatar-updated-label').textContent = media.avatarUpdatedAt
            ? `Updated: ${new Date(media.avatarUpdatedAt).toLocaleString()}`
            : 'Default portrait active';

        $('cv-url-label').textContent = media.cvDownloadName || 'Khaled_Bin_A_Rob_CV.pdf';
        $('cv-updated-label').textContent = media.cvUpdatedAt
            ? `Uploaded: ${new Date(media.cvUpdatedAt).toLocaleString()}`
            : 'Default My CV.pdf active';
        $('admin-cv-open-link').href = resolvePreviewUrl(media.cvUrl || 'My%20CV.pdf');
    }

    async function handleFileUpload(type, file) {
        if (!file) return;
        const statusEl = $(type === 'cv' ? 'cv-upload-status' : 'avatar-upload-status');
        statusEl.style.color = 'var(--accent-soft)';
        statusEl.textContent = `Uploading ${file.name}...`;

        try {
            const fd = new FormData();
            fd.append('type', type);
            fd.append('file', file);

            const res = await apiFetch('/api/upload', { method: 'POST', body: fd });
            portfolioData = res.data;
            syncLocalBootSnapshot(portfolioData);
            renderMediaPreviews();
            statusEl.style.color = 'var(--emerald)';
            statusEl.textContent = `[OK] Uploaded & published via ${res.storage}!`;
            showToast(`${type === 'cv' ? 'CV PDF' : 'Profile Photo'} uploaded & live!`);
        } catch (err) {
            statusEl.style.color = '#fda4af';
            statusEl.textContent = `[ERR] ${err.message}`;
            showToast(err.message, true);
        }
    }

    function wireDropzone(inputId, dropId, type) {
        const input = $(inputId);
        const drop = $(dropId);
        input?.addEventListener('change', () => {
            if (input.files?.[0]) handleFileUpload(type, input.files[0]);
            input.value = '';
        });
        drop?.addEventListener('dragover', (e) => {
            e.preventDefault();
            drop.classList.add('dragover');
        });
        drop?.addEventListener('dragleave', () => drop.classList.remove('dragover'));
        drop?.addEventListener('drop', (e) => {
            e.preventDefault();
            drop.classList.remove('dragover');
            const file = e.dataTransfer?.files?.[0];
            if (file) handleFileUpload(type, file);
        });
    }

    wireDropzone('avatar-file-input', 'avatar-dropzone', 'avatar');
    wireDropzone('cv-file-input', 'cv-dropzone', 'cv');

    $('reset-avatar-btn')?.addEventListener('click', () => {
        portfolioData.media.avatarUrl = 'profile.jpg';
        portfolioData.media.avatarUpdatedAt = null;
        renderMediaPreviews();
        markDirty(true);
        showToast('Portrait set to default profile.jpg — click Save & Publish.');
    });

    $('reset-cv-btn')?.addEventListener('click', () => {
        portfolioData.media.cvUrl = 'My%20CV.pdf';
        portfolioData.media.cvUpdatedAt = null;
        renderMediaPreviews();
        markDirty(true);
        showToast('CV reset to default My CV.pdf — click Save & Publish.');
    });

    /* ---------- About Meta & Timeline ---------- */
    function renderAboutMeta() {
        const box = $('about-meta-editor');
        const rows = portfolioData.about.metaRows || [];
        box.innerHTML = rows.map((row, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(row.label || `Row #${idx + 1}`)}</span>
                    <button type="button" class="btn btn-danger btn-sm" data-del-meta="${idx}"><i class="fas fa-trash"></i></button>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>FA Icon Class</label><input type="text" value="${esc(row.icon)}" data-meta-f="${idx}:icon"></div>
                    <div class="field"><label>Label</label><input type="text" value="${esc(row.label)}" data-meta-f="${idx}:label"></div>
                    <div class="field"><label>Value</label><input type="text" value="${esc(row.value)}" data-meta-f="${idx}:value"></div>
                </div>
            </div>
        `).join('');

        box.querySelectorAll('[data-meta-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.metaF.split(':');
                portfolioData.about.metaRows[Number(idx)][field] = inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-del-meta]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.about.metaRows.splice(Number(btn.dataset.delMeta), 1);
                renderAboutMeta();
                markDirty(true);
            });
        });
    }

    $('add-meta-row-btn')?.addEventListener('click', () => {
        portfolioData.about.metaRows.push({ icon: 'fas fa-star', label: 'Label', value: 'Value' });
        renderAboutMeta();
        markDirty(true);
    });

    function moveArrayItem(arr, idx, dir) {
        const target = idx + dir;
        if (target < 0 || target >= arr.length) return false;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        return true;
    }

    function renderTimeline() {
        const box = $('timeline-editor');
        const items = portfolioData.about.timeline || [];
        box.innerHTML = items.map((item, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(item.title || `Entry #${idx + 1}`)} (${esc(item.type)})</span>
                    <div class="repeater-actions">
                        <button type="button" class="icon-btn" data-move-tl="${idx}:-1" title="Move up"><i class="fas fa-arrow-up"></i></button>
                        <button type="button" class="icon-btn" data-move-tl="${idx}:1" title="Move down"><i class="fas fa-arrow-down"></i></button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-tl="${idx}"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <div class="field-row cols-3">
                    <div class="field">
                        <label>Type</label>
                        <select data-tl-f="${idx}:type">
                            <option value="work" ${item.type === 'work' ? 'selected' : ''}>Work Experience</option>
                            <option value="education" ${item.type === 'education' ? 'selected' : ''}>Education</option>
                        </select>
                    </div>
                    <div class="field">
                        <label>Badge Text</label>
                        <input type="text" value="${esc(item.badge)}" data-tl-f="${idx}:badge">
                    </div>
                    <div class="field">
                        <label>Date Range</label>
                        <input type="text" value="${esc(item.date)}" data-tl-f="${idx}:date">
                    </div>
                </div>
                <div class="field-row">
                    <div class="field"><label>Role / Degree Title</label><input type="text" value="${esc(item.title)}" data-tl-f="${idx}:title"></div>
                    <div class="field"><label>Organization / Institution</label><input type="text" value="${esc(item.org)}" data-tl-f="${idx}:org"></div>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Org URL</label><input type="url" value="${esc(item.orgUrl)}" data-tl-f="${idx}:orgUrl"></div>
                    <div class="field"><label>Location / CGPA</label><input type="text" value="${esc(item.location)}" data-tl-f="${idx}:location"></div>
                    <div class="field">
                        <label>Dot Highlight</label>
                        <select data-tl-f="${idx}:marker">
                            <option value="active" ${item.marker === 'active' ? 'selected' : ''}>Active Green Glow</option>
                            <option value="secondary" ${item.marker === 'secondary' ? 'selected' : ''}>Accent Glow</option>
                            <option value="default" ${item.marker === 'default' ? 'selected' : ''}>Standard</option>
                        </select>
                    </div>
                </div>
                <div class="field">
                    <label>Description</label>
                    <textarea rows="2" data-tl-f="${idx}:description">${esc(item.description)}</textarea>
                </div>
            </div>
        `).join('');

        box.querySelectorAll('[data-tl-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.tlF.split(':');
                portfolioData.about.timeline[Number(idx)][field] = inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-move-tl]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const [idx, dir] = btn.dataset.moveTl.split(':').map(Number);
                if (moveArrayItem(portfolioData.about.timeline, idx, dir)) {
                    renderTimeline();
                    markDirty(true);
                }
            });
        });
        box.querySelectorAll('[data-del-tl]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.about.timeline.splice(Number(btn.dataset.delTl), 1);
                renderTimeline();
                markDirty(true);
            });
        });
        wireRepeaterAccordions(box, { collapseExtraOnMobile: true });
    }

    $('add-timeline-btn')?.addEventListener('click', () => {
        portfolioData.about.timeline.unshift({
            id: `tl-${Date.now()}`,
            type: 'work',
            badge: 'Experience',
            date: '2026 — Present',
            title: 'New Role or Degree',
            org: 'Organization Name',
            orgUrl: '',
            location: 'Dhaka',
            description: 'Key responsibilities and achievements.',
            marker: 'default'
        });
        renderTimeline();
        markDirty(true);
    });

    /* ---------- Services / Capabilities ---------- */
    function renderCapabilities() {
        const box = $('capabilities-editor');
        const items = portfolioData.capabilities.items || [];
        box.innerHTML = items.map((item, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(item.title || `Service #${idx + 1}`)}</span>
                    <div class="repeater-actions">
                        <button type="button" class="icon-btn" data-move-cap="${idx}:-1"><i class="fas fa-arrow-up"></i></button>
                        <button type="button" class="icon-btn" data-move-cap="${idx}:1"><i class="fas fa-arrow-down"></i></button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-cap="${idx}"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Title</label><input type="text" value="${esc(item.title)}" data-cap-f="${idx}:title"></div>
                    <div class="field"><label>FA Icon Class</label><input type="text" value="${esc(item.icon)}" data-cap-f="${idx}:icon"></div>
                    <div class="field">
                        <label>Icon Accent</label>
                        <select data-cap-f="${idx}:accent">
                            <option value="primary" ${item.accent === 'primary' ? 'selected' : ''}>Primary</option>
                            <option value="secondary" ${item.accent === 'secondary' ? 'selected' : ''}>Secondary</option>
                            <option value="mid" ${item.accent === 'mid' ? 'selected' : ''}>Mid</option>
                            <option value="emerald" ${item.accent === 'emerald' ? 'selected' : ''}>Emerald</option>
                        </select>
                    </div>
                </div>
                <div class="field"><label>Description</label><textarea rows="2" data-cap-f="${idx}:description">${esc(item.description)}</textarea></div>
                <div class="field"><label>Bullet Points (one per line)</label><textarea rows="3" data-cap-bullets="${idx}">${esc((item.bullets || []).join('\n'))}</textarea></div>
            </div>
        `).join('');

        box.querySelectorAll('[data-cap-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.capF.split(':');
                portfolioData.capabilities.items[Number(idx)][field] = inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-cap-bullets]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const idx = Number(inp.dataset.capBullets);
                portfolioData.capabilities.items[idx].bullets = inp.value.split('\n').map(s => s.trim()).filter(Boolean);
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-move-cap]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const [idx, dir] = btn.dataset.moveCap.split(':').map(Number);
                if (moveArrayItem(portfolioData.capabilities.items, idx, dir)) {
                    renderCapabilities();
                    markDirty(true);
                }
            });
        });
        box.querySelectorAll('[data-del-cap]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.capabilities.items.splice(Number(btn.dataset.delCap), 1);
                renderCapabilities();
                markDirty(true);
            });
        });
        wireRepeaterAccordions(box, { collapseExtraOnMobile: true });
    }

    $('add-capability-btn')?.addEventListener('click', () => {
        portfolioData.capabilities.items.push({
            id: `cap-${Date.now()}`,
            icon: 'fas fa-bolt',
            accent: 'primary',
            title: 'New Capability',
            description: 'Describe what you deliver in this area.',
            bullets: ['Key strength 1', 'Key strength 2']
        });
        renderCapabilities();
        markDirty(true);
    });

    /* ---------- Skills, Specializations, Languages & Certs ---------- */
    function renderCoreStack() {
        const box = $('core-stack-editor');
        box.innerHTML = (portfolioData.skills.coreStack || []).map((skill, idx) => `
            <span class="tag-pill">
                <span>${esc(skill)}</span>
                <button type="button" data-del-skill="${idx}" aria-label="Remove skill">&times;</button>
            </span>
        `).join('');

        box.querySelectorAll('[data-del-skill]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.skills.coreStack.splice(Number(btn.dataset.delSkill), 1);
                renderCoreStack();
                renderOverview();
                markDirty(true);
            });
        });
    }

    function addSkillChip() {
        const input = $('add-skill-input');
        const items = input.value.split(',').map(s => s.trim()).filter(Boolean);
        if (!items.length) return;
        portfolioData.skills.coreStack.push(...items);
        input.value = '';
        renderCoreStack();
        renderOverview();
        markDirty(true);
    }

    $('add-skill-btn')?.addEventListener('click', addSkillChip);
    $('add-skill-input')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addSkillChip(); }
    });

    function renderSpecializations() {
        const box = $('specializations-editor');
        box.innerHTML = (portfolioData.skills.specializations || []).map((sp, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(sp.title || `Track #${idx + 1}`)}</span>
                    <button type="button" class="btn btn-danger btn-sm" data-del-spec="${idx}"><i class="fas fa-trash"></i></button>
                </div>
                <div class="field-row">
                    <div class="field"><label>Title</label><input type="text" value="${esc(sp.title)}" data-spec-f="${idx}:title"></div>
                    <div class="field"><label>FA Icon Class</label><input type="text" value="${esc(sp.icon)}" data-spec-f="${idx}:icon"></div>
                </div>
                <div class="field"><label>Description</label><textarea rows="2" data-spec-f="${idx}:description">${esc(sp.description)}</textarea></div>
            </div>
        `).join('');

        box.querySelectorAll('[data-spec-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.specF.split(':');
                portfolioData.skills.specializations[Number(idx)][field] = inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-del-spec]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.skills.specializations.splice(Number(btn.dataset.delSpec), 1);
                renderSpecializations();
                markDirty(true);
            });
        });
    }

    $('add-spec-btn')?.addEventListener('click', () => {
        portfolioData.skills.specializations.push({ icon: 'fas fa-shield-halved', title: 'New Specialization', description: 'Brief track description.' });
        renderSpecializations();
        markDirty(true);
    });

    function renderLanguages() {
        const box = $('languages-editor');
        box.innerHTML = (portfolioData.skills.languages || []).map((lang, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(lang.name)} (${esc(lang.cefr)} &bull; ${esc(lang.percent)}%)</span>
                    <button type="button" class="btn btn-danger btn-sm" data-del-lang="${idx}"><i class="fas fa-trash"></i></button>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Language Name</label><input type="text" value="${esc(lang.name)}" data-lang-f="${idx}:name"></div>
                    <div class="field"><label>Native Script / Sub</label><input type="text" value="${esc(lang.nativeScript)}" data-lang-f="${idx}:nativeScript"></div>
                    <div class="field"><label>CEFR (C2, C1, B2, B1)</label><input type="text" value="${esc(lang.cefr)}" data-lang-f="${idx}:cefr"></div>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Ring Percent (0-100)</label><input type="number" min="0" max="100" value="${esc(lang.percent)}" data-lang-f="${idx}:percent"></div>
                    <div class="field"><label>Tier Badge Text</label><input type="text" value="${esc(lang.tier)}" data-lang-f="${idx}:tier"></div>
                    <div class="field">
                        <label>Badge Color</label>
                        <select data-lang-f="${idx}:tierStyle">
                            <option value="native" ${lang.tierStyle === 'native' ? 'selected' : ''}>Native (Emerald)</option>
                            <option value="pro" ${lang.tierStyle === 'pro' ? 'selected' : ''}>Professional (Accent 2)</option>
                            <option value="working" ${lang.tierStyle === 'working' ? 'selected' : ''}>Working (Accent 1)</option>
                            <option value="conv" ${lang.tierStyle === 'conv' ? 'selected' : ''}>Conversational (Neutral)</option>
                        </select>
                    </div>
                </div>
            </div>
        `).join('');

        box.querySelectorAll('[data-lang-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.langF.split(':');
                portfolioData.skills.languages[Number(idx)][field] = field === 'percent' ? Number(inp.value) : inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-del-lang]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.skills.languages.splice(Number(btn.dataset.delLang), 1);
                renderLanguages();
                markDirty(true);
            });
        });
        wireRepeaterAccordions(box, { collapseExtraOnMobile: true });
    }

    $('add-language-btn')?.addEventListener('click', () => {
        portfolioData.skills.languages.push({ name: 'New Language', nativeScript: 'Script', langCode: 'en', cefr: 'B1', percent: 65, tier: 'Working', tierStyle: 'working' });
        renderLanguages();
        markDirty(true);
    });

    function renderCertifications() {
        const box = $('certifications-editor');
        box.innerHTML = (portfolioData.skills.certifications || []).map((c, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(c.title || `Item #${idx + 1}`)}</span>
                    <button type="button" class="btn btn-danger btn-sm" data-del-cert="${idx}"><i class="fas fa-trash"></i></button>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Title</label><input type="text" value="${esc(c.title)}" data-cert-f="${idx}:title"></div>
                    <div class="field"><label>Issuer / Organization</label><input type="text" value="${esc(c.org)}" data-cert-f="${idx}:org"></div>
                    <div class="field"><label>FA Icon Class</label><input type="text" value="${esc(c.icon)}" data-cert-f="${idx}:icon"></div>
                </div>
                <div class="field-row">
                    <div class="field">
                        <label>Icon Color</label>
                        <select data-cert-f="${idx}:accent">
                            <option value="primary" ${c.accent === 'primary' ? 'selected' : ''}>Primary Accent</option>
                            <option value="emerald" ${c.accent === 'emerald' ? 'selected' : ''}>Emerald</option>
                            <option value="warm" ${c.accent === 'warm' ? 'selected' : ''}>Gold / Trophy</option>
                            <option value="secondary" ${c.accent === 'secondary' ? 'selected' : ''}>Secondary Accent</option>
                        </select>
                    </div>
                    <div class="field"><label>Description</label><input type="text" value="${esc(c.description)}" data-cert-f="${idx}:description"></div>
                </div>
            </div>
        `).join('');

        box.querySelectorAll('[data-cert-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.certF.split(':');
                portfolioData.skills.certifications[Number(idx)][field] = inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-del-cert]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.skills.certifications.splice(Number(btn.dataset.delCert), 1);
                renderCertifications();
                markDirty(true);
            });
        });
        wireRepeaterAccordions(box, { collapseExtraOnMobile: true });
    }

    $('add-cert-btn')?.addEventListener('click', () => {
        portfolioData.skills.certifications.unshift({
            icon: 'fas fa-certificate',
            accent: 'primary',
            title: 'New Certification or Award',
            org: 'Certification • Organization',
            description: 'Short description of achievement.'
        });
        renderCertifications();
        markDirty(true);
    });

    const PROJECT_CATEGORIES = [
        { value: 'fullstack', label: 'Full Stack' },
        { value: 'frontend', label: 'Frontend / UI' },
        { value: 'backend', label: 'Backend / API' },
        { value: 'systems', label: 'Systems / C' },
        { value: 'networking', label: 'Networking / NOC' },
        { value: 'security', label: 'Cyber Security' },
        { value: 'sqa', label: 'SQA / Testing' },
        { value: 'devops', label: 'DevOps / Cloud' },
        { value: 'ai', label: 'AI / ML' },
        { value: 'robotics', label: 'Robotics / IoT' },
        { value: 'mobile', label: 'Mobile App' },
        { value: 'desktop', label: 'Desktop App' },
        { value: 'other', label: 'Other / Research' }
    ];
    const PROJECT_CATEGORY_LABELS = Object.fromEntries(PROJECT_CATEGORIES.map(c => [c.value, c.label]));

    /* ---------- Projects Repository ---------- */
    async function uploadProjectImage(idx, file) {
        const proj = portfolioData.projects.items[idx];
        if (!proj || !file) return;
        const projId = String(proj.id || proj.title || `proj-${idx}`).toLowerCase().replace(/[^a-z0-9_-]/g, '') || `proj-${idx}`;
        proj.id = projId;

        showToast(`Uploading image for ${proj.title || 'project'}...`);
        try {
            const fd = new FormData();
            fd.append('type', 'project');
            fd.append('projectId', projId);
            fd.append('file', file);

            const res = await apiFetch('/api/upload', { method: 'POST', body: fd });
            portfolioData.projects.items[idx].imageUrl = res.url;
            renderProjects();
            markDirty(true);
            showToast(`Image uploaded for ${proj.title}! Click Save & Publish if you added new projects.`);
        } catch (err) {
            showToast(err.message, true);
        }
    }

    function renderProjects() {
        const box = $('projects-editor');
        const items = portfolioData.projects.items || [];
        box.innerHTML = items.map((p, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(p.title || `Project #${idx + 1}`)} &mdash; ${esc(p.badge || p.category)}</span>
                    <div class="repeater-actions">
                        <button type="button" class="icon-btn" data-move-proj="${idx}:-1"><i class="fas fa-arrow-up"></i></button>
                        <button type="button" class="icon-btn" data-move-proj="${idx}:1"><i class="fas fa-arrow-down"></i></button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-proj="${idx}"><i class="fas fa-trash"></i></button>
                    </div>
                </div>

                <!-- Project Cover Picture Uploader -->
                <div class="proj-media-row">
                    <div class="proj-thumb">
                        ${p.imageUrl
                            ? `<img src="${esc(resolvePreviewUrl(p.imageUrl))}" alt="${esc(p.title)} cover">`
                            : `<i class="far fa-image" title="No cover picture yet"></i>`}
                    </div>
                    <div class="proj-media-controls">
                        <div class="field">
                            <label>Project Cover Picture (Upload or paste image URL)</label>
                            <input type="text" value="${esc(p.imageUrl || '')}" placeholder="Upload a picture below or paste https://... URL" data-proj-f="${idx}:imageUrl">
                        </div>
                        <div class="proj-media-btns">
                            <label class="btn btn-secondary btn-sm">
                                <input type="file" accept="image/jpeg,image/png,image/webp" data-proj-upload="${idx}" hidden>
                                <i class="fas fa-cloud-arrow-up"></i>
                                <span>${p.imageUrl ? 'Replace Picture' : 'Upload Picture'}</span>
                            </label>
                            ${p.imageUrl ? `<button type="button" class="btn btn-ghost btn-sm" data-proj-clear-img="${idx}"><i class="fas fa-xmark"></i> Remove Picture</button>` : ''}
                        </div>
                    </div>
                </div>

                <div class="field-row cols-3">
                    <div class="field"><label>Project Name</label><input type="text" value="${esc(p.title)}" data-proj-f="${idx}:title"></div>
                    <div class="field"><label>Card Subtitle</label><input type="text" value="${esc(p.subtitle)}" data-proj-f="${idx}:subtitle"></div>
                    <div class="field"><label>Slug ID (for terminal 'open')</label><input type="text" value="${esc(p.id)}" data-proj-f="${idx}:id"></div>
                </div>
                <div class="field-row cols-3">
                    <div class="field">
                        <label>Filter Category</label>
                        <select data-proj-f="${idx}:category">
                            ${PROJECT_CATEGORIES.map(c => `<option value="${c.value}" ${p.category === c.value ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="field"><label>Corner Badge Text</label><input type="text" value="${esc(p.badge)}" data-proj-f="${idx}:badge"></div>
                    <div class="field"><label>FA Icon Class</label><input type="text" value="${esc(p.icon)}" data-proj-f="${idx}:icon"></div>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Live / GitHub URL</label><input type="url" value="${esc(p.url)}" data-proj-f="${idx}:url"></div>
                    <div class="field"><label>Link Label (Live Demo / GitHub)</label><input type="text" value="${esc(p.ctaLabel)}" data-proj-f="${idx}:ctaLabel"></div>
                    <div class="field">
                        <label>Banner Tint (when no image)</label>
                        <select data-proj-f="${idx}:banner">
                            <option value="primary" ${p.banner === 'primary' ? 'selected' : ''}>Primary</option>
                            <option value="secondary" ${p.banner === 'secondary' ? 'selected' : ''}>Secondary</option>
                            <option value="mid" ${p.banner === 'mid' ? 'selected' : ''}>Mid Blend</option>
                        </select>
                    </div>
                </div>
                <div class="field"><label>Card Short Summary</label><textarea rows="2" data-proj-f="${idx}:summary">${esc(p.summary)}</textarea></div>
                <div class="field"><label>Modal Full Description</label><textarea rows="2" data-proj-f="${idx}:description">${esc(p.description)}</textarea></div>
                <div class="field-row">
                    <div class="field"><label>Tech Stack Tags (comma-separated)</label><input type="text" value="${esc((p.tech || []).join(', '))}" data-proj-tech="${idx}"></div>
                    <div class="field"><label>Modal Subtitle</label><input type="text" value="${esc(p.modalSubtitle || p.subtitle)}" data-proj-f="${idx}:modalSubtitle"></div>
                </div>
                <div class="field"><label>Key Highlights in Modal (one per line)</label><textarea rows="3" data-proj-hl="${idx}">${esc((p.highlights || []).join('\n'))}</textarea></div>
            </div>
        `).join('');

        box.querySelectorAll('[data-proj-upload]').forEach((inp) => {
            inp.addEventListener('change', () => {
                const file = inp.files?.[0];
                if (file) uploadProjectImage(Number(inp.dataset.projUpload), file);
                inp.value = '';
            });
        });
        box.querySelectorAll('[data-proj-clear-img]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.projects.items[Number(btn.dataset.projClearImg)].imageUrl = '';
                renderProjects();
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-proj-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idxStr, field] = inp.dataset.projF.split(':');
                const idx = Number(idxStr);
                const proj = portfolioData.projects.items[idx];
                const prevVal = proj[field];
                proj[field] = inp.value;

                // Auto-sync Corner Badge text when changing category if badge matched previous category label
                if (field === 'category') {
                    const prevLabel = PROJECT_CATEGORY_LABELS[prevVal];
                    const nextLabel = PROJECT_CATEGORY_LABELS[inp.value];
                    if (nextLabel && (!proj.badge || proj.badge === prevLabel)) {
                        proj.badge = nextLabel;
                        const badgeInput = box.querySelector(`[data-proj-f="${idx}:badge"]`);
                        if (badgeInput) badgeInput.value = nextLabel;
                    }
                }
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-proj-tech]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const idx = Number(inp.dataset.projTech);
                portfolioData.projects.items[idx].tech = inp.value.split(',').map(s => s.trim()).filter(Boolean);
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-proj-hl]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const idx = Number(inp.dataset.projHl);
                portfolioData.projects.items[idx].highlights = inp.value.split('\n').map(s => s.trim()).filter(Boolean);
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-move-proj]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const [idx, dir] = btn.dataset.moveProj.split(':').map(Number);
                if (moveArrayItem(portfolioData.projects.items, idx, dir)) {
                    renderProjects();
                    markDirty(true);
                }
            });
        });
        box.querySelectorAll('[data-del-proj]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.projects.items.splice(Number(btn.dataset.delProj), 1);
                renderProjects();
                renderOverview();
                markDirty(true);
            });
        });
        wireRepeaterAccordions(box, { collapseExtraOnMobile: true });
    }

    $('add-project-btn')?.addEventListener('click', () => {
        const slug = `project-${Date.now().toString().slice(-4)}`;
        portfolioData.projects.items.unshift({
            id: slug,
            title: 'NEW PROJECT',
            subtitle: 'Project Subtitle',
            modalSubtitle: 'Full Project Subtitle',
            category: 'fullstack',
            badge: 'Full Stack',
            banner: 'primary',
            icon: 'fas fa-code',
            imageUrl: '',
            summary: 'Brief overview displayed on the project card.',
            description: 'Detailed explanation shown inside the project modal.',
            highlights: ['Feature highlight 1', 'Feature highlight 2'],
            tech: ['React', 'Node.js'],
            url: 'https://github.com/rob2305341207',
            ctaLabel: 'GitHub'
        });
        renderProjects();
        renderOverview();
        markDirty(true);
    });

    /* ---------- Social Links ---------- */
    function renderSocials() {
        const box = $('socials-editor');
        box.innerHTML = (portfolioData.contact.socials || []).map((s, idx) => `
            <div class="repeater-item">
                <div class="repeater-head">
                    <span class="repeater-title">${esc(s.name || `Social #${idx + 1}`)}</span>
                    <button type="button" class="btn btn-danger btn-sm" data-del-soc="${idx}"><i class="fas fa-trash"></i></button>
                </div>
                <div class="field-row cols-3">
                    <div class="field"><label>Platform Name</label><input type="text" value="${esc(s.name)}" data-soc-f="${idx}:name"></div>
                    <div class="field"><label>FA Icon Class</label><input type="text" value="${esc(s.icon)}" data-soc-f="${idx}:icon"></div>
                    <div class="field"><label>Profile URL</label><input type="url" value="${esc(s.url)}" data-soc-f="${idx}:url"></div>
                </div>
            </div>
        `).join('');

        box.querySelectorAll('[data-soc-f]').forEach((inp) => {
            inp.addEventListener('input', () => {
                const [idx, field] = inp.dataset.socF.split(':');
                portfolioData.contact.socials[Number(idx)][field] = inp.value;
                markDirty(true);
            });
        });
        box.querySelectorAll('[data-del-soc]').forEach((btn) => {
            btn.addEventListener('click', () => {
                portfolioData.contact.socials.splice(Number(btn.dataset.delSoc), 1);
                renderSocials();
                markDirty(true);
            });
        });
    }

    $('add-social-btn')?.addEventListener('click', () => {
        portfolioData.contact.socials.push({ name: 'YouTube', icon: 'fab fa-youtube', url: 'https://' });
        renderSocials();
        markDirty(true);
    });

    /* ---------- Messages Inbox ---------- */
    function renderMessages() {
        const unread = messagesData.filter(m => !m.read).length;
        const badge = $('sidebar-unread-badge');
        const mobileBadge = $('mobile-unread-badge');
        [badge, mobileBadge].forEach((b) => {
            if (!b) return;
            b.textContent = String(unread);
            b.classList.toggle('hidden', unread === 0);
        });

        const list = msgFilter === 'unread' ? messagesData.filter(m => !m.read) : messagesData;
        const box = $('messages-list');

        if (list.length === 0) {
            box.innerHTML = `<div class="empty-state">${msgFilter === 'unread' ? 'No unread messages — all caught up!' : 'No messages yet. Visitor contact form submissions appear here.'}</div>`;
            return;
        }

        box.innerHTML = list.map(m => `
            <article class="msg-card ${m.read ? '' : 'unread'}">
                <div class="msg-top">
                    <div class="msg-sender">
                        ${m.read ? '' : '<span class="msg-unread-dot"></span>'}
                        <strong>${esc(m.name)}</strong>
                        <span class="msg-email">&lt;${esc(m.email)}&gt;</span>
                    </div>
                    <span class="msg-date">${new Date(m.createdAt).toLocaleString()}</span>
                </div>
                <div class="msg-subject">${esc(m.subject)}</div>
                <div class="msg-body">${esc(m.message)}</div>
                <div class="msg-actions">
                    <a href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: ' + m.subject)}" class="btn btn-secondary btn-sm">
                        <i class="fas fa-reply"></i> Reply via Email
                    </a>
                    <button type="button" class="btn btn-ghost btn-sm" data-toggle-read="${esc(m.id)}" data-read="${m.read ? '0' : '1'}">
                        <i class="far ${m.read ? 'fa-envelope' : 'fa-envelope-open'}"></i> ${m.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-msg="${esc(m.id)}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </article>
        `).join('');

        box.querySelectorAll('[data-toggle-read]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    const res = await apiFetch('/api/messages', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: btn.dataset.toggleRead, read: btn.dataset.read === '1' })
                    });
                    messagesData = res.messages;
                    renderMessages();
                    renderOverview();
                } catch (err) {
                    showToast(err.message, true);
                }
            });
        });

        box.querySelectorAll('[data-del-msg]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (!confirm('Delete this message permanently?')) return;
                try {
                    const res = await apiFetch(`/api/messages?id=${encodeURIComponent(btn.dataset.delMsg)}`, { method: 'DELETE' });
                    messagesData = res.messages;
                    renderMessages();
                    renderOverview();
                    showToast('Message deleted.');
                } catch (err) {
                    showToast(err.message, true);
                }
            });
        });
    }

    document.querySelectorAll('[data-msg-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            msgFilter = btn.dataset.msgFilter;
            document.querySelectorAll('[data-msg-filter]').forEach(b => b.classList.toggle('active', b === btn));
            renderMessages();
        });
    });

    $('refresh-msgs-btn')?.addEventListener('click', async () => {
        try {
            const res = await apiFetch('/api/messages');
            messagesData = res.messages || [];
            renderMessages();
            renderOverview();
            showToast('Inbox refreshed.');
        } catch (err) {
            showToast(err.message, true);
        }
    });

    $('mark-all-read-btn')?.addEventListener('click', async () => {
        try {
            const res = await apiFetch('/api/messages', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ markAllRead: true })
            });
            messagesData = res.messages || [];
            renderMessages();
            renderOverview();
            showToast('All messages marked as read.');
        } catch (err) {
            showToast(err.message, true);
        }
    });

    /* ---------- Visitor IPs & Telemetry ---------- */
    async function copyIpText(ip) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(ip);
            } else {
                const ta = document.createElement('textarea');
                ta.value = ip;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            }
            showToast(`Copied IP: ${ip}`);
        } catch {
            showToast(`IP: ${ip}`);
        }
    }

    function renderVisitors() {
        const badge = $('sidebar-visitors-badge');
        const uniqueCount = visitorsData.uniqueIpCount || (visitorsData.ips || []).length;
        if (badge) {
            badge.textContent = String(uniqueCount);
            badge.classList.toggle('hidden', uniqueCount === 0);
        }

        const kpiBox = $('visitors-kpis');
        if (kpiBox) {
            kpiBox.innerHTML = `
                <div class="kpi-card glass">
                    <div class="kpi-top"><span>UNIQUE IPS</span><i class="fas fa-network-wired"></i></div>
                    <div class="kpi-num">${uniqueCount}</div>
                    <div class="kpi-sub">Distinct addresses</div>
                </div>
                <div class="kpi-card glass">
                    <div class="kpi-top"><span>TOTAL VISITS</span><i class="fas fa-eye"></i></div>
                    <div class="kpi-num">${visitorsData.totalVisits || 0}</div>
                    <div class="kpi-sub">All recorded hits</div>
                </div>
                <div class="kpi-card glass">
                    <div class="kpi-top"><span>TODAY</span><i class="fas fa-clock"></i></div>
                    <div class="kpi-num">${visitorsData.todayVisits || 0}</div>
                    <div class="kpi-sub">Visits today (UTC)</div>
                </div>
            `;
        }

        const listBox = $('visitors-list');
        if (!listBox) return;
        const q = visitorSearchQuery.trim().toLowerCase();

        if (visitorView === 'ips') {
            const rows = (visitorsData.ips || []).filter((r) => {
                if (!q) return true;
                return [r.ip, r.location, r.country, r.city, r.os, r.browser, r.deviceType, r.referrer]
                    .some(v => String(v || '').toLowerCase().includes(q));
            });

            if (rows.length === 0) {
                listBox.innerHTML = `<div class="empty-state">${q ? 'No visitor IPs match your search.' : 'No visits logged yet. When visitors open your portfolio, their IP, location &amp; device appear here automatically.'}</div>`;
                return;
            }

            listBox.innerHTML = rows.map((r) => `
                <article class="visitor-card">
                    <div class="visitor-top">
                        <div class="visitor-ip-group">
                            <span class="visitor-ip">${esc(r.ip)}</span>
                            <span class="visitor-hits-pill">${esc(r.visits || 1)} ${(r.visits || 1) === 1 ? 'visit' : 'visits'}</span>
                        </div>
                        <div class="repeater-actions">
                            <button type="button" class="icon-btn" data-copy-ip="${esc(r.ip)}" title="Copy IP"><i class="far fa-copy"></i></button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-ip="${esc(r.ip)}" title="Remove IP"><i class="fas fa-trash"></i></button>
                        </div>
                    </div>
                    <div class="visitor-meta-pills">
                        <span class="v-pill"><i class="fas fa-location-dot"></i> ${esc(r.location || 'Unknown')}</span>
                        <span class="v-pill"><i class="fas ${r.deviceType === 'Mobile' ? 'fa-mobile-screen' : 'fa-desktop'}"></i> ${esc(r.os || 'OS')} &bull; ${esc(r.browser || 'Browser')}</span>
                        <span class="v-pill"><i class="fas fa-arrow-up-right-from-square"></i> ${esc(r.referrer || 'Direct')}</span>
                    </div>
                    <div class="visitor-times">
                        <span>Last seen: ${new Date(r.lastSeen).toLocaleString()}</span>
                        <span>First seen: ${new Date(r.firstSeen || r.lastSeen).toLocaleString()}</span>
                    </div>
                </article>
            `).join('');

            listBox.querySelectorAll('[data-copy-ip]').forEach((btn) => {
                btn.addEventListener('click', () => copyIpText(btn.dataset.copyIp));
            });
            listBox.querySelectorAll('[data-del-ip]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const targetIp = btn.dataset.delIp;
                    if (!confirm(`Remove IP ${targetIp} from visitor logs?`)) return;
                    try {
                        const res = await apiFetch(`/api/visitors?ip=${encodeURIComponent(targetIp)}`, { method: 'DELETE' });
                        visitorsData.ips = res.ips || [];
                        visitorsData.recentHits = res.recentHits || [];
                        visitorsData.uniqueIpCount = res.uniqueIpCount || 0;
                        renderVisitors();
                        renderOverview();
                        showToast(`Removed ${targetIp}`);
                    } catch (err) {
                        showToast(err.message, true);
                    }
                });
            });
        } else {
            const hits = (visitorsData.recentHits || []).filter((h) => {
                if (!q) return true;
                return [h.ip, h.location, h.os, h.browser, h.deviceType, h.referrer, h.path]
                    .some(v => String(v || '').toLowerCase().includes(q));
            });

            if (hits.length === 0) {
                listBox.innerHTML = `<div class="empty-state">${q ? 'No timeline entries match your search.' : 'No visit timeline recorded yet.'}</div>`;
                return;
            }

            listBox.innerHTML = hits.map((h) => `
                <article class="visitor-card">
                    <div class="visitor-top">
                        <div class="visitor-ip-group">
                            <span class="visitor-ip">${esc(h.ip)}</span>
                            <span class="v-pill"><i class="fas fa-location-dot"></i> ${esc(h.location || 'Unknown')}</span>
                        </div>
                        <span class="msg-date">${new Date(h.time).toLocaleString()}</span>
                    </div>
                    <div class="visitor-meta-pills">
                        <span class="v-pill"><i class="fas ${h.deviceType === 'Mobile' ? 'fa-mobile-screen' : 'fa-desktop'}"></i> ${esc(h.os || 'OS')} &bull; ${esc(h.browser || 'Browser')}</span>
                        <span class="v-pill"><i class="fas fa-arrow-up-right-from-square"></i> ${esc(h.referrer || 'Direct')}</span>
                        <span class="v-pill"><i class="fas fa-link"></i> ${esc(h.path || '/')}</span>
                    </div>
                </article>
            `).join('');
        }
    }

    document.querySelectorAll('[data-vis-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
            visitorView = btn.dataset.visView;
            document.querySelectorAll('[data-vis-view]').forEach(b => b.classList.toggle('active', b === btn));
            renderVisitors();
        });
    });

    $('visitor-search-input')?.addEventListener('input', (e) => {
        visitorSearchQuery = e.target.value || '';
        renderVisitors();
    });

    $('refresh-visitors-btn')?.addEventListener('click', async () => {
        try {
            const res = await apiFetch('/api/visitors');
            visitorsData = {
                totalVisits: res.totalVisits || 0,
                uniqueIpCount: res.uniqueIpCount || (res.ips || []).length,
                todayVisits: res.todayVisits || 0,
                ips: res.ips || [],
                recentHits: res.recentHits || []
            };
            renderVisitors();
            renderOverview();
            showToast('Visitor IP logs refreshed.');
        } catch (err) {
            showToast(err.message, true);
        }
    });

    $('export-visitors-csv-btn')?.addEventListener('click', () => {
        const rows = visitorsData.ips || [];
        if (!rows.length) {
            showToast('No visitor IPs to export yet.', true);
            return;
        }
        const csvSafe = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [
            ['IP Address', 'Visits', 'Location', 'OS', 'Browser', 'Device', 'Referrer', 'First Seen', 'Last Seen'].join(','),
            ...rows.map(r => [r.ip, r.visits, r.location, r.os, r.browser, r.deviceType, r.referrer, r.firstSeen, r.lastSeen].map(csvSafe).join(','))
        ];
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `visitor-ips-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Visitor IPs CSV exported!');
    });

    $('clear-visitors-btn')?.addEventListener('click', async () => {
        if (!confirm('Clear ALL recorded visitor IP logs?')) return;
        try {
            const res = await apiFetch('/api/visitors?all=1', { method: 'DELETE' });
            visitorsData = { totalVisits: 0, uniqueIpCount: 0, todayVisits: 0, ips: res.ips || [], recentHits: res.recentHits || [] };
            renderVisitors();
            renderOverview();
            showToast('Visitor logs cleared.');
        } catch (err) {
            showToast(err.message, true);
        }
    });

    /* ---------- Security, Password Change & Backup ---------- */
    $('password-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fb = $('password-feedback');
        fb.classList.add('hidden');

        const newUsername = $('sec-new-username').value.trim();
        const currentPassword = $('sec-current-password').value;
        const newPassword = $('sec-new-password').value;
        const confirmPassword = $('sec-confirm-password').value;

        if (newPassword !== confirmPassword) {
            fb.className = 'form-msg err';
            fb.textContent = 'New password and confirmation do not match.';
            fb.classList.remove('hidden');
            return;
        }

        try {
            const res = await apiFetch('/api/auth/password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newUsername, currentPassword, newPassword })
            });
            $('sidebar-username').textContent = res.user.username;
            $('sec-current-password').value = '';
            $('sec-new-password').value = '';
            $('sec-confirm-password').value = '';
            fb.className = 'form-msg ok';
            fb.textContent = res.message;
            fb.classList.remove('hidden');
            showToast('Admin credentials updated!');
        } catch (err) {
            fb.className = 'form-msg err';
            fb.textContent = err.message;
            fb.classList.remove('hidden');
        }
    });

    $('export-json-btn')?.addEventListener('click', () => {
        if (!portfolioData) return;
        const blob = new Blob([JSON.stringify(portfolioData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Backup JSON exported!');
    });

    $('import-json-input')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!parsed || typeof parsed !== 'object' || !parsed.hero || !parsed.about) {
                throw new Error('Invalid portfolio backup JSON structure.');
            }
            portfolioData = parsed;
            renderEverything();
            await savePortfolioLive();
            showToast('Backup restored and published live!');
        } catch (err) {
            showToast(`Import failed: ${err.message}`, true);
        } finally {
            e.target.value = '';
        }
    });

    $('reset-defaults-btn')?.addEventListener('click', async () => {
        if (!confirm('Reset ALL portfolio content back to factory defaults? This will overwrite your saved edits.')) return;
        try {
            const res = await apiFetch('/api/portfolio', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'reset' })
            });
            portfolioData = res.data;
            syncLocalBootSnapshot(portfolioData);
            applyAdminTheme(portfolioData.meta?.defaultTheme || 'blue');
            renderEverything();
            markDirty(false);
            showToast('Portfolio restored to factory defaults.');
        } catch (err) {
            showToast(err.message, true);
        }
    });

    boot();
})();
