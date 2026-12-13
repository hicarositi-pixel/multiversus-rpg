// Absorvido automaticamente de: Patch v5 (Perfil Chat, Brasões 8%, Rolagem Parcial Glitch & Requisição) (id: MO3DiNflZNy3ebim)
// Grupo: chatGlobalUI
export function initChatPatchV5Perfil() {
    try {
// ============================================================================
// MULTIVERSUS — PATCH v5 ADD-ON
// • Barra do Chat Pro c/ legenda + tooltip: [Rolar] [3D] [SFX] [Perfil] [Tema]
// • Perfil de Chat (Central MV + Multi-Fichas + Ocultar + >10 agrupado + 64px cache)
// • Marca D'água Viva por Facção (8% opacidade) em falas e rolagens
// • Rolagens Parciais do Mestre (padrão GM) c/ Revelação por Conjunto no Chat
// • Animação Glitch de Tensão (3D Glitch & Arcade 8-Bit Glitch) p/ rolagens GM
// • Requisitar Rolagem (Grupo Ativo / Jogador / Todos) direto no Roll Engine
// ============================================================================
(() => {
    if (window._mvPatchV5MasterLoaded) return;
    window._mvPatchV5MasterLoaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const DESK_FLAG = "mvSessionDeskV1";
    const ROLL_REQ_KEY = "mvRollRequestV5";
    const GLITCH_CAST_KEY = "mvGlitchRollCastV5";
    const LS_CHAT_ID_KEY = "mv_chat_identity_v5";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => Math.random().toString(36).slice(2, 10);

    // ========================================================================
    // 1. CACHE LEVE DE THUMBNAILS (64px EM MEMÓRIA — ZERO PESO NO CHAT)
    // ========================================================================
    const thumbCache = new Map();
    function getOptimizedThumbUrl(src) {
        if (!src) return "";
        if (thumbCache.has(src)) return thumbCache.get(src);
        thumbCache.set(src, src); // retorna imediato enquanto reduz em background
        try {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                if (img.naturalWidth <= 96 && img.naturalHeight <= 96) return;
                const c = document.createElement("canvas");
                c.width = 64; c.height = 64;
                const ctx = c.getContext("2d");
                const side = Math.min(img.naturalWidth, img.naturalHeight);
                const sx = (img.naturalWidth - side) / 2;
                const sy = (img.naturalHeight - side) / 2;
                ctx.drawImage(img, sx, sy, side, side, 0, 0, 64, 64);
                c.toBlob((blob) => {
                    if (blob) thumbCache.set(src, URL.createObjectURL(blob));
                }, "image/webp", 0.72);
            };
            img.src = src;
        } catch (_) {}
        return src;
    }

    // ========================================================================
    // 2. IDENTIDADE DE CHAT & BANCO DA CENTRAL MV (FACÇÕES + BRASÕES)
    // ========================================================================
    function getAtlas() {
        const d = game.settings.get(NS, ATLAS_KEY) || {};
        return {
            factions: Array.isArray(d.factions) ? d.factions : [],
            npcs: Array.isArray(d.npcs) ? d.npcs : [],
            players: Array.isArray(d.players) ? d.players : []
        };
    }

    function findFactionByName(facName) {
        if (!facName) return null;
        const t = norm(facName);
        return getAtlas().factions.find((f) => norm(f?.name) === t || norm(f?.name).includes(t)) || null;
    }

    function resolveEntityFromCentral(nameOrActor) {
        const atlas = getAtlas();
        const actor = typeof nameOrActor === "string"
            ? game.actors?.find((a) => norm(a.name) === norm(nameOrActor))
            : nameOrActor;
        const name = typeof nameOrActor === "string" ? nameOrActor : (actor?.name || "");
        if (!name) return null;

        const t = norm(name);
        const centralNpc = atlas.npcs.find((n) => norm(n?.name) === t)
            || atlas.players.find((p) => norm(p?.name) === t);

        const facName = centralNpc?.factionName || actor?.flags?.[NS]?.factionName || "";
        const facObj = findFactionByName(facName);
        const emblem = facObj?.emblem || facObj?.img || "";
        const img = centralNpc?.iconImg || centralNpc?.img || actor?.img || "";

        return {
            name: centralNpc?.name || name,
            title: centralNpc?.title || "",
            img,
            factionName: facObj?.name || facName || "",
            factionEmblem: emblem,
            actorId: actor?.id || null,
            fromCentral: Boolean(centralNpc)
        };
    }

    function getSavedChatIdentity() {
        try {
            const flagVal = game.user?.getFlag?.(NS, "mvChatIdentityV5");
            if (flagVal && typeof flagVal === "object") return flagVal;
            const local = JSON.parse(localStorage.getItem(LS_CHAT_ID_KEY) || "null");
            if (local) return local;
        } catch (_) {}
        // Padrão: ficha vinculada do jogador (se não for GM)
        if (!game.user?.isGM && game.user?.character) {
            const ent = resolveEntityFromCentral(game.user.character);
            if (ent) return { hidden: false, ...ent };
        }
        return { hidden: false, name: "", img: "", factionName: "", factionEmblem: "", actorId: null };
    }

    async function saveChatIdentity(idObj) {
        localStorage.setItem(LS_CHAT_ID_KEY, JSON.stringify(idObj));
        try { await game.user?.setFlag?.(NS, "mvChatIdentityV5", idObj); } catch (_) {}
    }

    function detectThemeKey() {
        const saved = game.user?.getFlag?.(NS, "mainUiTheme") || localStorage.getItem("mv_account_theme_v2") || "auto";
        if (saved && saved !== "auto") return saved;
        return game.user?.character?.flags?.[NS]?.sheetConfig?.theme || "terminal";
    }

    // ========================================================================
    // 3. CSS v5 (BARRA COM LEGENDAS, MARCA D'ÁGUA 8%, PARCIAL & GLITCH)
    // ========================================================================
    function ensureV5CSS() {
        if (document.getElementById("mv-patch-v5-css")) return;
        const st = document.createElement("style");
        st.id = "mv-patch-v5-css";
        st.textContent = `
            /* --- BARRA SUPERIOR DO CHAT COM LEGENDAS & TOOLTIP --- */
            .mv-chat-actions-v5 {
                display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0;
            }
            .mv-v5-cbtn {
                pointer-events: auto !important; cursor: pointer !important;
                width: auto !important; min-width: 34px !important; height: 32px !important;
                padding: 2px 5px !important;
                border-radius: var(--mv-ui-rad, 5px) !important;
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 86%, rgba(255,255,255,0.06)) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 52%, transparent) !important;
                color: var(--mv-ui-text, #f1f5f9) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
                display: inline-flex !important; flex-direction: column !important;
                align-items: center !important; justify-content: center !important; gap: 2px !important;
                line-height: 1 !important; transition: all 0.14s ease !important;
            }
            .mv-v5-cbtn i { font-size: 11px; color: var(--mv-ui-p, #38bdf8); transition: color 0.14s; }
            .mv-v5-cbtn span { font-size: 7.5px; letter-spacing: 0.4px; text-transform: uppercase; opacity: 0.92; }
            .mv-v5-cbtn:hover {
                background: var(--mv-ui-p, #38bdf8) !important; color: #05070e !important;
                border-color: var(--mv-ui-p, #38bdf8) !important;
                box-shadow: 0 0 10px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, transparent) !important;
            }
            .mv-v5-cbtn:hover i { color: #05070e !important; }

            /* --- MARCA D'ÁGUA VIVA POR FACÇÃO (8%) + AVATAR COMPACTO NO CHAT --- */
            li.chat-message.mv-has-watermark { position: relative !important; }
            .mv-chat-faction-wm {
                position: absolute; right: 6px; bottom: 4px;
                width: 88px; height: 88px; object-fit: contain;
                opacity: 0.085; pointer-events: none; z-index: 0;
                filter: drop-shadow(0 0 6px var(--msg-p, #38bdf8));
            }
            li.chat-message.mv-has-watermark > .message-header,
            li.chat-message.mv-has-watermark > .message-content { position: relative; z-index: 1; }

            .mv-chat-id-avatar {
                width: 24px; height: 24px; border-radius: 50%; object-fit: cover;
                border: 1.5px solid var(--msg-p, var(--mv-ui-p, #38bdf8));
                margin-right: 6px; flex-shrink: 0; vertical-align: middle;
            }
            .mv-chat-id-fac-tag {
                font-size: 8.5px; padding: 1px 5px; border-radius: 3px; margin-left: 5px;
                background: rgba(255,255,255,0.08); color: var(--msg-p, #38bdf8);
                border: 1px solid color-mix(in srgb, var(--msg-p, #38bdf8) 40%, transparent);
                vertical-align: middle;
            }

            /* --- ROLAGEM PARCIAL DO MESTRE NO CHAT --- */
            .mv-partial-set-row {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                padding: 5px 8px; margin-bottom: 5px; border-radius: 5px;
                background: rgba(10, 14, 24, 0.85);
                border-left: 3px solid var(--msg-p, #38bdf8);
            }
            .mv-partial-set-row.is-hidden-set {
                border-left-color: #ef4444;
                background: repeating-linear-gradient(135deg, rgba(239,68,68,0.08) 0, rgba(239,68,68,0.08) 6px, rgba(0,0,0,0.6) 6px, rgba(0,0,0,0.6) 12px);
            }
            .mv-partial-redacted {
                font-family: monospace; font-size: 12px; font-weight: 800; letter-spacing: 1.5px;
                color: #f87171; text-shadow: 0 0 8px rgba(239,68,68,0.6);
            }
            .mv-partial-rev-btn {
                width: auto !important; padding: 2px 7px !important; border-radius: 4px !important;
                background: rgba(255,255,255,0.08) !important; border: 1px solid rgba(255,255,255,0.24) !important;
                color: #f8fafc !important; font-size: 10px !important; font-weight: 700 !important; cursor: pointer !important;
            }
            .mv-partial-rev-btn:hover { background: var(--mv-ui-p, #38bdf8) !important; color: #05070e !important; }

            /* --- ROLL ENGINE: CONTROLES DO MESTRE (PARCIAL + REQUISITAR + PERFIL) --- */
            .mv-re-v5-bar {
                display: flex; flex-direction: column; gap: 6px;
                margin-bottom: 10px; padding: 8px 9px; border-radius: 6px;
                background: rgba(0,0,0,0.48);
                border: 1px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 42%, transparent);
            }
            .mv-re-v5-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
            .mv-re-v5-tab {
                width: 100% !important; padding: 6px 8px !important; border-radius: 5px !important;
                background: rgba(255,255,255,0.06) !important; border: 1px solid #334155 !important;
                color: #cbd5e1 !important; font-size: 11px !important; font-weight: 800 !important; cursor: pointer !important;
            }
            .mv-re-v5-tab.active {
                background: var(--mv-ui-p,#38bdf8) !important; color: #04070e !important; border-color: var(--mv-ui-p,#38bdf8) !important;
            }
            .mv-re-v5-speaker {
                display: flex; align-items: center; justify-content: space-between; gap: 6px;
                padding: 5px 7px; border-radius: 5px; background: rgba(255,255,255,0.04); font-size: 11px;
            }
            .mv-re-v5-speaker img { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 1px solid var(--mv-ui-p,#38bdf8); }

            /* --- PALCO GLITCH DE TENSÃO (ROLAGENS PRIVADAS/PARCIAIS DO MESTRE) --- */
            #mv-gm-glitch-stage {
                position: fixed; inset: 0; z-index: 2147483618;
                pointer-events: none; display: flex; align-items: flex-start; justify-content: center;
                padding-top: 7vh;
            }
            .mv-glitch-box {
                position: relative; pointer-events: auto;
                width: min(740px, 92vw); padding: 14px 18px 16px;
                background: radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--g-c, #ef4444) 16%, #05060c) 0%, #020308 100%);
                border: 2px solid var(--g-c, #ef4444);
                border-radius: 8px;
                box-shadow: 0 22px 65px #000, 0 0 38px color-mix(in srgb, var(--g-c, #ef4444) 42%, transparent);
                color: #f8fafc; font-family: 'Share Tech Mono', monospace; overflow: hidden;
                animation: mvGlitchBoxIn 0.25s ease;
            }
            .mv-glitch-box.is-arcade {
                border-radius: 0 !important; border-width: 3px !important;
                box-shadow: 7px 7px 0 #000 !important;
                font-family: 'Press Start 2P', monospace !important;
                background: repeating-linear-gradient(to bottom, #090c14 0, #090c14 3px, #121728 3px, #121728 6px) !important;
            }
            .mv-glitch-scan {
                position: absolute; inset: 0; pointer-events: none; z-index: 3;
                background: repeating-linear-gradient(to bottom, transparent 0, transparent 2px, rgba(255,255,255,0.04) 3px, rgba(0,0,0,0.35) 4px);
                animation: mvGlitchJitter 0.14s infinite;
            }
            @keyframes mvGlitchBoxIn { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }
            @keyframes mvGlitchJitter {
                0% { transform: translate(0,0); }
                25% { transform: translate(-2px, 1px); }
                50% { transform: translate(2px, -1px); }
                75% { transform: translate(-1px, -1px); }
                100% { transform: translate(0,0); }
            }
            .mv-glitch-title {
                font-size: 14px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase;
                color: var(--g-c, #ef4444);
                text-shadow: -2px 0 #00e5ff, 2px 0 #ff0055;
                animation: mvGlitchJitter 0.22s infinite;
            }
            .mv-glitch-canvas { width: 100%; height: 220px; display: block; position: relative; z-index: 2; }
            .mv-glitch-box.is-arcade .mv-glitch-canvas { image-rendering: pixelated; }

            /* --- MODAL DE PERFIL DO CHAT & REQUISIÇÃO DE ROLAGEM --- */
            #mv-v5-modal {
                position: fixed; inset: 0; z-index: 2147483640;
                background: rgba(2, 4, 10, 0.84); backdrop-filter: blur(5px);
                display: flex; align-items: center; justify-content: center; padding: 16px;
                font-family: var(--mv-ui-fb, 'Share Tech Mono', monospace);
            }
            .mv-v5-card {
                width: min(600px, 95vw); max-height: 88vh; overflow-y: auto;
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg,#070a12) 96%, #000) 0%, #03050b 100%);
                border: 2px solid var(--mv-ui-p, #38bdf8); border-radius: 10px;
                padding: 16px 18px; color: #f1f5f9; display: flex; flex-direction: column; gap: 10px;
                box-shadow: 0 24px 70px #000, 0 0 32px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 32%, transparent);
            }
            .mv-v5-char-pick {
                display: flex; align-items: center; gap: 8px; padding: 7px 9px; border-radius: 6px;
                background: rgba(0,0,0,0.48); border: 1px solid #1e293b; cursor: pointer; transition: 0.14s;
            }
            .mv-v5-char-pick:hover, .mv-v5-char-pick.active {
                border-color: var(--mv-ui-p, #38bdf8);
                background: color-mix(in srgb, var(--mv-ui-p,#38bdf8) 14%, #070b14);
            }
            .mv-v5-char-pick img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--mv-ui-p,#38bdf8); flex-shrink: 0; }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 4. BARRA SUPERIOR DO CHAT COM LEGENDAS & TOOLTIPS
    // ========================================================================
    function openBasicRollEngine() {
        Hooks.callAll("nexusToggleApp", "dados");
        setTimeout(() => {
            if (document.querySelector(".roll-engine-overlay")) return;
            const btn = document.querySelector("[title*='Rolar'], [title*='Dados'], .fa-dice-d20")?.closest("button, div");
            if (btn && !btn.closest(".mv-chat-theme-bar")) btn.click();
        }, 120);
    }

    function mountChatBarV5() { /*v6-clean*/ return;
        ensureV5CSS();
        const bar = document.querySelector(".mv-chat-theme-bar");
        if (!bar) return;

        // Limpa qualquer botão antigo das versões v3/v4/v4.3
        bar.querySelectorAll(".mv-chat-mini-btn, .mv-chat-dice-btn, .mv-chat-sb-btn, .mv-chat-sb-pro, .mv-chat-actions-v43").forEach((b) => b.remove());
        if (bar.querySelector(".mv-chat-actions-v5")) return;

        const grp = document.createElement("div");
        grp.className = "mv-chat-actions-v5";
        grp.innerHTML = `
            <button type="button" class="mv-v5-cbtn" data-v5="roll" title="Abrir Rolagem Rápida de Dados (/r)">
                <i class="fas fa-dice-d20"></i><span>Rolar</span>
            </button>
            <button type="button" class="mv-v5-cbtn" data-v5="dice3d" title="Configurar cores, material e efeitos dos Dados 3D">
                <i class="fas fa-cog"></i><span>3D</span>
            </button>
            <button type="button" class="mv-v5-cbtn" data-v5="sfx" title="Abrir Soundboard compacto (Músicas Tema & Efeitos Sonoros)">
                <i class="fas fa-sliders-h"></i><span>SFX</span>
            </button>
            <button type="button" class="mv-v5-cbtn" data-v5="profile" title="Editar Perfil do Chat: escolher personagem/NPC ativo, brasão ou ocultar">
                <i class="fas fa-id-badge"></i><span>Perfil</span>
            </button>
            <button type="button" class="mv-v5-cbtn" data-v5="theme" title="Trocar Tema Principal, Wallpaper do Menu e opções">
                <i class="fas fa-palette"></i><span>Tema</span>
            </button>
        `;

        grp.querySelector('[data-v5="roll"]').onclick = (e) => { e.stopPropagation(); openBasicRollEngine(); };
        grp.querySelector('[data-v5="dice3d"]').onclick = (e) => { e.stopPropagation(); window.openMVDiceCustomizer?.(); };
        grp.querySelector('[data-v5="sfx"]').onclick = (e) => { e.stopPropagation(); window.MVSoundboard?.open?.(); };
        grp.querySelector('[data-v5="profile"]').onclick = (e) => { e.stopPropagation(); openChatProfileEditorModal(); };
        grp.querySelector('[data-v5="theme"]').onclick = (e) => { e.stopPropagation(); window.openMVAccountThemePicker?.(); };

        bar.appendChild(grp);
    }

    // ========================================================================
    // 5. MODAL "EDITAR PERFIL DO CHAT" (MULTI-FICHAS, CENTRAL MV, OCULTAR, >10 AGRUPADO)
    // ========================================================================
    function getAvailableCharactersForUser() {
        const list = [];
        const seen = new Set();

        // 1. Atores que o usuário possui (ou todos os Atores se for GM)
        const actors = (game.actors?.contents || []).filter((a) => game.user?.isGM || a.isOwner);
        actors.forEach((a) => {
            const ent = resolveEntityFromCentral(a);
            if (ent && !seen.has(norm(ent.name))) {
                seen.add(norm(ent.name));
                list.push(ent);
            }
        });

        // 2. Se for GM, inclui também todos os NPCs da Central MV (mesmo sem ficha)
        if (game.user?.isGM) {
            const atlas = getAtlas();
            atlas.npcs.forEach((n) => {
                if (!n?.name || seen.has(norm(n.name))) return;
                seen.add(norm(n.name));
                const ent = resolveEntityFromCentral(n.name);
                if (ent) list.push(ent);
            });
        }

        return list.sort((a, b) => a.name.localeCompare(b.name));
    }

    function openChatProfileEditorModal(onPicked = null) {
        ensureV5CSS();
        document.getElementById("mv-v5-modal")?.remove();

        const cur = getSavedChatIdentity();
        const allChars = getAvailableCharactersForUser();
        const isLargeList = allChars.length > 10;
        const factions = Array.from(new Set(["TODAS", ...allChars.map((c) => c.factionName || "Sem Facção")])).sort();

        let searchQ = "";
        let facFilter = "TODAS";

        const ov = document.createElement("div");
        ov.id = "mv-v5-modal";
        ov.innerHTML = `
            <div class="mv-v5-card">
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:8px;">
                    <strong style="color:var(--mv-ui-p,#38bdf8);font-size:13.5px;"><i class="fas fa-id-badge"></i> PERFIL & PERSONAGEM DO CHAT</strong>
                    <button type="button" class="mv-partial-rev-btn" id="cp-x">✕</button>
                </div>

                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:6px;background:rgba(0,0,0,0.45);border:1px solid #334155;">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                        ${cur.img && !cur.hidden ? `<img src="${esc(getOptimizedThumbUrl(cur.img))}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:1.5px solid var(--mv-ui-p,#38bdf8);" />` : `<span style="width:36px;height:36px;border-radius:50%;background:#1e293b;display:flex;align-items:center;justify-content:center;"><i class="fas fa-user-secret"></i></span>`}
                        <div style="min-width:0;">
                            <strong style="font-size:12px;display:block;">${cur.hidden ? "Personagem Oculto (Usando Conta)" : (cur.name || game.user?.name)}</strong>
                            <small style="font-size:10px;color:#94a3b8;">${cur.hidden ? "Avatar e marca d'água desativados" : (cur.factionName ? `Facção: ${cur.factionName}` : "Sem facção vinculada")}</small>
                        </div>
                    </div>
                    <button type="button" class="mv-partial-rev-btn" id="cp-hide" style="border-color:${cur.hidden ? "#22c55e" : "#ef4444"} !important;color:${cur.hidden ? "#86efac" : "#fca5a5"} !important;">
                        ${cur.hidden ? "👁️ Mostrar Personagem" : "🙈 Ocultar Personagem"}
                    </button>
                </div>

                ${isLargeList ? `
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <input type="text" id="cp-q" placeholder="🔍 Pesquisar personagem, NPC ou facção (${allChars.length})..." style="flex:1;background:#04070e;border:1px solid #334155;color:#fff;padding:5px 8px;border-radius:5px;font-size:11.5px;" />
                    <select id="cp-fac" style="background:#04070e;border:1px solid #334155;color:#fff;padding:5px 8px;border-radius:5px;font-size:11px;max-width:190px;">
                        ${factions.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join("")}
                    </select>
                </div>` : ""}

                <div id="cp-list" style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto;"></div>
            </div>`;

        const renderList = () => {
            const q = norm(searchQ);
            const filtered = allChars.filter((c) =>
                (facFilter === "TODAS" || (c.factionName || "Sem Facção") === facFilter) &&
                (!q || norm(c.name).includes(q) || norm(c.factionName || "").includes(q) || norm(c.title || "").includes(q))
            );

            const listEl = ov.querySelector("#cp-list");
            if (isLargeList) {
                // Organizado por Facção quando >10 personagens
                const byFac = new Map();
                filtered.forEach((c) => {
                    const fn = c.factionName || "Sem Facção";
                    if (!byFac.has(fn)) byFac.set(fn, []);
                    byFac.get(fn).push(c);
                });
                let html = "";
                byFac.forEach((arr, fn) => {
                    html += `<div style="font-size:10px;font-weight:800;color:var(--mv-ui-p,#38bdf8);padding:3px 6px;border-left:2px solid var(--mv-ui-p,#38bdf8);margin-top:4px;">${esc(fn)} (${arr.length})</div>`;
                    html += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">`;
                    arr.forEach((c) => {
                        const act = !cur.hidden && norm(cur.name) === norm(c.name);
                        html += `
                        <div class="mv-v5-char-pick ${act ? "active" : ""}" data-cname="${esc(c.name)}">
                            <img loading="lazy" src="${esc(getOptimizedThumbUrl(c.img) || "icons/svg/mystery-man.svg")}" />
                            <div style="min-width:0;flex:1;">
                                <strong style="font-size:11px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.name)}</strong>
                                <small style="font-size:9px;color:#94a3b8;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.fromCentral ? "Central MV" : "Ficha")}${c.factionEmblem ? " • 🛡️" : ""}</small>
                            </div>
                        </div>`;
                    });
                    html += `</div>`;
                });
                listEl.innerHTML = html || `<div style="font-size:11px;color:#94a3b8;text-align:center;padding:12px;">Nenhum personagem encontrado.</div>`;
            } else {
                listEl.innerHTML = filtered.map((c) => {
                    const act = !cur.hidden && norm(cur.name) === norm(c.name);
                    return `
                    <div class="mv-v5-char-pick ${act ? "active" : ""}" data-cname="${esc(c.name)}">
                        <img loading="lazy" src="${esc(getOptimizedThumbUrl(c.img) || "icons/svg/mystery-man.svg")}" />
                        <div style="min-width:0;flex:1;">
                            <strong style="font-size:11.5px;display:block;">${esc(c.name)}</strong>
                            <small style="font-size:9.5px;color:#94a3b8;">${esc(c.factionName || "Sem Facção")} ${c.factionEmblem ? "• Brasão Ativo" : ""}</small>
                        </div>
                    </div>`;
                }).join("") || `<div style="font-size:11px;color:#94a3b8;text-align:center;padding:12px;">Nenhuma ficha vinculada encontrada.</div>`;
            }

            listEl.querySelectorAll("[data-cname]").forEach((el) => {
                el.onclick = async () => {
                    const picked = allChars.find((x) => x.name === el.dataset.cname);
                    if (!picked) return;
                    const nextId = { hidden: false, ...picked };
                    await saveChatIdentity(nextId);
                    ui.notifications.info(`🎭 Identidade no Chat definida: ${picked.name}`);
                    ov.remove();
                    if (typeof onPicked === "function") onPicked(nextId);
                };
            });
        };

        ov.querySelector("#cp-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        ov.querySelector("#cp-hide").onclick = async () => {
            const nextId = { ...cur, hidden: !cur.hidden };
            await saveChatIdentity(nextId);
            ui.notifications.info(nextId.hidden ? "🙈 Personagem oculto no chat." : "👁️ Personagem visível no chat.");
            ov.remove();
            if (typeof onPicked === "function") onPicked(nextId);
        };
        if (isLargeList) {
            ov.querySelector("#cp-q").oninput = (e) => { searchQ = e.target.value; renderList(); };
            ov.querySelector("#cp-fac").onchange = (e) => { facFilter = e.target.value; renderList(); };
        }

        renderList();
        document.body.appendChild(ov);
    }

    // ========================================================================
    // 6. ANIMAÇÃO GLITCH DE TENSÃO PARA ROLAGENS PRIVADAS/PARCIAIS DO MESTRE
    //    (2 VARIAÇÕES: 3D GLITCH E ARCADE 8-BIT GLITCH)
    // ========================================================================
    const GLITCH_SYMBOLS = ["Ø", "◈", "✦", "✕", "⚠", "❖", "?", "§", "Ж", "Ψ"];
    let lastGlitchCastId = "";

    function playGlitchNoise(isArcade) {
        try {
            const cfg = window.MVDice3D?.getCfg?.() || {};
            if (cfg.muted) return;
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const now = ctx.currentTime;
            for (let i = 0; i < 7; i++) {
                const t = now + i * 0.14;
                const osc = ctx.createOscillator(), g = ctx.createGain();
                osc.type = isArcade ? "square" : "sawtooth";
                osc.frequency.setValueAtTime(90 + Math.random() * 520, t);
                osc.frequency.exponentialRampToValueAtTime(45 + Math.random() * 140, t + 0.09);
                g.gain.setValueAtTime(0.032, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t); osc.stop(t + 0.11);
            }
            setTimeout(() => ctx.close().catch(() => {}), 1400);
        } catch (_) {}
    }

    function launchGmGlitchAnimation(payload) {
        ensureV5CSS();
        document.getElementById("mv-gm-glitch-stage")?.remove();

        const isArcade = payload.style === "arcade" || (payload.style === "auto" && detectThemeKey() === "gameplay");
        const color = payload.color || "#ef4444";
        const diceCount = Math.max(2, Math.min(12, Number(payload.diceCount) || 5));

        const ov = document.createElement("div");
        ov.id = "mv-gm-glitch-stage";
        ov.innerHTML = `
            <div class="mv-glitch-box ${isArcade ? "is-arcade" : ""}" style="--g-c:${esc(color)};">
                <div class="mv-glitch-scan"></div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;position:relative;z-index:4;">
                    <div>
                        <div style="font-size:9.5px;color:#94a3b8;letter-spacing:1.5px;">${esc(payload.speakerName || "MESTRE")} // SINAL CRIPTOGRAFADO</div>
                        <div class="mv-glitch-title">${esc(payload.actionName || "ROLAGEM OCULTA")}</div>
                    </div>
                    <button type="button" class="mv-partial-rev-btn" id="mv-gl-x">✕</button>
                </div>
                <canvas class="mv-glitch-canvas" width="700" height="220"></canvas>
                <div style="text-align:center;font-size:10.5px;color:${esc(color)};letter-spacing:1.5px;margin-top:6px;position:relative;z-index:4;">
                    ${game.user?.isGM && payload.gmSummary ? `👁️ [SÓ GM]: ${esc(payload.gmSummary)}` : "⚠ RESULTADO PARCIALMENTE OCULTO PELO MESTRE ⚠"}
                </div>
            </div>`;

        document.body.appendChild(ov);
        playGlitchNoise(isArcade);

        const canvas = ov.querySelector("canvas");
        const ctx = canvas.getContext("2d");
        const W = canvas.width, H = canvas.height;

        const nodes = Array.from({ length: diceCount }, (_, i) => ({
            x: 70 + ((W - 140) / Math.max(1, diceCount - 1)) * i,
            y: H * 0.5 + (Math.random() - 0.5) * 44,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 4,
            ang: Math.random() * 6.28,
            sym: GLITCH_SYMBOLS[i % GLITCH_SYMBOLS.length]
        }));

        let raf = 0, closed = false;
        const start = performance.now();
        const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); ov.remove(); };
        ov.querySelector("#mv-gl-x").onclick = close;

        const draw = (now) => {
            if (closed) return;
            const el = now - start;
            ctx.clearRect(0, 0, W, H);

            // Barras de corrupção aleatórias
            for (let k = 0; k < 5; k++) {
                ctx.fillStyle = Math.random() < 0.5 ? `${color}22` : "rgba(0,229,255,0.12)";
                ctx.fillRect(Math.random() * W, Math.random() * H, 40 + Math.random() * 180, 2 + Math.random() * 6);
            }

            nodes.forEach((n, idx) => {
                n.x += n.vx; n.y += n.vy;
                if (n.x < 40 || n.x > W - 40) n.vx *= -1;
                if (n.y < 40 || n.y > H - 40) n.vy *= -1;
                n.vx *= 0.985; n.vy *= 0.985;
                n.ang += 0.14;
                if (Math.random() < 0.32) n.sym = GLITCH_SYMBOLS[Math.floor(Math.random() * GLITCH_SYMBOLS.length)];

                const jx = (Math.random() - 0.5) * 7;
                const jy = (Math.random() - 0.5) * 7;

                ctx.save();
                ctx.translate(n.x + jx, n.y + jy);

                if (isArcade) {
                    const s = 44;
                    ctx.fillStyle = "#00e5ff"; ctx.fillRect(-s / 2 - 3, -s / 2, s, s);
                    ctx.fillStyle = "#ff0055"; ctx.fillRect(-s / 2 + 3, -s / 2, s, s);
                    ctx.fillStyle = "#090c14"; ctx.fillRect(-s / 2, -s / 2, s, s);
                    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(-s / 2, -s / 2, s, s);
                    ctx.font = "bold 18px 'Press Start 2P', monospace";
                    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.fillText(n.sym, 0, 2);
                } else {
                    // Polígono D10 com aberração cromática e rotação glitchada
                    const drawPoly = (ox, oy, stroke, fill) => {
                        ctx.save();
                        ctx.translate(ox, oy);
                        ctx.rotate(Math.sin(n.ang) * 0.45);
                        ctx.beginPath();
                        ctx.moveTo(0, -30); ctx.lineTo(26, -7); ctx.lineTo(18, 22);
                        ctx.lineTo(0, 30); ctx.lineTo(-18, 22); ctx.lineTo(-26, -7);
                        ctx.closePath();
                        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
                        ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
                        ctx.restore();
                    };
                    drawPoly(-3, 0, "rgba(0,229,255,0.65)", null);
                    drawPoly(3, 0, "rgba(255,0,85,0.65)", null);
                    drawPoly(0, 0, color, "rgba(6,8,16,0.92)");
                    ctx.font = "900 20px 'Orbitron', monospace";
                    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.shadowColor = color; ctx.shadowBlur = 10;
                    ctx.fillText(n.sym, 0, 1);
                }
                ctx.restore();
            });

            if (el >= 3400) close();
            else raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
    }

    // ========================================================================
    // 7. REQUISIÇÃO DE ROLAGEM (RECEPTOR NA TELA DOS JOGADORES)
    // ========================================================================
    let lastReqId = "";

    function handleIncomingRollRequest(req) {
        if (!req?.id || req.id === lastReqId || Date.now() - (req.ts || 0) > 25000) return;
        lastReqId = req.id;

        if (game.user?.isGM) return; // só aparece para os jogadores requisitados
        const isTarget = req.targetType === "all" || (Array.isArray(req.targetUserIds) && req.targetUserIds.includes(game.user?.id));
        if (!isTarget) return;

        ensureV5CSS();
        document.getElementById("mv-v5-modal")?.remove();
        const ov = document.createElement("div");
        ov.id = "mv-v5-modal";
        ov.innerHTML = `
            <div class="mv-v5-card" style="width:min(440px,94vw);text-align:center;">
                <div style="font-size:10px;letter-spacing:2px;color:var(--mv-ui-p,#38bdf8);font-weight:800;">📣 REQUISIÇÃO DO MESTRE (${esc(req.sender || "GM")})</div>
                <strong style="font-family:var(--mv-ui-fh,monospace);font-size:19px;color:#fff;text-transform:uppercase;">${esc(req.actionName)}</strong>
                ${req.actionNote ? `<div style="font-size:12.5px;color:#cbd5e1;background:rgba(255,255,255,0.05);padding:8px 10px;border-radius:6px;font-style:italic;">"${esc(req.actionNote)}"</div>` : ""}
                <div style="font-size:11.5px;color:#fde047;">
                    Pool sugerida: <b>${req.d || 0}D</b>${req.hd ? ` + <b>${req.hd}HD</b>` : ""}${req.wd ? ` + <b>${req.wd}WD</b>` : ""}
                </div>
                <div style="display:flex;gap:8px;justify-content:center;margin-top:6px;">
                    <button type="button" class="mv-partial-rev-btn" id="rr-cancel" style="padding:8px 14px !important;">Agora não</button>
                    <button type="button" class="mv-partial-rev-btn" id="rr-go" style="padding:8px 18px !important;background:var(--mv-ui-p,#38bdf8) !important;color:#04070e !important;border-color:var(--mv-ui-p,#38bdf8) !important;">
                        🎲 Rolar Agora
                    </button>
                </div>
            </div>`;

        ov.querySelector("#rr-cancel").onclick = () => ov.remove();
        ov.querySelector("#rr-go").onclick = () => {
            ov.remove();
            openBasicRollEngine();
            // Pré-preenche o Roll Engine assim que ele abrir
            let tries = 0;
            const fill = setInterval(() => {
                tries++;
                const re = document.querySelector(".roll-engine-overlay");
                if (re) {
                    clearInterval(fill);
                    const setVal = (sel, v) => {
                        const el = re.querySelector(sel);
                        if (!el) return;
                        el.value = String(v);
                        el.dispatchEvent(new Event("input", { bubbles: true }));
                        el.dispatchEvent(new Event("change", { bubbles: true }));
                    };
                    if (req.d > 0) setVal(".pd-item:not(.hd):not(.wd) input", req.d);
                    if (req.hd >= 0) setVal(".pd-item.hd input", req.hd);
                    if (req.wd >= 0) setVal(".pd-item.wd input", req.wd);
                    setTimeout(() => {
                        if (req.actionName) setVal("#mv-re-action-name", req.actionName);
                        if (req.actionNote) setVal("#mv-re-action-note", req.actionNote);
                    }, 180);
                } else if (tries > 20) clearInterval(fill);
            }, 90);
        };
        document.body.appendChild(ov);
    }

    // ========================================================================
    // 8. INTEGRAÇÃO NO ROLL ENGINE (PARCIAL PADRÃO GM + REQUISITAR + PERFIL)
    // ========================================================================
    let pendingPartialRoll = null; // { speakerName, actionName, glitchColor, glitchStyle, ts }

    function enhanceRollEngineV5(overlay) {
        if (!overlay || overlay.dataset.mvV5Re === "1") return;
        const poolDisp = overlay.querySelector(".pool-display");
        if (!poolDisp) return;
        overlay.dataset.mvV5Re = "1";

        const isGM = Boolean(game.user?.isGM);
        const curId = getSavedChatIdentity();

        // 1) Adiciona opção "Privado Parcial (Mestre)" e deixa PADRÃO para o GM
        const modeSel = overlay.querySelector(".roll-mode-selector select");
        if (isGM && modeSel && !modeSel.querySelector('option[value="gmpartial"]')) {
            const opt = new Option("🔒 Privado Parcial (Mestre — Revelar por Conjunto)", "gmpartial", true, true);
            modeSel.prepend(opt);
            modeSel.value = "gmpartial";
            modeSel.dispatchEvent(new Event("change", { bubbles: true }));
        }

        // 2) Painel de Identidade + Alternador Rolar/Requisitar (GM)
        const bar = document.createElement("div");
        bar.className = "mv-re-v5-bar";

        const desk = isGM ? (game.user.getFlag(NS, DESK_FLAG) || {}) : {};
        const groups = Array.isArray(desk.groups) && desk.groups.length ? desk.groups : ["Geral"];
        const activeGrp = desk.activeGroup || groups[0];
        const players = (game.users?.contents || []).filter((u) => !u.isGM);

        bar.innerHTML = `
            <div class="mv-re-v5-speaker">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                    ${curId.img && !curId.hidden ? `<img src="${esc(getOptimizedThumbUrl(curId.img))}" />` : `<i class="fas fa-user-circle" style="font-size:18px;color:var(--mv-ui-p,#38bdf8);"></i>`}
                    <span id="re5-sp-lbl" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        <b>${esc(curId.hidden ? game.user.name : (curId.name || game.user.name))}</b>
                        ${curId.factionName && !curId.hidden ? `<small style="color:var(--mv-ui-p,#38bdf8);"> (${esc(curId.factionName)})</small>` : ""}
                    </span>
                </div>
                <button type="button" class="mv-partial-rev-btn" id="re5-pick-char" title="Trocar Personagem / NPC">Trocar</button>
            </div>
            ${isGM ? `
            <div class="mv-re-v5-tabs">
                <button type="button" class="mv-re-v5-tab active" data-rem="roll">🎲 Rolar (Mestre)</button>
                <button type="button" class="mv-re-v5-tab" data-rem="request">📣 Requisitar Rolagem</button>
            </div>
            <div id="re5-gm-glitch-opts" style="display:flex;align-items:center;gap:6px;font-size:10px;">
                <span>Glitch:</span>
                <input type="color" id="re5-gl-col" value="#ef4444" title="Cor do Glitch deste inimigo/NPC" style="width:24px;height:20px;padding:0;border:none;background:transparent;cursor:pointer;" />
                <select id="re5-gl-st" style="flex:1;background:#050811;color:#fff;border:1px solid #334155;border-radius:4px;padding:2px 5px;font-size:10px;">
                    <option value="auto">Automático (3D ou Arcade)</option>
                    <option value="3d">Glitch 3D (Símbolos)</option>
                    <option value="arcade">Glitch Arcade 8-Bit</option>
                </select>
            </div>
            <div id="re5-req-box" style="display:none;flex-direction:column;gap:6px;font-size:11px;">
                <select id="re5-req-tgt" style="background:#050811;color:#fff;border:1px solid #334155;border-radius:4px;padding:5px;">
                    <option value="group:${esc(activeGrp)}">👥 Grupo Ativo da Sessão: ${esc(activeGrp)}</option>
                    <option value="all">📢 Todos os Jogadores</option>
                    ${groups.filter((g) => g !== activeGrp).map((g) => `<option value="group:${esc(g)}">👥 Grupo: ${esc(g)}</option>`).join("")}
                    ${players.map((u) => `<option value="user:${u.id}">🎯 Jogador: ${esc(u.name)}</option>`).join("")}
                </select>
                <button type="button" id="re5-send-req" style="width:100%;padding:10px;border:none;border-radius:6px;background:#eab308;color:#090600;font-weight:800;cursor:pointer;">
                    📣 ENVIAR REQUISIÇÃO DE ROLAGEM
                </button>
            </div>` : ""}
        `;

        poolDisp.parentElement.insertBefore(bar, poolDisp);

        bar.querySelector("#re5-pick-char").onclick = (e) => {
            e.preventDefault(); e.stopPropagation();
            openChatProfileEditorModal((next) => {
                bar.querySelector("#re5-sp-lbl").innerHTML = `<b>${esc(next.hidden ? game.user.name : (next.name || game.user.name))}</b>${next.factionName && !next.hidden ? `<small style="color:var(--mv-ui-p,#38bdf8);"> (${esc(next.factionName)})</small>` : ""}`;
            });
        };

        if (isGM) {
            const execBtn = overlay.querySelector(".execute-btn:last-of-type");
            bar.querySelectorAll("[data-rem]").forEach((tb) => {
                tb.onclick = () => {
                    const isReq = tb.dataset.rem === "request";
                    bar.querySelectorAll("[data-rem]").forEach((x) => x.classList.toggle("active", x === tb));
                    bar.querySelector("#re5-req-box").style.display = isReq ? "flex" : "none";
                    bar.querySelector("#re5-gm-glitch-opts").style.display = isReq ? "none" : "flex";
                    if (execBtn) execBtn.style.display = isReq ? "none" : "";
                };
            });

            bar.querySelector("#re5-send-req").onclick = async () => {
                const val = bar.querySelector("#re5-req-tgt").value;
                const d = Number(overlay.querySelector(".pd-item:not(.hd):not(.wd) input")?.value) || 0;
                const hd = Number(overlay.querySelector(".pd-item.hd input")?.value) || 0;
                const wd = Number(overlay.querySelector(".pd-item.wd input")?.value) || 0;
                const actionName = overlay.querySelector("#mv-re-action-name")?.value?.trim() || "TESTE REQUISITADO";
                const actionNote = overlay.querySelector("#mv-re-action-note")?.value?.trim() || "";

                let targetType = "all", targetUserIds = [];
                if (val.startsWith("user:")) {
                    targetType = "users"; targetUserIds = [val.slice(5)];
                } else if (val.startsWith("group:")) {
                    const gName = val.slice(6);
                    const roster = desk.groupRoster?.[gName] || [];
                    targetUserIds = roster.map((r) => r.userId).filter(Boolean);
                    targetType = targetUserIds.length ? "users" : "all";
                }

                await game.settings.set(NS, ROLL_REQ_KEY, {
                    id: "rq-" + uid(), ts: Date.now(), sender: game.user.name,
                    actionName, actionNote, d, hd, wd, targetType, targetUserIds
                });
                ui.notifications.info(`📣 Requisição "${actionName}" enviada!`);
                overlay.querySelector(".close-btn")?.click();
            };

            // Captura quando GM clica em INICIAR ROLAGEM no modo Privado Parcial
            overlay.addEventListener("click", (e) => {
                const btn = e.target?.closest?.(".execute-btn");
                if (!btn) return;
                if (modeSel?.value === "gmpartial") {
                    const id = getSavedChatIdentity();
                    pendingPartialRoll = {
                        speakerName: id.hidden ? game.user.name : (id.name || game.user.name),
                        actionName: overlay.querySelector("#mv-re-action-name")?.value?.trim() || "ROLAGEM DO MESTRE",
                        glitchColor: bar.querySelector("#re5-gl-col")?.value || "#ef4444",
                        glitchStyle: bar.querySelector("#re5-gl-st")?.value || "auto",
                        ts: Date.now()
                    };
                } else {
                    pendingPartialRoll = null;
                }
            }, true);
        }
    }

    // ========================================================================
    // 9. HOOKS DE CHAT: IDENTIDADE + BRASÃO 8% + ROLAGEM PARCIAL REVELÁVEL
    // ========================================================================
    Hooks.on("preCreateChatMessage", (doc) => {
        try {
            const updates = {};
            const id = getSavedChatIdentity();

            // 1. Carimba identidade de chat (avatar + brasão de facção) em falas E rolagens
            if (!id.hidden && id.name) {
                updates[`flags.${NS}.mvChatIdV5`] = {
                    name: id.name,
                    img: id.img || "",
                    factionName: id.factionName || "",
                    factionEmblem: id.factionEmblem || ""
                };
                if (!doc.speaker?.alias || doc.speaker.alias === game.user.name) {
                    updates["speaker.alias"] = id.name;
                }
            }

            // 2. Se for Rolagem Parcial do Mestre, extrai os conjuntos e salva censurado!
            const content = String(doc.content || "");
            if (game.user.isGM && content.includes("ore-chat-card") && pendingPartialRoll && Date.now() - pendingPartialRoll.ts < 30000) {
                const pr = pendingPartialRoll;
                pendingPartialRoll = null;

                const tmp = document.createElement("div");
                tmp.innerHTML = content;
                const card = tmp.querySelector(".ore-chat-card");
                const sets = [];
                card?.querySelectorAll("span").forEach((sp) => {
                    const m = (sp.textContent || "").trim().match(/^(\d+)\s*x\s*(\d+)$/i);
                    if (m) sets.push({ w: Number(m[1]), h: Number(m[2]) });
                });
                const loose = [];
                const lm = (card?.textContent || "").match(/Dados\s*Soltos:\s*([0-9,\s]+)/i);
                if (lm) lm[1].split(",").forEach((s) => { const n = parseInt(s.trim(), 10); if (n >= 1 && n <= 10) loose.push(n); });
                const totalDice = sets.reduce((a, s) => a + s.w, 0) + loose.length;

                // Deixa a mensagem visível no chat para todos, mas com o corpo REDACTED (sem vazar os números no HTML!)
                const safeHtml = `
                <div class="ore-chat-card mv-partial-card" style="border:2px solid ${pr.glitchColor};background:#07090f;color:#fff;font-family:monospace;border-radius:8px;overflow:hidden;">
                    <header style="background:${pr.glitchColor}24;padding:9px 11px;border-bottom:1.5px solid ${pr.glitchColor};">
                        <h3 style="margin:0;color:#fff;text-transform:uppercase;">${esc(pr.actionName)}</h3>
                        <span style="font-size:10px;color:#cbd5e1;">${esc(pr.speakerName)} • 🔒 Rolagem Parcial do Mestre</span>
                    </header>
                    <div class="mv-partial-body" style="padding:10px;"></div>
                </div>`;

                updates.content = safeHtml;
                updates.whisper = [];
                updates.blind = false;
                updates[`flags.${NS}.mvPartialRoll`] = {
                    isPartial: true,
                    sets,
                    loose,
                    revealedSets: [],
                    revealedLoose: false,
                    glitchColor: pr.glitchColor
                };

                // Dispara a Animação Glitch sincronizada para toda a mesa!
                const gmSummary = sets.length ? sets.map((s) => `${s.w}x${s.h}`).join(" | ") : "FALHA";
                game.settings.set(NS, GLITCH_CAST_KEY, {
                    id: "gl-" + uid(), ts: Date.now(),
                    speakerName: pr.speakerName, actionName: pr.actionName,
                    color: pr.glitchColor, style: pr.glitchStyle,
                    diceCount: totalDice, gmSummary
                });
            }

            if (Object.keys(updates).length) doc.updateSource(updates);
        } catch (_) {}
    });

    function decorateChatMessageV5(message, el) {
        if (!el || !(el instanceof HTMLElement)) return;

        // 1. Avatar 64px + Marca d'água da Facção (8%)
        const cid = message.flags?.[NS]?.mvChatIdV5;
        let factionEmblem = cid?.factionEmblem || "";
        let factionName = cid?.factionName || "";
        let avatarUrl = cid?.img || "";

        if (!cid && message.speaker?.actor) {
            const act = game.actors?.get(message.speaker.actor);
            const resolved = act ? resolveEntityFromCentral(act) : null;
            if (resolved) {
                factionEmblem = resolved.factionEmblem;
                factionName = resolved.factionName;
                avatarUrl = resolved.img;
            }
        }

        if (avatarUrl && !el.querySelector(".mv-chat-id-avatar")) {
            const senderEl = el.querySelector(".message-sender");
            if (senderEl) {
                const img = document.createElement("img");
                img.className = "mv-chat-id-avatar";
                img.loading = "lazy";
                img.src = getOptimizedThumbUrl(avatarUrl);
                senderEl.prepend(img);
                if (factionName && !senderEl.querySelector(".mv-chat-id-fac-tag")) {
                    const tag = document.createElement("span");
                    tag.className = "mv-chat-id-fac-tag";
                    tag.textContent = factionName;
                    senderEl.appendChild(tag);
                }
            }
        }

        if (factionEmblem && !el.querySelector(".mv-chat-faction-wm")) {
            el.classList.add("mv-has-watermark");
            const wm = document.createElement("img");
            wm.className = "mv-chat-faction-wm";
            wm.loading = "lazy";
            wm.src = getOptimizedThumbUrl(factionEmblem);
            el.appendChild(wm);
        }

        // 2. Renderização da Rolagem Parcial do Mestre (com botões de Revelar só p/ GM)
        const pr = message.flags?.[NS]?.mvPartialRoll;
        if (pr?.isPartial) {
            const body = el.querySelector(".mv-partial-body");
            if (!body) return;
            const isGM = Boolean(game.user?.isGM);
            const revSet = new Set(pr.revealedSets || []);

            let rowsHtml = "";
            if (!pr.sets?.length) {
                rowsHtml = (isGM || pr.revealedLoose)
                    ? `<div style="color:#f87171;font-weight:800;text-align:center;padding:6px;border:1px dashed #ef4444;">FALHA NA AÇÃO</div>`
                    : `<div class="mv-partial-set-row is-hidden-set"><span class="mv-partial-redacted">██ RESULTADO OCULTO ██</span></div>`;
            } else {
                rowsHtml = pr.sets.map((s, idx) => {
                    const isRev = revSet.has(idx);
                    const showVal = isRev || isGM;
                    return `
                    <div class="mv-partial-set-row ${isRev ? "" : "is-hidden-set"}">
                        ${showVal
                            ? `<span style="font-size:15px;font-weight:800;color:${isRev ? "#4ade80" : "#fde047"};">${s.w}x${s.h} ${!isRev && isGM ? "<small style='font-size:9px;color:#f87171;'>(OCULTO)</small>" : ""}</span>`
                            : `<span class="mv-partial-redacted">██ x ██ [OCULTO]</span>`}
                        ${isGM ? `<button type="button" class="mv-partial-rev-btn" data-rev-idx="${idx}">${isRev ? "🔒 Ocultar" : "👁️ Revelar"}</button>` : ""}
                    </div>`;
                }).join("");
            }

            const looseHtml = pr.loose?.length
                ? `<div style="margin-top:6px;font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;align-items:center;">
                    <span>${(pr.revealedLoose || isGM) ? `Soltos: ${pr.loose.join(", ")}${!pr.revealedLoose && isGM ? " (oculto)" : ""}` : "Dados soltos ocultos"}</span>
                    ${isGM ? `<button type="button" class="mv-partial-rev-btn" data-rev-loose="1">${pr.revealedLoose ? "🔒" : "👁️ Soltos"}</button>` : ""}
                   </div>`
                : "";

            const allBtn = isGM && pr.sets?.length
                ? `<div style="margin-top:7px;display:flex;justify-content:flex-end;">
                    <button type="button" class="mv-partial-rev-btn" data-rev-all="1" style="border-color:#4ade80 !important;color:#86efac !important;">👁️ Revelar Tudo</button>
                   </div>`
                : "";

            body.innerHTML = rowsHtml + looseHtml + allBtn;

            if (isGM) {
                body.querySelectorAll("[data-rev-idx]").forEach((b) => {
                    b.onclick = async () => {
                        const i = Number(b.dataset.revIdx);
                        const next = foundry.utils.deepClone(pr);
                        const pos = next.revealedSets.indexOf(i);
                        if (pos >= 0) next.revealedSets.splice(pos, 1); else next.revealedSets.push(i);
                        await message.setFlag(NS, "mvPartialRoll", next);
                    };
                });
                const rl = body.querySelector("[data-rev-loose]");
                if (rl) rl.onclick = async () => {
                    const next = foundry.utils.deepClone(pr);
                    next.revealedLoose = !next.revealedLoose;
                    await message.setFlag(NS, "mvPartialRoll", next);
                };
                const ra = body.querySelector("[data-rev-all]");
                if (ra) ra.onclick = async () => {
                    const next = foundry.utils.deepClone(pr);
                    next.revealedSets = next.sets.map((_, i) => i);
                    next.revealedLoose = true;
                    await message.setFlag(NS, "mvPartialRoll", next);
                };
            }
        }
    }

    Hooks.on("renderChatMessageHTML", (msg, html) => decorateChatMessageV5(msg, html));
    Hooks.on("renderChatMessage", (msg, html) => decorateChatMessageV5(msg, html instanceof HTMLElement ? html : html?.[0]));

    // ========================================================================
    // 10. REGISTRO DE SETTINGS & BOOT LEVE
    // ========================================================================
    function boot() {
        ensureV5CSS();

        if (!game.settings.settings.has(`${NS}.${ROLL_REQ_KEY}`)) {
            game.settings.register(NS, ROLL_REQ_KEY, {
                name: "Multiversus Roll Request", scope: "world", config: false, type: Object, default: {},
                onChange: (val) => handleIncomingRollRequest(val)
            });
        }
        if (!game.settings.settings.has(`${NS}.${GLITCH_CAST_KEY}`)) {
            game.settings.register(NS, GLITCH_CAST_KEY, {
                name: "Multiversus GM Glitch Roll Cast", scope: "world", config: false, type: Object, default: {},
                onChange: (val) => {
                    if (!val?.id || val.id === lastGlitchCastId || Date.now() - (val.ts || 0) > 18000) return;
                    lastGlitchCastId = val.id;
                    launchGmGlitchAnimation(val);
                }
            });
        }

        mountChatBarV5();
        document.querySelectorAll("li.chat-message[data-message-id]").forEach((li) => {
            const m = game.messages?.get(li.dataset.messageId);
            if (m) decorateChatMessageV5(m, li);
        });
    }

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    setInterval(() => {
        mountChatBarV5();
        const re = document.querySelector(".roll-engine-overlay");
        if (re) enhanceRollEngineV5(re);
    }, 450);

    window.MVChatProfile = { open: openChatProfileEditorModal, getIdentity: getSavedChatIdentity };
    console.log("Multiversus | ✨ Patch v5 (Perfil Chat, Brasões 8%, Rolagem Parcial Glitch & Requisição) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 17_chat_patch_v5_perfil.js:", err);
    }
}
