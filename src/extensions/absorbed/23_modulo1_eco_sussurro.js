// Absorvido automaticamente de: Multiversus — Módulo 1 (Eco de Crítico/Falha & Sussurro de Presença) (id: 5WxYhnKu0OwDzfQh)
// Grupo: combatImmersion
export function initModulo1EcoSussurro() {
    try {
// ============================================================================
// MULTIVERSUS — MÓDULO 1: ECO DE CRÍTICO/FALHA & SUSSURRO DE PRESENÇA
// • Eco na Tela: Crítico (3x10+) e Falha Crítica (nenhum dado > 5 ou 1D)
//   com flash, shake 0.3s, som e efeito visual exclusivo do tema de quem rolou
// • Sussurro de Presença: Modal de confirmação antes de ativar cena +
//   letreiro cinematográfico adaptado ao tema individual de cada jogador
// Escopo: ALL | Ativo
// ============================================================================
(() => {
    if (window._mvModule1EcoWhisperLoaded) return;
    window._mvModule1EcoWhisperLoaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const AUDIO_MAP_KEY = "sceneAudioMap";
    const WHISPER_CAST_KEY = "mvSceneWhisperCastV1";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    function getMyThemeKey() {
        const saved = game.user?.getFlag?.(NS, "mainUiTheme") || localStorage.getItem("mv_account_theme_v2") || "auto";
        if (saved && saved !== "auto") return saved;
        return document.body?.dataset?.mvTheme || game.user?.character?.flags?.[NS]?.sheetConfig?.theme || "terminal";
    }

    function getRollerThemeKey(msg) {
        const author = msg?.author || game.users?.get(msg?.user);
        const flagTheme = author?.getFlag?.(NS, "mainUiTheme");
        if (flagTheme && flagTheme !== "auto") return flagTheme;
        const actor = msg?.speaker?.actor ? game.actors?.get(msg.speaker.actor) : author?.character;
        return actor?.flags?.[NS]?.sheetConfig?.theme || "terminal";
    }

    const THEME_ECHO_META = {
        gameplay:   { color: "#39ff14", fail: "#ff2a6d", critTxt: "★ CRITICAL HIT! ★",  failTxt: "GAME OVER // FALHA",  style: "arcade" },
        stp:        { color: "#dc2626", fail: "#7f1d1d", critTxt: "🩸 COLHEITA PERFEITA", failTxt: "🩸 SANGUE QUEBRADO", style: "vampire" },
        seis_olhos: { color: "#a855f7", fail: "#ff1e42", critTxt: "◈ VAZIO ROXO ◈",      failTxt: "◈ LIMITE ROMPIDO",   style: "gojo" },
        blue_magic: { color: "#38bdf8", fail: "#6366f1", critTxt: "✦ ARCANO SUPREMO ✦",  failTxt: "✦ FEITIÇO DISSIPADO", style: "arcane" },
        vazio:      { color: "#f8fafc", fail: "#64748b", critTxt: "☾ ECO DO VAZIO ☾",    failTxt: "☾ SILÊNCIO TOTAL",   style: "void" },
        chamas:     { color: "#f97316", fail: "#991b1b", critTxt: "🔥 IGNIÇÃO MÁXIMA",   failTxt: "🔥 CINZAS FRIA",     style: "flame" },
        terminal:   { color: "#00ff41", fail: "#ef4444", critTxt: ">_ OVERCLOCK 3x10+",  failTxt: ">_ SYSTEM FAILURE",  style: "terminal" }
    };

    // ========================================================================
    // 1. CSS GLOBAL (ECO DE CRÍTICO/FALHA + SUSSURRO DE PRESENÇA TEMÁTICO)
    // ========================================================================
    function ensureCSS() {
        if (document.getElementById("mv-mod1-eco-whisper-css")) return;
        const st = document.createElement("style");
        st.id = "mv-mod1-eco-whisper-css";
        st.textContent = `
            /* --- SCREEN SHAKE (0.3s) --- */
            @keyframes mvEcoShake {
                0%   { transform: translate(0, 0); }
                20%  { transform: translate(-5px, 3px); }
                40%  { transform: translate(5px, -3px); }
                60%  { transform: translate(-3px, -2px); }
                80%  { transform: translate(3px, 2px); }
                100% { transform: translate(0, 0); }
            }
            body.mv-eco-shaking #board,
            body.mv-eco-shaking #interface {
                animation: mvEcoShake 0.3s cubic-bezier(0.36, 0.07, 0.19, 0.97) both !important;
            }

            /* --- FLASH DE TELA --- */
            #mv-eco-flash-layer {
                position: fixed; inset: 0; z-index: 2147483630;
                pointer-events: none; display: flex; align-items: center; justify-content: center;
                animation: mvEcoFlashFade 0.85s ease-out forwards;
            }
            @keyframes mvEcoFlashFade {
                0%   { opacity: 0; }
                15%  { opacity: 1; }
                100% { opacity: 0; }
            }
            .mv-eco-banner {
                padding: 10px 26px; border-radius: 6px;
                font-family: var(--mv-ui-fh, monospace); font-weight: 900;
                font-size: clamp(18px, 2.4vw, 30px); letter-spacing: 3px; text-transform: uppercase;
                background: rgba(4, 6, 14, 0.88);
                border: 2px solid var(--eco-c, #38bdf8);
                color: var(--eco-c, #38bdf8);
                text-shadow: 0 0 18px var(--eco-c, #38bdf8);
                box-shadow: 0 0 40px color-mix(in srgb, var(--eco-c, #38bdf8) 55%, transparent);
                animation: mvEcoPop 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
            }
            .mv-eco-banner.style-arcade {
                border-width: 4px; border-radius: 2px;
                box-shadow: 6px 6px 0 #000, 0 0 28px var(--eco-c, #39ff14);
            }
            .mv-eco-banner.style-gojo {
                border-color: #a855f7;
                background: linear-gradient(90deg, rgba(0,212,255,0.22), rgba(168,85,247,0.35), rgba(255,30,66,0.22)), #04030a;
                box-shadow: -12px 0 32px #00d4ff, 12px 0 32px #ff1e42;
                color: #ffffff;
            }
            @keyframes mvEcoPop {
                0%   { transform: scale(0.72); opacity: 0; }
                20%  { transform: scale(1.06); opacity: 1; }
                80%  { transform: scale(1); opacity: 1; }
                100% { transform: scale(1.12); opacity: 0; }
            }

            /* --- SELO NO CARD DO CHAT --- */
            .mv-chat-eco-badge {
                display: flex; align-items: center; justify-content: center; gap: 6px;
                margin: 6px 0 2px; padding: 4px 8px; border-radius: 4px;
                font-family: var(--mv-ui-fh, monospace); font-size: 10.5px; font-weight: 900;
                letter-spacing: 1.4px; text-transform: uppercase;
                background: color-mix(in srgb, var(--eco-c, #38bdf8) 16%, #05070e);
                border: 1px solid var(--eco-c, #38bdf8);
                color: var(--eco-c, #38bdf8);
                text-shadow: 0 0 8px var(--eco-c, #38bdf8);
            }
            .mv-chat-eco-badge.style-arcade {
                border-width: 2px; border-radius: 2px; box-shadow: 3px 3px 0 #000;
            }
            .mv-chat-eco-badge.style-gojo {
                background: linear-gradient(90deg, rgba(0,212,255,0.2), rgba(168,85,247,0.28), rgba(255,30,66,0.2));
                color: #f5d0fe; border-color: #a855f7;
            }

            /* --- SUSSURRO DE PRESENÇA (DARK SOULS / HOLLOW KNIGHT TEMÁTICO) --- */
            #mv-scene-whisper-overlay {
                position: fixed; top: 8vh; left: 50%; transform: translateX(-50%);
                z-index: 2147483635; pointer-events: none;
                width: min(680px, 88vw); text-align: center;
                padding: 18px 28px 20px;
                background: linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--mv-ui-bg, #05070e) 90%, #000) 18%, color-mix(in srgb, var(--mv-ui-bg, #05070e) 90%, #000) 82%, transparent 100%);
                animation: mvWhisperLife var(--wh-dur, 4.2s) ease-in-out forwards;
            }
            @keyframes mvWhisperLife {
                0%   { opacity: 0; transform: translate(-50%, -14px) scale(0.96); }
                14%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
                84%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
                100% { opacity: 0; transform: translate(-50%, -8px) scale(1.02); }
            }
            .mv-wh-line {
                height: 2px; width: 78%; margin: 0 auto 10px;
                background: linear-gradient(90deg, transparent, var(--mv-ui-p, #38bdf8), transparent);
                box-shadow: 0 0 12px var(--mv-ui-p, #38bdf8);
            }
            .mv-wh-line.bottom { margin: 10px auto 0; width: 58%; opacity: 0.75; }
            .mv-wh-sub {
                font-family: var(--mv-ui-fb, sans-serif); font-size: 11px; font-weight: 700;
                letter-spacing: 3.5px; text-transform: uppercase;
                color: var(--mv-ui-p, #38bdf8); opacity: 0.92; margin-bottom: 4px;
            }
            .mv-wh-title {
                font-family: var(--mv-ui-fh, 'Cinzel', serif);
                font-size: clamp(22px, 3.2vw, 36px); font-weight: 900;
                letter-spacing: 4px; text-transform: uppercase;
                color: var(--mv-ui-text, #f8fafc);
                text-shadow: 0 2px 18px rgba(0,0,0,0.95), 0 0 22px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 55%, transparent);
                line-height: 1.15;
            }
            .mv-wh-quote {
                margin-top: 8px; font-family: var(--mv-ui-fb, serif);
                font-size: 13px; font-style: italic; color: #cbd5e1;
                text-shadow: 0 2px 8px #000; letter-spacing: 0.6px;
            }
            /* Adaptações especiais por tema no Sussurro */
            body[data-mv-theme="gameplay"] #mv-scene-whisper-overlay {
                border-top: 3px solid #39ff14; border-bottom: 3px solid #39ff14;
                background: rgba(4, 8, 12, 0.94); box-shadow: 0 6px 0 #000;
            }
            body[data-mv-theme="seis_olhos"] .mv-wh-line {
                background: linear-gradient(90deg, transparent, #00d4ff, #a855f7, #ff1e42, transparent);
            }
            body[data-mv-theme="stp"] .mv-wh-title {
                text-shadow: 0 2px 18px #000, 0 0 24px rgba(220, 38, 38, 0.75);
            }

            /* --- MODAL DE TRANSIÇÃO DO GM --- */
            #mv-whisper-gm-modal {
                position: fixed; inset: 0; z-index: 2147483640;
                background: rgba(2, 4, 10, 0.82); backdrop-filter: blur(5px);
                display: flex; align-items: center; justify-content: center; padding: 16px;
                font-family: var(--mv-ui-fb, monospace);
            }
            .mv-wh-card {
                width: min(490px, 94vw);
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg, #070a12) 96%, #000) 0%, #03050a 100%);
                border: 2px solid var(--mv-ui-p, #38bdf8); border-radius: var(--mv-ui-rad, 10px);
                padding: 16px 18px; color: #f1f5f9; display: flex; flex-direction: column; gap: 10px;
                box-shadow: 0 24px 70px #000, 0 0 28px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 32%, transparent);
            }
            .mv-wh-card input, .mv-wh-card textarea {
                width: 100%; box-sizing: border-box; background: #04070e; color: #f8fafc;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 48%, #334155);
                border-radius: 5px; padding: 7px 9px; font-size: 12px; font-family: inherit;
            }
            .mv-wh-card label { font-size: 10px; font-weight: 800; color: var(--mv-ui-p, #38bdf8); letter-spacing: 0.8px; text-transform: uppercase; }
            .mv-wh-btn {
                padding: 8px 12px; border-radius: 5px; cursor: pointer; font-weight: 800; font-size: 11px;
                font-family: var(--mv-ui-fh, monospace); border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 55%, #334155);
                background: rgba(255,255,255,0.06); color: #f8fafc; transition: 0.14s;
            }
            .mv-wh-btn.primary { background: var(--mv-ui-p, #38bdf8); color: #05070e; border-color: var(--mv-ui-p, #38bdf8); }
            .mv-wh-btn:hover { filter: brightness(1.15); }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 2. SOM DE IMPACTO SUTIL (WEB AUDIO — SEM ARQUIVOS EXTERNOS)
    // ========================================================================
    let audioCtx = null;
    function playEchoSound(isCrit, style) {
        try {
            const cfg = window.MVDice3D?.getCfg?.() || {};
            if (cfg.muted) return;
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
            const now = audioCtx.currentTime;

            if (style === "arcade") {
                const freqs = isCrit ? [523.25, 659.25, 783.99, 1046.5] : [260, 195, 130];
                freqs.forEach((f, i) => {
                    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
                    o.type = "square";
                    o.frequency.setValueAtTime(f, now + i * 0.055);
                    g.gain.setValueAtTime(0.055, now + i * 0.055);
                    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.14);
                    o.connect(g); g.connect(audioCtx.destination);
                    o.start(now + i * 0.055); o.stop(now + i * 0.055 + 0.16);
                });
                return;
            }

            // Impacto cinematográfico grave + brilho agudo no crítico
            const o = audioCtx.createOscillator(), g = audioCtx.createGain();
            o.type = isCrit ? "triangle" : "sawtooth";
            o.frequency.setValueAtTime(isCrit ? 180 : 115, now);
            o.frequency.exponentialRampToValueAtTime(isCrit ? 52 : 34, now + 0.34);
            g.gain.setValueAtTime(0.12, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            o.connect(g); g.connect(audioCtx.destination);
            o.start(now); o.stop(now + 0.4);
        } catch (_) {}
    }

    // ========================================================================
    // 3. ECO DE CRÍTICO (3x10+) & FALHA CRÍTICA (TODOS <= 5 OU 1D)
    // ========================================================================
    function extractDiceFromMessage(msg) {
        const vals = [];

        // 1) Rolls nativos do Foundry
        (msg.rolls || []).forEach((r) => {
            (r.dice || []).forEach((d) => {
                (d.results || []).forEach((res) => {
                    if (res.active !== false && Number.isFinite(res.result)) vals.push(Number(res.result));
                });
            });
        });
        if (vals.length) return vals;

        // 2) Flags de rolagem parcial (se houver)
        const pr = msg.flags?.[NS]?.mvPartialRoll;
        if (pr && (Array.isArray(pr.sets) || Array.isArray(pr.loose))) {
            (pr.sets || []).forEach((s) => { for (let i = 0; i < (s.w || 0); i++) vals.push(Number(s.h)); });
            (pr.loose || []).forEach((v) => { if (Number.isFinite(Number(v))) vals.push(Number(v)); });
            if (vals.length) return vals;
        }

        // 3) Leitura do HTML do card ORE (Conjuntos "3x10" + "Dados Soltos: 2, 5, 9")
        if (msg.content) {
            const tmp = document.createElement("div");
            tmp.innerHTML = msg.content;
            const text = (tmp.textContent || "").replace(/\s+/g, " ");

            // Conjuntos no formato NxM (ex: 3x10, 2x4)
            for (const m of text.matchAll(/(\d+)\s*[xX×]\s*(10|[1-9])\b/g)) {
                const w = Number(m[1]), h = Number(m[2]);
                if (w >= 2 && w <= 20) {
                    for (let i = 0; i < w; i++) vals.push(h);
                }
            }

            // Linha "Dados Soltos: 2, 5, 9" ou "Soltos: 3, 6"
            const looseMatch = text.match(/(?:Dados\s*)?Soltos\s*:\s*([0-9,\s]+)/i);
            if (looseMatch && looseMatch[1]) {
                for (const nStr of looseMatch[1].matchAll(/\b(10|[1-9])\b/g)) {
                    vals.push(Number(nStr[1]));
                }
            }
        }
        return vals;
    }

    function evaluateRollEcho(vals) {
        if (!vals.length) return null;
        // 1 Dado -> sempre Falha Crítica
        if (vals.length === 1) return { kind: "fail", reason: "1D" };
        // Crítico: 3x10+
        const tens = vals.filter((v) => v >= 10).length;
        if (tens >= 3) return { kind: "crit", reason: `${tens}x10` };
        // Falha Crítica: nenhum dado > 5
        if (vals.every((v) => v <= 5)) return { kind: "fail", reason: "≤5" };
        return null;
    }

    function triggerScreenEcho(kind, themeKey, reason) {
        ensureCSS();
        const meta = THEME_ECHO_META[themeKey] || THEME_ECHO_META.terminal;
        const color = kind === "crit" ? meta.color : meta.fail;
        const label = kind === "crit"
            ? `${meta.critTxt}${reason ? ` (${reason})` : ""}`
            : (reason === "1D" ? `${meta.failTxt} (1D)` : meta.failTxt);

        document.body.classList.remove("mv-eco-shaking");
        void document.body.offsetWidth;
        document.body.classList.add("mv-eco-shaking");
        setTimeout(() => document.body.classList.remove("mv-eco-shaking"), 340);

        document.getElementById("mv-eco-flash-layer")?.remove();
        const fl = document.createElement("div");
        fl.id = "mv-eco-flash-layer";
        fl.style.background = `radial-gradient(circle at center, transparent 35%, color-mix(in srgb, ${color} 32%, transparent) 100%)`;
        fl.innerHTML = `<div class="mv-eco-banner style-${meta.style}" style="--eco-c:${color};">${esc(label)}</div>`;
        document.body.appendChild(fl);
        setTimeout(() => fl.remove(), 900);

        playEchoSound(kind === "crit", meta.style);
    }

    const echoedMsgIds = new Set();
    Hooks.on("createChatMessage", (msg) => {
        if (!msg?.id || echoedMsgIds.has(msg.id)) return;
        // Não dispara eco em rolagem parcial oculta do mestre para jogadores
        if (msg.flags?.[NS]?.mvPartialRoll?.isPartial && !game.user?.isGM) return;

        const vals = extractDiceFromMessage(msg);
        const res = evaluateRollEcho(vals);
        if (!res) return;

        echoedMsgIds.add(msg.id);
        const themeKey = getRollerThemeKey(msg);
        // Pequeno atraso no 1D para dar a sensação do dado tentando girar e falhando
        const delay = res.reason === "1D" ? 450 : 120;
        setTimeout(() => triggerScreenEcho(res.kind, themeKey, res.reason), delay);
    });

    function decorateChatMessageWithEcho(msg, el) {
        if (!el || !(el instanceof HTMLElement) || el.dataset.mvEcoDecorated === "1") return;
        if (msg.flags?.[NS]?.mvPartialRoll?.isPartial && !game.user?.isGM) return;
        const vals = extractDiceFromMessage(msg);
        const res = evaluateRollEcho(vals);
        if (!res) return;

        el.dataset.mvEcoDecorated = "1";
        const themeKey = getRollerThemeKey(msg);
        const meta = THEME_ECHO_META[themeKey] || THEME_ECHO_META.terminal;
        const color = res.kind === "crit" ? meta.color : meta.fail;
        const label = res.kind === "crit" ? `${meta.critTxt} (${res.reason})` : `${meta.failTxt} (${res.reason})`;

        const content = el.querySelector(".message-content");
        if (content) {
            const badge = document.createElement("div");
            badge.className = `mv-chat-eco-badge style-${meta.style}`;
            badge.style.setProperty("--eco-c", color);
            badge.textContent = label;
            content.appendChild(badge);
        }
    }
    Hooks.on("renderChatMessageHTML", (m, h) => decorateChatMessageWithEcho(m, h));
    Hooks.on("renderChatMessage", (m, h) => decorateChatMessageWithEcho(m, h instanceof HTMLElement ? h : h?.[0]));

    // ========================================================================
    // 4. SUSSURRO DE PRESENÇA (CARTÃO DE CENA + MODAL DO GM ANTES DE ATIVAR)
    // ========================================================================
    function registerWhisperSetting() {
        if (game.settings.settings.has(`${NS}.${WHISPER_CAST_KEY}`)) return;
        game.settings.register(NS, WHISPER_CAST_KEY, {
            name: "Sussurro de Presença Cast",
            scope: "world",
            config: false,
            type: Object,
            default: {},
            onChange: (val) => {
                if (val?.id && Date.now() - (val.ts || 0) < 15000) {
                    showSceneWhisperBanner(val);
                }
            }
        });
    }

    function showSceneWhisperBanner(data) {
        ensureCSS();
        document.getElementById("mv-scene-whisper-overlay")?.remove();
        const durSec = Math.max(2, Math.min(10, Number(data.duration) || 4.2));

        const ov = document.createElement("div");
        ov.id = "mv-scene-whisper-overlay";
        ov.style.setProperty("--wh-dur", `${durSec}s`);
        ov.innerHTML = `
            <div class="mv-wh-line"></div>
            ${data.subtitle ? `<div class="mv-wh-sub">${esc(data.subtitle)}</div>` : ""}
            <div class="mv-wh-title">${esc(data.title || "LOCAL DESCONHECIDO")}</div>
            ${data.quote ? `<div class="mv-wh-quote">${esc(data.quote)}</div>` : ""}
            <div class="mv-wh-line bottom"></div>
        `;
        document.body.appendChild(ov);
        setTimeout(() => ov.remove(), durSec * 1000 + 250);
    }

    function resolveSceneAtlasMetadata(scene) {
        const sceneName = scene?.name || "Nova Cena";
        const t = norm(sceneName);
        const atlas = game.settings.get(NS, ATLAS_KEY) || {};
        const locs = atlas.locations || atlas.pins || atlas.places || [];
        const matchLoc = locs.find((l) => norm(l?.name) === t || t.includes(norm(l?.name)) || norm(l?.name).includes(t));

        let subtitle = "";
        if (matchLoc) {
            const parts = [matchLoc.region || matchLoc.parentName, matchLoc.factionName || matchLoc.faction].filter(Boolean);
            subtitle = parts.join(" — ");
        } else if (scene?.folder?.name) {
            subtitle = scene.folder.name;
        }

        let audioInfo = "";
        try {
            const audioMap = game.settings.get(NS, AUDIO_MAP_KEY) || {};
            const entry = audioMap[scene?.id] || audioMap[sceneName];
            if (entry) audioInfo = typeof entry === "string" ? entry : (entry.name || entry.track || "Trilha vinculada");
        } catch (_) {}

        return { title: sceneName, subtitle, audioInfo };
    }

    function openSceneTransitionModal(scene, origActivate) {
        ensureCSS();
        document.getElementById("mv-whisper-gm-modal")?.remove();
        const meta = resolveSceneAtlasMetadata(scene);

        const ov = document.createElement("div");
        ov.id = "mv-whisper-gm-modal";
        ov.innerHTML = `
            <div class="mv-wh-card">
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:8px;">
                    <strong style="color:var(--mv-ui-p,#38bdf8);font-size:13px;"><i class="fas fa-film"></i> SUSSURRO DE PRESENÇA — ATIVAR CENA</strong>
                    <button type="button" class="mv-wh-btn" id="wh-cancel" style="padding:3px 8px;">✕</button>
                </div>

                <div>
                    <label>Título exibido na tela</label>
                    <input type="text" id="wh-title" value="${esc(meta.title)}" />
                </div>
                <div>
                    <label>Região / Facção (Subtítulo superior)</label>
                    <input type="text" id="wh-sub" value="${esc(meta.subtitle)}" placeholder="Ex: Fissura NE-1 — Domínio da Ruína" />
                </div>
                <div>
                    <label>Frase / Descrição de RP embaixo (Opcional)</label>
                    <textarea id="wh-quote" rows="2" placeholder="Ex: O ar fica pesado enquanto os sinos distantes ecoam..."></textarea>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <label style="margin:0;">Duração (s):</label>
                        <input type="number" id="wh-dur" value="4.5" min="2" max="10" step="0.5" style="width:68px;" />
                    </div>
                    ${meta.audioInfo ? `<small style="color:#94a3b8;font-size:10px;">🎵 ${esc(meta.audioInfo)}</small>` : ""}
                </div>

                <div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px;flex-wrap:wrap;">
                    <button type="button" class="mv-wh-btn" id="wh-instant">⚡ Ativar Sem Transição</button>
                    <button type="button" class="mv-wh-btn primary" id="wh-go">🎬 Ativar com Transição</button>
                </div>
            </div>
        `;

        ov.querySelector("#wh-cancel").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        ov.querySelector("#wh-instant").onclick = async () => {
            ov.remove();
            await origActivate.call(scene);
        };

        ov.querySelector("#wh-go").onclick = async () => {
            const payload = {
                id: `wh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                ts: Date.now(),
                title: ov.querySelector("#wh-title").value.trim() || scene.name,
                subtitle: ov.querySelector("#wh-sub").value.trim(),
                quote: ov.querySelector("#wh-quote").value.trim(),
                duration: Number(ov.querySelector("#wh-dur").value) || 4.5
            };
            ov.remove();
            await origActivate.call(scene);
            setTimeout(() => {
                game.settings.set(NS, WHISPER_CAST_KEY, payload);
            }, 350);
        };

        document.body.appendChild(ov);
    }

    function patchSceneActivate() {
        if (!game.user?.isGM || Scene.prototype._mvWhisperPatched) return;
        Scene.prototype._mvWhisperPatched = true;
        const origActivate = Scene.prototype.activate;

        Scene.prototype.activate = function (...args) {
            // Se a cena já está ativa, não abre modal
            if (this.active) return origActivate.apply(this, args);
            openSceneTransitionModal(this, origActivate);
            return this;
        };
    }

    const boot = () => {
        ensureCSS();
        registerWhisperSetting();
        patchSceneActivate();
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    window.MVModule1 = { testWhisper: showSceneWhisperBanner, testEcho: triggerScreenEcho };
    console.log("Multiversus | ⚡ Módulo 1 (Eco de Crítico/Falha Temático & Sussurro de Presença) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 23_modulo1_eco_sussurro.js:", err);
    }
}
