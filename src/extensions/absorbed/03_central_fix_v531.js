// Absorvido automaticamente de: Central MV — Fix v5.3.1 (id: jMwtPTwHqRenIZtO)
// Grupo: centralAtlas
export function initCentralFixV531() {
    try {
// ============================================================================
// CENTRAL MV — FIX v5.3.1 (TRAVA FÍSICA DE ZOOM 2D + GM EM BRASÕES UNIFICADO)
// Criar como NOVO SCRIPT separado no MV Script Hub (manter o v5.3 intacto!)
// ============================================================================
(() => {
    if (window._mvFix531Installed) return;
    window._mvFix531Installed = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";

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

    const saveData = async (d, explicitVis = false) => {
        if (!game.user?.isGM) return;
        if (explicitVis) window._mvV53ExplicitVis = true;
        try { await game.settings.set(NS, DATA_KEY, d); }
        finally { if (explicitVis) setTimeout(() => { window._mvV53ExplicitVis = false; }, 300); }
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

   // ------------------------------------------------------------------------
    // 1. TRAVA FÍSICA DE ZOOM 2D + BLOQUEIO DE CLICK PÓS-ARRASTE (FIM DO FLICK)
    // ------------------------------------------------------------------------
    const proto = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "transform")
        ? CSSStyleDeclaration.prototype
        : (window.CSS2Properties?.prototype || null);
    const tfDesc = proto ? Object.getOwnPropertyDescriptor(proto, "transform") : null;

    let activeStage = null;
    let lockedScale = null;
    let lockedTransform = "";
    let zoomIntentUntil = 0;
    let isDraggingMap = false;
    let dragStart = null;
    let suppressMapClickUntil = 0;

    const parseScale = (tf = "") => {
        const m = String(tf).match(/scale\(\s*([0-9.]+)\s*\)/i);
        return m ? parseFloat(m[1]) : null;
    };

    const syncZoomLabel = (z) => {
        const lbl = document.getElementById("t31-zval");
        if (lbl && z) lbl.textContent = `${Math.round(z * 100)}%`;
    };

    if (tfDesc?.set && tfDesc?.get && !window._mvTfLockBound) {
        window._mvTfLockBound = true;
        Object.defineProperty(proto, "transform", {
            configurable: true,
            enumerable: tfDesc.enumerable,
            get() { return tfDesc.get.call(this); },
            set(val) {
                if (typeof val === "string" && val.includes("scale(")) {
                    const vp = document.getElementById("at31-viewport");
                    if (vp) {
                        if (!activeStage || !activeStage.isConnected) {
                            activeStage = vp.querySelector(".at31-stage");
                        }
                        if (activeStage && activeStage.style === this) {
                            const incoming = parseScale(val);
                            const now = Date.now();

                            if (now <= zoomIntentUntil || lockedScale === null) {
                                if (incoming !== null) {
                                    lockedScale = incoming;
                                    lockedTransform = val;
                                }
                                return tfDesc.set.call(this, val);
                            }

                            if (isDraggingMap) {
                                if (incoming !== null && Math.abs(incoming - lockedScale) > 0.01) {
                                    val = val.replace(/scale\(\s*[0-9.]+\s*\)/i, `scale(${lockedScale})`);
                                    syncZoomLabel(lockedScale);
                                }
                                lockedTransform = val;
                                return tfDesc.set.call(this, val);
                            }

                            if (incoming !== null && Math.abs(incoming - lockedScale) > 0.02) {
                                syncZoomLabel(lockedScale);
                                return tfDesc.set.call(this, lockedTransform || val.replace(/scale\(\s*[0-9.]+\s*\)/i, `scale(${lockedScale})`));
                            }

                            lockedTransform = val;
                        }
                    }
                }
                return tfDesc.set.call(this, val);
            }
        });
    }

    document.addEventListener("wheel", (e) => {
        if (e.target?.closest?.("#at31-viewport")) zoomIntentUntil = Date.now() + 260;
    }, { capture: true, passive: true });

    document.addEventListener("mousedown", (e) => {
        const vp = e.target?.closest?.("#at31-viewport");
        if (!vp || e.button !== 0 || e.target.closest("button, .at31-sel-dock")) return;
        dragStart = { x: e.clientX, y: e.clientY, moved: false };
        if (!e.target.closest(".at31-pin, .at31-ev-pin, .at31-vertex, .at31-midpoint")) {
            isDraggingMap = true;
        }
    }, true);

    window.addEventListener("mousemove", (e) => {
        if (!dragStart) return;
        if (!dragStart.moved && Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 5) {
            dragStart.moved = true;
        }
    }, { capture: true, passive: true });

    window.addEventListener("mouseup", () => {
        if (dragStart?.moved) {
            // Bloqueia o click fantasma disparado ao soltar o arraste (evita render2D()!)
            suppressMapClickUntil = Date.now() + 260;
        }
        dragStart = null;
        isDraggingMap = false;
    }, true);

    document.addEventListener("click", (e) => {
        const t = e.target;
        // Se acabou de soltar um arraste dentro do mapa 2D, cancela o click fantasma antes de chegar no polígono
        if (Date.now() <= suppressMapClickUntil && t?.closest?.("#at31-viewport") && !t.closest("button, .at31-sel-dock")) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            suppressMapClickUntil = 0;
            return;
        }
        if (t?.closest?.("#t31-zin, #t31-zout, #dk31-foc, #at32-search-go")) {
            zoomIntentUntil = Date.now() + 380;
        } else if (t?.closest?.("#t31-center, #at31-m2d, #at31-m3d")) {
            lockedScale = null;
            lockedTransform = "";
            activeStage = null;
            zoomIntentUntil = Date.now() + 450;
        }
    }, true);

    const disarmV53ZoomGuard = () => {
        const vp = document.getElementById("at31-viewport");
        if (vp && !vp.dataset.v53ZoomGuarded) vp.dataset.v53ZoomGuarded = "1";
        const dock = document.getElementById("at31-sel-dock");
        if (dock) {
            const seen = new Set();
            dock.querySelectorAll("button").forEach(btn => {
                const m = (btn.textContent || "").match(/X-\d+-\d+/);
                if (!m) return;
                if (seen.has(m[0])) btn.remove(); else seen.add(m[0]);
            });
        }
    };
    // ------------------------------------------------------------------------
    // 2. GM "FACÇÕES & NPCS" UNIFICADO (MESMO VISUAL EM BRASÕES DO JOGADOR!)
    // ------------------------------------------------------------------------
    if (!document.getElementById("mv-fix531-css")) {
        const st = document.createElement("style");
        st.id = "mv-fix531-css";
        st.textContent = `
            .f531-hide-split { display: none !important; }
            #f531-gm-db {
                width: 100%; flex: 1 1 auto; min-height: 0; overflow-y: auto;
                padding: 10px 14px; box-sizing: border-box;
                display: flex; flex-direction: column; gap: 12px;
            }
            .f531-gm-hidden { border-style: dashed !important; opacity: 0.82; }
            .f531-card-actions {
                display: flex; gap: 4px; align-items: center; margin-top: 6px;
            }
        `;
        document.head.appendChild(st);
    }

    let gmUseCrestView = true;
    let gmTab = "factions";   // "factions" | "locations" | "agents"
    let gmVis = "all";        // "all" | "public" | "gm"
    let gmQuery = "";
    let gmRev = 0;
    const gmOpen = new Set();

    function renderGmCrestDatabase(force = false) {
        if (!game.user?.isGM || isPlayerView()) {
            $("#f531-gm-db").hide();
            $(".f531-hide-split").removeClass("f531-hide-split");
            return;
        }

        const $shell = $(".at31-shell");
        if (!$shell.length) return;
        const $list = $shell.find("#f35-list");
        if (!$list.length) return;

        const $split = $list.parent();
        const $pane = $split.parent();
        if (!$pane.is(":visible")) return;

        // Botão na barra superior do GM para alternar entre Grade Brasões (unificada) e Lista Clássica
        if (!$shell.find("#f531-mode-tog").length) {
            const $refBtn = $shell.find("#v53-bulk-vis, #f37-folder-imp, #f35-t-f").first();
            if ($refBtn.length) {
                const $tog = $(`<button type="button" class="at31-btn active" id="f531-mode-tog" title="Alternar entre Grade de Brasões (igual Jogador) e Lista Clássica">🏛️ Grade Brasões</button>`);
                $tog.on("click", () => {
                    gmUseCrestView = !gmUseCrestView;
                    $tog.toggleClass("active", gmUseCrestView).text(gmUseCrestView ? "🏛️ Grade Brasões" : "📋 Lista Clássica");
                    renderGmCrestDatabase(true);
                });
                $refBtn.after($tog);
            }
        }

        if (!gmUseCrestView) {
            $split.removeClass("f531-hide-split");
            $pane.find("#f531-gm-db").hide();
            return;
        }

        $split.addClass("f531-hide-split");

        let $root = $pane.find("#f531-gm-db");
        const sig = `${gmTab}|${gmVis}|${gmQuery}|${gmRev}`;
        if ($root.length && !force && $root.data("f531Sig") === sig) {
            $root.show();
            return;
        }

        if (!$root.length) {
            $root = $(`<div id="f531-gm-db"></div>`);
            $split.after($root);
        }
        $root.show().data("f531Sig", sig);

        const d = getData();
        const q = norm(gmQuery);
        const facByName = new Map(d.factions.map(f => [norm(f.name), f]));
        const locByName = new Map(d.items.map(i => [norm(i.name), i]));

        $root.html(`
            <div class="v53-pdb-topbar">
                <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                    <button type="button" class="v53-pill ${gmTab==="factions"?"active":""}" data-gt="factions">🏛️ Facções & Membros</button>
                    <button type="button" class="v53-pill ${gmTab==="locations"?"active":""}" data-gt="locations">🗺️ Por Local</button>
                    <button type="button" class="v53-pill ${gmTab==="agents"?"active":""}" data-gt="agents">👤 Agentes (${d.players.length})</button>
                    <span style="width:1px; height:16px; background:rgba(0,229,255,0.28); margin:0 2px;"></span>
                    <button type="button" class="v53-pill ${gmVis==="all"?"active":""}" data-gv="all">Todos</button>
                    <button type="button" class="v53-pill ${gmVis==="public"?"active":""}" data-gv="public" title="Somente visíveis aos jogadores">👁️ Visíveis</button>
                    <button type="button" class="v53-pill ${gmVis==="gm"?"active":""}" data-gv="gm" title="Somente ocultos (silhueta)">🔒 Ocultos</button>
                </div>
                <input type="text" id="f531-gm-q" class="at31-field" value="${esc(gmQuery)}" placeholder="🔍 Pesquisar facção, NPC, título ou local..." style="max-width:340px; padding:6px 10px; font-size:12.5px;" />
            </div>
            <div id="f531-gm-body" style="width:100%;"></div>
        `);

        $root.find("[data-gt]").on("click", function () { gmTab = $(this).data("gt"); renderGmCrestDatabase(true); });
        $root.find("[data-gv]").on("click", function () { gmVis = $(this).data("gv"); renderGmCrestDatabase(true); });
        $root.find("#f531-gm-q").on("input", function () {
            gmQuery = $(this).val();
            renderGmCrestDatabase(true);
            const inp = $root.find("#f531-gm-q")[0];
            if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        });

        const $body = $root.find("#f531-gm-body");

        const passVis = (isHidden) => gmVis === "all" || (gmVis === "gm" ? isHidden : !isHidden);

        const makeGmCharCard = (npc, facColor) => {
            const isHidden = npc.visibility === "gm";
            const rawImg = getAvatar(npc);
            const col = facColor || "#00e5ff";
            const avatar = rawImg
                ? `<img src="${esc(rawImg)}" loading="lazy" decoding="async" />`
                : `<i class="fas fa-user" style="font-size:24px; color:${esc(col)};"></i>`;
            const miniSum = (npc.dragonSummary || npc.desc || "").trim();

            const $c = $(`
                <div class="v53-char-card ${isHidden ? "f531-gm-hidden" : ""}" style="--c-col:${esc(col)};">
                    <div class="v53-avatar-lg">${avatar}</div>
                    <div style="min-width:0; flex:1;">
                        <div style="display:flex; justify-content:space-between; gap:4px; align-items:center;">
                            <span style="font-size:9.5px; color:${esc(col)}; text-transform:uppercase; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${esc(npc.groupName || npc.factionName || "Independente")}
                            </span>
                            ${npc.status ? `<span class="v53-badge">${esc(npc.status)}</span>` : ""}
                        </div>
                        <div style="font-weight:700; font-size:13.5px; color:#fff; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${esc(npc.name)}
                        </div>
                        <div style="font-size:11px; color:#7dd3fc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${esc([npc.title, npc.locationName].filter(Boolean).join(" • "))}
                        </div>
                        ${miniSum ? `<div class="v53-mini-desc">${esc(miniSum)}</div>` : ""}
                        <div class="f531-card-actions">
                            <button type="button" class="at31-btn v53-vis-btn f531-npc-vis ${isHidden ? "is-hidden" : "is-public"}" style="margin-left:0 !important;">
                                ${isHidden ? "🔒 Oculto" : "👁️ Visível"}
                            </button>
                            <button type="button" class="at31-btn danger f531-npc-del" style="padding:1px 6px !important; font-size:10.5px !important;" title="Excluir NPC (Shift+Clique sem confirmação)">✕</button>
                        </div>
                    </div>
                </div>
            `);

            $c.on("click", (e) => {
                if ($(e.target).closest("button").length) return;
                window.MVDragonDB?.openProfile(npc, "npc", false);
            });

            $c.find(".f531-npc-vis").on("click", async function (e) {
                e.stopPropagation();
                const fresh = getData();
                const target = fresh.npcs.find(n => norm(n.name) === norm(npc.name));
                if (!target) return;
                target.visibility = target.visibility === "gm" ? "public" : "gm";
                const nowH = target.visibility === "gm";
                await saveData(fresh, true);
                $(this).toggleClass("is-hidden", nowH).toggleClass("is-public", !nowH).text(nowH ? "🔒 Oculto" : "👁️ Visível");
                $c.toggleClass("f531-gm-hidden", nowH);
                ui.notifications.info(`"${target.name}" → ${nowH ? "🔒 OCULTO (Silhueta)" : "👁️ VISÍVEL"}`);
            });

            $c.find(".f531-npc-del").on("click", async (e) => {
                e.stopPropagation();
                if (!e.shiftKey && !confirm(`Excluir "${npc.name}" da Database?`)) return;
                const fresh = getData();
                fresh.npcs = fresh.npcs.filter(n => norm(n.name) !== norm(npc.name));
                await saveData(fresh, true);
                gmRev++;
                renderGmCrestDatabase(true);
            });

            return $c;
        };

        // ABA AGENTES (GM)
        if (gmTab === "agents") {
            const $grid = $(`<div class="v53-char-grid"></div>`);
            d.players
                .filter(p => passVis(p.visibleToPlayers === false))
                .filter(p => !q || norm(`${p.name} ${p.factionName || ""} ${p.locationName || ""}`).includes(q))
                .forEach(p => {
                    const isHidden = p.visibleToPlayers === false;
                    const rawImg = getAvatar(p);
                    const $c = $(`
                        <div class="v53-char-card ${isHidden ? "f531-gm-hidden" : ""}" style="--c-col:#22c55e;">
                            <div class="v53-avatar-lg">${rawImg ? `<img src="${esc(rawImg)}" loading="lazy" />` : `<i class="fas fa-id-badge" style="font-size:24px; color:#22c55e;"></i>`}</div>
                            <div style="min-width:0; flex:1;">
                                <div style="font-size:10px; color:#4ade80; font-weight:700;">AGENTE // ${esc(p.factionName || "D.R.A.G.O.N.")}</div>
                                <div style="font-weight:700; font-size:13.5px; color:#fff; margin-top:2px;">${esc(p.name)}</div>
                                <div style="font-size:11px; color:#94a3b8;">${esc([p.title, p.locationName].filter(Boolean).join(" • "))}</div>
                                <div class="f531-card-actions">
                                    <button type="button" class="at31-btn v53-vis-btn f531-pc-vis ${isHidden ? "is-hidden" : "is-public"}" style="margin-left:0 !important;">
                                        ${isHidden ? "🔒 Oculto" : "👁️ Visível"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    `);
                    $c.on("click", (e) => {
                        if ($(e.target).closest("button").length) return;
                        window.MVDragonDB?.openProfile(p, "player", false);
                    });
                    $c.find(".f531-pc-vis").on("click", async function (e) {
                        e.stopPropagation();
                        const fresh = getData();
                        const target = fresh.players.find(x => norm(x.name) === norm(p.name));
                        if (!target) return;
                        target.visibleToPlayers = target.visibleToPlayers === false;
                        const nowH = target.visibleToPlayers === false;
                        await saveData(fresh, true);
                        $(this).toggleClass("is-hidden", nowH).toggleClass("is-public", !nowH).text(nowH ? "🔒 Oculto" : "👁️ Visível");
                        $c.toggleClass("f531-gm-hidden", nowH);
                    });
                    $grid.append($c);
                });
            $body.append($grid);
            return;
        }

        // ABA FACÇÕES & MEMBROS (GM)
        if (gmTab === "factions") {
            const buckets = new Map();
            d.factions.forEach(f => {
                buckets.set(norm(f.name), {
                    key: norm(f.name), name: f.name, facObj: f, color: f.color || "#00e5ff",
                    crestImg: getAvatar(f), loc: f.locationName || "Global", leader: f.leader || "", desc: f.desc || "", members: []
                });
            });
            d.npcs.forEach(n => {
                const fNorm = norm(n.factionName || "");
                const key = fNorm || "__ind__";
                if (!buckets.has(key)) {
                    buckets.set(key, {
                        key, name: (n.factionName || "").trim() || "Independentes / Sem Facção",
                        facObj: null, color: "#38bdf8", crestImg: "", loc: n.locationName || "Diversos", leader: "", desc: "", members: []
                    });
                }
                buckets.get(key).members.push(n);
            });

            const $grid = $(`<div class="v53-crest-grid"></div>`);
            const list = [...buckets.values()].sort((a, b) => a.name.localeCompare(b.name));
            let shown = 0;

            list.forEach(b => {
                const visMembers = b.members.filter(m => passVis(m.visibility === "gm"));
                const facMatches = !q || norm(`${b.name} ${b.loc} ${b.desc}`).includes(q);
                const matchingMembers = q
                    ? visMembers.filter(m => norm(`${m.name} ${m.title || ""} ${m.groupName || ""} ${m.locationName || ""}`).includes(q))
                    : visMembers;

                if (gmVis !== "all" && !visMembers.length && (!b.facObj || !passVis(b.facObj.visibility === "gm"))) return;
                if (q && !facMatches && !matchingMembers.length) return;
                shown++;

                const displayMembers = (q && !facMatches) ? matchingMembers : visMembers;
                const knownCnt = b.members.filter(x => x.visibility !== "gm").length;
                const unkCnt = b.members.length - knownCnt;
                const facHidden = b.facObj?.visibility === "gm";
                const allMemHidden = b.members.length > 0 && unkCnt === b.members.length;
                const isOpen = (Boolean(q) && matchingMembers.length > 0) || gmOpen.has(b.key);
                const crestHtml = b.crestImg ? `<img src="${esc(b.crestImg)}" loading="lazy" />` : esc(b.name.charAt(0).toUpperCase());

                const $block = $(`
                    <div class="v53-fac-block ${isOpen ? "is-open" : ""} ${facHidden ? "f531-gm-hidden" : ""}" style="--f-col:${esc(b.color)};">
                        <div class="v53-fac-header">
                            <div class="v53-crest ${b.facObj ? "has-dossier" : ""}" title="${b.facObj ? "Clique no brasão para abrir/editar o Dossiê da Facção" : ""}">
                                ${crestHtml}
                                ${b.facObj ? `<div class="v53-crest-overlay"><i class="fas fa-book-open" style="font-size:15px; color:${esc(b.color)};"></i><span>DOSSIÊ</span></div>` : ""}
                            </div>
                            <div style="flex:1; min-width:0;">
                                <div style="font-size:10px; color:${esc(b.color)}; font-weight:700; text-transform:uppercase;">
                                    ${b.facObj ? "FACÇÃO" : "GRUPO"} • ${esc(b.loc)}${b.leader ? ` • Líder: ${esc(b.leader)}` : ""}
                                </div>
                                <div style="font-family:'Orbitron',sans-serif; font-size:14px; font-weight:700; color:#fff; margin-top:2px;">${esc(b.name)}</div>
                                ${b.desc ? `<div class="v53-mini-desc">${esc(b.desc)}</div>` : ""}
                                <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center; margin-top:4px;">
                                    <span class="v53-count">${knownCnt} visível(is)</span>
                                    ${unkCnt ? `<span class="v53-count" style="background:rgba(245,158,11,0.18); color:#fde68a;">🔒 ${unkCnt} oculto(s)</span>` : ""}
                                </div>
                            </div>
                            <div style="display:flex; flex-direction:column; gap:5px; align-items:flex-end; flex-shrink:0;">
                                <div style="display:flex; gap:4px; align-items:center;">
                                    ${b.facObj ? `<button type="button" class="at31-btn v53-vis-btn f531-fac-vis ${facHidden ? "is-hidden" : "is-public"}" title="Visibilidade da Facção">${facHidden ? "🔒" : "👁️"}</button>` : ""}
                                    ${b.members.length ? `<button type="button" class="at31-btn v53-vis-btn f531-all-mem-vis ${allMemHidden ? "is-hidden" : "is-public"}" title="${allMemHidden ? "Revelar todos os membros desta facção" : "Ocultar todos os membros desta facção"}">${allMemHidden ? "🔓 Todos" : "🔒 Todos"}</button>` : ""}
                                    ${b.facObj ? `<button type="button" class="at31-btn f531-open-fac" style="padding:3px 9px; font-size:11px;">📖 Dossiê</button>` : ""}
                                </div>
                                <span class="v53-arrow" style="font-size:11px; color:#7dd3fc;">${isOpen ? "▲ Recolher" : "▼ Expandir"}</span>
                            </div>
                        </div>
                        <div class="v53-fac-members"></div>
                    </div>
                `);

                const $memBox = $block.find(".v53-fac-members");
                const populate = () => {
                    if ($memBox.data("f531Loaded")) return;
                    $memBox.data("f531Loaded", true);
                    if (!displayMembers.length) {
                        $memBox.html(`<div style="font-size:12px; color:#64748b; padding:6px;">Nenhum membro neste filtro.</div>`);
                        return;
                    }
                    const $cg = $(`<div class="v53-char-grid"></div>`);
                    displayMembers.forEach(m => $cg.append(makeGmCharCard(m, b.color)));
                    $memBox.append($cg);
                };
                if (isOpen) populate();

                if (b.facObj) {
                    $block.find(".v53-crest, .f531-open-fac").on("click dblclick", (e) => {
                        e.stopPropagation();
                        window.MVDragonDB?.openProfile(b.facObj, "faction", false);
                    });
                    $block.find(".f531-fac-vis").on("click", async function (e) {
                        e.stopPropagation();
                        const fresh = getData();
                        const f = fresh.factions.find(x => norm(x.name) === norm(b.name));
                        if (!f) return;
                        f.visibility = f.visibility === "gm" ? "public" : "gm";
                        const nowH = f.visibility === "gm";
                        await saveData(fresh, true);
                        $(this).toggleClass("is-hidden", nowH).toggleClass("is-public", !nowH).text(nowH ? "🔒" : "👁️");
                        $block.toggleClass("f531-gm-hidden", nowH);
                        ui.notifications.info(`Facção "${f.name}" → ${nowH ? "🔒 OCULTA" : "👁️ VISÍVEL"}`);
                    });
                }

                $block.find(".f531-all-mem-vis").on("click", async (e) => {
                    e.stopPropagation();
                    const fresh = getData();
                    const targetVis = allMemHidden ? "public" : "gm";
                    const names = new Set(b.members.map(m => norm(m.name)));
                    fresh.npcs.forEach(n => { if (names.has(norm(n.name))) n.visibility = targetVis; });
                    await saveData(fresh, true);
                    ui.notifications.info(`Membros de "${b.name}" → ${targetVis === "gm" ? "🔒 Todos Ocultos" : "👁️ Todos Visíveis"}!`);
                    gmRev++;
                    renderGmCrestDatabase(true);
                });

                $block.find(".v53-fac-header").on("click", (e) => {
                    if ($(e.target).closest(".v53-crest.has-dossier, button").length) return;
                    const openNow = !$block.hasClass("is-open");
                    $block.toggleClass("is-open", openNow);
                    $block.find(".v53-arrow").text(openNow ? "▲ Recolher" : "▼ Expandir");
                    if (openNow) { gmOpen.add(b.key); populate(); }
                    else gmOpen.delete(b.key);
                });

                $grid.append($block);
            });

            if (!shown) $body.html(`<div style="padding:24px; text-align:center; color:#64748b;">Nenhum registro encontrado.</div>`);
            else $body.append($grid);
            return;
        }

        // ABA POR LOCAL (GM)
        const locBuckets = new Map();
        d.npcs.forEach(n => {
            if (!passVis(n.visibility === "gm")) return;
            if (q && !norm(`${n.name} ${n.locationName || ""} ${n.factionName || ""} ${n.title || ""}`).includes(q)) return;
            const loc = (n.locationName || "").trim() || "Localização Desconhecida";
            if (!locBuckets.has(loc)) locBuckets.set(loc, []);
            locBuckets.get(loc).push(n);
        });

        const $grid = $(`<div class="v53-crest-grid"></div>`);
        [...locBuckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).forEach(([locName, items]) => {
            const fKey = `gm-loc:${locName}`;
            const locObj = locByName.get(norm(locName));
            const isOpen = Boolean(q) || gmOpen.has(fKey);
            const knownCnt = items.filter(x => x.visibility !== "gm").length;
            const unkCnt = items.length - knownCnt;
            const locThumb = locObj?.bannerImg || "";

            const $block = $(`
                <div class="v53-fac-block ${isOpen ? "is-open" : ""}" style="--f-col:#38bdf8;">
                    <div class="v53-fac-header">
                        <div class="v53-crest">${locThumb ? `<img src="${esc(locThumb)}" loading="lazy" />` : `<i class="fas fa-map-marked-alt" style="font-size:24px;"></i>`}</div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:10px; color:#38bdf8; font-weight:700; text-transform:uppercase;">
                                REGIÃO${locObj?.danger ? ` • ⚠ ${esc(locObj.danger)}` : ""}
                            </div>
                            <div style="font-family:'Orbitron',sans-serif; font-size:14px; font-weight:700; color:#fff; margin-top:2px;">${esc(locName)}</div>
                            ${locObj?.publicDesc ? `<div class="v53-mini-desc">${esc(locObj.publicDesc)}</div>` : ""}
                            <div style="display:flex; gap:5px; margin-top:4px;">
                                <span class="v53-count">${knownCnt} visível(is)</span>
                                ${unkCnt ? `<span class="v53-count" style="background:rgba(245,158,11,0.18); color:#fde68a;">🔒 ${unkCnt} oculto(s)</span>` : ""}
                            </div>
                        </div>
                        <span class="v53-arrow" style="font-size:11px; color:#7dd3fc;">${isOpen ? "▲ Recolher" : "▼ Expandir"}</span>
                    </div>
                    <div class="v53-fac-members"></div>
                </div>
            `);

            const $memBox = $block.find(".v53-fac-members");
            const populate = () => {
                if ($memBox.data("f531Loaded")) return;
                $memBox.data("f531Loaded", true);
                const $cg = $(`<div class="v53-char-grid"></div>`);
                items.forEach(m => $cg.append(makeGmCharCard(m, facByName.get(norm(m.factionName || ""))?.color || "#38bdf8")));
                $memBox.append($cg);
            };
            if (isOpen) populate();

            $block.find(".v53-fac-header").on("click", () => {
                const openNow = !$block.hasClass("is-open");
                $block.toggleClass("is-open", openNow);
                $block.find(".v53-arrow").text(openNow ? "▲ Recolher" : "▼ Expandir");
                if (openNow) { gmOpen.add(fKey); populate(); }
                else gmOpen.delete(fKey);
            });
            $grid.append($block);
        });
        $body.append($grid);
    }

    // ------------------------------------------------------------------------
    // 3. GATILHOS LEVES (DESARMA O ZOOM GUARD DO v5.3 EM 0ms + RENDER GM)
    // ------------------------------------------------------------------------
    Hooks.on("renderDialog", () => {
        disarmV53ZoomGuard();
        setTimeout(() => { disarmV53ZoomGuard(); renderGmCrestDatabase(false); }, 90);
    });

    Hooks.on("updateSetting", (s) => {
        if (s?.key === `${NS}.${DATA_KEY}`) {
            gmRev++;
            setTimeout(() => renderGmCrestDatabase(false), 80);
        }
    });

    $(document)
        .off("click.mvF531")
        .on("click.mvF531", ".at31-top-tab, #at31-preview, #f35-t-n, #f35-t-f", () => {
            setTimeout(() => { disarmV53ZoomGuard(); renderGmCrestDatabase(false); }, 80);
        });

    if (game.ready && document.querySelector(".at31-shell")) {
        disarmV53ZoomGuard();
        setTimeout(() => renderGmCrestDatabase(false), 120);
    }

    console.log("Central MV | Fix v5.3.1 (Trava Física Zoom 2D + GM Brasões Unificado) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 03_central_fix_v531.js:", err);
    }
}
