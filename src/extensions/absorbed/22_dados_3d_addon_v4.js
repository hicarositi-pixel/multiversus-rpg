// Absorvido automaticamente de: Multiversus — Dados 3D Add-On v4 (Física, Vazio, Arcade 8-Bit & Chat) (id: AmIZpPgSWcisDqBF)
// Grupo: dice3D
export function initDados3DAddonV4() {
    try {
// ============================================================================
// MULTIVERSUS — DADOS 3D ADD-ON v4 (MODULAR — NÃO PRECISA APAGAR O v3.5)
// Física real com colisão entre dados | Tema Vazio (Líquido Negro + Almas)
// Tema Arcade 2D 8-Bit exclusivo | Privacidade v13 | Nome/Nota no Roll Engine
// Vitrine visual leve dos dados no Chat | API extensível de efeitos
// ============================================================================
(() => {
    if (window._mvOreDiceAddonV4Loaded) return;
    window._mvOreDiceAddonV4Loaded = true;

    const NS = "multiversus-rpg";
    const LS_CFG_KEY = "mv_ore_three3d_cfg_v35";
    const MAX_SIMULTANEOUS = 4;
    window._mvDiceV4Active = true;

    // ------------------------------------------------------------------------
    // 0. DESATIVA APENAS OS HOOKS DO v3.5 EM MEMÓRIA (ZERO CONFLITO / ZERO DUPLICAÇÃO)
    // ------------------------------------------------------------------------
    function detachV35Handlers() {
        ["createChatMessage", "preCreateChatMessage"].forEach((hookName) => {
            const list = Hooks.events?.[hookName];
            if (!Array.isArray(list)) return;
            [...list].forEach((entry) => {
                if (entry?.fn?._mvDiceV35 && !entry?.fn?._mvDiceV4) {
                    Hooks.off(hookName, entry.id ?? entry.fn);
                }
            });
        });
    }

    let _threePromise = null;
    function loadThree() {
        if (window.THREE) return Promise.resolve(window.THREE);
        if (!_threePromise) {
            _threePromise = import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js")
                .catch(() => import("https://esm.sh/three@0.160.0"));
        }
        return _threePromise;
    }

    // ------------------------------------------------------------------------
    // 1. UTILITÁRIOS DE COR, TEMA, CONFIGURAÇÃO & REGISTROS EXTENSÍVEIS
    // ------------------------------------------------------------------------
    function toHex6(col, fallback = "#00ff41") {
        const s = String(col || "").trim();
        if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
        if (/^#[0-9a-f]{3}$/i.test(s)) {
            return ("#" + s.slice(1).split("").map((c) => c + c).join("")).toLowerCase();
        }
        const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) {
            const h = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0");
            return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
        }
        return fallback;
    }

    function getLuminance(hex = "#000000") {
        const h = toHex6(hex, "#000000").slice(1);
        const r = parseInt(h.slice(0, 2), 16) / 255;
        const g = parseInt(h.slice(2, 4), 16) / 255;
        const b = parseInt(h.slice(4, 6), 16) / 255;
        return 0.299 * r + 0.587 * g + 0.114 * b;
    }

    function detectActiveThemeKey(user = game.user) {
        const saved = user?.getFlag?.(NS, "mainUiTheme") || localStorage.getItem("mv_account_theme_v2") || "auto";
        if (saved && saved !== "auto") return saved;
        return user?.character?.flags?.[NS]?.sheetConfig?.theme || "terminal";
    }

    function getActiveUserTheme() {
        const cs = getComputedStyle(document.body);
        return {
            key: detectActiveThemeKey(game.user),
            primary: toHex6(cs.getPropertyValue("--mv-ui-p").trim(), "#00ff41"),
            secondary: toHex6(cs.getPropertyValue("--mv-ui-s").trim(), "#00bfff"),
            bg: toHex6(cs.getPropertyValue("--mv-ui-bg").trim(), "#070a12"),
            fontHead: cs.getPropertyValue("--mv-ui-fh").trim() || "'Share Tech Mono', monospace",
            fontBody: cs.getPropertyValue("--mv-ui-fb").trim() || "'Share Tech Mono', monospace",
            radius: cs.getPropertyValue("--mv-ui-rad").trim() || "8px"
        };
    }

    const CUSTOM_ROLL_FX = {};
    const CUSTOM_CRIT_FX = {};

    const DICE_PRESETS = window.MVDice3D?.presets || {
        follow_theme:    { label: "🎨 Seguir Tema da Conta (Automático)", useTheme: true,  diceColor: "#00ff41", numColor: "#ffffff", hdColor: "#b91c1c", wdColor: "#eab308", material: "glossy" },
        dragon_ops:      { label: "🐉 D.R.A.G.O.N. Tech",                 useTheme: false, diceColor: "#0284c7", numColor: "#e0f2fe", hdColor: "#dc2626", wdColor: "#facc15", material: "neon" },
        void_abyss:      { label: "👻 Vazio (Hallownest)",                useTheme: false, diceColor: "#090b12", numColor: "#f8fafc", hdColor: "#991b1b", wdColor: "#e2e8f0", material: "matte" },
        crimson_blood:   { label: "🍷 Castelo Invertido",                 useTheme: false, diceColor: "#881337", numColor: "#fde68a", hdColor: "#dc2626", wdColor: "#d4af37", material: "metallic" },
        arcade_pixel:    { label: "🕹️ Arcade 8-Bit / 16-Bit",             useTheme: false, diceColor: "#16a34a", numColor: "#fef08a", hdColor: "#ef4444", wdColor: "#facc15", material: "neon" },
        infinity_gojo:   { label: "👁️ Infinito (Seis Olhos)",             useTheme: false, diceColor: "#00a8e8", numColor: "#ffffff", hdColor: "#ff1e42", wdColor: "#c084fc", material: "crystal" },
        imperial_gold:   { label: "👑 Império de Roma",                   useTheme: false, diceColor: "#b45309", numColor: "#fffbeb", hdColor: "#991b1b", wdColor: "#fde047", material: "metallic" },
        obsidian_galaxy: { label: "🌌 Obsidiana Cósmica",                 useTheme: false, diceColor: "#4c1d95", numColor: "#f5d0fe", hdColor: "#e11d48", wdColor: "#fbbf24", material: "crystal" },
        custom:          { label: "✨ Personalizado Livre",               useTheme: false }
    };

    const DEFAULT_CFG = {
        skip3D: false, muted: false, allowInCombat: true, fastMode: false,
        preset: "follow_theme", useThemeColors: true,
        diceColor: "#1d4ed8", numColor: "#ffffff", hdColor: "#b91c1c", wdColor: "#eab308",
        material: "glossy", faceImageUrl: "", rollEffect: "shockwave", critEffect: "white_burst"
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
                preset: next.preset, useThemeColors: next.useThemeColors,
                diceColor: next.diceColor, numColor: next.numColor,
                hdColor: next.hdColor, wdColor: next.wdColor,
                material: next.material, faceImageUrl: next.faceImageUrl,
                rollEffect: next.rollEffect, critEffect: next.critEffect
            });
        } catch (_) {}
        return next;
    }

    function getMyDiceStyle() {
        const cfg = getCfg();
        const theme = getActiveUserTheme();
        const autoNum = getLuminance(theme.primary) > 0.72 ? "#06080f" : "#ffffff";
        return {
            preset: cfg.preset || "follow_theme",
            diceColor: cfg.useThemeColors ? theme.primary : toHex6(cfg.diceColor, "#1d4ed8"),
            numColor: cfg.useThemeColors ? autoNum : toHex6(cfg.numColor, "#ffffff"),
            hdColor: toHex6(cfg.hdColor, "#b91c1c"),
            wdColor: toHex6(cfg.wdColor, "#eab308"),
            material: cfg.material || "glossy",
            faceImageUrl: String(cfg.faceImageUrl || "").trim(),
            rollEffect: cfg.rollEffect || "shockwave",
            critEffect: cfg.critEffect || "white_burst",
            fontHead: theme.fontHead
        };
    }

    const faceImgCache = new Map();
    function loadFaceImage(url) {
        if (!url) return Promise.resolve(null);
        if (faceImgCache.has(url)) return Promise.resolve(faceImgCache.get(url));
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            let done = false;
            const end = (r) => { if (!done) { done = true; faceImgCache.set(url, r); resolve(r); } };
            const t = setTimeout(() => end(null), 900);
            img.onload = () => { clearTimeout(t); end(img); };
            img.onerror = () => { clearTimeout(t); end(null); };
            img.src = url;
        });
    }

    // ------------------------------------------------------------------------
    // 2. ÁUDIO (3D PADRÃO + CHIPTUNE 8-BIT PARA O TEMA ARCADE)
    // ------------------------------------------------------------------------
    let audioCtx = null;
    function getAudioCtx() {
        if (getCfg().muted) return null;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
            return audioCtx;
        } catch (_) { return null; }
    }

    function playSound(kind, opt = {}) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const retro = Boolean(opt.retro);

        if (kind === "bounce") {
            const osc = ctx.createOscillator(), g = ctx.createGain();
            osc.type = retro ? "square" : "triangle";
            osc.frequency.setValueAtTime((retro ? 340 : 250) + Math.random() * 220, now);
            osc.frequency.exponentialRampToValueAtTime(retro ? 110 : 68, now + 0.045);
            g.gain.setValueAtTime(Math.min(0.075, (retro ? 0.032 : 0.055) * (opt.intensity || 1)), now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now); osc.stop(now + 0.055);
        } else if (kind === "slam") {
            const osc = ctx.createOscillator(), g = ctx.createGain();
            osc.type = retro ? "square" : "sine";
            osc.frequency.setValueAtTime(retro ? 180 : 145, now);
            osc.frequency.exponentialRampToValueAtTime(34, now + 0.25);
            g.gain.setValueAtTime(retro ? 0.06 : 0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now); osc.stop(now + 0.3);
        } else if (kind === "set" || kind === "crit") {
            const notes = kind === "crit"
                ? (retro ? [523, 659, 784, 1046, 1318, 1568] : [523.25, 659.25, 783.99, 1046.5, 1318.5])
                : [329.63 + (opt.step || 0) * 65, 440 + (opt.step || 0) * 70];
            notes.forEach((f, i) => {
                const t = now + i * (retro ? 0.045 : 0.055);
                const osc = ctx.createOscillator(), g = ctx.createGain();
                osc.type = retro ? "square" : "sine";
                osc.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(retro ? 0.04 : (kind === "crit" ? 0.07 : 0.055), t);
                g.gain.exponentialRampToValueAtTime(0.001, t + (kind === "crit" ? 0.7 : 0.3));
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t); osc.stop(t + 0.75);
            });
        } else if (kind === "fail") {
            [220, 165, 130].forEach((f, i) => {
                const t = now + i * 0.09;
                const osc = ctx.createOscillator(), g = ctx.createGain();
                osc.type = retro ? "square" : "sawtooth";
                osc.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.032, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t); osc.stop(t + 0.25);
            });
        }
    }

    // ------------------------------------------------------------------------
    // 3. CSS DO ADD-ON v4 (ZERO FLASH WIGGLE, NOME/NOTA, VITRINE CHAT, ARCADE 8-BIT)
    // ------------------------------------------------------------------------
    function ensureV4CSS() {
        if (document.getElementById("mv-ore-addon-v4-css")) return;
        const st = document.createElement("style");
        st.id = "mv-ore-addon-v4-css";
        st.textContent = `
            /* Impede a tela antiga do Wiggle de piscar por 1ms sequer */
            body.mv-v4-hide-wiggle .roll-engine-overlay .wiggle-view,
            body.mv-v4-hide-wiggle .roll-engine-overlay {
                opacity: 0 !important;
                pointer-events: none !important;
            }

            /* Campos Nomear Ação + Nota no Roll Engine (Print 4) */
            .mv-re-custom-meta {
                display: flex; flex-direction: column; gap: 6px;
                margin-bottom: 12px; padding: 8px 10px;
                background: rgba(0, 0, 0, 0.45);
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 38%, transparent);
                border-radius: 6px;
            }
            .mv-re-custom-meta input {
                width: 100%; box-sizing: border-box;
                background: rgba(5, 8, 15, 0.92);
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 45%, #334155);
                color: #f8fafc; padding: 6px 8px; border-radius: 4px;
                font-family: inherit; font-size: 12px; outline: none;
            }
            .mv-re-custom-meta input:focus {
                border-color: var(--mv-ui-p, #00ff41);
                box-shadow: 0 0 8px color-mix(in srgb, var(--mv-ui-p, #00ff41) 35%, transparent);
            }
            .mv-re-custom-meta .mv-re-meta-lbl {
                font-size: 9.5px; font-weight: 700; letter-spacing: 0.8px;
                color: var(--mv-ui-p, #00ff41); text-transform: uppercase;
            }

            /* Nota da ação dentro do card de chat */
            .mv-ore-chat-note {
                margin: 0 0 8px; padding: 6px 8px;
                font-size: 11.5px; line-height: 1.4; color: #e2e8f0;
                background: rgba(255, 255, 255, 0.05);
                border-left: 2.5px solid var(--msg-p, #38bdf8);
                border-radius: 3px; font-style: italic;
            }

            /* Vitrine Visual dos Dados no Chat (Print 3 — zero peso no banco!) */
            .mv-chat-dice-tray {
                display: flex; flex-wrap: wrap; gap: 6px; justify-content: center;
                padding: 8px 6px; margin-bottom: 8px;
                background: radial-gradient(circle at center, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.58) 100%);
                border: 1px solid color-mix(in srgb, var(--msg-p, #00ff41) 38%, transparent);
                border-radius: 6px;
            }
            .mv-chat-die-chip {
                position: relative; width: 32px; height: 35px;
                display: flex; align-items: center; justify-content: center;
                font-family: var(--msg-fh, monospace); font-size: 12px; font-weight: 800;
                clip-path: polygon(50% 0%, 96% 36%, 82% 84%, 50% 100%, 18% 84%, 4% 36%);
                background: linear-gradient(145deg, var(--chip-bg, #1d4ed8) 0%, #070910 92%);
                color: var(--chip-num, #ffffff);
                text-shadow: 0 1px 3px #000;
                filter: drop-shadow(0 2px 4px rgba(0,0,0,0.85));
            }
            .mv-chat-die-chip.is-hd {
                filter: drop-shadow(0 0 5px #ef4444);
            }
            .mv-chat-die-chip.is-wd {
                filter: drop-shadow(0 0 6px #fbbf24);
            }
            .mv-chat-die-chip.is-crit {
                background: linear-gradient(145deg, #ffffff 0%, #cbd5e1 100%) !important;
                color: #05070e !important; text-shadow: none !important;
                filter: drop-shadow(0 0 8px #ffffff) !important;
            }
            .mv-chat-die-chip.is-loose { opacity: 0.48; transform: scale(0.86); }
            .mv-chat-die-sep {
                width: 2px; height: 24px; align-self: center;
                background: rgba(255,255,255,0.16); margin: 0 2px;
            }

            /* --- CARD DE CHAT EXCLUSIVO DO TEMA ARCADE (GAMEPLAY 16-BIT) --- */
            .ore-chat-card.mv-ore-gameplay {
                background: #121624 !important;
                border: 3px solid #cbd5e1 !important;
                border-radius: 2px !important;
                box-shadow: 5px 5px 0 #05070c !important;
                font-family: 'VT323', monospace !important;
                font-size: 17px !important;
            }
            .ore-chat-card.mv-ore-gameplay > header {
                background: #1e3a8a !important;
                border-bottom: 3px solid #090c14 !important;
                padding: 8px 10px !important;
            }
            .ore-chat-card.mv-ore-gameplay > header h3 {
                font-family: 'Press Start 2P', monospace !important;
                font-size: 10px !important;
                color: #facc15 !important;
                text-shadow: 2px 2px 0 #000 !important;
                line-height: 1.4 !important;
            }
            .ore-chat-card.mv-ore-gameplay > header span {
                font-family: 'Press Start 2P', monospace !important;
                font-size: 8px !important;
                color: #39ff14 !important;
            }
            .ore-chat-card.mv-ore-gameplay .mv-chat-dice-tray {
                background: #090c14 !important;
                border: 2px solid #475569 !important;
                border-radius: 0 !important;
                box-shadow: inset 2px 2px 0 #000 !important;
            }
            .ore-chat-card.mv-ore-gameplay .mv-chat-die-chip {
                clip-path: none !important;
                width: 30px; height: 30px; border-radius: 2px !important;
                border: 2px solid #ffffff !important;
                background: #16a34a !important; color: #fef08a !important;
                font-family: 'Press Start 2P', monospace !important; font-size: 9px !important;
                box-shadow: 0 3px 0 #05070c !important;
                filter: none !important;
            }
            .ore-chat-card.mv-ore-gameplay .mv-chat-die-chip.is-hd {
                background: #dc2626 !important; color: #fff !important; border-color: #fca5a5 !important;
            }
            .ore-chat-card.mv-ore-gameplay .mv-chat-die-chip.is-wd {
                background: #ca8a04 !important; color: #000 !important; border-color: #fef08a !important;
            }

            /* --- PALCO 2D 8-BIT EXCLUSIVO PARA O TEMA ARCADE --- */
            .mv-arcade-stage {
                background: #121624 !important;
                border: 3px solid #cbd5e1 !important;
                border-radius: 2px !important;
                box-shadow: 7px 7px 0 #05070c !important;
                font-family: 'VT323', monospace !important;
            }
            .mv-arcade-stage .mv-three-head {
                background: #1e3a8a; margin: -12px -16px 8px; padding: 9px 14px;
                border-bottom: 3px solid #090c14 !important;
            }
            .mv-arcade-stage .mv-three-action {
                font-family: 'Press Start 2P', monospace !important; font-size: 11px !important;
                color: #facc15 !important; text-shadow: 2px 2px 0 #000 !important;
            }
            .mv-arcade-stage .mv-three-actor {
                font-family: 'Press Start 2P', monospace !important; font-size: 8px !important;
                color: #39ff14 !important;
            }
            .mv-arcade-stage .mv-three-viewport {
                background:
                    repeating-linear-gradient(to bottom, transparent 0, transparent 2px, rgba(0,0,0,0.35) 3px, rgba(0,0,0,0.35) 4px),
                    linear-gradient(rgba(57,255,20,0.06) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(57,255,20,0.06) 1px, transparent 1px),
                    #090c14 !important;
                background-size: 100% 4px, 24px 24px, 24px 24px, 100% 100% !important;
                border: 2px solid #475569 !important;
                border-radius: 0 !important;
            }
            .mv-arcade-stage canvas { image-rendering: pixelated !important; }
            .mv-arcade-stage .mv-set-pill {
                font-family: 'Press Start 2P', monospace !important; font-size: 10px !important;
                border-radius: 0 !important; border: 2px solid #39ff14 !important;
                background: #14532d !important; color: #facc15 !important;
                box-shadow: 3px 3px 0 #000 !important;
            }
        `;
        document.head.appendChild(st);
    }

    // ------------------------------------------------------------------------
    // 4. ESTÚDIO DO DADO v4 (CORES SINCRONIZADAS COM O TEMA + LEGENDAS CLARAS)
    // ------------------------------------------------------------------------
    function openDiceCustomizerV4() {
        document.getElementById("mv-dice3d-customizer")?.remove();
        const cfg = getCfg();
        const theme = getActiveUserTheme();
        const effNormalCol = cfg.useThemeColors ? theme.primary : toHex6(cfg.diceColor, "#1d4ed8");
        const effNumCol = cfg.useThemeColors ? (getLuminance(theme.primary) > 0.72 ? "#06080f" : "#ffffff") : toHex6(cfg.numColor, "#ffffff");

        const presetOptions = Object.entries(DICE_PRESETS)
            .map(([k, p]) => `<option value="${k}" ${cfg.preset === k ? "selected" : ""}>${p.label}</option>`)
            .join("");

        const extraRollOpts = Object.keys(CUSTOM_ROLL_FX).map((k) => `<option value="${k}" ${cfg.rollEffect === k ? "selected" : ""}>✨ ${k}</option>`).join("");
        const extraCritOpts = Object.keys(CUSTOM_CRIT_FX).map((k) => `<option value="${k}" ${cfg.critEffect === k ? "selected" : ""}>✦ ${k}</option>`).join("");

        const ov = document.createElement("div");
        ov.id = "mv-dice3d-customizer";
        ov.innerHTML = `
            <div class="mv-dc-card">
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:8px;">
                    <strong style="color:var(--mv-ui-p,#38bdf8);font-size:13.5px;">🎲 ESTÚDIO DO MEU D10 (v4)</strong>
                    <button type="button" id="mv-dc-x" style="background:transparent;border:1px solid #475569;color:#fff;border-radius:4px;padding:2px 8px;cursor:pointer;">✕</button>
                </div>

                <div class="mv-dc-sec">1. Estilo, Material & Cores dos Dados</div>
                <label class="mv-dc-row">
                    <span>Tema / Preset</span>
                    <select id="mv-dc-preset">${presetOptions}</select>
                </label>
                <div id="mv-dc-theme-hint" style="font-size:10px;color:#94a3b8;padding:0 4px;">
                    ${cfg.useThemeColors ? `● Sincronizado automaticamente com seu tema atual (<b>${theme.key.toUpperCase()}</b>). Alterar a cor abaixo muda para Personalizado.` : "● Usando cores personalizadas livres."}
                </div>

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
                    <label class="mv-dc-row" title="Cor dos seus dados normais (D)"><span>Dado Normal (D)</span><input type="color" id="mv-dc-col" value="${effNormalCol}" /></label>
                    <label class="mv-dc-row" title="Cor dos números gravados nas faces"><span>Cor Números</span><input type="color" id="mv-dc-num" value="${effNumCol}" /></label>
                    <label class="mv-dc-row" title="Cor do Hard Dice (sempre 10 fixo com símbolo ◆)"><span>◆ Hard Dice (10 fixo)</span><input type="color" id="mv-dc-hd" value="${toHex6(cfg.hdColor, "#b91c1c")}" /></label>
                    <label class="mv-dc-row" title="Cor do Wiggle Dice (coringa que você escolhe com símbolo ✦)"><span>✦ Wiggle (Coringa)</span><input type="color" id="mv-dc-wd" value="${toHex6(cfg.wdColor, "#eab308")}" /></label>
                </div>

                <div class="mv-dc-sec">2. Imagem de Fundo na Face do D10 (Opcional)</div>
                <div class="mv-dc-row" style="cursor:default;">
                    <input type="text" id="mv-dc-img" value="${cfg.faceImageUrl || ""}" placeholder="URL da imagem/emblema para as faces..." style="flex:1;font-size:11px;" />
                    <button type="button" id="mv-dc-pick" title="Selecionar no Foundry" style="background:#1e293b;border:1px solid #38bdf8;color:#38bdf8;padding:4px 8px;border-radius:4px;cursor:pointer;">📁</button>
                    <button type="button" id="mv-dc-img-clr" title="Remover" style="background:#1e293b;border:1px solid #64748b;color:#cbd5e1;padding:4px 7px;border-radius:4px;cursor:pointer;">✕</button>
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
                            ${extraRollOpts}
                        </select>
                    </label>
                    <label class="mv-dc-row" style="flex-direction:column;align-items:stretch;gap:4px;">
                        <span>Efeito de Crítico</span>
                        <select id="mv-dc-cfx">
                            <option value="white_burst" ${cfg.critEffect === "white_burst" ? "selected" : ""}>Explosão Branca</option>
                            <option value="supernova" ${cfg.critEffect === "supernova" ? "selected" : ""}>Supernova Dourada</option>
                            <option value="lightning" ${cfg.critEffect === "lightning" ? "selected" : ""}>Raios & Tremor</option>
                            <option value="eclipse" ${cfg.critEffect === "eclipse" ? "selected" : ""}>Eclipse do Vazio</option>
                            ${extraCritOpts}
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
                        🧪 TESTAR MEU DADO
                    </button>
                    <button type="button" id="mv-dc-test-crit" style="padding:9px 12px;border:1px solid #fff;border-radius:6px;background:rgba(255,255,255,0.12);color:#fff;font-weight:800;cursor:pointer;">
                        ✦ TESTAR CRÍTICO
                    </button>
                </div>
            </div>
        `;

        ov.querySelector("#mv-dc-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        ov.querySelector("#mv-dc-preset").onchange = async (e) => {
            const key = e.target.value;
            const p = DICE_PRESETS[key];
            if (!p) return;
            if (key === "custom") {
                await saveCfg({ preset: "custom", useThemeColors: false });
            } else {
                const useT = Boolean(p.useTheme);
                const upd = await saveCfg({
                    preset: key, useThemeColors: useT,
                    diceColor: useT ? theme.primary : (p.diceColor || cfg.diceColor),
                    numColor: useT ? (getLuminance(theme.primary) > 0.72 ? "#06080f" : "#ffffff") : (p.numColor || cfg.numColor),
                    hdColor: p.hdColor || cfg.hdColor,
                    wdColor: p.wdColor || cfg.wdColor,
                    material: p.material || cfg.material
                });
                ov.querySelector("#mv-dc-col").value = toHex6(upd.diceColor, "#00ff41");
                ov.querySelector("#mv-dc-num").value = toHex6(upd.numColor, "#ffffff");
                ov.querySelector("#mv-dc-hd").value = toHex6(upd.hdColor, "#b91c1c");
                ov.querySelector("#mv-dc-wd").value = toHex6(upd.wdColor, "#eab308");
                ov.querySelector("#mv-dc-mat").value = upd.material;
                ov.querySelector("#mv-dc-theme-hint").innerHTML = useT
                    ? `● Sincronizado automaticamente com seu tema atual (<b>${theme.key.toUpperCase()}</b>).`
                    : "● Usando cores do preset selecionado.";
            }
        };

        const onCustomCol = (field) => (e) => {
            ov.querySelector("#mv-dc-preset").value = "custom";
            ov.querySelector("#mv-dc-theme-hint").textContent = "● Usando cores personalizadas livres.";
            saveCfg({ preset: "custom", useThemeColors: false, [field]: e.target.value });
        };
        ov.querySelector("#mv-dc-col").onchange = onCustomCol("diceColor");
        ov.querySelector("#mv-dc-num").onchange = onCustomCol("numColor");
        ov.querySelector("#mv-dc-hd").onchange = (e) => saveCfg({ hdColor: e.target.value });
        ov.querySelector("#mv-dc-wd").onchange = (e) => saveCfg({ wdColor: e.target.value });
        ov.querySelector("#mv-dc-mat").onchange = (e) => saveCfg({ material: e.target.value });
        ov.querySelector("#mv-dc-rfx").onchange = (e) => saveCfg({ rollEffect: e.target.value });
        ov.querySelector("#mv-dc-cfx").onchange = (e) => saveCfg({ critEffect: e.target.value });
        ov.querySelector("#mv-dc-img").onchange = (e) => saveCfg({ faceImageUrl: e.target.value.trim() });
        ov.querySelector("#mv-dc-img-clr").onclick = () => { ov.querySelector("#mv-dc-img").value = ""; saveCfg({ faceImageUrl: "" }); };
        ov.querySelector("#mv-dc-pick").onclick = () => {
            new FilePicker({
                type: "image",
                current: ov.querySelector("#mv-dc-img").value || "",
                callback: (path) => { ov.querySelector("#mv-dc-img").value = path; saveCfg({ faceImageUrl: path }); }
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
            launchStageRouter({
                actionName: forceCrit ? "TESTE CRÍTICO 3x10" : "TESTE DO MEU DADO",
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

    // ------------------------------------------------------------------------
    // 5. GEOMETRIA D10 + TEXTURA COM FONTE DO TEMA
    // ------------------------------------------------------------------------
    const UPPER_NUMS = [10, 2, 4, 6, 8];
    const LOWER_NUMS = [1, 3, 5, 7, 9];

    function buildD10GeometryAndQuats(THREE) {
        const R = 1.0, H = 0.105573;
        const vTop = new THREE.Vector3(0, 1.0, 0), vBot = new THREE.Vector3(0, -1.0, 0);
        const U = [], L = [];
        for (let k = 0; k < 5; k++) {
            const aU = (k * 2 * Math.PI) / 5, aL = aU + Math.PI / 5;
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
            const n = new THREE.Vector3().subVectors(pLeft, pTop).cross(new THREE.Vector3().subVectors(pBot, pTop)).normalize();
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

    function createFaceTexture(THREE, num, bgHex, numHex, type, faceImg, fontHead, isCritWhite = false) {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 256;
        const ctx = c.getContext("2d");

        const grd = ctx.createRadialGradient(128, 128, 15, 128, 128, 155);
        if (isCritWhite) { grd.addColorStop(0, "#ffffff"); grd.addColorStop(1, "#cbd5e1"); }
        else { grd.addColorStop(0, bgHex); grd.addColorStop(1, "#070910"); }
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 256, 256);

        if (faceImg && !isCritWhite && type === "d") {
            ctx.save(); ctx.globalAlpha = 0.78; ctx.drawImage(faceImg, 0, 0, 256, 256); ctx.restore();
            const vig = ctx.createRadialGradient(128, 146, 24, 128, 146, 135);
            vig.addColorStop(0, "rgba(0,0,0,0.42)"); vig.addColorStop(1, "rgba(0,0,0,0.68)");
            ctx.fillStyle = vig; ctx.fillRect(0, 0, 256, 256);
        }

        const drawKite = (ins) => {
            ctx.beginPath();
            ctx.moveTo(128, 15 + ins); ctx.lineTo(18 + ins, 164);
            ctx.lineTo(128, 240 - ins); ctx.lineTo(238 - ins, 164);
            ctx.closePath();
        };
        ctx.strokeStyle = isCritWhite ? "#ffffff" : (type === "wd" ? "#fef08a" : (type === "hd" ? "#ff99a1" : "rgba(255,255,255,0.34)"));
        ctx.lineWidth = (type === "hd" || type === "wd") ? 7 : 5;
        drawKite(0); ctx.stroke();

        if (type === "wd" || type === "hd") {
            ctx.strokeStyle = type === "wd" ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.45)";
            ctx.lineWidth = 2.5; drawKite(12); ctx.stroke();
            ctx.font = "900 26px sans-serif"; ctx.textAlign = "center";
            ctx.fillStyle = type === "wd" ? "#fffbeb" : "#ffe4e6";
            ctx.fillText(type === "wd" ? "✦" : "◆", 128, 78);
        }

        const finalNumCol = isCritWhite ? "#05070e" : numHex;
        const strokeCol = getLuminance(finalNumCol) > 0.45 ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.85)";
        const THEME_DICE_FONTS = {
            vazio: "'Cinzel', Georgia, serif",
            stp: "'Cinzel', Georgia, serif",
            heroking: "'Cinzel', serif",
            blue_magic: "'Cinzel', serif",
            novoimortal: "'Cinzel', serif",
            seis_olhos: "'Orbitron', sans-serif",
            antimatter: "'Orbitron', sans-serif",
            hueco_mundo: "'Syncopate', sans-serif",
            chamas: "'Syncopate', sans-serif",
            lobby: "'Rajdhani', sans-serif",
            terminal: "'Share Tech Mono', monospace"
        };
        const activeThemeKey = detectActiveThemeKey(game.user);
        const fontFam = THEME_DICE_FONTS[activeThemeKey] || fontHead || "'Orbitron', 'Segoe UI', sans-serif";
        ctx.font = `900 ${num === 10 ? 74 : 84}px ${fontFam}`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 8; ctx.strokeStyle = strokeCol;
        ctx.strokeText(String(num), 128, 148);
        ctx.fillStyle = finalNumCol;
        ctx.fillText(String(num), 128, 148);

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
        if (isCritWhite) { bgHex = "#ffffff"; numHex = "#05070e"; matType = "neon"; }
        else if (type === "hd") { bgHex = style.hdColor || "#b91c1c"; numHex = getLuminance(bgHex) > 0.65 ? "#09090b" : "#ffffff"; matType = "metallic"; }
        else if (type === "wd") { bgHex = style.wdColor || "#eab308"; numHex = getLuminance(bgHex) > 0.55 ? "#140a00" : "#ffffff"; matType = "metallic"; }

        return faceOrder.map((num) => {
            const map = createFaceTexture(THREE, num, bgHex, numHex, type, faceImg, style.fontHead, isCritWhite);
            if (matType === "metallic") return new THREE.MeshStandardMaterial({ map, metalness: 0.72, roughness: 0.22, emissive: new THREE.Color(bgHex), emissiveIntensity: (type === "wd" || type === "hd") ? 0.16 : 0.05 });
            if (matType === "crystal") return new THREE.MeshPhysicalMaterial({ map, metalness: 0.1, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.88 });
            if (matType === "neon") return new THREE.MeshStandardMaterial({ map, metalness: 0.2, roughness: 0.25, emissive: new THREE.Color(isCritWhite ? "#ffffff" : bgHex), emissiveIntensity: isCritWhite ? 0.58 : 0.36 });
            if (matType === "matte") return new THREE.MeshStandardMaterial({ map, metalness: 0.05, roughness: 0.82 });
            return new THREE.MeshPhysicalMaterial({ map, metalness: 0.08, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.12 });
        });
    }

    // ------------------------------------------------------------------------
    // 6. CÁLCULO ORE + GERENCIADOR MULTI-ROLL (ATÉ 4 SIMULTÂNEAS)
    // ------------------------------------------------------------------------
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

    const pendingReveal = new Set();
    const activeStages = new Set();
    let currentInteractiveStage = null;
    let lastLimitWarnTs = 0;

    function maskChatEl(el) {
        if (!el || el.classList.contains("mv-ore-waiting")) return;
        el.classList.add("mv-ore-waiting");
        const content = el.querySelector(".message-content");
        if (content && !content.querySelector(".mv-ore-wait-pill")) {
            const p = document.createElement("div");
            p.className = "mv-ore-wait-pill";
            p.innerHTML = `<i class="fas fa-dice-d20 fa-spin"></i> <span>Rolando dados na mesa...</span>`;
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
        if (activeStages.size === 0) { root.remove(); return; }
        const primarySlot = root.querySelector("#mv-three-primary-slot");
        const sideSlot = root.querySelector("#mv-three-side-slot");
        const stages = Array.from(activeStages);
        const myStage = stages.find((s) => s.isMine);

        if (myStage) {
            root.classList.remove("mode-watch-grid");
            stages.forEach((s) => {
                if (s === myStage) { s.el.classList.remove("is-compact"); if (s.el.parentElement !== primarySlot) primarySlot.appendChild(s.el); }
                else { s.el.classList.add("is-compact"); if (s.el.parentElement !== sideSlot) sideSlot.appendChild(s.el); }
                s.resize?.();
            });
        } else if (stages.length >= 2) {
            root.classList.add("mode-watch-grid");
            stages.forEach((s) => { s.el.classList.add("is-compact"); if (s.el.parentElement !== root) root.appendChild(s.el); s.resize?.(); });
        } else {
            root.classList.remove("mode-watch-grid");
            stages.forEach((s) => { s.el.classList.remove("is-compact"); if (s.el.parentElement !== primarySlot) primarySlot.appendChild(s.el); s.resize?.(); });
        }
    }

    function launchStageRouter(opts) {
        ensureV4CSS();
        if (activeStages.size >= MAX_SIMULTANEOUS) {
            if (opts.msgId) revealChatMsg(opts.msgId);
            if (Date.now() - lastLimitWarnTs > 2500) {
                lastLimitWarnTs = Date.now();
                ui.notifications.warn("🎲 Limite de 4 rolagens simultâneas atingido — resultado enviado direto ao chat.");
            }
            return null;
        }
        if (opts.theme?.key === "gameplay" || opts.diceStyle?.preset === "arcade_pixel") {
            return launchArcade2DStage(opts);
        }
        return launchThree3DStage(opts);
    }

    // ------------------------------------------------------------------------
    // 7A. PALCO 2D 8-BIT EXCLUSIVO PARA O TEMA ARCADE (GAMEPLAY)
    // ------------------------------------------------------------------------
    function launchArcade2DStage(opts) {
        const cfg = getCfg();
        const speed = cfg.fastMode ? 0.62 : 1.0;
        ensureMultiRoot();

        const stageEl = document.createElement("div");
        stageEl.className = "mv-three-stage-box mv-arcade-stage";
        stageEl.innerHTML = `
            <div class="mv-three-head">
                <div class="mv-three-title">
                    <span class="mv-three-actor">P1: ${opts.actorName}</span>
                    <span class="mv-three-action">${opts.actionName}</span>
                </div>
                <div class="mv-three-tools">
                    <button type="button" class="mv-three-tbtn" data-t="mute"><i class="fas ${cfg.muted ? "fa-volume-mute" : "fa-volume-up"}"></i></button>
                    <button type="button" class="mv-three-tbtn" data-t="cfg"><i class="fas fa-cog"></i></button>
                    <button type="button" class="mv-three-tbtn x-btn" data-t="close"><i class="fas fa-times"></i></button>
                </div>
            </div>
            <div class="mv-three-viewport"><canvas></canvas></div>
            <div class="mv-three-sets-strip"></div>
            <div class="mv-three-extra"></div>
        `;

        const handle = { el: stageEl, isMine: Boolean(opts.isMine), linkedMsgIds: new Set(opts.msgId ? [opts.msgId] : []), resize: null };
        activeStages.add(handle);
        if (opts.interactiveWiggle) currentInteractiveStage = handle;
        updateMultiLayout();

        const vp = stageEl.querySelector(".mv-three-viewport");
        const canvas = vp.querySelector("canvas");
        const ctx = canvas.getContext("2d");
        const setsStrip = stageEl.querySelector(".mv-three-sets-strip");
        const extraSlot = stageEl.querySelector(".mv-three-extra");

        let W = 820, H = 300;
        handle.resize = () => {
            W = Math.max(300, vp.clientWidth || 720);
            H = Math.max(150, vp.clientHeight || 280);
            canvas.width = W; canvas.height = H;
        };
        handle.resize();

        const rawDice = opts.dice.slice(0, 18);
        const SZ = rawDice.length > 10 ? 38 : 46;
        const sim = rawDice.map((d, i) => ({
            idx: i, type: d.type, val: d.val,
            disp: d.type === "hd" ? 10 : Math.floor(Math.random() * 10) + 1,
            x: 70 + (i % 6) * 90 + Math.random() * 25,
            y: d.type === "hd" ? 28 : (40 + Math.random() * 80),
            vx: d.type === "hd" ? 0 : (Math.random() - 0.5) * 9,
            vy: d.type === "hd" ? 0 : (-2 - Math.random() * 5),
            tx: 0, ty: 0, isCrit: false, isLoose: false, slammed: false
        }));

        let phase = "toss", phaseStart = performance.now(), rafId = 0, closed = false;
        let finalGroups = null, setIdx = -1, lastStep = 0;
        const tossDur = Math.round(2100 * speed), wdSpinDur = Math.round(1100 * speed), perSetDur = Math.round(620 * speed);

        const cleanup = (cancelled = false) => {
            if (closed) return;
            closed = true; cancelAnimationFrame(rafId);
            handle.linkedMsgIds.forEach((id) => revealChatMsg(id));
            if (currentInteractiveStage === handle) currentInteractiveStage = null;
            if (cancelled && opts.interactiveWiggle && opts.onCancelWiggle) opts.onCancelWiggle();
            stageEl.classList.add("leaving");
            setTimeout(() => { stageEl.remove(); activeStages.delete(handle); updateMultiLayout(); }, 260);
        };

        stageEl.querySelector('[data-t="close"]').onclick = () => cleanup(true);
        stageEl.querySelector('[data-t="cfg"]').onclick = () => openDiceCustomizerV4();
        stageEl.querySelector('[data-t="mute"]').onclick = function () {
            const c = getCfg(); saveCfg({ muted: !c.muted });
            this.innerHTML = `<i class="fas ${!c.muted ? "fa-volume-mute" : "fa-volume-up"}"></i>`;
        };

        function openArcadeWiggle() {
            const wds = sim.filter((d) => d.type === "wd");
            if (!wds.length) return startGrouping();
            const dock = document.createElement("div");
            dock.className = "mv-wd-dock3";
            dock.innerHTML = `<div class="mv-wd-dock3-hd">🕹️ INSERT COIN — ESCOLHA O WIGGLE DICE</div><div class="mv-wd-dock3-grid"></div><button type="button" class="mv-wd-go">▶ PRESS START (CONFIRMAR)</button>`;
            const grid = dock.querySelector(".mv-wd-dock3-grid");
            wds.forEach((wd, wi) => {
                const it = document.createElement("div");
                it.className = "mv-wd-item";
                it.innerHTML = `<span style="font-size:10px;color:#facc15;">WD #${wi + 1}: <b>${wd.val}</b></span><div class="mv-wd-nums">${Array.from({ length: 10 }, (_, k) => `<button type="button" class="mv-wd-nbtn ${wd.val === k + 1 ? "sel" : ""}" data-n="${k + 1}">${k + 1}</button>`).join("")}</div>`;
                it.onclick = (e) => {
                    const b = e.target.closest(".mv-wd-nbtn"); if (!b) return;
                    wd.val = Number(b.dataset.n); wd.disp = wd.val;
                    it.querySelectorAll(".mv-wd-nbtn").forEach((x) => x.classList.toggle("sel", x === b));
                    it.querySelector("b").textContent = String(wd.val);
                };
                grid.appendChild(it);
            });
            dock.querySelector(".mv-wd-go").onclick = () => {
                dock.remove(); playSound("bounce", { retro: true, intensity: 1.2 });
                phase = "wd_spin"; phaseStart = performance.now();
                opts.onConfirmWiggle?.(wds.map((w) => w.val), sim.map((d) => ({ type: d.type, val: d.val })));
            };
            extraSlot.innerHTML = ""; extraSlot.appendChild(dock);
        }

        function startGrouping() {
            finalGroups = computeOreGroups(sim);
            phase = "grouping"; phaseStart = performance.now();
            nextSet(performance.now());
        }

        function nextSet(now) {
            setIdx++; lastStep = now;
            if (setIdx >= finalGroups.sets.length) {
                if (finalGroups.sets.length === 0) {
                    playSound("fail", { retro: true });
                    setsStrip.innerHTML = `<div class="mv-set-pill fail-pill">GAME OVER — FALHA</div>`;
                }
                const lCnt = finalGroups.loose.length;
                finalGroups.loose.forEach((d, i) => {
                    d.isLoose = true;
                    d.tx = W / 2 + (i - (lCnt - 1) / 2) * (SZ + 10);
                    d.ty = H - SZ - 12;
                });
                handle.linkedMsgIds.forEach((id) => revealChatMsg(id));
                phase = "hold"; phaseStart = now;
                return;
            }
            const totalS = finalGroups.sets.length;
            const set = finalGroups.sets[setIdx];
            const span = Math.min(220, (W - 40) / Math.max(totalS, 1));
            const cx = W / 2 + (setIdx - (totalS - 1) / 2) * span;
            const cy = finalGroups.loose.length ? H * 0.36 : H * 0.5;
            const isCrit = set.h === 10 && finalGroups.critCount > 0;
            let cm = 0;
            set.dice.forEach((d, di) => {
                d.tx = cx + (di - (set.w - 1) / 2) * (SZ + 8);
                d.ty = cy;
                if (isCrit && d.type === "d" && cm < finalGroups.normalTens) { cm++; d.isCrit = true; }
            });
            playSound(isCrit ? "crit" : "set", { retro: true, step: setIdx });
            const p = document.createElement("div");
            p.className = `mv-set-pill ${isCrit ? "crit-pill" : ""}`;
            p.textContent = isCrit ? `★ CRITICAL ${finalGroups.critCount}x (${set.w}x${set.h}) ★` : `COMBO ${set.w}x${set.h}`;
            setsStrip.appendChild(p);
            if (isCrit) {
                const fl = document.createElement("div"); fl.className = "mv-three-flash"; stageEl.appendChild(fl);
                setTimeout(() => fl.remove(), 900);
            }
        }

        function drawPixelDie(d) {
            const s = d.isLoose ? Math.round(SZ * 0.78) : SZ;
            const x = Math.round(d.x - s / 2), y = Math.round(d.y - s / 2);
            ctx.save();
            if (d.isLoose) ctx.globalAlpha = 0.52;
            // Sombra dura 8-bit
            ctx.fillStyle = "#000000";
            ctx.fillRect(x + 4, y + 4, s, s);
            // Corpo
            ctx.fillStyle = d.isCrit ? "#ffffff" : (d.type === "hd" ? "#dc2626" : (d.type === "wd" ? "#eab308" : "#16a34a"));
            ctx.fillRect(x, y, s, s);
            // Brilho pixel superior
            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ctx.fillRect(x + 3, y + 3, s - 6, 4);
            // Borda 2px
            ctx.strokeStyle = d.isCrit ? "#facc15" : "#ffffff";
            ctx.lineWidth = 3;
            ctx.strokeRect(x, y, s, s);
            // Número pixelado
            ctx.font = `bold ${d.isLoose ? 12 : 16}px 'Press Start 2P', monospace`;
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillStyle = (d.isCrit || d.type === "wd") ? "#05070c" : "#fef08a";
            ctx.fillText(String(phase === "toss" && d.type === "d" ? d.disp : d.val), d.x, d.y + 2);
            ctx.restore();
        }

        function loop(now) {
            if (closed) return;
            const el = now - phaseStart;
            ctx.clearRect(0, 0, W, H);

            if (phase === "toss") {
                const p = Math.min(1, el / tossDur);
                sim.forEach((d) => {
                    if (d.type === "hd") {
                        const targetY = H * 0.55;
                        d.y += (targetY - d.y) * 0.16;
                        if (p > 0.35 && !d.slammed) { d.slammed = true; playSound("slam", { retro: true }); }
                    } else if (d.type === "wd" && opts.interactiveWiggle) {
                        d.y = H * 0.45 + Math.sin(now * 0.008 + d.idx) * 10;
                    } else {
                        d.vy += 0.42;
                        d.x += d.vx; d.y += d.vy;
                        if (d.y > H - SZ / 2 - 14) {
                            d.y = H - SZ / 2 - 14;
                            if (Math.abs(d.vy) > 1.8) playSound("bounce", { retro: true, intensity: Math.min(1, Math.abs(d.vy) / 9) });
                            d.vy *= -0.56; d.vx *= 0.86;
                        }
                        if (d.x < SZ / 2 + 10 || d.x > W - SZ / 2 - 10) {
                            d.vx *= -0.8;
                            d.x = Math.max(SZ / 2 + 10, Math.min(W - SZ / 2 - 10, d.x));
                        }
                        if (p < 0.78 && Math.random() < 0.28) d.disp = Math.floor(Math.random() * 10) + 1;
                        else if (p >= 0.78) d.disp = d.val;
                    }
                });
                // Colisão 2D real entre dados
                for (let i = 0; i < sim.length; i++) {
                    for (let j = i + 1; j < sim.length; j++) {
                        const a = sim[i], b = sim[j];
                        const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 0.1;
                        const minD = SZ + 6;
                        if (dist < minD) {
                            const push = (minD - dist) / 2;
                            const nx = dx / dist, ny = dy / dist;
                            a.x -= nx * push; a.y -= ny * push;
                            b.x += nx * push; b.y += ny * push;
                            const tmpVx = a.vx; a.vx = b.vx * 0.85; b.vx = tmpVx * 0.85;
                        }
                    }
                }
                if (p >= 1) {
                    if (opts.interactiveWiggle && sim.some((d) => d.type === "wd")) { phase = "wiggle_wait"; phaseStart = now; openArcadeWiggle(); }
                    else startGrouping();
                }
            } else if (phase === "wd_spin") {
                sim.filter((d) => d.type === "wd").forEach((d) => {
                    d.y = H * 0.45 - Math.sin((el / wdSpinDur) * Math.PI) * 55;
                    if (el < wdSpinDur * 0.7 && Math.random() < 0.35) d.disp = Math.floor(Math.random() * 10) + 1;
                    else d.disp = d.val;
                });
                if (el >= wdSpinDur) startGrouping();
            } else if (phase === "grouping" || phase === "hold") {
                sim.forEach((d) => { d.x += (d.tx - d.x) * 0.15; d.y += (d.ty - d.y) * 0.15; });
                if (phase === "grouping" && now - lastStep >= perSetDur) nextSet(now);
                if (phase === "hold" && el >= Math.round(1900 * speed)) cleanup(false);
            }

            sim.forEach(drawPixelDie);
            rafId = requestAnimationFrame(loop);
        }
        rafId = requestAnimationFrame(loop);
        return handle;
    }

    // ------------------------------------------------------------------------
    // 7B. PALCO 3D THREE.JS COM FÍSICA REAL DE COLISÃO + EFEITOS DO TEMA VAZIO
    // ------------------------------------------------------------------------
    async function launchThree3DStage(opts) {
        let THREE;
        try { THREE = await loadThree(); }
        catch (err) { if (opts.msgId) revealChatMsg(opts.msgId); return null; }

        const dStyle = opts.diceStyle || getMyDiceStyle();
        dStyle.fontHead = dStyle.fontHead || opts.theme?.fontHead;
        const faceImg = await loadFaceImage(dStyle.faceImageUrl || "");
        const cfg = getCfg();
        const speed = cfg.fastMode ? 0.62 : 1.0;
        const isVazioTheme = opts.theme?.key === "vazio";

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
                    <button type="button" class="mv-three-tbtn" data-t="mute" title="Mutar / Som"><i class="fas ${cfg.muted ? "fa-volume-mute" : "fa-volume-up"}"></i></button>
                    <button type="button" class="mv-three-tbtn" data-t="cfg" title="Estúdio do Dado 3D"><i class="fas fa-cog"></i></button>
                    <button type="button" class="mv-three-tbtn x-btn" data-t="close" title="Fechar"><i class="fas fa-times"></i></button>
                </div>
            </div>
            <div class="mv-three-viewport"></div>
            <div class="mv-three-sets-strip"></div>
            <div class="mv-three-extra"></div>
        `;

        const handle = { el: stageEl, isMine: Boolean(opts.isMine), linkedMsgIds: new Set(opts.msgId ? [opts.msgId] : []), resize: null };
        activeStages.add(handle);
        if (opts.interactiveWiggle) currentInteractiveStage = handle;
        updateMultiLayout();

        const viewport = stageEl.querySelector(".mv-three-viewport");
        const setsStrip = stageEl.querySelector(".mv-three-sets-strip");
        const extraSlot = stageEl.querySelector(".mv-three-extra");

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, 2.5, 0.1, 100);
        camera.position.set(0, 11.2, 4.4);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        viewport.appendChild(renderer.domElement);

        handle.resize = () => {
            const w = Math.max(260, viewport.clientWidth || 440);
            const h = Math.max(140, viewport.clientHeight || 220);
            camera.aspect = w / h; camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        };
        handle.resize();

        scene.add(new THREE.AmbientLight(0xffffff, 0.74));
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
        keyLight.position.set(-4, 14, 7); keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(512, 512);
        keyLight.shadow.camera.left = -10; keyLight.shadow.camera.right = 10;
        keyLight.shadow.camera.top = 6; keyLight.shadow.camera.bottom = -6;
        scene.add(keyLight);

        const rimLight = new THREE.PointLight(new THREE.Color(opts.theme.primary), 2.1, 24);
        rimLight.position.set(6, 5, -4);
        scene.add(rimLight);

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.ShadowMaterial({ opacity: 0.45 }));
        floor.rotation.x = -Math.PI / 2; floor.position.y = -0.78; floor.receiveShadow = true;
        scene.add(floor);

        const { geom: d10Geom, faceQuats, faceOrder } = buildD10GeometryAndQuats(THREE);
        const rawDice = opts.dice.slice(0, 18);
        const count = rawDice.length;
        const dieScale = count > 12 ? 0.56 : (count > 8 ? 0.66 : 0.78);
        const colRadius = dieScale * 1.08;

        const activeFx = [];
        const particleGeo = new THREE.SphereGeometry(0.09, 6, 6);

        function spawnFx(x, z, colorHex, maxScale = 2.6, forcedType = null) {
            const fxType = forcedType || dStyle.rollEffect || "shockwave";
            if (fxType === "none") return;
            if (CUSTOM_ROLL_FX[fxType]) {
                try { CUSTOM_ROLL_FX[fxType]({ THREE, scene, x, z, colorHex, activeFx }); } catch (_) {}
                return;
            }
            if (fxType === "sparks") {
                for (let s = 0; s < 10; s++) {
                    const ang = (Math.PI * 2 * s) / 10 + Math.random() * 0.4;
                    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 1 });
                    const m = new THREE.Mesh(particleGeo, mat);
                    m.position.set(x, -0.35, z); scene.add(m);
                    activeFx.push({ kind: "spark", mesh: m, life: 1, vx: Math.cos(ang) * 0.14, vy: 0.15 + Math.random() * 0.08, vz: Math.sin(ang) * 0.14 });
                }
                return;
            }
            const ringGeo = new THREE.RingGeometry(fxType === "arcane_ring" ? 0.5 : 0.42, fxType === "void_pulse" ? 0.85 : 0.62, fxType === "arcane_ring" ? 6 : 32);
            const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(fxType === "void_pulse" ? "#05060b" : colorHex), side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2; ring.position.set(x, -0.74, z); scene.add(ring);
            activeFx.push({ kind: fxType, mesh: ring, maxScale, life: 1 });
        }

        // Efeito exclusivo VAZIO: Líquido Negro envolvendo HD e 10 natural
        function spawnVoidLiquidAround(d) {
            const ang = Math.random() * Math.PI * 2;
            const rad = dieScale * (0.65 + Math.random() * 0.45);
            const mat = new THREE.MeshBasicMaterial({ color: 0x020308, transparent: true, opacity: 0.92 });
            const m = new THREE.Mesh(particleGeo, mat);
            m.scale.setScalar(1.1 + Math.random() * 0.9);
            m.position.set(d.mesh.position.x + Math.cos(ang) * rad, d.mesh.position.y - 0.35, d.mesh.position.z + Math.sin(ang) * rad);
            scene.add(m);
            activeFx.push({ kind: "void_drop", mesh: m, life: 1, vx: (Math.random() - 0.5) * 0.015, vy: 0.035 + Math.random() * 0.03, vz: (Math.random() - 0.5) * 0.015 });
        }

        // Efeito exclusivo VAZIO: Coletando Alma branca convergindo para cada 10 no Crítico
        function spawnVoidSoulCollect(targetPos) {
            for (let s = 0; s < 14; s++) {
                const ang = (Math.PI * 2 * s) / 14 + Math.random() * 0.3;
                const dist = 2.6 + Math.random() * 2.2;
                const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
                const m = new THREE.Mesh(particleGeo, mat);
                m.scale.setScalar(1.25);
                m.position.set(targetPos.x + Math.cos(ang) * dist, 0.5 + Math.random() * 1.4, targetPos.z + Math.sin(ang) * dist);
                scene.add(m);
                activeFx.push({ kind: "soul_collect", mesh: m, life: 1, tx: targetPos.x, ty: targetPos.y + 0.2, tz: targetPos.z });
            }
        }

        const simDice = rawDice.map((d, i) => {
            const mats = createD10Materials(THREE, faceOrder, dStyle, d.type, faceImg, false);
            const mesh = new THREE.Mesh(d10Geom, mats);
            mesh.scale.setScalar(dieScale); mesh.castShadow = true; scene.add(mesh);

            const targetQuat = (faceQuats[d.val] || faceQuats[10]).clone();
            const sx = d.type === "hd" ? ((i - (count - 1) / 2) * 1.6) : (-4.6 + (i % 5) * 1.15 + (Math.random() - 0.5) * 0.4);
            const sz = d.type === "hd" ? ((Math.random() - 0.5) * 0.8) : (2.2 + Math.floor(i / 5) * 0.75);
            mesh.position.set(sx, d.type === "hd" ? 0.3 : (2.6 + Math.random() * 1.4), sz);
            if (d.type === "hd") mesh.quaternion.copy(targetQuat);
            else mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);

            return {
                idx: i, type: d.type, val: d.val, mesh, mats, targetQuat,
                vx: d.type === "hd" ? 0 : (0.11 + Math.random() * 0.14) * (Math.random() < 0.7 ? 1 : -0.5),
                vy: d.type === "hd" ? 0 : (-0.04 - Math.random() * 0.08),
                vz: d.type === "hd" ? 0 : (-0.12 - Math.random() * 0.11),
                targetX: sx, targetZ: sz, targetY: 0,
                spinAxis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
                spinSpeed: 0.24 + Math.random() * 0.14,
                slamPlayed: false, isLoose: false
            };
        });

        let phase = "toss", phaseStart = performance.now(), rafId = 0, closed = false;
        let finalGroups = null, activeSetIndex = -1, lastSetStepTime = 0, lastClack = 0;

        const tossDur = Math.round(2550 * speed);
        const wdSpinDur = Math.round(1350 * speed);
        const pauseDur = Math.round(450 * speed);
        const perSetDur = Math.round(680 * speed);
        const holdDur = Math.round(2100 * speed);

        const cleanup = (cancelled = false) => {
            if (closed) return;
            closed = true; cancelAnimationFrame(rafId);
            handle.linkedMsgIds.forEach((id) => revealChatMsg(id));
            if (currentInteractiveStage === handle) currentInteractiveStage = null;
            if (cancelled && opts.interactiveWiggle && opts.onCancelWiggle) opts.onCancelWiggle();

            stageEl.classList.add("leaving");
            setTimeout(() => {
                simDice.forEach((d) => d.mats.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }));
                activeFx.forEach((fx) => { if (fx.mesh.geometry !== particleGeo) fx.mesh.geometry?.dispose?.(); fx.mesh.material?.dispose?.(); });
                particleGeo.dispose(); d10Geom.dispose();
                floor.geometry.dispose(); floor.material.dispose();
                renderer.dispose(); try { renderer.forceContextLoss(); } catch (_) {}
                stageEl.remove(); activeStages.delete(handle); updateMultiLayout();
            }, 280);
        };

        stageEl.querySelector('[data-t="close"]').onclick = () => cleanup(true);
        stageEl.querySelector('[data-t="cfg"]').onclick = () => openDiceCustomizerV4();
        stageEl.querySelector('[data-t="mute"]').onclick = function () {
            const c = getCfg(); saveCfg({ muted: !c.muted });
            this.innerHTML = `<i class="fas ${!c.muted ? "fa-volume-mute" : "fa-volume-up"}"></i>`;
        };

        function openWiggleDock() {
            const wds = simDice.filter((d) => d.type === "wd");
            if (!wds.length) return startPause();
            const dock = document.createElement("div");
            dock.className = "mv-wd-dock3";
            dock.innerHTML = `<div class="mv-wd-dock3-hd">✦ WIGGLE DICE — ESCOLHA O VALOR DE CADA CORINGA ✦</div><div class="mv-wd-dock3-grid"></div><button type="button" class="mv-wd-go">✨ CONFIRMAR & GIRAR WIGGLE DICE</button>`;
            const grid = dock.querySelector(".mv-wd-dock3-grid");
            wds.forEach((wd, wi) => {
                const it = document.createElement("div");
                it.className = "mv-wd-item";
                it.innerHTML = `<span style="font-size:10px;color:#fde68a;font-weight:700;">CORINGA #${wi + 1}: <b>${wd.val}</b></span><div class="mv-wd-nums">${Array.from({ length: 10 }, (_, k) => `<button type="button" class="mv-wd-nbtn ${wd.val === k + 1 ? "sel" : ""}" data-n="${k + 1}">${k + 1}</button>`).join("")}</div>`;
                it.onclick = (e) => {
                    const b = e.target.closest(".mv-wd-nbtn"); if (!b) return;
                    wd.val = Number(b.dataset.n);
                    wd.targetQuat = (faceQuats[wd.val] || faceQuats[10]).clone();
                    it.querySelectorAll(".mv-wd-nbtn").forEach((x) => x.classList.toggle("sel", x === b));
                    it.querySelector("b").textContent = String(wd.val);
                };
                grid.appendChild(it);
            });
            dock.querySelector(".mv-wd-go").onclick = () => {
                dock.remove();
                wds.forEach((wd) => { wd.spinSpeed = 0.34; wd.spinAxis = new THREE.Vector3(0.4, 1, 0.3).normalize(); });
                playSound("bounce", { intensity: 1.1 });
                phase = "wd_spin"; phaseStart = performance.now();
                opts.onConfirmWiggle?.(wds.map((w) => w.val), simDice.map((d) => ({ type: d.type, val: d.val })));
            };
            extraSlot.innerHTML = ""; extraSlot.appendChild(dock);
        }

        function startPause() {
            finalGroups = computeOreGroups(simDice);
            phase = "pause"; phaseStart = performance.now();
        }

        function nextSet(now) {
            activeSetIndex++; lastSetStepTime = now;
            if (activeSetIndex >= finalGroups.sets.length) {
                if (finalGroups.sets.length === 0) {
                    playSound("fail");
                    const fp = document.createElement("div"); fp.className = "mv-set-pill fail-pill"; fp.textContent = "FALHA NA AÇÃO — NENHUM CONJUNTO";
                    setsStrip.appendChild(fp);
                }
                const lCnt = finalGroups.loose.length;
                const lGap = Math.max(dieScale * 2.1, Math.min(1.85, 11.5 / Math.max(lCnt, 1)));
                finalGroups.loose.forEach((d, idx) => {
                    d.isLoose = true;
                    d.targetX = (idx - (lCnt - 1) / 2) * lGap;
                    d.targetZ = 2.15; d.targetY = -0.15;
                });
                handle.linkedMsgIds.forEach((id) => revealChatMsg(id));
                phase = "hold"; phaseStart = now;
                return;
            }

            // Espaçamento garantido sem sobreposição (Print 2 corrigido!)
            const totalS = finalGroups.sets.length;
            const set = finalGroups.sets[activeSetIndex];
            const minGap = dieScale * 2.15;
            const groupWidths = finalGroups.sets.map((s) => (s.w - 1) * minGap + dieScale * 2.4);
            const gapBetween = 0.85;
            const totalW = groupWidths.reduce((a, b) => a + b, 0) + (totalS - 1) * gapBetween;
            const fitScale = totalW > 13.4 ? 13.4 / totalW : 1;

            let curX = -(totalW * fitScale) / 2;
            for (let k = 0; k < activeSetIndex; k++) curX += (groupWidths[k] + gapBetween) * fitScale;
            const groupCenterX = curX + (groupWidths[activeSetIndex] * fitScale) / 2;
            const groupZ = finalGroups.loose.length > 0 ? -0.65 : 0.0;
            const intraGap = minGap * fitScale;

            const isCritSet = set.h === 10 && finalGroups.critCount > 0;
            let critMarked = 0;
            set.dice.forEach((d, di) => {
                d.targetX = groupCenterX + (di - (set.w - 1) / 2) * intraGap;
                d.targetZ = groupZ; d.targetY = 0.12;
                if (isCritSet && d.type === "d" && critMarked < finalGroups.normalTens) {
                    critMarked++;
                    d.mats.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); });
                    d.mats = createD10Materials(THREE, faceOrder, dStyle, "d", null, true);
                    d.mesh.material = d.mats;
                    if (isVazioTheme) spawnVoidSoulCollect({ x: d.targetX, y: d.targetY, z: d.targetZ });
                }
            });

            spawnFx(groupCenterX, groupZ, isCritSet ? "#ffffff" : opts.theme.primary, isCritSet ? 5.2 : 2.6, isCritSet ? "shockwave" : null);
            playSound(isCritSet ? "crit" : "set", { step: activeSetIndex });

            const pill = document.createElement("div");
            pill.className = `mv-set-pill ${isCritSet ? "crit-pill" : ""}`;
            pill.textContent = isCritSet ? `✦ ${set.w}x${set.h} — CRÍTICO ${finalGroups.critCount}x! ✦` : `${set.w}x${set.h}`;
            setsStrip.appendChild(pill);

            if (isCritSet) {
                const cfx = dStyle.critEffect || "white_burst";
                if (CUSTOM_CRIT_FX[cfx]) {
                    try { CUSTOM_CRIT_FX[cfx]({ THREE, scene, stageEl, x: groupCenterX, z: groupZ, activeFx }); } catch (_) {}
                } else {
                    stageEl.classList.add(`crit-${cfx}`);
                    const fl = document.createElement("div"); fl.className = `mv-three-flash fl-${cfx}`; stageEl.appendChild(fl);
                    setTimeout(() => fl.remove(), 980);
                    if (cfx === "supernova") spawnFx(groupCenterX, groupZ, "#fde047", 6.2, "sparks");
                }
            }
        }

        function animate(now) {
            if (closed) return;
            const elapsed = now - phaseStart;

            if (phase === "toss") {
                const p = Math.min(1, elapsed / tossDur);
                simDice.forEach((d) => {
                    if (d.type === "hd") {
                        if (p < 0.26) d.mesh.position.y = Math.sin((p / 0.26) * (Math.PI / 2)) * 2.8;
                        else if (p < 0.42) { const f = (p - 0.26) / 0.16; d.mesh.position.y = Math.max(0, 2.8 * (1 - f * f)); }
                        else {
                            d.mesh.position.y = 0;
                            if (!d.slamPlayed) { d.slamPlayed = true; playSound("slam"); spawnFx(d.mesh.position.x, d.mesh.position.z, dStyle.hdColor || "#ef4444", 2.5, "shockwave"); }
                        }
                        d.mesh.quaternion.copy(d.targetQuat);
                    } else if (d.type === "wd" && opts.interactiveWiggle) {
                        d.mesh.position.x += (0 - d.mesh.position.x) * 0.04;
                        d.mesh.position.z += (0.5 - d.mesh.position.z) * 0.04;
                        d.mesh.position.y = 0.75 + Math.sin(now * 0.004 + d.idx) * 0.22;
                        d.mesh.quaternion.slerp(d.targetQuat, 0.12);
                    } else {
                        // Física real com gravidade, quique e paredes
                        d.vy -= 0.026;
                        d.mesh.position.x += d.vx;
                        d.mesh.position.y += d.vy;
                        d.mesh.position.z += d.vz;

                        if (d.mesh.position.y <= 0) {
                            d.mesh.position.y = 0;
                            if (Math.abs(d.vy) > 0.06 && now - lastClack > 55) {
                                lastClack = now;
                                playSound("bounce", { intensity: Math.min(1, Math.abs(d.vy) * 2.8) });
                                spawnFx(d.mesh.position.x, d.mesh.position.z, opts.theme.primary, 1.35);
                            }
                            d.vy = -d.vy * 0.48;
                            if (Math.abs(d.vy) < 0.03) d.vy = 0;
                            d.vx *= 0.88; d.vz *= 0.88;
                        }
                        // Paredes da bandeja
                        if (d.mesh.position.x < -5.8 || d.mesh.position.x > 5.8) {
                            d.vx *= -0.75; d.mesh.position.x = Math.max(-5.8, Math.min(5.8, d.mesh.position.x));
                        }
                        if (d.mesh.position.z < -2.3 || d.mesh.position.z > 2.3) {
                            d.vz *= -0.75; d.mesh.position.z = Math.max(-2.3, Math.min(2.3, d.mesh.position.z));
                        }
if (p < 0.28) {
                            const hSpd = Math.hypot(d.vx, d.vz);
                            const vSpd = Math.abs(d.vy);
                            const step = Math.min(0.34, 0.14 + hSpd * 1.15 + vSpd * 0.95);
                            d.mesh.rotateOnAxis(d.spinAxis, step);
                        } else {
                            // Desaceleração natural guiada por torque enquanto o dado ainda quica e desliza
                            const t = Math.min(1, (p - 0.28) / 0.62);
                            const ease = 1 - Math.pow(1 - t, 3);
                            const hSpd = Math.hypot(d.vx, d.vz);
                            if (t < 0.55) {
                                d.mesh.rotateOnAxis(d.spinAxis, Math.max(0.01, (1 - t * 1.7) * (0.14 + hSpd * 0.6)));
                            }
                            if (p > 0.68) { d.vx *= 0.84; d.vz *= 0.84; }
                            d.mesh.quaternion.slerp(d.targetQuat, 0.04 + ease * 0.28);
                        }
                    }
                });

                // COLISÃO ELÁSTICA REAL ENTRE OS DADOS!
                for (let i = 0; i < simDice.length; i++) {
                    for (let j = i + 1; j < simDice.length; j++) {
                        const a = simDice[i], b = simDice[j];
                        if (a.type === "hd" && b.type === "hd") continue;
                        const dx = b.mesh.position.x - a.mesh.position.x;
                        const dz = b.mesh.position.z - a.mesh.position.z;
                        const dy = b.mesh.position.y - a.mesh.position.y;
                        const dist = Math.hypot(dx, dz, dy) || 0.001;
                        const minD = colRadius * 2.05;
                        if (dist < minD) {
                            const overlap = (minD - dist) * 0.52;
                            const nx = dx / dist, nz = dz / dist;
                            if (a.type !== "hd") { a.mesh.position.x -= nx * overlap; a.mesh.position.z -= nz * overlap; }
                            if (b.type !== "hd") { b.mesh.position.x += nx * overlap; b.mesh.position.z += nz * overlap; }

                            const rvx = b.vx - a.vx, rvz = b.vz - a.vz;
                            const velAlongNormal = rvx * nx + rvz * nz;
                            if (velAlongNormal < 0) {
                                const imp = -0.82 * velAlongNormal;
                                if (a.type !== "hd") { a.vx -= imp * nx; a.vz -= imp * nz; }
                                if (b.type !== "hd") { b.vx += imp * nx; b.vz += imp * nz; }
                                if (now - lastClack > 70) { lastClack = now; playSound("bounce", { intensity: 0.7 }); }
                            }
                        }
                    }
                }

                if (p >= 1) {
                    if (opts.interactiveWiggle && simDice.some((d) => d.type === "wd")) { phase = "wiggle_wait"; phaseStart = now; openWiggleDock(); }
                    else startPause();
                }
            } else if (phase === "wiggle_wait") {
                simDice.forEach((d) => {
                    if (d.type === "wd") { d.mesh.position.y = 0.75 + Math.sin(now * 0.0045 + d.idx) * 0.22; d.mesh.quaternion.slerp(d.targetQuat, 0.14); }
                    else d.mesh.quaternion.slerp(d.targetQuat, 0.22);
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
                if (p >= 1) startPause();
            } else if (phase === "pause") {
                simDice.forEach((d) => d.mesh.quaternion.slerp(d.targetQuat, 0.25));
                if (elapsed >= pauseDur) { phase = "grouping"; phaseStart = now; nextSet(now); }
            } else if (phase === "grouping" || phase === "hold") {
                simDice.forEach((d) => {
                    d.mesh.position.x += (d.targetX - d.mesh.position.x) * 0.13;
                    d.mesh.position.z += (d.targetZ - d.mesh.position.z) * 0.13;
                    d.mesh.position.y += (d.targetY - d.mesh.position.y) * 0.13;
                    if (d.isLoose) d.mesh.scale.lerp(new THREE.Vector3(dieScale * 0.72, dieScale * 0.72, dieScale * 0.72), 0.12);
                    d.mesh.quaternion.slerp(d.targetQuat, 0.22);
                });
                if (phase === "grouping" && now - lastSetStepTime >= perSetDur) nextSet(now);
                if (phase === "hold" && elapsed >= holdDur) cleanup(false);
            }

            // Tema VAZIO: líquido negro subindo em torno dos Hard Dice e dos 10 naturais!
            if (isVazioTheme && activeFx.length < 70 && Math.random() < 0.38) {
                simDice.forEach((d) => {
                    if ((d.type === "hd" || (d.type === "d" && d.val === 10)) && Math.random() < 0.32) {
                        spawnVoidLiquidAround(d);
                    }
                });
            }

            // Atualiza efeitos 3D
            for (let i = activeFx.length - 1; i >= 0; i--) {
                const fx = activeFx[i];
                fx.life -= fx.kind === "soul_collect" ? 0.025 : 0.032;
                if (fx.life <= 0) {
                    scene.remove(fx.mesh);
                    if (fx.mesh.geometry !== particleGeo) fx.mesh.geometry?.dispose?.();
                    fx.mesh.material?.dispose?.();
                    activeFx.splice(i, 1);
                    continue;
                }
                if (fx.kind === "spark" || fx.kind === "void_drop") {
                    fx.mesh.position.x += fx.vx; fx.mesh.position.y += fx.vy; fx.mesh.position.z += fx.vz;
                    if (fx.kind === "spark") fx.vy -= 0.01;
                    fx.mesh.material.opacity = fx.life * 0.9;
                } else if (fx.kind === "soul_collect") {
                    fx.mesh.position.x += (fx.tx - fx.mesh.position.x) * 0.11;
                    fx.mesh.position.y += (fx.ty - fx.mesh.position.y) * 0.11;
                    fx.mesh.position.z += (fx.tz - fx.mesh.position.z) * 0.11;
                    fx.mesh.material.opacity = Math.min(1, fx.life * 1.4);
                } else {
                    const sc = 1 + (1 - fx.life) * (fx.maxScale || 2.5);
                    fx.mesh.scale.set(sc, sc, 1);
                    if (fx.kind === "arcane_ring") fx.mesh.rotation.z += 0.06;
                    fx.mesh.material.opacity = fx.life * 0.85;
                }
            }

            renderer.render(scene, camera);
            rafId = requestAnimationFrame(animate);
        }
        rafId = requestAnimationFrame(animate);
        return handle;
    }

    // ------------------------------------------------------------------------
    // 8. ROLL ENGINE: NOMEAR AÇÃO + NOTA + ZERO FLASH WIGGLE + PRIVACIDADE v13
    // ------------------------------------------------------------------------
    let pendingRollInput = null;
    let lastChatMsgTs = 0;

    function injectRollEngineFields(overlay) {
        if (!overlay) return;
        // Conecta botão 3D ao novo Estúdio v4
        const oldBtn = overlay.querySelector(".mv-re-cfg3-btn");
        if (oldBtn && !oldBtn.dataset.v4) {
            oldBtn.dataset.v4 = "1";
            oldBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openDiceCustomizerV4(); };
        }
        const poolDisp = overlay.querySelector(".pool-display");
        if (!poolDisp || overlay.querySelector(".mv-re-custom-meta")) return;

        const defaultName = overlay.querySelector(".re-header h2")?.textContent?.trim() || "Ação de Sistema";
        const box = document.createElement("div");
        box.className = "mv-re-custom-meta";
        box.innerHTML = `
            <span class="mv-re-meta-lbl">Nome da Ação & Descrição</span>
            <input type="text" id="mv-re-action-name" value="${defaultName.replace(/"/g, "&quot;")}" placeholder="Nome da ação (ex: Corte Sombrio)..." />
            <input type="text" id="mv-re-action-note" placeholder="Texto/descrição opcional embaixo no chat..." />
        `;
        poolDisp.parentElement.insertBefore(box, poolDisp);
    }

    async function sendFallbackOreToChat({ actionName, actionNote, diceList, rollMode, fromInteractive }) {
        const theme = getActiveUserTheme();
        const tColor = theme.primary;
        const { sets, loose, critCount, normalTens } = computeOreGroups(diceList);
        const isCrit = critCount >= 1;
        const validSets = [...sets].sort((a, b) => (b.h - a.h) || (b.w - a.w));

        let html = `
        <div class="ore-chat-card" style="border:2px solid ${tColor};background:#0a0a0f;color:#fff;font-family:monospace;border-radius:8px;overflow:hidden;box-shadow:0 0 10px ${tColor}44;">
            <header style="background:${tColor}22;padding:10px;border-bottom:1px solid ${tColor};">
                <h3 style="margin:0;color:${tColor};text-shadow:0 0 5px ${tColor};text-transform:uppercase;">${actionName}</h3>
                <span style="font-size:10px;color:#aaa;">${game.user?.character?.name || game.user?.name || "Mestre"}</span>
            </header>
            <div style="padding:10px;">
        `;
        if (actionNote) html += `<div class="mv-ore-chat-note">${actionNote.replace(/</g, "&lt;")}</div>`;
        if (isCrit) html += `<div style="color:#fff;font-weight:bold;text-align:center;padding:5px;margin-bottom:5px;background:rgba(255,255,255,0.2);border:1px dashed #fff;">CRÍTICO ${critCount}x!</div>`;
        if (validSets.length > 0) {
            html += `<div style="font-weight:bold;font-size:12px;color:#aaa;margin-bottom:5px;">CONJUNTOS VÁLIDOS (L x A)</div>`;
            validSets.forEach((set) => {
                let blocks = "";
                for (let i = 0; i < set.w; i++) {
                    blocks += (set.h === 10 && isCrit && i < normalTens)
                        ? `<div style="width:15px;height:15px;background:${tColor};border:2px solid #fff;border-radius:2px;box-sizing:border-box;"></div>`
                        : `<div style="width:15px;height:15px;background:${tColor};border-radius:2px;"></div>`;
                }
                html += `<div style="display:flex;align-items:center;margin-bottom:5px;background:#111;padding:5px;border-left:3px solid ${tColor};border-radius:4px;"><span style="font-size:18px;font-weight:bold;color:${tColor};margin-right:10px;">${set.w}x${set.h}</span><div style="display:flex;gap:2px;">${blocks}</div></div>`;
            });
        } else {
            html += `<div style="color:#ff4444;font-weight:bold;text-align:center;padding:10px;border:1px dashed #ff4444;">FALHA NA AÇÃO</div>`;
        }
        if (loose.length > 0) html += `<div style="margin-top:10px;font-size:10px;color:#666;border-top:1px dashed #333;padding-top:5px;">Dados Soltos: ${loose.map((d) => d.val).join(", ")}</div>`;
        html += `</div></div>`;

        const gmIds = ChatMessage.getWhisperRecipients("GM").map((u) => (typeof u === "string" ? u : u.id));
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
                        themeKey: theme.key,
                        fromInteractiveRollerId: fromInteractive ? game.user.id : null
                    }
                }
            }
        };
        if (rollMode === "gmroll") chatData.whisper = gmIds;
        else if (rollMode === "blindroll") { chatData.whisper = gmIds; chatData.blind = true; }
        await ChatMessage.create(chatData);
    }

    function hijackWiggleImmediate(overlay, meta) {
        let frames = 0;
        const probe = () => {
            frames++;
            const wv = overlay.querySelector(".wiggle-view");
            if (!wv) {
                if (frames < 18 && overlay.isConnected) return requestAnimationFrame(probe);
                document.body.classList.remove("mv-v4-hide-wiggle");
                return;
            }
            wv.dataset.mv3dHijack = "1";
            const dieEls = Array.from(wv.querySelectorAll(".dice-grid .die"));
            const wdInputs = [];
            const dice = dieEls.map((el) => {
                if (el.classList.contains("wd-active")) { const inp = el.querySelector("input"); wdInputs.push(inp); return { type: "wd", val: Number(inp?.value) || 10 }; }
                if (el.classList.contains("hd")) return { type: "hd", val: 10 };
                return { type: "d", val: Number(el.textContent?.trim()) || 1 };
            });

            overlay.style.display = "none";
            document.body.classList.remove("mv-v4-hide-wiggle");
            const confirmBtn = wv.querySelector(".execute-btn");

            launchStageRouter({
                actionName: meta.actionName,
                actorName: game.user?.character?.name || game.user?.name || "Agente",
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
                    pendingRollInput = {
                        ...meta,
                        hdCount: finalDiceList.filter((d) => d.type === "hd").length,
                        wdCount: finalDiceList.filter((d) => d.type === "wd").length,
                        exactDice: finalDiceList,
                        skipSelfMsg: true,
                        ts: Date.now()
                    };
                    const cts = Date.now();
                    setTimeout(() => {
                        confirmBtn?.click();
                        setTimeout(() => {
                            if (lastChatMsgTs < cts) {
                                sendFallbackOreToChat({ actionName: meta.actionName, actionNote: meta.actionNote, diceList: finalDiceList, rollMode: meta.rollMode, fromInteractive: true });
                            }
                            overlay.querySelector(".close-btn")?.click();
                        }, 140);
                    }, 30);
                },
                onCancelWiggle: () => {
                    overlay.style.display = "";
                    wv.dataset.mv3dHijack = "0";
                }
            });
        };
        requestAnimationFrame(probe);
    }

    document.addEventListener("click", (e) => {
        const btn = e.target?.closest?.(".roll-engine-overlay .execute-btn");
        if (!btn) return;
        const overlay = btn.closest(".roll-engine-overlay");
        if (!overlay || overlay.querySelector(".wiggle-view") || overlay.querySelector(".done-view")) return;

        const dBase = Number(overlay.querySelector(".pd-item:not(.hd):not(.wd) input")?.value) || 0;
        const hdBase = Number(overlay.querySelector(".pd-item.hd input")?.value) || 0;
        const wdBase = Number(overlay.querySelector(".pd-item.wd input")?.value) || 0;
        const mods = overlay.querySelectorAll(".mods-section:not(.reaction-box) input");
        const reac = overlay.querySelectorAll(".reaction-box input");

        const totalD = Math.max(0, dBase + (Number(reac[0]?.value) || 0) + (Number(mods[0]?.value) || 0) + (Number(mods[1]?.value) || 0) - (Number(mods[2]?.value) || 0));
        const totalHD = hdBase + (Number(reac[1]?.value) || 0);
        const totalWD = wdBase + (Number(reac[2]?.value) || 0);

        const customName = overlay.querySelector("#mv-re-action-name")?.value?.trim();
        const actionName = customName || overlay.querySelector(".re-header h2")?.textContent?.trim() || "ROLAGEM ORE";
        const actionNote = overlay.querySelector("#mv-re-action-note")?.value?.trim() || "";
        const rollMode = overlay.querySelector(".roll-mode-selector select")?.value || "publicroll";

        pendingRollInput = {
            actionName, actionNote, rollMode,
            hdCount: totalHD, wdCount: totalWD,
            exactDice: null, diceStyle: getMyDiceStyle(),
            themeKey: detectActiveThemeKey(game.user),
            skipSelfMsg: false, ts: Date.now()
        };

        const cfg = getCfg();
        if (totalWD > 0 && !cfg.skip3D && (cfg.allowInCombat || !game.combat?.started)) {
            document.body.classList.add("mv-v4-hide-wiggle");
            hijackWiggleImmediate(overlay, pendingRollInput);
        } else if (totalWD === 0) {
            const cts = Date.now();
            setTimeout(() => {
                const stillSetup = Boolean(overlay.isConnected && !overlay.querySelector(".done-view") && !overlay.querySelector(".wiggle-view"));
                if (stillSetup && lastChatMsgTs < cts) {
                    const list = [];
                    for (let i = 0; i < Math.min(totalD, 20); i++) list.push({ type: "d", val: Math.floor(Math.random() * 10) + 1 });
                    for (let i = 0; i < totalHD; i++) list.push({ type: "hd", val: 10 });
                    if (list.length) {
                        sendFallbackOreToChat({ actionName, actionNote, diceList: list, rollMode, fromInteractive: false });
                        overlay.querySelector(".close-btn")?.click();
                    }
                }
            }, 180);
        }
    }, true);

    // ------------------------------------------------------------------------
    // 9. HOOKS DE CHAT: PRIVACIDADE v13 + NOME/NOTA + VITRINE DE MINI-DADOS
    // ------------------------------------------------------------------------
    const _v4PreCreate = (doc) => {
        try {
            let content = String(doc.content || "");
            if (!content.includes("ore-chat-card")) return;
            lastChatMsgTs = Date.now();

            const updates = {};

            // 1. Normaliza whisper para IDs string (corrige privacidade no Foundry v13!)
            if (Array.isArray(doc.whisper) && doc.whisper.length > 0) {
                updates.whisper = doc.whisper.map((u) => (typeof u === "string" ? u : (u?.id || u?._id))).filter(Boolean);
            }

            if (pendingRollInput && Date.now() - pendingRollInput.ts < 35000) {
                const inp = pendingRollInput;

                // Garante privacidade conforme o select do Roll Engine
                if (inp.rollMode === "gmroll" || inp.rollMode === "blindroll") {
                    updates.whisper = ChatMessage.getWhisperRecipients("GM").map((u) => (typeof u === "string" ? u : u.id));
                    if (inp.rollMode === "blindroll") updates.blind = true;
                }

                // Aplica Nome da Ação e Descrição customizados no HTML do card
                const tmp = document.createElement("div");
                tmp.innerHTML = content;
                const h3 = tmp.querySelector(".ore-chat-card header h3");
                if (h3 && inp.actionName) h3.textContent = inp.actionName;
                const body = tmp.querySelector(".ore-chat-card > div");
                if (body && inp.actionNote && !body.querySelector(".mv-ore-chat-note")) {
                    const nd = document.createElement("div");
                    nd.className = "mv-ore-chat-note";
                    nd.textContent = inp.actionNote;
                    body.prepend(nd);
                }
                updates.content = tmp.innerHTML;

                updates[`flags.${NS}.mvOreMeta`] = {
                    hdCount: inp.hdCount || 0,
                    wdCount: inp.wdCount || 0,
                    exactDice: inp.exactDice || null,
                    diceStyle: inp.diceStyle || getMyDiceStyle(),
                    themeKey: inp.themeKey || detectActiveThemeKey(game.user),
                    fromInteractiveRollerId: inp.skipSelfMsg ? game.user.id : null
                };
                pendingRollInput = null;
            } else {
                // Garante que mesmo rolagens diretas (sem passar pelo pendingRollInput) carimbem o tema e estilo 3D do usuário para todos os jogadores
                updates[`flags.${NS}.mvOreMeta`] = {
                    diceStyle: getMyDiceStyle(),
                    themeKey: detectActiveThemeKey(game.user),
                    fromInteractiveRollerId: null
                };
            }

            if (Object.keys(updates).length) doc.updateSource(updates);
        } catch (_) {}
    };
    _v4PreCreate._mvDiceV4 = true;
    Hooks.on("preCreateChatMessage", _v4PreCreate);

    function parseMessageToRoll(message) {
        const html = String(message?.content || "");
        if (!html.includes("ore-chat-card")) return null;
        const tmp = document.createElement("div"); tmp.innerHTML = html;
        const card = tmp.querySelector(".ore-chat-card"); if (!card) return null;

        const actionName = card.querySelector("header h3")?.textContent?.trim() || "ROLAGEM ORE";
        const actorName = card.querySelector("header span")?.textContent?.trim() || message.speaker?.alias || message.author?.name || "Agente";
        const meta = message.flags?.[NS]?.mvOreMeta || null;

        let dice = [];
        if (Array.isArray(meta?.exactDice) && meta.exactDice.length) {
            dice = meta.exactDice.map((d) => ({ type: d.type, val: Number(d.val) }));
        } else {
            const rawVals = [];
            card.querySelectorAll("span").forEach((sp) => {
                const m = (sp.textContent || "").trim().match(/^(\d+)\s*x\s*(\d+)$/i);
                if (m) for (let i = 0; i < Number(m[1]); i++) rawVals.push(Number(m[2]));
            });
            const lm = (card.textContent || "").match(/Dados\s*Soltos:\s*([0-9,\s]+)/i);
            if (lm) lm[1].split(",").forEach((s) => { const n = parseInt(s.trim(), 10); if (n >= 1 && n <= 10) rawVals.push(n); });
            if (!rawVals.length) return null;
            let hdLeft = Number(meta?.hdCount) || 0;
            dice = rawVals.map((v) => (v === 10 && hdLeft-- > 0) ? { type: "hd", val: 10 } : { type: "d", val: v });
        }

        const authorId = message.author?.id || message.user;
        const isMine = authorId === game.user?.id;
        const stamped = message.flags?.[NS]?.mvRollTheme;
        const themeKey = meta?.themeKey || stamped?.key || (isMine ? detectActiveThemeKey(game.user) : "terminal");
        const theme = stamped?.primary ? { ...stamped, key: themeKey } : (isMine ? { ...getActiveUserTheme(), key: themeKey } : {
            key: themeKey, primary: "#00ff41", secondary: "#00bfff", bg: "#070a12",
            fontHead: "'Share Tech Mono', monospace", fontBody: "'Share Tech Mono', monospace", radius: "8px"
        });
        const diceStyle = meta?.diceStyle || (isMine ? getMyDiceStyle() : { preset: "follow_theme", diceColor: theme.primary, numColor: "#ffffff", hdColor: "#b91c1c", wdColor: "#eab308", material: "glossy", fontHead: theme.fontHead });
        return { actionName, actorName, dice, theme, diceStyle, meta };
    }

    // Injeta a Vitrine Visual de Mini-Dados no Card do Chat (Print 3 — 0 KB no banco!)
    function decorateChatCardWithDiceTray(message, el) {
        if (!el || !(el instanceof HTMLElement)) return;
        const card = el.querySelector(".ore-chat-card");
        if (!card || card.querySelector(".mv-chat-dice-tray")) return;

        const parsed = parseMessageToRoll(message);
        if (!parsed) return;
        if (parsed.theme.key === "gameplay") card.classList.add("mv-ore-gameplay");

        const { sets, loose, critCount, normalTens } = computeOreGroups(parsed.dice);
        const orderedSets = [...sets].sort((a, b) => (b.h - a.h) || (b.w - a.w));
        const st = parsed.diceStyle;
        let critMarked = 0;

        const makeChip = (d, isLoose) => {
            const isCrit = !isLoose && critCount > 0 && d.type === "d" && d.val === 10 && critMarked < normalTens;
            if (isCrit) critMarked++;
            const bg = d.type === "hd" ? (st.hdColor || "#b91c1c") : (d.type === "wd" ? (st.wdColor || "#eab308") : (st.diceColor || parsed.theme.primary));
            const numCol = d.type === "wd" ? "#140a00" : (st.numColor || "#ffffff");
            const cls = `mv-chat-die-chip ${d.type === "hd" ? "is-hd" : ""} ${d.type === "wd" ? "is-wd" : ""} ${isCrit ? "is-crit" : ""} ${isLoose ? "is-loose" : ""}`;
            return `<span class="${cls}" style="--chip-bg:${bg};--chip-num:${numCol};" title="${d.type.toUpperCase()}: ${d.val}">${d.val}</span>`;
        };

        const parts = [];
        orderedSets.forEach((s, idx) => {
            if (idx > 0) parts.push(`<span class="mv-chat-die-sep"></span>`);
            s.dice.forEach((d) => parts.push(makeChip(d, false)));
        });
        if (loose.length) {
            if (parts.length) parts.push(`<span class="mv-chat-die-sep"></span>`);
            loose.forEach((d) => parts.push(makeChip(d, true)));
        }

        const tray = document.createElement("div");
        tray.className = "mv-chat-dice-tray";
        tray.innerHTML = parts.join("");
        const body = card.querySelector(":scope > div");
        if (body) body.prepend(tray);
    }

    Hooks.on("renderChatMessageHTML", (msg, html) => {
        if (pendingReveal.has(msg.id)) maskChatEl(html);
        decorateChatCardWithDiceTray(msg, html);
    });
    Hooks.on("renderChatMessage", (msg, html) => {
        const el = html instanceof HTMLElement ? html : html?.[0];
        if (pendingReveal.has(msg.id)) maskChatEl(el);
        decorateChatCardWithDiceTray(msg, el);
    });

    const _v4Create = (message) => {
        try {
            if (message.flags?.[NS]?.mvPartialRoll?.isPartial) return;
            const cfg = getCfg();
            if (cfg.skip3D) return;
            if (!cfg.allowInCombat && game.combat?.started) return;

            // Privacidade estrita (Blind & Whisper normalizados para Foundry v13)
            const authorId = message.author?.id || message.user;
            const whisperIds = (Array.isArray(message.whisper) ? message.whisper : [])
                .map((u) => (typeof u === "string" ? u : (u?.id || u?._id)))
                .filter(Boolean);

            if (message.blind && !game.user.isGM) return;
            if (whisperIds.length > 0 && !whisperIds.includes(game.user.id)) {
                if (!(authorId === game.user.id && !message.blind)) return;
            }

            const parsed = parseMessageToRoll(message);
            if (!parsed) return;

            const isMine = authorId === game.user.id;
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

            launchStageRouter({ ...parsed, msgId: message.id, isMine, interactiveWiggle: false });
        } catch (err) {
            console.warn("Multiversus | Aviso Dados Add-On v4:", err);
        }
    };
    _v4Create._mvDiceV4 = true;
    Hooks.on("createChatMessage", _v4Create);

    // ------------------------------------------------------------------------
    // 10. BOOT + CONEXÃO COM BOTÕES PERMANENTES & API EXTENSÍVEL
    // ------------------------------------------------------------------------
    function syncButtonsAndFields() {
        const chatDiceBtn = document.querySelector(".mv-chat-dice-btn");
        if (chatDiceBtn && !chatDiceBtn.dataset.v4) {
            chatDiceBtn.dataset.v4 = "1";
            chatDiceBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openDiceCustomizerV4(); };
        }
        const overlay = document.querySelector(".roll-engine-overlay");
        if (overlay) injectRollEngineFields(overlay);
    }

    const boot = () => {
        ensureV4CSS();
        detachV35Handlers();
        setTimeout(detachV35Handlers, 600);
        syncButtonsAndFields();
        // Decora cards já existentes no chat
        document.querySelectorAll("li.chat-message[data-message-id]").forEach((li) => {
            const m = game.messages?.get(li.dataset.messageId);
            if (m) decorateChatCardWithDiceTray(m, li);
        });
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);
    setInterval(syncButtonsAndFields, 250);

    // API extensível para futuras animações/presets sem reescrever nada
    window.MVDice3D = {
        ...(window.MVDice3D || {}),
        presets: DICE_PRESETS,
        registerPreset: (key, def) => { DICE_PRESETS[key] = def; },
        registerRollEffect: (key, fn) => { CUSTOM_ROLL_FX[key] = fn; },
        registerCritEffect: (key, fn) => { CUSTOM_CRIT_FX[key] = fn; },
        openCustomizer: openDiceCustomizerV4,
        getCfg,
        saveCfg,
        launchStage: launchStageRouter
    };
    window.openMVDiceCustomizer = openDiceCustomizerV4;

    console.log("Multiversus | 🎲 Dados 3D Add-On v4 (Física + Vazio + Arcade 8-Bit + Privacidade + Vitrine Chat) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 22_dados_3d_addon_v4.js:", err);
    }
}
