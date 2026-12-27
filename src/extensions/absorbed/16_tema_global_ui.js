// Absorvido automaticamente de: Multiversus — Tema Global (Chat, Rolagens & Boot) (id: WH5oqfTDC9TpsVQt)
// Grupo: chatGlobalUI
export function initTemaGlobalUI() {
    try {
// ============================================================================
// MULTIVERSUS — TEMA GLOBAL v3
// Chat + Rolagens ORE + Roll Engine + Menu Principal + Loja + Combate HUD + Fix Perfil
// Foundry v13 | Zero Loop | Zero Canvas | Leve
// ============================================================================
(() => {
    if (window._mvGlobalUiThemeV3Loaded) return;
    window._mvGlobalUiThemeV3Loaded = true;

    const NS = "multiversus-rpg";
    const LS_THEME_KEY = "mv_account_theme_v2";
    const LS_SKIP_KEY = "mv_skip_opening_v1";
    const LS_LITE_KEY = "mv_ui_lite_mode_v1";

    // ========================================================================
    // 1. PALETAS DOS 12 TEMAS
    // ========================================================================
    const THEME_PROFILES = {
        terminal: {
            label: "TERMINAL_OS", icon: "fa-terminal",
            primary: "#00ff41", secondary: "#00bfff", bg: "#040806",
            bgGrad: "radial-gradient(circle at center, #082012 0%, #020503 85%)",
            panel: "rgba(6, 16, 10, 0.72)", text: "#e2ffe8",
            fontHead: "'Share Tech Mono', monospace", fontBody: "'Share Tech Mono', monospace",
            radius: "6px", borderW: "2px"
        },
        chamas: {
            label: "PROTOCOLO_INFERNO", icon: "fa-fire-alt",
            primary: "#ff5a1f", secondary: "#ffcc00", bg: "#0d0401",
            bgGrad: "radial-gradient(circle at center, #2b0d03 0%, #080200 85%)",
            panel: "rgba(22, 8, 3, 0.74)", text: "#ffe4d1",
            fontHead: "'Syncopate', sans-serif", fontBody: "'Share Tech Mono', monospace",
            radius: "6px", borderW: "2px"
        },
        blue_magic: {
            label: "BLUE_MAGIC", icon: "fa-hat-wizard",
            primary: "#00e5ff", secondary: "#3b82f6", bg: "#020817",
            bgGrad: "radial-gradient(circle at center, #061c3d 0%, #01040c 85%)",
            panel: "rgba(5, 16, 36, 0.74)", text: "#d8f8ff",
            fontHead: "'Cinzel', serif", fontBody: "'Share Tech Mono', monospace",
            radius: "8px", borderW: "1.5px"
        },
        lobby: {
            label: "LOBBY_TECH", icon: "fa-microchip",
            primary: "#00f3ff", secondary: "#9d4edd", bg: "#06060d",
            bgGrad: "radial-gradient(circle at center, #120c2b 0%, #030308 85%)",
            panel: "rgba(10, 12, 26, 0.74)", text: "#dcfaff",
            fontHead: "'Rajdhani', sans-serif", fontBody: "'Share Tech Mono', monospace",
            radius: "4px", borderW: "1.5px"
        },
        antimatter: {
            label: "ANTI-MATÉRIA", icon: "fa-atom",
            primary: "#c026d3", secondary: "#7c3aed", bg: "#06020a",
            bgGrad: "radial-gradient(circle at center, #260636 0%, #030105 85%)",
            panel: "rgba(18, 6, 28, 0.76)", text: "#f3e8ff",
            fontHead: "'Orbitron', sans-serif", fontBody: "'Share Tech Mono', monospace",
            radius: "8px", borderW: "1.5px"
        },
        heroking: {
            label: "HERO KING", icon: "fa-crown",
            primary: "#fbbf24", secondary: "#ef4444", bg: "#0d0303",
            bgGrad: "radial-gradient(circle at center, #2b1305 0%, #090202 85%)",
            panel: "rgba(24, 9, 6, 0.76)", text: "#fef3c7",
            fontHead: "'Cinzel', serif", fontBody: "'Rajdhani', sans-serif",
            radius: "4px", borderW: "2px"
        },
        novoimortal: {
            label: "O NOVO IMORTAL", icon: "fa-dragon",
            primary: "#00d4ff", secondary: "#ff4d2e", bg: "#03070d",
            bgGrad: "radial-gradient(circle at center, #081e30 0%, #020408 85%)",
            panel: "rgba(8, 16, 26, 0.74)", text: "#f0f9ff",
            fontHead: "'Cinzel', serif", fontBody: "'Rajdhani', sans-serif",
            radius: "6px", borderW: "1.5px"
        },
        stp: {
            label: "Só o Tempo Dirá", icon: "fa-wine-glass-alt",
            primary: "#dc143c", secondary: "#d4af37", bg: "#090103",
            bgGrad: "radial-gradient(circle at center, #2b040c 0%, #050001 85%)",
            panel: "rgba(22, 4, 9, 0.76)", text: "#f3e2e5",
            fontHead: "'Cinzel', Georgia, serif", fontBody: "'Cormorant Garamond', Georgia, serif",
            radius: "6px", borderW: "2px"
        },
        hueco_mundo: {
            label: "Hollow", icon: "fa-skull",
            primary: "#f8fafc", secondary: "#9333ea", bg: "#05040a",
            bgGrad: "radial-gradient(circle at center, #1d0c2e 0%, #030206 85%)",
            panel: "rgba(14, 10, 24, 0.76)", text: "#f1f5f9",
            fontHead: "'Syncopate', sans-serif", fontBody: "'Share Tech Mono', monospace",
            radius: "3px", borderW: "2px"
        },
        seis_olhos: {
            label: "Infinito", icon: "fa-eye",
            primary: "#00d4ff", secondary: "#ff1e42", bg: "#04040b",
            bgGrad: "radial-gradient(circle at 35% 35%, rgba(0,212,255,0.18) 0%, transparent 50%), radial-gradient(circle at 70% 65%, rgba(255,30,66,0.16) 0%, transparent 50%), #04040b",
            panel: "rgba(8, 10, 24, 0.74)", text: "#f0f9ff",
            fontHead: "'Orbitron', sans-serif", fontBody: "'Share Tech Mono', monospace",
            radius: "6px", borderW: "2px"
        },
        gameplay: {
            label: "ARCADE", icon: "fa-gamepad",
            primary: "#39ff14", secondary: "#facc15", bg: "#101522",
            bgGrad: "radial-gradient(circle at center, #1b2542 0%, #090c14 85%)",
            panel: "rgba(20, 26, 43, 0.78)", text: "#f8fafc",
            fontHead: "'Press Start 2P', monospace", fontBody: "'VT323', monospace",
            radius: "2px", borderW: "3px"
        },
        vazio: {
            label: "Vazio", icon: "fa-ghost",
            primary: "#f1f5f9", secondary: "#8ea4c8", bg: "#06070c",
            bgGrad: "radial-gradient(circle at 50% 20%, rgba(241,245,249,0.12) 0%, transparent 45%), radial-gradient(circle at center, #101422 0%, #020305 85%)",
            panel: "rgba(11, 14, 22, 0.78)", text: "#e2e8f0",
            fontHead: "'Cinzel', Georgia, serif", fontBody: "'Cormorant Garamond', Georgia, serif",
            radius: "4px", borderW: "1.5px"
        }
    };

    const TIER_RANK = { cobre: 0, prata: 1, ouro: 2, diamante: 3, gambiarrite: 4, exclusivo: 99, none: 99 };

    function getAllThemesCatalog() {
        const catalog = {};
        for (const [k, v] of Object.entries(THEME_PROFILES)) {
            catalog[k] = { key: k, minPassTier: "cobre", allowedUsers: [], hideWhenLocked: false, ...v };
        }
        // 1. Aplica Temas de Ficha customizados como fallback compatível
        try {
            const custom = game.settings.get(NS, "customSheetThemes") || {};
            for (const [k, raw] of Object.entries(custom)) {
                if (!raw || typeof raw !== "object" || raw._deleted) continue;
                const preset = THEME_PROFILES[k];
                const vars = raw.vars || {};
                const p = preset?.primary || vars["--c-primary"] || "#00ff41";
                const bg = preset?.bg || vars["--c-bg"] || "#06080f";
                catalog[k] = {
                    key: k,
                    label: raw.label || preset?.label || k.toUpperCase(),
                    icon: raw.icon || preset?.icon || "fa-palette",
                    primary: p,
                    secondary: preset?.secondary || vars["--c-secondary"] || p,
                    bg,
                    bgGrad: preset?.bgGrad || `radial-gradient(circle at center, ${bg} 0%, #020305 90%)`,
                    panel: preset?.panel || "rgba(10, 14, 22, 0.75)",
                    text: preset?.text || vars["--c-text"] || "#f1f5f9",
                    fontHead: preset?.fontHead || vars["--font-head"] || "'Share Tech Mono', monospace",
                    fontBody: preset?.fontBody || vars["--font-body"] || "'Share Tech Mono', monospace",
                    radius: preset?.radius || "6px",
                    borderW: preset?.borderW || "2px",
                    minPassTier: raw.minPassTier || "cobre",
                    allowedUsers: Array.isArray(raw.allowedUsers) ? raw.allowedUsers : [],
                    hideWhenLocked: Boolean(raw.hideWhenLocked)
                };
            }
        } catch (_) {}
        // 2. Aplica Temas Gerais de Interface criados/editados no Theme Studio (prioridade máxima!)
        try {
            const customGlobal = game.settings.get(NS, "customGlobalUiThemes") || {};
            for (const [k, raw] of Object.entries(customGlobal)) {
                if (!raw || typeof raw !== "object" || raw._deleted) continue;
                const base = catalog[k] || THEME_PROFILES[k] || {};
                const p = raw.primary || base.primary || "#00ff41";
                const bg = raw.bg || base.bg || "#06080f";
                catalog[k] = {
                    ...base,
                    key: k,
                    label: raw.label || base.label || k.toUpperCase(),
                    icon: raw.icon || base.icon || "fa-palette",
                    primary: p,
                    secondary: raw.secondary || base.secondary || p,
                    bg,
                    bgGrad: raw.bgGrad || base.bgGrad || `radial-gradient(circle at center, ${bg} 0%, #020305 90%)`,
                    panel: raw.panel || base.panel || "rgba(10, 14, 22, 0.78)",
                    text: raw.text || base.text || "#f1f5f9",
                    fontHead: raw.fontHead || base.fontHead || "'Share Tech Mono', monospace",
                    fontBody: raw.fontBody || base.fontBody || "'Share Tech Mono', monospace",
                    radius: raw.radius || base.radius || "6px",
                    borderW: raw.borderW || base.borderW || "2px",
                    minPassTier: raw.minPassTier || base.minPassTier || "cobre",
                    allowedUsers: Array.isArray(raw.allowedUsers) ? raw.allowedUsers : (base.allowedUsers || []),
                    hideWhenLocked: Boolean(raw.hideWhenLocked),
                    extraCSS: raw.extraCSS || ""
                };
            }
        } catch (_) {}
        return catalog;
    }

    function getUserPassRank(user) {
        if (!user) return 0;
        if (user.isGM) return 999;
        try {
            const bpUsers = game.settings.get(NS, "battlePassUsers") || {};
            const entry = bpUsers[user.id];
            const tierId = String(entry?.tier || entry?.passTier || "cobre").toLowerCase();
            return TIER_RANK[tierId] ?? 0;
        } catch (_) {
            return 0;
        }
    }

    function userOwnsThemeInStash(themeKey, themeLabel, user = game.user) {
        if (!user) return false;
        try {
            const pData = user.getFlag?.(NS, "playerData") || { items: [] };
            const items = Array.isArray(pData.items) ? pData.items : [];
            const k = String(themeKey || "").toLowerCase().trim();
            const lbl = String(themeLabel || "").toLowerCase().trim();
            return items.some((it) => {
                if (!it) return false;
                const tag = String(it.systemTag || it.type || it.system?.category || "").toLowerCase();
                if (!tag.includes("tema")) return false;
                const itKey = String(it.themeKey || it.system?.themeKey || "").toLowerCase().trim();
                const itName = String(it.name || "").toLowerCase().trim();
                if (itKey && itKey === k) return true;
                if (k && itName.includes(k)) return true;
                if (lbl && itName.includes(lbl)) return true;
                return false;
            });
        } catch (_) {
            return false;
        }
    }

    function canUserUseTheme(theme, user = game.user) {
        if (!theme || !user) return false;
        if (user.isGM) return true;
        if (Array.isArray(theme.allowedUsers) && theme.allowedUsers.includes(user.id)) return true;
        if (userOwnsThemeInStash(theme.key, theme.label, user)) return true;
        const req = TIER_RANK[String(theme.minPassTier || "cobre").toLowerCase()] ?? 0;
        if (req >= 99) return false;
        return getUserPassRank(user) >= req;
    }

    function getSavedAccountThemeKey(user = game.user) {
        const flagVal = user?.getFlag?.(NS, "mainUiTheme");
        if (flagVal) return flagVal;
        if (user?.id === game.user?.id) {
            return localStorage.getItem(LS_THEME_KEY) || "auto";
        }
        return "auto";
    }

    function getActorThemeKey(actor) {
        return actor?.flags?.[NS]?.sheetConfig?.theme || "";
    }

    function resolveThemeForUser(user = game.user, actor = null) {
        const catalog = getAllThemesCatalog();
        const savedKey = getSavedAccountThemeKey(user);

        if (savedKey && savedKey !== "auto" && catalog[savedKey] && canUserUseTheme(catalog[savedKey], user)) {
            return catalog[savedKey];
        }
        const actorKey = getActorThemeKey(actor || user?.character);
        if (actorKey && catalog[actorKey]) return catalog[actorKey];
        return catalog.terminal;
    }

    function resolveThemeForMessage(message) {
        const stamped = message?.flags?.[NS]?.mvRollTheme;
        if (stamped && stamped.primary) return stamped;

        const catalog = getAllThemesCatalog();
        const author = message?.author || game.users?.get(message?.user);
        const speakerActor = message?.speaker?.actor ? game.actors?.get(message.speaker.actor) : null;

        const authorKey = getSavedAccountThemeKey(author);
        if (authorKey && authorKey !== "auto" && catalog[authorKey]) return catalog[authorKey];

        const actorKey = getActorThemeKey(speakerActor || author?.character);
        if (actorKey && catalog[actorKey]) return catalog[actorKey];
        return null;
    }

    // ========================================================================
    // 2. CSS GLOBAL (CHAT, ROLAGENS, ROLL ENGINE, MENU, LOJA, COMBATE & FIX PERFIL)
    // ========================================================================
    function ensureGlobalThemeCSS() {
        if (document.getElementById("mv-global-ui-theme-v3-css")) return;
        const st = document.createElement("style");
        st.id = "mv-global-ui-theme-v3-css";
        st.textContent = `
            @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Cormorant+Garamond:wght@600;700&family=Orbitron:wght@600;700&family=Press+Start+2P&family=VT323&display=swap');

            /* --- 0) FIX SEGURO APENAS PARA JANELAS SOLTAS DE PERFIL (NÃO MEXE NA CENTRAL) --- */
            .window-app:has(.v42-shell):not(:has(.at31-shell)) > .window-content {
                background: #040810 !important;
                padding: 0 !important;
            }
            .window-app:has(.v42-shell):not(:has(.at31-shell)) .dialog-content {
                background: #040810 !important;
                min-height: 100% !important;
            }

            /* --- A) SIDEBAR & CHAT TRANSLÚCIDOS --- */
            body.mv-ui-themed #sidebar {
                background: color-mix(in srgb, var(--mv-ui-bg, #06080f) 62%, transparent) !important;
                border-left: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 42%, transparent) !important;
                backdrop-filter: blur(6px);
                box-shadow: -6px 0 24px rgba(0, 0, 0, 0.55) !important;
            }
            body.mv-ui-lite #sidebar { backdrop-filter: none !important; }
            body.mv-ui-themed #sidebar .item.active,
            body.mv-ui-themed #sidebar button.ui-control.active,
            body.mv-ui-themed #sidebar button[aria-pressed="true"] {
                color: var(--mv-ui-p, #00ff41) !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
                text-shadow: 0 0 8px color-mix(in srgb, var(--mv-ui-p, #00ff41) 65%, transparent) !important;
            }
            body.mv-ui-themed #chat-log,
            body.mv-ui-themed ol.chat-log { background: transparent !important; }
            body.mv-ui-themed #chat-log::-webkit-scrollbar-thumb,
            body.mv-ui-themed ol.chat-log::-webkit-scrollbar-thumb {
                background: color-mix(in srgb, var(--mv-ui-p, #00ff41) 45%, transparent) !important;
                border-radius: 3px;
            }
            body.mv-ui-themed li.chat-message {
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 76%, transparent) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 26%, rgba(255,255,255,0.12)) !important;
                border-radius: var(--mv-ui-rad, 6px) !important;
                color: var(--mv-ui-text, #f1f5f9) !important;
                box-shadow: 0 3px 12px rgba(0, 0, 0, 0.55) !important;
                margin-bottom: 6px !important;
            }
            body.mv-ui-themed li.chat-message .message-sender {
                color: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fh, inherit) !important;
                font-size: 11px !important;
                letter-spacing: 0.8px;
                text-transform: uppercase;
            }
            body.mv-ui-themed #chat-message,
            body.mv-ui-themed .chat-form textarea {
                background: color-mix(in srgb, var(--mv-ui-bg, #05070d) 86%, transparent) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 45%, transparent) !important;
                color: #ffffff !important;
                border-radius: var(--mv-ui-rad, 6px) !important;
            }

            /* Barra compacta no topo do Chat */
            .mv-chat-theme-bar {
                position: relative !important;
                z-index: 60 !important;
                pointer-events: auto !important;
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                gap: 6px !important;
                padding: 5px 8px !important;
                margin: 4px 6px 2px !important;
                background: color-mix(in srgb, var(--mv-ui-bg, #07090f) 90%, #000) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 50%, transparent) !important;
                border-radius: var(--mv-ui-rad, 5px) !important;
                flex-shrink: 0 !important;
            }
            .mv-chat-theme-pill {
                display: flex;
                align-items: center;
                gap: 6px;
                font-family: var(--mv-ui-fh, monospace);
                font-size: 10px;
                font-weight: 700;
                color: var(--mv-ui-p, #00ff41);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                min-width: 0;
            }
            .mv-chat-mini-btn {
                pointer-events: auto !important;
                cursor: pointer !important;
                background: rgba(255, 255, 255, 0.08) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 55%, transparent) !important;
                color: #f8fafc !important;
                font-size: 10.5px !important;
                padding: 3px 8px !important;
                border-radius: 3px !important;
                line-height: 1.3 !important;
                transition: all 0.16s ease !important;
            }
            .mv-chat-mini-btn:hover {
                background: var(--mv-ui-p, #00ff41) !important;
                color: #05060a !important;
                font-weight: 700 !important;
            }

            /* --- B) CARDS DE ROLAGEM ORE (ALTO CONTRASTE POR REMETENTE) --- */
            li.chat-message.mv-msg-themed {
                border-color: color-mix(in srgb, var(--msg-p, #00ff41) 50%, rgba(255,255,255,0.14)) !important;
            }
            li.chat-message.mv-msg-themed .message-sender {
                color: var(--msg-p, #00ff41) !important;
                font-family: var(--msg-fh, inherit) !important;
            }
            .ore-chat-card.mv-ore-themed {
                position: relative !important;
                background: linear-gradient(180deg, color-mix(in srgb, var(--msg-bg, #07090f) 94%, #000) 0%, #040509 100%) !important;
                border: var(--msg-bw, 2px) solid var(--msg-p, #00ff41) !important;
                border-radius: var(--msg-rad, 7px) !important;
                color: #f8fafc !important;
                font-family: var(--msg-fb, monospace) !important;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.92), 0 0 0 1px rgba(0, 0, 0, 0.95), 0 0 14px color-mix(in srgb, var(--msg-p, #00ff41) 34%, transparent) !important;
            }
            .ore-chat-card.mv-ore-themed > header {
                background: linear-gradient(90deg, color-mix(in srgb, var(--msg-p, #00ff41) 24%, #05060a) 0%, color-mix(in srgb, var(--msg-s, #00bfff) 14%, #05060a) 100%) !important;
                border-bottom: 1.5px solid color-mix(in srgb, var(--msg-p, #00ff41) 65%, transparent) !important;
                padding: 9px 11px !important;
            }
            .ore-chat-card.mv-ore-themed > header h3 {
                font-family: var(--msg-fh, monospace) !important;
                color: #ffffff !important;
                text-shadow: 0 0 10px color-mix(in srgb, var(--msg-p, #00ff41) 85%, transparent), 0 1px 3px #000 !important;
                letter-spacing: 1px;
                font-size: 14px !important;
            }
            .ore-chat-card.mv-ore-themed > div > div[style*="border-left"] {
                background: rgba(255, 255, 255, 0.045) !important;
                border-left: 3px solid var(--msg-p, #00ff41) !important;
                border-radius: 4px !important;
                padding: 5px 8px !important;
            }
            .ore-chat-card.mv-ore-themed > div > div[style*="border-left"] > span {
                color: var(--msg-p, #00ff41) !important;
                font-family: var(--msg-fh, monospace) !important;
            }
            .ore-chat-card.mv-ore-themed > div > div[style*="border-left"] > div > div {
                background: linear-gradient(180deg, var(--msg-p, #00ff41) 0%, color-mix(in srgb, var(--msg-s, #00bfff) 75%, var(--msg-p, #00ff41)) 100%) !important;
            }
            .ore-chat-card.mv-ore-vazio > div > div[style*="border-left"] > div > div {
                border-radius: 50% 50% 45% 45% !important;
                background: #f8fafc !important;
                border: 1px solid #05060a !important;
            }
            .ore-chat-card.mv-ore-gameplay { box-shadow: 4px 4px 0 #000 !important; }
            .ore-chat-card.mv-ore-gameplay > header h3 { font-size: 11px !important; text-shadow: 2px 2px 0 #000 !important; }
            .ore-chat-card.mv-ore-stp { border-color: #d4af37 !important; }

            /* --- C) ROLL ENGINE --- */
            body.mv-ui-themed .roll-engine-overlay .roll-box {
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg, #07090f) 96%, #000) 0%, #030408 100%) !important;
                border: var(--mv-ui-bw, 2px) solid var(--mv-ui-p, #00ff41) !important;
                border-radius: var(--mv-ui-rad, 10px) !important;
                font-family: var(--mv-ui-fb, monospace) !important;
            }
            body.mv-ui-themed .roll-engine-overlay .re-header h2,
            body.mv-ui-themed .roll-engine-overlay .mod-row input {
                color: var(--mv-ui-p, #00ff41) !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
            }
            body.mv-ui-themed .roll-engine-overlay .execute-btn:not([style*="ffcc00"]),
            body.mv-ui-themed .roll-engine-overlay .qr-set {
                background: var(--mv-ui-p, #00ff41) !important;
                color: #05060a !important;
                font-family: var(--mv-ui-fh, monospace) !important;
            }

            /* --- D) LOJA (NET_MARKET / .store-shell) NO TEMA PRINCIPAL --- */
            body.mv-ui-themed .store-shell {
                --c-theme: var(--mv-ui-p, #00ff41) !important;
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg, #06080f) 96%, #000) 0%, #030408 100%) !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
                box-shadow: 0 16px 50px rgba(0, 0, 0, 0.94), 0 0 24px color-mix(in srgb, var(--mv-ui-p, #00ff41) 24%, transparent) !important;
                font-family: var(--mv-ui-fb, monospace) !important;
            }
            body.mv-ui-themed .store-shell header {
                border-bottom-color: color-mix(in srgb, var(--mv-ui-p, #00ff41) 55%, transparent) !important;
            }
            body.mv-ui-themed .store-shell .sys-info,
            body.mv-ui-themed .store-shell .wallet-display .label,
            body.mv-ui-themed .store-shell .wallet-display .value-box,
            body.mv-ui-themed .store-shell .command-bar .prompt {
                color: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
                text-shadow: 0 0 10px color-mix(in srgb, var(--mv-ui-p, #00ff41) 50%, transparent) !important;
            }
            body.mv-ui-themed .store-shell .cyber-tabs button.active {
                border-color: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-ui-p, #00ff41) !important;
                box-shadow: 0 0 12px color-mix(in srgb, var(--mv-ui-p, #00ff41) 28%, transparent) !important;
            }
            body.mv-ui-themed .store-shell .cyber-chip.active {
                background: var(--mv-ui-p, #00ff41) !important;
                color: #05060a !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
            }
            body.mv-ui-themed .store-shell .cyber-chip:hover:not(.active) {
                border-color: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-ui-p, #00ff41) !important;
            }
            body.mv-ui-themed .store-shell .matrix-card {
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 92%, #000) !important;
                border-color: color-mix(in srgb, var(--mv-ui-p, #00ff41) 26%, rgba(255,255,255,0.1)) !important;
                border-radius: var(--mv-ui-rad, 4px) !important;
            }
            body.mv-ui-themed .store-shell .matrix-card:hover {
                border-color: var(--mv-ui-p, #00ff41) !important;
                box-shadow: 0 0 16px color-mix(in srgb, var(--mv-ui-p, #00ff41) 30%, transparent) !important;
            }
            body.mv-ui-themed .store-shell .close-btn {
                border-color: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-ui-p, #00ff41) !important;
            }

            /* --- E) HUD DE COMBATE (.combat-hud-wrapper) & TRACKER (#combat) --- */
            body.mv-ui-themed .combat-hud-wrapper .hud-panel {
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 82%, transparent) !important;
                border: 1.5px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 65%, transparent) !important;
                border-radius: var(--mv-ui-rad, 6px) !important;
                box-shadow: 0 8px 26px rgba(0, 0, 0, 0.85), 0 0 14px color-mix(in srgb, var(--mv-ui-p, #00ff41) 22%, transparent) !important;
            }
            body.mv-ui-themed .combat-hud-wrapper .panel-header {
                border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 35%, transparent) !important;
                color: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
            }
            body.mv-ui-themed .combat-hud-wrapper .panel-header i {
                color: var(--mv-ui-p, #00ff41);
            }
            body.mv-ui-themed #combat.combat-sidebar {
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 72%, transparent) !important;
            }
            body.mv-ui-themed #combat .combat-tracker-header {
                border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 35%, transparent) !important;
                color: var(--mv-ui-p, #00ff41) !important;
            }
            body.mv-ui-themed #combat li.combatant.active {
                background: color-mix(in srgb, var(--mv-ui-p, #00ff41) 18%, rgba(10,14,22,0.8)) !important;
                border-left: 3px solid var(--mv-ui-p, #00ff41) !important;
            }

            /* --- F) MENU PRINCIPAL (OPENING SCREEN) --- */
            .mv-menu-theme-btn {
                border-color: var(--mv-ui-p, #00ff41) !important;
                color: #f8fafc !important;
            }
            .mv-menu-theme-btn .mv-menu-tag {
                font-size: 0.72rem;
                padding: 3px 8px;
                border: 1px solid var(--mv-ui-p, #00ff41);
                color: var(--mv-ui-p, #00ff41);
                background: rgba(0, 0, 0, 0.65);
                border-radius: 3px;
                font-weight: 700;
            }
            .mv-menu-skip-row {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-top: 6px;
                font-size: 0.85rem;
                color: #cbd5e1;
                cursor: pointer;
                z-index: 12;
                padding: 5px 12px;
                border-radius: 4px;
                background: rgba(0, 0, 0, 0.45);
                border: 1px solid rgba(255, 255, 255, 0.14);
            }
            .mv-menu-skip-row:hover {
                border-color: var(--mv-ui-p, #00ff41);
                color: #ffffff;
            }

            /* --- G) MODAL NATIVO DE TEMA (SEMPRE NO TOPO) --- */
            #mv-account-theme-modal {
                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483000 !important;
                pointer-events: auto !important;
                background: rgba(2, 4, 10, 0.82) !important;
                backdrop-filter: blur(6px);
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 16px !important;
                font-family: 'Share Tech Mono', monospace !important;
            }
            .mv-tm-box {
                width: min(500px, 95vw);
                max-height: 88vh;
                display: flex;
                flex-direction: column;
                background: #070a12;
                border: 2px solid var(--mv-ui-p, #00ff41);
                border-radius: 10px;
                color: #e2e8f0;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.95), 0 0 30px color-mix(in srgb, var(--mv-ui-p, #00ff41) 25%, transparent);
                overflow: hidden;
            }
            .mv-tm-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 12px 16px;
                background: rgba(255, 255, 255, 0.04);
                border-bottom: 1px solid rgba(255, 255, 255, 0.12);
            }
            .mv-tm-head h3 {
                margin: 0;
                font-size: 14px;
                color: var(--mv-ui-p, #00ff41);
                font-family: var(--mv-ui-fh, monospace);
                letter-spacing: 1px;
            }
            .mv-tm-close {
                background: transparent;
                border: 1px solid rgba(255,255,255,0.25);
                color: #f8fafc;
                width: 28px;
                height: 28px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
            }
            .mv-tm-close:hover { background: #ef4444; border-color: #ef4444; }
            .mv-tm-body {
                padding: 14px 16px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 3. APLICA TEMA NA INTERFACE + MENU PRINCIPAL
    // ========================================================================
    function applyThemeToMainMenu(theme) {
        document.querySelectorAll(".main-container").forEach((mc) => {
            if (!mc.querySelector(".main-menu, .menu-options, .glitch-title, .terminal-layout")) return;
            mc.style.setProperty("--primary", theme.primary);
            mc.style.setProperty("--bg-grad", theme.bgGrad || theme.bg);
            mc.style.setProperty("--font", theme.fontHead || "monospace");

            const tag = mc.querySelector(".mv-menu-theme-btn .mv-menu-tag");
            if (tag) tag.textContent = theme.label;
        });
    }

    function applyAccountUiTheme() {
        ensureGlobalThemeCSS();
        const theme = resolveThemeForUser(game.user);
        const isLite = localStorage.getItem(LS_LITE_KEY) === "1";

        const body = document.body;
        body.classList.add("mv-ui-themed");
        body.classList.toggle("mv-ui-lite", isLite);
        body.dataset.mvUiTheme = theme.key || "terminal";

        body.style.setProperty("--mv-ui-p", theme.primary);
        body.style.setProperty("--mv-ui-s", theme.secondary);
        body.style.setProperty("--mv-ui-bg", theme.bg);
        body.style.setProperty("--mv-ui-panel", theme.panel);
        body.style.setProperty("--mv-ui-text", theme.text);
        body.style.setProperty("--mv-ui-fh", theme.fontHead);
        body.style.setProperty("--mv-ui-fb", theme.fontBody);
        body.style.setProperty("--mv-ui-rad", theme.radius || "6px");
        body.style.setProperty("--mv-ui-bw", theme.borderW || "2px");

        const pill = document.querySelector(".mv-chat-theme-pill");
        if (pill) {
            const saved = getSavedAccountThemeKey(game.user);
            pill.innerHTML = `<i class="fas ${theme.icon || "fa-palette"}"></i> <span>${theme.label}${saved === "auto" ? " (Auto)" : ""}</span>`;
        }

        applyThemeToMainMenu(theme);
    }

    Hooks.on("nexusThemesUpdated", () => {
        try {
            applyAccountUiTheme();
            restyleExistingChatMessages();
        } catch (_) {}
    });

    async function saveAccountThemeKey(key) {
        localStorage.setItem(LS_THEME_KEY, key);
        try { await game.user?.setFlag?.(NS, "mainUiTheme", key); } catch (_) {}
        applyAccountUiTheme();
        restyleExistingChatMessages();
    }

    // ========================================================================
    // 4. INJEÇÃO NO MENU PRINCIPAL
    // ========================================================================
    function isSkipOpeningEnabled() {
        const ls = localStorage.getItem(LS_SKIP_KEY);
        if (ls === "1") return true;
        if (ls === "0") return false;
        return Boolean(game.user?.getFlag?.(NS, "skipOpeningScreen"));
    }

    async function setSkipOpening(val) {
        localStorage.setItem(LS_SKIP_KEY, val ? "1" : "0");
        try { await game.user?.setFlag?.(NS, "skipOpeningScreen", val); } catch (_) {}
        document.querySelectorAll(".mv-skip-checkbox-sync").forEach((cb) => { cb.checked = val; });
    }

    function enhanceMainMenuScreen() {
        const menus = document.querySelectorAll(".main-container");
        if (!menus.length) return;
        const theme = resolveThemeForUser(game.user);

        menus.forEach((mc) => {
            if (!mc.querySelector(".main-menu, .menu-options, .glitch-title, .terminal-layout")) return;
            applyThemeToMainMenu(theme);

            const opts = mc.querySelector(".menu-options");
            if (opts && !opts.querySelector(".mv-menu-theme-btn")) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "menu-btn mv-menu-theme-btn";
                btn.setAttribute("data-mv-open-theme-picker", "1");
                btn.innerHTML = `
                    <div class="btn-content"><i class="fas fa-palette"></i> TEMA PRINCIPAL</div>
                    <span class="mv-menu-tag">${theme.label}</span>
                `;
                const lockedBtn = opts.querySelector(".menu-btn.locked");
                if (lockedBtn) opts.insertBefore(btn, lockedBtn);
                else opts.appendChild(btn);
            }

            const settingsToggle = mc.querySelector(".settings-toggle");
            if (settingsToggle && !mc.querySelector(".mv-menu-skip-row")) {
                const lbl = document.createElement("label");
                lbl.className = "mv-menu-skip-row";
                lbl.innerHTML = `
                    <input type="checkbox" class="mv-skip-checkbox-sync" ${isSkipOpeningEnabled() ? "checked" : ""} />
                    <span>⚡ Pular tela principal automaticamente ao entrar</span>
                `;
                lbl.querySelector("input").addEventListener("change", (e) => {
                    setSkipOpening(e.target.checked);
                    ui.notifications?.info(e.target.checked
                        ? "⚡ Tela principal será pulada no próximo login."
                        : "🎬 Tela principal ativada no próximo login.");
                });
                settingsToggle.after(lbl);
            }
        });
    }

    // ========================================================================
    // 5. MODAL NATIVO DE ESCOLHA DE TEMA
    // ========================================================================
    function openAccountThemePicker() {
        document.getElementById("mv-account-theme-modal")?.remove();

        const catalog = getAllThemesCatalog();
        const savedKey = getSavedAccountThemeKey(game.user);
        const skipOn = isSkipOpeningEnabled();
        const liteOn = localStorage.getItem(LS_LITE_KEY) === "1";

        const visibleThemes = Object.values(catalog).filter((t) => !t.hideWhenLocked || canUserUseTheme(t, game.user));

        const cardsHtml = visibleThemes.map((t) => {
            const unlocked = canUserUseTheme(t, game.user);
            const active = savedKey === t.key;
            return `
                <button type="button" class="mv-tm-card ${unlocked ? "" : "is-locked"}"
                    data-theme-key="${t.key}" ${unlocked ? "" : "disabled"}
                    style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:6px;text-align:left;
                    background:${active ? "rgba(255,255,255,0.14)" : "#0b0f19"};
                    border:1.5px solid ${active ? t.primary : (unlocked ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.06)")};
                    border-left:4px solid ${t.primary};color:${unlocked ? "#f8fafc" : "#64748b"};
                    cursor:${unlocked ? "pointer" : "not-allowed"};opacity:${unlocked ? "1" : "0.52"};">
                    <span style="width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;
                        background:${t.bg};border:1px solid ${t.primary};color:${t.primary};flex-shrink:0;">
                        <i class="fas ${unlocked ? (t.icon || "fa-palette") : "fa-lock"}"></i>
                    </span>
                    <span style="min-width:0;flex:1;">
                        <strong style="display:block;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${t.label}</strong>
                        <small style="font-size:9.5px;color:#94a3b8;">${unlocked ? (active ? "● Ativo na Conta" : "Clique para aplicar") : "🔒 Bloqueado"}</small>
                    </span>
                </button>
            `;
        }).join("");

        const overlay = document.createElement("div");
        overlay.id = "mv-account-theme-modal";
        overlay.innerHTML = `
            <div class="mv-tm-box">
                <div class="mv-tm-head">
                    <h3>🎨 TEMA PRINCIPAL DA CONTA</h3>
                    <button type="button" class="mv-tm-close" title="Fechar">✕</button>
                </div>
                <div class="mv-tm-body">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#0b101d;border:1px solid #334155;border-radius:6px;">
                        <span style="font-size:11.5px;"><b>Modo Automático:</b> segue o tema da ficha vinculada</span>
                        <button type="button" data-theme-key="auto" style="padding:5px 11px;border-radius:4px;cursor:pointer;
                            background:${savedKey === "auto" ? "#38bdf8" : "#1e293b"};color:${savedKey === "auto" ? "#04070e" : "#f8fafc"};
                            border:1px solid #38bdf8;font-weight:700;font-size:11px;">
                            ${savedKey === "auto" ? "● Ativo" : "Usar Auto"}
                        </button>
                    </div>

                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;max-height:300px;overflow-y:auto;">
                        ${cardsHtml}
                    </div>

                    <div style="display:flex;flex-direction:column;gap:7px;padding:9px 11px;background:#0b101d;border:1px dashed #334155;border-radius:6px;font-size:11.5px;">
                        <label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                            <span>⚡ Pular Tela Principal automaticamente ao logar</span>
                            <input type="checkbox" class="mv-skip-checkbox-sync" id="mv-tm-skip" ${skipOn ? "checked" : ""} />
                        </label>
                        <label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                            <span>🚀 Modo Leve (desliga blur do chat para máximo FPS)</span>
                            <input type="checkbox" id="mv-tm-lite" ${liteOn ? "checked" : ""} />
                        </label>
                    </div>
                </div>
            </div>
        `;

        overlay.addEventListener("click", (e) => {
            if (e.target === overlay || e.target.closest(".mv-tm-close")) {
                overlay.remove();
                return;
            }
            const pick = e.target.closest("[data-theme-key]");
            if (pick && !pick.disabled) {
                const key = pick.getAttribute("data-theme-key");
                saveAccountThemeKey(key);
                ui.notifications?.info(`🎨 Tema Principal aplicado: ${key === "auto" ? "Automático (Ficha)" : (catalog[key]?.label || key)}`);
                overlay.remove();
            }
        });

        overlay.querySelector("#mv-tm-skip").addEventListener("change", (e) => {
            setSkipOpening(e.target.checked);
            ui.notifications?.info(e.target.checked
                ? "⚡ Tela principal será pulada no próximo login."
                : "🎬 Tela principal ativada no próximo login.");
        });

        overlay.querySelector("#mv-tm-lite").addEventListener("change", (e) => {
            localStorage.setItem(LS_LITE_KEY, e.target.checked ? "1" : "0");
            applyAccountUiTheme();
        });

        document.body.appendChild(overlay);
    }

    document.addEventListener("click", (e) => {
        const trigger = e.target?.closest?.("[data-mv-open-theme-picker]");
        if (!trigger) return;
        e.preventDefault();
        e.stopPropagation();
        openAccountThemePicker();
    }, true);

    // ========================================================================
    // 6. BARRA NO TOPO DO CHAT + ROLAGENS ORE
    // ========================================================================
    function mountChatThemeBar() {
        const chatSection = document.querySelector("#chat, section.chat-sidebar");
        if (!chatSection) return;
        const existing = chatSection.querySelector(".mv-chat-theme-bar");
        if (existing && existing.dataset.v3 === "1") return;
        if (existing) existing.remove();

        const bar = document.createElement("div");
        bar.className = "mv-chat-theme-bar";
        bar.dataset.v3 = "1";
        bar.innerHTML = `
            <span class="mv-chat-theme-pill"><i class="fas fa-palette"></i> <span>Tema</span></span>
            <button type="button" class="mv-chat-mini-btn" data-mv-open-theme-picker="1" title="Trocar Tema Principal, Pular Abertura e Modo Leve">🎨 Tema</button>
        `;
        chatSection.prepend(bar);
        applyAccountUiTheme();
    }

    function styleChatMessageElement(message, el) {
        if (!el || !(el instanceof HTMLElement)) return;
        const theme = resolveThemeForMessage(message);
        if (!theme) return;

        el.classList.add("mv-msg-themed");
        el.style.setProperty("--msg-p", theme.primary);
        el.style.setProperty("--msg-s", theme.secondary || theme.primary);
        el.style.setProperty("--msg-bg", theme.bg || "#07090f");
        el.style.setProperty("--msg-fh", theme.fontHead || "'Share Tech Mono', monospace");
        el.style.setProperty("--msg-fb", theme.fontBody || "'Share Tech Mono', monospace");
        el.style.setProperty("--msg-rad", theme.radius || "6px");
        el.style.setProperty("--msg-bw", theme.borderW || "2px");

        const oreCard = el.querySelector(".ore-chat-card");
        if (oreCard) {
            oreCard.classList.add("mv-ore-themed");
            if (theme.key) oreCard.classList.add(`mv-ore-${theme.key}`);
        }
    }

    Hooks.on("preCreateChatMessage", (doc) => {
        try {
            const actor = doc.speaker?.actor ? game.actors?.get(doc.speaker.actor) : null;
            const theme = resolveThemeForUser(game.user, actor);
            if (!theme) return;
            doc.updateSource({
                [`flags.${NS}.mvRollTheme`]: {
                    key: theme.key,
                    label: theme.label,
                    primary: theme.primary,
                    secondary: theme.secondary,
                    bg: theme.bg,
                    fontHead: theme.fontHead,
                    fontBody: theme.fontBody,
                    radius: theme.radius,
                    borderW: theme.borderW
                }
            });
        } catch (_) {}
    });

    Hooks.on("renderChatMessageHTML", (message, html) => styleChatMessageElement(message, html));
    Hooks.on("renderChatMessage", (message, html) => {
        const el = html instanceof HTMLElement ? html : html?.[0];
        styleChatMessageElement(message, el);
    });

    function restyleExistingChatMessages() {
        document.querySelectorAll("li.chat-message[data-message-id]").forEach((li) => {
            const msg = game.messages?.get(li.dataset.messageId);
            if (msg) styleChatMessageElement(msg, li);
        });
    }

    // ========================================================================
    // 7. AUTO-SKIP SOMENTE NO BOOT INICIAL
    // ========================================================================
    function runBootSkipOnly() {
        if (!isSkipOpeningEnabled()) return;
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            const el = document.getElementById("nexus-opening");
            if (el) {
                el.querySelectorAll("video, audio").forEach((m) => {
                    try { m.pause(); m.muted = true; } catch (_) {}
                });
                const appId = Number(el.dataset?.appid);
                if (appId && ui.windows?.[appId]) {
                    try { ui.windows[appId].close(); } catch (_) {}
                }
                el.remove();
                clearInterval(timer);
            } else if (tries >= 20) {
                clearInterval(timer);
            }
        }, 300);
    }

    // ========================================================================
    // 8. BOOT LIMPO
    // ========================================================================
    runBootSkipOnly();

    const boot = () => {
        applyAccountUiTheme();
        mountChatThemeBar();
        restyleExistingChatMessages();
        enhanceMainMenuScreen();
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    Hooks.on("renderChatLog", () => { mountChatThemeBar(); restyleExistingChatMessages(); });
    Hooks.on("renderApplication", () => setTimeout(enhanceMainMenuScreen, 120));
    Hooks.on("nexusThemesUpdated", () => applyAccountUiTheme());
    Hooks.on("updateActor", (actor) => {
        if (actor?.id === game.user?.character?.id) applyAccountUiTheme();
    });

    setInterval(enhanceMainMenuScreen, 600);

    window.openMVAccountThemePicker = openAccountThemePicker;
    console.log("Multiversus | 🎨 Tema Global v3 (Chat + ORE + Menu + Loja + Combate + Fix Perfil) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 16_tema_global_ui.js:", err);
    }
}
