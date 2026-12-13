// Absorvido automaticamente de: Novo Script 21 (id: GVyH17cyMxWc7pTZ)
// Grupo: sessionAudio
export function initSessaoPatchV43() {
    try {
// Seu código aqui
// ============================================================================
// CENTRAL MV — PATCH v4.3 ADD-ON
// • Barra do Chat sem emojis, 100% temática: [Tema] [Rolar] [Config 3D] [SFX]
// • HUD Superior de Áudio exibe SFX 1x e Loop c/ Imagem ou Thumb do YouTube
// • Cenas por Continente / Região (ligado ao Mapa da Central) + Pastas Pai>Filho
// ============================================================================
(() => {
    if (window._mvPatchV43Loaded) return;
    window._mvPatchV43Loaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const DESK_FLAG = "mvSessionDeskV1";
    const HUB_FLAG = "gmHubData";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    function extractYtId(url = "") {
        const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        return m ? m[1] : null;
    }
    function resolveThumb(url = "", customImg = "") {
        if (customImg && customImg.trim()) return customImg.trim();
        const yt = extractYtId(url);
        return yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : "";
    }

    // ========================================================================
    // 1. CSS LIMPO & TEMÁTICO PARA A BARRA DO CHAT (ZERO EMOJI, ZERO ARCADE FIXO)
    // ========================================================================
    function ensureV43CSS() {
        if (document.getElementById("mv-v43-css")) return;
        const st = document.createElement("style");
        st.id = "mv-v43-css";
        st.textContent = `
            .mv-chat-theme-bar {
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                gap: 4px !important;
                padding: 5px 7px !important;
            }
            .mv-chat-theme-pill {
                flex: 1 1 auto !important;
                min-width: 0 !important;
                font-size: 9.5px !important;
                gap: 5px !important;
            }
            .mv-chat-actions-v43 {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                flex-shrink: 0;
            }
            .mv-ctb-btn {
                pointer-events: auto !important;
                cursor: pointer !important;
                width: auto !important;
                min-width: 26px !important;
                height: 25px !important;
                padding: 0 7px !important;
                border-radius: var(--mv-ui-rad, 4px) !important;
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 86%, rgba(255,255,255,0.06)) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 52%, transparent) !important;
                color: var(--mv-ui-text, #f1f5f9) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
                font-size: 10px !important;
                font-weight: 700 !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                gap: 4px !important;
                line-height: 1 !important;
                transition: all 0.15s ease !important;
            }
            .mv-ctb-btn i {
                color: var(--mv-ui-p, #38bdf8);
                font-size: 11px;
                transition: color 0.15s ease;
            }
            .mv-ctb-btn:hover {
                background: var(--mv-ui-p, #38bdf8) !important;
                color: #05070e !important;
                border-color: var(--mv-ui-p, #38bdf8) !important;
                box-shadow: 0 0 10px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, transparent) !important;
            }
            .mv-ctb-btn:hover i {
                color: #05070e !important;
            }
            .mv-ctb-btn.icon-only {
                padding: 0 6px !important;
            }

            /* Sub-pastas / Regiões na aba Cenas */
            .mv-reg-folder-hd {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                padding: 7px 11px; margin-bottom: 5px; border-radius: 6px; cursor: pointer; user-select: none;
                background: color-mix(in srgb, var(--mv-ui-p,#38bdf8) 10%, rgba(10,15,26,0.92));
                border: 1px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 35%, #1e293b);
                border-left: 3.5px solid var(--mv-ui-p, #38bdf8);
                font-family: var(--mv-ui-fh, monospace); font-size: 11.5px; font-weight: 800; color: #f8fafc;
            }
            .mv-reg-folder-hd:hover { background: color-mix(in srgb, var(--mv-ui-p,#38bdf8) 18%, rgba(10,15,26,0.96)); }
            .mv-reg-sub-hd {
                font-size: 10.5px; font-weight: 700; color: var(--mv-ui-p, #38bdf8);
                padding: 4px 8px; margin: 4px 0; border-left: 2px solid var(--mv-ui-p, #38bdf8);
                background: rgba(255,255,255,0.03); border-radius: 3px;
            }
        `;
        document.head.appendChild(st);
    }

    function openBasicRollEngine() {
        Hooks.callAll("nexusToggleApp", "dados");
        setTimeout(() => {
            if (document.querySelector(".roll-engine-overlay")) return;
            const btn = document.querySelector("[title*='Rolar'], [title*='Dados'], .fa-dice-d20")?.closest("button, div");
            if (btn && !btn.closest(".mv-chat-theme-bar")) btn.click();
        }, 120);
    }

    function rebuildChatTopbar() { /*v6-clean*/ return;
        ensureV43CSS();
        const bar = document.querySelector(".mv-chat-theme-bar");
        if (!bar) return;

        // Remove todos os botões antigos (emoji 🎛️, 🎨 Tema, 🎲 3D, SFX antigo)
        bar.querySelectorAll(".mv-chat-mini-btn, .mv-chat-dice-btn, .mv-chat-sb-btn, .mv-chat-sb-pro").forEach((b) => b.remove());

        if (bar.querySelector(".mv-chat-actions-v43")) return;

        const grp = document.createElement("div");
        grp.className = "mv-chat-actions-v43";
        grp.innerHTML = `
            <button type="button" class="mv-ctb-btn" data-a="roll" title="Abrir Rolagem Básica de Dados (/r)">
                <i class="fas fa-dice-d20"></i><span>Rolar</span>
            </button>
            
            
            <button type="button" class="mv-ctb-btn icon-only" data-a="theme" title="Trocar Tema Principal, Wallpaper & Opções">
                <i class="fas fa-palette"></i>
            </button>
        `;

        grp.querySelector('[data-a="roll"]').onclick = (e) => { e.stopPropagation(); openBasicRollEngine(); };
        if (grp.querySelector('[data-a="dicecfg"]')) grp.querySelector('[data-a="dicecfg"]').onclick = (e) => { e.stopPropagation(); window.openMVDiceCustomizer?.(); };
        if (grp.querySelector('[data-a="sfx"]')) grp.querySelector('[data-a="sfx"]').onclick = (e) => { e.stopPropagation(); window.MVSoundboard?.open?.(); };
        grp.querySelector('[data-a="theme"]').onclick = (e) => { e.stopPropagation(); window.openMVAccountThemePicker?.(); };

        bar.appendChild(grp);
    }

    // ========================================================================
    // 2. HUD SUPERIOR DE ÁUDIO PARA TODOS OS SFX (1x E LOOP) COM IMAGEM / THUMB YT
    // ========================================================================
    let sfxRevertTimer = null;

    function findSoundMetaEverywhere(url, fallbackName, sfxId) {
        // 1. Procura no GM Soundboard e GM Hub
        const gmUser = game.users?.find((u) => u.isGM);
        const gmDesk = gmUser?.getFlag?.(NS, DESK_FLAG) || {};
        const gmSb = (gmDesk.gmSoundboard || []).find((s) => s.url === url || (sfxId && s.id === sfxId));
        if (gmSb) return { name: gmSb.name || fallbackName, url, img: gmSb.img || "" };

        const gmTr = (gmUser?.getFlag?.(NS, HUB_FLAG)?.tracks || []).find((t) => t.url === url);
        if (gmTr) return { name: gmTr.name || fallbackName, url, img: gmTr.img || "" };

        // 2. Procura nas fichas de todos os atores (temas & SFX dos jogadores)
        for (const a of (game.actors?.contents || [])) {
            const ca = a.flags?.[NS]?.charAudio;
            if (!ca) continue;
            const fSfx = (ca.sfx || []).find((s) => s.url === url || (sfxId && s.id === sfxId));
            if (fSfx) return { name: fSfx.name || fallbackName, url, img: fSfx.img || a.img || "" };
            const fTh = (ca.themes || []).find((t) => t.url === url);
            if (fTh) return { name: `${a.name} — ${fTh.name}`, url, img: fTh.img || a.img || "" };
        }

        return { name: fallbackName || "Efeito Sonoro", url, img: "" };
    }

    function showSfxInTopHud(sig) {
        if (!sig || sig.cmd !== "play_sfx") return;
        const hud = document.getElementById("mv-top-audio-hud");
        if (!hud) return;

        const meta = findSoundMetaEverywhere(sig.url, sig.name, sig.sfxId);
        const thumb = resolveThumb(sig.url, meta.img);

        const mediaEl = hud.querySelector("#mv-tah-media");
        const badgeEl = hud.querySelector("#mv-tah-badge");
        const nameEl = hud.querySelector("#mv-tah-name");
        const stopEl = hud.querySelector("#mv-tah-stop");

        if (mediaEl) {
            mediaEl.innerHTML = thumb
                ? `<img class="mv-tah-thumb" src="${esc(thumb)}" />`
                : `<span class="mv-tah-icon"><i class="fas fa-bolt"></i></span>`;
        }
        if (badgeEl) badgeEl.textContent = sig.loop ? "SFX LOOP" : "SFX";
        if (nameEl) nameEl.textContent = meta.name;
        if (stopEl) {
            const canStop = game.user?.isGM || (sig.sender && sig.sender === game.user?.name);
            stopEl.style.display = canStop ? "inline-flex" : "none";
        }
        hud.classList.add("is-visible");

        // Se for SFX 1x (imediato), volta para a BGM (ou esconde o HUD) após 4.5s
        if (sfxRevertTimer) clearTimeout(sfxRevertTimer);
        if (!sig.loop) {
            sfxRevertTimer = setTimeout(() => {
                const st = window.MVAudioEngine?.state;
                if (st?.priorityActive && st.priorityUrl) {
                    const m = findSoundMetaEverywhere(st.priorityUrl, st.priorityName);
                    const th = resolveThumb(st.priorityUrl, m.img);
                    if (mediaEl) mediaEl.innerHTML = th ? `<img class="mv-tah-thumb" src="${esc(th)}" />` : `<span class="mv-tah-icon"><i class="fas fa-music"></i></span>`;
                    if (badgeEl) badgeEl.textContent = "TEMA";
                    if (nameEl) nameEl.textContent = m.name;
                } else if (st?.bgmUrl) {
                    const m = findSoundMetaEverywhere(st.bgmUrl, st.bgmName);
                    const th = resolveThumb(st.bgmUrl, m.img);
                    if (mediaEl) mediaEl.innerHTML = th ? `<img class="mv-tah-thumb" src="${esc(th)}" />` : `<span class="mv-tah-icon"><i class="fas fa-music"></i></span>`;
                    if (badgeEl) badgeEl.textContent = "BGM";
                    if (nameEl) nameEl.textContent = m.name;
                } else {
                    hud.classList.remove("is-visible");
                }
            }, 4500);
        }
    }

    function hookSfxHud() {
        const s = game.settings.settings.get(`${NS}.mvGlobalAudioStateV2`);
        if (s && !s._v43SfxHud) {
            const orig = s.onChange;
            s._v43SfxHud = true;
            s.onChange = (v) => {
                if (typeof orig === "function") orig(v);
                if (v?.cmd === "play_sfx") showSfxInTopHud(v);
            };
        }
        Hooks.on("updateActor", (a, ch) => {
            const p = ch?.flags?.[NS]?.mvActorAudioPing;
            if (p?.cmd === "play_sfx") showSfxInTopHud(p);
        });
    }

    // ========================================================================
    // 3. CENAS POR CONTINENTE / REGIÃO + PASTAS HIERÁRQUICAS (GM ONLY)
    // ========================================================================
    let sceneGroupMode = "region"; // "region" | "foundry"
    let sceneQuery = "";
    const openedGroups = new Set();

    function getAtlasRegionsCatalog() {
        const d = game.settings.get(NS, ATLAS_KEY) || {};
        const items = Array.isArray(d.items) ? d.items : [];
        const regions = new Map(); // regionName -> Set(keywords)

        items.forEach((loc) => {
            const isMacro = !loc.parentId;
            const regName = isMacro ? (loc.name || loc.region) : (items.find((p) => p.id === loc.parentId)?.name || loc.region || loc.name);
            if (!regName) return;
            if (!regions.has(regName)) regions.set(regName, new Set([norm(regName)]));
            regions.get(regName).add(norm(loc.name || ""));
            if (loc.region) regions.get(regName).add(norm(loc.region));
        });

        // Garante regiões clássicas da campanha caso alguma subpasta use apelido
        const extraHints = {
            "Kurushimu": ["kurushimu", "haru", "fuyu", "fiyu", "natsu", "aki", "gensho"],
            "Fissura Principal": ["fissura", "new tokyo", "newtokyo", "sd-1", "sd1", "ne-1", "nd-1"],
            "Castelo Invertido": ["castelo", "tartaro", "tártaro", "trono", "calabouco", "calabouço"],
            "Inglaterra": ["inglaterra", "londres", "birmingham"],
            "Império de Roma": ["roma", "italia", "itália"],
            "Grécia": ["grecia", "grécia", "delfos", "olimpo", "sparta", "esparta"],
            "Continente Negro": ["continente negro", "nova salem", "coracao negro", "coração negro", "abatedouro"],
            "Cidade do Progresso": ["progresso", "dragon", "d.r.a.g.o.n"]
        };
        Object.entries(extraHints).forEach(([reg, kws]) => {
            if (!regions.has(reg)) regions.set(reg, new Set());
            kws.forEach((k) => regions.get(reg).add(k));
        });

        return regions;
    }

    function getFolderFullPath(folder) {
        const parts = [];
        let cur = folder;
        let guard = 0;
        while (cur && guard++ < 8) {
            parts.unshift(cur.name);
            cur = cur.folder || (cur.folder?.id ? game.folders.get(cur.folder.id) : null);
        }
        return parts.length ? parts.join(" / ") : "Sem Pasta (Raiz)";
    }

    function inferSceneRegion(sc, regionsMap, overrides) {
        if (overrides[sc.id]) return overrides[sc.id];
        if (sc.folder?.id && overrides[`folder:${sc.folder.id}`]) return overrides[`folder:${sc.folder.id}`];

        const haystack = `${norm(sc.name)} ${norm(getFolderFullPath(sc.folder))}`;
        for (const [regName, kwSet] of regionsMap.entries()) {
            for (const kw of kwSet) {
                if (kw && kw.length >= 3 && haystack.includes(kw)) return regName;
            }
        }
        return "🌐 Outras Regiões / Avulsas";
    }

    function renderWorldScenesView(ws) {
        if (!game.user?.isGM) return;
        const desk = foundry.utils.deepClone(game.user.getFlag(NS, DESK_FLAG) || {});
        if (!desk.sceneRegionMap) desk.sceneRegionMap = {};
        if (!Array.isArray(desk.customRegions)) desk.customRegions = [];

        const hub = foundry.utils.deepClone(game.user.getFlag(NS, HUB_FLAG) || { tracks: [], todayScenes: [], sceneAudioMap: {} });
        const grp = desk.activeGroup || "Geral";
        const favs = grp === "Geral" ? (hub.todayScenes || []) : (desk.groupFavScenes?.[grp] || []);
        const q = norm(sceneQuery);

        const regionsMap = getAtlasRegionsCatalog();
        desk.customRegions.forEach((r) => { if (!regionsMap.has(r)) regionsMap.set(r, new Set()); });
        const allRegionNames = Array.from(regionsMap.keys()).sort((a, b) => a.localeCompare(b));

        // Agrupa cenas conforme o modo selecionado
        const grouped = new Map(); // groupTitle -> Map(subFolderTitle -> Scene[])
        Array.from(game.scenes).forEach((sc) => {
            const folderPath = getFolderFullPath(sc.folder);
            const regionName = inferSceneRegion(sc, regionsMap, desk.sceneRegionMap);

            if (q && !norm(sc.name).includes(q) && !norm(folderPath).includes(q) && !norm(regionName).includes(q)) return;

            if (sceneGroupMode === "region") {
                if (!grouped.has(regionName)) grouped.set(regionName, new Map());
                const subMap = grouped.get(regionName);
                const subKey = sc.folder?.name || "Cenas Diretas";
                if (!subMap.has(subKey)) subMap.set(subKey, []);
                subMap.get(subKey).push(sc);
            } else {
                const rootName = folderPath.split(" / ")[0];
                const subName = folderPath.includes(" / ") ? folderPath.split(" / ").slice(1).join(" / ") : "Raiz da Pasta";
                if (!grouped.has(rootName)) grouped.set(rootName, new Map());
                const subMap = grouped.get(rootName);
                if (!subMap.has(subName)) subMap.set(subName, []);
                subMap.get(subName).push(sc);
            }
        });

        const sortedGroups = Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));

        const renderSceneCard = (sc) => {
            const isFav = favs.includes(sc.id);
            const linked = hub.sceneAudioMap?.[sc.id] || "";
            const curReg = inferSceneRegion(sc, regionsMap, desk.sceneRegionMap);
            return `
            <div class="sd-quick-scene ${sc.active ? "is-active" : ""}">
                <img loading="lazy" decoding="async" src="${esc(sc.background?.src || sc.thumb || "icons/svg/mountain.svg")}" />
                <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                        <strong style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sc.name)} ${sc.active ? "🟢" : ""}</strong>
                        <button type="button" class="sd-btn xs" data-ws-fav="${sc.id}" style="color:${isFav ? "#facc15" : "#64748b"} !important;">${isFav ? "★" : "☆"}</button>
                    </div>
                    <div class="sd-row" style="gap:4px;">
                        <button type="button" class="sd-btn xs green" data-ws-act="${sc.id}">Ativar</button>
                        <button type="button" class="sd-btn xs" data-ws-view="${sc.id}">Ver</button>
                        <select class="sd-sel" data-ws-reg="${sc.id}" title="Mover cena para outra Região / Continente" style="flex:1;font-size:9.5px !important;padding:2px 4px !important;min-width:90px;">
                            ${allRegionNames.map((r) => `<option value="${esc(r)}" ${r === curReg ? "selected" : ""}>🌍 ${esc(r)}</option>`).join("")}
                            <option value="🌐 Outras Regiões / Avulsas" ${curReg === "🌐 Outras Regiões / Avulsas" ? "selected" : ""}>🌐 Outras</option>
                        </select>
                    </div>
                    <select class="sd-sel" data-ws-aud="${sc.id}" style="width:100%;font-size:10px !important;padding:2px 4px !important;">
                        <option value="">🎵 Vincular música...</option>
                        <option value="__CLR__">❌ Remover</option>
                        ${(hub.tracks || []).map((t) => `<option value="${esc(t.url)}" ${linked === t.url ? "selected" : ""}>🎵 ${esc(t.name)}</option>`).join("")}
                    </select>
                </div>
            </div>`;
        };

        let listHtml = "";
        sortedGroups.forEach(([groupName, subMap]) => {
            let total = 0;
            subMap.forEach((arr) => { total += arr.length; });
            const isOpen = Boolean(q) || openedGroups.has(groupName);
            const icon = sceneGroupMode === "region" ? "fa-globe-americas" : "fa-folder";

            listHtml += `
                <div class="mv-reg-folder-hd" data-rg="${esc(groupName)}">
                    <span>${isOpen ? "▼" : "▶"} <i class="fas ${icon}" style="color:var(--mv-ui-p,#38bdf8);margin-right:4px;"></i> ${esc(groupName)}</span>
                    <span style="font-size:10px;color:var(--mv-ui-p,#38bdf8);">${total} cena(s)</span>
                </div>`;

            if (isOpen) {
                listHtml += `<div style="padding:0 4px 10px 10px;">`;
                subMap.forEach((scenes, subName) => {
                    if (subMap.size > 1 || subName !== "Cenas Diretas") {
                        listHtml += `<div class="mv-reg-sub-hd"><i class="fas fa-folder-open"></i> ${esc(subName)} (${scenes.length})</div>`;
                    }
                    listHtml += `<div class="mv-lazy-folder-body">${scenes.map(renderSceneCard).join("")}</div>`;
                });
                listHtml += `</div>`;
            }
        });

        ws.dataset.v43Mode = "world_scenes";
        ws.innerHTML = `
            <div class="sd-box">
                <div class="sd-box-hd">
                    <div class="sd-row">
                        <button type="button" class="sd-btn sm ${sceneGroupMode === "region" ? "active" : ""}" id="ws-m-reg"><i class="fas fa-globe-americas"></i> Por Continente / Região</button>
                        <button type="button" class="sd-btn sm ${sceneGroupMode === "foundry" ? "active" : ""}" id="ws-m-fnd"><i class="fas fa-folder-tree"></i> Pastas Foundry</button>
                        <button type="button" class="sd-btn sm" id="ws-new-reg">+ Região</button>
                    </div>
                    <input type="text" id="ws-q" class="sd-inp" value="${esc(sceneQuery)}" placeholder="🔍 Buscar continente, pasta ou cena..." style="width:230px;" />
                </div>
                <div style="max-height:58vh;overflow-y:auto;">${listHtml || `<div style="color:#94a3b8;font-size:11px;padding:10px;">Nenhuma cena encontrada.</div>`}</div>
            </div>`;

        const qIn = ws.querySelector("#ws-q");
        qIn.oninput = (e) => { sceneQuery = e.target.value; renderWorldScenesView(ws); };
        if (sceneQuery) { qIn.focus(); qIn.setSelectionRange(qIn.value.length, qIn.value.length); }

        ws.querySelector("#ws-m-reg").onclick = () => { sceneGroupMode = "region"; renderWorldScenesView(ws); };
        ws.querySelector("#ws-m-fnd").onclick = () => { sceneGroupMode = "foundry"; renderWorldScenesView(ws); };
        ws.querySelector("#ws-new-reg").onclick = async () => {
            const r = prompt("Nome da nova Região / Continente para organizar cenas:");
            if (!r?.trim()) return;
            if (!desk.customRegions.includes(r.trim())) {
                desk.customRegions.push(r.trim());
                await game.user.setFlag(NS, DESK_FLAG, desk);
                renderWorldScenesView(ws);
            }
        };

        ws.querySelectorAll("[data-rg]").forEach((h) => {
            h.onclick = () => {
                const g = h.dataset.rg;
                if (openedGroups.has(g)) openedGroups.delete(g); else openedGroups.add(g);
                renderWorldScenesView(ws);
            };
        });

        ws.querySelectorAll("[data-ws-act]").forEach((b) => {
            b.onclick = async () => {
                const sc = game.scenes.get(b.dataset.wsAct); if (!sc) return;
                await sc.activate();
                const u = hub.sceneAudioMap?.[sc.id];
                if (u) { const t = (hub.tracks || []).find((x) => x.url === u); window.MVAudioEngine?.playBgmForAll?.(u, t?.name || "Tema da Cena"); }
                renderWorldScenesView(ws);
            };
        });
        ws.querySelectorAll("[data-ws-view]").forEach((b) => { b.onclick = () => game.scenes.get(b.dataset.wsView)?.view(); });
        ws.querySelectorAll("[data-ws-reg]").forEach((sel) => {
            sel.onchange = async () => {
                desk.sceneRegionMap[sel.dataset.wsReg] = sel.value;
                await game.user.setFlag(NS, DESK_FLAG, desk);
                ui.notifications.info(`🌍 Cena movida para "${sel.value}"!`);
                renderWorldScenesView(ws);
            };
        });
        ws.querySelectorAll("[data-ws-fav]").forEach((b) => {
            b.onclick = async () => {
                if (grp === "Geral") {
                    const arr = hub.todayScenes || (hub.todayScenes = []);
                    const i = arr.indexOf(b.dataset.wsFav); if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.wsFav);
                    await game.user.setFlag(NS, HUB_FLAG, hub);
                } else {
                    if (!desk.groupFavScenes) desk.groupFavScenes = {};
                    const arr = desk.groupFavScenes[grp] || (desk.groupFavScenes[grp] = []);
                    const i = arr.indexOf(b.dataset.wsFav); if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.wsFav);
                    await game.user.setFlag(NS, DESK_FLAG, desk);
                }
                renderWorldScenesView(ws);
            };
        });
        ws.querySelectorAll("[data-ws-aud]").forEach((sel) => {
            sel.onchange = async () => {
                if (!hub.sceneAudioMap) hub.sceneAudioMap = {};
                hub.sceneAudioMap[sel.dataset.wsAud] = sel.value === "__CLR__" ? "" : sel.value;
                await game.user.setFlag(NS, HUB_FLAG, hub);
                renderWorldScenesView(ws);
            };
        });
    }

    function wireCenasTabV43() {
        if (!game.user?.isGM) return;
        const pane = document.getElementById("mv-session-desk-pane");
        if (!pane || !pane.closest(".at31-shell.mv-sd-active")) return;
        const cenasBtn = pane.querySelector('.sd-topstrip [data-sub="cenas"]');
        if (cenasBtn && !cenasBtn.dataset.v43World) {
            cenasBtn.dataset.v43World = "1";
            cenasBtn.onclick = (e) => {
                e.preventDefault(); e.stopPropagation();
                pane.querySelectorAll(".sd-topstrip > .sd-row:first-child .sd-btn").forEach((b) => b.classList.remove("active"));
                cenasBtn.classList.add("active");
                const ws = pane.querySelector(".sd-workspace");
                if (ws) renderWorldScenesView(ws);
            };
        }
    }

    const boot = () => {
        ensureV43CSS();
        rebuildChatTopbar();
        hookSfxHud();
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    setInterval(() => {
        rebuildChatTopbar();
        wireCenasTabV43();
    }, 650);

    console.log("Central MV | ✨ Patch v4.3 (Chat Bar Temática s/ Emoji + HUD SFX + Cenas por Continente) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 15_sessao_patch_v43.js:", err);
    }
}
