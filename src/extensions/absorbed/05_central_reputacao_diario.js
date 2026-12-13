// Absorvido automaticamente de: Central MV — Reputação, Grupos & Diário do Historiador (id: Shd8w64CFpvigveP)
// Grupo: centralAtlas
export function initCentralReputacaoDiario() {
    try {
// ============================================================================
// CENTRAL MV — LIGHTBOX DARK, GRUPOS/REPUTAÇÃO, DIÁRIO & FAMA (AGENTES + NPCS)
// & VÍNCULOS COM HERANÇA DE TEMA
// ============================================================================
(() => {
    if (window._mvHistorianRepInstalled) return;
    window._mvHistorianRepInstalled = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const escRegex = (s = "") => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const isCustomImg = (src = "") => Boolean(
        src && !/^icons\/svg\//i.test(src) && !/mystery-man|default-token|default-avatar|steve\.png/i.test(src)
    );
    const looksLikeHtml = (s = "") => /<(?:div|style|section|table|h[1-6]|p|img|span|article|header|ul|ol|iframe|svg)\b/i.test(s);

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
        if (!Array.isArray(d.groups)) d.groups = [];
        if (!Array.isArray(d.players)) d.players = [];
        if (!Array.isArray(d.items)) d.items = [];
        if (!Array.isArray(d.events)) d.events = [];
        if (!d.themes) d.themes = {};
        return d;
    };

    const saveData = async (d) => {
        if (!game.user?.isGM) return;
        await game.settings.set(NS, DATA_KEY, d);
    };

    const getAvatar = (entry) => {
        if (!entry) return "";
        if (isCustomImg(entry.iconImg)) return entry.iconImg;
        if (isCustomImg(entry.img)) return entry.img;
        if (isCustomImg(entry.bannerImg)) return entry.bannerImg;
        if (entry.actorId) {
            const a = game.actors.get(entry.actorId);
            if (isCustomImg(a?.prototypeToken?.texture?.src)) return a.prototypeToken.texture.src;
            if (isCustomImg(a?.img)) return a.img;
        }
        return "";
    };

    const getRepMeta = (val = 0) => {
        const n = Number(val) || 0;
        if (n <= -75) return { label: "Inimigo Mortal", color: "#ef4444" };
        if (n <= -35) return { label: "Hostil",         color: "#f87171" };
        if (n <= -10) return { label: "Desconfiado",    color: "#fb923c" };
        if (n < 10)   return { label: "Neutro",         color: "#94a3b8" };
        if (n < 40)   return { label: "Amigável",       color: "#38bdf8" };
        if (n < 75)   return { label: "Aliado Fiel",    color: "#4ade80" };
        return               { label: "Venerado",       color: "#facc15" };
    };

    const fmtNoteHtml = (raw = "") => {
        if (!raw?.trim()) return `<em style="opacity:0.55;">Sem conteúdo registrado.</em>`;
        if (looksLikeHtml(raw)) return raw;
        return esc(raw)
            .replace(/^### (.+)$/gm, `<h4 style="margin:10px 0 4px; color:#00e5ff; font-family:Orbitron,sans-serif; font-size:12px;">$1</h4>`)
            .replace(/\*\*(.+?)\*\*/g, `<strong>$1</strong>`)
            .replace(/\*(.+?)\*/g, `<em>$1</em>`)
            .replace(/\n/g, "<br>");
    };

    function resolveDbEntity(name, d) {
        const q = norm(name);
        if (!q) return null;

        const fac = d.factions.find(f => norm(f.name) === q);
        if (fac) return {
            kind: "faction", obj: fac, name: fac.name,
            color: fac.style?.primary || fac.color || "#00e5ff",
            avatar: getAvatar(fac), hidden: fac.visibility === "gm",
            sub: `Facção • ${fac.locationName || "Global"}`
        };

        const npc = d.npcs.find(n => norm(n.name) === q);
        if (npc) {
            const pFac = d.factions.find(f => norm(f.name) === norm(npc.factionName || ""));
            return {
                kind: "npc", obj: npc, name: npc.name,
                color: npc.style?.primary || pFac?.color || "#38bdf8",
                avatar: getAvatar(npc), hidden: npc.visibility === "gm",
                sub: [npc.factionName, npc.title].filter(Boolean).join(" • ") || "NPC"
            };
        }

        const pc = d.players.find(p => norm(p.name) === q);
        if (pc) {
            const pFac = d.factions.find(f => norm(f.name) === norm(pc.factionName || ""));
            return {
                kind: "player", obj: pc, name: pc.name,
                color: pc.cardStyle?.borderColor || pc.style?.primary || pFac?.color || "#22c55e",
                avatar: getAvatar(pc), hidden: pc.visibleToPlayers === false,
                sub: `Agente • ${pc.factionName || "D.R.A.G.O.N."}`
            };
        }

        const loc = d.items.find(i => norm(i.name) === q);
        if (loc) {
            const th = d.themes[loc.themeId];
            return {
                kind: "location", obj: loc, name: loc.name,
                color: th?.primary || "#a855f7",
                avatar: getAvatar(loc), hidden: loc.visibility === "gm",
                sub: `Local • ${loc.faction || "Região"}`
            };
        }
        return null;
    }

    function openResolvedEntity(res, playerMode) {
        if (!res) return;
        if (playerMode && res.hidden) {
            ui.notifications.warn("Acesso Classificado: Este registro ainda não foi descoberto em campo.");
            return;
        }
        if (res.kind === "location") {
            const row = $(`.at31-tree-row`).filter((_, el) => norm($(el).text()).includes(norm(res.name))).first();
            if (row.length) { row.trigger("dblclick"); return; }
            ui.notifications.info(`${res.name} — ${(res.obj.publicDesc || "Local registrado no Atlas.").slice(0, 140)}`);
            return;
        }
        window.MVDragonDB?.openProfile?.(res.obj, res.kind, playerMode);
    }

    // ------------------------------------------------------------------------
    // 1. CSS — LIGHTBOX DARK + CONTROLES + DIÁRIO & FAMA
    // ------------------------------------------------------------------------
    document.getElementById("mv-hr-css")?.remove();
    const st = document.createElement("style");
    st.id = "mv-hr-css";
    st.textContent = `
        .window-app:has(#mvx-lb-vp) {
            border: 1px solid rgba(0, 229, 255, 0.55) !important;
            box-shadow: 0 0 40px rgba(0, 0, 0, 0.92), 0 0 22px rgba(0, 229, 255, 0.2) !important;
            background: #02060c !important;
        }
        .window-app:has(#mvx-lb-vp) .window-header {
            background: linear-gradient(90deg, #041322, #020810) !important;
            border-bottom: 1px solid rgba(0, 229, 255, 0.35) !important;
            color: #00e5ff !important;
        }
        .window-app:has(#mvx-lb-vp) .window-content {
            background: #02060c !important; padding: 0 !important; overflow: hidden !important;
        }
        .window-app:has(#mvx-lb-vp) .dialog-content > div {
            position: relative !important; gap: 0 !important; height: 82vh !important;
        }
        .window-app:has(#mvx-lb-vp) .dialog-content > div > div:first-child {
            position: absolute !important; bottom: 14px; left: 50%; transform: translateX(-50%);
            z-index: 15; background: rgba(3, 12, 22, 0.88) !important;
            border: 1px solid rgba(0, 229, 255, 0.45) !important; border-radius: 8px;
            padding: 6px 14px !important; backdrop-filter: blur(8px);
            box-shadow: 0 8px 26px rgba(0, 0, 0, 0.85); gap: 14px !important;
        }
        .window-app:has(#mvx-lb-vp) #mvx-lb-vp {
            height: 100% !important; border: none !important; border-radius: 0 !important;
            background: radial-gradient(circle at center, #081826 0%, #02050a 80%) !important;
        }
        .window-app:has(#mvx-lb-vp) .dialog-buttons { display: none !important; }

        .hr-rep-bar { display: inline-flex; align-items: center; gap: 3px; margin-left: 8px; vertical-align: middle; }
        .hr-rep-btn { padding: 1px 6px !important; font-size: 10px !important; min-width: 22px !important; border-radius: 3px !important; line-height: 1.3 !important; }
        .hr-grp-tools { position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; z-index: 4; }
        .hr-grp-btn { padding: 1px 6px !important; font-size: 10px !important; border-radius: 4px !important; }

        .hr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 10px; }
        .hr-card {
            display: flex; align-items: flex-start; gap: 11px; padding: 10px 12px;
            background: linear-gradient(155deg, rgba(8, 22, 36, 0.94), rgba(3, 8, 16, 0.98));
            border: 1px solid color-mix(in srgb, var(--hr-col, #00e5ff) 42%, transparent);
            border-left: 3.5px solid var(--hr-col, #00e5ff);
            border-radius: 7px; transition: border-color 0.14s, transform 0.14s;
        }
        .hr-card:hover { border-color: var(--hr-col, #00e5ff); transform: translateY(-1px); }
        .hr-av {
            width: 48px; height: 48px; border-radius: 8px; flex-shrink: 0;
            border: 1.5px solid var(--hr-col, #00e5ff); overflow: hidden;
            background: radial-gradient(circle, color-mix(in srgb, var(--hr-col, #00e5ff) 25%, #030a14), #02050a);
            display: flex; align-items: center; justify-content: center;
            font-family: 'Orbitron', sans-serif; font-weight: 800; color: var(--hr-col, #00e5ff); cursor: pointer;
        }
        .hr-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .hr-note-excerpt {
            font-size: 12px; color: #cbd5e1; line-height: 1.45; margin-top: 4px;
            display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
        }
        .hr-tag-pill {
            font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px;
            padding: 1px 6px; border-radius: 3px; color: var(--hr-col, #00e5ff);
            background: color-mix(in srgb, var(--hr-col, #00e5ff) 15%, transparent);
            border: 1px solid color-mix(in srgb, var(--hr-col, #00e5ff) 40%, transparent);
        }
        .hr-fame-hl {
            background: rgba(250, 204, 21, 0.22); color: #fef08a;
            padding: 0 3px; border-radius: 3px; font-weight: 700;
        }
    `;
    document.head.appendChild(st);

    // ------------------------------------------------------------------------
    // 2. EDITOR DE GRUPOS & DIVISÕES DE FACÇÃO
    // ------------------------------------------------------------------------
    function openGroupEditorModal(factionName, existingGroup = null, onSaved) {
        const isNew = !existingGroup;
        const g = foundry.utils.deepClone(existingGroup || {
            id: "grp-" + foundry.utils.randomID(5), name: "", factionName, color: "#00e5ff", desc: ""
        });

        const dlg = new Dialog({
            title: isNew ? `Novo Grupo / Divisão — ${factionName}` : `Editar Grupo — ${g.name}`,
            content: `
                <div class="drg-hud" style="padding:15px; display:flex; flex-direction:column; gap:10px;">
                    <div style="display:grid; grid-template-columns:1fr 72px; gap:8px;">
                        <div><div class="drg-sec-title">Nome do Grupo / Divisão</div><input type="text" id="hr-g-nm" class="drg-flex-input" value="${esc(g.name)}" /></div>
                        <div><div class="drg-sec-title">Cor</div><input type="color" id="hr-g-col" value="${esc(g.color || "#00e5ff")}" style="width:100%; height:32px;" /></div>
                    </div>
                    <div><div class="drg-sec-title">Descrição / Função</div><textarea id="hr-g-desc" rows="6" style="width:100%; line-height:1.5;">${esc(g.desc || "")}</textarea></div>
                    <div style="display:flex; justify-content:space-between; margin-top:4px;">
                        ${!isNew ? `<button type="button" class="drg-btn danger" id="hr-g-del">🗑️ Excluir Grupo</button>` : `<span></span>`}
                        <button type="button" class="drg-btn green" id="hr-g-ok">💾 Salvar Grupo</button>
                    </div>
                </div>
            `,
            buttons: {},
            render: (h) => {
                h.find("#hr-g-ok").on("click", async () => {
                    const nm = h.find("#hr-g-nm").val().trim();
                    if (!nm) return ui.notifications.warn("Informe o nome do grupo.");
                    const fresh = getData();
                    const oldName = existingGroup?.name || "";
                    const payload = { id: g.id || ("grp-" + foundry.utils.randomID(5)), name: nm, factionName, color: h.find("#hr-g-col").val(), desc: h.find("#hr-g-desc").val().trim() };
                    if (isNew) fresh.groups.push(payload);
                    else {
                        const idx = fresh.groups.findIndex(x => (g.id && x.id === g.id) || (norm(x.name) === norm(oldName) && norm(x.factionName) === norm(factionName)));
                        if (idx >= 0) fresh.groups[idx] = { ...fresh.groups[idx], ...payload }; else fresh.groups.push(payload);
                        if (oldName && norm(oldName) !== norm(nm)) {
                            [...fresh.npcs, ...fresh.players].forEach(p => {
                                if (norm(p.groupName) === norm(oldName) && norm(p.factionName) === norm(factionName)) p.groupName = nm;
                            });
                        }
                    }
                    await saveData(fresh);
                    ui.notifications.info(`Grupo "${nm}" salvo!`);
                    dlg.close(); onSaved?.();
                });
                h.find("#hr-g-del").on("click", async () => {
                    if (!confirm(`Excluir o grupo "${g.name}"?`)) return;
                    const fresh = getData();
                    fresh.groups = fresh.groups.filter(x => !(norm(x.name) === norm(g.name) && norm(x.factionName) === norm(factionName)));
                    await saveData(fresh);
                    dlg.close(); onSaved?.();
                });
            }
        }, { width: 540 });
        dlg.render(true);
    }

    // ------------------------------------------------------------------------
    // 3. COLETA DO DIÁRIO (CONTRIBUIÇÕES) & FAMA (MENÇÕES NO MUNDO)
    // ------------------------------------------------------------------------
    function collectContributions(entityObj, entityKind, d, playerMode) {
        const aliases = new Set([norm(entityObj.name)]);
        if (entityKind === "player") {
            const actor = entityObj.actorId ? game.actors.get(entityObj.actorId) : game.actors.contents.find(a => norm(a.name) === norm(entityObj.name));
            if (actor) {
                game.users.contents.forEach(u => {
                    if (!u.isGM && (u.character?.id === actor.id || actor.testUserPermission(u, "OWNER"))) aliases.add(norm(u.name));
                });
            }
        }
        const isAuthor = (a = "") => {
            const na = norm(a);
            if (!na) return false;
            for (const al of aliases) if (al && (na === al || na.includes(al) || al.includes(na))) return true;
            return false;
        };

        const refs = [];
        d.items.filter(l => !playerMode || l.visibility !== "gm").forEach(loc => {
            (loc.reports || []).forEach(r => {
                if (!isAuthor(r.author)) return;
                refs.push({ category: "local", typeLabel: "Relato de Local", title: r.title || "Relato de Campo", date: r.date || "", text: r.text || "", targetName: loc.name, targetKind: "location", targetObj: loc, color: d.themes[loc.themeId]?.primary || "#a855f7", avatar: getAvatar(loc) });
            });
            (loc.microMap?.subLocations || []).filter(s => !playerMode || s.visibility !== "gm").forEach(sub => {
                (sub.playerNotes || []).forEach(n => {
                    if (!isAuthor(n.author)) return;
                    refs.push({ category: "local", typeLabel: `Setor • ${loc.name}`, title: n.title || sub.name, date: n.date || "", text: n.text || "", targetName: `${loc.name} — ${sub.name}`, targetKind: "location", targetObj: loc, color: sub.color || "#38bdf8", avatar: sub.bannerImg || getAvatar(loc) });
                });
            });
        });

        d.npcs.filter(n => !playerMode || n.visibility !== "gm").forEach(npc => {
            (npc.playerNotes || []).forEach(n => {
                if (!isAuthor(n.author)) return;
                const fac = d.factions.find(f => norm(f.name) === norm(npc.factionName || ""));
                refs.push({ category: "npc", typeLabel: "Nota sobre Indivíduo", title: n.title || "Anotação", date: n.date || "", text: n.text || "", targetName: npc.name, targetKind: "npc", targetObj: npc, color: fac?.color || "#38bdf8", avatar: getAvatar(npc) });
            });
        });

        d.factions.filter(f => !playerMode || f.visibility !== "gm").forEach(fac => {
            (fac.playerNotes || []).forEach(n => {
                if (!isAuthor(n.author)) return;
                refs.push({ category: "faction", typeLabel: "Nota sobre Facção", title: n.title || "Anotação", date: n.date || "", text: n.text || "", targetName: fac.name, targetKind: "faction", targetObj: fac, color: fac.color || "#00e5ff", avatar: getAvatar(fac) });
            });
        });

        d.players.filter(p => !playerMode || p.visibleToPlayers !== false).forEach(pc => {
            (pc.playerNotes || []).forEach(n => {
                if (!isAuthor(n.author)) return;
                refs.push({ category: "player", typeLabel: "Nota sobre Agente", title: n.title || "Anotação", date: n.date || "", text: n.text || "", targetName: pc.name, targetKind: "player", targetObj: pc, color: pc.cardStyle?.borderColor || "#22c55e", avatar: getAvatar(pc) });
            });
        });

        return refs;
    }

    function collectFameMentions(entityObj, entityKind, d, playerMode) {
        const rawName = String(entityObj.name || "").trim();
        const cleanName = norm(rawName);
        if (!cleanName || cleanName.length < 2) return [];

        // Regex com fronteira de palavra para evitar falsos positivos (ex: "Red" dentro de "parede")
        const pat = new RegExp(`(^|[^a-z0-9])${escRegex(cleanName)}([^a-z0-9]|$)`, "i");
        const mentions = (txt = "") => {
            if (!txt) return false;
            const plain = norm(String(txt).replace(/<[^>]+>/g, " "));
            return pat.test(plain);
        };

        const hits = [];

        // 1. Eventos / X-Flash Globais no Mapa
        d.events.filter(ev => !playerMode || ev.visibility !== "gm").forEach(ev => {
            const body = `${ev.name || ""} ${ev.subtitle || ""} ${ev.publicDesc || ""} ${ev.customHtml || ""}`;
            if (mentions(body)) {
                hits.push({
                    category: "xflash", typeLabel: ev.eventType === "news" ? "X-Flash" : "Evento / Missão",
                    title: ev.name || "Boletim Global", date: ev.status || "Ativo",
                    text: ev.publicDesc || ev.subtitle || "", targetName: ev.name,
                    targetKind: "event", targetObj: ev, color: "#facc15", avatar: ev.bannerImg || ""
                });
            }
        });

        // 2. Relatos, História, Descrição Pública e Sub-Locais de cada Local
        d.items.filter(l => !playerMode || l.visibility !== "gm").forEach(loc => {
            const thCol = d.themes[loc.themeId]?.primary || "#a855f7";
            (loc.reports || []).forEach(r => {
                if (mentions(`${r.title || ""} ${r.text || ""}`)) {
                    hits.push({
                        category: /x-?flash/i.test(r.title || "") ? "xflash" : "local",
                        typeLabel: /x-?flash/i.test(r.title || "") ? "X-Flash" : `Relato • ${loc.name}`,
                        title: r.title || "Relato de Campo", date: r.date || "",
                        text: r.text || "", targetName: loc.name,
                        targetKind: "location", targetObj: loc, color: thCol, avatar: getAvatar(loc)
                    });
                }
            });
            if (mentions(`${loc.publicDesc || ""} ${loc.history || ""}`)) {
                hits.push({
                    category: "local", typeLabel: "Arquivo Geográfico",
                    title: `Menção em ${loc.name}`, date: loc.faction || "Região",
                    text: loc.publicDesc || loc.history || "", targetName: loc.name,
                    targetKind: "location", targetObj: loc, color: thCol, avatar: getAvatar(loc)
                });
            }
            (loc.microMap?.subLocations || []).filter(s => !playerMode || s.visibility !== "gm").forEach(sub => {
                (sub.playerNotes || []).forEach(n => {
                    if (mentions(`${n.title || ""} ${n.text || ""}`)) {
                        hits.push({
                            category: "note", typeLabel: `Nota em ${loc.name}`,
                            title: n.title || sub.name, date: n.date || "",
                            text: n.text || "", targetName: `${loc.name} — ${sub.name}`,
                            targetKind: "location", targetObj: loc, color: sub.color || "#38bdf8", avatar: sub.bannerImg || getAvatar(loc)
                        });
                    }
                });
            });
        });

        // 3. Facções (descrição e notas)
        d.factions.filter(f => !playerMode || f.visibility !== "gm").forEach(fac => {
            if (mentions(`${fac.leader || ""} ${fac.desc || ""}`)) {
                hits.push({
                    category: "faction", typeLabel: "Registro de Facção",
                    title: `Citado em ${fac.name}`, date: fac.status || "Ativa",
                    text: fac.desc || "", targetName: fac.name,
                    targetKind: "faction", targetObj: fac, color: fac.color || "#00e5ff", avatar: getAvatar(fac)
                });
            }
            (fac.playerNotes || []).forEach(n => {
                if (mentions(`${n.title || ""} ${n.text || ""}`)) {
                    hits.push({
                        category: "note", typeLabel: `Nota • ${fac.name}`,
                        title: n.title || "Anotação", date: n.date || "",
                        text: n.text || "", targetName: fac.name,
                        targetKind: "faction", targetObj: fac, color: fac.color || "#00e5ff", avatar: getAvatar(fac)
                    });
                }
            });
        });

        // 4. Outros NPCs (resumo público e notas)
        d.npcs.filter(n => norm(n.name) !== cleanName && (!playerMode || n.visibility !== "gm")).forEach(npc => {
            const facCol = d.factions.find(f => norm(f.name) === norm(npc.factionName || ""))?.color || "#38bdf8";
            if (mentions(`${npc.dragonSummary || ""} ${npc.desc || ""}`)) {
                hits.push({
                    category: "npc", typeLabel: "Dossiê de Indivíduo",
                    title: `Citado no arquivo de ${npc.name}`, date: npc.factionName || "Indivíduo",
                    text: npc.dragonSummary || npc.desc || "", targetName: npc.name,
                    targetKind: "npc", targetObj: npc, color: facCol, avatar: getAvatar(npc)
                });
            }
            (npc.playerNotes || []).forEach(n => {
                if (mentions(`${n.title || ""} ${n.text || ""}`)) {
                    hits.push({
                        category: "note", typeLabel: `Nota em ${npc.name}`,
                        title: n.title || "Anotação", date: n.date || "",
                        text: n.text || "", targetName: npc.name,
                        targetKind: "npc", targetObj: npc, color: facCol, avatar: getAvatar(npc)
                    });
                }
            });
        });

        // 5. Agentes (resumo e notas públicas — nunca lê Fichas Azuis privadas!)
        d.players.filter(p => norm(p.name) !== cleanName && (!playerMode || p.visibleToPlayers !== false)).forEach(pc => {
            const pCol = pc.cardStyle?.borderColor || "#22c55e";
            if (mentions(`${pc.dragonSummary || ""} ${pc.history || ""}`)) {
                hits.push({
                    category: "player", typeLabel: "Dossiê de Agente",
                    title: `Citado no arquivo de ${pc.name}`, date: pc.factionName || "Agente",
                    text: pc.dragonSummary || pc.history || "", targetName: pc.name,
                    targetKind: "player", targetObj: pc, color: pCol, avatar: getAvatar(pc)
                });
            }
            (pc.playerNotes || []).forEach(n => {
                if (mentions(`${n.title || ""} ${n.text || ""}`)) {
                    hits.push({
                        category: "note", typeLabel: `Nota em ${pc.name}`,
                        title: n.title || "Anotação", date: n.date || "",
                        text: n.text || "", targetName: pc.name,
                        targetKind: "player", targetObj: pc, color: pCol, avatar: getAvatar(pc)
                    });
                }
            });
        });

        return hits;
    }

    function renderHistorianAndFameTab($body, entityObj, entityKind, playerMode, startMode = "diary") {
        let mode = startMode; // "diary" | "fame"
        let filter = "all";

        const draw = () => {
            const d = getData();
            const diaryRefs = collectContributions(entityObj, entityKind, d, playerMode);
            const fameRefs = collectFameMentions(entityObj, entityKind, d, playerMode);

            const activeList = mode === "fame" ? fameRefs : diaryRefs;
            const shown = filter === "all" ? activeList : activeList.filter(r => r.category === filter);

            const filterButtons = mode === "fame"
                ? `
                    <button type="button" class="v53-pill ${filter==="all"?"active":""} hr-df" data-f="all">Tudo (${fameRefs.length})</button>
                    <button type="button" class="v53-pill ${filter==="xflash"?"active":""} hr-df" data-f="xflash">⚡ X-Flash (${fameRefs.filter(r=>r.category==="xflash").length})</button>
                    <button type="button" class="v53-pill ${filter==="local"?"active":""} hr-df" data-f="local">🗺️ Locais (${fameRefs.filter(r=>r.category==="local").length})</button>
                    <button type="button" class="v53-pill ${filter==="note"?"active":""} hr-df" data-f="note">📝 Notas (${fameRefs.filter(r=>r.category==="note").length})</button>
                    <button type="button" class="v53-pill ${filter==="faction"?"active":""} hr-df" data-f="faction">🏛️ Facções (${fameRefs.filter(r=>r.category==="faction").length})</button>
                `
                : `
                    <button type="button" class="v53-pill ${filter==="all"?"active":""} hr-df" data-f="all">Tudo (${diaryRefs.length})</button>
                    <button type="button" class="v53-pill ${filter==="local"?"active":""} hr-df" data-f="local">🗺️ Locais (${diaryRefs.filter(r=>r.category==="local").length})</button>
                    <button type="button" class="v53-pill ${filter==="npc"?"active":""} hr-df" data-f="npc">👤 NPCs (${diaryRefs.filter(r=>r.category==="npc").length})</button>
                    <button type="button" class="v53-pill ${filter==="faction"?"active":""} hr-df" data-f="faction">🏛️ Facções (${diaryRefs.filter(r=>r.category==="faction").length})</button>
                    <button type="button" class="v53-pill ${filter==="player"?"active":""} hr-df" data-f="player">🎖️ Agentes (${diaryRefs.filter(r=>r.category==="player").length})</button>
                `;

            $body.css({ display: "block", overflowY: "auto" }).html(`
                <div style="padding:18px 22px; display:flex; flex-direction:column; gap:14px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-bottom:1px solid rgba(0,229,255,0.22); padding-bottom:12px;">
                        <div style="display:flex; gap:6px; align-items:center;">
                            <button type="button" class="at31-btn ${mode==="diary"?"active":""} hr-mode" data-m="diary">📜 Diário do Historiador (${diaryRefs.length})</button>
                            <button type="button" class="at31-btn amber ${mode==="fame"?"active":""} hr-mode" data-m="fame">🌟 Fama & Menções (${fameRefs.length})</button>
                        </div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">${filterButtons}</div>
                    </div>

                    <div style="font-size:12px; color:#94a3b8;">
                        ${mode === "fame"
                            ? `Registros de boletins X-Flash, relatos de campo, notas e arquivos oficiais onde <strong>${esc(entityObj.name)}</strong> foi citado.`
                            : `Arquivo pessoal de notas de campo e relatos registrados por <strong>${esc(entityObj.name)}</strong>.`
                        }
                    </div>

                    <div class="hr-grid" id="hr-diary-grid"></div>
                </div>
            `);

            $body.find(".hr-mode").on("click", function () { mode = $(this).data("m"); filter = "all"; draw(); });
            $body.find(".hr-df").on("click", function () { filter = $(this).data("f"); draw(); });

            const $grid = $body.find("#hr-diary-grid");
            if (!shown.length) {
                $grid.html(`<div style="color:#64748b; font-size:12.5px; font-style:italic; padding:20px;">${mode === "fame" ? `Nenhuma menção pública a ${esc(entityObj.name)} registrada neste filtro ainda.` : `Nenhuma nota ou relato encontrado neste filtro.`}</div>`);
                return;
            }

            shown.forEach(ref => {
                const avHtml = ref.avatar ? `<img src="${esc(ref.avatar)}" loading="lazy" />` : esc((ref.targetName || "?")[0].toUpperCase());
                let excerpt = esc(String(ref.text || "").replace(/<[^>]+>/g, " ").replace(/\*\*/g, "").trim());
                if (mode === "fame" && entityObj.name.length >= 2) {
                    excerpt = excerpt.replace(new RegExp(`(${escRegex(esc(entityObj.name))})`, "ig"), `<span class="hr-fame-hl">$1</span>`);
                }

                const $c = $(`
                    <div class="hr-card" style="--hr-col:${esc(ref.color)};">
                        <div class="hr-av hr-d-open-t" title="Abrir ${esc(ref.targetName)}">${avHtml}</div>
                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                                <span class="hr-tag-pill">${esc(ref.typeLabel)}</span>
                                <span style="font-size:10px; color:#64748b;">${esc(ref.date)}</span>
                            </div>
                            <div style="font-weight:700; font-size:13.5px; color:#fff; margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(ref.title)}</div>
                            <div style="font-size:11px; color:${esc(ref.color)}; font-weight:600;">Origem: ${esc(ref.targetName)}</div>
                            <div class="hr-note-excerpt">${excerpt}</div>
                            <div style="display:flex; gap:6px; margin-top:8px;">
                                <button type="button" class="at31-btn active hr-d-read" style="padding:3px 9px; font-size:10.5px;">📖 Ler Completo</button>
                                ${ref.targetKind !== "event" ? `<button type="button" class="at31-btn hr-d-open-t" style="padding:3px 9px; font-size:10.5px;">↗ Abrir Arquivo</button>` : ""}
                            </div>
                        </div>
                    </div>
                `);

                $c.find(".hr-d-read").on("click", () => {
                    new Dialog({
                        title: `${ref.title} — ${ref.targetName}`,
                        content: `
                            <div style="background:linear-gradient(160deg,#061626,#02060c); border:1px solid ${esc(ref.color)}; border-radius:8px; padding:18px; color:#e6f3ff; max-height:74vh; overflow-y:auto;">
                                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid ${esc(ref.color)}44; padding-bottom:8px; margin-bottom:12px;">
                                    <span class="hr-tag-pill" style="--hr-col:${esc(ref.color)};">${esc(ref.typeLabel)} • ${esc(ref.targetName)}</span>
                                    <span style="font-size:11px; color:#94a3b8;">${esc(ref.date)}</span>
                                </div>
                                <h2 style="margin:0 0 12px; font-family:Orbitron,sans-serif; font-size:18px; color:#fff;">${esc(ref.title)}</h2>
                                <div style="font-size:13.5px; line-height:1.7; color:#e2e8f0;">${fmtNoteHtml(ref.text)}</div>
                            </div>
                        `,
                        buttons: { ok: { label: "Fechar" } }
                    }, { width: 680, resizable: true }).render(true);
                });

                if (ref.targetKind !== "event") {
                    $c.find(".hr-d-open-t").on("click", () => {
                        openResolvedEntity({ kind: ref.targetKind, obj: ref.targetObj, name: ref.targetName, hidden: false }, playerMode);
                    });
                }

                $grid.append($c);
            });
        };
        draw();
    }

    // ------------------------------------------------------------------------
    // 4. ENHANCE EM FICHAS (.v42-shell): REPUTAÇÃO, GRUPOS, VÍNCULOS, DIÁRIO & FAMA
    // ------------------------------------------------------------------------
    function reopenV42($v42, entry, kind, playerMode) {
        const fresh = getData();
        const list = kind === "faction" ? fresh.factions : (kind === "player" ? fresh.players : fresh.npcs);
        const upd = list.find(x => norm(x.name) === norm(entry.name)) || entry;
        const appId = $v42.closest(".app, .application").data("appid");
        if (appId && ui.windows[appId]) ui.windows[appId].close();
        window.MVDragonDB?.openProfile?.(upd, kind, playerMode);
    }

    function enhanceV42Profiles() {
        const playerMode = isPlayerView();
        const canGmEdit = game.user?.isGM && !playerMode;
        const d = getData();

        $(".v42-shell").each(function () {
            const $v42 = $(this);
            const topTxt = $v42.find(".v42-top-strip").text();
            const isFaction = topTxt.includes("FACÇÃO") || topTxt.includes("ORGANIZAÇÃO");
            const isPc = topTxt.includes("AGENTE");
            const isNpc = topTxt.includes("INDIVÍDUO") || topTxt.includes("NPC");

            const footTxt = $v42.find(".v42-footer-bar").text();
            const m = footTxt.match(/\/\/\s*(.+?)\s*\/\//);
            const entryName = (m ? m[1] : $v42.find("h1, h2").first().text()).trim();
            if (!entryName) return;

            const kind = isFaction ? "faction" : (isPc ? "player" : "npc");
            const list = isFaction ? d.factions : (isPc ? d.players : d.npcs);
            const entry = list.find(x => norm(x.name) === norm(entryName));

            // A) Controles rápidos de Reputação (GM)
            if (canGmEdit && entry && !$v42.find(".hr-rep-bar").length) {
                const $repLabel = $v42.find("div, span").filter((_, el) => $(el).children().length === 0 && /^REPUTAÇÃO$/i.test($(el).text().trim())).first();
                if ($repLabel.length) {
                    const $valEl = $repLabel.next();
                    const curRep = Number(entry.reputation) || 0;
                    const updateRep = async (nextVal) => {
                        const clamped = Math.max(-100, Math.min(100, Math.round(nextVal)));
                        const fresh = getData();
                        const targetList = isFaction ? fresh.factions : (isPc ? fresh.players : fresh.npcs);
                        const t = targetList.find(x => norm(x.name) === norm(entryName));
                        if (!t) return;
                        t.reputation = clamped;
                        await saveData(fresh);
                        const meta = getRepMeta(clamped);
                        $valEl.find(".hr-rep-txt").text(`${clamped > 0 ? "+" : ""}${clamped} (${meta.label})`).css("color", meta.color);
                        entry.reputation = clamped;
                    };

                    const meta = getRepMeta(curRep);
                    $valEl.html(`<span class="hr-rep-txt" style="color:${meta.color}; font-weight:700;">${curRep > 0 ? "+" : ""}${curRep} (${meta.label})</span>`);

                    const $bar = $(`
                        <span class="hr-rep-bar">
                            <button type="button" class="at31-btn danger hr-rep-btn" data-d="-5">−5</button>
                            <button type="button" class="at31-btn hr-rep-btn" data-d="-1">−</button>
                            <button type="button" class="at31-btn hr-rep-btn" data-d="1">+</button>
                            <button type="button" class="at31-btn green hr-rep-btn" data-d="5">+5</button>
                            <button type="button" class="at31-btn hr-rep-btn hr-rep-set" title="Definir valor">✏️</button>
                        </span>
                    `);
                    $bar.find("[data-d]").on("click", (e) => { e.stopPropagation(); updateRep((Number(entry.reputation) || 0) + parseInt($(e.currentTarget).data("d"), 10)); });
                    $bar.find(".hr-rep-set").on("click", (e) => {
                        e.stopPropagation();
                        const v = prompt(`Nova reputação para "${entry.name}" (-100 a +100):`, String(Number(entry.reputation) || 0));
                        if (v !== null && !isNaN(Number(v))) updateRep(Number(v));
                    });
                    $valEl.append($bar);
                }
            }

            // B) Edição de Grupos & Divisões na Facção (GM)
            if (canGmEdit && isFaction && entry) {
                const $grpHeading = $v42.find(".v42-clean-h, div").filter((_, el) => $(el).children().length <= 1 && /GRUPOS\s*&\s*DIVISÕES/i.test($(el).text())).first();
                if ($grpHeading.length && !$grpHeading.find("#hr-add-grp").length) {
                    const $addBtn = $(`<button type="button" class="at31-btn green" id="hr-add-grp" style="padding:2px 9px; font-size:10.5px; margin-left:10px;">+ Novo Grupo</button>`);
                    $addBtn.on("click", (e) => { e.stopPropagation(); openGroupEditorModal(entry.name, null, () => reopenV42($v42, entry, "faction", false)); });
                    $grpHeading.append($addBtn);
                }
                const facGroups = d.groups.filter(g => norm(g.factionName) === norm(entry.name));
                if (facGroups.length) {
                    const grpByName = new Map(facGroups.map(g => [norm(g.name), g]));
                    $v42.find("strong, b").each(function () {
                        const gObj = grpByName.get(norm($(this).text().trim()));
                        if (!gObj) return;
                        const $card = $(this).closest("div");
                        if (!$card.length || $card.find(".hr-grp-tools").length) return;
                        $card.css("position", "relative");
                        const $tools = $(`
                            <div class="hr-grp-tools">
                                <button type="button" class="at31-btn hr-grp-btn hr-g-ed" title="Editar grupo">✏️</button>
                                <button type="button" class="at31-btn danger hr-grp-btn hr-g-rm" title="Excluir grupo">✕</button>
                            </div>
                        `);
                        $tools.find(".hr-g-ed").on("click", (e) => { e.stopPropagation(); openGroupEditorModal(entry.name, gObj, () => reopenV42($v42, entry, "faction", false)); });
                        $tools.find(".hr-g-rm").on("click", async (e) => {
                            e.stopPropagation();
                            if (!confirm(`Excluir o grupo "${gObj.name}"?`)) return;
                            const fresh = getData();
                            fresh.groups = fresh.groups.filter(x => !(norm(x.name) === norm(gObj.name) && norm(x.factionName) === norm(entry.name)));
                            await saveData(fresh);
                            $card.remove();
                        });
                        $card.append($tools);
                    });
                }
            }

            // C) ABA "📜 DIÁRIO & FAMA" PARA AGENTES **E** NPCS!
            if ((isPc || isNpc) && entry && !$v42.find(".hr-historian-tab").length) {
                const $subbar = $v42.find(".v42-subtab").first().parent();
                if ($subbar.length) {
                    const $histTab = $(`<button type="button" class="v42-subtab hr-historian-tab" data-hr="historian">📜 DIÁRIO & FAMA</button>`);
                    $histTab.on("click", (e) => {
                        e.preventDefault(); e.stopPropagation();
                        $v42.find(".v42-subtab").removeClass("active");
                        $histTab.addClass("active");
                        renderHistorianAndFameTab($v42.find("#v42-body"), entry, kind, playerMode, isNpc ? "fame" : "diary");
                    });
                    const $newGuide = $subbar.find(".v42-subtab").filter((_, el) => /\+\s*NOVA GUIA/i.test($(el).text())).first();
                    if ($newGuide.length) $newGuide.before($histTab);
                    else $subbar.append($histTab);
                }
            }

            // D) Link limpo dentro da Galeria (sem texto técnico)
            if (isPc && entry && $v42.find(".v42-subtab.active").text().match(/GALERIA/i) && !$v42.find("#hr-gal-diary-link").length) {
                const $linkBar = $(`
                    <div id="hr-gal-diary-link" style="margin:12px 22px 0; padding:10px 14px; border-radius:7px; background:rgba(0,229,255,0.08); border:1px solid rgba(0,229,255,0.35); display:flex; justify-content:space-between; align-items:center; gap:10px;">
                        <div style="font-size:12px; color:#cbd5e1;">
                            <strong style="color:#00e5ff;">📜 Diário do Historiador & Fama</strong> — Registros de campo e menções a ${esc(entry.name)} pelo mundo.
                        </div>
                        <button type="button" class="at31-btn active" id="hr-go-diary" style="padding:5px 12px; font-size:11.5px;">Abrir Arquivo ↗</button>
                    </div>
                `);
                $linkBar.find("#hr-go-diary").on("click", () => $v42.find(".hr-historian-tab").trigger("click"));
                $v42.find("#v42-body").prepend($linkBar);
            }

            // E) Herança de Tema/Brasão em Vínculos & Relações
            enhanceRelationsSection($v42, d, playerMode);

            // F) Sub-aba Reputações + Facções na busca de Vínculos
            if (isPc && entry && $v42.find(".v44-subbar").length) {
                upgradeBondsSubbar($v42, entry, canGmEdit, playerMode, d);
            }
        });
    }

    function enhanceRelationsSection($v42, d, playerMode) {
        $v42.find(".v44-bond-row").each(function () {
            const $row = $(this);
            if ($row.data("hrStyled")) return;
            const res = resolveDbEntity($row.find("strong").first().text().trim(), d);
            if (!res) return;
            $row.data("hrStyled", true);
            $row[0].style.setProperty("--row-col", res.color);
            $row.css("border-left-color", res.color);
            const $av = $row.find(".v44-bond-avatar").first();
            if (res.avatar && $av.length && $av[0].tagName !== "IMG") {
                $av.replaceWith(`<img src="${esc(res.avatar)}" class="v44-bond-avatar" style="border-color:${esc(res.color)};" title="Abrir ${esc(res.name)}" />`);
            }
            $row.find(".v44-bond-avatar, strong").first().off("click.hrOpen").on("click.hrOpen", () => openResolvedEntity(res, playerMode));
        });

        $v42.find(".v42-part-card div[style*='border-left:3px']").each(function () {
            const $card = $(this);
            if ($card.data("hrPlaceStyled")) return;
            const res = resolveDbEntity($card.find("strong").first().text().trim(), d);
            if (!res) return;
            $card.data("hrPlaceStyled", true);
            $card.css({ "border-left-color": res.color, "cursor": "pointer" });
            const avHtml = res.avatar
                ? `<img src="${esc(res.avatar)}" style="width:28px; height:28px; border-radius:6px; object-fit:cover; border:1px solid ${esc(res.color)}; flex-shrink:0;" />`
                : `<span style="width:28px; height:28px; border-radius:6px; border:1px solid ${esc(res.color)}; display:inline-flex; align-items:center; justify-content:center; color:${esc(res.color)}; font-family:Orbitron,sans-serif; font-size:12px; font-weight:700; flex-shrink:0;">${esc(res.name[0])}</span>`;
            $card.find("strong").first().before(avHtml).css("margin-left", "7px");
            $card.on("click", (e) => { if (!$(e.target).closest("button").length) openResolvedEntity(res, playerMode); });
        });

        $v42.find(".v42-clean-sec").each(function () {
            const $sec = $(this);
            if (!/RELAÇÕES\s*&\s*CONHECIMENTO/i.test($sec.find(".v42-clean-h").text())) return;
            $sec.find("strong, b").each(function () {
                const $el = $(this);
                const $card = $el.closest("div");
                if (!$card.length || $card.data("hrRelStyled")) return;
                const res = resolveDbEntity($el.text().trim(), d);
                if (!res) return;
                $card.data("hrRelStyled", true);
                const mask = playerMode && res.hidden;
                $card.css({ "border-left": `3.5px solid ${mask ? "#f59e0b" : res.color}`, "cursor": "pointer" });
                if (res.avatar && !$card.find("img").length) {
                    $card.prepend(`<img src="${esc(res.avatar)}" class="${mask ? "v53-sil-img" : ""}" style="width:34px; height:34px; border-radius:6px; object-fit:cover; border:1px solid ${esc(mask ? "#f59e0b" : res.color)}; margin-right:8px; vertical-align:middle;" />`);
                }
                if (mask) $el.text("??? [CLASSIFICADO]");
                $card.on("click", (e) => { if (!$(e.target).closest("button").length) openResolvedEntity(res, playerMode); });
            });
        });
    }

    function upgradeBondsSubbar($v42, playerObj, canGmEdit, playerMode, d) {
        const $bar = $v42.find(".v44-subbar > div").first();
        if (!$bar.length) return;
        if (!Array.isArray(playerObj.reputations)) playerObj.reputations = [];

        if (!$bar.find("#hr-rep-subtab").length) {
            const $repTab = $(`<button type="button" class="at31-btn" id="hr-rep-subtab">⭐ Reputações (${playerObj.reputations.length})</button>`);
            $repTab.on("click", () => {
                $bar.find("button").removeClass("active");
                $repTab.addClass("active");
                renderPlayerReputationsTab($v42.find("#v44-inner-body"), playerObj, canGmEdit, playerMode, $repTab);
            });
            $bar.append($repTab);
        }

        const $search = $v42.find("#v44-b-search");
        if ($search.length && !$search.data("hrFacSearch")) {
            $search.data("hrFacSearch", true);
            $search.attr("placeholder", "Pesquisar NPC, Agente ou Facção para adicionar aos Vínculos...");
            $search.on("input", function () {
                const q = norm($(this).val());
                if (!q) return;
                setTimeout(() => {
                    const $drop = $v42.find("#v44-b-drop");
                    if (!$drop.length) return;
                    getData().factions.filter(f => (game.user.isGM || f.visibility !== "gm") && norm(f.name).includes(q)).slice(0, 5).forEach(f => {
                        if ($drop.find(`[data-hr-fac="${esc(norm(f.name))}"]`).length) return;
                        const av = getAvatar(f);
                        const $row = $(`
                            <div class="v44-drop-item" data-hr-fac="${esc(norm(f.name))}">
                                ${av ? `<img src="${esc(av)}" style="width:28px;height:28px;border-radius:6px;object-fit:cover;border:1px solid ${esc(f.color || "#00e5ff")};" />` : `<span style="width:28px;height:28px;border-radius:6px;border:1px solid ${esc(f.color || "#00e5ff")};display:inline-flex;align-items:center;justify-content:center;color:${esc(f.color || "#00e5ff")};font-weight:700;">${esc(f.name[0])}</span>`}
                                <div style="flex:1;"><strong style="color:#fff;font-size:12.5px;">${esc(f.name)}</strong><div style="font-size:10.5px;color:${esc(f.color || "#00e5ff")};">Facção • ${esc(f.locationName || "Global")}</div></div>
                                <span style="font-size:11px;color:#00e5ff;">+ Vincular</span>
                            </div>
                        `);
                        $row.on("click", async () => {
                            const fresh = getData();
                            const pc = fresh.players.find(p => norm(p.name) === norm(playerObj.name));
                            if (pc) {
                                if (!Array.isArray(pc.bonds)) pc.bonds = [];
                                if (!pc.bonds.some(b => norm(b.targetName) === norm(f.name))) {
                                    pc.bonds.unshift({ id: foundry.utils.randomID(5), targetName: f.name, love: 1, hate: 0, note: "" });
                                    await saveData(fresh);
                                }
                            }
                            $search.val(""); $drop.hide();
                            $v42.find(".v43-extra-tab[data-v43='bonds']").trigger("click");
                        });
                        $drop.prepend($row);
                    });
                }, 40);
            });
        }
    }

    function renderPlayerReputationsTab($box, playerObj, canGmEdit, playerMode, $tabBtn) {
        const draw = () => {
            const d = getData();
            const freshPc = d.players.find(p => norm(p.name) === norm(playerObj.name)) || playerObj;
            if (!Array.isArray(freshPc.reputations)) freshPc.reputations = [];
            if ($tabBtn?.length) $tabBtn.text(`⭐ Reputações (${freshPc.reputations.length})`);

            const allTargets = [...d.factions.map(f => f.name), ...d.npcs.map(n => n.name), ...d.items.map(i => i.name)];
            $box.html(`
                <datalist id="hr-rep-targets">${allTargets.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
                ${canGmEdit ? `
                    <div style="display:grid; grid-template-columns:1.4fr 80px 1.6fr auto; gap:7px; background:rgba(4,12,22,0.88); border:1px solid rgba(0,229,255,0.28); padding:10px; border-radius:6px;">
                        <input type="text" list="hr-rep-targets" id="hr-rt-nm" class="at31-field" placeholder="Facção, NPC ou Local..." />
                        <input type="number" id="hr-rt-val" class="at31-field" min="-100" max="100" value="15" />
                        <input type="text" id="hr-rt-note" class="at31-field" placeholder="Motivo / feito..." />
                        <button type="button" class="at31-btn green" id="hr-rt-add">+ Definir</button>
                    </div>
                ` : `<div style="font-size:12px; color:#94a3b8;">Reputação individual de <strong>${esc(freshPc.name)}</strong> com facções, figuras e regiões.</div>`}
                <div class="hr-grid" id="hr-rep-grid"></div>
            `);

            const $grid = $box.find("#hr-rep-grid");
            if (!freshPc.reputations.length) {
                $grid.html(`<div style="color:#64748b; font-size:12.5px; font-style:italic; padding:18px;">Nenhuma reputação individual registrada ainda.</div>`);
            } else {
                freshPc.reputations.forEach((r, idx) => {
                    const res = resolveDbEntity(r.targetName, d);
                    const meta = getRepMeta(r.value);
                    const col = res?.color || meta.color;
                    const mask = playerMode && res?.hidden;
                    const avHtml = res?.avatar ? `<img src="${esc(res.avatar)}" class="${mask ? "v53-sil-img" : ""}" loading="lazy" />` : esc((r.targetName || "?")[0].toUpperCase());

                    const $card = $(`
                        <div class="hr-card" style="--hr-col:${esc(col)};">
                            <div class="hr-av hr-open-ent">${avHtml}</div>
                            <div style="flex:1; min-width:0;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                                    <strong class="hr-open-ent" style="color:#fff; font-size:13.5px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${mask ? "??? [CLASSIFICADO]" : esc(res?.name || r.targetName)}</strong>
                                    <span style="font-family:Orbitron,sans-serif; font-size:11.5px; font-weight:700; color:${meta.color};">${r.value > 0 ? `+${r.value}` : r.value}</span>
                                </div>
                                <div style="font-size:10.5px; color:${meta.color}; font-weight:700;">${meta.label}${res ? ` • ${esc(res.sub)}` : ""}</div>
                                ${r.note ? `<div style="font-size:11.5px; color:#cbd5e1; margin-top:3px;">${esc(r.note)}</div>` : ""}
                                ${canGmEdit ? `
                                    <div style="display:flex; gap:4px; margin-top:7px;">
                                        <button type="button" class="at31-btn danger hr-rep-btn hr-r-d" data-d="-5">−5</button>
                                        <button type="button" class="at31-btn hr-rep-btn hr-r-d" data-d="-1">−</button>
                                        <button type="button" class="at31-btn hr-rep-btn hr-r-d" data-d="1">+</button>
                                        <button type="button" class="at31-btn green hr-rep-btn hr-r-d" data-d="5">+5</button>
                                        <button type="button" class="at31-btn danger hr-rep-btn hr-r-rm" style="margin-left:auto !important;">✕</button>
                                    </div>
                                ` : ""}
                            </div>
                        </div>
                    `);
                    if (res) $card.find(".hr-open-ent").on("click", () => openResolvedEntity(res, playerMode));
                    if (canGmEdit) {
                        $card.find(".hr-r-d").on("click", async function (e) {
                            e.stopPropagation();
                            const fresh = getData();
                            const pc = fresh.players.find(p => norm(p.name) === norm(playerObj.name));
                            if (!pc?.reputations?.[idx]) return;
                            pc.reputations[idx].value = Math.max(-100, Math.min(100, (Number(pc.reputations[idx].value) || 0) + parseInt($(this).data("d"), 10)));
                            await saveData(fresh); draw();
                        });
                        $card.find(".hr-r-rm").on("click", async (e) => {
                            e.stopPropagation();
                            const fresh = getData();
                            const pc = fresh.players.find(p => norm(p.name) === norm(playerObj.name));
                            if (pc?.reputations) { pc.reputations.splice(idx, 1); await saveData(fresh); draw(); }
                        });
                    }
                    $grid.append($card);
                });
            }

            $box.find("#hr-rt-add").on("click", async () => {
                const nm = $box.find("#hr-rt-nm").val().trim();
                if (!nm) return ui.notifications.warn("Informe uma Facção, NPC ou Local.");
                const val = Math.max(-100, Math.min(100, parseInt($box.find("#hr-rt-val").val(), 10) || 0));
                const note = $box.find("#hr-rt-note").val().trim();
                const fresh = getData();
                const pc = fresh.players.find(p => norm(p.name) === norm(playerObj.name));
                if (!pc) return;
                if (!Array.isArray(pc.reputations)) pc.reputations = [];
                const ex = pc.reputations.find(x => norm(x.targetName) === norm(nm));
                if (ex) { ex.value = val; if (note) ex.note = note; }
                else pc.reputations.unshift({ id: foundry.utils.randomID(5), targetName: nm, value: val, note });
                await saveData(fresh); draw();
            });
        };
        draw();
    }

    let _hrT = null;
    const runHR = () => {
        if (!document.querySelector(".v42-shell")) return;
        clearTimeout(_hrT);
        _hrT = setTimeout(enhanceV42Profiles, 90);
    };

    Hooks.on("renderDialog", runHR);
    Hooks.on("updateSetting", (s) => { if (s?.key === `${NS}.${DATA_KEY}`) runHR(); });
    $(document).off("click.mvHR").on("click.mvHR", ".v42-subtab, .v44-it, .at31-top-tab", runHR);

    if (game.ready && document.querySelector(".v42-shell")) setTimeout(runHR, 180);
    console.log("Central MV | Reputação, Grupos, Diário & Fama ativos!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 05_central_reputacao_diario.js:", err);
    }
}
