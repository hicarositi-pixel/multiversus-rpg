// Absorvido automaticamente de: Central MV — Patch v4 (HUD Áudio, Soundboard, Mapa Tático, Relatos & Studio Biblioteca) (id: p4DTHoZR82mzs8ks)
// Grupo: sessionAudio
export function initSessaoPatchV4Hud() {
    try {
// ============================================================================
// CENTRAL MV — PATCH v4.2 (ESTÁVEL, OTIMIZADO & COMPLETO)
// • Fix Biblioteca Studio, Importar Relatos & Mapa Tático Geométrico
// • Menu Principal: Wallpaper/GIF por jogador + Pular Loading ao Iniciar Sessão
// • HUD Superior de Áudio: Stop p/ quem tocou + Loop & Corte Global p/ GM + Vol 0-100%
// • Botão Soundboard HTML/CSS Temático + Aba Soundboard do Mestre (c/ busca de fichas)
// • Cenas em Pastas FECHADAS com Lazy-Load (zero lag com 146+ cenas)
// • Notas & Pós -> Caderno Estruturado com Pastas e Documentos (sem Briefing IA)
// • Chat Polido por Remetente + Comando /r (abre rolagem básica)
// • Otimização de Imagens (lazy/content-visibility) + Fix Layout Facções (Print 6)
// ============================================================================
(() => {
    if (window._mvPatchV42Loaded) return;
    window._mvPatchV42Loaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const DESK_FLAG = "mvSessionDeskV1";
    const HUB_FLAG = "gmHubData";
    const BROADCAST_KEY = "mvLiveBroadcast";
    const LS_AUDIO_PREFS = "mv_user_audio_prefs_v4";
    const LS_SB_POS = "mv_soundboard_pos_v4";
    const LS_MENU_BG = "mv_menu_custom_bg_v1";
    const LS_SKIP_LOAD = "mv_skip_session_loading_v1";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => Math.random().toString(36).slice(2, 10);

    const AUDIO_TYPES = {
        ost:         { icon: "🎬", label: "OST" },
        music:       { icon: "🎵", label: "Música" },
        char_theme:  { icon: "🎭", label: "Tema de Personagem" },
        scene_theme: { icon: "🗺️", label: "Tema de Cena" },
        sfx_once:    { icon: "⚡", label: "Efeito Sonoro Imediato" },
        sfx_loop:    { icon: "🌧️", label: "Efeito Sonoro Duradouro" }
    };
    const LIB_ICON_PRESETS = ["🎮", "💻", "🔐", "🎲", "📜", "📰", "🗺️", "🧩", "⚔️", "👁️", "🧪", "📡"];

    // ========================================================================
    // 1. HELPERS LOCAIS DE DADOS (CORRIGE O ERRO QUE TRAVAVA OS MODAIS NA v4)
    // ========================================================================
    function getDesk() {
        const raw = foundry.utils.deepClone(game.user?.getFlag?.(NS, DESK_FLAG) || {});
        if (!raw.activeGroup) raw.activeGroup = "Geral";
        if (!Array.isArray(raw.groups) || !raw.groups.length) raw.groups = ["Geral", "Grupo Tártaro", "Esquadrão Weltenbrand", "Grupo Panteão"];
        if (!raw.groupRoster) raw.groupRoster = {};
        if (!raw.groupActionMaps) raw.groupActionMaps = {};
        if (!raw.pinnedReports) raw.pinnedReports = {};
        if (!raw.library) raw.library = [];
        if (!raw.libraryFolders) raw.libraryFolders = [];
        if (!raw.notebooks) raw.notebooks = {};        // { [group]: { folders: [], notes: [] } }
        if (!raw.gmSoundboard) raw.gmSoundboard = [];  // [{ id, name, url, img, icon, loop, group }]
        return raw;
    }
    async function saveDesk(desk) {
        if (!game.user) return;
        await game.user.setFlag(NS, DESK_FLAG, desk);
    }
    function getAtlas() {
        const d = game.settings.get(NS, ATLAS_KEY) || {};
        return { factions: d.factions || [], npcs: d.npcs || [], players: d.players || [], items: d.items || [] };
    }
    function getGroupPlayerUserIds(grp) {
        const desk = getDesk();
        return (desk.groupRoster[grp] || []).map((r) => r.userId).filter(Boolean);
    }
    function getUserAudioPrefs() {
        try {
            const raw = JSON.parse(localStorage.getItem(LS_AUDIO_PREFS) || "{}");
            return {
                defaultBgm: typeof raw.defaultBgm === "number" ? raw.defaultBgm : 0.5,
                defaultSfx: typeof raw.defaultSfx === "number" ? raw.defaultSfx : 0.65,
                liveMul: typeof raw.liveMul === "number" ? raw.liveMul : 1.0
            };
        } catch (_) { return { defaultBgm: 0.5, defaultSfx: 0.65, liveMul: 1.0 }; }
    }
    function saveUserAudioPrefs(patch) {
        const next = { ...getUserAudioPrefs(), ...patch };
        localStorage.setItem(LS_AUDIO_PREFS, JSON.stringify(next));
        applyUserLocalAudioMultiplier(next.liveMul);
        return next;
    }
    function extractYtId(url = "") {
        const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        return m ? m[1] : null;
    }
    function resolveMediaThumb(url = "", customImg = "") {
        if (customImg && customImg.trim()) return customImg.trim();
        const yt = extractYtId(url);
        return yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : "";
    }
    function applyUserLocalAudioMultiplier(mul) {
        const m = Math.max(0, Math.min(1, Number(mul)));
        document.querySelectorAll("audio, video").forEach((el) => {
            if (el.closest("#teatro-video-container")) return;
            el.volume = Math.max(0, Math.min(1, m * 0.7));
        });
        const pl = game.playlists?.getName?.("[GM HUB] Trilhas Externas");
        if (pl) {
            pl.sounds.filter((s) => s.playing && s.sound).forEach((s) => {
                try { s.sound.volume = Math.max(0, Math.min(1, (window.MVAudioEngine?.state?.bgmVol ?? 0.5) * m)); } catch (_) {}
            });
        }
    }

    // ========================================================================
    // 2. CSS GLOBAL v4.2 (CHAT POLIDO, FIX FACÇÕES, LAZY CARDS, HUD & SOUNDBOARD)
    // ========================================================================
    function ensureV42CSS() {
        if (document.getElementById("mv-v42-master-css")) return;
        const st = document.createElement("style");
        st.id = "mv-v42-master-css";
        st.textContent = `
            /* --- FIX PRINT 6: CARD DE FACÇÃO ESPREMIDO + OTIMIZAÇÃO CENTRAL --- */
            .v53-fac-header { flex-wrap: wrap !important; gap: 8px !important; align-items: center !important; }
            .v53-fac-header > div:nth-child(2) { min-width: 190px !important; flex: 1 1 190px !important; }
            .v53-char-card, .sd-quick-scene, .sd-track-row, .mv-relato-card {
                content-visibility: auto; contain-intrinsic-size: 90px;
            }

            /* --- PRINT 4: CHAT MAIS BONITO & SEM LINHA LATERAL CORTADA --- */
            body.mv-ui-themed #sidebar {
                border-left: 2px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 52%, transparent) !important;
                box-shadow: -8px 0 28px rgba(0, 0, 0, 0.72) !important;
            }
            body.mv-ui-themed ol.chat-log {
                padding: 4px 6px !important;
            }
            body.mv-ui-themed li.chat-message {
                background: linear-gradient(180deg, color-mix(in srgb, var(--msg-bg, var(--mv-ui-bg, #070a12)) 88%, #000) 0%, rgba(4,6,12,0.92) 100%) !important;
                border: 1px solid color-mix(in srgb, var(--msg-p, var(--mv-ui-p, #00ff41)) 42%, rgba(255,255,255,0.12)) !important;
                border-left: 3.5px solid var(--msg-p, var(--mv-ui-p, #00ff41)) !important;
                border-radius: var(--msg-rad, var(--mv-ui-rad, 7px)) !important;
                padding: 7px 9px !important;
                margin: 0 0 8px 0 !important;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65) !important;
                overflow: hidden !important;
            }
            body.mv-ui-themed li.chat-message .message-header {
                background: color-mix(in srgb, var(--msg-p, var(--mv-ui-p, #00ff41)) 12%, transparent) !important;
                margin: -7px -9px 7px -9px !important;
                padding: 5px 9px !important;
                border-bottom: 1px solid color-mix(in srgb, var(--msg-p, var(--mv-ui-p, #00ff41)) 28%, transparent) !important;
            }
            body.mv-ui-themed li.chat-message .message-sender {
                color: var(--msg-p, var(--mv-ui-p, #00ff41)) !important;
                font-family: var(--msg-fh, var(--mv-ui-fh, monospace)) !important;
                font-weight: 800 !important;
                text-shadow: 0 0 8px color-mix(in srgb, var(--msg-p, var(--mv-ui-p, #00ff41)) 45%, transparent) !important;
            }
            body.mv-ui-themed li.chat-message .message-content {
                color: var(--mv-ui-text, #f1f5f9) !important;
                font-family: var(--msg-fb, var(--mv-ui-fb, monospace)) !important;
            }

            /* Botão de Soundboard HTML/CSS Temático (substitui o emoji feio!) */
            .mv-chat-sb-pro {
                pointer-events: auto !important; cursor: pointer !important;
                display: inline-flex !important; align-items: center; justify-content: center; gap: 4px;
                padding: 3px 8px !important; margin-left: 4px !important;
                border-radius: var(--mv-ui-rad, 4px) !important;
                background: color-mix(in srgb, var(--mv-ui-p, #00ff41) 14%, rgba(6,10,18,0.9)) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #00ff41) 65%, transparent) !important;
                color: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fh, monospace) !important; font-size: 10px !important; font-weight: 800 !important;
                transition: all 0.16s ease !important;
            }
            .mv-chat-sb-pro:hover {
                background: var(--mv-ui-p, #00ff41) !important; color: #05070e !important;
                box-shadow: 0 0 10px color-mix(in srgb, var(--mv-ui-p, #00ff41) 55%, transparent) !important;
            }

            /* --- HUD SUPERIOR DE ÁUDIO (COM STOP, LOOP GM & VOLUME 0-100%) --- */
            #mv-top-audio-hud {
                position: fixed; top: 8px; left: 50%; transform: translateX(-50%);
                z-index: 99982; display: none; align-items: center; gap: 8px;
                padding: 5px 12px; border-radius: 999px;
                background: linear-gradient(90deg, color-mix(in srgb, var(--mv-ui-bg,#070a12) 95%, #000) 0%, color-mix(in srgb, var(--mv-ui-p,#38bdf8) 18%, #070a12) 100%);
                border: 1.5px solid var(--mv-ui-p, #38bdf8);
                box-shadow: 0 8px 28px rgba(0,0,0,0.9), 0 0 16px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 32%, transparent);
                color: #f8fafc; font-family: var(--mv-ui-fb, monospace); font-size: 11px;
                max-width: min(680px, 94vw); backdrop-filter: blur(6px);
            }
            #mv-top-audio-hud.is-visible { display: flex; }
            .mv-tah-thumb { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--mv-ui-p,#38bdf8); flex-shrink: 0; }
            .mv-tah-icon { width: 24px; height: 24px; border-radius: 50%; background: rgba(255,255,255,0.08); border: 1px solid var(--mv-ui-p,#38bdf8); display: flex; align-items: center; justify-content: center; font-size: 11px; flex-shrink: 0; color: var(--mv-ui-p,#38bdf8); }
            .mv-tah-badge { font-size: 9px; font-weight: 800; padding: 1px 6px; border-radius: 99px; background: var(--mv-ui-p,#38bdf8); color: #04070e; text-transform: uppercase; flex-shrink: 0; }
            .mv-tah-name { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 190px; }
            .mv-tah-btn { width: auto !important; background: rgba(255,255,255,0.08) !important; border: 1px solid rgba(255,255,255,0.22) !important; color: #f8fafc !important; padding: 2px 7px !important; border-radius: 99px !important; cursor: pointer !important; font-size: 10px !important; font-weight: 700 !important; }
            .mv-tah-btn:hover { background: var(--mv-ui-p,#38bdf8) !important; color: #04070e !important; }
            .mv-tah-btn.stop { border-color: #ef4444 !important; color: #fca5a5 !important; }
            .mv-tah-btn.stop:hover { background: #ef4444 !important; color: #fff !important; }
            .mv-tah-btn.on { border-color: #22c55e !important; color: #86efac !important; }

            /* --- SOUNDBOARD COMPACTO TEMÁTICO --- */
            #mv-compact-soundboard {
                position: fixed; top: 54px; right: 325px; z-index: 99986; width: 345px; max-height: 74vh;
                display: flex; flex-direction: column; gap: 8px; padding: 10px 12px;
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg,#070a12) 96%, #000) 0%, #03050b 100%);
                border: 1.5px solid var(--mv-ui-p, #38bdf8); border-radius: var(--mv-ui-rad, 10px);
                box-shadow: 0 18px 50px rgba(0,0,0,0.94), 0 0 24px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 28%, transparent);
                color: var(--mv-ui-text, #f1f5f9); font-family: var(--mv-ui-fb, monospace);
            }
            .mv-csb-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 38%, transparent); padding-bottom: 6px; cursor: grab; font-family: var(--mv-ui-fh, monospace); }
            .mv-csb-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; overflow-y: auto; padding-right: 2px; }
            .mv-csb-tile {
                position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
                padding: 7px 5px; border-radius: var(--mv-ui-rad, 6px); min-height: 68px;
                background: color-mix(in srgb, var(--mv-ui-bg,#0a0f1c) 90%, #111); border: 1px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 35%, #263147);
                color: #f8fafc; cursor: pointer; text-align: center; transition: 0.14s; overflow: hidden;
            }
            .mv-csb-tile:hover { border-color: var(--mv-ui-p,#38bdf8); box-shadow: 0 0 12px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 35%, transparent); }
            .mv-csb-tile img.bg-thumb { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.3; pointer-events: none; }
            .mv-csb-tile > * { position: relative; z-index: 1; }

            /* --- PASTAS RECOLHÍVEIS DE CENAS & CADERNO DE NOTAS --- */
            .mv-lazy-folder-hd {
                display: flex; align-items: center; justify-content: space-between;
                padding: 7px 11px; margin-bottom: 5px; border-radius: 6px; cursor: pointer; user-select: none;
                background: color-mix(in srgb, var(--mv-ui-p,#38bdf8) 10%, rgba(10,15,26,0.92));
                border: 1px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 35%, #1e293b);
                border-left: 3.5px solid var(--mv-ui-p, #38bdf8);
                font-family: var(--mv-ui-fh, monospace); font-size: 11.5px; font-weight: 800; color: #f8fafc;
            }
            .mv-lazy-folder-hd:hover { background: color-mix(in srgb, var(--mv-ui-p,#38bdf8) 18%, rgba(10,15,26,0.96)); }
            .mv-lazy-folder-body { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 7px; margin-bottom: 10px; }

            /* --- MAPA DE AÇÃO GEOMÉTRICO + TRAVA ANTI-FECHAMENTO --- */
            .mv-amap-v4-wrap { display: grid; grid-template-columns: minmax(0, 1.75fr) 310px; gap: 12px; align-items: start; }
            @media (max-width: 980px) { .mv-amap-v4-wrap { grid-template-columns: 1fr; } }
            .mv-amap-v4-stage { position: relative; width: 100%; aspect-ratio: 16 / 10; min-height: 360px; max-height: 540px; border-radius: 8px; overflow: hidden; border: 1.5px solid var(--mv-ui-p,#38bdf8); background: #04070f; cursor: crosshair; user-select: none; }
            .mv-amap-v4-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.55; pointer-events: none; }
            .mv-amap-v4-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
            .mv-amap-v4-origin { position: absolute; transform: translate(-50%,-50%); z-index: 5; width: 24px; height: 24px; border-radius: 50%; background: radial-gradient(circle,#fff 0%,var(--mv-ui-p,#38bdf8) 65%,transparent 100%); border: 2px solid #fff; cursor: grab; display: flex; align-items: center; justify-content: center; font-size: 10px; }
            .mv-amap-v4-pin { position: absolute; transform: translate(-50%,-50%); z-index: 6; display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 5px; background: rgba(5,8,16,0.94); border: 1.5px solid var(--pin-c,#facc15); color: #fff; font-size: 10.5px; font-weight: 700; cursor: grab; white-space: nowrap; }
            .mv-amap-v4-pin.selected { outline: 2px solid #fff; z-index: 8; }
            .mv-guard-close-btn { width: auto !important; padding: 5px 11px !important; border-radius: 5px !important; background: rgba(239,68,68,0.18) !important; border: 1px solid #ef4444 !important; color: #fecaca !important; font-weight: 700 !important; font-size: 11px !important; cursor: pointer !important; }
            .mv-guard-close-btn.armed { background: #dc2626 !important; color: #fff !important; border-color: #fde047 !important; box-shadow: 0 0 14px rgba(239,68,68,0.85) !important; }
            .mv-spectator-banner { padding: 6px 12px; background: rgba(234,179,8,0.16); border-bottom: 1px solid rgba(234,179,8,0.45); color: #fde047; font-size: 11px; text-align: center; font-weight: 700; }
            .mv-spectator-shield { position: absolute; inset: 0; z-index: 15; background: transparent; cursor: not-allowed; }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 3. MENU PRINCIPAL: WALLPAPER/GIF POR JOGADOR + PULAR LOADING AO INICIAR
    // ========================================================================
    function getMenuBgUrl() {
        return localStorage.getItem(LS_MENU_BG) || game.user?.getFlag?.(NS, "menuWallpaperUrl") || "";
    }
    function isSkipSessionLoading() {
        return localStorage.getItem(LS_SKIP_LOAD) === "1" || Boolean(game.user?.getFlag?.(NS, "skipSessionLoading"));
    }

    function applyMenuWallpaperAndSkipLoading() {
        const bgUrl = getMenuBgUrl().trim();
        document.querySelectorAll(".main-container").forEach((mc) => {
            if (!mc.querySelector(".main-menu, .menu-options, .glitch-title")) return;

            if (bgUrl) {
                mc.style.backgroundImage = `linear-gradient(rgba(3,5,10,0.58), rgba(3,5,10,0.72)), url("${bgUrl}")`;
                mc.style.backgroundSize = "cover";
                mc.style.backgroundPosition = "center";
            }

            // Se "Pular Loading ao Iniciar Sessão" estiver ligado, fecha imediatamente ao clicar em INICIAR SESSÃO
            const startBtn = Array.from(mc.querySelectorAll("button")).find((b) => /INICIAR SESS[ÃA]O/i.test(b.textContent || ""));
            if (startBtn && !startBtn.dataset.mvSkipWired) {
                startBtn.dataset.mvSkipWired = "1";
                startBtn.addEventListener("click", () => {
                    if (!isSkipSessionLoading()) return;
                    setTimeout(() => {
                        const opening = document.getElementById("nexus-opening");
                        if (opening) {
                            opening.querySelectorAll("video, audio").forEach((m) => { try { m.pause(); } catch (_) {} });
                            const appId = Number(opening.dataset?.appid);
                            if (appId && ui.windows?.[appId]) { try { ui.windows[appId].close(); } catch (_) {} }
                            opening.remove();
                        }
                    }, 90);
                }, true);
            }
        });

        // Injeta os 2 controles no Modal de Tema Principal quando ele abrir
        const themeModal = document.getElementById("mv-account-theme-modal");
        if (themeModal && !themeModal.querySelector("#mv-v42-menu-opts")) {
            const body = themeModal.querySelector(".mv-tm-body");
            if (body) {
                const box = document.createElement("div");
                box.id = "mv-v42-menu-opts";
                box.style.cssText = "display:flex;flex-direction:column;gap:7px;padding:9px 11px;background:#0b101d;border:1px solid #334155;border-radius:6px;font-size:11.5px;";
                box.innerHTML = `
                    <strong style="color:var(--mv-ui-p,#38bdf8);font-size:11px;">🎬 MENU PRINCIPAL & LOADING</strong>
                    <div style="display:flex;gap:6px;">
                        <input type="text" id="mv-v42-mbg" value="${esc(getMenuBgUrl())}" placeholder="URL de Wallpaper ou GIF para o Menu Principal..." style="flex:1;background:#04070e;border:1px solid #475569;color:#fff;padding:4px 7px;border-radius:4px;font-size:11px;" />
                        <button type="button" id="mv-v42-mbg-save" style="width:auto;background:var(--mv-ui-p,#38bdf8);color:#04070e;border:none;padding:4px 9px;border-radius:4px;font-weight:700;cursor:pointer;font-size:11px;">Salvar</button>
                    </div>
                    <label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                        <span>⏩ Pular tela de loading ao clicar em "Iniciar Sessão"</span>
                        <input type="checkbox" id="mv-v42-skipload" ${isSkipSessionLoading() ? "checked" : ""} />
                    </label>`;
                box.querySelector("#mv-v42-mbg-save").onclick = async () => {
                    const u = box.querySelector("#mv-v42-mbg").value.trim();
                    localStorage.setItem(LS_MENU_BG, u);
                    try { await game.user.setFlag(NS, "menuWallpaperUrl", u); } catch (_) {}
                    applyMenuWallpaperAndSkipLoading();
                    ui.notifications.info(u ? "🖼️ Wallpaper/GIF do Menu Principal salvo!" : "Wallpaper do Menu Principal removido.");
                };
                box.querySelector("#mv-v42-skipload").onchange = async (e) => {
                    localStorage.setItem(LS_SKIP_LOAD, e.target.checked ? "1" : "0");
                    try { await game.user.setFlag(NS, "skipSessionLoading", e.target.checked); } catch (_) {}
                    ui.notifications.info(e.target.checked ? "⏩ Loading de entrada desativado!" : "Loading de entrada reativado.");
                };
                body.appendChild(box);
            }
        }
    }

    // ========================================================================
    // 4. COMANDO /r NO CHAT (ABRE ROLAGEM BÁSICA DO SISTEMA)
    // ========================================================================
    Hooks.on("chatMessage", (chatLog, messageText) => {
        if (String(messageText || "").trim().toLowerCase() === "/r") {
            Hooks.callAll("nexusToggleApp", "dados");
            setTimeout(() => {
                if (!document.querySelector(".roll-engine-overlay")) {
                    const diceBtn = document.querySelector("[title*='Rolar'], [title*='Dados'], .fa-dice-d20")?.closest("button, div");
                    if (diceBtn) diceBtn.click();
                }
            }, 140);
            return false;
        }
    });

    // ========================================================================
    // 5. HUD SUPERIOR DE ÁUDIO (STOP DO REMETENTE + LOOP & CORTE GLOBAL DO GM)
    // ========================================================================
    let lastAudioSender = "";

    function updateTopAudioHud(info) {
        ensureV42CSS();
        let hud = document.getElementById("mv-top-audio-hud");
        if (!hud) {
            hud = document.createElement("div");
            hud.id = "mv-top-audio-hud";
            const prefs = getUserAudioPrefs();
            const pct = Math.round(prefs.liveMul * 100);
            const isGM = Boolean(game.user?.isGM);

            hud.innerHTML = `
                <div id="mv-tah-media"></div>
                <span class="mv-tah-badge" id="mv-tah-badge">BGM</span>
                <span class="mv-tah-name" id="mv-tah-name">Faixa</span>
                ${isGM ? `<button type="button" class="mv-tah-btn on" id="mv-tah-loop" title="Alternar Looping (GM)">🔁 ON</button>` : ""}
                <button type="button" class="mv-tah-btn stop" id="mv-tah-stop" title="Parar áudio" style="display:${isGM ? "inline-flex" : "none"};">⏹</button>
                <button type="button" class="mv-tah-btn" id="mv-tah-mute" title="Mutar só no seu PC">${pct === 0 ? "🔇" : "🔊"}</button>
                <input type="range" id="mv-tah-vol" min="0" max="100" step="2" value="${pct}" title="Seu volume local (0% a 100%)" style="width:64px;cursor:pointer;" />
                <span id="mv-tah-pct" style="font-size:10px;color:#94a3b8;min-width:26px;">${pct}%</span>
                <button type="button" class="mv-tah-btn" id="mv-tah-sb" title="Abrir Soundboard"><i class="fas fa-sliders-h"></i></button>
            `;

            let prevMul = prefs.liveMul > 0 ? prefs.liveMul : 1.0;
            hud.querySelector("#mv-tah-vol").oninput = (e) => {
                const v = Number(e.target.value) / 100;
                if (v > 0) prevMul = v;
                saveUserAudioPrefs({ liveMul: v });
                hud.querySelector("#mv-tah-pct").textContent = `${Math.round(v * 100)}%`;
                hud.querySelector("#mv-tah-mute").textContent = v === 0 ? "🔇" : "🔊";
            };
            hud.querySelector("#mv-tah-mute").onclick = () => {
                const next = getUserAudioPrefs().liveMul > 0 ? 0 : prevMul;
                saveUserAudioPrefs({ liveMul: next });
                hud.querySelector("#mv-tah-vol").value = String(Math.round(next * 100));
                hud.querySelector("#mv-tah-pct").textContent = `${Math.round(next * 100)}%`;
                hud.querySelector("#mv-tah-mute").textContent = next === 0 ? "🔇" : "🔊";
            };
            const lp = hud.querySelector("#mv-tah-loop");
            if (lp) {
                lp.onclick = () => {
                    const next = !(window.MVAudioEngine?.state?.bgmLoop !== false);
                    window.MVAudioEngine?.setLoop?.(next);
                    lp.textContent = `🔁 ${next ? "ON" : "OFF"}`;
                    lp.classList.toggle("on", next);
                };
            }
            hud.querySelector("#mv-tah-stop").onclick = () => {
                const eng = window.MVAudioEngine;
                if (!eng) return;
                if (game.user.isGM) {
                    if (eng.state.priorityActive) eng.stopPriorityTheme(false);
                    else eng.stopBgmAll(false);
                    eng.stopSfxForAll("__ALL__");
                } else {
                    eng.stopPriorityTheme(false, game.user.character);
                    eng.stopSfxForAll("__ALL__", game.user.character);
                }
                updateTopAudioHud(null);
            };
            hud.querySelector("#mv-tah-sb").onclick = () => openCompactSoundboard();
            document.body.appendChild(hud);
        }

        if (!info || !info.name) { hud.classList.remove("is-visible"); return; }

        const thumb = resolveMediaThumb(info.url || "", info.img || "");
        hud.querySelector("#mv-tah-media").innerHTML = thumb
            ? `<img class="mv-tah-thumb" src="${esc(thumb)}" />`
            : `<span class="mv-tah-icon"><i class="fas fa-music"></i></span>`;
        hud.querySelector("#mv-tah-badge").textContent = info.badge || "ÁUDIO";
        hud.querySelector("#mv-tah-name").textContent = info.name;

        const canStop = game.user?.isGM || (info.sender && info.sender === game.user?.name);
        hud.querySelector("#mv-tah-stop").style.display = canStop ? "inline-flex" : "none";

        const lp = hud.querySelector("#mv-tah-loop");
        if (lp) {
            const isL = window.MVAudioEngine?.state?.bgmLoop !== false;
            lp.textContent = `🔁 ${isL ? "ON" : "OFF"}`;
            lp.classList.toggle("on", isL);
        }
        hud.classList.add("is-visible");
    }

    function hookAudioHud() {
        const lookupMeta = (url, fallback) => {
            const gm = game.users?.find((u) => u.isGM);
            const tr = (gm?.getFlag?.(NS, HUB_FLAG)?.tracks || []).find((t) => t.url === url);
            return { name: tr?.name || fallback || "Trilha", url, img: tr?.img || "" };
        };
        const onSig = (sig) => {
            if (!sig?.cmd) return;
            lastAudioSender = sig.sender || "";
            if (sig.cmd === "play_bgm") updateTopAudioHud({ ...lookupMeta(sig.url, sig.name), badge: "BGM", sender: sig.sender });
            else if (sig.cmd === "stop_bgm") { if (!window.MVAudioEngine?.state?.priorityActive) updateTopAudioHud(null); }
            else if (sig.cmd === "play_priority") updateTopAudioHud({ ...lookupMeta(sig.url, sig.name), name: sig.name, badge: "TEMA", sender: sig.sender });
            else if (sig.cmd === "stop_priority") {
                const st = window.MVAudioEngine?.state;
                if (st?.bgmUrl) updateTopAudioHud({ ...lookupMeta(st.bgmUrl, st.bgmName), badge: "BGM", sender: "GM" });
                else updateTopAudioHud(null);
            } else if (sig.cmd === "play_sfx" && sig.loop) {
                updateTopAudioHud({ ...lookupMeta(sig.url, sig.name), name: sig.name, badge: "SFX", sender: sig.sender });
            }
        };
        const s = game.settings.settings.get(`${NS}.mvGlobalAudioStateV2`);
        if (s && !s._v42Hud) {
            const orig = s.onChange; s._v42Hud = true;
            s.onChange = (v) => { if (typeof orig === "function") orig(v); onSig(v); };
        }
        Hooks.on("updateActor", (a, ch) => { if (ch?.flags?.[NS]?.mvActorAudioPing) onSig(ch.flags[NS].mvActorAudioPing); });
    }

    // ========================================================================
    // 6. SOUNDBOARD COMPACTO TEMÁTICO + GRAVADOR DE ATALHOS
    // ========================================================================
    function openCompactSoundboard(forcedActor = null) {
        ensureV42CSS();
        const ex = document.getElementById("mv-compact-soundboard");
        if (ex) { ex.remove(); return; }

        const actor = forcedActor || canvas?.tokens?.controlled?.[0]?.actor || game.user?.character || null;
        const ca = actor?.flags?.[NS]?.charAudio || { themes: [], sfx: [] };
        const prefs = getUserAudioPrefs();
        const desk = game.user?.isGM ? getDesk() : null;
        const gmSb = desk ? (desk.gmSoundboard || []) : [];

        const box = document.createElement("div");
        box.id = "mv-compact-soundboard";
        try {
            const p = JSON.parse(localStorage.getItem(LS_SB_POS) || "null");
            if (p) { box.style.left = `${Math.max(10, Math.min(window.innerWidth - 355, p.x))}px`; box.style.top = `${Math.max(10, Math.min(window.innerHeight - 180, p.y))}px`; box.style.right = "auto"; }
        } catch (_) {}

        const tiles = [];
        (ca.themes || []).forEach((t) => {
            const th = resolveMediaThumb(t.url, t.img);
            tiles.push(`<div class="mv-csb-tile" data-kind="theme" data-url="${esc(t.url)}" data-nm="${esc(t.name)}">${th ? `<img class="bg-thumb" src="${esc(th)}" />` : ""}<span><i class="fas fa-music"></i></span><strong style="font-size:10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(t.name)}</strong><small style="font-size:8.5px;color:var(--mv-ui-p,#38bdf8);">${t.keyLabel || "2x Clique"}</small></div>`);
        });
        (ca.sfx || []).forEach((s) => {
            const th = resolveMediaThumb(s.url, s.img);
            tiles.push(`<div class="mv-csb-tile" data-kind="sfx" data-id="${esc(s.id)}" data-url="${esc(s.url)}" data-nm="${esc(s.name)}" data-loop="${s.loop ? "1" : "0"}">${th ? `<img class="bg-thumb" src="${esc(th)}" />` : ""}<span style="font-size:16px;">${esc(s.icon || "⚡")}</span><strong style="font-size:10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.name)}</strong><small style="font-size:8.5px;color:#94a3b8;">${s.keyLabel || (s.loop ? "Loop" : "1x")}</small></div>`);
        });
        gmSb.forEach((g) => {
            const th = resolveMediaThumb(g.url, g.img);
            tiles.push(`<div class="mv-csb-tile" data-kind="${g.isTheme ? "gm_theme" : "sfx"}" data-id="${esc(g.id)}" data-url="${esc(g.url)}" data-nm="${esc(g.name)}" data-loop="${g.loop ? "1" : "0"}">${th ? `<img class="bg-thumb" src="${esc(th)}" />` : ""}<span style="font-size:16px;">${esc(g.icon || "⚡")}</span><strong style="font-size:10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(g.name)}</strong><small style="font-size:8.5px;color:var(--mv-ui-p,#38bdf8);">GM</small></div>`);
        });

        box.innerHTML = `
            <div class="mv-csb-head">
                <strong style="font-size:11.5px;color:var(--mv-ui-p,#38bdf8);"><i class="fas fa-sliders-h"></i> SOUNDBOARD ${actor ? `— ${esc(actor.name)}` : ""}</strong>
                <div style="display:flex;gap:4px;">
                    <button type="button" class="mv-tah-btn stop" id="csb-stop" title="Parar Tema/SFX">⏹</button>
                    <button type="button" class="mv-tah-btn" id="csb-x">✕</button>
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:10px;background:rgba(0,0,0,0.4);padding:5px 7px;border-radius:6px;">
                <label>Tema: <b id="csb-vb-l">${Math.round(prefs.defaultBgm * 100)}%</b><input type="range" id="csb-vb" min="0" max="1" step="0.05" value="${prefs.defaultBgm}" style="width:100%;" /></label>
                <label>SFX: <b id="csb-vs-l">${Math.round(prefs.defaultSfx * 100)}%</b><input type="range" id="csb-vs" min="0" max="1" step="0.05" value="${prefs.defaultSfx}" style="width:100%;" /></label>
            </div>
            <div style="font-size:9.5px;color:#fbbf24;text-align:center;">🛡️ Dê <b>DUPLO CLIQUE</b> para disparar (evita clique acidental)</div>
            <div class="mv-csb-grid">${tiles.join("") || `<div style="grid-column:1/-1;font-size:11px;color:#94a3b8;text-align:center;padding:10px;">Configure seus sons em <b>Configurações</b> da ficha ou na aba <b>Soundboard</b> do Mestre.</div>`}</div>
        `;

        const hd = box.querySelector(".mv-csb-head");
        let dr = false, ox = 0, oy = 0;
        hd.onmousedown = (e) => { if (e.target.closest("button")) return; dr = true; ox = e.clientX - box.offsetLeft; oy = e.clientY - box.offsetTop; };
        window.addEventListener("mousemove", (e) => { if (!dr) return; box.style.left = `${Math.max(8, Math.min(window.innerWidth - 350, e.clientX - ox))}px`; box.style.top = `${Math.max(8, Math.min(window.innerHeight - 120, e.clientY - oy))}px`; box.style.right = "auto"; });
        window.addEventListener("mouseup", () => { if (!dr) return; dr = false; localStorage.setItem(LS_SB_POS, JSON.stringify({ x: box.offsetLeft, y: box.offsetTop })); });

        box.querySelector("#csb-x").onclick = () => box.remove();
        box.querySelector("#csb-stop").onclick = () => { window.MVAudioEngine?.stopPriorityTheme?.(false, actor); window.MVAudioEngine?.stopSfxForAll?.("__ALL__", actor); };
        box.querySelector("#csb-vb").oninput = (e) => { const v = Number(e.target.value); saveUserAudioPrefs({ defaultBgm: v }); box.querySelector("#csb-vb-l").textContent = `${Math.round(v * 100)}%`; };
        box.querySelector("#csb-vs").oninput = (e) => { const v = Number(e.target.value); saveUserAudioPrefs({ defaultSfx: v }); box.querySelector("#csb-vs-l").textContent = `${Math.round(v * 100)}%`; };
        box.querySelectorAll(".mv-csb-tile").forEach((t) => {
            t.ondblclick = () => {
                const p = getUserAudioPrefs();
                if (t.dataset.kind === "theme" || t.dataset.kind === "gm_theme") {
                    window.MVAudioEngine?.playPriorityTheme?.(t.dataset.url, t.dataset.nm, { loop: true, volume: p.defaultBgm, actor });
                } else {
                    window.MVAudioEngine?.playSfxForAll?.(t.dataset.url, t.dataset.nm, { sfxId: t.dataset.id, loop: t.dataset.loop === "1", volume: p.defaultSfx, actor });
                }
            };
        });
        document.body.appendChild(box);
    }

    function mountStyledChatSoundboardBtn() { return;
        const bar = document.querySelector(".mv-chat-theme-bar");
        if (!bar) return;
        bar.querySelectorAll(".mv-chat-sb-btn").forEach((old) => old.remove()); // limpa emoji antigo da v4
        if (bar.querySelector(".mv-chat-sb-pro")) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mv-chat-sb-pro";
        btn.title = "Abrir Soundboard (Temas & SFX)";
        btn.innerHTML = `<i class="fas fa-sliders-h"></i><span>SFX</span>`;
        btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openCompactSoundboard(); };
        bar.appendChild(btn);
    }

    // ========================================================================
    // 7. MODAIS CORRIGIDOS DO GM (CRIADOR DE RELATO, EXPLORADOR, MAPA, STUDIO BIB)
    // ========================================================================
    function openDarkCreateReportModal(onSaved) {
        ensureV42CSS();
        document.getElementById("mv-v3-dark-modal")?.remove();
        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card" style="width:min(620px,95vw);">
                <div class="mv-v3-dm-hd">
                    <strong>📰 CRIAR RELATO / NOTÍCIA (GRUPO: ${esc(grp)})</strong>
                    <button type="button" class="sd-btn xs danger" id="cr-x">✕</button>
                </div>
                <div class="mv-v3-dm-field"><label>Título do Relato</label><input type="text" id="cr-t" class="sd-inp" placeholder="Ex: X-FLASH #12 — Fissura Detectada no Porto" /></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <div class="mv-v3-dm-field">
                        <label>Categoria / Tag</label>
                        <select id="cr-tag" class="sd-sel">
                            <option value="ALERTA / X-FLASH">🔴 ALERTA / X-FLASH</option>
                            <option value="PISTA / BOATO">🔵 PISTA / BOATO</option>
                            <option value="RELATÓRIO D.R.A.G.O.N.">🟢 RELATÓRIO D.R.A.G.O.N.</option>
                            <option value="NOTÍCIA PÚBLICA">🟡 NOTÍCIA PÚBLICA</option>
                        </select>
                    </div>
                    <div class="mv-v3-dm-field"><label>Continente / Local</label><input type="text" id="cr-loc" class="sd-inp" value="${esc(grp)}" placeholder="Ex: Kurushimu" /></div>
                </div>
                <div class="mv-v3-dm-field"><label>URL de Imagem / Capa (Opcional)</label><input type="text" id="cr-img" class="sd-inp" placeholder="https://..." /></div>
                <div class="mv-v3-dm-field"><label>Texto Completo do Relato</label><textarea id="cr-body" class="sd-ta" rows="7" placeholder="Escreva o relato completo..."></textarea></div>
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button type="button" class="sd-btn green" id="cr-save">💾 Salvar Relato no Grupo</button>
                </div>
            </div>`;
        ov.querySelector("#cr-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        ov.querySelector("#cr-save").onclick = async () => {
            const title = ov.querySelector("#cr-t").value.trim();
            if (!title) return ui.notifications.warn("Informe um título.");
            const text = ov.querySelector("#cr-body").value.trim();
            if (!Array.isArray(desk.pinnedReports[grp])) desk.pinnedReports[grp] = [];
            desk.pinnedReports[grp].unshift({
                id: "rep-" + uid(), title,
                tag: ov.querySelector("#cr-tag").value,
                locName: ov.querySelector("#cr-loc").value.trim() || grp,
                img: ov.querySelector("#cr-img").value.trim(),
                summary: text.slice(0, 170), text
            });
            await saveDesk(desk);
            ov.remove();
            ui.notifications.info(`📰 Relato "${title}" salvo no grupo ${grp}!`);
            if (typeof onSaved === "function") onSaved();
        };
        document.body.appendChild(ov);
    }

    function openSmartReportBrowserV42(onPinned) {
        ensureV42CSS();
        document.getElementById("mv-v3-dark-modal")?.remove();
        const atlas = getAtlas();
        const byId = new Map(atlas.items.map((i) => [i.id, i]));
        const all = [];
        atlas.items.forEach((loc) => {
            const parent = loc.parentId ? byId.get(loc.parentId) : null;
            const continent = parent?.region || parent?.name || loc.region || loc.name || "Geral";
            const reps = Array.isArray(loc.reports) ? loc.reports : (Array.isArray(loc.relatos) ? loc.relatos : []);
            reps.forEach((r, idx) => all.push({
                id: r.id || `${loc.id}-r-${idx}`, locName: loc.name || "Local", continent,
                title: r.title || r.name || "Relato", tag: r.tag || r.category || "RELATO",
                text: r.text || r.content || r.summary || "", summary: r.summary || (r.text || "").slice(0, 160), img: r.img || loc.img || ""
            }));
        });

        const continents = Array.from(new Set(["TODOS", ...all.map((r) => r.continent)]));
        let selCont = "TODOS", qText = "", preview = all[0] || null;

        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card" style="width:min(940px,95vw);">
                <div class="mv-v3-dm-hd"><strong>📥 IMPORTAR RELATO DA CENTRAL (${all.length})</strong><button type="button" class="sd-btn xs danger" id="rb-x">✕</button></div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <select id="rb-c" class="sd-sel">${continents.map((c) => `<option value="${esc(c)}">🌍 ${esc(c)}</option>`).join("")}</select>
                    <input type="text" id="rb-q" class="sd-inp" placeholder="🔍 Pesquisar por continente, local, título ou texto..." style="flex:1;" />
                </div>
                <div style="display:grid;grid-template-columns:1fr 1.15fr;gap:10px;min-height:360px;">
                    <div id="rb-list" style="display:flex;flex-direction:column;gap:5px;max-height:380px;overflow-y:auto;"></div>
                    <div id="rb-prev" class="sd-box" style="max-height:380px;overflow-y:auto;"></div>
                </div>
            </div>`;

        const render = () => {
            const q = norm(qText);
            const list = all.filter((r) => (selCont === "TODOS" || r.continent === selCont) && (!q || norm(r.title).includes(q) || norm(r.locName).includes(q) || norm(r.continent).includes(q) || norm(r.text).includes(q)));
            if (!preview || !list.some((x) => x.id === preview.id)) preview = list[0] || null;

            const lEl = ov.querySelector("#rb-list");
            lEl.innerHTML = list.map((r) => `<div data-rid="${esc(r.id)}" style="padding:7px 9px;border-radius:5px;cursor:pointer;background:${preview?.id === r.id ? "color-mix(in srgb,var(--mv-ui-p,#38bdf8) 18%,#090e1c)" : "rgba(0,0,0,0.45)"};border:1px solid ${preview?.id === r.id ? "var(--mv-ui-p,#38bdf8)" : "#1e293b"};"><div style="font-size:9px;color:var(--mv-ui-p,#38bdf8);">🌍 ${esc(r.continent)} • 📍 ${esc(r.locName)}</div><strong style="font-size:11.5px;color:#fff;">${esc(r.title)}</strong></div>`).join("") || `<div style="color:#94a3b8;font-size:11px;padding:8px;">Nenhum relato encontrado.</div>`;
            lEl.querySelectorAll("[data-rid]").forEach((el) => { el.onclick = () => { preview = list.find((x) => x.id === el.dataset.rid); render(); }; });

            const pEl = ov.querySelector("#rb-prev");
            if (preview) {
                pEl.innerHTML = `<div class="sd-box-hd"><span>📖 PREVIEW</span><button type="button" class="sd-btn sm green" id="rb-pin">📌 Fixar no Grupo</button></div><div style="font-size:10px;color:#38bdf8;">🌍 ${esc(preview.continent)} • 📍 ${esc(preview.locName)} • ${esc(preview.tag)}</div><strong style="font-size:13.5px;color:#fff;">${esc(preview.title)}</strong><div style="font-size:12px;line-height:1.55;color:#cbd5e1;white-space:pre-line;">${esc(preview.text)}</div>`;
                pEl.querySelector("#rb-pin").onclick = async () => {
                    const desk = getDesk(); const grp = desk.activeGroup;
                    if (!Array.isArray(desk.pinnedReports[grp])) desk.pinnedReports[grp] = [];
                    if (!desk.pinnedReports[grp].some((x) => x.title === preview.title)) { desk.pinnedReports[grp].unshift({ ...preview }); await saveDesk(desk); }
                    ui.notifications.info(`📌 "${preview.title}" fixado no grupo ${grp}!`);
                    if (typeof onPinned === "function") onPinned();
                };
            } else pEl.innerHTML = `<div style="color:#64748b;font-size:11px;">Selecione um relato.</div>`;
        };
        ov.querySelector("#rb-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        ov.querySelector("#rb-c").onchange = (e) => { selCont = e.target.value; render(); };
        ov.querySelector("#rb-q").oninput = (e) => { qText = e.target.value; render(); };
        render();
        document.body.appendChild(ov);
    }

    function openTacticalActionMapV42() {
        ensureV42CSS();
        document.getElementById("mv-v3-dark-modal")?.remove();
        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        if (!desk.groupActionMaps[grp]) desk.groupActionMaps[grp] = { bgImg: "", scaleKm: 100, infX: 50, infY: 50, infRadiusKm: 25, pins: [] };
        const amap = desk.groupActionMaps[grp];
        if (typeof amap.infRadiusKm !== "number") amap.infRadiusKm = 25;

        let selPinId = null;
        const PIN_TYPES = { objective: { icon: "★", color: "#facc15", label: "Objetivo" }, danger: { icon: "⚠️", color: "#ef4444", label: "Perigo" }, ally: { icon: "🛡️", color: "#22c55e", label: "Aliado" }, mystery: { icon: "❓", color: "#38bdf8", label: "Pista" } };
        const bgOpts = [...getAtlas().items.filter((i) => i.img).map((i) => ({ label: `📍 ${i.name}`, url: i.img })), ...Array.from(game.scenes).filter((s) => s.background?.src).map((s) => ({ label: `🎬 ${s.name}`, url: s.background.src }))];

        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card" style="width:min(1080px,96vw);">
                <div class="mv-v3-dm-hd">
                    <strong>🗺️ MAPA DE AÇÃO — GRUPO: ${esc(grp)}</strong>
                    <div class="sd-row">
                        <select id="am-bg" class="sd-sel" style="max-width:210px;"><option value="">🖼️ Fundo: Local / Cena...</option>${bgOpts.map((b) => `<option value="${esc(b.url)}" ${amap.bgImg === b.url ? "selected" : ""}>${esc(b.label)}</option>`).join("")}</select>
                        <button type="button" class="sd-btn sm gold" id="am-cast">📢 Projetar Mapa</button>
                        <button type="button" class="sd-btn xs danger" id="am-x">✕</button>
                    </div>
                </div>
                <div class="mv-amap-v4-wrap">
                    <div class="mv-amap-v4-stage" id="am-st">
                        ${amap.bgImg ? `<img class="mv-amap-v4-bg" src="${esc(amap.bgImg)}" />` : ""}
                        <svg class="mv-amap-v4-svg" id="am-svg" viewBox="0 0 1000 625" preserveAspectRatio="none"></svg>
                        <div class="mv-amap-v4-origin" id="am-org" title="Arraste o centro de alcance">🎯</div>
                        <div id="am-pins"></div>
                    </div>
                    <div class="sd-box" style="max-height:530px;overflow-y:auto;">
                        <div class="sd-box-hd"><span>🎯 ALCANCE & PONTOS</span></div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                            <div class="mv-v3-dm-field"><label>Largura (km)</label><input type="number" id="am-sc" class="sd-inp" value="${amap.scaleKm}" min="1" /></div>
                            <div class="mv-v3-dm-field"><label>Alcance (km)</label><input type="number" id="am-rk" class="sd-inp" value="${amap.infRadiusKm}" min="1" /></div>
                        </div>
                        <div style="font-size:10px;color:#94a3b8;">Clique no mapa para marcar um ponto. Arraste 🎯 ou qualquer pino.</div>
                        <div id="am-ed"></div>
                        <div id="am-list" style="display:flex;flex-direction:column;gap:5px;"></div>
                    </div>
                </div>
            </div>`;

        const stage = ov.querySelector("#am-st"), svg = ov.querySelector("#am-svg"), org = ov.querySelector("#am-org"), pinsBox = ov.querySelector("#am-pins"), edBox = ov.querySelector("#am-ed"), listBox = ov.querySelector("#am-list");

        const render = () => {
            const ox = (amap.infX / 100) * 1000, oy = (amap.infY / 100) * 625;
            const rSvg = Math.max(16, (amap.infRadiusKm / Math.max(1, amap.scaleKm)) * 1000);
            org.style.left = `${amap.infX}%`; org.style.top = `${amap.infY}%`;

            let inner = `<circle cx="${ox}" cy="${oy}" r="${rSvg}" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="10 6" /><circle cx="${ox}" cy="${oy}" r="${rSvg * 0.5}" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="4 6" /><text x="${ox}" y="${Math.max(18, oy - rSvg - 8)}" fill="#7dd3fc" font-size="14" font-weight="bold" font-family="monospace" text-anchor="middle">ALCANCE: ${amap.infRadiusKm} km</text>`;
            (amap.pins || []).forEach((p) => {
                const px = (p.x / 100) * 1000, py = (p.y / 100) * 625;
                p._km = Math.round((Math.hypot(px - ox, py - oy) / 1000) * amap.scaleKm);
                p._ok = p._km <= amap.infRadiusKm;
                const c = p._ok ? "#22c55e" : "#f97316";
                inner += `<line x1="${ox}" y1="${oy}" x2="${px}" y2="${py}" stroke="${c}" stroke-width="1.8" stroke-dasharray="5 5" /><rect x="${(ox + px) / 2 - 32}" y="${(oy + py) / 2 - 10}" width="64" height="19" rx="4" fill="#050811" stroke="${c}" /><text x="${(ox + px) / 2}" y="${(oy + py) / 2 + 3}" fill="${c}" font-size="11.5" font-weight="bold" font-family="monospace" text-anchor="middle">${p._km} km</text>`;
            });
            svg.innerHTML = inner;

            pinsBox.innerHTML = (amap.pins || []).map((p) => { const t = PIN_TYPES[p.kind] || PIN_TYPES.objective; return `<div class="mv-amap-v4-pin ${selPinId === p.id ? "selected" : ""}" data-pid="${p.id}" style="left:${p.x}%;top:${p.y}%;--pin-c:${t.color};">${t.icon} ${esc(p.title)}</div>`; }).join("");
            const sp = (amap.pins || []).find((p) => p.id === selPinId);
            if (sp) {
                edBox.innerHTML = `<div class="mv-v3-dm-box"><div style="display:flex;justify-content:space-between;"><strong style="font-size:11px;color:var(--mv-ui-p,#38bdf8);">✏️ Editar Ponto</strong><button type="button" class="sd-btn xs" id="ep-ok">OK</button></div><input type="text" id="ep-t" class="sd-inp" value="${esc(sp.title)}" /><select id="ep-k" class="sd-sel">${Object.entries(PIN_TYPES).map(([k, v]) => `<option value="${k}" ${sp.kind === k ? "selected" : ""}>${v.icon} ${v.label}</option>`).join("")}</select><input type="text" id="ep-d" class="sd-inp" value="${esc(sp.desc || "")}" placeholder="Nota..." /></div>`;
                edBox.querySelector("#ep-t").oninput = (e) => { sp.title = e.target.value; render(); };
                edBox.querySelector("#ep-k").onchange = (e) => { sp.kind = e.target.value; render(); };
                edBox.querySelector("#ep-d").oninput = (e) => { sp.desc = e.target.value; };
                edBox.querySelector("#ep-ok").onclick = async () => { selPinId = null; await saveDesk(desk); render(); };
            } else edBox.innerHTML = "";

            listBox.innerHTML = (amap.pins || []).map((p) => { const t = PIN_TYPES[p.kind] || PIN_TYPES.objective; return `<div style="padding:5px 8px;border-radius:5px;background:rgba(0,0,0,0.45);border-left:3px solid ${t.color};display:flex;justify-content:space-between;align-items:center;"><div style="cursor:pointer;flex:1;" data-selp="${p.id}"><strong style="font-size:11px;display:block;">${t.icon} ${esc(p.title)}</strong><small style="font-size:9.5px;color:${p._ok ? "#4ade80" : "#fb923c"};">${p._km} km</small></div><button type="button" class="sd-btn xs danger" data-delp="${p.id}">✕</button></div>`; }).join("");
            listBox.querySelectorAll("[data-selp]").forEach((el) => { el.onclick = () => { selPinId = el.dataset.selp; render(); }; });
            listBox.querySelectorAll("[data-delp]").forEach((b) => { b.onclick = async () => { amap.pins = amap.pins.filter((x) => x.id !== b.dataset.delp); await saveDesk(desk); render(); }; });

            pinsBox.querySelectorAll(".mv-amap-v4-pin").forEach((el) => {
                el.onmousedown = (e) => {
                    e.stopPropagation(); const pObj = amap.pins.find((x) => x.id === el.dataset.pid); if (!pObj) return; selPinId = pObj.id;
                    const mv = (me) => { const r = stage.getBoundingClientRect(); pObj.x = Math.max(2, Math.min(98, ((me.clientX - r.left) / r.width) * 100)); pObj.y = Math.max(3, Math.min(97, ((me.clientY - r.top) / r.height) * 100)); render(); };
                    const up = async () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); await saveDesk(desk); render(); };
                    window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
                };
            });
        };

        org.onmousedown = (e) => {
            e.stopPropagation();
            const mv = (me) => { const r = stage.getBoundingClientRect(); amap.infX = Math.max(2, Math.min(98, ((me.clientX - r.left) / r.width) * 100)); amap.infY = Math.max(3, Math.min(97, ((me.clientY - r.top) / r.height) * 100)); render(); };
            const up = async () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); await saveDesk(desk); };
            window.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
        };
        stage.onclick = async (e) => {
            if (e.target.closest(".mv-amap-v4-pin, .mv-amap-v4-origin")) return;
            const r = stage.getBoundingClientRect();
            const np = { id: "pin-" + uid(), x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, title: `Ponto #${amap.pins.length + 1}`, kind: "objective", desc: "" };
            amap.pins.push(np); selPinId = np.id; await saveDesk(desk); render();
        };
        ov.querySelector("#am-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        ov.querySelector("#am-sc").onchange = async (e) => { amap.scaleKm = Math.max(1, Number(e.target.value) || 100); await saveDesk(desk); render(); };
        ov.querySelector("#am-rk").oninput = (e) => { amap.infRadiusKm = Math.max(1, Number(e.target.value) || 10); render(); };
        ov.querySelector("#am-rk").onchange = () => saveDesk(desk);
        ov.querySelector("#am-bg").onchange = async (e) => {
            amap.bgImg = e.target.value; await saveDesk(desk);
            let bg = stage.querySelector(".mv-amap-v4-bg");
            if (amap.bgImg) { if (!bg) { bg = document.createElement("img"); bg.className = "mv-amap-v4-bg"; stage.prepend(bg); } bg.src = amap.bgImg; }
            else bg?.remove();
        };
        ov.querySelector("#am-cast").onclick = async () => {
            const grpIds = getGroupPlayerUserIds(grp);
            const cl = stage.cloneNode(true); cl.style.height = "450px";
            await game.settings.set(NS, BROADCAST_KEY, { id: "bc-" + uid(), ts: Date.now(), targetUserIds: grpIds.length ? grpIds : undefined, targetUserId: grpIds.length ? undefined : "all", title: `MAPA DE AÇÃO // ${grp}`, html: cl.outerHTML });
            ui.notifications.info("📢 Mapa de Ação projetado!");
        };
        render();
        document.body.appendChild(ov);
    }

    function openStudioLibraryEditorV42(existingDoc = null, onSaved = null) {
        ensureV42CSS();
        document.getElementById("mv-v3-dark-modal")?.remove();
        const desk = getDesk();
        const folders = Array.from(new Set(["🎮 Mini-Games Solo", "👥 Mini-Games Coop", "🌐 Sites & Terminais", "📰 Notícias & Relatos", "📜 Documentos", ...(desk.libraryFolders || [])]));
        const doc = existingDoc ? foundry.utils.deepClone(existingDoc) : { id: "lib-" + uid(), title: "", category: "minigame", folder: "🎮 Mini-Games Solo", icon: "🎮", img: "", gameMode: "solo_private", closeGuard: true, content: "", gmNotes: "" };

        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card" style="width:min(820px,96vw);">
                <div class="mv-v3-dm-hd"><strong>📚 STUDIO BIBLIOTECA & MINI-GAMES</strong><button type="button" class="sd-btn xs danger" id="le-x">✕</button></div>
                <div style="display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:8px;">
                    <div class="mv-v3-dm-field"><label>Título</label><input type="text" id="le-t" class="sd-inp" value="${esc(doc.title)}" placeholder="Ex: Desarmar Núcleo da Fissura" /></div>
                    <div class="mv-v3-dm-field"><label>Categoria</label><select id="le-c" class="sd-sel"><option value="minigame" ${doc.category === "minigame" ? "selected" : ""}>🎮 Mini-Game</option><option value="html_site" ${doc.category === "html_site" ? "selected" : ""}>🌐 Site / HTML Interativo</option><option value="doc" ${doc.category === "doc" ? "selected" : ""}>📄 Documento</option><option value="news" ${doc.category === "news" ? "selected" : ""}>📰 Notícia</option><option value="image" ${doc.category === "image" ? "selected" : ""}>🖼️ Imagem</option></select></div>
                    <div class="mv-v3-dm-field"><label>Pasta</label><div style="display:flex;gap:4px;"><select id="le-f" class="sd-sel" style="flex:1;">${folders.map((f) => `<option value="${esc(f)}" ${doc.folder === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select><button type="button" class="sd-btn sm" id="le-nf">+</button></div></div>
                </div>
                <div style="display:grid;grid-template-columns:auto 1fr 1.2fr;gap:8px;">
                    <div class="mv-v3-dm-field"><label>Ícone</label><select id="le-ic" class="sd-sel">${LIB_ICON_PRESETS.map((i) => `<option value="${i}" ${doc.icon === i ? "selected" : ""}>${i}</option>`).join("")}</select></div>
                    <div class="mv-v3-dm-field"><label>URL Imagem / Capa</label><input type="text" id="le-im" class="sd-inp" value="${esc(doc.img || "")}" placeholder="https://..." /></div>
                    <div class="mv-v3-dm-field"><label>Modo de Mini-Game</label><select id="le-m" class="sd-sel"><option value="solo_private" ${doc.gameMode === "solo_private" ? "selected" : ""}>🔒 Solo Privado (Jogador + GM)</option><option value="spectate_one_plays" ${doc.gameMode === "spectate_one_plays" ? "selected" : ""}>👁️ Palco Espectador (Todos veem, 1 joga)</option><option value="coop_all" ${doc.gameMode === "coop_all" ? "selected" : ""}>👥 Todos Veem & Jogam</option></select></div>
                </div>
                <label style="font-size:11px;color:#fde047;display:flex;gap:6px;align-items:center;"><input type="checkbox" id="le-g" ${doc.closeGuard !== false ? "checked" : ""} /> 🛡️ Trava Anti-Fechamento (exige 2 cliques para fechar)</label>
                <div class="mv-v3-dm-field"><label>Código / Conteúdo (HTML + CSS + JS)</label><textarea id="le-b" class="sd-ta" rows="9" style="font-family:monospace;">${esc(doc.content || "")}</textarea></div>
                <div class="mv-v3-dm-field"><label>📋 Notas do Mestre (visível só p/ GM abaixo do código)</label><textarea id="le-n" class="sd-ta" rows="2">${esc(doc.gmNotes || "")}</textarea></div>
                <div style="display:flex;justify-content:flex-end;"><button type="button" class="sd-btn green" id="le-sv">💾 Salvar na Biblioteca</button></div>
            </div>`;
        ov.querySelector("#le-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        ov.querySelector("#le-nf").onclick = () => { const nf = prompt("Nome da nova pasta:"); if (!nf?.trim()) return; const opt = new Option(nf.trim(), nf.trim(), true, true); ov.querySelector("#le-f").appendChild(opt); };
        ov.querySelector("#le-sv").onclick = async () => {
            const title = ov.querySelector("#le-t").value.trim(); if (!title) return ui.notifications.warn("Informe um título.");
            const fresh = getDesk();
            const f = ov.querySelector("#le-f").value;
            if (!fresh.libraryFolders.includes(f)) fresh.libraryFolders.push(f);
            Object.assign(doc, { title, category: ov.querySelector("#le-c").value, folder: f, icon: ov.querySelector("#le-ic").value, img: ov.querySelector("#le-im").value.trim(), gameMode: ov.querySelector("#le-m").value, closeGuard: ov.querySelector("#le-g").checked, content: ov.querySelector("#le-b").value, gmNotes: ov.querySelector("#le-n").value });
            const idx = fresh.library.findIndex((x) => x.id === doc.id);
            if (idx >= 0) fresh.library[idx] = doc; else fresh.library.unshift(doc);
            await saveDesk(fresh); ov.remove();
            if (typeof onSaved === "function") onSaved();
        };
        document.body.appendChild(ov);
    }

    // ========================================================================
    // 8. SUB-ABAS UPGRADED NA CENTRAL (CENAS LAZY-LOAD, CADERNO EM PASTAS, SOUNDBOARD GM)
    // ========================================================================
    const openSceneFolders = new Set();
    let lazySceneSearch = "";
    let nbActiveFolder = "Geral";
    let nbActiveNoteId = null;
    let gmSbActorSearch = "";

    function renderLazyScenesView(ws) {
        const desk = getDesk();
        const hub = game.user.getFlag(NS, HUB_FLAG) || { tracks: [], todayScenes: [], sceneAudioMap: {} };
        const grp = desk.activeGroup || "Geral";
        const favs = grp === "Geral" ? (hub.todayScenes || []) : (desk.groupFavScenes?.[grp] || []);
        const q = lazySceneSearch.toLowerCase();

        const byFolder = new Map();
        Array.from(game.scenes).forEach((sc) => {
            const fn = sc.folder?.name || "Sem Pasta (Raiz)";
            if (q && !sc.name.toLowerCase().includes(q) && !fn.toLowerCase().includes(q)) return;
            if (!byFolder.has(fn)) byFolder.set(fn, []);
            byFolder.get(fn).push(sc);
        });

        let foldersHtml = "";
        byFolder.forEach((scenes, folderName) => {
            const isOpen = Boolean(q) || openSceneFolders.has(folderName);
            foldersHtml += `
                <div class="mv-lazy-folder-hd" data-lf="${esc(folderName)}">
                    <span>${isOpen ? "▼" : "▶"} 📁 ${esc(folderName)}</span>
                    <span style="font-size:10px;color:var(--mv-ui-p,#38bdf8);">${scenes.length} cena(s)</span>
                </div>`;
            if (isOpen) {
                foldersHtml += `<div class="mv-lazy-folder-body">
                    ${scenes.map((sc) => {
                        const isFav = favs.includes(sc.id);
                        const linked = hub.sceneAudioMap?.[sc.id] || "";
                        return `
                        <div class="sd-quick-scene ${sc.active ? "is-active" : ""}">
                            <img loading="lazy" decoding="async" src="${esc(sc.background?.src || sc.thumb || "icons/svg/mountain.svg")}" />
                            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                                    <strong style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sc.name)} ${sc.active ? "🟢" : ""}</strong>
                                    <button type="button" class="sd-btn xs" data-lz-fav="${sc.id}" style="color:${isFav ? "#facc15" : "#64748b"} !important;">${isFav ? "★" : "☆"}</button>
                                </div>
                                <div class="sd-row" style="gap:4px;">
                                    <button type="button" class="sd-btn xs green" data-lz-act="${sc.id}">Ativar</button>
                                    <button type="button" class="sd-btn xs" data-lz-view="${sc.id}">Ver</button>
                                </div>
                                <select class="sd-sel" data-lz-aud="${sc.id}" style="width:100%;font-size:10px !important;padding:2px 4px !important;">
                                    <option value="">🎵 Vincular música...</option>
                                    <option value="__CLR__">❌ Remover</option>
                                    ${(hub.tracks || []).map((t) => `<option value="${esc(t.url)}" ${linked === t.url ? "selected" : ""}>${AUDIO_TYPES[t.iconType]?.icon || "🎵"} ${esc(t.name)}</option>`).join("")}
                                </select>
                            </div>
                        </div>`;
                    }).join("")}
                </div>`;
            }
        });

        ws.dataset.v42Mode = "lazy_scenes";
        ws.innerHTML = `
            <div class="sd-box">
                <div class="sd-box-hd">
                    <span>🎬 CENAS POR PASTA (CARREGAMENTO LEVE) — ★ Grupo "${esc(grp)}"</span>
                    <input type="text" id="lz-sc-q" class="sd-inp" value="${esc(lazySceneSearch)}" placeholder="🔍 Buscar cena ou pasta..." style="width:230px;" />
                </div>
                <div style="max-height:58vh;overflow-y:auto;">${foldersHtml || `<div style="color:#94a3b8;font-size:11px;">Nenhuma cena encontrada.</div>`}</div>
            </div>`;

        const qIn = ws.querySelector("#lz-sc-q");
        qIn.oninput = (e) => { lazySceneSearch = e.target.value; renderLazyScenesView(ws); };
        if (lazySceneSearch) { qIn.focus(); qIn.setSelectionRange(qIn.value.length, qIn.value.length); }

        ws.querySelectorAll("[data-lf]").forEach((h) => {
            h.onclick = () => {
                const fn = h.dataset.lf;
                if (openSceneFolders.has(fn)) openSceneFolders.delete(fn); else openSceneFolders.add(fn);
                renderLazyScenesView(ws);
            };
        });
        ws.querySelectorAll("[data-lz-act]").forEach((b) => {
            b.onclick = async () => {
                const sc = game.scenes.get(b.dataset.lzAct); if (!sc) return;
                await sc.activate();
                const u = hub.sceneAudioMap?.[sc.id];
                if (u) { const t = (hub.tracks || []).find((x) => x.url === u); window.MVAudioEngine?.playBgmForAll?.(u, t?.name || "Tema da Cena"); }
                renderLazyScenesView(ws);
            };
        });
        ws.querySelectorAll("[data-lz-view]").forEach((b) => { b.onclick = () => game.scenes.get(b.dataset.lzView)?.view(); });
        ws.querySelectorAll("[data-lz-fav]").forEach((b) => {
            b.onclick = async () => {
                if (grp === "Geral") {
                    const arr = hub.todayScenes || (hub.todayScenes = []);
                    const i = arr.indexOf(b.dataset.lzFav); if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.lzFav);
                    await game.user.setFlag(NS, HUB_FLAG, hub);
                } else {
                    const fresh = getDesk();
                    if (!fresh.groupFavScenes) fresh.groupFavScenes = {};
                    const arr = fresh.groupFavScenes[grp] || (fresh.groupFavScenes[grp] = []);
                    const i = arr.indexOf(b.dataset.lzFav); if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.lzFav);
                    await saveDesk(fresh);
                }
                renderLazyScenesView(ws);
            };
        });
        ws.querySelectorAll("[data-lz-aud]").forEach((sel) => {
            sel.onchange = async () => {
                if (!hub.sceneAudioMap) hub.sceneAudioMap = {};
                hub.sceneAudioMap[sel.dataset.lzAud] = sel.value === "__CLR__" ? "" : sel.value;
                await game.user.setFlag(NS, HUB_FLAG, hub);
                renderLazyScenesView(ws);
            };
        });
    }

    function renderNotebookView(ws) {
        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        if (!desk.notebooks[grp]) {
            desk.notebooks[grp] = { folders: ["🎯 Sessão Atual", "⏭️ Pós-Sessão", "📌 Improviso & Segredos"], notes: [] };
        }
        const nb = desk.notebooks[grp];
        if (!nb.folders.includes(nbActiveFolder)) nbActiveFolder = nb.folders[0];
        const folderNotes = nb.notes.filter((n) => n.folder === nbActiveFolder);
        let curNote = nb.notes.find((n) => n.id === nbActiveNoteId) || folderNotes[0] || null;
        if (curNote) nbActiveNoteId = curNote.id;

        ws.dataset.v42Mode = "notebook";
        ws.innerHTML = `
            <div style="display:grid;grid-template-columns:250px 1fr;gap:12px;min-height:420px;">
                <div class="sd-box">
                    <div class="sd-box-hd">
                        <span>📁 CADERNO (${esc(grp)})</span>
                        <button type="button" class="sd-btn xs" id="nb-new-f">+ Pasta</button>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:4px;">
                        ${nb.folders.map((f) => {
                            const cnt = nb.notes.filter((n) => n.folder === f).length;
                            return `<button type="button" class="sd-btn sm ${nbActiveFolder === f ? "active" : ""}" data-nbf="${esc(f)}" style="justify-content:space-between;"><span>${esc(f)}</span><small>${cnt}</small></button>`;
                        }).join("")}
                    </div>
                    <div class="sd-box-hd" style="margin-top:6px;">
                        <span>📄 NOTAS</span>
                        <button type="button" class="sd-btn xs green" id="nb-new-n">+ Nota</button>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:4px;max-height:240px;overflow-y:auto;">
                        ${folderNotes.map((n) => `<button type="button" class="sd-btn sm ${curNote?.id === n.id ? "gold" : ""}" data-nbn="${n.id}" style="justify-content:flex-start;overflow:hidden;text-overflow:ellipsis;">📄 ${esc(n.title || "Sem título")}</button>`).join("") || `<div style="font-size:10.5px;color:#64748b;">Pasta vazia. Clique em + Nota.</div>`}
                    </div>
                </div>

                <div class="sd-box">
                    ${curNote ? `
                    <div class="sd-box-hd">
                        <input type="text" id="nb-title" class="sd-inp" value="${esc(curNote.title)}" placeholder="Título da anotação..." style="flex:1;font-weight:700;" />
                        <select id="nb-movef" class="sd-sel">${nb.folders.map((f) => `<option value="${esc(f)}" ${curNote.folder === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>
                        <button type="button" class="sd-btn sm green" id="nb-save">💾 Salvar</button>
                        <button type="button" class="sd-btn sm danger" id="nb-del">🗑️</button>
                    </div>
                    <textarea id="nb-body" class="sd-ta" rows="16" style="width:100%;box-sizing:border-box;resize:vertical;" placeholder="Anotações livres do Mestre...">${esc(curNote.body || "")}</textarea>
                    ` : `<div style="padding:30px;text-align:center;color:#94a3b8;">Selecione ou crie uma <b>+ Nota</b> à esquerda para começar suas anotações do grupo <b>${esc(grp)}</b>.</div>`}
                </div>
            </div>`;

        ws.querySelector("#nb-new-f").onclick = async () => {
            const f = prompt("Nome da nova pasta de anotações:");
            if (!f?.trim() || nb.folders.includes(f.trim())) return;
            nb.folders.push(f.trim()); nbActiveFolder = f.trim();
            await saveDesk(desk); renderNotebookView(ws);
        };
        ws.querySelector("#nb-new-n").onclick = async () => {
            const nn = { id: "nt-" + uid(), folder: nbActiveFolder, title: `Nota #${nb.notes.length + 1}`, body: "" };
            nb.notes.unshift(nn); nbActiveNoteId = nn.id;
            await saveDesk(desk); renderNotebookView(ws);
        };
        ws.querySelectorAll("[data-nbf]").forEach((b) => { b.onclick = () => { nbActiveFolder = b.dataset.nbf; nbActiveNoteId = null; renderNotebookView(ws); }; });
        ws.querySelectorAll("[data-nbn]").forEach((b) => { b.onclick = () => { nbActiveNoteId = b.dataset.nbn; renderNotebookView(ws); }; });

        if (curNote) {
            ws.querySelector("#nb-save").onclick = async () => {
                curNote.title = ws.querySelector("#nb-title").value.trim() || "Sem título";
                curNote.folder = ws.querySelector("#nb-movef").value;
                curNote.body = ws.querySelector("#nb-body").value;
                nbActiveFolder = curNote.folder;
                await saveDesk(desk);
                ui.notifications.info(`💾 Nota "${curNote.title}" salva!`);
                renderNotebookView(ws);
            };
            ws.querySelector("#nb-del").onclick = async () => {
                if (!confirm("Apagar esta anotação?")) return;
                nb.notes = nb.notes.filter((x) => x.id !== curNote.id);
                nbActiveNoteId = null;
                await saveDesk(desk); renderNotebookView(ws);
            };
        }
    }

    function renderGmSoundboardConfigTab(ws) {
        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        const q = norm(gmSbActorSearch);
        const matchedActors = q
            ? game.actors.contents.filter((a) => norm(a.name).includes(q) && (a.flags?.[NS]?.charAudio?.themes?.length || a.flags?.[NS]?.charAudio?.sfx?.length)).slice(0, 12)
            : game.actors.contents.filter((a) => a.flags?.[NS]?.charAudio?.themes?.length || a.flags?.[NS]?.charAudio?.sfx?.length).slice(0, 12);

        ws.dataset.v42Mode = "gm_soundboard";
        ws.innerHTML = `
            <div class="sd-split">
                <div class="sd-box">
                    <div class="sd-box-hd">
                        <span>🎛️ SOUNDBOARD DO MESTRE (${desk.gmSoundboard.length})</span>
                        <div class="sd-row">
                            <button type="button" class="sd-btn sm active" id="gsb-add">+ Novo Som</button>
                            <button type="button" class="sd-btn sm gold" id="gsb-pop">🪟 Abrir Compacto</button>
                        </div>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:7px;max-height:52vh;overflow-y:auto;">
                        ${desk.gmSoundboard.map((s) => {
                            const th = resolveMediaThumb(s.url, s.img);
                            return `
                            <div class="mv-csb-tile" data-gsb-play="${s.id}" title="DUPLO CLIQUE para disparar para a mesa">
                                ${th ? `<img class="bg-thumb" src="${esc(th)}" />` : ""}
                                <span style="font-size:18px;">${esc(s.icon || "⚡")}</span>
                                <strong style="font-size:10.5px;">${esc(s.name)}</strong>
                                <small style="font-size:9px;color:#94a3b8;">${s.isTheme ? "Tema" : (s.loop ? "Loop" : "1x")} • ${esc(s.group || "Geral")}</small>
                                <button type="button" class="sd-btn xs danger" data-gsb-del="${s.id}" style="position:absolute;top:4px;right:4px;padding:1px 5px !important;">✕</button>
                            </div>`;
                        }).join("") || `<div style="grid-column:1/-1;color:#94a3b8;font-size:11px;text-align:center;padding:12px;">Clique em <b>+ Novo Som</b> ou puxe de qualquer ficha à direita!</div>`}
                    </div>
                </div>

                <div class="sd-box">
                    <div class="sd-box-hd"><span>📂 PUXAR SONS DE QUALQUER FICHA</span></div>
                    <input type="text" id="gsb-aq" class="sd-inp" value="${esc(gmSbActorSearch)}" placeholder="🔍 Pesquisar nome da ficha..." />
                    <div style="display:flex;flex-direction:column;gap:6px;max-height:48vh;overflow-y:auto;">
                        ${matchedActors.map((a) => {
                            const ca = a.flags?.[NS]?.charAudio || { themes: [], sfx: [] };
                            return `
                            <div style="padding:7px 9px;background:rgba(0,0,0,0.45);border:1px solid #1e293b;border-radius:6px;display:flex;flex-direction:column;gap:5px;">
                                <strong style="font-size:11.5px;color:var(--mv-ui-p,#38bdf8);">${esc(a.name)}</strong>
                                <div class="sd-row">
                                    ${(ca.themes || []).map((t) => `<button type="button" class="sd-btn xs gold" data-pull-th="${esc(t.url)}" data-pull-nm="${esc(a.name + " — " + t.name)}">+ 🎭 ${esc(t.name)}</button>`).join("")}
                                    ${(ca.sfx || []).map((s) => `<button type="button" class="sd-btn xs" data-pull-sfx="${esc(s.url)}" data-pull-nm="${esc(s.name)}" data-pull-ic="${esc(s.icon || "⚡")}" data-pull-lp="${s.loop ? "1" : "0"}">+ ${esc(s.icon || "⚡")} ${esc(s.name)}</button>`).join("")}
                                </div>
                            </div>`;
                        }).join("") || `<div style="font-size:11px;color:#64748b;">Nenhuma ficha com músicas/SFX cadastrados encontrada.</div>`}
                    </div>
                </div>
            </div>`;

        ws.querySelector("#gsb-pop").onclick = () => openCompactSoundboard();
        ws.querySelector("#gsb-aq").oninput = (e) => { gmSbActorSearch = e.target.value; renderGmSoundboardConfigTab(ws); };
        ws.querySelector("#gsb-add").onclick = () => {
            const name = prompt("Nome do som / SFX:"); if (!name?.trim()) return;
            const url = prompt("Link YouTube, Suno ou .MP3:"); if (!url?.trim()) return;
            const img = prompt("URL da imagem (opcional — YouTube puxa thumb automático):", "") || "";
            const isLoop = confirm("OK = Efeito Duradouro (Loop) | Cancelar = Efeito Imediato (1x)");
            desk.gmSoundboard.unshift({ id: "gsb-" + uid(), name: name.trim(), url: url.trim(), img: img.trim(), icon: isLoop ? "🌧️" : "⚡", loop: isLoop, isTheme: false, group: grp });
            saveDesk(desk).then(() => renderGmSoundboardConfigTab(ws));
        };
        ws.querySelectorAll("[data-gsb-play]").forEach((tile) => {
            tile.ondblclick = (e) => {
                if (e.target.closest("[data-gsb-del]")) return;
                const s = desk.gmSoundboard.find((x) => x.id === tile.dataset.gsbPlay);
                if (!s) return;
                if (s.isTheme) window.MVAudioEngine?.playPriorityTheme?.(s.url, s.name, { loop: true });
                else window.MVAudioEngine?.playSfxForAll?.(s.url, s.name, { sfxId: s.id, loop: Boolean(s.loop) });
            };
        });
        ws.querySelectorAll("[data-gsb-del]").forEach((b) => {
            b.onclick = async (e) => { e.stopPropagation(); desk.gmSoundboard = desk.gmSoundboard.filter((x) => x.id !== b.dataset.gsbDel); await saveDesk(desk); renderGmSoundboardConfigTab(ws); };
        });
        ws.querySelectorAll("[data-pull-th]").forEach((b) => {
            b.onclick = async () => { desk.gmSoundboard.unshift({ id: "gsb-" + uid(), name: b.dataset.pullNm, url: b.dataset.pullTh, img: "", icon: "🎭", loop: true, isTheme: true, group: grp }); await saveDesk(desk); renderGmSoundboardConfigTab(ws); };
        });
        ws.querySelectorAll("[data-pull-sfx]").forEach((b) => {
            b.onclick = async () => { desk.gmSoundboard.unshift({ id: "gsb-" + uid(), name: b.dataset.pullNm, url: b.dataset.pullSfx, img: "", icon: b.dataset.pullIc, loop: b.dataset.pullLp === "1", isTheme: false, group: grp }); await saveDesk(desk); renderGmSoundboardConfigTab(ws); };
        });
    }

    // ========================================================================
    // 9. WIRING LEVE NA ABA 🎯 SESSÃO (SEM LAG!)
    // ========================================================================
    let activeV42CustomTab = ""; // "" | "lazy_scenes" | "notebook" | "gm_soundboard"

    function wireSessionV42() {
        const pane = document.getElementById("mv-session-desk-pane");
        if (!pane || !pane.closest(".at31-shell.mv-sd-active")) return;
        const ws = pane.querySelector(".sd-workspace");
        if (!ws) return;

        // 1) Adiciona sub-aba "🎛️ Soundboard" e intercepta Cenas (Lazy) e Notas (Caderno em Pastas)
        const navRow = pane.querySelector(".sd-topstrip")?.children?.[0];
        if (navRow && !navRow.dataset.v42Wired) {
            navRow.dataset.v42Wired = "1";

            const sbTab = document.createElement("button");
            sbTab.type = "button";
            sbTab.className = "sd-btn";
            sbTab.innerHTML = `<i class="fas fa-sliders-h"></i> Soundboard`;
            sbTab.onclick = () => {
                activeV42CustomTab = "gm_soundboard";
                navRow.querySelectorAll(".sd-btn").forEach((b) => b.classList.remove("active"));
                sbTab.classList.add("active");
                renderGmSoundboardConfigTab(ws);
            };
            navRow.appendChild(sbTab);

            // Intercepta clique na aba Cenas -> abre Pastas Fechadas com Lazy-Load!
            const cenasBtn = navRow.querySelector('[data-sub="cenas"]');
            if (cenasBtn) {
                cenasBtn.onclick = (e) => {
                    e.preventDefault(); e.stopPropagation();
                    activeV42CustomTab = "lazy_scenes";
                    navRow.querySelectorAll(".sd-btn").forEach((b) => b.classList.remove("active"));
                    cenasBtn.classList.add("active");
                    renderLazyScenesView(ws);
                };
            }

            // Intercepta clique na aba Notas & Pós -> abre Caderno com Pastas (sem Briefing IA)!
            const notasBtn = navRow.querySelector('[data-sub="notas"]');
            if (notasBtn) {
                notasBtn.onclick = (e) => {
                    e.preventDefault(); e.stopPropagation();
                    activeV42CustomTab = "notebook";
                    navRow.querySelectorAll(".sd-btn").forEach((b) => b.classList.remove("active"));
                    notasBtn.classList.add("active");
                    renderNotebookView(ws);
                };
            }

            // Outras abas limpam a flag custom
            navRow.querySelectorAll('[data-sub="mesa"], [data-sub="musicas"], [data-sub="biblioteca"]').forEach((b) => {
                b.addEventListener("click", () => { activeV42CustomTab = ""; }, true);
            });
        }

        // 2) Reconecta os 4 botões que estavam quebrados na v4 (Mapa, Relatos, Criar Relato e Biblioteca)
        const mapBtn = Array.from(pane.querySelectorAll("button")).find((b) => /Mapa de A[çc][ãa]o/i.test(b.textContent || ""));
        if (mapBtn && !mapBtn.dataset.v42Ok) { mapBtn.dataset.v42Ok = "1"; mapBtn.onclick = openTacticalActionMapV42; }

        const pullRep = pane.querySelector("#pr-pick-atlas");
        if (pullRep && !pullRep.dataset.v42Ok) { pullRep.dataset.v42Ok = "1"; pullRep.onclick = () => openSmartReportBrowserV42(); }

        const newRep = pane.querySelector("#pr-new-custom");
        if (newRep && !newRep.dataset.v42Ok) { newRep.dataset.v42Ok = "1"; newRep.onclick = () => openDarkCreateReportModal(); }

        const libNew = pane.querySelector("#sd-lib-new");
        if (libNew && !libNew.dataset.v42Ok) { libNew.dataset.v42Ok = "1"; libNew.onclick = () => openStudioLibraryEditorV42(null, () => pane.querySelector('[data-sub="biblioteca"]')?.click()); }

        pane.querySelectorAll("[data-lib-edit]").forEach((b) => {
            if (b.dataset.v42Ok) return; b.dataset.v42Ok = "1";
            b.onclick = () => {
                const doc = (getDesk().library || []).find((x) => x.id === b.dataset.libEdit);
                if (doc) openStudioLibraryEditorV42(doc, () => pane.querySelector('[data-sub="biblioteca"]')?.click());
            };
        });

        // Trava anti-fechamento + Modo Espectador no overlay de broadcast
        const ov = document.getElementById("mv-live-broadcast-ov");
        if (ov && !ov.dataset.v42Guard) {
            ov.dataset.v42Guard = "1";
            const xBtn = ov.querySelector(".mv-bc-close, .mv-bc-x");
            if (xBtn) {
                xBtn.classList.add("mv-guard-close-btn");
                let tm = null;
                const orig = xBtn.onclick;
                xBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (xBtn.dataset.armed === "1") { clearTimeout(tm); if (typeof orig === "function") orig(e); else ov.remove(); return; }
                    xBtn.dataset.armed = "1"; xBtn.classList.add("armed"); xBtn.textContent = "⚠️ Clique de novo p/ fechar";
                    tm = setTimeout(() => { xBtn.dataset.armed = "0"; xBtn.classList.remove("armed"); xBtn.textContent = "✕ Fechar"; }, 3500);
                };
                ov.onclick = null;
            }
            const val = game.settings.get(NS, BROADCAST_KEY) || {};
            if (val.gameMode === "spectate_one_plays" && val.activePlayerUserId && val.activePlayerUserId !== game.user?.id && !game.user?.isGM) {
                const body = ov.querySelector(".mv-bc-body");
                if (body) {
                    body.style.position = "relative";
                    const nm = game.users.get(val.activePlayerUserId)?.name || "Jogador";
                    body.insertAdjacentHTML("afterbegin", `<div class="mv-spectator-banner">👁️ MODO ESPECTADOR — Apenas ${esc(nm)} controla este mini-game agora</div><div class="mv-spectator-shield"></div>`);
                }
            }
        }
    }

    // Aplica lazy-loading nativo nas imagens da Central MV para reduzir travamento
    function optimizeCentralImages() {
        document.querySelectorAll(".at31-shell img:not([loading])").forEach((img) => {
            img.loading = "lazy";
            img.decoding = "async";
        });
    }

    const boot = () => {
        ensureV42CSS();
        hookAudioHud();
        mountStyledChatSoundboardBtn();
        applyMenuWallpaperAndSkipLoading();
        applyUserLocalAudioMultiplier(getUserAudioPrefs().liveMul);
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    // Único timer leve (800ms) para manter tudo sincronizado sem pesar o navegador
    setInterval(() => {
        mountStyledChatSoundboardBtn();
        applyMenuWallpaperAndSkipLoading();
        optimizeCentralImages();
        if (game.user?.isGM) wireSessionV42();
    }, 800);

    window.MVSoundboard = { open: openCompactSoundboard, openActionMap: openTacticalActionMapV42, openLibraryStudio: openStudioLibraryEditorV42 };
    console.log("Central MV | 🚀 Patch v4.2 (Estável, Cenas Lazy, Caderno em Pastas, Chat /r & Soundboard GM) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 14_sessao_patch_v4_hud.js:", err);
    }
}
