// Absorvido automaticamente de: Central MV — Favoritos, Busca & Multi-Perfis (id: hicHRDRR6vtfDB2Q)
// Grupo: centralAtlas
export function initCentralFavoritosPerfis() {
    try {
// ============================================================================
// CENTRAL MV — FAVORITOS PESSOAIS (⭐), BUSCA INTELIGENTE & MULTI-PERFIS
// Criar como NOVO SCRIPT no MV Script Hub (ativar para todos os usuários)
// ============================================================================
(() => {
    if (window._mvFavMultiInstalled) return;
    window._mvFavMultiInstalled = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";
    const FAV_FLAG = "mvUserFavorites";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const isCustomImg = (src = "") => Boolean(
        src && !/^icons\/svg\//i.test(src) && !/mystery-man|default-token|default-avatar|steve\.png/i.test(src)
    );

    const isPlayerView = () => {
        if (!game.user?.isGM) return true;
        const $sh = $(".at31-shell");
        if (!$sh.length) return false;
        return (
            $sh.hasClass("at39-player-mode") ||
            $sh.find("#at31-preview").hasClass("active") ||
            /Sair da Visão Jogador/i.test($sh.find(".at31-header, .at31-topbar").text())
        );
    };

    const getData = () => {
        const d = foundry.utils.deepClone(game.settings.get(NS, DATA_KEY) || {});
        if (!Array.isArray(d.npcs)) d.npcs = [];
        if (!Array.isArray(d.factions)) d.factions = [];
        if (!Array.isArray(d.players)) d.players = [];
        if (!Array.isArray(d.items)) d.items = [];
        return d;
    };

    const getAvatar = (entry) => {
        if (!entry) return "";
        if (isCustomImg(entry.iconImg)) return entry.iconImg;
        if (isCustomImg(entry.img)) return entry.img;
        if (entry.actorId) {
            const a = game.actors.get(entry.actorId);
            if (isCustomImg(a?.prototypeToken?.texture?.src)) return a.prototypeToken.texture.src;
            if (isCustomImg(a?.img)) return a.img;
        }
        return "";
    };

    // Favoritos salvos por usuário (não pesam na Database global e cada um tem os seus)
    const getFavs = () => {
        const arr = game.user?.getFlag?.(NS, FAV_FLAG);
        return Array.isArray(arr) ? arr.slice() : [];
    };
    const isFav = (kind, name) => getFavs().includes(`${kind}:${norm(name)}`);
    const toggleFav = async (kind, name) => {
        const key = `${kind}:${norm(name)}`;
        let list = getFavs();
        const added = !list.includes(key);
        list = added ? [key, ...list] : list.filter(x => x !== key);
        await game.user.setFlag(NS, FAV_FLAG, list);
        return added;
    };

    // ------------------------------------------------------------------------
    // CSS
    // ------------------------------------------------------------------------
    document.getElementById("mv-fav-multi-css")?.remove();
    const st = document.createElement("style");
    st.id = "mv-fav-multi-css";
    st.textContent = `
        .mvf-star {
            background: rgba(4, 14, 24, 0.88) !important;
            border: 1px solid rgba(250, 204, 21, 0.35) !important;
            color: #64748b !important;
            width: 24px !important; height: 24px !important; padding: 0 !important;
            border-radius: 5px !important; font-size: 13px !important;
            display: inline-flex !important; align-items: center; justify-content: center;
            cursor: pointer; flex-shrink: 0; transition: transform 0.12s, color 0.12s;
        }
        .mvf-star:hover { transform: scale(1.12); color: #fde047 !important; border-color: #facc15 !important; }
        .mvf-star.is-on { color: #facc15 !important; border-color: #facc15 !important; background: rgba(66, 42, 6, 0.82) !important; }
        .mvf-card-star { position: absolute; top: 6px; right: 6px; z-index: 4; }
        .v53-char-card:has(.mvx-gear-btn) .mvf-card-star { right: 34px; }

        .mvf-multi-bar {
            display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
            padding: 8px 14px; margin-bottom: 6px;
            background: linear-gradient(90deg, rgba(6,24,42,0.95), rgba(3,12,22,0.95));
            border-bottom: 1px solid rgba(0, 229, 255, 0.3);
        }
        .mvf-search-section-title {
            font-family: 'Orbitron', sans-serif; font-size: 11px; font-weight: 700;
            color: #00e5ff; letter-spacing: 1px; text-transform: uppercase;
            margin: 10px 0 6px; padding-bottom: 4px; border-bottom: 1px solid rgba(0,229,255,0.22);
        }
    `;
    document.head.appendChild(st);

    // ------------------------------------------------------------------------
    // 1. ESTRELAS DE FAVORITO + ABA "⭐ FAVORITOS" + BUSCA INTELIGENTE (GM & JOGADOR)
    // ------------------------------------------------------------------------
    function renderFavoritesView($body, playerMode) {
        const d = getData();
        const favSet = new Set(getFavs());
        const facMap = new Map(d.factions.map(f => [norm(f.name), f]));

        const favFacs = d.factions.filter(f => favSet.has(`faction:${norm(f.name)}`) && (!playerMode || f.visibility !== "gm"));
        const favNpcs = d.npcs.filter(n => favSet.has(`npc:${norm(n.name)}`) && (!playerMode || n.visibility !== "gm"));
        const favPcs  = d.players.filter(p => favSet.has(`player:${norm(p.name)}`) && (!playerMode || p.visibleToPlayers !== false));

        const total = favFacs.length + favNpcs.length + favPcs.length;
        if (!total) {
            $body.html(`<div style="padding:28px; text-align:center; color:#64748b; font-size:13px;">Você ainda não favoritou nenhuma Facção, NPC ou Agente. Clique na estrela <strong>☆</strong> em qualquer card para fixá-lo aqui.</div>`);
            return;
        }

        $body.empty();

        const renderSection = (title, items, kind) => {
            if (!items.length) return;
            $body.append(`<div class="mvf-search-section-title">${title} (${items.length})</div>`);
            const $grid = $(`<div class="v53-char-grid"></div>`);
            items.forEach(item => {
                const av = getAvatar(item);
                const col = kind === "faction" ? (item.color || "#00e5ff")
                    : (kind === "player" ? (item.cardStyle?.borderColor || "#22c55e")
                    : (facMap.get(norm(item.factionName || ""))?.color || "#38bdf8"));
                const sub = kind === "faction" ? (item.locationName || "Facção")
                    : [item.factionName, item.locationName, item.title].filter(Boolean).join(" • ");
                const sum = (item.dragonSummary || item.desc || "").trim();

                const $c = $(`
                    <div class="v53-char-card" style="--c-col:${esc(col)};">
                        <div class="v53-avatar-lg">${av ? `<img src="${esc(av)}" loading="lazy" />` : `<span style="font-family:Orbitron,sans-serif; font-size:20px; color:${esc(col)};">${esc(item.name[0])}</span>`}</div>
                        <div style="min-width:0; flex:1; padding-right:24px;">
                            <div style="font-size:9.5px; color:${esc(col)}; font-weight:700; text-transform:uppercase;">${kind === "faction" ? "FACÇÃO" : (kind === "player" ? "AGENTE" : "INDIVÍDUO")}</div>
                            <div style="font-weight:700; font-size:13.5px; color:#fff; margin-top:2px;">${esc(item.name)}</div>
                            <div style="font-size:11px; color:#7dd3fc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(sub)}</div>
                            ${sum ? `<div class="v53-mini-desc">${esc(sum)}</div>` : ""}
                        </div>
                        <button type="button" class="mvf-star mvf-card-star is-on" title="Remover dos favoritos">★</button>
                    </div>
                `);
                $c.find(".mvf-card-star").on("click", async (e) => {
                    e.stopPropagation();
                    await toggleFav(kind, item.name);
                    renderFavoritesView($body, playerMode);
                    refreshFavCounters();
                });
                $c.on("click", (e) => {
                    if ($(e.target).closest("button").length) return;
                    window.MVDragonDB?.openProfile?.(item, kind, playerMode);
                });
                $grid.append($c);
            });
            $body.append($grid);
        };

        renderSection("🏛️ Facções Favoritas", favFacs, "faction");
        renderSection("👤 Indivíduos / NPCs Favoritos", favNpcs, "npc");
        renderSection("🎖️ Agentes Favoritos", favPcs, "player");
    }

    // Busca Inteligente Unificada: pesquisa por Nome, Facção, Grupo, Título e Local de uma só vez!
    function renderSmartSearchResults($body, rawQuery, playerMode) {
        const q = norm(rawQuery);
        const d = getData();
        const facMap = new Map(d.factions.map(f => [norm(f.name), f]));

        const matchFacs = d.factions.filter(f =>
            (!playerMode || f.visibility !== "gm") &&
            norm(`${f.name} ${f.leader || ""} ${f.locationName || ""} ${f.desc || ""}`).includes(q)
        );
        const matchNpcs = d.npcs.filter(n =>
            (!playerMode || n.visibility !== "gm") &&
            norm(`${n.name} ${n.title || ""} ${n.factionName || ""} ${n.groupName || ""} ${n.locationName || ""} ${n.dragonSummary || ""}`).includes(q)
        );
        const matchPcs = d.players.filter(p =>
            (!playerMode || p.visibleToPlayers !== false) &&
            norm(`${p.name} ${p.title || ""} ${p.factionName || ""} ${p.groupName || ""} ${p.locationName || ""}`).includes(q)
        );

        $body.empty();
        if (!matchFacs.length && !matchNpcs.length && !matchPcs.length) {
            $body.html(`<div style="padding:26px; text-align:center; color:#64748b;">Nenhum resultado encontrado para "<strong>${esc(rawQuery)}</strong>".</div>`);
            return;
        }

        const drawGroup = (label, list, kind) => {
            if (!list.length) return;
            $body.append(`<div class="mvf-search-section-title">${label} (${list.length})</div>`);
            const $grid = $(`<div class="v53-char-grid"></div>`);
            list.forEach(item => {
                const av = getAvatar(item);
                const col = kind === "faction" ? (item.color || "#00e5ff")
                    : (kind === "player" ? (item.cardStyle?.borderColor || "#22c55e")
                    : (facMap.get(norm(item.factionName || ""))?.color || "#38bdf8"));
                const on = isFav(kind, item.name);
                const $c = $(`
                    <div class="v53-char-card" style="--c-col:${esc(col)};">
                        <div class="v53-avatar-lg">${av ? `<img src="${esc(av)}" loading="lazy" />` : `<span style="font-family:Orbitron,sans-serif; font-size:20px; color:${esc(col)};">${esc(item.name[0])}</span>`}</div>
                        <div style="min-width:0; flex:1; padding-right:24px;">
                            <div style="font-size:9.5px; color:${esc(col)}; font-weight:700; text-transform:uppercase;">${esc(kind === "faction" ? "FACÇÃO" : (item.factionName || "INDEPENDENTE"))}</div>
                            <div style="font-weight:700; font-size:13.5px; color:#fff; margin-top:2px;">${esc(item.name)}</div>
                            <div style="font-size:11px; color:#7dd3fc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc([item.title, item.locationName].filter(Boolean).join(" • "))}</div>
                            ${(item.dragonSummary || item.desc) ? `<div class="v53-mini-desc">${esc(item.dragonSummary || item.desc)}</div>` : ""}
                        </div>
                        <button type="button" class="mvf-star mvf-card-star ${on ? "is-on" : ""}" title="Favoritar">${on ? "★" : "☆"}</button>
                    </div>
                `);
                $c.find(".mvf-card-star").on("click", async function (e) {
                    e.stopPropagation();
                    const added = await toggleFav(kind, item.name);
                    $(this).toggleClass("is-on", added).text(added ? "★" : "☆");
                    refreshFavCounters();
                });
                $c.on("click", (e) => {
                    if ($(e.target).closest("button").length) return;
                    window.MVDragonDB?.openProfile?.(item, kind, playerMode);
                });
                $grid.append($c);
            });
            $body.append($grid);
        };

        drawGroup("🏛️ Facções Encontradas", matchFacs, "faction");
        drawGroup("👤 Indivíduos / NPCs Encontrados", matchNpcs, "npc");
        drawGroup("🎖️ Agentes Encontrados", matchPcs, "player");
    }

    function refreshFavCounters() {
        const cnt = getFavs().length;
        $(".mvf-fav-tab-btn").text(`⭐ Favoritos (${cnt})`);
    }

    function decorateDatabaseWithFavorites($root, bodySelector, searchSelector, playerMode) {
        if (!$root.length || !$root.is(":visible")) return;

        // 1. Injeta aba "⭐ Favoritos" na barra de filtros
        const $pillRow = $root.find(".v53-pdb-topbar > div").first();
        if ($pillRow.length && !$pillRow.find(".mvf-fav-tab-btn").length) {
            const $favBtn = $(`<button type="button" class="v53-pill mvf-fav-tab-btn">⭐ Favoritos (${getFavs().length})</button>`);
            $favBtn.on("click", (e) => {
                e.stopPropagation();
                $pillRow.find(".v53-pill").removeClass("active");
                $favBtn.addClass("active");
                renderFavoritesView($root.find(bodySelector), playerMode);
            });
            $pillRow.prepend($favBtn);
        }

        // 2. Busca inteligente unificada ao digitar no campo de pesquisa
        const $qInput = $root.find(searchSelector);
        if ($qInput.length && !$qInput.data("mvfSmartBound")) {
            $qInput.data("mvfSmartBound", true);
            $qInput.attr("placeholder", "🔍 Busca inteligente: nome, facção, grupo ou local...");
            let qTimer = null;
            $qInput.off("input").on("input", function () {
                const val = $(this).val().trim();
                clearTimeout(qTimer);
                qTimer = setTimeout(() => {
                    if (val.length >= 2) {
                        renderSmartSearchResults($root.find(bodySelector), val, playerMode);
                    } else if (!val) {
                        $root.removeData("v53Sig").removeData("f531Sig");
                        const activePill = $pillRow.find(".v53-pill.active").not(".mvf-fav-tab-btn").first();
                        if (activePill.length) activePill.trigger("click");
                        else $pillRow.find(".v53-pill").not(".mvf-fav-tab-btn").first().trigger("click");
                    }
                }, 140);
            });
        }

        // 3. Injeta estrela ☆/★ em cada Facção
        $root.find(".v53-fac-block").each(function () {
            const $blk = $(this);
            if ($blk.find(".mvf-fac-star").length) return;
            const facName = $blk.find(".v53-fac-header div[style*='Orbitron']").first().text().trim();
            if (!facName || /Sinais Não Identificados|Independentes/i.test(facName)) return;
            const on = isFav("faction", facName);
            const $star = $(`<button type="button" class="mvf-star mvf-fac-star ${on ? "is-on" : ""}" title="Favoritar facção">${on ? "★" : "☆"}</button>`);
            $star.on("click", async (e) => {
                e.stopPropagation();
                const added = await toggleFav("faction", facName);
                $star.toggleClass("is-on", added).text(added ? "★" : "☆");
                refreshFavCounters();
            });
            $blk.find(".v53-fac-header > div").last().prepend($star);
        });

        // 4. Injeta estrela ☆/★ em cada Card de NPC ou Agente (não oculto)
        $root.find(".v53-char-card").each(function () {
            const $card = $(this);
            if ($card.hasClass("is-classified") || $card.find(".mvf-card-star").length) return;
            const isAgent = /AGENTE\s*\/\//i.test($card.text());
            const kind = isAgent ? "player" : "npc";
            const name = $card.find("div[style*='font-size:13.5px'], strong").first().text().trim();
            if (!name || name.startsWith("???")) return;
            const on = isFav(kind, name);
            const $star = $(`<button type="button" class="mvf-star mvf-card-star ${on ? "is-on" : ""}" title="Favoritar">${on ? "★" : "☆"}</button>`);
            $star.on("click", async (e) => {
                e.stopPropagation();
                const added = await toggleFav(kind, name);
                $star.toggleClass("is-on", added).text(added ? "★" : "☆");
                refreshFavCounters();
            });
            $card.append($star);
        });
    }

    // ------------------------------------------------------------------------
    // 2. MULTI-PERFIS PARA JOGADORES COM MAIS DE UMA FICHA NO FOUNDRY
    // ------------------------------------------------------------------------
    function injectMultiProfileSwitcher() {
        const $pane = $("#at31-pane-prof-profile");
        if (!$pane.length || !$pane.hasClass("active") || game.user?.isGM) return;

        // Lista todas as fichas que o jogador atual possui permissão de Dono (Owner)
        const ownedActors = game.actors.contents
            .filter(a => a.isOwner)
            .sort((a, b) => a.name.localeCompare(b.name));

        if (ownedActors.length <= 1) return; // Só aparece para quem tem múltiplas fichas!
        if ($pane.find("#mvf-multi-bar").length) return;

        const d = getData();
        const curCharId = game.user.character?.id || ownedActors[0].id;

        const $bar = $(`
            <div id="mvf-multi-bar" class="mvf-multi-bar">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span style="font-family:Orbitron,sans-serif; font-size:11px; color:#00e5ff; font-weight:700;">👤 MINHAS FICHAS (${ownedActors.length}):</span>
                    <select id="mvf-actor-sel" class="at31-field" style="width:auto; min-width:210px; padding:4px 8px; font-size:12px;">
                        ${ownedActors.map(a => `<option value="${a.id}" ${a.id === curCharId ? "selected" : ""}>${esc(a.name)}</option>`).join("")}
                    </select>
                    <button type="button" class="at31-btn active" id="mvf-open-sel" style="padding:4px 11px; font-size:11.5px;">Abrir Perfil</button>
                </div>
                <span style="font-size:11px; color:#94a3b8;">Alterne entre seus personagens para editar ou visualizar cada perfil.</span>
            </div>
        `);

        const openActorProfile = async (actorId) => {
            const actor = game.actors.get(actorId);
            if (!actor) return;

            // Tenta atualizar a ficha ativa do jogador se desejar manter sincronizado
            let pc = getData().players.find(p => p.actorId === actor.id || norm(p.name) === norm(actor.name));
            if (!pc) {
                // Cria o rascunho inicial na flag da própria ficha para o jogador já poder editar!
                pc = {
                    id: "pc-" + foundry.utils.randomID(6),
                    actorId: actor.id,
                    name: actor.name,
                    title: "",
                    factionName: "D.R.A.G.O.N.",
                    groupName: "",
                    locationName: "",
                    img: isCustomImg(actor.img) ? actor.img : "",
                    iconImg: isCustomImg(actor.prototypeToken?.texture?.src) ? actor.prototypeToken.texture.src : (isCustomImg(actor.img) ? actor.img : ""),
                    dragonSummary: "",
                    visibleToPlayers: true,
                    blueSheets: [],
                    missionHistory: [],
                    bonds: [],
                    playerNotes: [],
                    _updatedAt: Date.now()
                };
                await actor.setFlag(NS, "atlasProfile", pc).catch(() => {});
            }

            window.MVDragonDB?.openProfile?.(pc, "player", false);
        };

        $bar.find("#mvf-open-sel").on("click", () => openActorProfile($bar.find("#mvf-actor-sel").val()));
        $bar.find("#mvf-actor-sel").on("change", function () { openActorProfile($(this).val()); });

        $pane.prepend($bar);
    }

    // ------------------------------------------------------------------------
    // GATILHOS LEVES SOB DEMANDA
    // ------------------------------------------------------------------------
    let _mvfT = null;
    const runFavMulti = () => {
        if (!document.querySelector(".at31-shell")) return;
        clearTimeout(_mvfT);
        _mvfT = setTimeout(() => {
            decorateDatabaseWithFavorites($("#v53-pdb-root"), "#v53-pdb-body", "#v53-pdb-q", true);
            decorateDatabaseWithFavorites($("#f531-gm-db"), "#f531-gm-body", "#f531-gm-q", false);
            injectMultiProfileSwitcher();
        }, 120);
    };

    Hooks.on("renderDialog", runFavMulti);
    Hooks.on("updateSetting", (s) => { if (s?.key === `${NS}.${DATA_KEY}`) runFavMulti(); });
    $(document)
        .off("click.mvFavMulti")
        .on("click.mvFavMulti", ".at31-top-tab, .v53-pill, .v53-fac-header, #at31-preview", runFavMulti);

    if (game.ready && document.querySelector(".at31-shell")) setTimeout(runFavMulti, 200);
    console.log("Central MV | Favoritos, Busca Inteligente & Multi-Perfis ativos!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 06_central_favoritos_perfis.js:", err);
    }
}
