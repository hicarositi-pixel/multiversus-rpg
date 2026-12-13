// Absorvido automaticamente de: Multiversus — Patch v6 (Dock Chat, Perfil Discord, Sons 3D & Visão GM) (id: qeAisg7KrKRwVrVJ)
// Grupo: chatGlobalUI
export function initChatPatchV6Dock() {
    try {
// Seu código aqui
// ============================================================================
// MULTIVERSUS — PATCH v6 ADD-ON
// • Dock Temático no lugar do Dice Tray antigo ([Rolar][3D][SFX][Perfil][Tema])
// • Perfil estilo Discord (Multi-Perfis, GIFs, Nome real, Brasão + Marca 8%)
// • Contraste & Visual Temático no Roll Engine (Print 3)
// • Rolagem Parcial GM: Mestres veem 3D real | Jogadores veem Glitch + Teste
// • Packs de Som 3D (Realista, Arcano, Cinematográfico, Arcade) + Juice Fusão
// ============================================================================
(() => {
    if (window._mvPatchV6Loaded) return;
    window._mvPatchV6Loaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const GLITCH_CAST_KEY = "mvGlitchRollCastV5";
    const LS_PROFILES = "mv_discord_profiles_v6";
    const LS_SOUND_PACK = "mv_dice3d_soundpack_v6";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => Math.random().toString(36).slice(2, 10);

    function toHex6(col, fb = "#38bdf8") {
        const s = String(col || "").trim();
        if (/^#[0-9a-f]{6}$/i.test(s)) return s;
        if (/^#[0-9a-f]{3}$/i.test(s)) return "#" + s.slice(1).split("").map((c) => c + c).join("");
        return fb;
    }
    function isLightColor(hex = "#000000") {
        const h = toHex6(hex, "#000000").slice(1);
        const lum = (0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16)) / 255;
        return lum > 0.62;
    }

    // Cache 64px SOMENTE para imagens estáticas (preserva GIFs animados!)
    const staticThumbCache = new Map();
    function getSafeAvatarSrc(src = "") {
        const url = String(src || "").trim();
        if (!url) return "";
        if (/\.gif(\?|#|$)/i.test(url)) return url; // GIF mantém animação nativa!
        if (staticThumbCache.has(url)) return staticThumbCache.get(url);
        staticThumbCache.set(url, url);
        try {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                if (img.naturalWidth <= 110 && img.naturalHeight <= 110) return;
                const c = document.createElement("canvas");
                c.width = 76; c.height = 76;
                const ctx = c.getContext("2d");
                const side = Math.min(img.naturalWidth, img.naturalHeight);
                ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 76, 76);
                c.toBlob((b) => { if (b) staticThumbCache.set(url, URL.createObjectURL(b)); }, "image/webp", 0.78);
            };
            img.src = url;
        } catch (_) {}
        return url;
    }

    // ========================================================================
    // 1. MULTI-PERFIS DE CHAT ESTILO DISCORD (SALVO POR USUÁRIO)
    // ========================================================================
    function getAtlas() {
        const d = game.settings.get(NS, ATLAS_KEY) || {};
        return { factions: d.factions || [], npcs: d.npcs || [], players: d.players || [] };
    }

    function findFaction(name) {
        if (!name) return null;
        const t = norm(name);
        return getAtlas().factions.find((f) => norm(f?.name) === t || norm(f?.name).includes(t)) || null;
    }

    function loadProfileStore() {
        const flagStore = game.user?.getFlag?.(NS, "mvDiscordProfilesV6");
        if (flagStore && Array.isArray(flagStore.profiles)) return foundry.utils.deepClone(flagStore);
        try {
            const loc = JSON.parse(localStorage.getItem(LS_PROFILES) || "null");
            if (loc && Array.isArray(loc.profiles)) return loc;
        } catch (_) {}
        // Migra identidade anterior se existir
        const prev = game.user?.getFlag?.(NS, "mvChatIdentityV5");
        const initProfiles = [];
        if (prev?.name) {
            initProfiles.push({
                id: "pf-init", name: prev.name, subtitle: prev.title || "",
                avatar: prev.img || "", color: "",
                factionName: prev.factionName || "", factionEmblem: prev.factionEmblem || ""
            });
        } else if (!game.user?.isGM && game.user?.character) {
            const a = game.user.character;
            const atlas = getAtlas();
            const central = atlas.players.find((p) => norm(p.name) === norm(a.name)) || atlas.npcs.find((n) => norm(n.name) === norm(a.name));
            const fac = findFaction(central?.factionName || "");
            initProfiles.push({
                id: "pf-main", name: central?.name || a.name, subtitle: central?.title || "",
                avatar: central?.iconImg || central?.img || a.img || "", color: "",
                factionName: fac?.name || central?.factionName || "", factionEmblem: fac?.emblem || fac?.img || ""
            });
        }
        return { activeId: initProfiles[0]?.id || null, hidden: Boolean(prev?.hidden), profiles: initProfiles };
    }

    async function saveProfileStore(store) {
        localStorage.setItem(LS_PROFILES, JSON.stringify(store));
        try { await game.user?.setFlag?.(NS, "mvDiscordProfilesV6", store); } catch (_) {}
        const active = !store.hidden ? store.profiles.find((p) => p.id === store.activeId) : null;
        // Mantém compatibilidade com o v5
        try {
            await game.user?.setFlag?.(NS, "mvChatIdentityV5", active
                ? { hidden: false, name: active.name, title: active.subtitle, img: active.avatar, factionName: active.factionName, factionEmblem: active.factionEmblem }
                : { hidden: true, name: "", img: "", factionName: "", factionEmblem: "" });
        } catch (_) {}
    }

    function getActiveProfile() {
        const st = loadProfileStore();
        if (st.hidden) return null;
        return st.profiles.find((p) => p.id === st.activeId) || null;
    }

    // ========================================================================
    // 2. CSS v6 (DOCK TEMÁTICO, DISCORD HEADER, ROLL ENGINE CONTRAST, JUICE 3D)
    // ========================================================================
    function ensureV6CSS() {
        if (document.getElementById("mv-patch-v6-css")) return;
        const st = document.createElement("style");
        st.id = "mv-patch-v6-css";
        st.textContent = `
            /* --- SUBSTITUIÇÃO DO DICE TRAY ANTIGO (PRINT 1) --- */
            .dice-tray > *:not(.mv-v6-dock),
            #chat-form .dice-tray > *:not(.mv-v6-dock) {
                display: none !important;
            }
            .dice-tray:has(.mv-v6-dock) {
                background: transparent !important;
                border: none !important;
                padding: 4px 0 2px !important;
                margin: 0 !important;
            }
            .mv-v6-dock {
                display: grid;
                grid-template-columns: 1.5fr repeat(4, 1fr);
                gap: 4px;
                width: 100%;
                padding: 5px;
                border-radius: var(--mv-ui-rad, 7px);
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg, #070a12) 94%, #000) 0%, #03050b 100%);
                border: 1.5px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 55%, transparent);
                box-shadow: 0 4px 16px rgba(0,0,0,0.65), inset 0 0 12px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 10%, transparent);
            }
            .mv-v6-dbtn {
                pointer-events: auto !important; cursor: pointer !important;
                width: 100% !important; min-width: 0 !important; height: 34px !important;
                padding: 3px 4px !important;
                border-radius: var(--mv-ui-rad, 5px) !important;
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 84%, rgba(255,255,255,0.06)) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 48%, transparent) !important;
                color: var(--mv-ui-text, #f1f5f9) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
                display: inline-flex !important; flex-direction: column !important;
                align-items: center !important; justify-content: center !important; gap: 2px !important;
                line-height: 1 !important; transition: all 0.14s ease !important;
            }
            .mv-v6-dbtn i { font-size: 11.5px; color: var(--mv-ui-p, #38bdf8); transition: color 0.14s; }
            .mv-v6-dbtn span { font-size: 7.5px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; }
            .mv-v6-dbtn.is-roll {
                flex-direction: row !important; gap: 5px !important;
                background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 22%, #050811) !important;
                border-color: var(--mv-ui-p, #38bdf8) !important;
            }
            .mv-v6-dbtn.is-roll span { font-size: 10px !important; }
            .mv-v6-dbtn:hover {
                background: var(--mv-ui-p, #38bdf8) !important;
                color: #05070e !important;
                border-color: var(--mv-ui-p, #38bdf8) !important;
                box-shadow: 0 0 12px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 50%, transparent) !important;
            }
            .mv-v6-dbtn:hover i { color: #05070e !important; }

            /* Barra superior do Chat (limpa quando o dock está embaixo; compacta quando não há dock) */
            .mv-chat-theme-bar {
                display: flex !important; align-items: center !important; justify-content: space-between !important;
                gap: 6px !important; padding: 5px 8px !important;
            }
            .mv-v6-top-id {
                display: inline-flex; align-items: center; gap: 5px;
                font-size: 9.5px; color: var(--mv-ui-text, #e2e8f0);
                max-width: 145px; overflow: hidden; cursor: pointer;
                padding: 2px 6px; border-radius: 99px;
                background: rgba(255,255,255,0.06);
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 40%, transparent);
            }
            .mv-v6-top-id img { width: 16px; height: 16px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
            .mv-v6-top-id span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

            /* --- PRINT 3: ROLL ENGINE TEMÁTICO & CONTRASTE PERFEITO --- */
            .roll-engine-overlay .roll-box {
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg, #070a12) 96%, #000) 0%, #03050a 100%) !important;
                border: 2px solid var(--mv-ui-p, #38bdf8) !important;
                border-radius: var(--mv-ui-rad, 10px) !important;
                box-shadow: 0 20px 65px rgba(0,0,0,0.94), 0 0 28px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 28%, transparent) !important;
                color: var(--mv-ui-text, #f1f5f9) !important;
                font-family: var(--mv-ui-fb, monospace) !important;
                max-height: 92vh !important; overflow-y: auto !important;
            }
            .roll-engine-overlay .re-header h2 {
                color: var(--mv-ui-p, #38bdf8) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
            }
            .roll-engine-overlay .pool-display {
                margin: 8px 0 12px !important; padding: 8px 6px !important;
                background: rgba(0,0,0,0.45) !important; border-radius: 6px !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 28%, transparent) !important;
            }
            .roll-engine-overlay .pd-item { display: flex; align-items: center; gap: 4px; font-weight: 800; color: #f8fafc !important; }
            .roll-engine-overlay .pd-item input { color: #ffffff !important; border-bottom-color: var(--mv-ui-p, #38bdf8) !important; }
            .roll-engine-overlay .pd-item.hd input { color: #f87171 !important; }
            .roll-engine-overlay .pd-item.wd input { color: #facc15 !important; }
            .roll-engine-overlay .execute-btn {
                background: var(--mv-ui-p, #38bdf8) !important;
                color: var(--mv-v6-on-primary, #04070e) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
                border-radius: var(--mv-ui-rad, 6px) !important;
            }
            .roll-engine-overlay .mv-re-v5-tab.active {
                background: var(--mv-ui-p, #38bdf8) !important;
                color: var(--mv-v6-on-primary, #04070e) !important;
            }
            .roll-engine-overlay #re5-send-req {
                background: linear-gradient(90deg, var(--mv-ui-p, #38bdf8), color-mix(in srgb, var(--mv-ui-p, #38bdf8) 72%, #ffffff)) !important;
                color: var(--mv-v6-on-primary, #04070e) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
                border: 1px solid rgba(255,255,255,0.28) !important;
                box-shadow: 0 0 16px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 40%, transparent) !important;
            }

            /* --- PRINT 4: PERFIL ESTILO DISCORD NO CHAT --- */
            .mv-dc-msg-hdr {
                display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1;
            }
            .mv-dc-msg-av {
                width: 36px; height: 36px; border-radius: 50%; object-fit: cover;
                border: 2px solid var(--dc-col, var(--msg-p, var(--mv-ui-p, #38bdf8)));
                box-shadow: 0 0 10px color-mix(in srgb, var(--dc-col, var(--msg-p, #38bdf8)) 40%, transparent);
                flex-shrink: 0; background: #050811;
            }
            .mv-dc-msg-meta {
                display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1;
            }
            .mv-dc-msg-top {
                display: flex; align-items: center; gap: 5px; min-width: 0;
            }
            .mv-dc-msg-name {
                font-family: var(--msg-fh, var(--mv-ui-fh, monospace));
                font-size: 12.5px; font-weight: 800;
                color: var(--dc-col, var(--msg-p, var(--mv-ui-p, #38bdf8)));
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                text-shadow: 0 0 8px color-mix(in srgb, var(--dc-col, var(--msg-p, #38bdf8)) 40%, transparent);
            }
            .mv-dc-msg-fac {
                display: inline-flex; align-items: center; gap: 4px;
                font-size: 9px; padding: 1px 6px; border-radius: 99px;
                background: rgba(0,0,0,0.45);
                border: 1px solid color-mix(in srgb, var(--dc-col, var(--msg-p, #38bdf8)) 45%, transparent);
                color: #cbd5e1; max-width: 145px; flex-shrink: 1; min-width: 0;
            }
            .mv-dc-msg-fac img { width: 13px; height: 13px; border-radius: 50%; object-fit: contain; flex-shrink: 0; }
            .mv-dc-msg-fac span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .mv-dc-msg-sub {
                font-size: 9.5px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }

            /* Juice extra na fusão dos conjuntos 3D */
            .mv-three-stage-box.mv-v6-fusion-pulse {
                animation: mvV6FusionPulse 0.45s ease-out;
            }
            @keyframes mvV6FusionPulse {
                0%   { box-shadow: 0 22px 65px rgba(0,0,0,0.95), 0 0 55px var(--d-p, #38bdf8), inset 0 0 32px color-mix(in srgb, var(--d-p,#38bdf8) 40%, transparent); }
                100% { box-shadow: 0 22px 65px rgba(0,0,0,0.95), 0 0 30px color-mix(in srgb, var(--d-p,#38bdf8) 34%, transparent); }
            }
        `;
        document.head.appendChild(st);
    }

    function syncAutoContrastVar() {
        const p = getComputedStyle(document.body).getPropertyValue("--mv-ui-p").trim() || "#38bdf8";
        document.documentElement.style.setProperty("--mv-v6-on-primary", isLightColor(p) ? "#05070e" : "#ffffff");
    }

    // ========================================================================
    // 3. DOCK RÁPIDO NO LUGAR DO DICE TRAY + BARRA SUPERIOR ADAPTÁVEL
    // ========================================================================
    function openNormalRollEngine() {
        Hooks.callAll("nexusToggleApp", "dados");
        setTimeout(() => {
            if (document.querySelector(".roll-engine-overlay")) return;
            const btn = document.querySelector("[title*='Rolar'], [title*='Dados'], .fa-dice-d20")?.closest("button, div");
            if (btn && !btn.closest(".mv-v6-dock, .mv-chat-theme-bar")) btn.click();
        }, 120);
    }

    function buildDockElement() {
        const dock = document.createElement("div");
        dock.className = "mv-v6-dock";
        dock.innerHTML = `
            <button type="button" class="mv-v6-dbtn is-roll" data-d="roll" title="Abrir Rolagem Normal do Sistema (/r)">
                <i class="fas fa-dice-d20"></i><span>Rolar</span>
            </button>
            <button type="button" class="mv-v6-dbtn" data-d="3d" title="Configurar Dados 3D (Cor, Material, Packs de Som e Efeitos)">
                <i class="fas fa-cubes"></i><span>3D</span>
            </button>
            <button type="button" class="mv-v6-dbtn" data-d="sfx" title="Abrir Soundboard (Músicas Tema & Efeitos Sonoros)">
                <i class="fas fa-sliders-h"></i><span>SFX</span>
            </button>
            <button type="button" class="mv-v6-dbtn" data-d="profile" title="Estúdio de Perfil do Chat (Multi-Perfis, GIFs & Brasões)">
                <i class="fas fa-id-badge"></i><span>Perfil</span>
            </button>
            <button type="button" class="mv-v6-dbtn" data-d="theme" title="Trocar Tema Principal, Wallpaper do Menu & Opções">
                <i class="fas fa-palette"></i><span>Tema</span>
            </button>
        `;
        dock.querySelector('[data-d="roll"]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); openNormalRollEngine(); };
        dock.querySelector('[data-d="3d"]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.openMVDiceCustomizer?.(); };
        dock.querySelector('[data-d="sfx"]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.MVSoundboard?.open?.(); };
        dock.querySelector('[data-d="profile"]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); openDiscordProfileStudio(); };
        dock.querySelector('[data-d="theme"]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); window.openMVAccountThemePicker?.(); };
        return dock;
    }

    function syncChatDockAndTopbar() {
        ensureV6CSS();
        syncAutoContrastVar();

        // 1) Monta o Dock no lugar da bandeja de dados (.dice-tray) abaixo do input do chat
        const tray = document.querySelector("#chat-form .dice-tray, .dice-tray");
        const hasBottomDock = Boolean(tray);
        if (tray && !tray.querySelector(".mv-v6-dock")) {
            tray.appendChild(buildDockElement());
        }

        // 2) Barra superior do chat: limpa botões velhos e mostra indicador do Perfil ativo (ou dock compacto se não houver bandeja inferior)
        const topBar = document.querySelector(".mv-chat-theme-bar");
        if (!topBar) return;
        topBar.querySelectorAll(".mv-chat-mini-btn, .mv-chat-dice-btn, .mv-chat-sb-btn, .mv-chat-sb-pro, .mv-chat-actions-v43, .mv-chat-actions-v5").forEach((b) => b.remove());

        if (hasBottomDock) {
            topBar.querySelector(".mv-v6-top-fallback")?.remove();
            const prof = getActiveProfile();
            let idPill = topBar.querySelector(".mv-v6-top-id");
            if (!idPill) {
                idPill = document.createElement("div");
                idPill.className = "mv-v6-top-id";
                idPill.title = "Clique para trocar seu Perfil do Chat";
                idPill.onclick = () => openDiscordProfileStudio();
                topBar.appendChild(idPill);
            }
            const label = prof ? prof.name : (game.user?.name || "Conta");
            const av = prof?.avatar ? `<img src="${esc(getSafeAvatarSrc(prof.avatar))}" />` : `<i class="fas fa-user-circle" style="color:var(--mv-ui-p,#38bdf8);"></i>`;
            const sig = `${label}|${prof?.avatar || ""}`;
            if (idPill.dataset.sig !== sig) {
                idPill.dataset.sig = sig;
                idPill.innerHTML = `${av}<span>${esc(label)}</span>`;
            }
        } else if (!topBar.querySelector(".mv-v6-top-fallback")) {
            topBar.querySelector(".mv-v6-top-id")?.remove();
            const fb = buildDockElement();
            fb.classList.add("mv-v6-top-fallback");
            fb.style.cssText = "padding:2px;border:none;background:transparent;box-shadow:none;max-width:210px;";
            topBar.appendChild(fb);
        }
    }

    // ========================================================================
    // 4. ESTÚDIO DE PERFIL ESTILO DISCORD (MULTI-PERFIS + GIF + BRASÃO + CENTRAL)
    // ========================================================================
    function openDiscordProfileStudio(onChanged = null) {
        ensureV6CSS();
        document.getElementById("mv-v5-modal")?.remove();

        const store = loadProfileStore();
        const atlas = getAtlas();
        let editingId = store.activeId || null;

        const ov = document.createElement("div");
        ov.id = "mv-v5-modal";
        ov.innerHTML = `<div class="mv-v5-card" style="width:min(760px,95vw);" id="mv-dc-studio-root"></div>`;
        document.body.appendChild(ov);
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        const render = () => {
            const root = ov.querySelector("#mv-dc-studio-root");
            const cur = store.profiles.find((p) => p.id === editingId) || null;
            const facOpts = atlas.factions.map((f) => `<option value="${esc(f.name)}" ${cur?.factionName === f.name ? "selected" : ""}>${esc(f.name)}</option>`).join("");
            const importList = [
                ...(game.actors?.contents || []).filter((a) => game.user?.isGM || a.isOwner).map((a) => a.name),
                ...(game.user?.isGM ? atlas.npcs.map((n) => n.name) : [])
            ].filter((v, i, arr) => v && arr.indexOf(v) === i).sort();

            root.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:8px;">
                    <strong style="color:var(--mv-ui-p,#38bdf8);font-size:13.5px;"><i class="fas fa-id-badge"></i> PERFIL DO CHAT (MULTI-PERFIS & GIF)</strong>
                    <div style="display:flex;gap:6px;">
                        <button type="button" class="mv-partial-rev-btn" id="dc-toggle-hide" style="border-color:${store.hidden ? "#22c55e" : "#ef4444"} !important;color:${store.hidden ? "#86efac" : "#fca5a5"} !important;">
                            ${store.hidden ? "👁️ Reativar Perfil" : "🙈 Ocultar Perfil"}
                        </button>
                        <button type="button" class="mv-partial-rev-btn" id="dc-close">✕</button>
                    </div>
                </div>

                <div style="display:grid;grid-template-columns:230px 1fr;gap:12px;min-height:340px;">
                    <!-- Lista de Perfis Salvos -->
                    <div style="display:flex;flex-direction:column;gap:6px;border-right:1px solid rgba(255,255,255,0.08);padding-right:10px;">
                        <div style="display:flex;gap:4px;">
                            <button type="button" class="mv-partial-rev-btn" id="dc-new" style="flex:1;border-color:var(--mv-ui-p,#38bdf8) !important;">+ Novo Perfil</button>
                        </div>
                        <div style="display:flex;gap:4px;">
                            <input type="text" id="dc-imp-in" list="dc-imp-dl" placeholder="Puxar da Central/Ficha..." style="flex:1;min-width:0;background:#04070e;border:1px solid #334155;color:#fff;padding:4px 6px;border-radius:4px;font-size:10.5px;" />
                            <datalist id="dc-imp-dl">${importList.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
                            <button type="button" class="mv-partial-rev-btn" id="dc-imp-btn" title="Importar nome, foto e brasão">📥</button>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:5px;max-height:290px;overflow-y:auto;">
                            ${store.profiles.map((p) => `
                                <div class="mv-v5-char-pick ${store.activeId === p.id && !store.hidden ? "active" : ""}" data-pid="${p.id}" style="padding:5px 7px;">
                                    <img src="${esc(getSafeAvatarSrc(p.avatar) || "icons/svg/mystery-man.svg")}" style="width:28px;height:28px;" />
                                    <div style="min-width:0;flex:1;">
                                        <strong style="font-size:11px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</strong>
                                        <small style="font-size:9px;color:#94a3b8;">${store.activeId === p.id && !store.hidden ? "● ATIVO" : esc(p.factionName || "Custom")}</small>
                                    </div>
                                </div>`).join("") || `<div style="font-size:11px;color:#64748b;padding:8px;">Crie seu primeiro perfil ou puxe da Central acima.</div>`}
                        </div>
                    </div>

                    <!-- Editor & Preview estilo Discord -->
                    <div style="display:flex;flex-direction:column;gap:8px;">
                        ${cur ? `
                        <div style="padding:8px 10px;border-radius:7px;background:rgba(0,0,0,0.55);border:1px solid color-mix(in srgb,${esc(cur.color || "var(--mv-ui-p,#38bdf8)")} 55%,transparent);position:relative;overflow:hidden;">
                            ${cur.factionEmblem ? `<img src="${esc(cur.factionEmblem)}" style="position:absolute;right:6px;bottom:2px;width:54px;height:54px;object-fit:contain;opacity:0.12;pointer-events:none;" />` : ""}
                            <div class="mv-dc-msg-hdr" style="--dc-col:${esc(cur.color || "var(--mv-ui-p,#38bdf8)")};">
                                <img class="mv-dc-msg-av" src="${esc(cur.avatar || "icons/svg/mystery-man.svg")}" />
                                <div class="mv-dc-msg-meta">
                                    <div class="mv-dc-msg-top">
                                        <span class="mv-dc-msg-name">${esc(cur.name || "Sem Nome")}</span>
                                        ${cur.factionName ? `<span class="mv-dc-msg-fac">${cur.factionEmblem ? `<img src="${esc(cur.factionEmblem)}" />` : ""}<span>${esc(cur.factionName)}</span></span>` : ""}
                                    </div>
                                    ${cur.subtitle ? `<span class="mv-dc-msg-sub">${esc(cur.subtitle)}</span>` : ""}
                                </div>
                            </div>
                        </div>

                        <div style="display:grid;grid-template-columns:1.3fr 1fr auto;gap:6px;">
                            <input type="text" id="dc-name" value="${esc(cur.name)}" placeholder="Nome exibido no Chat" style="background:#04070e;border:1px solid #334155;color:#fff;padding:5px 8px;border-radius:4px;font-size:11.5px;" />
                            <input type="text" id="dc-sub" value="${esc(cur.subtitle || "")}" placeholder="Subtítulo / Cargo (opcional)" style="background:#04070e;border:1px solid #334155;color:#fff;padding:5px 8px;border-radius:4px;font-size:11.5px;" />
                            <input type="color" id="dc-col" value="${toHex6(cur.color, "#38bdf8")}" title="Cor do Nome (deixe ou clique em Resetar p/ usar tema)" style="width:34px;height:30px;padding:0;border:none;background:transparent;cursor:pointer;" />
                        </div>

                        <div style="display:flex;gap:6px;">
                            <input type="text" id="dc-av" value="${esc(cur.avatar || "")}" placeholder="URL do Avatar ou GIF animado (.gif, .png, .webp)..." style="flex:1;background:#04070e;border:1px solid #334155;color:#fff;padding:5px 8px;border-radius:4px;font-size:11px;" />
                            <button type="button" class="mv-partial-rev-btn" id="dc-pick-av" title="Escolher arquivo no Foundry">📁</button>
                        </div>

                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                            <select id="dc-fac" style="background:#04070e;border:1px solid #334155;color:#fff;padding:5px 7px;border-radius:4px;font-size:11px;">
                                <option value="">— Sem Facção / Brasão —</option>
                                ${facOpts}
                            </select>
                            <input type="text" id="dc-emb" value="${esc(cur.factionEmblem || "")}" placeholder="URL Brasão customizado (opcional)" style="background:#04070e;border:1px solid #334155;color:#fff;padding:5px 8px;border-radius:4px;font-size:11px;" />
                        </div>

                        <div style="display:flex;justify-content:space-between;gap:6px;margin-top:auto;">
                            <button type="button" class="mv-partial-rev-btn" id="dc-del" style="border-color:#ef4444 !important;color:#fca5a5 !important;">🗑️ Excluir</button>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="mv-partial-rev-btn" id="dc-save" style="border-color:#22c55e !important;color:#86efac !important;">💾 Salvar & Usar no Chat</button>
                            </div>
                        </div>
                        ` : `<div style="padding:30px;text-align:center;color:#94a3b8;">Selecione um perfil à esquerda, clique em <b>+ Novo Perfil</b> ou importe da Central MV!</div>`}
                    </div>
                </div>`;

            root.querySelector("#dc-close").onclick = () => ov.remove();
            root.querySelector("#dc-toggle-hide").onclick = async () => {
                store.hidden = !store.hidden;
                await saveProfileStore(store);
                syncChatDockAndTopbar();
                if (typeof onChanged === "function") onChanged(getActiveProfile());
                render();
            };
            root.querySelector("#dc-new").onclick = () => {
                const np = { id: "pf-" + uid(), name: game.user.name, subtitle: "", avatar: "", color: "", factionName: "", factionEmblem: "" };
                store.profiles.unshift(np);
                editingId = np.id;
                store.activeId = np.id;
                store.hidden = false;
                render();
            };
            root.querySelector("#dc-imp-btn").onclick = () => {
                const nm = root.querySelector("#dc-imp-in").value.trim();
                if (!nm) return;
                const central = atlas.npcs.find((n) => norm(n.name) === norm(nm)) || atlas.players.find((p) => norm(p.name) === norm(nm));
                const actor = game.actors.find((a) => norm(a.name) === norm(nm));
                const fac = findFaction(central?.factionName || "");
                const np = {
                    id: "pf-" + uid(),
                    name: central?.name || actor?.name || nm,
                    subtitle: central?.title || "",
                    avatar: central?.iconImg || central?.img || actor?.img || "",
                    color: "",
                    factionName: fac?.name || central?.factionName || "",
                    factionEmblem: fac?.emblem || fac?.img || ""
                };
                store.profiles.unshift(np);
                editingId = np.id;
                store.activeId = np.id;
                store.hidden = false;
                render();
            };
            root.querySelectorAll("[data-pid]").forEach((el) => {
                el.onclick = async () => {
                    editingId = el.dataset.pid;
                    store.activeId = el.dataset.pid;
                    store.hidden = false;
                    await saveProfileStore(store);
                    syncChatDockAndTopbar();
                    if (typeof onChanged === "function") onChanged(getActiveProfile());
                    render();
                };
            });

            if (cur) {
                root.querySelector("#dc-fac").onchange = (e) => {
                    cur.factionName = e.target.value;
                    const f = findFaction(e.target.value);
                    if (f) cur.factionEmblem = f.emblem || f.img || cur.factionEmblem;
                    render();
                };
                root.querySelector("#dc-pick-av").onclick = () => {
                    new FilePicker({ type: "image", current: cur.avatar || "", callback: (p) => { cur.avatar = p; render(); } }).browse();
                };
                root.querySelector("#dc-del").onclick = async () => {
                    store.profiles = store.profiles.filter((x) => x.id !== cur.id);
                    editingId = store.profiles[0]?.id || null;
                    if (store.activeId === cur.id) store.activeId = editingId;
                    await saveProfileStore(store);
                    syncChatDockAndTopbar();
                    render();
                };
                root.querySelector("#dc-save").onclick = async () => {
                    cur.name = root.querySelector("#dc-name").value.trim() || game.user.name;
                    cur.subtitle = root.querySelector("#dc-sub").value.trim();
                    cur.color = root.querySelector("#dc-col").value;
                    cur.avatar = root.querySelector("#dc-av").value.trim();
                    cur.factionName = root.querySelector("#dc-fac").value;
                    cur.factionEmblem = root.querySelector("#dc-emb").value.trim();
                    store.activeId = cur.id;
                    store.hidden = false;
                    await saveProfileStore(store);
                    syncChatDockAndTopbar();
                    if (typeof onChanged === "function") onChanged(cur);
                    ui.notifications.info(`✔ Perfil "${cur.name}" ativado no Chat!`);
                    ov.remove();
                };
            }
        };
        render();
    }

    // Carimba o perfil Discord nas mensagens e corrige o speaker.alias (Print 4)
    Hooks.on("preCreateChatMessage", (doc) => {
        try {
            const prof = getActiveProfile();
            if (!prof) return;
            doc.updateSource({
                "speaker.alias": prof.name,
                [`flags.${NS}.mvChatIdV6`]: {
                    name: prof.name,
                    subtitle: prof.subtitle || "",
                    avatar: prof.avatar || "",
                    color: prof.color || "",
                    factionName: prof.factionName || "",
                    factionEmblem: prof.factionEmblem || ""
                }
            });
        } catch (_) {}
    });

    function applyDiscordHeaderToMessage(message, el) {
        if (!el || !(el instanceof HTMLElement)) return;
        const p6 = message.flags?.[NS]?.mvChatIdV6;
        const p5 = message.flags?.[NS]?.mvChatIdV5;
        const prof = p6 || (p5?.name ? { name: p5.name, subtitle: "", avatar: p5.img, color: "", factionName: p5.factionName, factionEmblem: p5.factionEmblem } : null);
        if (!prof || el.dataset.mvDcV6Done === "1") return;
        el.dataset.mvDcV6Done = "1";

        const senderEl = el.querySelector(".message-sender");
        if (senderEl) {
            senderEl.innerHTML = `
                <div class="mv-dc-msg-hdr" style="${prof.color ? `--dc-col:${esc(prof.color)};` : ""}">
                    ${prof.avatar ? `<img class="mv-dc-msg-av" loading="lazy" src="${esc(getSafeAvatarSrc(prof.avatar))}" />` : ""}
                    <div class="mv-dc-msg-meta">
                        <div class="mv-dc-msg-top">
                            <span class="mv-dc-msg-name">${esc(prof.name)}</span>
                            ${prof.factionName ? `<span class="mv-dc-msg-fac" title="${esc(prof.factionName)}">${prof.factionEmblem ? `<img loading="lazy" src="${esc(getSafeAvatarSrc(prof.factionEmblem))}" />` : ""}<span>${esc(prof.factionName)}</span></span>` : ""}
                        </div>
                        ${prof.subtitle ? `<span class="mv-dc-msg-sub">${esc(prof.subtitle)}</span>` : ""}
                    </div>
                </div>`;
        }

        // Garante marca d'água 8% no fundo do card
        if (prof.factionEmblem && !el.querySelector(".mv-chat-faction-wm")) {
            el.classList.add("mv-has-watermark");
            const wm = document.createElement("img");
            wm.className = "mv-chat-faction-wm";
            wm.loading = "lazy";
            wm.src = getSafeAvatarSrc(prof.factionEmblem);
            el.appendChild(wm);
        }
    }

    Hooks.on("renderChatMessageHTML", (m, h) => applyDiscordHeaderToMessage(m, h));
    Hooks.on("renderChatMessage", (m, h) => applyDiscordHeaderToMessage(m, h instanceof HTMLElement ? h : h?.[0]));

    // ========================================================================
    // 5. VISÃO GM (3D NORMAL) VS JOGADORES (GLITCH) EM ROLAGENS PARCIAIS
    // ========================================================================
    function patchGlitchVisibilityForGMs() {
        const gSet = game.settings.settings.get(`${NS}.${GLITCH_CAST_KEY}`);
        if (!gSet || gSet._mvV6Wrapped) return;
        const orig = gSet.onChange;
        gSet._mvV6Wrapped = true;
        gSet.onChange = (val) => {
            if (!val) return;
            // GMs veem a rolagem 3D REAL (exceto quando clicar em "Testar Glitch")!
            if (game.user?.isGM && !val.forceGmPreview) return;
            if (typeof orig === "function") orig(val);
        };
    }

    // Dispara a rolagem 3D real na tela de TODOS os GMs quando uma rolagem parcial é criada
    Hooks.on("createChatMessage", (msg) => {
        if (!game.user?.isGM) return;
        const pr = msg.flags?.[NS]?.mvPartialRoll;
        if (!pr?.isPartial || !window.MVDice3D?.launchStage) return;

        const dice = [];
        (pr.sets || []).forEach((s) => { for (let i = 0; i < s.w; i++) dice.push({ type: "d", val: s.h }); });
        (pr.loose || []).forEach((v) => dice.push({ type: "d", val: v }));
        if (!dice.length) return;

        const cs = getComputedStyle(document.body);
        const theme = {
            key: "terminal",
            primary: cs.getPropertyValue("--mv-ui-p").trim() || pr.glitchColor || "#ef4444",
            secondary: cs.getPropertyValue("--mv-ui-s").trim() || "#f8fafc",
            bg: cs.getPropertyValue("--mv-ui-bg").trim() || "#070a12",
            fontHead: cs.getPropertyValue("--mv-ui-fh").trim() || "monospace",
            fontBody: cs.getPropertyValue("--mv-ui-fb").trim() || "monospace",
            radius: cs.getPropertyValue("--mv-ui-rad").trim() || "8px"
        };
        window.MVDice3D.launchStage({
            actionName: `${msg.speaker?.alias || "MESTRE"} (VISÃO GM — REAL)`,
            actorName: "ROLAGEM PARCIAL",
            dice,
            theme,
            isMine: (msg.author?.id || msg.user) === game.user.id,
            interactiveWiggle: false
        });
    });

    // ========================================================================
    // 6. PACKS DE SOM PARA DADOS 3D + JUICE NA FUSÃO + BOTÃO TESTAR GLITCH
    // ========================================================================
    function getSoundPack() { return localStorage.getItem(LS_SOUND_PACK) || "realistic"; }
    function setSoundPack(p) { localStorage.setItem(LS_SOUND_PACK, p); }

    let sfxCtx = null;
    function playFusionPackSound(isCrit) {
        const cfg = window.MVDice3D?.getCfg?.() || {};
        const pack = getSoundPack();
        if (cfg.muted || pack === "muted") return;
        try {
            if (!sfxCtx) sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
            const now = sfxCtx.currentTime;

            if (pack === "realistic") {
                // Baque seco de madeira + ressonância sutil (sem som de videogame!)
                const osc = sfxCtx.createOscillator(), g = sfxCtx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(isCrit ? 190 : 125, now);
                osc.frequency.exponentialRampToValueAtTime(36, now + (isCrit ? 0.35 : 0.16));
                g.gain.setValueAtTime(isCrit ? 0.16 : 0.1, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.38 : 0.18));
                osc.connect(g); g.connect(sfxCtx.destination);
                osc.start(now); osc.stop(now + 0.4);
            } else if (pack === "arcane") {
                const notes = isCrit ? [587.33, 880, 1174.66, 1760] : [523.25, 783.99];
                notes.forEach((f, i) => {
                    const osc = sfxCtx.createOscillator(), g = sfxCtx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(f, now + i * 0.045);
                    g.gain.setValueAtTime(0.055, now + i * 0.045);
                    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.65);
                    osc.connect(g); g.connect(sfxCtx.destination);
                    osc.start(now + i * 0.045); osc.stop(now + i * 0.045 + 0.7);
                });
            } else if (pack === "cinematic") {
                const osc = sfxCtx.createOscillator(), g = sfxCtx.createGain();
                osc.type = "sawtooth";
                const flt = sfxCtx.createBiquadFilter();
                flt.type = "lowpass"; flt.frequency.setValueAtTime(isCrit ? 900 : 320, now);
                osc.frequency.setValueAtTime(isCrit ? 110 : 72, now);
                osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
                g.gain.setValueAtTime(0.11, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
                osc.connect(flt); flt.connect(g); g.connect(sfxCtx.destination);
                osc.start(now); osc.stop(now + 0.62);
            }
        } catch (_) {}
    }

    // Observa fusão de conjuntos no palco 3D para adicionar pulso visual + som do Pack escolhido
    const fusionObserver = new MutationObserver((muts) => {
        muts.forEach((m) => {
            m.addedNodes.forEach((n) => {
                if (n instanceof HTMLElement && n.classList.contains("mv-set-pill")) {
                    const box = n.closest(".mv-three-stage-box");
                    if (box) {
                        box.classList.remove("mv-v6-fusion-pulse");
                        void box.offsetWidth;
                        box.classList.add("mv-v6-fusion-pulse");
                    }
                    playFusionPackSound(n.classList.contains("crit-pill"));
                }
            });
        });
    });

    function enhanceDiceStudioAndRollEngine() {
        // 1) Injeta seletor de Pack de Som + botão Testar Glitch (GM) no Estúdio 3D
        const studio = document.getElementById("mv-dice3d-customizer");
        if (studio && !studio.querySelector("#mv-v6-snd-pack")) {
            const testBtn = studio.querySelector("#mv-dc-test");
            if (testBtn?.parentElement) {
                const packRow = document.createElement("label");
                packRow.className = "mv-dc-row";
                packRow.innerHTML = `
                    <span>🔊 Pack de Som na Fusão</span>
                    <select id="mv-v6-snd-pack">
                        <option value="realistic" ${getSoundPack() === "realistic" ? "selected" : ""}>🎲 Madeira / Mesa Realista</option>
                        <option value="arcane" ${getSoundPack() === "arcane" ? "selected" : ""}>✨ Arcano / Cristal</option>
                        <option value="cinematic" ${getSoundPack() === "cinematic" ? "selected" : ""}>🎬 Cinematográfico Sombrio</option>
                        <option value="retro" ${getSoundPack() === "retro" ? "selected" : ""}>🕹️ Arcade Padrão</option>
                    </select>`;
                packRow.querySelector("select").onchange = (e) => setSoundPack(e.target.value);
                testBtn.parentElement.parentElement.insertBefore(packRow, testBtn.parentElement);

                if (game.user?.isGM) {
                    const glBtn = document.createElement("button");
                    glBtn.type = "button";
                    glBtn.style.cssText = "padding:9px 10px;border:1px solid #ef4444;border-radius:6px;background:rgba(239,68,68,0.16);color:#fca5a5;font-weight:800;cursor:pointer;";
                    glBtn.textContent = "👁️ Glitch";
                    glBtn.title = "Testar como os jogadores veem sua Rolagem Parcial de Mestre";
                    glBtn.onclick = () => {
                        studio.remove();
                        game.settings.set(NS, GLITCH_CAST_KEY, {
                            id: "glt-" + uid(), ts: Date.now(), forceGmPreview: true,
                            speakerName: getActiveProfile()?.name || game.user.name,
                            actionName: "TESTE VISÃO JOGADOR (GLITCH)",
                            color: "#ef4444", style: "auto", diceCount: 6, gmSummary: "3x10 | 2x7"
                        });
                    };
                    testBtn.parentElement.appendChild(glBtn);
                }
            }
        }

        // 2) Conecta o botão "Trocar" no Roll Engine ao novo Estúdio Discord
        const rePick = document.querySelector(".roll-engine-overlay #re5-pick-char");
        if (rePick && !rePick.dataset.v6Studio) {
            rePick.dataset.v6Studio = "1";
            rePick.onclick = (e) => {
                e.preventDefault(); e.stopPropagation();
                openDiscordProfileStudio((prof) => {
                    const lbl = document.querySelector(".roll-engine-overlay #re5-sp-lbl");
                    if (lbl) lbl.innerHTML = `<b>${esc(prof ? prof.name : game.user.name)}</b>${prof?.factionName ? `<small style="color:var(--mv-ui-p,#38bdf8);"> (${esc(prof.factionName)})</small>` : ""}`;
                });
            };
        }

        // 3) Observa container 3D para juice de fusão
        const multiRoot = document.getElementById("mv-three-multi-root");
        if (multiRoot && !multiRoot.dataset.v6Obs) {
            multiRoot.dataset.v6Obs = "1";
            fusionObserver.observe(multiRoot, { childList: true, subtree: true });
        }
    }

    const boot = () => {
        ensureV6CSS();
        patchGlitchVisibilityForGMs();
        syncChatDockAndTopbar();
        document.querySelectorAll("li.chat-message[data-message-id]").forEach((li) => {
            const m = game.messages?.get(li.dataset.messageId);
            if (m) applyDiscordHeaderToMessage(m, li);
        });
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    setInterval(() => {
        patchGlitchVisibilityForGMs();
        syncChatDockAndTopbar();
        enhanceDiceStudioAndRollEngine();
    }, 550);

    window.MVChatProfile = { open: openDiscordProfileStudio, getActive: getActiveProfile };
    console.log("Multiversus | ✨ Patch v6 (Dock Rápido, Perfil Discord c/ GIF, Packs Som 3D & Visão GM) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 18_chat_patch_v6_dock.js:", err);
    }
}
