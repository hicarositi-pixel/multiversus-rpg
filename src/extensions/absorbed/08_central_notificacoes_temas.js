// Absorvido automaticamente de: Central MV — Notificações, Backup & Importador de Temas (id: 1FZ9L4SeJ1lStUTb)
// Grupo: centralAtlas
export function initCentralNotificacoesTemas() {
    try {
// ============================================================================
// CENTRAL MV — CENTRAL DE NOTIFICAÇÕES (🔔), FILTRO NÃO LIDOS, BACKUP RÁPIDO
// & IMPORTADOR + MOTOR DE TEMAS EM LOTE (FACÇÕES, FICHAS & LOCAIS)
// Criar como NOVO SCRIPT no MV Script Hub (ativar para todos os usuários)
// ============================================================================
(() => {
    if (window._mvNotifThemeHubInstalled) return;
    window._mvNotifThemeHubInstalled = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";
    const FLAG_WATCH = "mvWatchedLocs";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    const getData = () => {
        const d = foundry.utils.deepClone(game.settings.get(NS, DATA_KEY) || {});
        if (!Array.isArray(d.npcs)) d.npcs = [];
        if (!Array.isArray(d.factions)) d.factions = [];
        if (!Array.isArray(d.players)) d.players = [];
        if (!Array.isArray(d.items)) d.items = [];
        if (!d.themes) d.themes = {};
        return d;
    };

    const saveData = async (d) => {
        if (!game.user?.isGM) return;
        await game.settings.set(NS, DATA_KEY, d);
    };

    const getWatchedLocs = () => foundry.utils.deepClone(game.user?.getFlag?.(NS, FLAG_WATCH) || {});
    const setWatchedLocs = async (map) => game.user?.setFlag?.(NS, FLAG_WATCH, map);

    // ------------------------------------------------------------------------
    // CSS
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
            /* Trava a coluna de botões do GM na mesma largura da visão do Jogador */
            #f531-gm-db .v53-fac-header > div:last-child {
                width: 98px;
                flex-shrink: 0;
            }
            #f531-gm-db .v53-fac-header > div:last-child > div {
                flex-wrap: wrap !important;
                justify-content: flex-end !important;
                width: 100%;
                gap: 4px !important;
            }
            #f531-gm-db .f531-open-fac {
                order: -1;
                width: 100% !important;
                text-align: center;
            }
            #f531-gm-db .f531-fac-vis,
            #f531-gm-db .f531-all-mem-vis {
                margin-left: 0 !important;
                padding: 2px 5px !important;
                font-size: 10px !important;
            }
        `;
        document.head.appendChild(st);
    }
    // ------------------------------------------------------------------------
    // 1. CENTRAL DE NOTIFICAÇÕES (🔔) + BACKUP RÁPIDO (💾) NO TOPO DA CENTRAL
    // ------------------------------------------------------------------------
    function getWatchedStatusList() {
        const d = getData();
        const watched = getWatchedLocs();
        const list = [];
        for (const [locId, lastSeenTs] of Object.entries(watched)) {
            const loc = d.items.find(i => i.id === locId);
            if (!loc) continue;
            const actTs = Number(loc.lastActivityAt) || 0;
            const hasNew = actTs > Number(lastSeenTs || 0);
            const latestRep = (loc.reports || []).slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
            list.push({
                loc,
                hasNew,
                actTs,
                lastLabel: loc.lastActivityLabel || latestRep?.updatedLabel || latestRep?.date || "Sem atividade recente",
                latestTitle: latestRep?.title || "",
                color: d.themes[loc.themeId]?.primary || "#00e5ff"
            });
        }
        return list.sort((a, b) => (b.hasNew ? 1 : 0) - (a.hasNew ? 1 : 0) || b.actTs - a.actTs);
    }

    function openNotificationsModal() {
        const dlg = new Dialog({
            title: "🔔 Central de Notificações — Locais Seguidos",
            content: `<div class="drg-hud" id="mv7-notif-root" style="padding:14px; display:flex; flex-direction:column; gap:10px; max-height:70vh; overflow-y:auto;"></div>`,
            buttons: {},
            render: (h) => {
                const root = h.find("#mv7-notif-root");
                const draw = () => {
                    const items = getWatchedStatusList();
                    const unreadCnt = items.filter(x => x.hasNew).length;

                    root.html(`
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; border-bottom:1px solid rgba(0,229,255,0.25); padding-bottom:8px;">
                            <span style="font-size:12px; color:#94a3b8;">
                                Acompanhando <strong>${items.length}</strong> local(is) • <strong style="color:${unreadCnt ? "#facc15" : "#4ade80"};">${unreadCnt} novidade(s)</strong>
                            </span>
                            ${unreadCnt ? `<button type="button" class="at31-btn green" id="mv7-mark-all" style="padding:3px 9px; font-size:11px;">✓ Marcar tudo como lido</button>` : ""}
                        </div>
                        <div id="mv7-notif-list" style="display:flex; flex-direction:column; gap:7px;"></div>
                    `);

                    const $list = root.find("#mv7-notif-list");
                    if (!items.length) {
                        $list.html(`<div style="padding:22px; text-align:center; color:#64748b; font-size:12.5px;">Você ainda não segue nenhum local.<br>Abra o Dossiê de qualquer região no mapa e clique em <strong>🔕 Seguir Local</strong>.</div>`);
                    } else {
                        items.forEach(item => {
                            const $row = $(`
                                <div class="mv7-notif-row ${item.hasNew ? "is-unread" : ""}" style="--n-col:${esc(item.color)};">
                                    <div style="min-width:0; flex:1;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <strong style="color:#fff; font-size:13px;">${esc(item.loc.name)}</strong>
                                            ${item.hasNew ? `<span class="mv6-new-pill">● NOVO</span>` : `<span style="font-size:10px; color:#4ade80;">✓ Em dia</span>`}
                                        </div>
                                        <div style="font-size:11px; color:#94a3b8; margin-top:2px;">
                                            🕒 ${esc(item.lastLabel)}${item.latestTitle ? ` • Último: <strong style="color:#cbd5e1;">${esc(item.latestTitle)}</strong>` : ""}
                                        </div>
                                    </div>
                                    <div style="display:flex; gap:5px; flex-shrink:0;">
                                        <button type="button" class="at31-btn active mv7-open-loc" style="padding:4px 9px; font-size:11px;">Abrir Local</button>
                                        <button type="button" class="at31-btn danger mv7-unwatch" style="padding:4px 7px; font-size:11px;" title="Deixar de seguir">✕</button>
                                    </div>
                                </div>
                            `);
                            $row.find(".mv7-open-loc").on("click", async () => {
                                const w = getWatchedLocs();
                                w[item.loc.id] = Date.now();
                                await setWatchedLocs(w);
                                updateBellBadge();
                                dlg.close();
                                // Abre o dossiê do local pela árvore do mapa
                                $(`.at31-top-tab[data-tab="atlas"]`).trigger("click");
                                setTimeout(() => {
                                    const row = $(`.at31-tree-row`).filter((_, el) => norm($(el).text()).includes(norm(item.loc.name))).first();
                                    if (row.length) row.trigger("dblclick");
                                    else ui.notifications.info(`Abra "${item.loc.name}" no mapa para ver os relatos.`);
                                }, 120);
                            });
                            $row.find(".mv7-unwatch").on("click", async () => {
                                const w = getWatchedLocs();
                                delete w[item.loc.id];
                                await setWatchedLocs(w);
                                updateBellBadge();
                                draw();
                            });
                            $list.append($row);
                        });
                    }

                    root.find("#mv7-mark-all").on("click", async () => {
                        const w = getWatchedLocs();
                        const now = Date.now();
                        Object.keys(w).forEach(k => { w[k] = now; });
                        await setWatchedLocs(w);
                        updateBellBadge();
                        draw();
                    });
                };
                draw();
            }
        }, { width: 540 });
        dlg.render(true);
    }

    function updateBellBadge() {
        const $btn = $("#mv7-bell-btn");
        if (!$btn.length) return;
        const unread = getWatchedStatusList().filter(x => x.hasNew).length;
        $btn.find(".mv7-bell-badge").remove();
        if (unread > 0) $btn.append(`<span class="mv7-bell-badge">${unread}</span>`);
    }

    function downloadQuickBackup() {
        const d = game.settings.get(NS, DATA_KEY) || {};
        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}h${pad(now.getMinutes())}`;
        const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `central-mv-backup-${stamp}.json`;
        a.click();
        URL.revokeObjectURL(url);
        ui.notifications.info(`Backup salvo: central-mv-backup-${stamp}.json`);
    }

    function injectTopbarTools() {
        const $shell = $(".at31-shell");
        if (!$shell.length) return;

        const $preview = $shell.find("#at31-preview");
        if ($preview.length && !$shell.find("#mv7-bell-btn").length) {
            const $bell = $(`<button type="button" class="at31-btn mv7-bell-btn" id="mv7-bell-btn" title="Central de Notificações (Locais Seguidos)">🔔</button>`);
            $bell.on("click", openNotificationsModal);
            $preview.before($bell);
            updateBellBadge();
        }

        if (game.user?.isGM) {
            const $save = $shell.find("#at31-save");
            if ($save.length && !$shell.find("#mv7-backup-btn").length) {
                const $bk = $(`<button type="button" class="at31-btn" id="mv7-backup-btn" title="Baixar backup completo (.json) da Central">📥 Backup</button>`);
                $bk.on("click", downloadQuickBackup);
                $save.after($bk);
            }
        }
    }

    // ------------------------------------------------------------------------
    // 2. FILTRO "● NÃO LIDOS" NOS RELATOS (#loc43-shell)
    // ------------------------------------------------------------------------
    function injectUnreadReportsFilter() {
        $("#loc43-shell").each(function () {
            const $sh = $(this);
            const $allBtn = $sh.find(".mv45-rf[data-f='all']").first();
            if (!$allBtn.length) return;

            const $cards = $sh.find(".mv45-rep-card");
            const unreadCount = $cards.filter((_, el) => !el.querySelector(".mv6-seen-btn.is-seen")).length;

            let $btn = $sh.find(".mv7-unread-btn");
            if (!$btn.length) {
                $btn = $(`<button type="button" class="at31-btn mv7-unread-btn" style="font-size:11px;">● Não Lidos (${unreadCount})</button>`);
                $btn.on("click", () => {
                    const active = !$btn.hasClass("active");
                    $sh.find(".mv45-rf").removeClass("active");
                    $btn.toggleClass("active", active);
                    if (active) {
                        $sh.find(".mv45-rep-card").each(function () {
                            const isSeen = Boolean(this.querySelector(".mv6-seen-btn.is-seen"));
                            $(this).toggle(!isSeen);
                        });
                    } else {
                        $allBtn.addClass("active");
                        $sh.find(".mv45-rep-card").show();
                    }
                });
                $allBtn.parent().append($btn);
            } else {
                $btn.text(`● Não Lidos (${unreadCount})`);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 3. IMPORTADOR DE TEMAS EM LOTE (FACÇÕES, NPCS, AGENTES & LOCAIS)
    // ------------------------------------------------------------------------
    const THEME_IMPORT_TEMPLATE = {
        themes: [
            {
                id: "castelo_invertido",
                name: "Castelo Invertido (Vampírico)",
                primary: "#dc143c",
                accent: "#f59e0b",
                bg: "#160308",
                pattern: "dots",
                borderStyle: "dashed",
                layout: "arcane",
                customCss: ""
            }
        ],
        factions: [
            {
                name: "Corte do Castelo Invertido",
                color: "#dc143c",
                style: {
                    primary: "#dc143c",
                    secondary: "#f59e0b",
                    bg: "radial-gradient(circle at top, #24040c 0%, #090205 70%, #020102 100%)",
                    fontHead: "'Cinzel', serif",
                    fontBody: "'Inter', sans-serif",
                    bannerImg: "",
                    customCss: ""
                }
            }
        ],
        npcs: [
            {
                name: "Viego",
                style: {
                    primary: "#10b981",
                    secondary: "#34d399",
                    bg: "radial-gradient(circle at top, #04241c 0%, #020b09 75%, #010404 100%)",
                    fontHead: "'Orbitron', sans-serif",
                    bannerImg: "",
                    customCss: ""
                }
            }
        ],
        players: [
            {
                name: "Ren Akiyama",
                style: {
                    primary: "#a855f7",
                    secondary: "#c084fc",
                    bg: "radial-gradient(circle at top, #18062a 0%, #06020d 75%)"
                },
                cardStyle: {
                    borderColor: "#a855f7",
                    bgColor: "#0d0418",
                    borderStyle: "glow",
                    bgImg: ""
                }
            }
        ],
        items: [
            {
                name: "Continente Negro",
                themeId: "negro",
                customCss: ""
            }
        ]
    };

    function openThemeBatchImporter() {
        const dlg = new Dialog({
            title: "🎨 Central Multiversus — Importar Temas em Lote",
            content: `
                <div class="drg-hud" style="padding:16px; display:flex; flex-direction:column; gap:10px; max-height:82vh; overflow-y:auto;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span style="font-size:12px; color:#94a3b8;">
                            Aplica temas em massa para <strong>Facções</strong>, <strong>NPCs</strong>, <strong>Agentes</strong> e <strong>Locais/Continentes</strong> preservando 100% dos textos, artes e visibilidade existentes.
                        </span>
                        <button type="button" class="drg-btn amber" id="mv7-tpl-btn">📋 Copiar Template de Temas</button>
                    </div>
                    <textarea id="mv7-theme-json" rows="16" spellcheck="false" style="width:100%; font-family:Consolas,monospace; font-size:11.5px;" placeholder='Cole aqui o JSON de temas (themes, factions, npcs, players, items)...'></textarea>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <span id="mv7-theme-val" style="font-size:11.5px; color:#7dd3fc;">Cole o JSON para validar a prévia.</span>
                        <button type="button" class="drg-btn green" id="mv7-theme-run" style="padding:7px 18px !important;">🎨 Aplicar Temas</button>
                    </div>
                </div>
            `,
            buttons: {},
            render: (h) => {
                h.find("#mv7-tpl-btn").on("click", () => {
                    const txt = JSON.stringify(THEME_IMPORT_TEMPLATE, null, 2);
                    h.find("#mv7-theme-json").val(txt).trigger("input");
                    navigator.clipboard?.writeText(txt);
                    ui.notifications.info("Template de Temas copiado!");
                });

                h.find("#mv7-theme-json").on("input", function () {
                    const raw = $(this).val().trim();
                    if (!raw) return h.find("#mv7-theme-val").css("color", "#7dd3fc").text("Cole o JSON para validar a prévia.");
                    try {
                        const obj = JSON.parse(raw);
                        const nT = Array.isArray(obj.themes) ? obj.themes.length : Object.keys(obj.themes || {}).length;
                        const nF = (obj.factions || []).length;
                        const nN = (obj.npcs || []).length;
                        const nP = (obj.players || []).length;
                        const nL = (obj.items || obj.locations || []).length;
                        h.find("#mv7-theme-val").css("color", "#4ade80").text(`✓ Válido: ${nT} tema(s) de mapa, ${nF} facção(ões), ${nN} NPC(s), ${nP} agente(s), ${nL} local(is).`);
                    } catch {
                        h.find("#mv7-theme-val").css("color", "#f87171").text("✖ JSON inválido — verifique vírgulas e aspas.");
                    }
                });

                h.find("#mv7-theme-run").on("click", async () => {
                    let obj;
                    try { obj = JSON.parse(h.find("#mv7-theme-json").val().trim()); }
                    catch { return ui.notifications.error("JSON inválido."); }

                    const fresh = getData();
                    let cT = 0, cF = 0, cN = 0, cP = 0, cL = 0;

                    // 1. Temas de Mapa/Continente (d.themes)
                    if (obj.themes) {
                        const list = Array.isArray(obj.themes) ? obj.themes : Object.values(obj.themes);
                        list.forEach(th => {
                            if (!th?.id && !th?.name) return;
                            const id = th.id || norm(th.name).replace(/[^a-z0-9]+/g, "_");
                            fresh.themes[id] = {
                                id, name: th.name || id,
                                primary: th.primary || "#00e5ff",
                                accent: th.accent || th.primary || "#38bdf8",
                                bg: th.bg || "#041624",
                                pattern: th.pattern || "hex",
                                borderStyle: th.borderStyle || "solid",
                                layout: th.layout || "tactical",
                                customCss: th.customCss || "",
                                ...(fresh.themes[id] || {}),
                                ...th
                            };
                            cT++;
                        });
                    }

                    // 2. Temas de Facções
                    (obj.factions || []).forEach(src => {
                        if (!src?.name) return;
                        const fac = fresh.factions.find(f => norm(f.name) === norm(src.name));
                        if (!fac) return;
                        if (src.color) fac.color = src.color;
                        if (src.style?.primary && !src.color) fac.color = src.style.primary;
                        if (src.style) fac.style = { ...(fac.style || {}), ...src.style };
                        if (src.iconImg) fac.iconImg = src.iconImg;
                        if (src.img) fac.img = src.img;
                        cF++;
                    });

                    // 3. Temas de NPCs
                    (obj.npcs || []).forEach(src => {
                        if (!src?.name) return;
                        const npc = fresh.npcs.find(n => norm(n.name) === norm(src.name));
                        if (!npc) return;
                        if (src.style) npc.style = { ...(npc.style || {}), ...src.style };
                        cN++;
                    });

                    // 4. Temas de Agentes
                    (obj.players || []).forEach(src => {
                        if (!src?.name) return;
                        const pc = fresh.players.find(p => norm(p.name) === norm(src.name));
                        if (!pc) return;
                        if (src.style) pc.style = { ...(pc.style || {}), ...src.style };
                        if (src.cardStyle) pc.cardStyle = { ...(pc.cardStyle || {}), ...src.cardStyle };
                        cP++;
                    });

                    // 5. Temas de Locais
                    (obj.items || obj.locations || []).forEach(src => {
                        if (!src?.name) return;
                        const loc = fresh.items.find(i => norm(i.name) === norm(src.name));
                        if (!loc) return;
                        if (src.themeId) loc.themeId = src.themeId;
                        if (src.customCss !== undefined) loc.customCss = src.customCss;
                        if (src.bannerImg) loc.bannerImg = src.bannerImg;
                        cL++;
                    });

                    await saveData(fresh);
                    ui.notifications.info(`Temas aplicados: ${cT} mapa(s), ${cF} facção(ões), ${cN} NPC(s), ${cP} agente(s), ${cL} local(is)!`);
                    dlg.close();
                });
            }
        }, { width: 780, resizable: true });
        dlg.render(true);
    }

    function injectThemeImportButtons() {
        if (!game.user?.isGM) return;

        // A) Na barra da aba Facções & NPCs (ao lado de Temas de Perfil)
        const $shell = $(".at31-shell");
        if ($shell.length && !$shell.find("#mv7-theme-batch-btn").length) {
            const $ref = $shell.find("button").filter((_, el) => /Temas de Perfil/i.test($(el).text())).first();
            if ($ref.length) {
                const $btn = $(`<button type="button" class="at31-btn purple" id="mv7-theme-batch-btn">🎨 Importar Temas (Lote)</button>`);
                $btn.on("click", openThemeBatchImporter);
                $ref.after($btn);
            }
        }

        // B) Dentro do modal unificado de Importação por Pasta/Lote (#u46-run)
        const $u46 = $("#u46-run");
        if ($u46.length && !$("#mv7-u46-theme-btn").length) {
            const $btn = $(`<button type="button" class="drg-btn purple" id="mv7-u46-theme-btn">🎨 Importar Temas</button>`);
            $btn.on("click", openThemeBatchImporter);
            $u46.before($btn);
        }
    }

    // ------------------------------------------------------------------------
    // 4. MOTOR DE RENDERIZAÇÃO DOS TEMAS IMPORTADOS NAS FICHAS (.v42-shell)
    // ------------------------------------------------------------------------
    function applyRichImportedStyles() {
        const d = getData();
        const facMap = new Map(d.factions.map(f => [norm(f.name), f]));

        $(".v42-shell").each(function () {
            const $sh = $(this);
            // Não sobrescreve skins de Morto / Desaparecido
            if ($sh.hasClass("mv6-shell-dead") || $sh.hasClass("mv6-shell-missing")) return;

            const topTxt = $sh.find(".v42-top-strip").text();
            const isFaction = topTxt.includes("FACÇÃO") || topTxt.includes("ORGANIZAÇÃO");
            const isPc = topTxt.includes("AGENTE");
            const isNpc = topTxt.includes("INDIVÍDUO") || topTxt.includes("NPC");
            if (!isFaction && !isPc && !isNpc) return;

            const footTxt = $sh.find(".v42-footer-bar").text();
            const m = footTxt.match(/\/\/\s*(.+?)\s*\/\//);
            const name = (m ? m[1] : $sh.find("h1, h2").first().text()).trim();
            if (!name) return;

            const list = isFaction ? d.factions : (isPc ? d.players : d.npcs);
            const entry = list.find(x => norm(x.name) === norm(name));
            if (!entry) return;

            const fac = !isFaction ? facMap.get(norm(entry.factionName || "")) : null;
            const style = Object.assign({}, fac?.style || {}, entry.style || {});
            const pri = style.primary || (!isFaction && fac?.color) || (isFaction && entry.color) || "";

            const sig = JSON.stringify({ pri, bg: style.bg, fh: style.fontHead, fb: style.fontBody, ban: style.bannerImg, css: style.customCss });
            if ($sh.data("mv7StyleSig") === sig) return;
            $sh.data("mv7StyleSig", sig);

            if (pri) {
                $sh[0].style.setProperty("--v42-pri", pri);
                $sh[0].style.setProperty("--v42-sec", style.secondary || pri);
                $sh[0].style.setProperty("--c-primary", pri);
                $sh.css("border-color", pri);
            }
            if (style.bg) $sh.css("background", style.bg);
            if (style.fontHead) $sh[0].style.setProperty("--v42-fhead", style.fontHead);
            if (style.fontBody) $sh.css("font-family", style.fontBody);

            if (style.bannerImg) {
                const $hero = $sh.find(".v42-hero-clean, .v42-hero").first();
                if ($hero.length) {
                    $hero.css({
                        "background-image": `linear-gradient(180deg, rgba(2,6,12,0.35), rgba(2,6,12,0.92)), url('${style.bannerImg}')`,
                        "background-size": "cover",
                        "background-position": "center"
                    });
                }
            }

            // Injeta customCss isolado para esta ficha específica
            $sh.find("style.mv7-custom-css").remove();
            if (style.customCss?.trim()) {
                const scopeId = $sh.attr("id") || ("mv7s-" + foundry.utils.randomID(5));
                $sh.attr("id", scopeId);
                $sh.prepend(`<style class="mv7-custom-css">#${scopeId} { ${style.customCss} }</style>`);
            }
        });
    }

    // ------------------------------------------------------------------------
    // GATILHOS LEVES SOB DEMANDA
    // ------------------------------------------------------------------------
    let _mv7T = null;
    const runMV7 = () => {
        if (!document.querySelector(".at31-shell, .v42-shell, #loc43-shell, #u46-run")) return;
        clearTimeout(_mv7T);
        _mv7T = setTimeout(() => {
            injectTopbarTools();
            updateBellBadge();
            injectUnreadReportsFilter();
            injectThemeImportButtons();
            applyRichImportedStyles();
        }, 100);
    };

    Hooks.on("renderDialog", runMV7);
    Hooks.on("updateSetting", (s) => { if (s?.key === `${NS}.${DATA_KEY}`) runMV7(); });
    Hooks.on("updateUser", (u, ch) => {
        if (u?.id === game.user?.id && foundry.utils.hasProperty(ch, `flags.${NS}.${FLAG_WATCH}`)) updateBellBadge();
    });

    if (!window._mv7ClickBound) {
        window._mv7ClickBound = true;
        document.addEventListener("click", (e) => {
            if (e.target?.closest?.(".at31-top-tab, .v42-subtab, .mv45-rf, .mv6-seen-btn, #mv6-watch-btn")) {
                setTimeout(runMV7, 80);
            }
        }, true);
    }

    if (game.ready && document.querySelector(".at31-shell, .v42-shell, #loc43-shell")) {
        setTimeout(runMV7, 180);
    }

    console.log("Central MV | Notificações (🔔), Não Lidos, Backup & Importador de Temas ativos!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 08_central_notificacoes_temas.js:", err);
    }
}
