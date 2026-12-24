/* ==========================================================================
   Khaled Bin A. Rob — Studio Web Audio UI Synthesizer Engine
   Zero external audio files, 0ms latency, 7 curated premium sound packs:
   obsidian-glass | cyber-ops | mech-tactile | synth-neon |
   stealth-sonar | matrix-modem | zen-chime
   Shared by both Public Portfolio (/) and Admin Live Preview (/admin)
   ========================================================================== */

(() => {
    'use strict';

    const PACKS = {
        'obsidian-glass': {
            name: 'Obsidian Glass',
            tag: 'Luxury',
            icon: 'fa-gem',
            desc: 'Crystalline VisionOS-style glass drops & warm harmonic fifths.'
        },
        'cyber-ops': {
            name: 'Cyber SOC Ops',
            tag: 'Sci-Fi',
            icon: 'fa-radar',
            desc: 'Clean HUD micro-blips, telemetry lock ticks & dual-tone confirms.'
        },
        'mech-tactile': {
            name: 'Mechanical Tactile',
            tag: 'Thocky',
            icon: 'fa-keyboard',
            desc: 'Warm low-pass custom mechanical switch thocks & crisp keystrokes.'
        },
        'synth-neon': {
            name: 'Synthwave Neon',
            tag: 'Analog',
            icon: 'fa-wave-square',
            desc: 'Warm detuned analog synth plucks & glowing retro chord swells.'
        },
        'stealth-sonar': {
            name: 'Stealth Sonar',
            tag: 'Tactical',
            icon: 'fa-satellite-dish',
            desc: 'Deep resonant radar pings & quiet biometric confirmation tones.'
        },
        'matrix-modem': {
            name: 'Terminal Matrix',
            tag: 'Hacker',
            icon: 'fa-terminal',
            desc: 'High-precision digital data chirps & crisp terminal bit-clicks.'
        },
        'zen-chime': {
            name: 'Zen Acoustic',
            tag: 'Executive',
            icon: 'fa-feather-pointed',
            desc: 'Soft pentatonic wooden kalimba tones with silky natural decay.'
        }
    };

    const VOLUME_LEVELS = {
        subtle: 0.42,
        balanced: 0.76,
        crisp: 1.12
    };

    let audioCtx = null;
    let noiseBuffer = null;
    let lastHoverTs = 0;
    let lastKeyTs = 0;

    const state = {
        enabled: false,
        userMuted: false,
        pack: 'obsidian-glass',
        volume: 'balanced',
        onHover: true,
        onTyping: true
    };

    function getContext() {
        try {
            const AudioCtor = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtor) return null;
            if (!audioCtx) audioCtx = new AudioCtor();
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            return audioCtx;
        } catch {
            return null;
        }
    }

    function getNoiseBuffer(ctx) {
        if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
        const length = Math.floor(ctx.sampleRate * 0.08);
        const buf = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
        }
        noiseBuffer = buf;
        return buf;
    }

    function masterGain() {
        return VOLUME_LEVELS[state.volume] || VOLUME_LEVELS.balanced;
    }

    function jitter(freq, pct = 0.04) {
        return freq * (1 + (Math.random() * 2 - 1) * pct);
    }

    function playTone(ctx, {
        type = 'sine',
        freq = 600,
        endFreq = null,
        duration = 0.09,
        delay = 0,
        gain = 0.045,
        filterFreq = 3200,
        filterType = 'lowpass',
        q = 1.2,
        detune = 0
    }) {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const amp = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(40, freq), now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }
        if (detune) osc.detune.setValueAtTime(detune, now);

        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, now);
        filter.Q.setValueAtTime(q, now);

        const peak = Math.min(0.16, Math.max(0.0005, gain * masterGain()));
        amp.gain.setValueAtTime(0.0001, now);
        amp.gain.linearRampToValueAtTime(peak, now + Math.min(0.008, duration * 0.22));
        amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(filter);
        filter.connect(amp);
        amp.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.015);
    }

    function playNoiseBurst(ctx, {
        duration = 0.032,
        delay = 0,
        gain = 0.04,
        filterFreq = 1800,
        filterType = 'bandpass',
        q = 1.8
    }) {
        const now = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        const amp = ctx.createGain();

        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, now);
        filter.Q.setValueAtTime(q, now);

        const peak = Math.min(0.14, Math.max(0.0005, gain * masterGain()));
        amp.gain.setValueAtTime(peak, now);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        src.connect(filter);
        filter.connect(amp);
        amp.connect(ctx.destination);

        src.start(now);
        src.stop(now + duration + 0.01);
    }

    function synthEvent(ctx, pack, kind) {
        switch (pack) {
            /* 1. Obsidian Glass — Luxury crystalline minimalism */
            case 'obsidian-glass': {
                if (kind === 'hover') {
                    playTone(ctx, { type: 'sine', freq: jitter(1180, 0.03), endFreq: 1320, duration: 0.042, gain: 0.015, filterFreq: 2600 });
                } else if (kind === 'key') {
                    playTone(ctx, { type: 'sine', freq: jitter(880, 0.06), endFreq: 660, duration: 0.036, gain: 0.022, filterFreq: 2200 });
                    playNoiseBurst(ctx, { duration: 0.014, gain: 0.012, filterFreq: 2600 });
                } else if (kind === 'click') {
                    playTone(ctx, { type: 'sine', freq: 760, endFreq: 1040, duration: 0.075, gain: 0.038, filterFreq: 3000 });
                    playTone(ctx, { type: 'triangle', freq: 1520, endFreq: 1480, duration: 0.055, gain: 0.014, filterFreq: 3400 });
                } else if (kind === 'enter' || kind === 'open') {
                    playTone(ctx, { type: 'sine', freq: 587.3, duration: 0.14, gain: 0.036, filterFreq: 3200 });
                    playTone(ctx, { type: 'sine', freq: 880, duration: 0.18, delay: 0.045, gain: 0.034, filterFreq: 3400 });
                } else if (kind === 'close') {
                    playTone(ctx, { type: 'sine', freq: 784, endFreq: 523.3, duration: 0.11, gain: 0.028, filterFreq: 2400 });
                } else if (kind === 'success') {
                    [587.3, 880, 1174.6].forEach((f, i) => {
                        playTone(ctx, { type: 'sine', freq: f, duration: 0.22, delay: i * 0.055, gain: 0.036, filterFreq: 3800 });
                    });
                } else if (kind === 'error') {
                    playTone(ctx, { type: 'triangle', freq: 240, endFreq: 175, duration: 0.12, gain: 0.04, filterFreq: 900 });
                    playTone(ctx, { type: 'triangle', freq: 185, endFreq: 140, duration: 0.13, delay: 0.08, gain: 0.036, filterFreq: 800 });
                }
                break;
            }

            /* 2. Cyber SOC Ops — Sleek Sci-Fi Telemetry HUD */
            case 'cyber-ops': {
                if (kind === 'hover') {
                    playTone(ctx, { type: 'triangle', freq: jitter(940, 0.03), endFreq: 1240, duration: 0.035, gain: 0.014, filterFreq: 2800 });
                } else if (kind === 'key') {
                    playTone(ctx, { type: 'triangle', freq: jitter(720, 0.07), endFreq: 540, duration: 0.03, gain: 0.024, filterFreq: 2400 });
                } else if (kind === 'click') {
                    playTone(ctx, { type: 'triangle', freq: 640, endFreq: 980, duration: 0.055, gain: 0.038, filterFreq: 2800 });
                    playTone(ctx, { type: 'sine', freq: 1280, endFreq: 960, duration: 0.045, delay: 0.02, gain: 0.02, filterFreq: 3200 });
                } else if (kind === 'enter' || kind === 'open') {
                    playTone(ctx, { type: 'sawtooth', freq: 440, endFreq: 880, duration: 0.09, gain: 0.024, filterFreq: 1800, q: 2.2 });
                    playTone(ctx, { type: 'sine', freq: 1108.7, duration: 0.13, delay: 0.055, gain: 0.032, filterFreq: 3400 });
                } else if (kind === 'close') {
                    playTone(ctx, { type: 'triangle', freq: 880, endFreq: 390, duration: 0.095, gain: 0.028, filterFreq: 1900 });
                } else if (kind === 'success') {
                    [523.3, 659.3, 1046.5].forEach((f, i) => {
                        playTone(ctx, { type: 'triangle', freq: f, duration: 0.14, delay: i * 0.05, gain: 0.036, filterFreq: 3000 });
                    });
                } else if (kind === 'error') {
                    playTone(ctx, { type: 'sawtooth', freq: 210, endFreq: 145, duration: 0.1, gain: 0.028, filterFreq: 720 });
                    playTone(ctx, { type: 'sawtooth', freq: 165, endFreq: 120, duration: 0.11, delay: 0.075, gain: 0.026, filterFreq: 680 });
                }
                break;
            }

            /* 3. Mechanical Tactile — Custom Thocky Keyboard Switches */
            case 'mech-tactile': {
                if (kind === 'hover') {
                    playNoiseBurst(ctx, { duration: 0.015, gain: 0.016, filterFreq: 1500, q: 1.5 });
                    playTone(ctx, { type: 'sine', freq: jitter(310, 0.05), endFreq: 190, duration: 0.024, gain: 0.014, filterFreq: 850 });
                } else if (kind === 'key') {
                    playNoiseBurst(ctx, { duration: 0.022, gain: 0.042, filterFreq: jitter(1650, 0.12), q: 1.4 });
                    playTone(ctx, { type: 'triangle', freq: jitter(255, 0.08), endFreq: 105, duration: 0.038, gain: 0.045, filterFreq: 760 });
                } else if (kind === 'click') {
                    playNoiseBurst(ctx, { duration: 0.026, gain: 0.046, filterFreq: 1850, q: 1.6 });
                    playTone(ctx, { type: 'triangle', freq: 280, endFreq: 115, duration: 0.048, gain: 0.052, filterFreq: 820 });
                    playTone(ctx, { type: 'sine', freq: 620, endFreq: 340, duration: 0.03, delay: 0.012, gain: 0.018, filterFreq: 1800 });
                } else if (kind === 'enter' || kind === 'open') {
                    playNoiseBurst(ctx, { duration: 0.028, gain: 0.048, filterFreq: 1450 });
                    playTone(ctx, { type: 'triangle', freq: 220, endFreq: 95, duration: 0.055, gain: 0.056, filterFreq: 680 });
                    playTone(ctx, { type: 'sine', freq: 520, endFreq: 680, duration: 0.07, delay: 0.035, gain: 0.024, filterFreq: 1800 });
                } else if (kind === 'close') {
                    playNoiseBurst(ctx, { duration: 0.022, gain: 0.032, filterFreq: 1200 });
                    playTone(ctx, { type: 'triangle', freq: 210, endFreq: 95, duration: 0.05, gain: 0.04, filterFreq: 600 });
                } else if (kind === 'success') {
                    playNoiseBurst(ctx, { duration: 0.02, gain: 0.035, filterFreq: 1700 });
                    playTone(ctx, { type: 'triangle', freq: 330, endFreq: 180, duration: 0.045, gain: 0.042, filterFreq: 900 });
                    playTone(ctx, { type: 'sine', freq: 587.3, duration: 0.12, delay: 0.045, gain: 0.03, filterFreq: 2200 });
                    playTone(ctx, { type: 'sine', freq: 880, duration: 0.16, delay: 0.1, gain: 0.028, filterFreq: 2400 });
                } else if (kind === 'error') {
                    playNoiseBurst(ctx, { duration: 0.03, gain: 0.04, filterFreq: 800 });
                    playTone(ctx, { type: 'triangle', freq: 165, endFreq: 90, duration: 0.08, gain: 0.048, filterFreq: 520 });
                    playTone(ctx, { type: 'triangle', freq: 140, endFreq: 85, duration: 0.09, delay: 0.07, gain: 0.042, filterFreq: 480 });
                }
                break;
            }

            /* 4. Synthwave Neon — Lush Detuned Analog Plucks */
            case 'synth-neon': {
                if (kind === 'hover') {
                    playTone(ctx, { type: 'sawtooth', freq: jitter(523.3, 0.02), duration: 0.055, gain: 0.012, filterFreq: 1400, detune: -6 });
                    playTone(ctx, { type: 'sawtooth', freq: jitter(523.3, 0.02), duration: 0.055, gain: 0.012, filterFreq: 1400, detune: 6 });
                } else if (kind === 'key') {
                    const notes = [392, 440, 523.3, 587.3, 659.3];
                    const f = notes[Math.floor(Math.random() * notes.length)];
                    playTone(ctx, { type: 'sawtooth', freq: f, duration: 0.05, gain: 0.018, filterFreq: 1500, detune: 5 });
                } else if (kind === 'click') {
                    playTone(ctx, { type: 'sawtooth', freq: 440, endFreq: 445, duration: 0.1, gain: 0.024, filterFreq: 1800, detune: -8 });
                    playTone(ctx, { type: 'sawtooth', freq: 659.3, duration: 0.11, gain: 0.022, filterFreq: 2000, detune: 8 });
                } else if (kind === 'enter' || kind === 'open') {
                    [392, 493.9, 587.3].forEach((f, i) => {
                        playTone(ctx, { type: 'sawtooth', freq: f, duration: 0.18, delay: i * 0.04, gain: 0.022, filterFreq: 1900, detune: i % 2 ? 7 : -7 });
                    });
                } else if (kind === 'close') {
                    playTone(ctx, { type: 'sawtooth', freq: 523.3, endFreq: 329.6, duration: 0.14, gain: 0.022, filterFreq: 1400 });
                } else if (kind === 'success') {
                    [440, 554.4, 659.3, 880].forEach((f, i) => {
                        playTone(ctx, { type: 'sawtooth', freq: f, duration: 0.24, delay: i * 0.05, gain: 0.022, filterFreq: 2200, detune: 6 });
                        playTone(ctx, { type: 'sine', freq: f, duration: 0.24, delay: i * 0.05, gain: 0.018, filterFreq: 2600 });
                    });
                } else if (kind === 'error') {
                    playTone(ctx, { type: 'sawtooth', freq: 220, endFreq: 155, duration: 0.15, gain: 0.026, filterFreq: 750, detune: -10 });
                    playTone(ctx, { type: 'sawtooth', freq: 185, endFreq: 130, duration: 0.16, delay: 0.08, gain: 0.024, filterFreq: 680, detune: 10 });
                }
                break;
            }

            /* 5. Stealth Sonar — Deep Resonant Tactical Pings */
            case 'stealth-sonar': {
                if (kind === 'hover') {
                    playTone(ctx, { type: 'sine', freq: 680, endFreq: 660, duration: 0.055, gain: 0.014, filterFreq: 1600 });
                } else if (kind === 'key') {
                    playTone(ctx, { type: 'sine', freq: jitter(510, 0.05), endFreq: 420, duration: 0.04, gain: 0.022, filterFreq: 1400 });
                } else if (kind === 'click') {
                    playTone(ctx, { type: 'sine', freq: 480, endFreq: 465, duration: 0.14, gain: 0.04, filterFreq: 1800 });
                    playTone(ctx, { type: 'sine', freq: 960, duration: 0.09, delay: 0.015, gain: 0.016, filterFreq: 2200 });
                } else if (kind === 'enter' || kind === 'open') {
                    playTone(ctx, { type: 'sine', freq: 392, duration: 0.24, gain: 0.04, filterFreq: 1600 });
                    playTone(ctx, { type: 'sine', freq: 784, duration: 0.26, delay: 0.06, gain: 0.026, filterFreq: 2400 });
                } else if (kind === 'close') {
                    playTone(ctx, { type: 'sine', freq: 520, endFreq: 310, duration: 0.15, gain: 0.032, filterFreq: 1400 });
                } else if (kind === 'success') {
                    [440, 659.3, 880].forEach((f, i) => {
                        playTone(ctx, { type: 'sine', freq: f, duration: 0.28, delay: i * 0.07, gain: 0.034, filterFreq: 2200 });
                    });
                } else if (kind === 'error') {
                    playTone(ctx, { type: 'sine', freq: 196, endFreq: 138, duration: 0.18, gain: 0.045, filterFreq: 700 });
                }
                break;
            }

            /* 6. Terminal Matrix — Crisp Digital Data Chirps */
            case 'matrix-modem': {
                if (kind === 'hover') {
                    playTone(ctx, { type: 'square', freq: jitter(1320, 0.05), endFreq: 1580, duration: 0.022, gain: 0.008, filterFreq: 2200 });
                } else if (kind === 'key') {
                    playTone(ctx, { type: 'square', freq: jitter(960, 0.12), endFreq: 740, duration: 0.02, gain: 0.014, filterFreq: 1900 });
                } else if (kind === 'click') {
                    playTone(ctx, { type: 'square', freq: 840, duration: 0.028, gain: 0.018, filterFreq: 2100 });
                    playTone(ctx, { type: 'triangle', freq: 1260, duration: 0.035, delay: 0.024, gain: 0.022, filterFreq: 2600 });
                } else if (kind === 'enter' || kind === 'open') {
                    [740, 1110, 1480].forEach((f, i) => {
                        playTone(ctx, { type: 'square', freq: f, duration: 0.036, delay: i * 0.028, gain: 0.016, filterFreq: 2200 });
                    });
                } else if (kind === 'close') {
                    playTone(ctx, { type: 'square', freq: 1040, endFreq: 520, duration: 0.055, gain: 0.016, filterFreq: 1800 });
                } else if (kind === 'success') {
                    [660, 880, 1320, 1760].forEach((f, i) => {
                        playTone(ctx, { type: 'triangle', freq: f, duration: 0.065, delay: i * 0.036, gain: 0.028, filterFreq: 3000 });
                    });
                } else if (kind === 'error') {
                    playTone(ctx, { type: 'square', freq: 240, duration: 0.06, gain: 0.02, filterFreq: 850 });
                    playTone(ctx, { type: 'square', freq: 180, duration: 0.08, delay: 0.065, gain: 0.02, filterFreq: 750 });
                }
                break;
            }

            /* 7. Zen Acoustic — Soft Pentatonic Wooden Kalimba */
            case 'zen-chime': {
                const scale = [392.0, 440.0, 523.3, 587.3, 659.3, 784.0];
                if (kind === 'hover') {
                    const f = scale[Math.floor(Math.random() * 3) + 3];
                    playTone(ctx, { type: 'sine', freq: f, duration: 0.075, gain: 0.015, filterFreq: 1900 });
                } else if (kind === 'key') {
                    const f = scale[Math.floor(Math.random() * scale.length)];
                    playTone(ctx, { type: 'sine', freq: f, duration: 0.06, gain: 0.02, filterFreq: 1700 });
                } else if (kind === 'click') {
                    playTone(ctx, { type: 'sine', freq: 523.3, duration: 0.14, gain: 0.036, filterFreq: 2000 });
                    playTone(ctx, { type: 'triangle', freq: 1046.5, duration: 0.06, gain: 0.012, filterFreq: 2200 });
                } else if (kind === 'enter' || kind === 'open') {
                    playTone(ctx, { type: 'sine', freq: 440, duration: 0.18, gain: 0.034, filterFreq: 2000 });
                    playTone(ctx, { type: 'sine', freq: 659.3, duration: 0.22, delay: 0.055, gain: 0.032, filterFreq: 2200 });
                } else if (kind === 'close') {
                    playTone(ctx, { type: 'sine', freq: 523.3, endFreq: 392, duration: 0.15, gain: 0.028, filterFreq: 1600 });
                } else if (kind === 'success') {
                    [392.0, 523.3, 659.3, 784.0].forEach((f, i) => {
                        playTone(ctx, { type: 'sine', freq: f, duration: 0.26, delay: i * 0.06, gain: 0.034, filterFreq: 2400 });
                    });
                } else if (kind === 'error') {
                    playTone(ctx, { type: 'sine', freq: 261.6, endFreq: 220, duration: 0.16, gain: 0.036, filterFreq: 950 });
                }
                break;
            }
        }
    }

    function play(kind = 'click', { force = false, packOverride = null } = {}) {
        if (!force) {
            if (!state.enabled || state.userMuted) return;
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            if (kind === 'hover' && !state.onHover) return;
            if (kind === 'key' && !state.onTyping) return;
        }

        const now = performance.now();
        if (!force && kind === 'hover') {
            if (now - lastHoverTs < 78) return;
            lastHoverTs = now;
        }
        if (!force && kind === 'key') {
            if (now - lastKeyTs < 34) return;
            lastKeyTs = now;
        }

        const ctx = getContext();
        if (!ctx) return;
        const activePack = PACKS[packOverride] ? packOverride : (PACKS[state.pack] ? state.pack : 'obsidian-glass');
        synthEvent(ctx, activePack, kind);
    }

    function previewPack(packName, volumeOverride = null) {
        const prevVol = state.volume;
        if (volumeOverride && VOLUME_LEVELS[volumeOverride]) state.volume = volumeOverride;
        const p = PACKS[packName] ? packName : state.pack;
        play('click', { force: true, packOverride: p });
        setTimeout(() => play('success', { force: true, packOverride: p }), 150);
        if (volumeOverride) {
            setTimeout(() => { state.volume = prevVol; }, 650);
        }
    }

    function configure(opts = {}) {
        if (typeof opts.enabled === 'boolean') state.enabled = opts.enabled;
        if (typeof opts.userMuted === 'boolean') state.userMuted = opts.userMuted;
        if (opts.pack && PACKS[opts.pack]) state.pack = opts.pack;
        if (opts.volume && VOLUME_LEVELS[opts.volume]) state.volume = opts.volume;
        if (typeof opts.onHover === 'boolean') state.onHover = opts.onHover;
        if (typeof opts.onTyping === 'boolean') state.onTyping = opts.onTyping;
    }

    window.KhaledSoundEngine = {
        PACKS,
        VOLUME_LEVELS,
        configure,
        play,
        previewPack,
        getState: () => ({ ...state })
    };
})();
