// Absorvido automaticamente de: Central MV — Aba Sessão, Trilhas, Teatro & Biblioteca (id: 9VgcNjFYV4FerwpN)
// Grupo: sessionAudio
export function initSessaoTrilhasBiblioteca() {
    try {
// ============================================================================
// CENTRAL MV — ABA "🎯 SESSÃO" v2 (CENAS, PASTAS DE MÚSICAS & SFX, FILA,
// JOGADORES DA SESSÃO, TEATRO REAL COM AURA & DOSSIÊ RP PADRÃO)
// Requer o script "Multiversus — Áudio Universal, Teatro Bridge, Dossiê RP"
// ============================================================================
(() => {
    if (window._mvCentralSessionPatchV2Loaded) return;
    window._mvCentralSessionPatchV2Loaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const DESK_FLAG = "mvSessionDeskV1";
    const HUB_FLAG = "gmHubData";
    const BROADCAST_KEY = "mvLiveBroadcast";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => Math.random().toString(36).slice(2, 10);

    // Ícones nomeados por tipo de áudio
    const AUDIO_TYPES = {
        ost:         { icon: "🎬", label: "OST" },
        music:       { icon: "🎵", label: "Música" },
        char_theme:  { icon: "🎭", label: "Tema de Personagem" },
        scene_theme: { icon: "🗺️", label: "Tema de Cena" },
        sfx_once:    { icon: "⚡", label: "Efeito Sonoro Imediato" },
        sfx_loop:    { icon: "🌧️", label: "Efeito Sonoro Duradouro" }
    };

    const DEFAULT_AUDIO_FOLDERS = [
        "🎬 OSTs",
        "🎵 Músicas MV",
        "🎭 Temas de Personagem",
        "🗺️ Temas de Cena",
        "⚡ Efeitos Sonoros (Imediatos)",
        "🌧️ Efeitos Sonoros (Duradouros)"
    ];

    // ========================================================================
    // 1. PROJEÇÃO DE BIBLIOTECA & IMAGENS (LEVE PARA TODOS OS JOGADORES)
    // ========================================================================
    let lastBcId = "";
    function ensureBroadcast() {
        if (!game.settings.settings.has(`${NS}.${BROADCAST_KEY}`)) {
            game.settings.register(NS, BROADCAST_KEY, {
                name: "Central MV — Projeção Biblioteca", scope: "world", config: false, type: Object, default: {},
                onChange: (val) => handleLibBroadcast(val)
            });
        }
    }

    function openLibOverlay(p) {
        if (!document.getElementById("mv-sd-bc2-css")) {
            const st = document.createElement("style");
            st.id = "mv-sd-bc2-css";
            st.textContent = `
                #mv-live-broadcast-ov { position:fixed;inset:0;z-index:2147483500;background:rgba(2,4,10,0.85);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:20px;font-family:var(--mv-ui-fb,monospace); }
                .mv-bc-card { width:min(860px,94vw);max-height:90vh;display:flex;flex-direction:column;overflow:hidden;background:#060912;border:2px solid var(--mv-ui-p,#38bdf8);border-radius:10px;color:#f1f5f9;box-shadow:0 24px 80px #000; }
                .mv-bc-head { display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:rgba(255,255,255,0.04);border-bottom:1px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 50%,transparent); }
                .mv-bc-body { flex:1;overflow-y:auto;padding:16px; }
                .mv-bc-body.is-iframe { padding:0;overflow:hidden;height:74vh; }
                .mv-bc-iframe { width:100%;height:100%;border:none;background:#05070e; }
            `;
            document.head.appendChild(st);
        }
        document.getElementById("mv-live-broadcast-ov")?.remove();
        const ov = document.createElement("div");
        ov.id = "mv-live-broadcast-ov";
        const isIfr = Boolean(p.isIframe && p.html);
        const body = p.kind === "image"
            ? `<img src="${esc(p.img)}" style="max-width:100%;max-height:74vh;display:block;margin:0 auto;border-radius:6px;" />${p.text ? `<p style="text-align:center;margin-top:10px;color:#cbd5e1;">${esc(p.text)}</p>` : ""}`
            : (isIfr ? `<iframe class="mv-bc-iframe" sandbox="allow-scripts allow-forms allow-modals"></iframe>` : `<div>${p.html || esc(p.text || "").replace(/\n/g, "<br>")}</div>`);
        ov.innerHTML = `<div class="mv-bc-card"><div class="mv-bc-head"><strong style="color:var(--mv-ui-p,#38bdf8);">${esc(p.title || "CENTRAL MV")}</strong><button type="button" class="mv-bc-x" style="width:auto;background:#7f1d1d;border:1px solid #ef4444;color:#fff;padding:4px 10px;border-radius:4px;cursor:pointer;">✕ Fechar</button></div><div class="mv-bc-body ${isIfr ? "is-iframe" : ""}">${body}</div></div>`;
        if (isIfr) ov.querySelector("iframe").srcdoc = p.html;
        ov.querySelector(".mv-bc-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        document.body.appendChild(ov);
    }

    function handleLibBroadcast(val) {
        if (!val?.id || val.id === lastBcId || Date.now() - (val.ts || 0) > 20000) return;
        lastBcId = val.id;
        if ((val.targetUserId || "all") === "all" || val.targetUserId === game.user?.id) openLibOverlay(val);
    }

    async function sendLibBroadcast(p) {
        if (!game.user?.isGM) return;
        await game.settings.set(NS, BROADCAST_KEY, { id: "bc-" + uid(), ts: Date.now(), ...p });
        ui.notifications.info(`📢 Projetado: "${p.title}"`);
    }

    if (game.ready) ensureBroadcast();
    else Hooks.once("ready", ensureBroadcast);

    if (!game.user?.isGM) return;

    // ========================================================================
    // 2. DADOS PESSOAIS DO GM + AUTO-MIGRAÇÃO DE PASTAS DE MÚSICA (OSTS / MÚSICAS MV)
    // ========================================================================
    function loadHubDataWithMigration() {
        const raw = game.user.getFlag(NS, HUB_FLAG) || {};
        const d = {
            githubUrl: raw.githubUrl || "",
            tracks: Array.isArray(raw.tracks) ? foundry.utils.deepClone(raw.tracks) : [],
            todayScenes: Array.isArray(raw.todayScenes) ? [...raw.todayScenes] : [],
            sceneAudioMap: raw.sceneAudioMap ? { ...raw.sceneAudioMap } : {},
            audioFolders: Array.isArray(raw.audioFolders) ? [...raw.audioFolders] : []
        };
        let migrated = false;
        d.tracks.forEach((t) => {
            if (!Array.isArray(t.tags)) t.tags = [];
            if (!t.folder) {
                const isOst = /^osts?$/i.test(String(t.category || "").trim());
                t.folder = isOst ? "🎬 OSTs" : "🎵 Músicas MV";
                t.iconType = t.iconType || (isOst ? "ost" : "music");
                migrated = true;
            }
            if (!t.iconType) { t.iconType = "music"; migrated = true; }
        });
        if (migrated) game.user.setFlag(NS, HUB_FLAG, d).catch(() => {});
        return d;
    }

    function loadDeskData() {
        const raw = game.user.getFlag(NS, DESK_FLAG) || {};
        const groups = Array.isArray(raw.groups) && raw.groups.length
            ? [...raw.groups]
            : ["Geral", "Grupo Tártaro", "Esquadrão Weltenbrand", "Grupo Panteão"];

        const defPr = {
            id: "pr-default", name: "Sessão Atual — Dimensão X", region: "Dimensão X", group: "Geral",
            blocks: [], pinnedNpcs: [], sessionPlayers: [], pinnedLibIds: [],
            currentNotes: "", nextNotes: "", updatesLog: ""
        };
        const presets = Array.isArray(raw.presets) && raw.presets.length ? foundry.utils.deepClone(raw.presets) : [defPr];
        presets.forEach((p) => { if (!Array.isArray(p.sessionPlayers)) p.sessionPlayers = []; });

        return {
            activeGroup: raw.activeGroup || groups[0],
            activePresetId: raw.activePresetId || presets[0].id,
            groups,
            groupFavScenes: raw.groupFavScenes ? foundry.utils.deepClone(raw.groupFavScenes) : {},
            groupFavTracks: raw.groupFavTracks ? foundry.utils.deepClone(raw.groupFavTracks) : {},
            presets,
            library: Array.isArray(raw.library) ? foundry.utils.deepClone(raw.library) : []
        };
    }

    let hubData = loadHubDataWithMigration();
    let deskData = loadDeskData();

    async function saveHub() { await game.user.setFlag(NS, HUB_FLAG, hubData); }
    async function saveDesk() { await game.user.setFlag(NS, DESK_FLAG, deskData); }

    function getAtlas() {
        const d = game.settings.get(NS, ATLAS_KEY) || {};
        return { factions: d.factions || [], npcs: d.npcs || [], players: d.players || [], items: d.items || [] };
    }
    function getPreset() { return deskData.presets.find((p) => p.id === deskData.activePresetId) || deskData.presets[0]; }
    function getAllAudioFolders() { return Array.from(new Set([...DEFAULT_AUDIO_FOLDERS, ...(hubData.audioFolders || [])])); }
    function getFavScenes(g = deskData.activeGroup) {
        if (g === "Geral") return hubData.todayScenes;
        if (!Array.isArray(deskData.groupFavScenes[g])) deskData.groupFavScenes[g] = [];
        return deskData.groupFavScenes[g];
    }
    function getFavTracks(g = deskData.activeGroup) {
        if (g === "Geral") return hubData.tracks.filter((t) => t.inToday).map((t) => t.url);
        if (!Array.isArray(deskData.groupFavTracks[g])) deskData.groupFavTracks[g] = [];
        return deskData.groupFavTracks[g];
    }

    // ========================================================================
    // 3. CSS LIMPO DA ABA "🎯 SESSÃO" v2
    // ========================================================================
    function ensureCSS() {
        if (document.getElementById("mv-sd-v2-css")) return;
        const st = document.createElement("style");
        st.id = "mv-sd-v2-css";
        st.textContent = `
            .at31-shell.mv-sd-active > :not(.mv-sd-header-keep):not(#mv-session-desk-pane) { display: none !important; }
            #mv-session-desk-pane { display: none; flex: 1 1 auto; min-height: 0; flex-direction: column; overflow: hidden; color: #e2e8f0; font-family: var(--mv-ui-fb, 'Share Tech Mono', monospace); }
            .at31-shell.mv-sd-active #mv-session-desk-pane { display: flex !important; }
            #mv-session-desk-pane button, .mv-sd-inline-pin, .mv-sd-inline-teatro { width: auto !important; min-width: 0 !important; flex-shrink: 0; box-sizing: border-box !important; }

            .sd-topstrip { display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 14px;background:rgba(5,9,18,0.88);border-bottom:1px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 38%,transparent);flex-shrink:0; }
            .sd-row { display:flex;align-items:center;gap:6px;flex-wrap:wrap; }
            .sd-btn { display:inline-flex !important;align-items:center;gap:4px;padding:5px 9px !important;border-radius:5px !important;background:rgba(255,255,255,0.06) !important;border:1px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 42%,#334155) !important;color:#f1f5f9 !important;font-size:11px !important;font-weight:700 !important;cursor:pointer !important;line-height:1.2 !important; }
            .sd-btn:hover, .sd-btn.active { background:var(--mv-ui-p,#38bdf8) !important;color:#05070e !important;border-color:var(--mv-ui-p,#38bdf8) !important; }
            .sd-btn.gold { border-color:#eab308 !important;color:#fde047 !important; }
            .sd-btn.gold:hover { background:#eab308 !important;color:#090600 !important; }
            .sd-btn.green { border-color:#22c55e !important;color:#86efac !important;background:rgba(20,83,45,0.45) !important; }
            .sd-btn.green:hover { background:#22c55e !important;color:#041208 !important; }
            .sd-btn.danger { border-color:#ef4444 !important;color:#fca5a5 !important;background:rgba(69,10,10,0.45) !important; }
            .sd-btn.danger:hover { background:#ef4444 !important;color:#fff !important; }
            .sd-btn.sm { padding:3px 7px !important;font-size:10px !important; }
            .sd-btn.xs { padding:2px 6px !important;font-size:9.5px !important; }

            .sd-sel, .sd-inp, .sd-ta { background:rgba(4,7,15,0.92) !important;border:1px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 42%,#334155) !important;color:#f8fafc !important;border-radius:5px !important;padding:4px 8px !important;font-family:inherit !important;font-size:11px !important;height:auto !important;outline:none !important; }
            .sd-audiobar { display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 14px;background:rgba(7,12,24,0.96);border-bottom:1.5px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 45%,transparent);flex-shrink:0;font-size:11px; }
            .sd-queuebar { display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 14px;background:rgba(234,179,8,0.08);border-bottom:1px solid rgba(234,179,8,0.3);font-size:10.5px;flex-shrink:0; }
            .sd-workspace { flex:1;min-height:0;overflow-y:auto;padding:12px 14px; }
            .sd-split { display:grid;grid-template-columns:minmax(0,1.55fr) minmax(320px,1fr);gap:12px;align-items:start; }
            @media (max-width:980px) { .sd-split { grid-template-columns:1fr; } }

            .sd-box { background:rgba(8,13,24,0.9);border:1px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 32%,#1e293b);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:8px; }
            .sd-box-hd { display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:6px;font-family:var(--mv-ui-fh,monospace);font-size:11.5px;font-weight:800;color:var(--mv-ui-p,#38bdf8); }
            .sd-loc-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px; }
            .sd-loc-card { border-radius:8px;overflow:hidden;border:1.5px solid color-mix(in srgb,var(--mv-ui-p,#38bdf8) 40%,#1e293b);background:#070b14;display:flex;flex-direction:column; }
            .sd-loc-card.is-active { border-color:#22c55e;box-shadow:0 0 14px rgba(34,197,94,0.3); }
            .sd-loc-banner { position:relative;min-height:74px;padding:9px 11px;background-size:cover;background-position:center;display:flex;flex-direction:column;justify-content:space-between;gap:6px; }
            .sd-loc-banner::before { content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,7,14,0.92) 0%,rgba(4,7,14,0.68) 60%,rgba(4,7,14,0.88) 100%); }
            .sd-loc-banner > * { position:relative;z-index:1; }
            .sd-loc-body { padding:8px 10px 10px;display:flex;flex-direction:column;gap:6px;background:rgba(5,8,15,0.95); }

            .sd-npc-row { display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:6px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1); }
            .sd-npc-row img { width:32px;height:32px;border-radius:50%;object-fit:cover;border:1.5px solid var(--mv-ui-p,#38bdf8);flex-shrink:0;cursor:pointer; }
            .sd-npc-info { flex:1;min-width:0; }
            .sd-npc-info strong { display:block;font-size:11.5px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
            .sd-npc-info small { display:block;font-size:9.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }

            .sd-track-row { display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:5px;background:rgba(15,20,32,0.92);border:1px solid #262f42; }
            .sd-track-row.is-playing { background:rgba(34,197,94,0.12);border-color:#22c55e; }
            .sd-track-meta { flex:1;min-width:0; }
            .sd-track-meta strong { display:block;font-size:11px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
            .sd-track-meta small { display:block;font-size:9.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }

            /* Card espaçoso de Cena Rápida (Print 3 corrigido + vínculo de música de volta!) */
            .sd-quick-scene { display:flex;gap:8px;padding:7px;border-radius:6px;background:rgba(14,19,30,0.92);border:1px solid #263146;align-items:center; }
            .sd-quick-scene.is-active { border-color:#22c55e;background:rgba(20,83,45,0.16); }
            .sd-quick-scene img { width:64px;height:48px;object-fit:cover;border-radius:4px;flex-shrink:0;border:1px solid #334155; }

            .mv-sd-inline-pin { display:inline-flex !important;align-items:center;gap:3px;padding:2px 7px !important;border-radius:4px !important;background:rgba(234,179,8,0.14) !important;border:1px solid rgba(234,179,8,0.6) !important;color:#fde047 !important;font-size:10px !important;font-weight:700 !important;cursor:pointer !important;margin-left:4px !important; }
            .mv-sd-inline-pin:hover, .mv-sd-inline-pin.pinned { background:#eab308 !important;color:#090600 !important; }
            .mv-sd-inline-teatro { display:inline-flex !important;align-items:center;padding:2px 6px !important;border-radius:4px !important;background:rgba(56,189,248,0.14) !important;border:1px solid rgba(56,189,248,0.55) !important;color:#7dd3fc !important;font-size:10px !important;cursor:pointer !important;margin-left:4px !important; }
            .mv-sd-inline-teatro:hover { background:#38bdf8 !important;color:#04070e !important; }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 4. ESTADO DA UI & RENDERIZAÇÃO DA ABA "🎯 SESSÃO" v2
    // ========================================================================
    let subView = "mesa";       // mesa | musicas | cenas | biblioteca | notas
    let audioFolderFilter = "TODAS";
    let audioSearch = "";
    let audioTagFilter = "TODAS";
    let sceneSearch = "";
    let libSearch = "";
    let libCat = "all";
    let notesTab = "current";
    let broadcastTarget = "all";

    function renderTrackItem(tr, isFav) {
        const eng = window.MVAudioEngine;
        const playing = eng?.state?.bgmUrl === tr.url;
        const tInfo = AUDIO_TYPES[tr.iconType] || AUDIO_TYPES.music;
        const isSfx = tr.iconType === "sfx_once" || tr.iconType === "sfx_loop";

        return `
        <div class="sd-track-row ${playing ? "is-playing" : ""}">
            <span style="font-size:14px;" title="${tInfo.label}">${tInfo.icon}</span>
            <div class="sd-track-meta">
                <strong title="${esc(tr.name)}">${esc(tr.name)}</strong>
                <small>${esc(tInfo.label)} • ${esc(tr.folder || "🎵 Músicas MV")}${tr.tags.length ? " • " + esc(tr.tags.join(", ")) : ""}</small>
            </div>
            <button type="button" class="sd-btn xs gold" data-tr-gm="${esc(tr.url)}" data-tr-nm="${esc(tr.name)}" title="Preview só GM">▶ GM</button>
            ${isSfx
                ? `<button type="button" class="sd-btn xs green" data-tr-sfx="${esc(tr.url)}" data-tr-nm="${esc(tr.name)}" data-tr-loop="${tr.iconType === "sfx_loop" ? "1" : "0"}" title="Disparar SFX sem pausar BGM">⚡ SFX</button>`
                : `<button type="button" class="sd-btn xs green" data-tr-all="${esc(tr.url)}" data-tr-nm="${esc(tr.name)}" title="Tocar BGM para TODOS">📢 TODOS</button>
                   <button type="button" class="sd-btn xs" data-tr-q="${esc(tr.url)}" data-tr-nm="${esc(tr.name)}" title="Adicionar à Sequência/Fila">+Fila</button>`}
            <button type="button" class="sd-btn xs" data-tr-edit="${esc(tr.url)}" title="Pasta / Ícone / Tags">⚙️</button>
            <button type="button" class="sd-btn xs" data-tr-fav="${esc(tr.url)}" style="color:${isFav ? "#facc15" : "#64748b"} !important;">${isFav ? "★" : "☆"}</button>
        </div>`;
    }

    function renderNpcRow(nm, npcMap, rmBtn = "") {
        const obj = npcMap.get(norm(nm));
        const img = obj?.iconImg || obj?.img || "icons/svg/mystery-man.svg";
        const sub = [obj?.title, obj?.factionName].filter(Boolean).join(" • ") || "NPC";
        const actor = window.MVTeatroBridge?.findActor?.(nm);
        const onStage = actor ? window.MVTeatroBridge.isOnStage(actor.id) : false;
        const auraCol = actor?.getFlag?.("teatro-video", "auraColor") || "#d8c381";

        return `
        <div class="sd-npc-row">
            <img src="${esc(img)}" data-act="teatro" data-name="${esc(nm)}" title="Clique na foto para colocar/tirar do Teatro!" style="${onStage ? "border-color:#22c55e;box-shadow:0 0 8px #22c55e;" : ""}" />
            <div class="sd-npc-info">
                <strong>${esc(nm)} ${onStage ? `<span style="color:#4ade80;font-size:9px;">[NO TEATRO]</span>` : ""}</strong>
                <small>${esc(sub)}</small>
            </div>
            <input type="color" value="${esc(auraCol)}" data-act="aura" data-name="${esc(nm)}" title="Cor da Aura no Teatro" style="width:20px;height:20px;padding:0;border:none;background:transparent;cursor:pointer;" />
            <button type="button" class="sd-btn xs ${onStage ? "green" : ""}" data-act="teatro" data-name="${esc(nm)}" title="Ativar / Remover no Teatro">🎭</button>
            <button type="button" class="sd-btn xs" data-act="dossier" data-name="${esc(nm)}" title="Abrir Dossiê (só GM)">📖</button>
            <button type="button" class="sd-btn xs" data-act="sheet" data-name="${esc(nm)}" title="Abrir Ficha Foundry">📄</button>
            <button type="button" class="sd-btn xs gold" data-act="cast-dos" data-name="${esc(nm)}" title="Projetar Dossiê Padrão c/ Entrada RP">📢</button>
            ${rmBtn}
        </div>`;
    }

    function renderSessionDesk() {
        const pane = document.getElementById("mv-session-desk-pane");
        if (!pane) return;

        const eng = window.MVAudioEngine;
        const preset = getPreset();
        const grp = deskData.activeGroup;
        const favScenes = getFavScenes(grp);
        const favTracks = getFavTracks(grp);
        const atlas = getAtlas();
        const npcMap = new Map();
        [...atlas.npcs, ...atlas.players].forEach((n) => { if (n?.name) npcMap.set(norm(n.name), n); });

        const playerOpts = (game.users?.contents || []).filter((u) => !u.isGM)
            .map((u) => `<option value="${u.id}" ${broadcastTarget === u.id ? "selected" : ""}>🎯 ${esc(u.name)}</option>`).join("");

        let wsHtml = "";

        // --------------------------------------------------------------------
        // SUB-ABA 1: MESA & LOCAIS (LOCAIS + JOGADORES + CENAS RÁPIDAS + TRILHAS)
        // --------------------------------------------------------------------
        if (subView === "mesa") {
            const blocksHtml = (preset.blocks || []).map((blk) => {
                const sc = blk.sceneId ? game.scenes.get(blk.sceneId) : null;
                const bg = blk.img || sc?.background?.src || sc?.thumb || "";
                const linkedTr = sc ? hubData.tracks.find((t) => t.url === hubData.sceneAudioMap[sc.id]) : null;
                return `
                <div class="sd-loc-card ${sc?.active ? "is-active" : ""}">
                    <div class="sd-loc-banner" style="${bg ? `background-image:url('${esc(bg)}');` : ""}">
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                            <div>
                                <div style="font-family:var(--mv-ui-fh,monospace);font-size:13px;font-weight:800;color:#fff;text-shadow:0 1px 4px #000;">📍 ${esc(blk.title)} ${sc?.active ? `<span style="color:#4ade80;font-size:10px;">[ATIVA]</span>` : ""}</div>
                                ${blk.subtitle ? `<div style="font-size:10px;color:#cbd5e1;">${esc(blk.subtitle)}</div>` : ""}
                            </div>
                            <button type="button" class="sd-btn xs danger" data-blk-del="${blk.id}">✕</button>
                        </div>
                        <div class="sd-row">
                            ${sc ? `<button type="button" class="sd-btn xs green" data-sc-act="${sc.id}">🎬 Ativar Cena</button><button type="button" class="sd-btn xs" data-sc-view="${sc.id}">👁️ Ver</button>`
                                 : `<button type="button" class="sd-btn xs" data-blk-bindsc="${blk.id}">+ Cena</button>`}
                            <button type="button" class="sd-btn xs" data-blk-addnpc="${blk.id}">+ NPC</button>
                            ${linkedTr ? `<span style="font-size:9.5px;color:#7dd3fc;">🎵 ${esc(linkedTr.name)}</span>` : ""}
                        </div>
                    </div>
                    <div class="sd-loc-body">
                        ${(blk.npcs || []).map((nm) => renderNpcRow(nm, npcMap, `<button type="button" class="sd-btn xs danger" data-blk-rmnpc="${blk.id}" data-name="${esc(nm)}">✕</button>`)).join("")
                          || `<div style="font-size:10.5px;color:#64748b;font-style:italic;">Clique em "+ NPC" para adicionar personagens aqui.</div>`}
                    </div>
                </div>`;
            }).join("");

            // Jogadores anexados à sessão (com disparo em 1 clique da Música Tema deles!)
            const sessionPlayersHtml = (preset.sessionPlayers || []).map((aid) => {
                const a = game.actors.get(aid);
                if (!a) return "";
                const ca = a.flags?.[NS]?.charAudio || { themes: [], sfx: [] };
                const onStage = window.MVTeatroBridge?.isOnStage?.(a.id);
                return `
                <div class="sd-npc-row" style="flex-wrap:wrap;">
                    <img src="${esc(a.img || "icons/svg/mystery-man.svg")}" data-act="teatro" data-name="${esc(a.name)}" />
                    <div class="sd-npc-info">
                        <strong>${esc(a.name)}</strong>
                        <small>${(ca.themes || []).length} tema(s) • ${(ca.sfx || []).length} SFX</small>
                    </div>
                    <button type="button" class="sd-btn xs ${onStage ? "green" : ""}" data-act="teatro" data-name="${esc(a.name)}" title="Teatro">🎭</button>
                    <button type="button" class="sd-btn xs" data-act="sheet" data-name="${esc(a.name)}" title="Abrir Ficha">📄</button>
                    ${(ca.themes || []).slice(0, 2).map((t) => `<button type="button" class="sd-btn xs gold" data-pl-theme="${esc(t.url)}" data-pl-nm="${esc(a.name + " — " + t.name)}" title="Tocar tema (abaixa BGM)">🎵 ${esc(t.name.slice(0, 14))}</button>`).join("")}
                    <button type="button" class="sd-btn xs danger" data-rm-player="${a.id}">✕</button>
                </div>`;
            }).filter(Boolean).join("");

            const pinnedNpcsHtml = (preset.pinnedNpcs || []).map((nm) => renderNpcRow(nm, npcMap, `<button type="button" class="sd-btn xs danger" data-unpin-npc="${esc(nm)}">✕</button>`)).join("");
            const grpTracks = hubData.tracks.filter((t) => favTracks.includes(t.url));
            const grpScenes = Array.from(game.scenes).filter((s) => favScenes.includes(s.id));

            wsHtml = `
            <div class="sd-split">
                <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
                    <div class="sd-box">
                        <div class="sd-box-hd">
                            <span>🗺️ LOCAIS & CENAS: ${esc(preset.name)}</span>
                            <div class="sd-row">
                                <button type="button" class="sd-btn sm active" id="sd-new-blk">+ Novo Local</button>
                                <button type="button" class="sd-btn sm gold" id="sd-batch-npc">📥 Lote NPCs</button>
                            </div>
                        </div>
                        <div class="sd-loc-grid">${blocksHtml || `<div style="grid-column:1/-1;font-size:11px;color:#94a3b8;text-align:center;padding:10px;">Crie locais com cenas e NPCs aqui ou clique em <b>📌 Sessão</b> nas Facções da Central.</div>`}</div>
                    </div>

                    <div class="sd-box">
                        <div class="sd-box-hd">
                            <span>👥 JOGADORES DA SESSÃO & MÚSICAS TEMA (${(preset.sessionPlayers || []).length})</span>
                            <button type="button" class="sd-btn sm" id="sd-add-player">+ Anexar Ficha de Jogador</button>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:5px;">
                            ${sessionPlayersHtml || `<div style="font-size:11px;color:#64748b;">Anexe as fichas dos jogadores desta sessão para disparar a Música Tema ou colocar no Teatro em 1 clique.</div>`}
                        </div>
                    </div>

                    <div class="sd-box">
                        <div class="sd-box-hd">
                            <span>👤 NPCS FIXADOS (${(preset.pinnedNpcs || []).length})</span>
                            <button type="button" class="sd-btn sm" id="sd-pin-npc">+ Fixar NPC</button>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:5px;">${pinnedNpcsHtml || `<div style="font-size:11px;color:#64748b;">Fixe NPCs pela aba Facções & NPCs ou clique em + Fixar NPC.</div>`}</div>
                    </div>
                </div>

                <!-- COLUNA DIREITA: TRILHAS + CENAS RÁPIDAS MELHORADAS (COM LINK DE MÚSICA DIRETO!) -->
                <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
                    <div class="sd-box">
                        <div class="sd-box-hd">
                            <span>🎵 TRILHAS: ${esc(grp)} (${grpTracks.length})</span>
                            <button type="button" class="sd-btn sm" data-go-sub="musicas">Pastas & SFX</button>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:5px;max-height:310px;overflow-y:auto;">
                            ${grpTracks.map((tr) => renderTrackItem(tr, true)).join("") || `<div style="font-size:11px;color:#94a3b8;">Favorite trilhas na aba <b>🎵 Músicas & SFX</b>.</div>`}
                        </div>
                    </div>

                    <div class="sd-box">
                        <div class="sd-box-hd">
                            <span>★ CENAS RÁPIDAS: ${esc(grp)} (${grpScenes.length})</span>
                            <button type="button" class="sd-btn sm" data-go-sub="cenas">Todas</button>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:7px;max-height:380px;overflow-y:auto;">
                            ${grpScenes.map((sc) => {
                                const linkedUrl = hubData.sceneAudioMap[sc.id] || "";
                                return `
                                <div class="sd-quick-scene ${sc.active ? "is-active" : ""}">
                                    <img src="${esc(sc.background?.src || sc.thumb || "icons/svg/mountain.svg")}" />
                                    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                                        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                                            <strong style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sc.name)} ${sc.active ? "🟢" : ""}</strong>
                                            <div class="sd-row" style="gap:3px;">
                                                <button type="button" class="sd-btn xs green" data-sc-act="${sc.id}">Ativar</button>
                                                <button type="button" class="sd-btn xs" data-sc-view="${sc.id}">Ver</button>
                                                <button type="button" class="sd-btn xs" data-sc-to-blk="${sc.id}" title="Anexar bloco na Mesa">📌</button>
                                            </div>
                                        </div>
                                        <select class="sd-sel" data-bind-sc-aud="${sc.id}" style="width:100%;font-size:10px !important;padding:2px 5px !important;">
                                            <option value="">🎵 Vincular música a esta cena...</option>
                                            <option value="__CLR__">❌ Remover música vinculada</option>
                                            ${hubData.tracks.map((t) => `<option value="${esc(t.url)}" ${linkedUrl === t.url ? "selected" : ""}>${(AUDIO_TYPES[t.iconType]?.icon || "🎵")} ${esc(t.name)}</option>`).join("")}
                                        </select>
                                    </div>
                                </div>`;
                            }).join("") || `<div style="font-size:11px;color:#94a3b8;">Favorite cenas na aba CENAS ou em Todas.</div>`}
                        </div>
                    </div>
                </div>
            </div>`;
        }

        // --------------------------------------------------------------------
        // SUB-ABA 2: ABA DEDICADA "🎵 MÚSICAS & SFX" (PASTAS + ÍCONES + TIMER + FILA)
        // --------------------------------------------------------------------
        else if (subView === "musicas") {
            const folders = getAllAudioFolders();
            const q = audioSearch.toLowerCase();
            const tags = new Set(["TODAS"]);
            hubData.tracks.forEach((t) => t.tags.forEach((tg) => tags.add(tg)));

            const filtered = hubData.tracks.filter((t) =>
                (audioFolderFilter === "TODAS" || (t.folder || "🎵 Músicas MV") === audioFolderFilter) &&
                (audioTagFilter === "TODAS" || t.tags.includes(audioTagFilter)) &&
                (!q || t.name.toLowerCase().includes(q) || (t.folder || "").toLowerCase().includes(q) || t.tags.some((tg) => tg.toLowerCase().includes(q)))
            );

            const loopsActive = Array.from(eng?.state?.scheduledTimers || []);

            wsHtml = `
            <div class="sd-box" style="margin-bottom:10px;">
                <div class="sd-row" style="justify-content:space-between;">
                    <div class="sd-row" style="flex:1;">
                        <input type="text" id="sd-gh-url" class="sd-inp" value="${esc(hubData.githubUrl)}" placeholder="Pasta GitHub (OSTS ou Músicas)..." style="flex:1;min-width:200px;" />
                        <button type="button" class="sd-btn active" id="sd-gh-fetch">📥 Importar GitHub</button>
                        <button type="button" class="sd-btn gold" id="sd-add-link">+ YouTube / Suno / MP3 / SFX</button>
                        <button type="button" class="sd-btn" id="sd-sched-sfx" title="Programar som para tocar após X segundos">⏱️ Programar Som</button>
                    </div>
                    <input type="text" id="sd-aud-q" class="sd-inp" value="${esc(audioSearch)}" placeholder="🔍 Buscar música/SFX..." style="width:200px;" />
                </div>

                <!-- Pastas de Áudio -->
                <div class="sd-row">
                    <button type="button" class="sd-btn sm ${audioFolderFilter === "TODAS" ? "active" : ""}" data-af="TODAS">📂 Todas (${hubData.tracks.length})</button>
                    ${folders.map((f) => {
                        const cnt = hubData.tracks.filter((t) => (t.folder || "🎵 Músicas MV") === f).length;
                        return `<button type="button" class="sd-btn sm ${audioFolderFilter === f ? "active" : ""}" data-af="${esc(f)}">${esc(f)} (${cnt})</button>`;
                    }).join("")}
                    <button type="button" class="sd-btn sm" id="sd-new-afolder">+ Nova Pasta</button>
                </div>

                <!-- Legenda de Ícones + Tags -->
                <div class="sd-row" style="font-size:10px;color:#94a3b8;">
                    <span><b>Legenda:</b> ${Object.values(AUDIO_TYPES).map((x) => `${x.icon} ${x.label}`).join(" · ")}</span>
                </div>
                <div class="sd-row">
                    <small style="color:#94a3b8;font-size:10px;">TAGS:</small>
                    ${Array.from(tags).map((tg) => `<button type="button" class="sd-btn xs ${audioTagFilter === tg ? "active" : ""}" data-atg="${esc(tg)}">${esc(tg)}</button>`).join("")}
                </div>
            </div>

            ${loopsActive.length ? `
            <div class="sd-box" style="margin-bottom:10px;border-color:#eab308;">
                <div class="sd-box-hd" style="color:#fde047;"><span>⏱️ SONS PROGRAMADOS ATIVOS (${loopsActive.length})</span></div>
                <div class="sd-row">
                    ${loopsActive.map((tm) => `<span style="padding:4px 8px;background:rgba(234,179,8,0.14);border:1px solid #eab308;border-radius:4px;font-size:11px;">⏱️ ${esc(tm.name)} (${tm.delaySec}s${tm.repeatSec ? ` / rep ${tm.repeatSec}s` : ""}) <button type="button" class="sd-btn xs danger" data-cancel-tm="${tm.id}">✕</button></span>`).join("")}
                </div>
            </div>` : ""}

            <div class="sd-box">
                <div class="sd-box-hd">
                    <span>🎧 ${esc(audioFolderFilter)} (${filtered.length} faixas)</span>
                    <button type="button" class="sd-btn xs danger" id="sd-stop-all-sfx">⏹ Parar todos SFX Loop</button>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:6px;max-height:52vh;overflow-y:auto;">
                    ${filtered.map((tr) => renderTrackItem(tr, favTracks.includes(tr.url))).join("") || `<div style="font-size:11px;color:#94a3b8;">Nenhuma faixa nesta pasta.</div>`}
                </div>
            </div>`;
        }

        // --------------------------------------------------------------------
        // SUB-ABA 3: TODAS AS CENAS
        // --------------------------------------------------------------------
        else if (subView === "cenas") {
            const q = sceneSearch.toLowerCase();
            const list = Array.from(game.scenes).filter((s) => !q || s.name.toLowerCase().includes(q) || (s.folder?.name || "").toLowerCase().includes(q));
            wsHtml = `
            <div class="sd-box">
                <div class="sd-box-hd">
                    <span>🗺️ TODAS AS CENAS (${list.length}) — ★ Favorita em "${esc(grp)}"</span>
                    <input type="text" id="sd-sc-q" class="sd-inp" value="${esc(sceneSearch)}" placeholder="🔍 Buscar cena ou pasta..." style="width:220px;" />
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:8px;max-height:58vh;overflow-y:auto;">
                    ${list.map((sc) => {
                        const isFav = favScenes.includes(sc.id);
                        const linkedUrl = hubData.sceneAudioMap[sc.id] || "";
                        return `
                        <div class="sd-quick-scene ${sc.active ? "is-active" : ""}">
                            <img src="${esc(sc.background?.src || sc.thumb || "icons/svg/mountain.svg")}" />
                            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                                    <strong style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sc.name)} ${sc.active ? "🟢" : ""}</strong>
                                    <button type="button" class="sd-btn xs" data-sc-fav="${sc.id}" style="color:${isFav ? "#facc15" : "#64748b"} !important;">${isFav ? "★" : "☆"}</button>
                                </div>
                                <div class="sd-row" style="gap:4px;">
                                    <button type="button" class="sd-btn xs green" data-sc-act="${sc.id}">Ativar</button>
                                    <button type="button" class="sd-btn xs" data-sc-view="${sc.id}">Ver</button>
                                    <button type="button" class="sd-btn xs" data-sc-to-blk="${sc.id}">📌 Mesa</button>
                                </div>
                                <select class="sd-sel" data-bind-sc-aud="${sc.id}" style="width:100%;font-size:10px !important;padding:2px 5px !important;">
                                    <option value="">🎵 Vincular música...</option>
                                    <option value="__CLR__">❌ Remover</option>
                                    ${hubData.tracks.map((t) => `<option value="${esc(t.url)}" ${linkedUrl === t.url ? "selected" : ""}>${AUDIO_TYPES[t.iconType]?.icon || "🎵"} ${esc(t.name)}</option>`).join("")}
                                </select>
                            </div>
                        </div>`;
                    }).join("")}
                </div>
            </div>`;
        }

        // --------------------------------------------------------------------
        // SUB-ABA 4: BIBLIOTECA & SUB-ABA 5: NOTAS
        // --------------------------------------------------------------------
        else if (subView === "biblioteca") {
            const q = norm(libSearch);
            const items = deskData.library.filter((d) => (libCat === "all" || d.category === libCat) && (!q || norm(d.title).includes(q)));
            const lIcon = (c) => ({ doc: "📄", html_site: "🌐", news: "📰", minigame: "🎮", image: "🖼️" }[c] || "📄");
            wsHtml = `
            <div class="sd-box" style="margin-bottom:10px;">
                <div class="sd-row" style="justify-content:space-between;">
                    <div class="sd-row">
                        <button type="button" class="sd-btn active" id="sd-lib-new">+ Novo Item (Doc / HTML / Mini-Game)</button>
                        <select id="sd-lib-cat" class="sd-sel">
                            <option value="all" ${libCat === "all" ? "selected" : ""}>Todas</option>
                            <option value="doc" ${libCat === "doc" ? "selected" : ""}>📄 Documentos</option>
                            <option value="html_site" ${libCat === "html_site" ? "selected" : ""}>🌐 Sites / HTML Interativo</option>
                            <option value="news" ${libCat === "news" ? "selected" : ""}>📰 Notícias / Relatos</option>
                            <option value="minigame" ${libCat === "minigame" ? "selected" : ""}>🎮 Mini-Games</option>
                            <option value="image" ${libCat === "image" ? "selected" : ""}>🖼️ Imagens / Mapas</option>
                        </select>
                    </div>
                    <input type="text" id="sd-lib-q" class="sd-inp" value="${esc(libSearch)}" placeholder="🔍 Buscar..." style="width:200px;" />
                </div>
            </div>
            <div class="sd-loc-grid">
                ${items.map((doc) => {
                    const pin = (preset.pinnedLibIds || []).includes(doc.id);
                    return `
                    <div class="sd-box">
                        <div class="sd-box-hd">
                            <span>${lIcon(doc.category)} ${esc(doc.title)}</span>
                            <button type="button" class="sd-btn xs" data-pin-lib="${doc.id}" style="color:${pin ? "#facc15" : "#94a3b8"} !important;">${pin ? "📌" : "📍"}</button>
                        </div>
                        <div class="sd-row">
                            <button type="button" class="sd-btn sm" data-lib-prev="${doc.id}">👁️ Testar</button>
                            <button type="button" class="sd-btn sm gold" data-lib-bc="${doc.id}">📢 Abrir p/ Todos</button>
                            <button type="button" class="sd-btn sm" data-lib-edit="${doc.id}">✏️</button>
                            <button type="button" class="sd-btn sm danger" data-lib-del="${doc.id}">🗑️</button>
                        </div>
                    </div>`;
                }).join("") || `<div class="sd-box" style="grid-column:1/-1;text-align:center;color:#94a3b8;">Biblioteca vazia.</div>`}
            </div>`;
        } else if (subView === "notas") {
            const fk = notesTab === "next" ? "nextNotes" : (notesTab === "updates" ? "updatesLog" : "currentNotes");
            wsHtml = `
            <div class="sd-box">
                <div class="sd-box-hd">
                    <div class="sd-row">
                        <button type="button" class="sd-btn sm ${notesTab === "current" ? "active" : ""}" data-nt="current">🎯 Sessão Atual</button>
                        <button type="button" class="sd-btn sm ${notesTab === "next" ? "active" : ""}" data-nt="next">⏭️ Pós-Sessão / Próxima</button>
                        <button type="button" class="sd-btn sm ${notesTab === "updates" ? "active" : ""}" data-nt="updates">📌 Updates & Improviso</button>
                    </div>
                    <div class="sd-row">
                        <button type="button" class="sd-btn sm gold" id="sd-ai-brief">🤖 Briefing p/ IA</button>
                        <button type="button" class="sd-btn sm green" id="sd-save-notes">💾 Salvar</button>
                    </div>
                </div>
                <textarea id="sd-notes-ta" class="sd-ta" rows="15" style="width:100%;box-sizing:border-box;">${esc(preset[fk] || "")}</textarea>
            </div>`;
        }

        // Fila/Sequência de músicas visível quando houver faixas enfileiradas
        const qList = eng?.state?.queue || [];
        const queueBarHtml = qList.length ? `
            <div class="sd-queuebar">
                <strong style="color:#fde047;">📋 SEQUÊNCIA (${qList.length}):</strong>
                ${qList.map((q, idx) => `<span style="padding:2px 6px;background:rgba(0,0,0,0.45);border:1px solid rgba(234,179,8,0.4);border-radius:4px;">${idx + 1}. ${esc(q.name)} <button type="button" class="sd-btn xs danger" data-rm-q="${q.id}" style="padding:0 4px !important;">✕</button></span>`).join("")}
                <button type="button" class="sd-btn xs gold" id="sd-q-next" style="margin-left:auto;">⏭️ Tocar Próxima Agora</button>
            </div>` : "";

        const pActive = eng?.state?.priorityActive;
        const autoC = eng?.state?.autoCombatTheme !== false;

        pane.innerHTML = `
            <div class="sd-topstrip">
                <div class="sd-row">
                    <button type="button" class="sd-btn ${subView === "mesa" ? "active" : ""}" data-sub="mesa">🗺️ Mesa</button>
                    <button type="button" class="sd-btn ${subView === "musicas" ? "active" : ""}" data-sub="musicas">🎵 Músicas & SFX (${hubData.tracks.length})</button>
                    <button type="button" class="sd-btn ${subView === "cenas" ? "active" : ""}" data-sub="cenas">🎬 Cenas</button>
                    <button type="button" class="sd-btn ${subView === "biblioteca" ? "active" : ""}" data-sub="biblioteca">📚 Biblioteca (${deskData.library.length})</button>
                    <button type="button" class="sd-btn ${subView === "notas" ? "active" : ""}" data-sub="notas">📝 Notas & Pós</button>
                </div>
                <div class="sd-row">
                    <select id="sd-grp-sel" class="sd-sel">${deskData.groups.map((g) => `<option value="${esc(g)}" ${g === grp ? "selected" : ""}>👥 ${esc(g)}</option>`).join("")}</select>
                    <button type="button" class="sd-btn sm" id="sd-add-grp" title="Novo Grupo">+</button>
                    <select id="sd-pr-sel" class="sd-sel">${deskData.presets.map((p) => `<option value="${p.id}" ${p.id === preset.id ? "selected" : ""}>📦 ${esc(p.name)}</option>`).join("")}</select>
                    <button type="button" class="sd-btn sm" id="sd-add-pr">+ Preset</button>
                    <select id="sd-bc-tgt" class="sd-sel"><option value="all">📢 Todos</option>${playerOpts}</select>
                </div>
            </div>

            <div class="sd-audiobar">
                <div class="sd-row" style="flex:1;min-width:0;">
                    <strong style="color:${eng?.state?.bgmUrl ? "#4ade80" : "#94a3b8"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        🎵 BGM: ${esc(eng?.state?.bgmName || "Nenhuma faixa")}
                    </strong>
                    ${pActive ? `<span style="padding:2px 7px;border-radius:4px;background:rgba(234,179,8,0.2);border:1px solid #eab308;color:#fde047;">🎭 TEMA ATIVO: ${esc(eng.state.priorityName)} <button type="button" class="sd-btn xs danger" id="sd-stop-prio">⏹ Voltar BGM</button></span>` : ""}
                </div>
                <div class="sd-row">
                    <label style="font-size:10px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;" title="Tocar música tema automaticamente no turno de combate do jogador">
                        <input type="checkbox" id="sd-auto-combat" ${autoC ? "checked" : ""} /> ⚔️ Auto-Tema Turno
                    </label>
                    <button type="button" class="sd-btn xs" id="sd-aud-loop">🔁 ${eng?.state?.bgmLoop !== false ? "ON" : "OFF"}</button>
                    <button type="button" class="sd-btn xs danger" id="sd-aud-stop" title="Parar BGM (se houver fila, avança!)">⏹ PARAR</button>
                    <input type="range" id="sd-aud-vol" min="0" max="1" step="0.05" value="${eng?.state?.bgmVol ?? 0.5}" style="width:70px;cursor:pointer;" />
                </div>
            </div>
            ${queueBarHtml}
            <div class="sd-workspace">${wsHtml}</div>
        `;

        bindEvents(pane, preset);
    }

    // ========================================================================
    // 5. EVENTOS DA ABA "🎯 SESSÃO" v2
    // ========================================================================
    function bindEvents(pane, preset) {
        const eng = window.MVAudioEngine;
        const grp = deskData.activeGroup;

        pane.querySelectorAll("[data-sub], [data-go-sub]").forEach((b) => { b.onclick = () => { subView = b.dataset.sub || b.dataset.goSub; renderSessionDesk(); }; });
        pane.querySelector("#sd-grp-sel").onchange = async (e) => { deskData.activeGroup = e.target.value; await saveDesk(); renderSessionDesk(); };
        pane.querySelector("#sd-add-grp").onclick = async () => {
            const g = prompt("Nome do novo Grupo:");
            if (!g?.trim() || deskData.groups.includes(g.trim())) return;
            deskData.groups.push(g.trim()); deskData.activeGroup = g.trim(); await saveDesk(); renderSessionDesk();
        };
        pane.querySelector("#sd-pr-sel").onchange = async (e) => { deskData.activePresetId = e.target.value; await saveDesk(); renderSessionDesk(); };
        pane.querySelector("#sd-add-pr").onclick = async () => {
            const n = prompt("Nome do novo Preset de Sessão:");
            if (!n?.trim()) return;
            const np = { id: "pr-" + uid(), name: n.trim(), region: n.trim(), group: grp, blocks: [], pinnedNpcs: [], sessionPlayers: [], pinnedLibIds: [], currentNotes: "", nextNotes: "", updatesLog: "" };
            deskData.presets.push(np); deskData.activePresetId = np.id; await saveDesk(); renderSessionDesk();
        };
        pane.querySelector("#sd-bc-tgt").onchange = (e) => { broadcastTarget = e.target.value; };

        // Áudio global + Fila + Auto-combate
        pane.querySelector("#sd-auto-combat").onchange = (e) => eng?.setAutoCombat?.(e.target.checked);
        pane.querySelector("#sd-aud-loop").onclick = () => { eng?.setLoop?.(!eng.state.bgmLoop); renderSessionDesk(); };
        pane.querySelector("#sd-aud-stop").onclick = () => eng?.stopBgmAll?.(true);
        pane.querySelector("#sd-aud-vol").oninput = (e) => eng?.setVolume?.(parseFloat(e.target.value));
        const sp = pane.querySelector("#sd-stop-prio");
        if (sp) sp.onclick = () => eng?.stopPriorityTheme?.(true);
        const qn = pane.querySelector("#sd-q-next");
        if (qn) qn.onclick = () => eng?.advanceQueueIfAny?.();
        pane.querySelectorAll("[data-rm-q]").forEach((b) => { b.onclick = () => eng?.removeFromQueue?.(b.dataset.rmQ); });

        // Teatro Real + Aura + Dossiê Padrão RP + Ficha
        pane.querySelectorAll('[data-act="teatro"]').forEach((b) => { b.onclick = async () => { await window.MVTeatroBridge?.toggle?.(b.dataset.name); setTimeout(renderSessionDesk, 260); }; });
        pane.querySelectorAll('[data-act="aura"]').forEach((inp) => { inp.onchange = () => window.MVTeatroBridge?.setAuraColor?.(inp.dataset.name, inp.value); });
        pane.querySelectorAll('[data-act="dossier"]').forEach((b) => { b.onclick = () => window.MVDossierCast?.openLocal?.(b.dataset.name, "npc"); });
        pane.querySelectorAll('[data-act="cast-dos"]').forEach((b) => { b.onclick = () => window.MVDossierCast?.promptCast?.(b.dataset.name, "npc", broadcastTarget); });
        pane.querySelectorAll('[data-act="sheet"]').forEach((b) => { b.onclick = () => { const a = window.MVTeatroBridge?.findActor?.(b.dataset.name); if (a) a.sheet.render(true); else ui.notifications.warn("Ficha não encontrada."); }; });

        // Jogadores da sessão
        const addPl = pane.querySelector("#sd-add-player");
        if (addPl) addPl.onclick = promptAttachPlayer;
        pane.querySelectorAll("[data-rm-player]").forEach((b) => { b.onclick = async () => { preset.sessionPlayers = preset.sessionPlayers.filter((x) => x !== b.dataset.rmPlayer); await saveDesk(); renderSessionDesk(); }; });
        pane.querySelectorAll("[data-pl-theme]").forEach((b) => { b.onclick = () => eng?.playPriorityTheme?.(b.dataset.plTheme, b.dataset.plNm, { loop: true }); });

        // Blocos & NPCs
        const nb = pane.querySelector("#sd-new-blk"); if (nb) nb.onclick = promptCreateBlock;
        const bn = pane.querySelector("#sd-batch-npc"); if (bn) bn.onclick = promptBatchImportNpcs;
        const pn = pane.querySelector("#sd-pin-npc"); if (pn) pn.onclick = () => promptPickNpc(async (nm) => { if (!preset.pinnedNpcs.includes(nm)) { preset.pinnedNpcs.push(nm); await saveDesk(); renderSessionDesk(); } });
        pane.querySelectorAll("[data-blk-del]").forEach((b) => { b.onclick = async () => { preset.blocks = preset.blocks.filter((x) => x.id !== b.dataset.blkDel); await saveDesk(); renderSessionDesk(); }; });
        pane.querySelectorAll("[data-blk-addnpc]").forEach((b) => { b.onclick = () => promptPickNpc(async (nm) => { const blk = preset.blocks.find((x) => x.id === b.dataset.blkAddnpc); if (blk && !blk.npcs.includes(nm)) { blk.npcs.push(nm); await saveDesk(); renderSessionDesk(); } }); });
        pane.querySelectorAll("[data-blk-rmnpc]").forEach((b) => { b.onclick = async () => { const blk = preset.blocks.find((x) => x.id === b.dataset.blkRmnpc); if (blk) { blk.npcs = blk.npcs.filter((x) => x !== b.dataset.name); await saveDesk(); renderSessionDesk(); } }; });
        pane.querySelectorAll("[data-blk-bindsc]").forEach((b) => { b.onclick = () => promptBindScene(b.dataset.blkBindsc); });
        pane.querySelectorAll("[data-unpin-npc]").forEach((b) => { b.onclick = async () => { preset.pinnedNpcs = preset.pinnedNpcs.filter((x) => x !== b.dataset.unpinNpc); await saveDesk(); renderSessionDesk(); }; });

        // Cenas & Vínculo de música
        pane.querySelectorAll("[data-sc-act]").forEach((b) => {
            b.onclick = async () => {
                const sc = game.scenes.get(b.dataset.scAct); if (!sc) return;
                await sc.activate();
                const u = hubData.sceneAudioMap[sc.id];
                if (u) { const tr = hubData.tracks.find((t) => t.url === u); eng?.playBgmForAll?.(u, tr?.name || "Tema da Cena"); }
                renderSessionDesk();
            };
        });
        pane.querySelectorAll("[data-sc-view]").forEach((b) => { b.onclick = () => game.scenes.get(b.dataset.scView)?.view(); });
        pane.querySelectorAll("[data-sc-fav]").forEach((b) => {
            b.onclick = async () => {
                const arr = getFavScenes(grp); const i = arr.indexOf(b.dataset.scFav);
                if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.scFav);
                if (grp === "Geral") await saveHub(); else await saveDesk();
                renderSessionDesk();
            };
        });
        pane.querySelectorAll("[data-sc-to-blk]").forEach((b) => {
            b.onclick = async () => {
                const sc = game.scenes.get(b.dataset.scToBlk); if (!sc) return;
                preset.blocks.push({ id: "blk-" + uid(), title: sc.name, subtitle: sc.folder?.name || "", sceneId: sc.id, img: sc.background?.src || sc.thumb || "", npcs: [] });
                await saveDesk(); subView = "mesa"; renderSessionDesk();
            };
        });
        pane.querySelectorAll("[data-bind-sc-aud]").forEach((sel) => {
            sel.onchange = async () => { hubData.sceneAudioMap[sel.dataset.bindScAud] = sel.value === "__CLR__" ? "" : sel.value; await saveHub(); renderSessionDesk(); };
        });

        // Músicas, Pastas, SFX & Timer
        pane.querySelectorAll("[data-tr-gm]").forEach((b) => { b.onclick = () => eng?.playPreviewLocal?.(b.dataset.trGm, b.dataset.trNm); });
        pane.querySelectorAll("[data-tr-all]").forEach((b) => { b.onclick = () => eng?.playBgmForAll?.(b.dataset.trAll, b.dataset.trNm); });
        pane.querySelectorAll("[data-tr-sfx]").forEach((b) => { b.onclick = () => eng?.playSfxForAll?.(b.dataset.trSfx, b.dataset.trNm, { loop: b.dataset.trLoop === "1" }); });
        pane.querySelectorAll("[data-tr-q]").forEach((b) => { b.onclick = () => eng?.enqueueTrack?.(b.dataset.trNm, b.dataset.trQ); });
        pane.querySelectorAll("[data-tr-edit]").forEach((b) => { b.onclick = () => promptEditTrackMeta(b.dataset.trEdit); });
        pane.querySelectorAll("[data-tr-fav]").forEach((b) => {
            b.onclick = async () => {
                if (grp === "Geral") { const tr = hubData.tracks.find((t) => t.url === b.dataset.trFav); if (tr) { tr.inToday = !tr.inToday; await saveHub(); } }
                else { const arr = getFavTracks(grp); const i = arr.indexOf(b.dataset.trFav); if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.trFav); await saveDesk(); }
                renderSessionDesk();
            };
        });
        pane.querySelectorAll("[data-af]").forEach((b) => { b.onclick = () => { audioFolderFilter = b.dataset.af; renderSessionDesk(); }; });
        pane.querySelectorAll("[data-atg]").forEach((b) => { b.onclick = () => { audioTagFilter = b.dataset.atg; renderSessionDesk(); }; });
        pane.querySelectorAll("[data-cancel-tm]").forEach((b) => { b.onclick = () => eng?.cancelScheduledTimer?.(b.dataset.cancelTm); });

        const naf = pane.querySelector("#sd-new-afolder");
        if (naf) naf.onclick = async () => { const f = prompt("Nome da nova pasta de áudio (ex: 🔥 Chefes):"); if (!f?.trim()) return; hubData.audioFolders.push(f.trim()); await saveHub(); renderSessionDesk(); };
        const aq = pane.querySelector("#sd-aud-q"); if (aq) aq.oninput = (e) => { audioSearch = e.target.value; renderSessionDesk(); };
        const sq = pane.querySelector("#sd-sc-q"); if (sq) sq.oninput = (e) => { sceneSearch = e.target.value; renderSessionDesk(); };
        const gh = pane.querySelector("#sd-gh-fetch"); if (gh) gh.onclick = () => importGithub(pane.querySelector("#sd-gh-url").value);
        const lk = pane.querySelector("#sd-add-link"); if (lk) lk.onclick = promptAddAudioLink;
        const scSfx = pane.querySelector("#sd-sched-sfx"); if (scSfx) scSfx.onclick = promptScheduleSfx;
        const stSfx = pane.querySelector("#sd-stop-all-sfx"); if (stSfx) stSfx.onclick = () => eng?.stopSfxForAll?.("__ALL__");

        // Biblioteca & Notas
        const ln = pane.querySelector("#sd-lib-new"); if (ln) ln.onclick = () => promptEditLib(null);
        const lc = pane.querySelector("#sd-lib-cat"); if (lc) lc.onchange = (e) => { libCat = e.target.value; renderSessionDesk(); };
        const lq = pane.querySelector("#sd-lib-q"); if (lq) lq.oninput = (e) => { libSearch = e.target.value; renderSessionDesk(); };
        pane.querySelectorAll("[data-lib-prev]").forEach((b) => { b.onclick = () => { const d = deskData.library.find((x) => x.id === b.dataset.libPrev); if (d) openLibOverlay({ kind: d.category === "image" ? "image" : "library", title: d.title, img: d.img, text: d.content, html: d.content, isIframe: d.category === "html_site" || d.category === "minigame" }); }; });
        pane.querySelectorAll("[data-lib-bc]").forEach((b) => { b.onclick = () => { const d = deskData.library.find((x) => x.id === b.dataset.libBc); if (d) sendLibBroadcast({ targetUserId: broadcastTarget, kind: d.category === "image" ? "image" : "library", title: d.title, img: d.img, text: d.content, html: d.content, isIframe: d.category === "html_site" || d.category === "minigame" }); }; });
        pane.querySelectorAll("[data-lib-edit]").forEach((b) => { b.onclick = () => { const d = deskData.library.find((x) => x.id === b.dataset.libEdit); if (d) promptEditLib(d); }; });
        pane.querySelectorAll("[data-lib-del]").forEach((b) => { b.onclick = async () => { if (!confirm("Remover?")) return; deskData.library = deskData.library.filter((x) => x.id !== b.dataset.libDel); await saveDesk(); renderSessionDesk(); }; });
        pane.querySelectorAll("[data-pin-lib]").forEach((b) => { b.onclick = async () => { const i = preset.pinnedLibIds.indexOf(b.dataset.pinLib); if (i >= 0) preset.pinnedLibIds.splice(i, 1); else preset.pinnedLibIds.push(b.dataset.pinLib); await saveDesk(); renderSessionDesk(); }; });

        const fk = notesTab === "next" ? "nextNotes" : (notesTab === "updates" ? "updatesLog" : "currentNotes");
        pane.querySelectorAll("[data-nt]").forEach((b) => { b.onclick = () => { preset[fk] = pane.querySelector("#sd-notes-ta").value; notesTab = b.dataset.nt; renderSessionDesk(); }; });
        const sn = pane.querySelector("#sd-save-notes"); if (sn) sn.onclick = async () => { preset[fk] = pane.querySelector("#sd-notes-ta").value; await saveDesk(); ui.notifications.info("💾 Notas salvas!"); };
        const ab = pane.querySelector("#sd-ai-brief"); if (ab) ab.onclick = () => { preset[fk] = pane.querySelector("#sd-notes-ta").value; navigator.clipboard?.writeText(`Preset: ${preset.name}\nSessão Atual:\n${preset.currentNotes}\nPós-Sessão:\n${preset.nextNotes}\nUpdates:\n${preset.updatesLog}`).then(() => ui.notifications.info("🤖 Briefing copiado!")); };
    }

    // ========================================================================
    // 6. DIALOGS AUXILIARES (ADD ÁUDIO YT/SUNO/SFX, EDITAR PASTA/ÍCONE, TIMER, JOGADORES)
    // ========================================================================
    function promptAddAudioLink() {
        const folders = getAllAudioFolders();
        new Dialog({
            title: "🎵 Adicionar Música / Efeito Sonoro (YouTube, Suno, MP3, Spotify)",
            content: `
                <div style="display:flex;flex-direction:column;gap:8px;font-family:monospace;">
                    <input type="text" id="aa-n" placeholder="Nome da faixa ou efeito..." />
                    <input type="text" id="aa-u" placeholder="Link YouTube, Suno (suno.com/song/...), .mp3 ou Spotify" />
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <select id="aa-type">${Object.entries(AUDIO_TYPES).map(([k, v]) => `<option value="${k}">${v.icon} ${v.label}</option>`).join("")}</select>
                        <select id="aa-fold">${folders.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join("")}</select>
                    </div>
                    <input type="text" id="aa-tags" placeholder="Tags separadas por vírgula (Boss, Tensão, Chuva)" />
                </div>`,
            buttons: {
                ok: {
                    label: "Adicionar",
                    callback: async (html) => {
                        const name = (html.find("#aa-n").val() || "").trim();
                        const rawUrl = (html.find("#aa-u").val() || "").trim();
                        if (!name || !rawUrl) return;
                        const parsed = window.MVAudioEngine?.parseAudioUrl?.(rawUrl) || { kind: "direct", url: rawUrl };
                        const iconType = html.find("#aa-type").val();
                        const folder = html.find("#aa-fold").val();
                        const tags = String(html.find("#aa-tags").val() || "").split(",").map((x) => x.trim()).filter(Boolean);
                        hubData.tracks.unshift({
                            name, url: parsed.url,
                            category: parsed.kind === "youtube" ? "YouTube" : (parsed.origin || "Link Direto"),
                            folder, iconType, tags, inToday: true
                        });
                        await saveHub(); renderSessionDesk();
                        ui.notifications.info(`🎵 "${name}" adicionada em ${folder}!`);
                    }
                }
            },
            default: "ok"
        }, { width: 520 }).render(true);
    }

    function promptEditTrackMeta(url) {
        const tr = hubData.tracks.find((t) => t.url === url);
        if (!tr) return;
        const folders = getAllAudioFolders();
        new Dialog({
            title: `⚙️ Organizar: ${tr.name}`,
            content: `
                <div style="display:flex;flex-direction:column;gap:8px;font-family:monospace;">
                    <select id="et-fold">${folders.map((f) => `<option value="${esc(f)}" ${tr.folder === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>
                    <select id="et-type">${Object.entries(AUDIO_TYPES).map(([k, v]) => `<option value="${k}" ${tr.iconType === k ? "selected" : ""}>${v.icon} ${v.label}</option>`).join("")}</select>
                    <input type="text" id="et-tags" value="${esc(tr.tags.join(", "))}" placeholder="Tags..." />
                </div>`,
            buttons: {
                save: {
                    label: "Salvar",
                    callback: async (html) => {
                        tr.folder = html.find("#et-fold").val();
                        tr.iconType = html.find("#et-type").val();
                        tr.tags = String(html.find("#et-tags").val() || "").split(",").map((x) => x.trim()).filter(Boolean);
                        await saveHub(); renderSessionDesk();
                    }
                },
                del: {
                    label: "🗑️ Excluir",
                    callback: async () => { hubData.tracks = hubData.tracks.filter((x) => x.url !== url); await saveHub(); renderSessionDesk(); }
                }
            },
            default: "save"
        }).render(true);
    }

    function promptScheduleSfx() {
        const opts = hubData.tracks.map((t) => `<option value="${esc(t.url)}">${AUDIO_TYPES[t.iconType]?.icon || "🎵"} ${esc(t.name)}</option>`).join("");
        new Dialog({
            title: "⏱️ Programar Som Automático",
            content: `
                <div style="display:flex;flex-direction:column;gap:8px;font-family:monospace;">
                    <select id="ps-u">${opts}</select>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <label>Tocar após (segundos): <input type="number" id="ps-d" value="30" min="1" /></label>
                        <label>Repetir a cada (s, 0=única): <input type="number" id="ps-r" value="0" min="0" /></label>
                    </div>
                </div>`,
            buttons: {
                ok: {
                    label: "⏱️ Agendar",
                    callback: (html) => {
                        const url = html.find("#ps-u").val();
                        const tr = hubData.tracks.find((t) => t.url === url);
                        if (!tr) return;
                        window.MVAudioEngine?.scheduleTimedSfx?.({
                            name: tr.name, url,
                            delaySec: Number(html.find("#ps-d").val()) || 10,
                            repeatSec: Number(html.find("#ps-r").val()) || 0,
                            loop: tr.iconType === "sfx_loop"
                        });
                    }
                }
            },
            default: "ok"
        }).render(true);
    }

    function promptAttachPlayer() {
        const actors = game.actors.contents.filter((a) => a.hasPlayerOwner || a.type === "character").sort((a, b) => a.name.localeCompare(b.name));
        new Dialog({
            title: "👥 Anexar Ficha de Jogador à Sessão",
            content: `<select id="ap-s" style="width:100%;">${actors.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join("")}</select>`,
            buttons: {
                ok: {
                    label: "Anexar",
                    callback: async (html) => {
                        const id = html.find("#ap-s").val();
                        const pr = getPreset();
                        if (id && !pr.sessionPlayers.includes(id)) { pr.sessionPlayers.push(id); await saveDesk(); renderSessionDesk(); }
                    }
                }
            },
            default: "ok"
        }).render(true);
    }

    function promptCreateBlock() {
        const scOpts = Array.from(game.scenes).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
        const atlas = getAtlas();
        new Dialog({
            title: "📍 Novo Local / Cena na Mesa",
            content: `
                <div style="display:flex;flex-direction:column;gap:8px;font-family:monospace;">
                    <input type="text" id="cb-t" list="cb-dl" placeholder="Nome (ex: Mato Grosso / Porto Sul)" />
                    <datalist id="cb-dl">${atlas.items.map((l) => `<option value="${esc(l.name)}"></option>`).join("")}</datalist>
                    <input type="text" id="cb-s" placeholder="Subtítulo rápido (opcional)" />
                    <select id="cb-sc"><option value="">— Vincular Cena —</option>${scOpts}</select>
                    <label style="font-size:11px;"><input type="checkbox" id="cb-auto" checked /> Puxar NPCs da Central que estão neste local</label>
                </div>`,
            buttons: {
                ok: {
                    label: "Criar",
                    callback: async (html) => {
                        const title = (html.find("#cb-t").val() || "").trim(); if (!title) return;
                        const sc = game.scenes.get(html.find("#cb-sc").val());
                        const npcs = html.find("#cb-auto").is(":checked") ? atlas.npcs.filter((n) => norm(n.locationName) === norm(title)).map((n) => n.name) : [];
                        getPreset().blocks.push({ id: "blk-" + uid(), title, subtitle: (html.find("#cb-s").val() || "").trim(), sceneId: sc?.id || "", img: sc?.background?.src || sc?.thumb || "", npcs });
                        await saveDesk(); renderSessionDesk();
                    }
                }
            },
            default: "ok"
        }).render(true);
    }

    function promptBindScene(blkId) {
        new Dialog({
            title: "🎬 Vincular Cena",
            content: `<select id="bs-s" style="width:100%;">${Array.from(game.scenes).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select>`,
            buttons: { ok: { label: "Vincular", callback: async (html) => { const sc = game.scenes.get(html.find("#bs-s").val()); const blk = getPreset().blocks.find((x) => x.id === blkId); if (sc && blk) { blk.sceneId = sc.id; blk.img = sc.background?.src || sc.thumb || blk.img; await saveDesk(); renderSessionDesk(); } } } },
            default: "ok"
        }).render(true);
    }

    function promptPickNpc(cb) {
        const atlas = getAtlas();
        const names = [...atlas.npcs.map((n) => n.name), ...atlas.players.map((p) => p.name)].sort();
        new Dialog({
            title: "👤 Escolher NPC / Agente",
            content: `<input type="text" id="pn-i" list="pn-dl" style="width:100%;" /><datalist id="pn-dl">${names.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>`,
            buttons: { ok: { label: "Adicionar", callback: (html) => { const v = (html.find("#pn-i").val() || "").trim(); if (v) cb(v); } } },
            default: "ok"
        }).render(true);
    }

    function promptBatchImportNpcs() {
        const pr = getPreset();
        new Dialog({
            title: "📥 Importar NPCs em Lote",
            content: `<textarea id="bi-ta" rows="8" style="width:100%;font-family:monospace;font-size:11px;" placeholder="Nome | Título | Facção | Local | Resumo"></textarea>`,
            buttons: {
                ok: {
                    label: "Importar",
                    callback: async (html) => {
                        const lines = String(html.find("#bi-ta").val() || "").split("\n").map((l) => l.trim()).filter(Boolean);
                        const raw = foundry.utils.deepClone(game.settings.get(NS, ATLAS_KEY) || {});
                        if (!Array.isArray(raw.npcs)) raw.npcs = [];
                        lines.forEach((l) => {
                            const [name, title = "", factionName = "", locationName = "", summary = ""] = l.split("|").map((p) => p.trim());
                            if (!name) return;
                            if (!raw.npcs.some((n) => norm(n.name) === norm(name))) raw.npcs.push({ id: "npc-" + uid(), name, title, factionName, locationName, dragonSummary: summary, visibility: "gm", img: "", iconImg: "", playerNotes: [], bonds: [], blueSheets: [], relations: {} });
                            if (!pr.pinnedNpcs.includes(name)) pr.pinnedNpcs.push(name);
                        });
                        await game.settings.set(NS, ATLAS_KEY, raw); Hooks.callAll("mvAtlasUpdated", raw);
                        await saveDesk(); renderSessionDesk();
                    }
                }
            },
            default: "ok"
        }, { width: 540 }).render(true);
    }

    function promptEditLib(existing) {
        const doc = existing || { id: "lib-" + uid(), title: "", category: "html_site", group: deskData.activeGroup, img: "", content: "" };
        new Dialog({
            title: existing ? `✏️ ${existing.title}` : "📚 Novo Item na Biblioteca",
            content: `
                <div style="display:flex;flex-direction:column;gap:8px;font-family:monospace;">
                    <input type="text" id="lb-t" value="${esc(doc.title)}" placeholder="Título" />
                    <select id="lb-c">
                        <option value="doc" ${doc.category === "doc" ? "selected" : ""}>📄 Documento</option>
                        <option value="html_site" ${doc.category === "html_site" ? "selected" : ""}>🌐 Site / HTML Interativo</option>
                        <option value="news" ${doc.category === "news" ? "selected" : ""}>📰 Notícia / Relato</option>
                        <option value="minigame" ${doc.category === "minigame" ? "selected" : ""}>🎮 Mini-Game</option>
                        <option value="image" ${doc.category === "image" ? "selected" : ""}>🖼️ Imagem / Mapa</option>
                    </select>
                    <input type="text" id="lb-i" value="${esc(doc.img || "")}" placeholder="URL da Imagem (opcional)" />
                    <textarea id="lb-b" rows="10" placeholder="Texto ou HTML+CSS+JS...">${esc(doc.content || "")}</textarea>
                </div>`,
            buttons: {
                ok: {
                    label: "Salvar",
                    callback: async (html) => {
                        doc.title = (html.find("#lb-t").val() || "").trim(); if (!doc.title) return;
                        doc.category = html.find("#lb-c").val(); doc.img = (html.find("#lb-i").val() || "").trim(); doc.content = html.find("#lb-b").val() || "";
                        if (!existing) deskData.library.unshift(doc);
                        await saveDesk(); renderSessionDesk();
                    }
                }
            },
            default: "ok"
        }, { width: 600 }).render(true);
    }

    async function importGithub(rawUrl) {
        const m = String(rawUrl || "").trim().replace(/\/$/, "").match(/github\.com\/([^\/]+)\/([^\/]+)(?:\/tree\/([^\/]+)\/(.+))?/);
        if (!m) return ui.notifications.error("Link GitHub inválido.");
        try {
            const files = await (await fetch(`https://api.github.com/repos/${m[1]}/${m[2]}/contents/${m[4] || ""}?ref=${m[3] || "main"}`)).json();
            const exts = [".mp3", ".ogg", ".wav", ".flac", ".m4a"];
            const sub = m[4] || "";
            const isOst = /^osts?$/i.test(sub.trim());
            const found = (Array.isArray(files) ? files : [])
                .filter((f) => f.type === "file" && exts.some((e) => f.name.toLowerCase().endsWith(e)))
                .map((f) => ({
                    name: f.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
                    url: f.download_url, category: sub || "GitHub",
                    folder: isOst ? "🎬 OSTs" : "🎵 Músicas MV",
                    iconType: isOst ? "ost" : "music", tags: [], inToday: false
                }));
            const map = new Map(hubData.tracks.map((t) => [t.url, t]));
            found.forEach((ft) => { if (!map.has(ft.url)) map.set(ft.url, ft); });
            hubData.githubUrl = rawUrl; hubData.tracks = Array.from(map.values());
            await saveHub(); renderSessionDesk();
            ui.notifications.info(`🎵 ${found.length} faixas importadas para ${isOst ? "🎬 OSTs" : "🎵 Músicas MV"}!`);
        } catch (_) { ui.notifications.error("Erro ao importar GitHub."); }
    }

    // ========================================================================
    // 7. MONTAGEM NA CENTRAL MV (.at31-shell) + BOTÕES INLINE (TEATRO REAL & PINS)
    // ========================================================================
    function injectQuickPins(shell) {
        if (shell.classList.contains("mv-sd-active")) return;
        const preset = getPreset(), atlas = getAtlas(), grp = deskData.activeGroup, favSc = getFavScenes(grp);

        shell.querySelectorAll("button").forEach((btn) => {
            if (btn.dataset.mvSdSc2 || !/^Pr[ée]-carregar$/i.test((btn.textContent || "").trim())) return;
            btn.dataset.mvSdSc2 = "1";
            const card = btn.parentElement?.parentElement;
            if (!card || card.querySelector(".mv-sd-sc-pin")) return;
            const scObj = Array.from(game.scenes).find((s) => (card.textContent || "").includes(s.name));
            if (!scObj) return;
            const pBtn = document.createElement("button");
            pBtn.type = "button";
            pBtn.className = `mv-sd-inline-pin mv-sd-sc-pin ${favSc.includes(scObj.id) ? "pinned" : ""}`;
            pBtn.textContent = favSc.includes(scObj.id) ? "★ Sessão" : "☆ Sessão";
            pBtn.onclick = async (e) => {
                e.stopPropagation();
                const arr = getFavScenes(grp); const i = arr.indexOf(scObj.id); const add = i < 0;
                if (add) arr.push(scObj.id); else arr.splice(i, 1);
                if (grp === "Geral") await saveHub(); else await saveDesk();
                pBtn.classList.toggle("pinned", add); pBtn.textContent = add ? "★ Sessão" : "☆ Sessão";
            };
            btn.after(pBtn);
        });

        shell.querySelectorAll(".v53-fac-header").forEach((hd) => {
            if (hd.querySelector(".mv-sd-fac-pin")) return;
            const fac = atlas.factions.find((f) => f?.name && (hd.textContent || "").includes(f.name));
            if (!fac) return;
            const pBtn = document.createElement("button");
            pBtn.type = "button"; pBtn.className = "mv-sd-inline-pin mv-sd-fac-pin"; pBtn.textContent = "📌 Sessão";
            pBtn.onclick = async (e) => {
                e.stopPropagation();
                const npcs = atlas.npcs.filter((n) => norm(n.factionName) === norm(fac.name)).map((n) => n.name);
                preset.blocks.push({ id: "blk-" + uid(), title: fac.name, subtitle: fac.leader ? `Líder: ${fac.leader}` : "Facção", sceneId: "", img: fac.emblem || "", npcs });
                await saveDesk();
                ui.notifications.info(`📌 "${fac.name}" (+${npcs.length} NPCs) adicionado à aba 🎯 SESSÃO!`);
            };
            const dos = Array.from(hd.querySelectorAll("button")).find((b) => /Dossi[êe]/i.test(b.textContent || ""));
            if (dos) dos.after(pBtn);
        });

        shell.querySelectorAll(".v53-char-card").forEach((card) => {
            if (card.querySelector(".mv-sd-npc-pin")) return;
            const nm = (card.querySelector("div[style*='font-size:13.5px'], strong")?.textContent || "").trim();
            if (!nm) return;
            const pBtn = document.createElement("button");
            pBtn.type = "button";
            pBtn.className = `mv-sd-inline-pin mv-sd-npc-pin ${preset.pinnedNpcs.includes(nm) ? "pinned" : ""}`;
            pBtn.textContent = preset.pinnedNpcs.includes(nm) ? "📌" : "📍";
            pBtn.onclick = async (e) => {
                e.stopPropagation();
                const i = preset.pinnedNpcs.indexOf(nm);
                if (i >= 0) preset.pinnedNpcs.splice(i, 1); else preset.pinnedNpcs.push(nm);
                await saveDesk();
                pBtn.classList.toggle("pinned", preset.pinnedNpcs.includes(nm));
                pBtn.textContent = preset.pinnedNpcs.includes(nm) ? "📌" : "📍";
            };
            const tBtn = document.createElement("button");
            tBtn.type = "button"; tBtn.className = "mv-sd-inline-teatro"; tBtn.textContent = "🎭"; tBtn.title = "Ativar / Remover no Teatro";
            tBtn.onclick = (e) => { e.stopPropagation(); window.MVTeatroBridge?.toggle?.(nm); };
            (card.querySelector("button")?.parentElement || card).append(pBtn, tBtn);
        });
    }

    function mountOnCentral() {
        ensureCSS();
        document.querySelectorAll(".at31-shell").forEach((shell) => {
            injectQuickPins(shell);
            if (shell.querySelector("#mv-sd-nav-btn")) return;

            const refBtn = Array.from(shell.querySelectorAll("button")).find((b) => /^CENAS$/i.test((b.textContent || "").trim()))
                || Array.from(shell.querySelectorAll("button")).find((b) => /^MAPA$/i.test((b.textContent || "").trim()));
            if (!refBtn?.parentElement) return;

            const navBar = refBtn.parentElement;
            let topH = navBar;
            while (topH.parentElement && topH.parentElement !== shell) topH = topH.parentElement;
            topH.classList.add("mv-sd-header-keep");

            const tabBtn = document.createElement("button");
            tabBtn.type = "button"; tabBtn.id = "mv-sd-nav-btn";
            tabBtn.className = refBtn.className.replace(/\bactive\b/g, "").trim();
            tabBtn.textContent = "🎯 SESSÃO";

            const pane = document.createElement("div");
            pane.id = "mv-session-desk-pane";
            shell.appendChild(pane);

            tabBtn.onclick = (e) => {
                e.preventDefault(); e.stopPropagation();
                hubData = loadHubDataWithMigration(); deskData = loadDeskData();
                navBar.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
                tabBtn.classList.add("active");
                shell.classList.add("mv-sd-active");
                renderSessionDesk();
            };
            navBar.addEventListener("click", (e) => {
                const b = e.target.closest("button");
                if (b && b !== tabBtn) { tabBtn.classList.remove("active"); shell.classList.remove("mv-sd-active"); }
            }, true);
            navBar.appendChild(tabBtn);
        });
    }

    Hooks.on("mvAudioEngineUpdated", () => {
        if (document.querySelector(".at31-shell.mv-sd-active")) renderSessionDesk();
    });
    if (game.ready) mountOnCentral();
    else Hooks.once("ready", mountOnCentral);
    Hooks.on("renderApplication", () => setTimeout(mountOnCentral, 150));
    setInterval(mountOnCentral, 700);

    console.log("Central MV | 🎯 Aba SESSÃO v2 (Pastas Áudio, Fila, Teatro Real, Jogadores & Dossiê RP) ativa!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 12_sessao_trilhas_biblioteca.js:", err);
    }
}
