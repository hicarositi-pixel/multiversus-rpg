// Absorvido automaticamente de: Multiversus — Dados D10 3D (UP & Multi-Roll) (id: bQfAL9jJPH1kRax0)
// Grupo: dice3D
export function initDados3DCore() {
    try {
// ============================================================================
// MULTIVERSUS — DADOS D10 3D (THREE.JS WEBGL2) — v3.5 UP & MULTI-ROLL
// Base v3 preservada + Fix Wiggle/Chat + Customizador Completo + Imagem na Face
// + Efeitos de Rolagem/Crítico + Multi-Roll Simultâneo (até 4) + API window.MVDice3D
// ============================================================================
(() => {
    if (window._mvOreThree3DV35Loaded) return;
    window._mvOreThree3DV35Loaded = true;

    const NS = "multiversus-rpg";
    const LS_CFG_KEY = "mv_ore_three3d_cfg_v35";
    const MAX_SIMULTANEOUS_3D = 4;

    // Carrega Three.js sob demanda (1 única vez)
    let _threePromise = null;
    function loadThree() {
        if (window.THREE) return Promise.resolve(window.THREE);
        if (!_threePromise) {
            _threePromise = import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js")
                .catch(() => import("https://esm.sh/three@0.160.0"));
        }
        return _threePromise;
    }

    // ========================================================================
    // 1. PRESETS DE DADOS, CONFIGURAÇÕES E CUSTOMIZAÇÃO POR JOGADOR
    // ========================================================================
    const DICE_PRESETS = {
        follow_theme:     { label: "🎨 Seguir Tema da Conta", useTheme: true,  diceColor: "#00ff41", numColor: "#ffffff", hdColor: "#b91c1c", wdColor: "#eab308", material: "glossy" },
        dragon_ops:       { label: "🐉 D.R.A.G.O.N. Tech",     useTheme: false, diceColor: "#0284c7", numColor: "#e0f2fe", hdColor: "#dc2626", wdColor: "#facc15", material: "neon" },
        void_abyss:       { label: "👻 Vazio (Hallownest)",    useTheme: false, diceColor: "#090b12", numColor: "#f8fafc", hdColor: "#991b1b", wdColor: "#e2e8f0", material: "matte" },
        crimson_blood:    { label: "🍷 Castelo Invertido",     useTheme: false, diceColor: "#881337", numColor: "#fde68a", hdColor: "#dc2626", wdColor: "#d4af37", material: "metallic" },
        arcade_pixel:     { label: "🕹️ Arcade 16-Bit",         useTheme: false, diceColor: "#16a34a", numColor: "#fef08a", hdColor: "#ef4444", wdColor: "#38bdf8", material: "neon" },
        infinity_gojo:    { label: "👁️ Infinito (Seis Olhos)", useTheme: false, diceColor: "#00a8e8", numColor: "#ffffff", hdColor: "#ff1e42", wdColor: "#c084fc", material: "crystal" },
        imperial_gold:    { label: "👑 Império de Roma",       useTheme: false, diceColor: "#b45309", numColor: "#fffbeb", hdColor: "#991b1b", wdColor: "#fde047", material: "metallic" },
        obsidian_galaxy:  { label: "🌌 Obsidiana Cósmica",     useTheme: false, diceColor: "#4c1d95", numColor: "#f5d0fe", hdColor: "#e11d48", wdColor: "#fbbf24", material: "crystal" },
        custom:           { label: "✨ Personalizado Livre",   useTheme: false }
    };

    const DEFAULT_CFG = {
        skip3D: false,
        muted: false,
        allowInCombat: false,
        fastMode: false,
        preset: "follow_theme",
        useThemeColors: true,
        diceColor: "#1d4ed8",
        numColor: "#ffffff",
        hdColor: "#b91c1c",
        wdColor: "#eab308",
        material: "glossy",       // glossy | metallic | crystal | neon | matte
        faceImageUrl: "",         // imagem opcional no fundo de cada face do D10
        rollEffect: "shockwave",  // shockwave | arcane_ring | sparks | void_pulse | none
        critEffect: "white_burst" // white_burst | supernova | lightning | eclipse
    };

    function getCfg() {
        try {
            const local = JSON.parse(localStorage.getItem(LS_CFG_KEY) || "{}");
            const flagStyle = game.user?.getFlag?.(NS, "mvDiceStyleV35") || {};
            return { ...DEFAULT_CFG, ...flagStyle, ...local };
        } catch (_) {
            return { ...DEFAULT_CFG };
        }
    }

    async function saveCfg(patch) {
        const next = { ...getCfg(), ...patch };
        localStorage.setItem(LS_CFG_KEY, JSON.stringify(next));
        try {
            await game.user?.setFlag?.(NS, "mvDiceStyleV35", {
                preset: next.preset,
                useThemeColors: next.useThemeColors,
                diceColor: next.diceColor,
                numColor: next.numColor,
                hdColor: next.hdColor,
                wdColor: next.wdColor,
                material: next.material,
                faceImageUrl: next.faceImageUrl,
                rollEffect: next.rollEffect,
                critEffect: next.critEffect
            });
        } catch (_) {}
        return next;
    }

    function getActiveUserTheme() {
        const cs = getComputedStyle(document.body);
        return {
            primary: cs.getPropertyValue("--mv-ui-p").trim() || "#00ff41",
            secondary: cs.getPropertyValue("--mv-ui-s").trim() || "#00bfff",
            bg: cs.getPropertyValue("--mv-ui-bg").trim() || "#070a12",
            fontHead: cs.getPropertyValue("--mv-ui-fh").trim() || "'Share Tech Mono', monospace",
            fontBody: cs.getPropertyValue("--mv-ui-fb").trim() || "'Share Tech Mono', monospace",
            radius: cs.getPropertyValue("--mv-ui-rad").trim() || "8px"
        };
    }

    function getMyDiceStyle() {
        const cfg = getCfg();
        const theme = getActiveUserTheme();
        return {
            diceColor: cfg.useThemeColors ? theme.primary : cfg.diceColor,
            numColor: cfg.useThemeColors ? "#ffffff" : cfg.numColor,
            hdColor: cfg.hdColor || "#b91c1c",
            wdColor: cfg.wdColor || "#eab308",
            material: cfg.material || "glossy",
            faceImageUrl: String(cfg.faceImageUrl || "").trim(),
            rollEffect: cfg.rollEffect || "shockwave",
            critEffect: cfg.critEffect || "white_burst"
        };
    }

    // Cache leve de imagem de face (com timeout para nunca travar a rolagem)
    const faceImgCache = new Map();
    function loadFaceImage(url) {
        if (!url) return Promise.resolve(null);
        if (faceImgCache.has(url)) return Promise.resolve(faceImgCache.get(url));
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            let done = false;
            const finish = (res) => { if (!done) { done = true; faceImgCache.set(url, res); resolve(res); } };
            const timer = setTimeout(() => finish(null), 900);
            img.onload = () => { clearTimeout(timer); finish(img); };
            img.onerror = () => { clearTimeout(timer); finish(null); };
            img.src = url;
        });
    }

    // ========================================================================
    // 2. ÁUDIO SINTÉTICO LEVE
    // ========================================================================
    let audioCtx = null;
    function getAudioCtx() {
        if (getCfg().muted) return null;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
            return audioCtx;
        } catch (_) {
            return null;
        }
    }

    function playBounceClack(intensity = 1) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(260 + Math.random() * 240, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.048);
        gain.gain.setValueAtTime(Math.min(0.08, 0.055 * intensity), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
    }

    function playHardSlam() {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.32);
    }

    function playSetChime(stepIndex = 0, isCrit = false) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        if (isCrit) {
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
                const t = now + i * 0.055;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(f, t);
                gain.gain.setValueAtTime(0.075, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.9);
            });
            return;
        }
        const baseNotes = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
        const f = baseNotes[stepIndex % baseNotes.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + 0.14);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
    }

    function playFailSound() {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        [200, 150].forEach((f, i) => {
            const t = now + i * 0.12;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.035, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.32);
        });
    }

    // ========================================================================
    // 3. GEOMETRIA D10 10 FACES + TEXTURA COM IMAGEM DE FUNDO & DISTINÇÃO HD/WD
    // ========================================================================
    const UPPER_NUMS = [10, 2, 4, 6, 8];
    const LOWER_NUMS = [1, 3, 5, 7, 9];

    function getLuminance(hex = "#000000") {
        const m = String(hex).match(/^#?([0-9a-f]{6})$/i);
        if (!m) return 0.3;
        const r = parseInt(m[1].slice(0, 2), 16) / 255;
        const g = parseInt(m[1].slice(2, 4), 16) / 255;
        const b = parseInt(m[1].slice(4, 6), 16) / 255;
        return 0.299 * r + 0.587 * g + 0.114 * b;
    }

    function buildD10GeometryAndQuats(THREE) {
        const R = 1.0;
        const H = 0.105573;
        const vTop = new THREE.Vector3(0, 1.0, 0);
        const vBot = new THREE.Vector3(0, -1.0, 0);

        const U = [], L = [];
        for (let k = 0; k < 5; k++) {
            const aU = (k * 2 * Math.PI) / 5;
            const aL = aU + Math.PI / 5;
            U.push(new THREE.Vector3(R * Math.cos(aU), H, R * Math.sin(aU)));
            L.push(new THREE.Vector3(R * Math.cos(aL), -H, R * Math.sin(aL)));
        }

        const positions = [], normals = [], uvs = [];
        const geom = new THREE.BufferGeometry();
        const faceQuats = {};

        const camDir = new THREE.Vector3(0, 10.5, 4.2).normalize();
        const camUp = new THREE.Vector3(0, 4.2, -10.5).normalize();
        const camRight = new THREE.Vector3().crossVectors(camUp, camDir).normalize();
        const camBasis = new THREE.Matrix4().makeBasis(camRight, camUp, camDir);

        const addKite = (pTop, pLeft, pBot, pRight, faceNum, groupIdx) => {
            const n = new THREE.Vector3()
                .subVectors(pLeft, pTop)
                .cross(new THREE.Vector3().subVectors(pBot, pTop))
                .normalize();

            const pushTri = (a, b, c, uva, uvb, uvc) => {
                positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
                normals.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);
                uvs.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
            };

            const uvT = [0.5, 0.94], uvL = [0.07, 0.36], uvB = [0.5, 0.06], uvR = [0.93, 0.36];
            pushTri(pTop, pLeft, pBot, uvT, uvL, uvB);
            pushTri(pTop, pBot, pRight, uvT, uvB, uvR);
            geom.addGroup(groupIdx * 6, 6, groupIdx);

            const fUp = new THREE.Vector3().subVectors(pTop, pBot);
            fUp.addScaledVector(n, -fUp.dot(n)).normalize();
            const fRight = new THREE.Vector3().crossVectors(fUp, n).normalize();
            const faceBasis = new THREE.Matrix4().makeBasis(fRight, fUp, n);
            const rotMat = new THREE.Matrix4().multiplyMatrices(camBasis, faceBasis.clone().transpose());
            faceQuats[faceNum] = new THREE.Quaternion().setFromRotationMatrix(rotMat);
        };

        let g = 0;
        for (let k = 0; k < 5; k++) addKite(vTop, U[(k + 1) % 5], L[k], U[k], UPPER_NUMS[k], g++);
        for (let k = 0; k < 5; k++) addKite(vBot, L[k], U[(k + 1) % 5], L[(k + 1) % 5], LOWER_NUMS[k], g++);

        geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
        geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
        return { geom, faceQuats, faceOrder: [...UPPER_NUMS, ...LOWER_NUMS] };
    }

    function createFaceTexture(THREE, num, bgHex, numHex, type, faceImg, isCritWhite = false) {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext("2d");

        // 1. Fundo base (gradiente)
        const grd = ctx.createRadialGradient(128, 128, 15, 128, 128, 155);
        if (isCritWhite) {
            grd.addColorStop(0, "#ffffff");
            grd.addColorStop(1, "#cbd5e1");
        } else {
            grd.addColorStop(0, bgHex);
            grd.addColorStop(1, "#070910");
        }
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 256, 256);

        // 2. Imagem customizada na face (se configurada pelo jogador e não for Crítico branco)
        if (faceImg && !isCritWhite && type === "d") {
            ctx.save();
            ctx.globalAlpha = 0.78;
            ctx.drawImage(faceImg, 0, 0, 256, 256);
            ctx.restore();
            // Vinhete escuro sutil para garantir contraste do número sobre qualquer imagem
            const vig = ctx.createRadialGradient(128, 146, 24, 128, 146, 135);
            vig.addColorStop(0, "rgba(0,0,0,0.42)");
            vig.addColorStop(1, "rgba(0,0,0,0.68)");
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, 256, 256);
        }

        // 3. Moldura do kite com assinatura visual por tipo (HD = dupla carmesim/branca, WD = dupla dourada)
        const drawKitePath = (inset) => {
            ctx.beginPath();
            ctx.moveTo(128, 15 + inset);
            ctx.lineTo(18 + inset, 164);
            ctx.lineTo(128, 240 - inset);
            ctx.lineTo(238 - inset, 164);
            ctx.closePath();
        };

        ctx.strokeStyle = isCritWhite
            ? "#ffffff"
            : (type === "wd" ? "#fef08a" : (type === "hd" ? "#ff99a1" : "rgba(255,255,255,0.34)"));
        ctx.lineWidth = (type === "hd" || type === "wd") ? 7 : 5;
        drawKitePath(0);
        ctx.stroke();

        if (type === "wd" || type === "hd") {
            ctx.strokeStyle = type === "wd" ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.45)";
            ctx.lineWidth = 2.5;
            drawKitePath(12);
            ctx.stroke();

            // Símbolo discreto no topo da face para distinguir HD (◆) e WD (✦) mesmo com cor customizada
            ctx.font = "900 26px sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = type === "wd" ? "#fffbeb" : "#ffe4e6";
            ctx.fillText(type === "wd" ? "✦" : "◆", 128, 78);
        }

        // 4. Número gravado com contorno de alto contraste automático
        const finalNumCol = isCritWhite ? "#05070e" : numHex;
        const strokeCol = getLuminance(finalNumCol) > 0.45 ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.85)";
        const txt = String(num);
        ctx.font = `900 ${num === 10 ? 78 : 88}px 'Orbitron', 'Segoe UI', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 8;
        ctx.strokeStyle = strokeCol;
        ctx.strokeText(txt, 128, 148);
        ctx.fillStyle = finalNumCol;
        ctx.fillText(txt, 128, 148);

        if (num === 6 || num === 9) {
            ctx.fillStyle = finalNumCol;
            ctx.fillRect(102, 194, 52, 7);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
    }

    function createD10Materials(THREE, faceOrder, style, type, faceImg, isCritWhite = false) {
        let bgHex = style.diceColor || "#1d4ed8";
        let numHex = style.numColor || "#ffffff";
        let matType = style.material || "glossy";

        if (isCritWhite) {
            bgHex = "#ffffff";
            numHex = "#05070e";
            matType = "neon";
        } else if (type === "hd") {
            bgHex = style.hdColor || "#b91c1c";
            numHex = getLuminance(bgHex) > 0.65 ? "#09090b" : "#ffffff";
            matType = "metallic";
        } else if (type === "wd") {
            bgHex = style.wdColor || "#eab308";
            numHex = getLuminance(bgHex) > 0.55 ? "#140a00" : "#ffffff";
            matType = "metallic";
        }

        return faceOrder.map((num) => {
            const map = createFaceTexture(THREE, num, bgHex, numHex, type, faceImg, isCritWhite);
            const baseOpts = { map };

            if (matType === "metallic") {
                return new THREE.MeshStandardMaterial({
                    ...baseOpts, metalness: 0.72, roughness: 0.22,
                    emissive: new THREE.Color(bgHex), emissiveIntensity: (type === "wd" || type === "hd") ? 0.16 : 0.05
                });
            }
            if (matType === "crystal") {
                return new THREE.MeshPhysicalMaterial({
                    ...baseOpts, metalness: 0.1, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.88
                });
            }
            if (matType === "neon") {
                return new THREE.MeshStandardMaterial({
                    ...baseOpts, metalness: 0.2, roughness: 0.25,
                    emissive: new THREE.Color(isCritWhite ? "#ffffff" : bgHex),
                    emissiveIntensity: isCritWhite ? 0.58 : 0.36
                });
            }
            if (matType === "matte") {
                return new THREE.MeshStandardMaterial({ ...baseOpts, metalness: 0.05, roughness: 0.82 });
            }
            return new THREE.MeshPhysicalMaterial({
                ...baseOpts, metalness: 0.08, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.12
            });
        });
    }

    // ========================================================================
    // 4. CSS (MULTI-ROLL GRID + PALCO PRINCIPAL + EFEITOS DE CRÍTICO + CUSTOMIZADOR)
    // ========================================================================
    function ensureCSS() {
        if (document.getElementById("mv-ore-three3d-v35-css")) return;
        const st = document.createElement("style");
        st.id = "mv-ore-three3d-v35-css";
        st.textContent = `
            li.chat-message.mv-ore-waiting .ore-chat-card { display: none !important; }
            .mv-ore-wait-pill {
                display: flex; align-items: center; justify-content: center; gap: 8px;
                padding: 10px 12px; border-radius: 6px;
                border: 1px dashed var(--mv-ui-p, #38bdf8);
                background: rgba(5, 8, 16, 0.88); color: var(--mv-ui-p, #38bdf8);
                font-family: monospace; font-size: 11.5px;
                animation: mvWaitPulse35 0.9s ease-in-out infinite alternate;
            }
            @keyframes mvWaitPulse35 { from { opacity: 0.5; } to { opacity: 1; } }

            /* Container Multi-Roll (suporta até 4 palcos simultâneos!) */
            #mv-three-multi-root {
                position: fixed; inset: 0; z-index: 2147483610;
                pointer-events: none;
                display: flex; align-items: flex-start; justify-content: center;
                gap: 14px; padding: 3.5vh 16px 16px;
            }
            #mv-three-multi-root.mode-watch-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(360px, 470px));
                align-content: start;
                justify-content: center;
                gap: 12px;
            }
            #mv-three-primary-slot {
                display: flex; justify-content: center; align-items: flex-start;
                pointer-events: none;
            }
            #mv-three-side-slot {
                display: flex; flex-direction: column; gap: 10px;
                pointer-events: none;
            }
            #mv-three-side-slot:empty { display: none; }

            /* Palco individual (Modo Principal vs Modo Compacto) */
            .mv-three-stage-box {
                position: relative; pointer-events: auto;
                width: min(880px, 92vw);
                padding: 12px 16px 14px;
                background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--d-bg, #070a12) 92%, #0e172a) 0%, rgba(2, 4, 9, 0.97) 100%);
                border: 2px solid var(--d-p, #00ff41);
                border-radius: var(--d-rad, 10px);
                box-shadow: 0 22px 65px rgba(0,0,0,0.95), 0 0 30px color-mix(in srgb, var(--d-p, #00ff41) 34%, transparent);
                color: #f8fafc; font-family: var(--d-fb, monospace);
                overflow: hidden;
                transition: opacity 0.3s ease, transform 0.3s ease, width 0.25s ease;
            }
            .mv-three-stage-box.is-compact {
                width: min(360px, 34vw);
                padding: 8px 10px 10px;
            }
            #mv-three-multi-root.mode-watch-grid .mv-three-stage-box {
                width: 100%;
                padding: 9px 12px 10px;
            }
            .mv-three-stage-box.leaving { opacity: 0; transform: translateY(-16px) scale(0.95); }

            /* Efeitos de Crítico na moldura */
            .mv-three-stage-box.crit-white_burst {
                border-color: #ffffff !important;
                box-shadow: 0 0 80px rgba(255,255,255,0.92), inset 0 0 50px rgba(255,255,255,0.35) !important;
            }
            .mv-three-stage-box.crit-supernova {
                border-color: #fde047 !important;
                box-shadow: 0 0 90px rgba(253,224,71,0.9), 0 0 40px #ffffff, inset 0 0 55px rgba(253,224,71,0.3) !important;
            }
            .mv-three-stage-box.crit-lightning {
                border-color: #38bdf8 !important;
                box-shadow: 0 0 85px rgba(56,189,248,0.95), 0 0 35px #ffffff !important;
                animation: mvCritShake 0.45s ease;
            }
            .mv-three-stage-box.crit-eclipse {
                border-color: #ffffff !important;
                background: radial-gradient(circle at center, #000000 30%, #1e293b 100%) !important;
                box-shadow: 0 0 90px rgba(255,255,255,0.95), inset 0 0 80px #000000 !important;
            }
            @keyframes mvCritShake {
                0%,100% { transform: translate(0,0); }
                20% { transform: translate(-5px, 3px); }
                40% { transform: translate(5px, -3px); }
                60% { transform: translate(-3px, -2px); }
                80% { transform: translate(3px, 2px); }
            }

            .mv-three-flash {
                position: absolute; inset: 0; z-index: 30; pointer-events: none;
                background: radial-gradient(circle at center, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.35) 55%, transparent 82%);
                animation: mvCritFlash35 0.95s ease-out forwards;
            }
            .mv-three-flash.fl-supernova {
                background: radial-gradient(circle at center, #ffffff 0%, rgba(253,224,71,0.75) 45%, transparent 82%);
            }
            .mv-three-flash.fl-lightning {
                background: radial-gradient(circle at center, #ffffff 0%, rgba(56,189,248,0.85) 40%, transparent 80%);
            }
            @keyframes mvCritFlash35 {
                0% { opacity: 0; transform: scale(0.5); }
                15% { opacity: 1; transform: scale(1.06); }
                100% { opacity: 0; transform: scale(1.4); }
            }

            .mv-three-head {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                border-bottom: 1px solid color-mix(in srgb, var(--d-p, #00ff41) 42%, transparent);
                padding-bottom: 6px; margin-bottom: 6px;
            }
            .mv-three-title { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; min-width: 0; }
            .mv-three-actor { font-size: 10.5px; letter-spacing: 1.2px; text-transform: uppercase; color: var(--d-s, #cbd5e1); }
            .mv-three-action {
                font-family: var(--d-fh, monospace); font-size: 15px; font-weight: 800; text-transform: uppercase;
                color: #fff; text-shadow: 0 0 12px color-mix(in srgb, var(--d-p, #00ff41) 85%, transparent);
            }
            .mv-three-stage-box.is-compact .mv-three-action { font-size: 12px; }

            .mv-three-tools { display: flex; gap: 5px; flex-shrink: 0; }
            .mv-three-tbtn {
                width: 26px; height: 26px; border-radius: 5px;
                background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.22);
                color: #f8fafc; cursor: pointer; display: flex; align-items: center; justify-content: center;
                font-size: 11px; transition: 0.15s;
            }
            .mv-three-tbtn:hover { background: var(--d-p, #00ff41); color: #04060c; border-color: var(--d-p, #00ff41); }
            .mv-three-tbtn.x-btn:hover { background: #ef4444; color: #fff; border-color: #ef4444; }

            .mv-three-viewport {
                position: relative; width: 100%; height: 310px; border-radius: 8px; overflow: hidden;
                background: radial-gradient(ellipse at 50% 60%, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.55) 100%);
            }
            .mv-three-stage-box.is-compact .mv-three-viewport { height: 155px; }
            #mv-three-multi-root.mode-watch-grid .mv-three-viewport { height: 195px; }
            .mv-three-viewport canvas { width: 100% !important; height: 100% !important; display: block; }

            .mv-three-sets-strip {
                display: flex; flex-wrap: wrap; justify-content: center; gap: 6px;
                margin-top: 8px; min-height: 28px;
            }
            .mv-set-pill {
                padding: 4px 10px; border-radius: 6px;
                background: color-mix(in srgb, var(--d-p, #00ff41) 16%, #070a12);
                border: 1.5px solid var(--d-p, #00ff41);
                color: #ffffff; font-family: var(--d-fh, monospace); font-weight: 800; font-size: 13px;
                box-shadow: 0 0 14px color-mix(in srgb, var(--d-p, #00ff41) 45%, transparent);
                animation: mvPillPop35 0.35s cubic-bezier(0.22, 1.4, 0.36, 1);
            }
            .mv-three-stage-box.is-compact .mv-set-pill { font-size: 11px; padding: 3px 7px; }
            .mv-set-pill.crit-pill {
                background: rgba(255,255,255,0.24); border-color: #ffffff; color: #ffffff;
                text-shadow: 0 0 12px #ffffff; box-shadow: 0 0 28px rgba(255,255,255,0.85);
            }
            .mv-set-pill.fail-pill {
                background: rgba(239,68,68,0.16); border: 1.5px dashed #ef4444; color: #fca5a5;
            }
            @keyframes mvPillPop35 {
                from { opacity: 0; transform: scale(0.6) translateY(8px); }
                to   { opacity: 1; transform: scale(1) translateY(0); }
            }

            /* Dock de Wiggle Dice */
            .mv-wd-dock3 {
                margin-top: 10px; padding: 10px 12px; border-radius: 8px;
                background: linear-gradient(180deg, rgba(251,191,36,0.16) 0%, rgba(16,10,2,0.92) 100%);
                border: 1.5px solid #fbbf24; display: flex; flex-direction: column; gap: 10px;
            }
            .mv-wd-dock3-hd {
                font-family: var(--d-fh, monospace); font-size: 12px; font-weight: 800;
                color: #fde047; text-align: center; letter-spacing: 1px;
            }
            .mv-wd-dock3-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
            .mv-wd-item {
                background: rgba(0,0,0,0.58); border: 1px solid rgba(251,191,36,0.65);
                border-radius: 6px; padding: 7px 10px; display: flex; flex-direction: column; align-items: center; gap: 5px;
            }
            .mv-wd-nums { display: flex; gap: 3px; flex-wrap: wrap; justify-content: center; max-width: 230px; }
            .mv-wd-nbtn {
                width: 26px; height: 24px; border-radius: 4px; background: #141722;
                border: 1px solid #475569; color: #e2e8f0; font-size: 11px; font-weight: 700; cursor: pointer; padding: 0;
            }
            .mv-wd-nbtn.sel {
                background: #fbbf24; color: #090600; border-color: #fef08a; box-shadow: 0 0 10px rgba(251,191,36,0.85);
            }
            .mv-wd-go {
                width: 100%; padding: 10px; border: none; border-radius: 6px;
                background: linear-gradient(90deg, #f59e0b 0%, #fde047 50%, #f59e0b 100%);
                color: #0a0700; font-family: var(--d-fh, monospace); font-weight: 800; font-size: 13px;
                letter-spacing: 1.2px; cursor: pointer; box-shadow: 0 0 18px rgba(251,191,36,0.45);
            }

            /* Modal Customizador Completo */
            #mv-dice3d-customizer {
                position: fixed; inset: 0; z-index: 2147483645;
                background: rgba(2,4,10,0.86); backdrop-filter: blur(5px);
                display: flex; align-items: center; justify-content: center; padding: 16px;
                font-family: 'Share Tech Mono', monospace; pointer-events: auto;
            }
            .mv-dc-card {
                width: min(500px, 95vw); max-height: 90vh; overflow-y: auto;
                background: #070a12; border: 2px solid var(--mv-ui-p, #38bdf8); border-radius: 10px;
                padding: 16px; color: #e2e8f0; display: flex; flex-direction: column; gap: 9px;
                box-shadow: 0 22px 65px #000;
            }
            .mv-dc-sec { font-size: 10.5px; font-weight: 800; color: var(--mv-ui-p, #38bdf8); letter-spacing: 1px; margin-top: 4px; text-transform: uppercase; }
            .mv-dc-row {
                display: flex; align-items: center; justify-content: space-between; gap: 10px;
                padding: 7px 10px; background: #0d1322; border: 1px solid #1e293b; border-radius: 6px;
                font-size: 11.5px; cursor: pointer;
            }
            .mv-dc-row select, .mv-dc-row input[type="text"], .mv-dc-row input[type="color"] {
                background: #060911; color: #fff; border: 1px solid #334155; border-radius: 4px; padding: 3px 6px;
            }
            .mv-chat-dice-btn {
                pointer-events: auto !important; cursor: pointer !important;
                background: rgba(255,255,255,0.08) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 55%, transparent) !important;
                color: #f8fafc !important; font-size: 10.5px !important; padding: 3px 7px !important;
                border-radius: 3px !important; line-height: 1.3 !important; margin-left: 4px !important;
            }
            .mv-chat-dice-btn:hover { background: var(--mv-ui-p, #00ff41) !important; color: #05060a !important; font-weight: 700 !important; }
            .mv-re-cfg3-btn {
                background: rgba(255,255,255,0.08); border: 1px solid var(--mv-ui-p, #00ff41);
                color: var(--mv-ui-p, #00ff41); padding: 3px 8px; border-radius: 4px;
                font-size: 11px; cursor: pointer; margin-left: auto; margin-right: 8px;
            }
            .mv-re-cfg3-btn:hover { background: var(--mv-ui-p, #00ff41); color: #05060a; }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 5. MODAL CUSTOMIZADOR DE DADO 3D (PRESETS, IMAGEM NA FACE, CORES, EFEITOS)
    // ========================================================================
    function openDiceCustomizerModal() {
        document.getElementById("mv-dice3d-customizer")?.remove();
        const cfg = getCfg();
        const presetOptions = Object.entries(DICE_PRESETS)
            .map(([k, p]) => `<option value="${k}" ${cfg.preset === k ? "selected" : ""}>${p.label}</option>`)
            .join("");

        const ov = document.createElement("div");
        ov.id = "mv-dice3d-customizer";
        ov.innerHTML = `
            <div class="mv-dc-card">
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:8px;">
                    <strong style="color:var(--mv-ui-p,#38bdf8);font-size:13.5px;">🎲 ESTÚDIO DO MEU D10 3D</strong>
                    <button type="button" id="mv-dc-x" style="background:transparent;border:1px solid #475569;color:#fff;border-radius:4px;padding:2px 8px;cursor:pointer;">✕</button>
                </div>

                <div class="mv-dc-sec">1. Estilo & Material do Dado</div>
                <label class="mv-dc-row">
                    <span>Tema / Preset do Dado</span>
                    <select id="mv-dc-preset">${presetOptions}</select>
                </label>

                <label class="mv-dc-row">
                    <span>✨ Material da Superfície</span>
                    <select id="mv-dc-mat">
                        <option value="glossy" ${cfg.material === "glossy" ? "selected" : ""}>Plástico Brilhante (Clássico)</option>
                        <option value="metallic" ${cfg.material === "metallic" ? "selected" : ""}>Metálico Forjado</option>
                        <option value="crystal" ${cfg.material === "crystal" ? "selected" : ""}>Cristal / Gema Translúcida</option>
                        <option value="neon" ${cfg.material === "neon" ? "selected" : ""}>Neon Emissivo</option>
                        <option value="matte" ${cfg.material === "matte" ? "selected" : ""}>Fosco Tático</option>
                    </select>
                </label>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
                    <label class="mv-dc-row"><span>Dado Normal (D)</span><input type="color" id="mv-dc-col" value="${cfg.diceColor}" /></label>
                    <label class="mv-dc-row"><span>Cor Números</span><input type="color" id="mv-dc-num" value="${cfg.numColor}" /></label>
                    <label class="mv-dc-row"><span>◆ Hard Dice (HD)</span><input type="color" id="mv-dc-hd" value="${cfg.hdColor}" /></label>
                    <label class="mv-dc-row"><span>✦ Wiggle Dice (WD)</span><input type="color" id="mv-dc-wd" value="${cfg.wdColor}" /></label>
                </div>

                <div class="mv-dc-sec">2. Imagem de Fundo na Face do D10 (Opcional)</div>
                <div class="mv-dc-row" style="cursor:default;">
                    <input type="text" id="mv-dc-img" value="${cfg.faceImageUrl || ""}" placeholder="URL da imagem/emblema (ou deixe vazio)..." style="flex:1;font-size:11px;" />
                    <button type="button" id="mv-dc-pick" title="Escolher arquivo no Foundry" style="background:#1e293b;border:1px solid #38bdf8;color:#38bdf8;padding:4px 8px;border-radius:4px;cursor:pointer;">📁</button>
                    <button type="button" id="mv-dc-img-clr" title="Remover imagem" style="background:#1e293b;border:1px solid #64748b;color:#cbd5e1;padding:4px 7px;border-radius:4px;cursor:pointer;">✕</button>
                </div>

                <div class="mv-dc-sec">3. Efeitos de Rolagem & Crítico (3x10 Normal)</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
                    <label class="mv-dc-row" style="flex-direction:column;align-items:stretch;gap:4px;">
                        <span>Efeito de Rolagem</span>
                        <select id="mv-dc-rfx">
                            <option value="shockwave" ${cfg.rollEffect === "shockwave" ? "selected" : ""}>Onda de Choque</option>
                            <option value="arcane_ring" ${cfg.rollEffect === "arcane_ring" ? "selected" : ""}>Círculo Arcano</option>
                            <option value="sparks" ${cfg.rollEffect === "sparks" ? "selected" : ""}>Faíscas 3D</option>
                            <option value="void_pulse" ${cfg.rollEffect === "void_pulse" ? "selected" : ""}>Pulso do Vazio</option>
                            <option value="none" ${cfg.rollEffect === "none" ? "selected" : ""}>Limpo (Sem FX)</option>
                        </select>
                    </label>
                    <label class="mv-dc-row" style="flex-direction:column;align-items:stretch;gap:4px;">
                        <span>Efeito de Crítico</span>
                        <select id="mv-dc-cfx">
                            <option value="white_burst" ${cfg.critEffect === "white_burst" ? "selected" : ""}>Explosão Branca</option>
                            <option value="supernova" ${cfg.critEffect === "supernova" ? "selected" : ""}>Supernova Dourada</option>
                            <option value="lightning" ${cfg.critEffect === "lightning" ? "selected" : ""}>Raios & Tremor</option>
                            <option value="eclipse" ${cfg.critEffect === "eclipse" ? "selected" : ""}>Eclipse do Vazio</option>
                        </select>
                    </label>
                </div>

                <div class="mv-dc-sec">4. Preferências & Performance</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
                    <label class="mv-dc-row"><span>⚡ Pular 3D</span><input type="checkbox" id="mv-dc-skip" ${cfg.skip3D ? "checked" : ""} /></label>
                    <label class="mv-dc-row"><span>🔇 Mutar Som</span><input type="checkbox" id="mv-dc-mute" ${cfg.muted ? "checked" : ""} /></label>
                    <label class="mv-dc-row"><span>⏩ Rápido</span><input type="checkbox" id="mv-dc-fast" ${cfg.fastMode ? "checked" : ""} /></label>
                    <label class="mv-dc-row"><span>⚔️ Em Combate</span><input type="checkbox" id="mv-dc-combat" ${cfg.allowInCombat ? "checked" : ""} /></label>
                </div>

                <div style="display:flex;gap:8px;margin-top:4px;">
                    <button type="button" id="mv-dc-test" style="flex:1;padding:9px;border:none;border-radius:6px;background:var(--mv-ui-p,#38bdf8);color:#04070e;font-weight:800;cursor:pointer;">
                        🧪 TESTAR MEU D10 3D
                    </button>
                    <button type="button" id="mv-dc-test-crit" style="padding:9px 12px;border:1px solid #fff;border-radius:6px;background:rgba(255,255,255,0.12);color:#fff;font-weight:800;cursor:pointer;" title="Testar animação de Crítico 3x10">
                        ✦ CRÍTICO
                    </button>
                </div>
            </div>
        `;

        ov.querySelector("#mv-dc-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        const syncColorsUI = (c) => {
            ov.querySelector("#mv-dc-col").value = c.diceColor;
            ov.querySelector("#mv-dc-num").value = c.numColor;
            ov.querySelector("#mv-dc-hd").value = c.hdColor;
            ov.querySelector("#mv-dc-wd").value = c.wdColor;
            ov.querySelector("#mv-dc-mat").value = c.material;
        };

        ov.querySelector("#mv-dc-preset").onchange = async (e) => {
            const key = e.target.value;
            const p = DICE_PRESETS[key];
            if (!p) return;
            if (key === "custom") {
                await saveCfg({ preset: "custom", useThemeColors: false });
            } else {
                const updated = await saveCfg({
                    preset: key,
                    useThemeColors: Boolean(p.useTheme),
                    diceColor: p.diceColor || cfg.diceColor,
                    numColor: p.numColor || cfg.numColor,
                    hdColor: p.hdColor || cfg.hdColor,
                    wdColor: p.wdColor || cfg.wdColor,
                    material: p.material || cfg.material
                });
                syncColorsUI(updated);
            }
        };

        const onCustomColor = (field) => (e) => {
            ov.querySelector("#mv-dc-preset").value = "custom";
            saveCfg({ preset: "custom", useThemeColors: false, [field]: e.target.value });
        };
        ov.querySelector("#mv-dc-col").onchange = onCustomColor("diceColor");
        ov.querySelector("#mv-dc-num").onchange = onCustomColor("numColor");
        ov.querySelector("#mv-dc-hd").onchange = (e) => saveCfg({ hdColor: e.target.value });
        ov.querySelector("#mv-dc-wd").onchange = (e) => saveCfg({ wdColor: e.target.value });
        ov.querySelector("#mv-dc-mat").onchange = (e) => saveCfg({ material: e.target.value });
        ov.querySelector("#mv-dc-rfx").onchange = (e) => saveCfg({ rollEffect: e.target.value });
        ov.querySelector("#mv-dc-cfx").onchange = (e) => saveCfg({ critEffect: e.target.value });

        ov.querySelector("#mv-dc-img").onchange = (e) => saveCfg({ faceImageUrl: e.target.value.trim() });
        ov.querySelector("#mv-dc-img-clr").onclick = () => {
            ov.querySelector("#mv-dc-img").value = "";
            saveCfg({ faceImageUrl: "" });
        };
        ov.querySelector("#mv-dc-pick").onclick = () => {
            new FilePicker({
                type: "image",
                current: ov.querySelector("#mv-dc-img").value || "",
                callback: (path) => {
                    ov.querySelector("#mv-dc-img").value = path;
                    saveCfg({ faceImageUrl: path });
                }
            }).browse();
        };

        ov.querySelector("#mv-dc-skip").onchange = (e) => saveCfg({ skip3D: e.target.checked });
        ov.querySelector("#mv-dc-mute").onchange = (e) => saveCfg({ muted: e.target.checked });
        ov.querySelector("#mv-dc-fast").onchange = (e) => saveCfg({ fastMode: e.target.checked });
        ov.querySelector("#mv-dc-combat").onchange = (e) => saveCfg({ allowInCombat: e.target.checked });

        const runDemo = (forceCrit) => {
            ov.remove();
            const r1 = Math.floor(Math.random() * 8) + 2;
            const demoDice = forceCrit
                ? [
                    { type: "d", val: 10 }, { type: "d", val: 10 }, { type: "d", val: 10 },
                    { type: "d", val: r1 }, { type: "d", val: r1 }, { type: "hd", val: 10 }
                ]
                : [
                    { type: "d", val: r1 }, { type: "d", val: r1 },
                    { type: "d", val: 10 }, { type: "d", val: Math.floor(Math.random() * 9) + 1 },
                    { type: "hd", val: 10 }, { type: "wd", val: 10 }
                ];
            launchMultiStage({
                actionName: forceCrit ? "TESTE CRÍTICO 3x10" : "TESTE DO MEU D10 3D",
                actorName: game.user?.name || "Agente",
                dice: demoDice,
                theme: getActiveUserTheme(),
                diceStyle: getMyDiceStyle(),
                isMine: true,
                interactiveWiggle: false
            });
        };

        ov.querySelector("#mv-dc-test").onclick = () => runDemo(false);
        ov.querySelector("#mv-dc-test-crit").onclick = () => runDemo(true);
        document.body.appendChild(ov);
    }

    function mountPermanentChatDiceBtn() { /*v5-muted-btn*/ return;
        const bar = document.querySelector(".mv-chat-theme-bar");
        if (!bar || bar.querySelector(".mv-chat-dice-btn")) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mv-chat-dice-btn";
        btn.title = "Estúdio do Meu D10 3D (Cores, Imagem, Efeitos & Opções)";
        btn.innerHTML = "🎲 3D";
        btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openDiceCustomizerModal(); };
        bar.appendChild(btn);
    }

    // ========================================================================
    // 6. CÁLCULO ORE + FALLBACK ANTI-CRASH QUANDO actor === null
    // ========================================================================
    function computeOreGroups(diceList) {
        const first10Normal = diceList.filter((d) => d.type === "d").slice(0, 10);
        const normalTens = first10Normal.filter((d) => d.val === 10).length;
        const critCount = Math.floor(normalTens / 3);

        const byFace = new Map();
        diceList.forEach((d) => {
            if (!byFace.has(d.val)) byFace.set(d.val, []);
            byFace.get(d.val).push(d);
        });

        const sets = [], loose = [];
        for (const face of Array.from(byFace.keys()).sort((a, b) => a - b)) {
            const arr = byFace.get(face);
            if (arr.length >= 2) sets.push({ w: arr.length, h: face, dice: arr });
            else loose.push(...arr);
        }
        sets.sort((a, b) => (a.h - b.h) || (a.w - b.w));
        return { sets, loose, critCount, normalTens };
    }

    async function sendFallbackOreToChat({ actionName, diceList, rollMode, fromInteractive }) {
        const theme = getActiveUserTheme();
        const tColor = theme.primary;
        const { sets, loose, critCount, normalTens } = computeOreGroups(diceList);
        const isCrit = critCount >= 1;
        const validSets = [...sets].sort((a, b) => (b.h - a.h) || (b.w - a.w));

        let html = `
        <div class="ore-chat-card" style="border: 2px solid ${tColor}; background: #0a0a0f; color: #fff; font-family: monospace; border-radius: 8px; overflow: hidden; box-shadow: 0 0 10px ${tColor}44;">
            <header style="background: ${tColor}22; padding: 10px; border-bottom: 1px solid ${tColor};">
                <h3 style="margin: 0; color: ${tColor}; text-shadow: 0 0 5px ${tColor}; text-transform: uppercase;">${actionName}</h3>
                <span style="font-size: 10px; color: #aaa;">${game.user?.character?.name || game.user?.name || "Mestre"}</span>
            </header>
            <div style="padding: 10px;">
        `;
        if (isCrit) {
            html += `<div style="color:#fff;font-weight:bold;text-align:center;padding:5px;margin-bottom:5px;background:rgba(255,255,255,0.2);border:1px dashed #fff;box-shadow:0 0 10px #fff;text-shadow:0 0 5px #fff;">CRÍTICO ${critCount}x!</div>`;
        }
        if (validSets.length > 0) {
            html += `<div style="font-weight:bold;font-size:12px;color:#aaa;margin-bottom:5px;">CONJUNTOS VÁLIDOS (L x A)</div>`;
            validSets.forEach((set) => {
                let blocksHtml = "";
                for (let i = 0; i < set.w; i++) {
                    if (set.h === 10 && isCrit && i < normalTens) {
                        blocksHtml += `<div style="width:15px;height:15px;background:${tColor};border:2px solid #fff;border-radius:2px;box-sizing:border-box;box-shadow:0 0 8px #fff;"></div>`;
                    } else {
                        blocksHtml += `<div style="width:15px;height:15px;background:${tColor};border-radius:2px;"></div>`;
                    }
                }
                html += `<div style="display:flex;align-items:center;margin-bottom:5px;background:#111;padding:5px;border-left:3px solid ${tColor};border-radius:4px;"><span style="font-size:18px;font-weight:bold;color:${tColor};margin-right:10px;">${set.w}x${set.h}</span><div style="display:flex;gap:2px;">${blocksHtml}</div></div>`;
            });
        } else {
            html += `<div style="color:#ff4444;font-weight:bold;text-align:center;padding:10px;border:1px dashed #ff4444;">FALHA NA AÇÃO</div>`;
        }
        if (loose.length > 0) {
            html += `<div style="margin-top:10px;font-size:10px;color:#666;border-top:1px dashed #333;padding-top:5px;">Dados Soltos: ${loose.map((d) => d.val).join(", ")}</div>`;
        }
        html += `</div></div>`;

        const chatData = {
            user: game.user.id,
            speaker: game.user.character ? ChatMessage.getSpeaker({ actor: game.user.character }) : ChatMessage.getSpeaker(),
            content: html,
            flags: {
                [NS]: {
                    mvOreMeta: {
                        hdCount: diceList.filter((d) => d.type === "hd").length,
                        wdCount: diceList.filter((d) => d.type === "wd").length,
                        exactDice: diceList,
                        diceStyle: getMyDiceStyle(),
                        fromInteractiveRollerId: fromInteractive ? game.user.id : null
                    }
                }
            }
        };
        if (rollMode === "gmroll") chatData.whisper = ChatMessage.getWhisperRecipients("GM");
        else if (rollMode === "blindroll") { chatData.whisper = ChatMessage.getWhisperRecipients("GM"); chatData.blind = true; }
        await ChatMessage.create(chatData);
    }

    // ========================================================================
    // 7. CONTROLE DE REVELAÇÃO NO CHAT (SINCRONIZADO 100% COM O FIM DO PALCO)
    // ========================================================================
    const pendingReveal = new Set();

    function maskChatEl(el) {
        if (!el || el.classList.contains("mv-ore-waiting")) return;
        el.classList.add("mv-ore-waiting");
        const content = el.querySelector(".message-content");
        if (content && !content.querySelector(".mv-ore-wait-pill")) {
            const p = document.createElement("div");
            p.className = "mv-ore-wait-pill";
            p.innerHTML = `<i class="fas fa-dice-d20 fa-spin"></i> <span>Rolando D10 3D na mesa...</span>`;
            content.appendChild(p);
        }
    }

    function revealChatMsg(msgId) {
        if (!msgId) return;
        pendingReveal.delete(msgId);
        const li = document.querySelector(`li.chat-message[data-message-id="${msgId}"]`);
        if (li) {
            li.classList.remove("mv-ore-waiting");
            li.querySelector(".mv-ore-wait-pill")?.remove();
        }
    }

    Hooks.on("renderChatMessageHTML", (msg, html) => { if (pendingReveal.has(msg.id)) maskChatEl(html); });
    Hooks.on("renderChatMessage", (msg, html) => { if (pendingReveal.has(msg.id)) maskChatEl(html instanceof HTMLElement ? html : html?.[0]); });

    // ========================================================================
    // 8. GERENCIADOR MULTI-ROLL (ATÉ 4 SIMULTÂNEAS: PRINCIPAL + LATERAL/GRADE)
    // ========================================================================
    const activeStages = new Set();
    let currentInteractiveStage = null;
    let lastLimitWarnTs = 0;

    function ensureMultiRoot() {
        let root = document.getElementById("mv-three-multi-root");
        if (!root) {
            root = document.createElement("div");
            root.id = "mv-three-multi-root";
            root.innerHTML = `<div id="mv-three-primary-slot"></div><div id="mv-three-side-slot"></div>`;
            document.body.appendChild(root);
        }
        return root;
    }

    function updateMultiLayout() {
        const root = document.getElementById("mv-three-multi-root");
        if (!root) return;
        if (activeStages.size === 0) {
            root.remove();
            return;
        }
        const primarySlot = root.querySelector("#mv-three-primary-slot");
        const sideSlot = root.querySelector("#mv-three-side-slot");

        const stages = Array.from(activeStages);
        const myStage = stages.find((s) => s.isMine);

        if (myStage) {
            // Quem está rolando mantém o SEU palco grande no centro; os outros ficam compactos ao lado
            root.classList.remove("mode-watch-grid");
            stages.forEach((s) => {
                if (s === myStage) {
                    s.el.classList.remove("is-compact");
                    if (s.el.parentElement !== primarySlot) primarySlot.appendChild(s.el);
                } else {
                    s.el.classList.add("is-compact");
                    if (s.el.parentElement !== sideSlot) sideSlot.appendChild(s.el);
                }
                s.resize?.();
            });
        } else if (stages.length >= 2) {
            // Só assistindo 2 a 4 jogadores simultâneos: grade 2x2 limpa
            root.classList.add("mode-watch-grid");
            stages.forEach((s) => {
                s.el.classList.add("is-compact");
                if (s.el.parentElement !== root) root.appendChild(s.el);
                s.resize?.();
            });
        } else {
            // Assistindo apenas 1 rolagem: palco grande centralizado
            root.classList.remove("mode-watch-grid");
            stages.forEach((s) => {
                s.el.classList.remove("is-compact");
                if (s.el.parentElement !== primarySlot) primarySlot.appendChild(s.el);
                s.resize?.();
            });
        }
    }

    async function launchMultiStage(opts) {
        ensureCSS();

        // Limite rígido de 4 rolagens 3D simultâneas
        if (activeStages.size >= MAX_SIMULTANEOUS_3D) {
            if (opts.msgId) revealChatMsg(opts.msgId);
            if (Date.now() - lastLimitWarnTs > 2500) {
                lastLimitWarnTs = Date.now();
                ui.notifications.warn("🎲 Limite de 4 rolagens 3D simultâneas atingido — esta rolagem foi exibida direto no chat.");
            }
            return null;
        }

        let THREE;
        try {
            THREE = await loadThree();
        } catch (err) {
            console.warn("Multiversus | Falha ao carregar Three.js:", err);
            if (opts.msgId) revealChatMsg(opts.msgId);
            return null;
        }

        const dStyle = opts.diceStyle || getMyDiceStyle();
        const faceImg = await loadFaceImage(dStyle.faceImageUrl || "");
        const cfg = getCfg();
        const speed = cfg.fastMode ? 0.6 : 1.0;

        ensureMultiRoot();

        const stageEl = document.createElement("div");
        stageEl.className = "mv-three-stage-box";
        stageEl.style.setProperty("--d-p", opts.theme.primary);
        stageEl.style.setProperty("--d-s", opts.theme.secondary || opts.theme.primary);
        stageEl.style.setProperty("--d-bg", opts.theme.bg || "#070a12");
        stageEl.style.setProperty("--d-fh", opts.theme.fontHead || "monospace");
        stageEl.style.setProperty("--d-fb", opts.theme.fontBody || "monospace");
        stageEl.style.setProperty("--d-rad", opts.theme.radius || "8px");

        stageEl.innerHTML = `
            <div class="mv-three-head">
                <div class="mv-three-title">
                    <span class="mv-three-actor">${opts.actorName}</span>
                    <span class="mv-three-action">${opts.actionName}</span>
                </div>
                <div class="mv-three-tools">
                    <button type="button" class="mv-three-tbtn" data-t="mute" title="Mutar / Som">
                        <i class="fas ${cfg.muted ? "fa-volume-mute" : "fa-volume-up"}"></i>
                    </button>
                    <button type="button" class="mv-three-tbtn" data-t="cfg" title="Customizar Dado & Opções 3D">
                        <i class="fas fa-cog"></i>
                    </button>
                    <button type="button" class="mv-three-tbtn x-btn" data-t="close" title="Fechar agora">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            <div class="mv-three-viewport"></div>
            <div class="mv-three-sets-strip"></div>
            <div class="mv-three-extra"></div>
        `;

        const stageHandle = {
            el: stageEl,
            isMine: Boolean(opts.isMine),
            linkedMsgIds: new Set(opts.msgId ? [opts.msgId] : []),
            resize: null
        };
        activeStages.add(stageHandle);
        if (opts.interactiveWiggle) currentInteractiveStage = stageHandle;
        updateMultiLayout();

        const viewport = stageEl.querySelector(".mv-three-viewport");
        const setsStrip = stageEl.querySelector(".mv-three-sets-strip");
        const extraSlot = stageEl.querySelector(".mv-three-extra");

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, 2.5, 0.1, 100);
        camera.position.set(0, 10.5, 4.2);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        viewport.appendChild(renderer.domElement);

        stageHandle.resize = () => {
            const w = Math.max(260, viewport.clientWidth || 420);
            const h = Math.max(140, viewport.clientHeight || 220);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        };
        stageHandle.resize();

        // Luzes de estúdio
        scene.add(new THREE.AmbientLight(0xffffff, 0.74));
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
        keyLight.position.set(-4, 14, 7);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(512, 512);
        keyLight.shadow.camera.left = -10;
        keyLight.shadow.camera.right = 10;
        keyLight.shadow.camera.top = 6;
        keyLight.shadow.camera.bottom = -6;
        scene.add(keyLight);

        const rimLight = new THREE.PointLight(new THREE.Color(opts.theme.primary), 2.1, 24);
        rimLight.position.set(6, 5, -4);
        scene.add(rimLight);

        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(30, 18),
            new THREE.ShadowMaterial({ opacity: 0.45 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.78;
        floor.receiveShadow = true;
        scene.add(floor);

        const { geom: d10Geom, faceQuats, faceOrder } = buildD10GeometryAndQuats(THREE);
        const rawDice = opts.dice.slice(0, 18);
        const count = rawDice.length;
        const dieScale = count > 12 ? 0.62 : (count > 8 ? 0.72 : 0.84);
        const cols = Math.min(count, 9);
        const rows = Math.ceil(count / cols);
        const spacingX = Math.min(1.95, 13.5 / Math.max(cols, 1));

        // Efeitos 3D (Ondas, Círculo Arcano, Faíscas, Pulso do Vazio)
        const activeFx = [];
        function spawnRollFx(x, z, colorHex, maxScale = 2.6, forcedType = null) {
            const fxType = forcedType || dStyle.rollEffect || "shockwave";
            if (fxType === "none") return;

            if (fxType === "sparks") {
                for (let s = 0; s < 10; s++) {
                    const ang = (Math.PI * 2 * s) / 10 + Math.random() * 0.4;
                    const spGeo = new THREE.SphereGeometry(0.08, 6, 6);
                    const spMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 1 });
                    const m = new THREE.Mesh(spGeo, spMat);
                    m.position.set(x, -0.35, z);
                    scene.add(m);
                    activeFx.push({
                        kind: "spark", mesh: m, life: 1,
                        vx: Math.cos(ang) * (0.09 + Math.random() * 0.08),
                        vy: 0.12 + Math.random() * 0.1,
                        vz: Math.sin(ang) * (0.09 + Math.random() * 0.08)
                    });
                }
                return;
            }

            const inner = fxType === "arcane_ring" ? 0.52 : 0.44;
            const outer = fxType === "void_pulse" ? 0.85 : 0.62;
            const segs = fxType === "arcane_ring" ? 6 : 36;
            const ringGeo = new THREE.RingGeometry(inner, outer, segs);
            const ringMat = new THREE.MeshBasicMaterial({
                color: new THREE.Color(fxType === "void_pulse" ? "#05060b" : colorHex),
                side: THREE.DoubleSide, transparent: true, opacity: 0.9
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(x, -0.74, z);
            scene.add(ring);
            activeFx.push({ kind: fxType, mesh: ring, maxScale, life: 1 });
        }

        const simDice = rawDice.map((d, i) => {
            const mats = createD10Materials(THREE, faceOrder, dStyle, d.type, faceImg, false);
            const mesh = new THREE.Mesh(d10Geom, mats);
            mesh.scale.setScalar(dieScale);
            mesh.castShadow = true;
            scene.add(mesh);

            const col = i % cols;
            const row = Math.floor(i / cols);
            const landX = (col - (cols - 1) / 2) * spacingX + (Math.random() - 0.5) * 0.25;
            const landZ = rows === 1 ? (Math.random() - 0.5) * 0.6 : ((row - (rows - 1) / 2) * 1.9);
            const targetQuat = (faceQuats[d.val] || faceQuats[10]).clone();

            const startX = d.type === "hd" ? landX : (landX - 3.6 + (Math.random() - 0.5) * 1.5);
            const startZ = d.type === "hd" ? landZ : (landZ + 2.4 + (Math.random() - 0.5) * 1.0);
            mesh.position.set(startX, d.type === "hd" ? 0.3 : 3.2, startZ);
            if (d.type === "hd") mesh.quaternion.copy(targetQuat);
            else mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);

            return {
                idx: i, type: d.type, val: d.val, mesh, mats,
                startX, startZ, landX, landZ, targetX: landX, targetZ: landZ, targetY: 0,
                targetQuat,
                spinAxis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
                spinSpeed: 0.22 + Math.random() * 0.14,
                bounced: [false, false, false],
                slamPlayed: false, isLoose: false
            };
        });

        let phase = "toss";
        let phaseStart = performance.now();
        let rafId = 0;
        let closed = false;
        let finalGroups = null;
        let activeSetIndex = -1;
        let lastSetStepTime = 0;

        const tossDur = Math.round(2350 * speed);
        const wdSpinDur = Math.round(1350 * speed);
        const pauseDur = Math.round(450 * speed);
        const perSetDur = Math.round(680 * speed);
        const holdDur = Math.round(2000 * speed);

        const revealAllLinked = () => {
            stageHandle.linkedMsgIds.forEach((id) => revealChatMsg(id));
        };

        const cleanupAndClose = (cancelled = false) => {
            if (closed) return;
            closed = true;
            cancelAnimationFrame(rafId);
            revealAllLinked();
            if (currentInteractiveStage === stageHandle) currentInteractiveStage = null;
            if (cancelled && opts.interactiveWiggle && opts.onCancelWiggle) opts.onCancelWiggle();

            stageEl.classList.add("leaving");
            setTimeout(() => {
                simDice.forEach((d) => d.mats.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }));
                activeFx.forEach((fx) => { fx.mesh.geometry?.dispose?.(); fx.mesh.material?.dispose?.(); });
                d10Geom.dispose();
                floor.geometry.dispose();
                floor.material.dispose();
                renderer.dispose();
                try { renderer.forceContextLoss(); } catch (_) {}
                stageEl.remove();
                activeStages.delete(stageHandle);
                updateMultiLayout();
            }, 280);
        };

        stageEl.querySelector('[data-t="close"]').onclick = () => cleanupAndClose(true);
        stageEl.querySelector('[data-t="cfg"]').onclick = () => openDiceCustomizerModal();
        stageEl.querySelector('[data-t="mute"]').onclick = function () {
            const cur = getCfg();
            saveCfg({ muted: !cur.muted });
            this.innerHTML = `<i class="fas ${!cur.muted ? "fa-volume-mute" : "fa-volume-up"}"></i>`;
        };

        function openWiggleDock() {
            const wds = simDice.filter((d) => d.type === "wd");
            if (!wds.length) return startPauseBeforeGrouping();

            const dock = document.createElement("div");
            dock.className = "mv-wd-dock3";
            dock.innerHTML = `
                <div class="mv-wd-dock3-hd">✦ WIGGLE DICE — ESCOLHA O VALOR DE CADA CORINGA ✦</div>
                <div class="mv-wd-dock3-grid"></div>
                <button type="button" class="mv-wd-go">✨ CONFIRMAR & GIRAR WIGGLE DICE</button>
            `;
            const grid = dock.querySelector(".mv-wd-dock3-grid");
            wds.forEach((wd, wi) => {
                const item = document.createElement("div");
                item.className = "mv-wd-item";
                const btns = Array.from({ length: 10 }, (_, k) => {
                    const n = k + 1;
                    return `<button type="button" class="mv-wd-nbtn ${wd.val === n ? "sel" : ""}" data-n="${n}">${n}</button>`;
                }).join("");
                item.innerHTML = `<span style="font-size:10px;color:#fde68a;font-weight:700;">CORINGA #${wi + 1}: <b>${wd.val}</b></span><div class="mv-wd-nums">${btns}</div>`;
                item.onclick = (e) => {
                    const b = e.target.closest(".mv-wd-nbtn");
                    if (!b) return;
                    const chosen = Number(b.dataset.n);
                    wd.val = chosen;
                    wd.targetQuat = (faceQuats[chosen] || faceQuats[10]).clone();
                    item.querySelectorAll(".mv-wd-nbtn").forEach((x) => x.classList.toggle("sel", x === b));
                    item.querySelector("b").textContent = String(chosen);
                };
                grid.appendChild(item);
            });

            dock.querySelector(".mv-wd-go").onclick = () => {
                dock.remove();
                wds.forEach((wd) => {
                    wd.spinSpeed = 0.34;
                    wd.spinAxis = new THREE.Vector3(0.4, 1.0, 0.3).normalize();
                });
                playBounceClack(1.1);
                phase = "wd_spin";
                phaseStart = performance.now();

                if (opts.onConfirmWiggle) {
                    opts.onConfirmWiggle(
                        wds.map((w) => w.val),
                        simDice.map((d) => ({ type: d.type, val: d.val }))
                    );
                }
            };
            extraSlot.innerHTML = "";
            extraSlot.appendChild(dock);
        }

        function startPauseBeforeGrouping() {
            finalGroups = computeOreGroups(simDice);
            phase = "pause";
            phaseStart = performance.now();
        }

        function triggerNextSetGrouping(now) {
            activeSetIndex++;
            lastSetStepTime = now;

            if (activeSetIndex >= finalGroups.sets.length) {
                if (finalGroups.sets.length === 0) {
                    playFailSound();
                    const fp = document.createElement("div");
                    fp.className = "mv-set-pill fail-pill";
                    fp.textContent = "FALHA NA AÇÃO — NENHUM CONJUNTO";
                    setsStrip.appendChild(fp);
                }

                const lCount = finalGroups.loose.length;
                const lSpace = Math.min(1.45, 11 / Math.max(lCount, 1));
                finalGroups.loose.forEach((d, idx) => {
                    d.isLoose = true;
                    d.targetX = (idx - (lCount - 1) / 2) * lSpace;
                    d.targetZ = 2.15;
                    d.targetY = -0.15;
                });

                // Só revela a mensagem no chat AGORA que todos os conjuntos terminaram!
                revealAllLinked();
                phase = "hold";
                phaseStart = now;
                return;
            }

            const totalSets = finalGroups.sets.length;
            const set = finalGroups.sets[activeSetIndex];
            const setSpan = Math.min(4.2, 12.8 / Math.max(totalSets, 1));
            const groupCenterX = (activeSetIndex - (totalSets - 1) / 2) * setSpan;
            const groupZ = finalGroups.loose.length > 0 ? -0.65 : 0.0;
            const intraGap = Math.min(1.18, (setSpan - 0.5) / Math.max(set.w, 1));

            const isCritSet = set.h === 10 && finalGroups.critCount > 0;
            let critMarked = 0;

            set.dice.forEach((d, di) => {
                d.targetX = groupCenterX + (di - (set.w - 1) / 2) * intraGap;
                d.targetZ = groupZ;
                d.targetY = 0.12;

                if (isCritSet && d.type === "d" && critMarked < finalGroups.normalTens) {
                    critMarked++;
                    d.mats.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); });
                    d.mats = createD10Materials(THREE, faceOrder, dStyle, "d", null, true);
                    d.mesh.material = d.mats;
                }
            });

            spawnRollFx(groupCenterX, groupZ, isCritSet ? "#ffffff" : opts.theme.primary, isCritSet ? 5.2 : 2.6, isCritSet ? "shockwave" : null);
            playSetChime(activeSetIndex, isCritSet);

            const pill = document.createElement("div");
            pill.className = `mv-set-pill ${isCritSet ? "crit-pill" : ""}`;
            pill.textContent = isCritSet
                ? `✦ ${set.w}x${set.h} — CRÍTICO ${finalGroups.critCount}x! ✦`
                : `${set.w}x${set.h}`;
            setsStrip.appendChild(pill);

            if (isCritSet) {
                const cfx = dStyle.critEffect || "white_burst";
                stageEl.classList.add(`crit-${cfx}`);
                const fl = document.createElement("div");
                fl.className = `mv-three-flash fl-${cfx}`;
                stageEl.appendChild(fl);
                setTimeout(() => fl.remove(), 980);
                if (cfx === "supernova") spawnRollFx(groupCenterX, groupZ, "#fde047", 6.5, "sparks");
            }
        }

        function animate(now) {
            if (closed) return;
            const elapsed = now - phaseStart;

            if (phase === "toss") {
                const p = Math.min(1, elapsed / tossDur);
                const easeOut = 1 - Math.pow(1 - p, 3);

                simDice.forEach((d) => {
                    if (d.type === "hd") {
                        if (p < 0.28) d.mesh.position.y = Math.sin((p / 0.28) * (Math.PI / 2)) * 2.7;
                        else if (p < 0.44) { const f = (p - 0.28) / 0.16; d.mesh.position.y = Math.max(0, 2.7 * (1 - f * f)); }
                        else {
                            d.mesh.position.y = 0;
                            if (!d.slamPlayed) {
                                d.slamPlayed = true;
                                playHardSlam();
                                spawnRollFx(d.landX, d.landZ, dStyle.hdColor || "#ef4444", 2.5, "shockwave");
                            }
                        }
                        d.mesh.position.x = d.landX;
                        d.mesh.position.z = d.landZ;
                        d.mesh.quaternion.copy(d.targetQuat);
                    } else if (d.type === "wd" && opts.interactiveWiggle) {
                        d.mesh.position.x += (d.landX - d.mesh.position.x) * 0.1;
                        d.mesh.position.z += (d.landZ - d.mesh.position.z) * 0.1;
                        d.mesh.position.y = 0.65 + Math.sin(now * 0.004 + d.idx) * 0.22;
                        d.mesh.quaternion.slerp(d.targetQuat, 0.12);
                    } else {
                        d.mesh.position.x = d.startX + (d.landX - d.startX) * easeOut;
                        d.mesh.position.z = d.startZ + (d.landZ - d.startZ) * easeOut;

                        let y = 0;
                        if (p < 0.42) { const k = p / 0.42; y = (1 - k * k) * 3.1; }
                        else if (p < 0.68) {
                            if (!d.bounced[0]) {
                                d.bounced[0] = true;
                                if (d.idx < 5) playBounceClack(1.0);
                                if (d.idx < 4) spawnRollFx(d.mesh.position.x, d.mesh.position.z, opts.theme.primary, 1.5);
                            }
                            y = Math.sin(((p - 0.42) / 0.26) * Math.PI) * 1.25;
                        } else if (p < 0.85) {
                            if (!d.bounced[1]) { d.bounced[1] = true; if (d.idx < 3) playBounceClack(0.55); }
                            y = Math.sin(((p - 0.68) / 0.17) * Math.PI) * 0.42;
                        } else {
                            if (!d.bounced[2]) { d.bounced[2] = true; if (d.idx === 0) playBounceClack(0.28); }
                            y = 0;
                        }
                        d.mesh.position.y = y;

                        if (p < 0.72) {
                            d.mesh.rotateOnAxis(d.spinAxis, d.spinSpeed * Math.max(0.18, 1 - p * 0.95));
                        } else {
                            d.mesh.quaternion.slerp(d.targetQuat, 0.09 + ((p - 0.72) / 0.28) * 0.25);
                        }
                    }
                });

                if (p >= 1) {
                    if (opts.interactiveWiggle && simDice.some((d) => d.type === "wd")) {
                        phase = "wiggle_wait";
                        phaseStart = now;
                        openWiggleDock();
                    } else {
                        startPauseBeforeGrouping();
                    }
                }
            } else if (phase === "wiggle_wait") {
                simDice.forEach((d) => {
                    if (d.type === "wd") {
                        d.mesh.position.y = 0.65 + Math.sin(now * 0.0045 + d.idx) * 0.22;
                        d.mesh.quaternion.slerp(d.targetQuat, 0.14);
                    } else {
                        d.mesh.quaternion.slerp(d.targetQuat, 0.2);
                    }
                });
            } else if (phase === "wd_spin") {
                const p = Math.min(1, elapsed / wdSpinDur);
                simDice.forEach((d) => {
                    if (d.type === "wd") {
                        d.mesh.position.y = Math.sin(p * Math.PI) * 2.2;
                        if (p < 0.65) d.mesh.rotateOnAxis(d.spinAxis, d.spinSpeed * (1 - p * 0.5));
                        else d.mesh.quaternion.slerp(d.targetQuat, 0.18);
                    }
                });
                if (p >= 1) startPauseBeforeGrouping();
            } else if (phase === "pause") {
                simDice.forEach((d) => d.mesh.quaternion.slerp(d.targetQuat, 0.25));
                if (elapsed >= pauseDur) {
                    phase = "grouping";
                    phaseStart = now;
                    triggerNextSetGrouping(now);
                }
            } else if (phase === "grouping") {
                simDice.forEach((d) => {
                    d.mesh.position.x += (d.targetX - d.mesh.position.x) * 0.12;
                    d.mesh.position.z += (d.targetZ - d.mesh.position.z) * 0.12;
                    d.mesh.position.y += (d.targetY - d.mesh.position.y) * 0.12;
                    d.mesh.quaternion.slerp(d.targetQuat, 0.22);
                });
                if (now - lastSetStepTime >= perSetDur) triggerNextSetGrouping(now);
            } else if (phase === "hold") {
                simDice.forEach((d) => {
                    d.mesh.position.x += (d.targetX - d.mesh.position.x) * 0.12;
                    d.mesh.position.z += (d.targetZ - d.mesh.position.z) * 0.12;
                    d.mesh.position.y += (d.targetY - d.mesh.position.y) * 0.12;
                    if (d.isLoose) d.mesh.scale.lerp(new THREE.Vector3(dieScale * 0.72, dieScale * 0.72, dieScale * 0.72), 0.12);
                    d.mesh.quaternion.slerp(d.targetQuat, 0.22);
                });
                if (elapsed >= holdDur) cleanupAndClose(false);
            }

            // Atualiza efeitos 3D ativos
            for (let i = activeFx.length - 1; i >= 0; i--) {
                const fx = activeFx[i];
                fx.life -= 0.032;
                if (fx.life <= 0) {
                    scene.remove(fx.mesh);
                    fx.mesh.geometry?.dispose?.();
                    fx.mesh.material?.dispose?.();
                    activeFx.splice(i, 1);
                    continue;
                }
                if (fx.kind === "spark") {
                    fx.mesh.position.x += fx.vx;
                    fx.mesh.position.y += fx.vy;
                    fx.mesh.position.z += fx.vz;
                    fx.vy -= 0.01;
                    fx.mesh.material.opacity = fx.life;
                } else {
                    const sc = 1 + (1 - fx.life) * fx.maxScale;
                    fx.mesh.scale.set(sc, sc, 1);
                    if (fx.kind === "arcane_ring") fx.mesh.rotation.z += 0.06;
                    fx.mesh.material.opacity = fx.life * 0.85;
                }
            }

            renderer.render(scene, camera);
            rafId = requestAnimationFrame(animate);
        }

        rafId = requestAnimationFrame(animate);
        return stageHandle;
    }

    // ========================================================================
    // 9. INTEGRAÇÃO LIMPA COM ROLL ENGINE (FIX DEFINITIVO DA ABA WIGGLE!)
    // ========================================================================
    let lastRollMeta = null;
    let lastChatMsgTime = 0;

    document.addEventListener("click", (e) => {
        const btn = e.target?.closest?.(".roll-engine-overlay .execute-btn");
        if (!btn) return;
        const overlay = btn.closest(".roll-engine-overlay");
        if (!overlay || overlay.querySelector(".wiggle-view") || overlay.querySelector(".done-view")) return;

        const dBase = Number(overlay.querySelector(".pd-item:not(.hd):not(.wd) input")?.value) || 0;
        const hdBase = Number(overlay.querySelector(".pd-item.hd input")?.value) || 0;
        const wdBase = Number(overlay.querySelector(".pd-item.wd input")?.value) || 0;

        const modInputs = overlay.querySelectorAll(".mods-section:not(.reaction-box) input");
        const spray = Number(modInputs[0]?.value) || 0;
        const buffs = Number(modInputs[1]?.value) || 0;
        const debuffs = Number(modInputs[2]?.value) || 0;

        const reacInputs = overlay.querySelectorAll(".reaction-box input");
        const rD = Number(reacInputs[0]?.value) || 0;
        const rHD = Number(reacInputs[1]?.value) || 0;
        const rWD = Number(reacInputs[2]?.value) || 0;

        const totalD = Math.max(0, dBase + rD + spray + buffs - debuffs);
        const totalHD = hdBase + rHD;
        const totalWD = wdBase + rWD;
        const actionName = overlay.querySelector(".re-header h2")?.textContent?.trim() || "ROLAGEM ORE";
        const rollMode = overlay.querySelector(".roll-mode-selector select")?.value || "publicroll";

        lastRollMeta = {
            hdCount: totalHD,
            wdCount: totalWD,
            exactDice: null,
            diceStyle: getMyDiceStyle(),
            ts: Date.now(),
            skipSelfMsg: false
        };

        if (totalWD === 0) {
            const clickTs = Date.now();
            setTimeout(() => {
                const stillSetup = Boolean(overlay.isConnected && !overlay.querySelector(".done-view") && !overlay.querySelector(".wiggle-view"));
                if (stillSetup && lastChatMsgTime < clickTs) {
                    const fallbackDice = [];
                    for (let i = 0; i < Math.min(totalD, 20); i++) fallbackDice.push({ type: "d", val: Math.floor(Math.random() * 10) + 1 });
                    for (let i = 0; i < totalHD; i++) fallbackDice.push({ type: "hd", val: 10 });
                    if (fallbackDice.length > 0) {
                        sendFallbackOreToChat({ actionName, diceList: fallbackDice, rollMode, fromInteractive: false });
                        overlay.querySelector(".close-btn")?.click();
                    }
                }
            }, 180);
        }
    }, true);

    Hooks.on("preCreateChatMessage", (doc) => {
        try {
            if (!String(doc.content || "").includes("ore-chat-card")) return;
            lastChatMsgTime = Date.now();
            if (lastRollMeta && Date.now() - lastRollMeta.ts < 35000) {
                doc.updateSource({
                    [`flags.${NS}.mvOreMeta`]: {
                        hdCount: lastRollMeta.hdCount || 0,
                        wdCount: lastRollMeta.wdCount || 0,
                        exactDice: lastRollMeta.exactDice || null,
                        diceStyle: lastRollMeta.diceStyle || getMyDiceStyle(),
                        fromInteractiveRollerId: lastRollMeta.skipSelfMsg ? game.user.id : null
                    }
                });
                lastRollMeta = null;
            }
        } catch (_) {}
    });

    function watchUI() {
        mountPermanentChatDiceBtn();

        const overlay = document.querySelector(".roll-engine-overlay");
        if (!overlay) return;

        const header = overlay.querySelector(".re-header");
        if (header && !header.querySelector(".mv-re-cfg3-btn")) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "mv-re-cfg3-btn";
            b.innerHTML = `<i class="fas fa-dice-d20"></i> 3D`;
            b.title = "Estúdio do Meu D10 3D";
            b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openDiceCustomizerModal(); };
            const closeBtn = header.querySelector(".close-btn");
            if (closeBtn) header.insertBefore(b, closeBtn);
            else header.appendChild(b);
        }

        const wiggleView = overlay.querySelector(".wiggle-view");
        if (!wiggleView || wiggleView.dataset.mv3dHijack === "1") return;
        const cfg = getCfg();
        if (cfg.skip3D || (!cfg.allowInCombat && game.combat?.started)) return;

        wiggleView.dataset.mv3dHijack = "1";
        const dieEls = Array.from(wiggleView.querySelectorAll(".dice-grid .die"));
        const wdInputs = [];
        const dice = dieEls.map((el) => {
            if (el.classList.contains("wd-active")) {
                const inp = el.querySelector("input");
                wdInputs.push(inp);
                return { type: "wd", val: Number(inp?.value) || 10 };
            }
            if (el.classList.contains("hd")) return { type: "hd", val: 10 };
            return { type: "d", val: Number(el.textContent?.trim()) || 1 };
        });

        const actionName = overlay.querySelector(".re-header h2")?.textContent?.trim() || "ROLAGEM ORE";
        const actorName = game.user?.character?.name || game.user?.name || "Agente";
        const rollMode = overlay.querySelector(".roll-mode-selector select")?.value || "publicroll";
        const confirmBtn = wiggleView.querySelector(".execute-btn");

        // Esconde completamente o modal antigo enquanto o 3D assume (sem piscar depois!)
        overlay.style.display = "none";

        launchMultiStage({
            actionName,
            actorName,
            dice,
            theme: getActiveUserTheme(),
            diceStyle: getMyDiceStyle(),
            isMine: true,
            interactiveWiggle: true,
            onConfirmWiggle: (chosenVals, finalDiceList) => {
                wdInputs.forEach((inp, idx) => {
                    if (!inp) return;
                    inp.value = String(chosenVals[idx]);
                    inp.dispatchEvent(new Event("input", { bubbles: true }));
                    inp.dispatchEvent(new Event("change", { bubbles: true }));
                });

                lastRollMeta = {
                    hdCount: finalDiceList.filter((d) => d.type === "hd").length,
                    wdCount: finalDiceList.filter((d) => d.type === "wd").length,
                    exactDice: finalDiceList,
                    diceStyle: getMyDiceStyle(),
                    ts: Date.now(),
                    skipSelfMsg: true
                };

                const confirmTs = Date.now();
                setTimeout(() => {
                    confirmBtn?.click();
                    setTimeout(() => {
                        if (lastChatMsgTime < confirmTs) {
                            sendFallbackOreToChat({ actionName, diceList: finalDiceList, rollMode, fromInteractive: true });
                        }
                        // Fecha definitivamente o modal Svelte (NUNCA reexibe!)
                        overlay.querySelector(".close-btn")?.click();
                    }, 120);
                }, 30);
            },
            onCancelWiggle: () => {
                // Se o jogador clicou no X antes de confirmar, devolve o modal
                overlay.style.display = "";
                wiggleView.dataset.mv3dHijack = "0";
            }
        });
    }

    setInterval(watchUI, 200);

    // ========================================================================
    // 10. HOOK GLOBAL — SINCRONIZA MULTI-ROLL PARA TODA A MESA
    // ========================================================================
    function parseMessage(message) {
        const html = String(message?.content || "");
        if (!html.includes("ore-chat-card")) return null;
        const tmp = document.createElement("div");
        tmp.innerHTML = html;
        const card = tmp.querySelector(".ore-chat-card");
        if (!card) return null;

        const actionName = card.querySelector("header h3")?.textContent?.trim() || "ROLAGEM ORE";
        const actorName = card.querySelector("header span")?.textContent?.trim()
            || message.speaker?.alias || message.author?.name || "Agente";
        const meta = message.flags?.[NS]?.mvOreMeta || null;

        let dice = [];
        if (Array.isArray(meta?.exactDice) && meta.exactDice.length > 0) {
            dice = meta.exactDice.map((d) => ({ type: d.type, val: Number(d.val) }));
        } else {
            const rawVals = [];
            card.querySelectorAll("span").forEach((sp) => {
                const m = (sp.textContent || "").trim().match(/^(\d+)\s*x\s*(\d+)$/i);
                if (m) for (let i = 0; i < Number(m[1]); i++) rawVals.push(Number(m[2]));
            });
            const looseMatch = (card.textContent || "").match(/Dados\s*Soltos:\s*([0-9,\s]+)/i);
            if (looseMatch) {
                looseMatch[1].split(",").forEach((s) => {
                    const n = parseInt(s.trim(), 10);
                    if (n >= 1 && n <= 10) rawVals.push(n);
                });
            }
            if (!rawVals.length) return null;
            let hdLeft = Number(meta?.hdCount) || 0;
            dice = rawVals.map((v) => {
                if (v === 10 && hdLeft > 0) { hdLeft--; return { type: "hd", val: 10 }; }
                return { type: "d", val: v };
            });
        }

        const stamped = message.flags?.[NS]?.mvRollTheme;
        const colorMatch = (card.getAttribute("style") || "").match(/border:\s*[^;]*?(#[0-9a-f]{3,8})/i);
        const theme = stamped?.primary ? stamped : {
            primary: colorMatch?.[1] || "#00ff41",
            secondary: "#00bfff",
            bg: "#070a12",
            fontHead: "'Share Tech Mono', monospace",
            fontBody: "'Share Tech Mono', monospace",
            radius: "8px"
        };
        const diceStyle = meta?.diceStyle || { diceColor: theme.primary, numColor: "#ffffff", hdColor: "#b91c1c", wdColor: "#eab308", material: "glossy" };

        return { actionName, actorName, dice, theme, diceStyle, meta };
    }

    Hooks.on("createChatMessage", (message) => {
        try {
            const cfg = getCfg();
            if (cfg.skip3D) return;
            if (!cfg.allowInCombat && game.combat?.started) return;

            if (message.blind && !game.user.isGM) return;
            if (Array.isArray(message.whisper) && message.whisper.length > 0) {
                const canSee = message.whisper.includes(game.user.id)
                    || (message.author?.id === game.user.id && !message.blind);
                if (!canSee) return;
            }

            const parsed = parseMessage(message);
            if (!parsed) return;

            const isMine = (message.author?.id || message.user) === game.user.id;

            // Se quem rolou está no palco interativo de Wiggle, vincula esta mensagem ao palco
            // para ela só revelar no chat no instante EXATO em que os conjuntos fecharem!
            if (parsed.meta?.fromInteractiveRollerId === game.user.id && currentInteractiveStage) {
                pendingReveal.add(message.id);
                currentInteractiveStage.linkedMsgIds.add(message.id);
                const li = document.querySelector(`li.chat-message[data-message-id="${message.id}"]`);
                if (li) maskChatEl(li);
                setTimeout(() => revealChatMsg(message.id), 14000);
                return;
            }

            pendingReveal.add(message.id);
            const li = document.querySelector(`li.chat-message[data-message-id="${message.id}"]`);
            if (li) maskChatEl(li);
            setTimeout(() => revealChatMsg(message.id), 12000);

            launchMultiStage({
                ...parsed,
                msgId: message.id,
                isMine,
                interactiveWiggle: false
            });
        } catch (err) {
            console.warn("Multiversus | Aviso Three.js ORE v3.5:", err);
        }
    });

    if (game.ready) { ensureCSS(); mountPermanentChatDiceBtn(); }
    else Hooks.once("ready", () => { ensureCSS(); mountPermanentChatDiceBtn(); });

    // API modular para futuras adições sem precisar reescrever o motor!
    window.MVDice3D = {
        presets: DICE_PRESETS,
        registerPreset: (key, def) => { DICE_PRESETS[key] = def; },
        openCustomizer: openDiceCustomizerModal,
        getCfg,
        saveCfg,
        launchStage: launchMultiStage
    };
    window.openMVDiceCustomizer = openDiceCustomizerModal;

    console.log("Multiversus | 🎲 Dados D10 3D v3.5 (Multi-Roll até 4 + Estúdio Completo + Fix Wiggle) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 21_dados_3d_core.js:", err);
    }
}
