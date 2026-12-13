// Absorvido automaticamente de: Central MV — Segurança, Privacidade, Rastreio & Status Vital (id: uEeTLJaSRCpvtwg8)
// Grupo: centralAtlas
export function initCentralSegurancaVital() {
    try {
// ============================================================================
// CENTRAL MV — SEGURANÇA DE BOTÕES, PRIVACIDADE (FICHAS AZUIS & RELATOS),
// DATA REAL / JÁ VISTO / NOTIFICAÇÕES DE LOCAL & SKINS MORTO/DESAPARECIDO
// Criar como NOVO SCRIPT no MV Script Hub (ativar para todos os usuários)
// ============================================================================
(() => {
    if (window._mvSecVitalInstalled) return;
    window._mvSecVitalInstalled = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";
    const FLAG_PROFILE = "atlasProfile";
    const FLAG_SEEN = "mvSeenMap";
    const FLAG_WATCH = "mvWatchedLocs";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    const formatDateTime = (ts) => {
        const d = ts ? new Date(ts) : new Date();
        if (isNaN(d.getTime())) return "";
        const pad = (n) => String(n).padStart(2, "0");
        return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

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

    const saveData = async (d) => {
        if (!game.user?.isGM) return;
        await game.settings.set(NS, DATA_KEY, d);
    };

    const getVitalState = (entry) => {
        if (!entry) return "alive";
        if (entry.vitalState === "dead" || entry.vitalState === "missing") return entry.vitalState;
        const st = norm(entry.status || "");
        if (/\b(morto|morta|falecido|falecida|dead|abatido|executado|caido)\b/.test(st)) return "dead";
        if (/\b(desaparecido|desaparecida|sumido|sumida|missing|mia|paradeiro desconhecido)\b/.test(st)) return "missing";
        return "alive";
    };

    const isOwnerOfPlayerObj = (p) => {
        if (!p) return false;
        if (game.user?.isGM && !isPlayerView()) return true;
        if (p.actorId) {
            const a = game.actors.get(p.actorId);
            if (a?.isOwner) return true;
        }
        if (game.user?.character && norm(game.user.character.name) === norm(p.name)) return true;
        return false;
    };

    // Flags por usuário (Já Visto & Locais Seguidos)
    const getSeenMap = () => foundry.utils.deepClone(game.user?.getFlag?.(NS, FLAG_SEEN) || {});
    const setSeen = async (key, ts) => {
        const m = getSeenMap();
        if (ts === null) delete m[key];
        else m[key] = ts || Date.now();
        await game.user.setFlag(NS, FLAG_SEEN, m);
    };
    const getWatchedLocs = () => foundry.utils.deepClone(game.user?.getFlag?.(NS, FLAG_WATCH) || {});
    const setWatchedLoc = async (locId, tsOrNull) => {
        const m = getWatchedLocs();
        if (tsOrNull === null) delete m[locId];
        else m[locId] = tsOrNull || Date.now();
        await game.user.setFlag(NS, FLAG_WATCH, m);
    };

    // ------------------------------------------------------------------------
    // 1. CSS — SKINS MORTO (P&B INK), DESAPARECIDO (NÉVOA), BADGES NOVO/VISTO
    // ------------------------------------------------------------------------
    document.getElementById("mv-sec-vital-css")?.remove();
    const st = document.createElement("style");
    st.id = "mv-sec-vital-css";
    st.textContent = `
        /* --- SKIN 1: MORTO / FALECIDO (PRETO & BRANCO INK) --- */
        .mv6-card-dead {
            background: linear-gradient(145deg, #121214 0%, #050506 100%) !important;
            border: 1px solid #52525b !important;
            border-left: 4px solid #e4e4e7 !important;
            filter: grayscale(100%) contrast(1.08);
            position: relative;
        }
        .mv6-card-dead img {
            filter: grayscale(100%) contrast(1.38) brightness(0.86) !important;
        }
        .mv6-card-dead::after {
            content: "† MORTO";
            position: absolute; bottom: 6px; right: 8px;
            font-family: 'Orbitron', monospace; font-size: 9px; font-weight: 800; letter-spacing: 1.2px;
            color: #e4e4e7; background: rgba(0,0,0,0.85);
            border: 1px solid #a1a1aa; padding: 1px 6px; border-radius: 3px;
            pointer-events: none;
        }

        /* Ficha Completa (.v42-shell) em modo MORTO — Tema Ink Monocromático */
        .v42-shell.mv6-shell-dead {
            --v42-pri: #e4e4e7 !important;
            --v42-sec: #a1a1aa !important;
            --c-primary: #e4e4e7 !important;
            background:
                repeating-linear-gradient(135deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 7px),
                radial-gradient(circle at top, #18181b 0%, #09090b 65%, #020203 100%) !important;
            border-color: #a1a1aa !important;
            box-shadow: inset 0 0 60px rgba(0,0,0,0.95) !important;
        }
        .v42-shell.mv6-shell-dead img {
            filter: grayscale(100%) contrast(1.32) brightness(0.88) !important;
        }
        .v42-shell.mv6-shell-dead .v42-hero-clean,
        .v42-shell.mv6-shell-dead .v42-hero {
            background: linear-gradient(180deg, rgba(39,39,42,0.55) 0%, #050506 100%) !important;
            border-bottom-color: #71717a !important;
        }
        .mv6-dead-banner {
            background: linear-gradient(90deg, #09090b, #27272a, #09090b);
            border-bottom: 1px solid #71717a;
            color: #f4f4f5; text-align: center; padding: 5px 12px;
            font-family: 'Orbitron', monospace; font-size: 10.5px; font-weight: 800; letter-spacing: 2.5px;
        }

        /* --- SKIN 2: DESAPARECIDO / MIA (NÉVOA ESPECTRAL) --- */
        .mv6-card-missing {
            background: linear-gradient(145deg, rgba(15, 23, 42, 0.92), rgba(7, 11, 20, 0.96)) !important;
            border: 1px dashed #94a3b8 !important;
            border-left: 4px dashed #cbd5e1 !important;
            position: relative;
        }
        .mv6-card-missing img {
            filter: grayscale(72%) sepia(12%) hue-rotate(175deg) brightness(0.88) !important;
            opacity: 0.84;
        }
        .mv6-card-missing::after {
            content: "? DESAPARECIDO";
            position: absolute; bottom: 6px; right: 8px;
            font-family: 'Orbitron', monospace; font-size: 8.5px; font-weight: 800; letter-spacing: 1px;
            color: #cbd5e1; background: rgba(15, 23, 42, 0.92);
            border: 1px dashed #94a3b8; padding: 1px 6px; border-radius: 3px;
            pointer-events: none;
        }
        .v42-shell.mv6-shell-missing {
            --v42-pri: #94a3b8 !important;
            --v42-sec: #cbd5e1 !important;
            border: 1px dashed #94a3b8 !important;
            background: radial-gradient(circle at top, #131c2e 0%, #070b14 70%, #03050a 100%) !important;
        }
        .v42-shell.mv6-shell-missing img {
            filter: grayscale(68%) brightness(0.9) !important;
            opacity: 0.88;
        }
        .mv6-missing-banner {
            background: linear-gradient(90deg, rgba(15,23,42,0.95), rgba(51,65,85,0.65), rgba(15,23,42,0.95));
            border-bottom: 1px dashed #94a3b8;
            color: #e2e8f0; text-align: center; padding: 5px 12px;
            font-family: 'Orbitron', monospace; font-size: 10.5px; font-weight: 700; letter-spacing: 2px;
        }

        /* --- BADGES DE DATA REAL, NOVO, JÁ VISTO & NOTIFICAÇÃO DE LOCAL --- */
        .mv6-meta-bar {
            display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap;
            margin-top: 6px; padding-top: 5px; border-top: 1px solid rgba(255,255,255,0.08);
            font-size: 10px;
        }
        .mv6-new-pill {
            background: rgba(234, 179, 8, 0.22); border: 1px solid #facc15; color: #fef08a;
            padding: 1px 6px; border-radius: 10px; font-weight: 800; font-size: 9.5px; letter-spacing: 0.5px;
        }
        .mv6-seen-btn {
            background: rgba(8, 24, 38, 0.85) !important; border: 1px solid rgba(148,163,184,0.35) !important;
            color: #94a3b8 !important; padding: 1px 7px !important; border-radius: 4px !important;
            font-size: 10px !important; cursor: pointer;
        }
        .mv6-seen-btn.is-seen { border-color: #22c55e !important; color: #86efac !important; background: rgba(5,46,22,0.75) !important; }
        .mv6-vis-pill {
            padding: 1px 7px !important; border-radius: 4px !important; font-size: 10px !important; cursor: pointer;
        }
        .mv6-vis-pill.is-priv { border-color: #f59e0b !important; color: #fde68a !important; background: rgba(66,32,6,0.85) !important; }
        .mv6-vis-pill.is-pub  { border-color: #22c55e !important; color: #86efac !important; background: rgba(5,46,22,0.8) !important; }

        @keyframes mv6pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
        .mv6-loc-alert {
            background: #ef4444; color: #fff; font-size: 9px; font-weight: 800;
            padding: 1px 5px; border-radius: 10px; margin-left: 5px;
            animation: mv6pulse 1.8s infinite; white-space: nowrap;
        }
        .mv6-vital-sel {
            background: #061322; border: 1px solid rgba(0,229,255,0.4); color: #e2f1ff;
            border-radius: 4px; padding: 2px 6px; font-size: 10.5px; font-weight: 700; cursor: pointer;
        }
    `;
    document.head.appendChild(st);

    // ------------------------------------------------------------------------
    // 2. CARIMBO AUTOMÁTICO DE DATA REAL EM RELATOS, NOTAS E FICHAS AZUIS
    // ------------------------------------------------------------------------
    if (game.settings?.set && !game.settings.set._mv6StampWrap) {
        const origSet = game.settings.set.bind(game.settings);
        const wrappedSet = function (ns, key, value, ...rest) {
            if (ns === NS && key === DATA_KEY && value && typeof value === "object") {
                try {
                    const prev = game.settings.get(NS, DATA_KEY) || {};
                    const now = Date.now();
                    const nowLbl = formatDateTime(now);

                    const stampList = (newList, oldList, textKey = "text") => {
                        if (!Array.isArray(newList)) return false;
                        let changedAny = false;
                        const oldMap = new Map((oldList || []).map(x => [x.id || norm(x.title || ""), x]));
                        newList.forEach(item => {
                            if (!item || typeof item !== "object") return;
                            const k = item.id || norm(item.title || "");
                            const old = oldMap.get(k);
                            const changed = !old || (old[textKey] !== item[textKey]) || (old.title !== item.title);
                            if (!item.updatedAt || changed) {
                                item.updatedAt = now;
                                item.updatedLabel = nowLbl;
                                changedAny = true;
                            }
                        });
                        return changedAny;
                    };

                    // Locais -> Relatos & Sub-locais
                    const oldLocMap = new Map((prev.items || []).map(l => [l.id, l]));
                    (value.items || []).forEach(loc => {
                        const oldLoc = oldLocMap.get(loc.id);
                        let locTouched = stampList(loc.reports, oldLoc?.reports, "text");
                        (loc.microMap?.subLocations || []).forEach(sub => {
                            const oldSub = oldLoc?.microMap?.subLocations?.find(s => s.id === sub.id);
                            if (stampList(sub.playerNotes, oldSub?.playerNotes, "text")) locTouched = true;
                        });
                        if (locTouched) {
                            loc.lastActivityAt = now;
                            loc.lastActivityLabel = nowLbl;
                        }
                    });

                    // NPCs, Facções e Agentes -> Notas & Fichas Azuis
                    const stampEntities = (newArr, oldArr) => {
                        const oMap = new Map((oldArr || []).map(x => [x.id || norm(x.name), x]));
                        (newArr || []).forEach(ent => {
                            const old = oMap.get(ent.id || norm(ent.name));
                            stampList(ent.playerNotes, old?.playerNotes, "text");
                            if (Array.isArray(ent.blueSheets)) {
                                ent.blueSheets.forEach(bs => {
                                    // Preset: toda Ficha Azul sem visibilidade definida nasce privada!
                                    if (!bs.visibility) bs.visibility = "private";
                                });
                                stampList(ent.blueSheets, old?.blueSheets, "content");
                            }
                        });
                    };
                    stampEntities(value.npcs, prev.npcs);
                    stampEntities(value.factions, prev.factions);
                    stampEntities(value.players, prev.players);
                } catch {}
            }
            return origSet(ns, key, value, ...rest);
        };
        wrappedSet._mv6StampWrap = true;
        game.settings.set = wrappedSet;
    }

    // ------------------------------------------------------------------------
    // 3. CONFIRMAÇÃO OBRIGATÓRIA NOS 2 BOTÕES PERIGOSOS (PRINT 1)
    // ------------------------------------------------------------------------
    if (!window._mv6DangerConfirmBound) {
        window._mv6DangerConfirmBound = true;
        document.addEventListener("click", (e) => {
            const btn = e.target?.closest?.("button");
            if (!btn || !btn.closest(".at31-shell")) return;
            if (btn._mv6ConfirmedOnce) {
                btn._mv6ConfirmedOnce = false;
                return;
            }

            const txt = (btn.textContent || "").trim();
            const isCleanup = btn.id === "fn46-cleanup" || btn.id === "pc46-cleanup" || /^Limpar Database$/i.test(txt);
            const isPullAll = /Puxar Fichas c\/\s*Arte/i.test(txt);

            if (!isCleanup && !isPullAll) return;

            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            const title = isCleanup ? "⚠ Confirmar: Abrir Limpeza da Database" : "⚠ Confirmar: Puxar Todas as Fichas c/ Arte";
            const msg = isCleanup
                ? "Você clicou em <strong>Limpar Database</strong>. Deseja realmente abrir o painel de exclusão em massa?"
                : `Você clicou em <strong>${esc(txt)}</strong>. Isso pode importar centenas de fichas do Foundry de uma só vez. Tem certeza que deseja continuar?`;

            Dialog.confirm({
                title,
                content: `<p style="font-size:13px; line-height:1.5;">${msg}</p>`,
                yes: () => {
                    btn._mv6ConfirmedOnce = true;
                    btn.click();
                },
                defaultYes: false
            });
        }, true);
    }

    // ------------------------------------------------------------------------
    // 4. PRIVACIDADE + DATA REAL + JÁ VISTO EM FICHAS AZUIS E RELATOS (PRINT 2)
    // ------------------------------------------------------------------------
    async function saveBlueSheetVisibility(playerObj, sheetIdx, nextVis) {
        if (!playerObj?.blueSheets?.[sheetIdx]) return;
        playerObj.blueSheets[sheetIdx].visibility = nextVis;
        playerObj.blueSheets[sheetIdx].updatedAt = Date.now();
        playerObj.blueSheets[sheetIdx].updatedLabel = formatDateTime();

        if (game.user?.isGM) {
            const fresh = getData();
            const pc = fresh.players.find(p => norm(p.name) === norm(playerObj.name));
            if (pc?.blueSheets?.[sheetIdx]) {
                pc.blueSheets[sheetIdx].visibility = nextVis;
                await saveData(fresh);
            }
        } else {
            const actor = (playerObj.actorId && game.actors.get(playerObj.actorId)?.isOwner)
                ? game.actors.get(playerObj.actorId)
                : (game.user.character?.isOwner ? game.user.character : null);
            if (actor) {
                const cur = foundry.utils.deepClone(actor.getFlag(NS, FLAG_PROFILE) || playerObj);
                if (cur.blueSheets?.[sheetIdx]) {
                    cur.blueSheets[sheetIdx].visibility = nextVis;
                    cur.blueSheets[sheetIdx].updatedAt = Date.now();
                    cur.blueSheets[sheetIdx].updatedLabel = formatDateTime();
                    cur._updatedAt = Date.now();
                    await actor.setFlag(NS, FLAG_PROFILE, cur);
                }
            }
        }
    }

    function enhanceBlueSheetsInProfile($v42, playerObj, playerMode) {
        if (!playerObj || !Array.isArray(playerObj.blueSheets)) return;
        const canControl = isOwnerOfPlayerObj(playerObj);
        const seenMap = getSeenMap();

        // Procura a seção ALA DE FICHAS AZUIS (no Dossiê principal e em Vínculos > Documentações)
        $v42.find(".v42-clean-sec").each(function () {
            const $sec = $(this);
            const $h = $sec.find(".v42-clean-h").first();
            if (!/FICHAS AZUIS/i.test($h.text())) return;

            let visibleCount = 0;
            $sec.find(".v41-doc-card").each(function (domIdx) {
                const $card = $(this);
                const cardTitle = $card.find("strong").first().text().trim();
                const bsIdx = playerObj.blueSheets.findIndex(b => norm(b.title || "") === norm(cardTitle));
                const idx = bsIdx >= 0 ? bsIdx : domIdx;
                const bs = playerObj.blueSheets[idx];
                if (!bs) return;

                // Privada por padrão se visibility !== "public"
                const isPublic = bs.visibility === "public";

                // Jogador que NÃO é dono nem GM não pode ver fichas azuis privadas!
                if (!canControl && !isPublic) {
                    $card.remove();
                    return;
                }
                visibleCount++;

                if ($card.find(".mv6-meta-bar").length) return;

                const seenKey = `bs:${playerObj.id || norm(playerObj.name)}:${bs.id || norm(bs.title)}`;
                const itemTs = Number(bs.updatedAt) || 0;
                const isSeen = seenMap[seenKey] && seenMap[seenKey] >= itemTs;
                const dateTxt = bs.updatedLabel || bs.date || "";

                const $bar = $(`
                    <div class="mv6-meta-bar">
                        <div style="display:flex; align-items:center; gap:5px;">
                            ${dateTxt ? `<span style="color:#94a3b8;">🕒 ${esc(dateTxt)}</span>` : ""}
                            ${!isSeen ? `<span class="mv6-new-pill">● NOVO</span>` : ""}
                        </div>
                        <div style="display:flex; align-items:center; gap:4px;">
                            <button type="button" class="mv6-seen-btn ${isSeen ? "is-seen" : ""}" title="Alternar marcação de Já Visto">${isSeen ? "✓ Visto" : "Marcar visto"}</button>
                            ${canControl ? `<button type="button" class="at31-btn mv6-vis-pill ${isPublic ? "is-pub" : "is-priv"}" title="Alternar visibilidade desta Ficha Azul">${isPublic ? "👁️ Pública" : "🔒 Privada"}</button>` : ""}
                        </div>
                    </div>
                `);

                $bar.find(".mv6-seen-btn").on("click", async function (e) {
                    e.stopPropagation();
                    const nowSeen = !$(this).hasClass("is-seen");
                    await setSeen(seenKey, nowSeen ? Math.max(Date.now(), itemTs) : null);
                    $(this).toggleClass("is-seen", nowSeen).text(nowSeen ? "✓ Visto" : "Marcar visto");
                    $bar.find(".mv6-new-pill").toggle(!nowSeen);
                });

                $bar.find(".mv6-vis-pill").on("click", async function (e) {
                    e.stopPropagation();
                    const nextVis = $(this).hasClass("is-pub") ? "private" : "public";
                    await saveBlueSheetVisibility(playerObj, idx, nextVis);
                    const pubNow = nextVis === "public";
                    $(this).toggleClass("is-pub", pubNow).toggleClass("is-priv", !pubNow).text(pubNow ? "👁️ Pública" : "🔒 Privada");
                    ui.notifications.info(`Ficha Azul "${bs.title}" agora está ${pubNow ? "👁️ PÚBLICA (todos veem)" : "🔒 PRIVADA (só você e o Mestre)"}.`);
                });

                // Ao clicar no card para ler, marca automaticamente como visto
                $card.on("click.mv6seen", () => {
                    setSeen(seenKey, Math.max(Date.now(), itemTs));
                    $bar.find(".mv6-seen-btn").addClass("is-seen").text("✓ Visto");
                    $bar.find(".mv6-new-pill").remove();
                });

                $card.find("div[style*='padding']").last().append($bar);
            });

            // Atualiza contagem no título para não entregar que existem fichas privadas
            if (!canControl) {
                $h.find("span").first().text(`Ala de Fichas Azuis — Resumos de Sessão (${visibleCount})`);
                if (visibleCount === 0 && !$sec.find(".mv6-empty-bs").length) {
                    $sec.find(".v41-doc-grid").html(`<span class="mv6-empty-bs" style="font-size:12px; color:#64748b; font-style:italic;">Nenhuma Ficha Azul pública disponível.</span>`);
                }
            }
        });
    }

    function enhanceReportsAndWatchInLocation() {
        const d = getData();
        const playerMode = isPlayerView();
        const seenMap = getSeenMap();
        const watched = getWatchedLocs();

        $("#loc43-shell").each(function () {
            const $sh = $(this);
            const winTitle = $sh.closest(".app, .application").find(".window-title").text().trim();
            const locName = winTitle.replace(/^Dossiê — /, "").trim();
            const loc = d.items.find(i => norm(i.name) === norm(locName));
            if (!loc) return;

            // A) Botão 🔔 Seguir Local no cabeçalho do Dossiê
            const $top = $sh.find(".v42-top-strip");
            if ($top.length && !$top.find("#mv6-watch-btn").length) {
                const isWatching = Boolean(watched[loc.id]);
                const $wBtn = $(`<button type="button" class="at31-btn ${isWatching ? "amber active" : ""}" id="mv6-watch-btn" style="padding:3px 9px; font-size:10.5px; margin-right:6px;" title="Receber alerta visual quando houver novos relatos ou notas neste local">${isWatching ? "🔔 Seguindo Local" : "🔕 Seguir Local"}</button>`);
                $wBtn.on("click", async () => {
                    const cur = getWatchedLocs();
                    const nowWatch = !cur[loc.id];
                    await setWatchedLoc(loc.id, nowWatch ? Date.now() : null);
                    $wBtn.toggleClass("amber active", nowWatch).text(nowWatch ? "🔔 Seguindo Local" : "🔕 Seguir Local");
                    ui.notifications.info(nowWatch ? `Notificações ativadas para "${loc.name}".` : `Notificações desativadas para "${loc.name}".`);
                    refreshWatchedBadges();
                });
                const $close = $top.find("#l43-close, button").last();
                if ($close.length) $close.before($wBtn); else $top.append($wBtn);
            }

            // Se o usuário segue este local e acabou de abri-lo, atualiza timestamp de visita
            if (watched[loc.id] && (loc.lastActivityAt || 0) > watched[loc.id]) {
                setWatchedLoc(loc.id, Date.now()).then(refreshWatchedBadges);
            }

            // B) Visibilidade, Data Real e Já Visto nos Relatos (.mv45-rep-card)
            const reports = Array.isArray(loc.reports) ? loc.reports : [];
            $sh.find(".mv45-rep-card").each(function () {
                const $card = $(this);
                const idx = parseInt($card.data("idx"), 10);
                const rep = reports[idx];
                if (!rep) return;

                const isAuthor = norm(rep.author || "") === norm(game.user?.name || "") || norm(rep.author || "") === norm(game.user?.character?.name || "");
                const canToggle = (game.user?.isGM && !playerMode) || isAuthor;
                const isPriv = rep.visibility === "gm" || rep.visibility === "private";

                // Relato privado: só Mestre e autor veem
                if (playerMode && isPriv && !isAuthor) {
                    $card.remove();
                    return;
                }

                if ($card.find(".mv6-meta-bar").length) return;

                const seenKey = `rep:${loc.id}:${rep.id || norm(rep.title)}`;
                const itemTs = Number(rep.updatedAt) || 0;
                const isSeen = seenMap[seenKey] && seenMap[seenKey] >= itemTs;
                const dateTxt = rep.updatedLabel || rep.date || "";

                const $bar = $(`
                    <div class="mv6-meta-bar">
                        <div style="display:flex; align-items:center; gap:5px;">
                            ${dateTxt ? `<span style="color:#94a3b8;">🕒 ${esc(dateTxt)}</span>` : ""}
                            ${!isSeen ? `<span class="mv6-new-pill">● NOVO</span>` : ""}
                        </div>
                        <div style="display:flex; align-items:center; gap:4px;">
                            <button type="button" class="mv6-seen-btn ${isSeen ? "is-seen" : ""}">${isSeen ? "✓ Visto" : "Marcar visto"}</button>
                            ${canToggle ? `<button type="button" class="at31-btn mv6-vis-pill ${isPriv ? "is-priv" : "is-pub"}">${isPriv ? "🔒 Só GM" : "👁️ Público"}</button>` : ""}
                        </div>
                    </div>
                `);

                $bar.find(".mv6-seen-btn").on("click", async function (e) {
                    e.stopPropagation();
                    const nowSeen = !$(this).hasClass("is-seen");
                    await setSeen(seenKey, nowSeen ? Math.max(Date.now(), itemTs) : null);
                    $(this).toggleClass("is-seen", nowSeen).text(nowSeen ? "✓ Visto" : "Marcar visto");
                    $bar.find(".mv6-new-pill").toggle(!nowSeen);
                });

                $bar.find(".mv6-vis-pill").on("click", async function (e) {
                    e.stopPropagation();
                    const fresh = getData();
                    const tLoc = fresh.items.find(x => x.id === loc.id);
                    if (!tLoc?.reports?.[idx]) return;
                    const nextV = (tLoc.reports[idx].visibility === "gm" || tLoc.reports[idx].visibility === "private") ? "public" : "gm";
                    tLoc.reports[idx].visibility = nextV;
                    if (game.user?.isGM) await saveData(fresh);
                    const nowPriv = nextV === "gm";
                    $(this).toggleClass("is-priv", nowPriv).toggleClass("is-pub", !nowPriv).text(nowPriv ? "🔒 Só GM" : "👁️ Público");
                });

                $card.on("click.mv6seen", () => {
                    setSeen(seenKey, Math.max(Date.now(), itemTs));
                    $bar.find(".mv6-seen-btn").addClass("is-seen").text("✓ Visto");
                    $bar.find(".mv6-new-pill").remove();
                });

                $card.append($bar);
            });
        });
    }

    function refreshWatchedBadges() {
        const d = getData();
        const watched = getWatchedLocs();
        const locByName = new Map(d.items.map(i => [norm(i.name), i]));

        // Árvore do Mapa (.at31-tree-row)
        $(".at31-tree-row").each(function () {
            const $row = $(this);
            $row.find(".mv6-loc-alert").remove();
            const txt = $row.text().trim();
            const loc = d.items.find(i => norm(txt).includes(norm(i.name)));
            if (!loc || !watched[loc.id]) return;
            if ((loc.lastActivityAt || 0) > watched[loc.id]) {
                $row.append(`<span class="mv6-loc-alert" title="Novas atualizações neste local!">🔔 NOVO</span>`);
            }
        });

        // Cards "Por Local" na Database
        $("#v53-pdb-root .v53-fac-block, #f531-gm-db .v53-fac-block").each(function () {
            const $blk = $(this);
            $blk.find(".mv6-loc-alert").remove();
            const nm = $blk.find(".v53-fac-header div[style*='Orbitron']").first().text().trim();
            const loc = locByName.get(norm(nm));
            if (!loc || !watched[loc.id]) return;
            if ((loc.lastActivityAt || 0) > watched[loc.id]) {
                $blk.find(".v53-fac-header div[style*='Orbitron']").first().append(`<span class="mv6-loc-alert">🔔 NOVO</span>`);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 5. SKINS DE MORTO (P&B INK) & DESAPARECIDO (NÉVOA) + SELETOR GM
    // ------------------------------------------------------------------------
    function applyVitalSkinsEverywhere() {
        const d = getData();
        const playerMode = isPlayerView();
        const vitalMap = new Map();
        [...d.npcs, ...d.players].forEach(e => {
            const vs = getVitalState(e);
            if (vs !== "alive") vitalMap.set(norm(e.name), vs);
        });

        // A) Aplica skin nos Cards da Database, Locais, Vínculos e Cenas
        $(".v53-char-card, .v44-bond-row, .hr-card, .v53-scene-chip").each(function () {
            const $el = $(this);
            if ($el.hasClass("is-classified")) return;
            const nm = $el.find("div[style*='font-size:13.5px'], strong").first().text().trim();
            const vs = vitalMap.get(norm(nm)) || "alive";
            $el.toggleClass("mv6-card-dead", vs === "dead").toggleClass("mv6-card-missing", vs === "missing");
        });

        // B) Aplica skin + Seletor Rápido GM + Fichas Azuis nas Fichas Abertas (.v42-shell)
        $(".v42-shell").each(function () {
            const $sh = $(this);
            const topTxt = $sh.find(".v42-top-strip").text();
            const isPc = topTxt.includes("AGENTE");
            const isNpc = topTxt.includes("INDIVÍDUO") || topTxt.includes("NPC");
            if (!isPc && !isNpc) return;

            const footTxt = $sh.find(".v42-footer-bar").text();
            const m = footTxt.match(/\/\/\s*(.+?)\s*\/\//);
            const name = (m ? m[1] : $sh.find("h1, h2").first().text()).trim();
            if (!name) return;

            const list = isPc ? d.players : d.npcs;
            const entry = list.find(x => norm(x.name) === norm(name));
            if (!entry) return;

            // Privacidade & Data Real nas Fichas Azuis
            if (isPc) enhanceBlueSheetsInProfile($sh, entry, playerMode);

            // Aplica Skin na Ficha Inteira
            const vs = getVitalState(entry);
            $sh.toggleClass("mv6-shell-dead", vs === "dead").toggleClass("mv6-shell-missing", vs === "missing");
            $sh.find(".mv6-dead-banner, .mv6-missing-banner").remove();
            if (vs === "dead") {
                $sh.find(".v42-top-strip").after(`<div class="mv6-dead-banner">† REGISTRO POST-MORTEM // FALECIDO †</div>`);
            } else if (vs === "missing") {
                $sh.find(".v42-top-strip").after(`<div class="mv6-missing-banner">? PARADEIRO DESCONHECIDO // DESAPARECIDO ?</div>`);
            }

            // Seletor rápido de Status Vital para o GM
            if (game.user?.isGM && !playerMode && !$sh.find(".mv6-vital-sel").length) {
                const $sel = $(`
                    <select class="mv6-vital-sel" title="Estado Vital (aplica skin especial)">
                        <option value="alive"   ${vs==="alive"?"selected":""}>● Ativo</option>
                        <option value="dead"    ${vs==="dead"?"selected":""}>† Morto (P&B Ink)</option>
                        <option value="missing" ${vs==="missing"?"selected":""}>🌫️ Desaparecido</option>
                    </select>
                `);
                $sel.on("change", async function () {
                    const nextVs = $(this).val();
                    const fresh = getData();
                    const tList = isPc ? fresh.players : fresh.npcs;
                    const t = tList.find(x => norm(x.name) === norm(name));
                    if (!t) return;
                    t.vitalState = nextVs;
                    if (nextVs === "dead") t.status = "Morto";
                    else if (nextVs === "missing") t.status = "Desaparecido";
                    else if (/morto|falecido|desaparecido/i.test(t.status || "")) t.status = "Ativo";
                    await saveData(fresh);
                    ui.notifications.info(`"${t.name}" marcado como ${nextVs === "dead" ? "† MORTO" : (nextVs === "missing" ? "🌫️ DESAPARECIDO" : "● ATIVO")}.`);
                    applyVitalSkinsEverywhere();
                });
                const $anchor = $sh.find(".v53-prof-vis-btn, .v46-link-btn, #v42-gear-tog").first();
                if ($anchor.length) $anchor.before($sel); else $sh.find(".v42-top-strip").append($sel);
            }
        });
    }

    // ------------------------------------------------------------------------
    // GATILHOS LEVES SOB DEMANDA (OBSERVADOR LOCAL EM #l43-body = 0ms, ZERO FLICK)
    // ------------------------------------------------------------------------
    const watchLocationBodies = () => {
        document.querySelectorAll("#loc43-shell #l43-body").forEach((bodyEl) => {
            if (bodyEl.dataset.mv6Watched) return;
            bodyEl.dataset.mv6Watched = "1";
            const obs = new MutationObserver(() => {
                if (bodyEl.querySelector(".mv45-rep-card:not(:has(.mv6-meta-bar))")) {
                    queueMicrotask(() => enhanceReportsAndWatchInLocation());
                }
            });
            obs.observe(bodyEl, { childList: true, subtree: true });
        });
    };

    let _mv6T = null;
    const runMV6 = () => {
        if (!document.querySelector(".at31-shell, .v42-shell, #loc43-shell")) return;
        watchLocationBodies();
        clearTimeout(_mv6T);
        _mv6T = setTimeout(() => {
            watchLocationBodies();
            applyVitalSkinsEverywhere();
            enhanceReportsAndWatchInLocation();
            refreshWatchedBadges();
        }, 70);
    };

    Hooks.on("renderDialog", runMV6);
    Hooks.on("updateSetting", (s) => { if (s?.key === `${NS}.${DATA_KEY}`) runMV6(); });

    // Fase de captura: garante disparo mesmo em abas com stopImmediatePropagation()
    if (!window._mv6CaptureClickBound) {
        window._mv6CaptureClickBound = true;
        document.addEventListener("click", (e) => {
            if (e.target?.closest?.(".at31-top-tab, .v53-pill, .v53-fac-header, .v42-subtab, .v44-it, .mv45-rf, #at31-preview")) {
                setTimeout(runMV6, 40);
            }
        }, true);
    }

    if (game.ready && document.querySelector(".at31-shell, .v42-shell, #loc43-shell")) {
        setTimeout(runMV6, 150);
    }

    console.log("Central MV | Segurança, Privacidade, Rastreio & Status Vital ativos!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 07_central_seguranca_vital.js:", err);
    }
}
