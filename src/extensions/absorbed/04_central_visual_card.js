// Absorvido automaticamente de: Central MV — Visual, Ver Mapa & Card Custom (id: 5SHzn3Mmu5qALWuv)
// Grupo: centralAtlas
export function initCentralVisualCard() {
    try {
// Seu código aqui
// ============================================================================
// CENTRAL MV — VISUAL, VER MAPA DA REGIÃO & CUSTOMIZAÇÃO DE CARD DE AGENTE
// Script independente no MV Script Hub (ativar para todos os usuários)
// ============================================================================
(() => {
    if (window._mvVisualExtrasInstalled) return;
    window._mvVisualExtrasInstalled = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";
    const FLAG_PROFILE = "atlasProfile";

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

    const canEditPlayer = (p) => {
        if (!p) return false;
        if (game.user?.isGM) return true;
        if (p.actorId) {
            const a = game.actors.get(p.actorId);
            if (a?.isOwner) return true;
        }
        if (game.user?.character && norm(game.user.character.name) === norm(p.name)) return true;
        return false;
    };

    // ------------------------------------------------------------------------
    // CSS
    // ------------------------------------------------------------------------
    document.getElementById("mv-vis-extras-css")?.remove();
    const st = document.createElement("style");
    st.id = "mv-vis-extras-css";
    st.textContent = `
        .mvx-gear-btn {
            position: absolute; top: 6px; right: 6px; z-index: 5;
            width: 24px !important; height: 24px !important; padding: 0 !important;
            border-radius: 5px !important; font-size: 12px !important;
            display: flex !important; align-items: center; justify-content: center;
            background: rgba(3, 12, 22, 0.88) !important;
            border: 1px solid rgba(255,255,255,0.28) !important; color: #e2f1ff !important;
            opacity: 0.72; transition: opacity 0.15s, transform 0.15s;
        }
        .mvx-gear-btn:hover { opacity: 1; transform: rotate(30deg); border-color: #00e5ff !important; color: #00e5ff !important; }
        .mvx-loc-btn-col {
            display: flex; flex-direction: column; gap: 6px; align-items: stretch; flex-shrink: 0;
        }
        .mvx-lightbox-vp {
            position: relative; width: 100%; height: 78vh; overflow: hidden;
            background: radial-gradient(circle at center, #061422, #02050a);
            border: 1px solid rgba(0,229,255,0.35); border-radius: 6px; cursor: grab;
            display: flex; align-items: center; justify-content: center;
        }
        .mvx-lightbox-vp.panning { cursor: grabbing; }
        .mvx-lightbox-img {
            max-width: 96%; max-height: 96%; object-fit: contain;
            transform-origin: center center; user-select: none; pointer-events: none;
            transition: transform 0.06s linear;
        }
    `;
    document.head.appendChild(st);

    // ------------------------------------------------------------------------
    // 1. HERANÇA AUTOMÁTICA DE TEMA (FACÇÃO -> FICHA | CONTINENTE RAIZ -> LOCAL)
    // ------------------------------------------------------------------------
    function applyInheritedThemes() {
        const d = getData();
        const facMap = new Map(d.factions.map(f => [norm(f.name), f]));
        const itemMap = new Map(d.items.map(i => [i.id, i]));

        // A) Fichas de NPC / Agente (.v42-shell) herdam a cor/tema da Facção
        $(".v42-shell").each(function () {
            const $sh = $(this);
            if ($sh.data("mvxThemed")) return;
            const topTxt = $sh.find(".v42-top-strip").text();
            if (!topTxt.includes("INDIVÍDUO") && !topTxt.includes("AGENTE")) return;

            const footTxt = $sh.find(".v42-footer-bar").text();
            const m = footTxt.match(/\/\/\s*(.+?)\s*\/\//);
            const name = (m ? m[1] : $sh.find("h1, h2").first().text()).trim();
            if (!name) return;

            const isPc = topTxt.includes("AGENTE");
            const entry = isPc
                ? d.players.find(p => norm(p.name) === norm(name))
                : d.npcs.find(n => norm(n.name) === norm(name));
            if (!entry) return;

            // Respeita se a pessoa já tiver um tema próprio salvo em entry.style
            if (entry.style?.primary || entry.style?.themeId) {
                $sh.data("mvxThemed", true);
                return;
            }

            const fac = facMap.get(norm(entry.factionName || ""));
            if (!fac?.color) return;

            const pri = fac.style?.primary || fac.color;
            const sec = fac.style?.secondary || fac.color;
            $sh.data("mvxThemed", true);
            $sh[0].style.setProperty("--v42-pri", pri);
            $sh[0].style.setProperty("--v42-sec", sec);
            $sh[0].style.setProperty("--c-primary", pri);
            $sh.css("border-color", pri);

            // Aplica o gradiente da facção no topo do dossiê se não houver banner customizado
            const $hero = $sh.find(".v42-hero-clean, .v42-hero").first();
            if ($hero.length && !($hero[0].style.backgroundImage || "").includes("url(")) {
                $hero.css("background", `radial-gradient(ellipse at top right, ${pri}38, #040912 75%)`);
            }
        });

        // B) Dossiês de Local (#loc43-shell) herdam o tema do Continente Raiz
        $("#loc43-shell").each(function () {
            const $sh = $(this);
            if ($sh.data("mvxLocThemed")) return;
            const winTitle = $sh.closest(".app, .application").find(".window-title").text().trim();
            const locName = winTitle.replace(/^Dossiê — /, "").trim();
            const loc = d.items.find(i => norm(i.name) === norm(locName));
            if (!loc) return;

            // Sobe a hierarquia parentId até achar o continente raiz
            let root = loc, guard = 0;
            while (root.parentId && itemMap.has(root.parentId) && guard++ < 8) {
                root = itemMap.get(root.parentId);
            }
            const themeKey = (loc.themeId && loc.themeId !== "dragon") ? loc.themeId : (root.themeId || "dragon");
            const th = d.themes[themeKey];
            if (th?.primary) {
                $sh.data("mvxLocThemed", true);
                $sh[0].style.setProperty("--v42-pri", th.primary);
                $sh[0].style.setProperty("--v42-sec", th.accent || th.primary);
                $sh.css("border-color", th.primary);
            }
        });
    }

    // ------------------------------------------------------------------------
    // 2. BOTÃO "🖼️ VER MAPA / IMAGEM" ACIMA DE "ABRIR MAPA MICRO" (#loc43-shell)
    // ------------------------------------------------------------------------
    function openFullImageLightbox(title, imgUrl) {
        let z = 1, px = 0, py = 0;
        new Dialog({
            title: `Mapa / Visual — ${title}`,
            content: `
                <div style="display:flex; flex-direction:column; gap:8px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span style="font-size:11.5px; color:#94a3b8;">Scroll para Zoom • Arraste para mover</span>
                        <div style="display:flex; gap:5px;">
                            <button type="button" class="at31-btn" id="mvx-lb-out">−</button>
                            <span id="mvx-lb-lbl" style="font-size:11.5px; color:#7dd3fc; min-width:44px; text-align:center; line-height:26px;">100%</span>
                            <button type="button" class="at31-btn" id="mvx-lb-in">+</button>
                            <button type="button" class="at31-btn" id="mvx-lb-rst">◎ 100%</button>
                        </div>
                    </div>
                    <div class="mvx-lightbox-vp" id="mvx-lb-vp">
                        <img src="${esc(imgUrl)}" class="mvx-lightbox-img" id="mvx-lb-img" />
                    </div>
                </div>
            `,
            buttons: {},
            render: (h) => {
                const vp = h.find("#mvx-lb-vp");
                const img = h.find("#mvx-lb-img");
                const apply = () => {
                    img.css("transform", `translate(${px}px, ${py}px) scale(${z})`);
                    h.find("#mvx-lb-lbl").text(`${Math.round(z * 100)}%`);
                };
                vp.on("wheel", (e) => {
                    e.preventDefault();
                    z = Math.max(0.5, Math.min(8, z * (e.originalEvent.deltaY < 0 ? 1.2 : 1 / 1.2)));
                    apply();
                });
                let pan = null;
                vp.on("mousedown", (e) => { if (e.button === 0) { pan = { x: e.clientX, y: e.clientY }; vp.addClass("panning"); } });
                window.addEventListener("mousemove", (e) => {
                    if (!pan) return;
                    px += e.clientX - pan.x; py += e.clientY - pan.y;
                    pan.x = e.clientX; pan.y = e.clientY;
                    apply();
                });
                window.addEventListener("mouseup", () => { pan = null; vp.removeClass("panning"); });
                h.find("#mvx-lb-in").on("click", () => { z = Math.min(8, z * 1.25); apply(); });
                h.find("#mvx-lb-out").on("click", () => { z = Math.max(0.5, z / 1.25); apply(); });
                h.find("#mvx-lb-rst").on("click", () => { z = 1; px = 0; py = 0; apply(); });
            }
        }, { width: Math.min(1120, Math.floor(window.innerWidth * 0.9)), resizable: true }).render(true);
    }

    function injectViewMapButtonInLocation() {
        const d = getData();
        $("#loc43-shell").each(function () {
            const $sh = $(this);
            const $microBtn = $sh.find("#l43-go-micro");
            if (!$microBtn.length || $sh.find("#mvx-view-map-btn").length) return;

            const winTitle = $sh.closest(".app, .application").find(".window-title").text().trim();
            const locName = winTitle.replace(/^Dossiê — /, "").trim();
            const loc = d.items.find(i => norm(i.name) === norm(locName));
            if (!loc) return;

            const linkedScene = loc.sceneId ? game.scenes.get(loc.sceneId) : null;
            const mapImgUrl = (loc.microMap?.bgImg || "").trim()
                || (loc.bannerImg || "").trim()
                || linkedScene?.background?.src
                || linkedScene?.img
                || "";

            if (!mapImgUrl) return;

            // Envolve o botão "Abrir Mapa Micro" em uma coluna e coloca "🖼️ Ver Mapa / Imagem" logo acima
            if (!$microBtn.parent().hasClass("mvx-loc-btn-col")) {
                $microBtn.wrap(`<div class="mvx-loc-btn-col"></div>`);
            }
            const $viewBtn = $(`<button type="button" class="at31-btn green" id="mvx-view-map-btn" style="padding:6px 12px; font-size:12px;">🖼️ Ver Mapa / Imagem</button>`);
            $viewBtn.on("click", (e) => {
                e.stopPropagation();
                openFullImageLightbox(loc.name, mapImgUrl);
            });
            $microBtn.before($viewBtn);
        });
    }

    // ------------------------------------------------------------------------
    // 3. ENGRENAGEM ⚙️ DE CUSTOMIZAÇÃO DIRETA NOS CARDS DE AGENTE (GM + JOGADOR)
    // ------------------------------------------------------------------------
    async function persistAgentCardStyle(playerObj, cardStyle) {
        playerObj.cardStyle = cardStyle;
        playerObj._updatedAt = Date.now();

        if (game.user?.isGM) {
            const fresh = getData();
            const idx = fresh.players.findIndex(p => norm(p.name) === norm(playerObj.name));
            if (idx >= 0) {
                fresh.players[idx].cardStyle = cardStyle;
                await saveData(fresh);
            }
        } else {
            // Salva direto na flag da ficha do jogador (o Salvamento Leve espelha no GM automaticamente!)
            const actor = (playerObj.actorId && game.actors.get(playerObj.actorId)?.isOwner)
                ? game.actors.get(playerObj.actorId)
                : (game.user.character?.isOwner ? game.user.character : null);
            if (actor) {
                const cur = foundry.utils.deepClone(actor.getFlag(NS, FLAG_PROFILE) || playerObj);
                cur.cardStyle = cardStyle;
                cur._updatedAt = Date.now();
                await actor.setFlag(NS, FLAG_PROFILE, cur);
            }
        }
    }

    function openAgentCardCustomizer(playerObj, onSaved) {
        const cs = Object.assign({
            borderColor: "#22c55e",
            bgColor: "#061422",
            bgImg: "",
            borderStyle: "solid",
            badge: `AGENTE // ${playerObj.factionName || "D.R.A.G.O.N."}`,
            cardSummary: playerObj.dragonSummary || ""
        }, playerObj.cardStyle || {});

        const dlg = new Dialog({
            title: `⚙️ Personalizar Card — ${playerObj.name}`,
            content: `
                <div class="drg-hud" style="padding:15px; display:flex; flex-direction:column; gap:10px;">
                    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
                        <div>
                            <div class="drg-sec-title">Cor da Borda</div>
                            <input type="color" id="mvx-c-bdr" value="${esc(cs.borderColor)}" style="width:100%; height:32px;" />
                        </div>
                        <div>
                            <div class="drg-sec-title">Cor de Fundo</div>
                            <input type="color" id="mvx-c-bg" value="${esc(cs.bgColor)}" style="width:100%; height:32px;" />
                        </div>
                        <div>
                            <div class="drg-sec-title">Estilo da Borda</div>
                            <select id="mvx-c-bst" style="width:100%;">
                                <option value="solid" ${cs.borderStyle==="solid"?"selected":""}>Sólida</option>
                                <option value="dashed" ${cs.borderStyle==="dashed"?"selected":""}>Tracejada</option>
                                <option value="double" ${cs.borderStyle==="double"?"selected":""}>Dupla</option>
                                <option value="glow" ${cs.borderStyle==="glow"?"selected":""}>Brilho Neon</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <div class="drg-sec-title">Imagem ou GIF de Fundo do Card (URL opcional)</div>
                        <div style="display:flex; gap:6px;">
                            <input type="text" id="mvx-c-img" class="drg-flex-input" placeholder="https://... (deixe vazio para cor sólida)" value="${esc(cs.bgImg || "")}" />
                            <button type="button" class="drg-btn" id="mvx-c-pick">📁</button>
                        </div>
                    </div>

                    <div>
                        <div class="drg-sec-title">Tag / Cabeçalho do Card</div>
                        <input type="text" id="mvx-c-badge" class="drg-flex-input" value="${esc(cs.badge || "")}" />
                    </div>

                    <div>
                        <div class="drg-sec-title">Mini-Resumo exibido no Card</div>
                        <textarea id="mvx-c-sum" rows="3" style="width:100%;">${esc(cs.cardSummary || "")}</textarea>
                    </div>

                    <div style="display:flex; justify-content:space-between; margin-top:4px;">
                        <button type="button" class="drg-btn danger" id="mvx-c-rst">Restaurar Padrão</button>
                        <button type="button" class="drg-btn green" id="mvx-c-save">💾 Salvar Estilo do Card</button>
                    </div>
                </div>
            `,
            buttons: {},
            render: (h) => {
                h.find("#mvx-c-pick").on("click", () => {
                    new FilePicker({
                        type: "imagevideo",
                        current: h.find("#mvx-c-img").val() || "",
                        callback: (path) => h.find("#mvx-c-img").val(path)
                    }).browse();
                });

                h.find("#mvx-c-rst").on("click", async () => {
                    await persistAgentCardStyle(playerObj, null);
                    ui.notifications.info("Card restaurado para o estilo padrão.");
                    dlg.close();
                    onSaved?.();
                });

                h.find("#mvx-c-save").on("click", async () => {
                    const nextStyle = {
                        borderColor: h.find("#mvx-c-bdr").val(),
                        bgColor: h.find("#mvx-c-bg").val(),
                        borderStyle: h.find("#mvx-c-bst").val(),
                        bgImg: h.find("#mvx-c-img").val().trim(),
                        badge: h.find("#mvx-c-badge").val().trim(),
                        cardSummary: h.find("#mvx-c-sum").val().trim()
                    };
                    await persistAgentCardStyle(playerObj, nextStyle);
                    ui.notifications.info(`Visual do card de "${playerObj.name}" salvo!`);
                    dlg.close();
                    onSaved?.();
                });
            }
        }, { width: 520 });
        dlg.render(true);
    }

    function enhanceAgentCards() {
        const d = getData();
        if (!d.players.length) return;
        const pcMap = new Map(d.players.map(p => [norm(p.name), p]));

        // Procura cards de Agente na Database do Jogador (#v53-pdb-root) e do GM (#f531-gm-db)
        $("#v53-pdb-root .v53-char-card, #f531-gm-db .v53-char-card").each(function () {
            const $card = $(this);
            const topTag = $card.find("div").filter((_, el) => $(el).children().length === 0 && /AGENTE\s*\/\//i.test($(el).text())).first();
            if (!topTag.length && !$card.data("mvxIsAgent")) return;

            const nameEl = $card.find("div[style*='font-size:13.5px'], strong").first();
            const pName = nameEl.text().trim();
            const pObj = pcMap.get(norm(pName));
            if (!pObj) return;
            $card.data("mvxIsAgent", true);

            // Aplica estilo customizado salvo (se houver)
            const cs = pObj.cardStyle;
            if (cs) {
                $card[0].style.setProperty("--c-col", cs.borderColor || "#22c55e");
                $card.css({
                    "border-color": cs.borderColor || "#22c55e",
                    "border-left-color": cs.borderColor || "#22c55e",
                    "border-style": cs.borderStyle === "glow" ? "solid" : (cs.borderStyle || "solid"),
                    "box-shadow": cs.borderStyle === "glow" ? `0 0 16px ${cs.borderColor || "#22c55e"}55` : "",
                    "background": cs.bgImg
                        ? `linear-gradient(90deg, ${cs.bgColor || "#061422"}dd 0%, ${cs.bgColor || "#061422"}99 100%), url('${cs.bgImg}') center/cover no-repeat`
                        : (cs.bgColor || "rgba(6, 20, 34, 0.92)")
                });
                if (cs.badge && topTag.length) topTag.text(cs.badge).css("color", cs.borderColor || "#4ade80");
                if (cs.cardSummary) {
                    const $sum = $card.find(".v53-mini-desc");
                    if ($sum.length) $sum.text(cs.cardSummary);
                    else nameEl.parent().append(`<div class="v53-mini-desc">${esc(cs.cardSummary)}</div>`);
                }
            }

            // Injeta botão ⚙️ para o GM ou para o jogador dono da ficha
            if (canEditPlayer(pObj) && !$card.find(".mvx-gear-btn").length) {
                const $gear = $(`<button type="button" class="mvx-gear-btn" title="Personalizar visual deste card">⚙️</button>`);
                $gear.on("click", (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    openAgentCardCustomizer(pObj, () => {
                        // Atualiza imediatamente a aba atual
                        $("#v53-pdb-root").removeData("v53Sig");
                        $("#f531-gm-db").removeData("f531Sig");
                        $(".v53-pill.active").trigger("click");
                    });
                });
                $card.append($gear);
            }
        });
    }

    // ------------------------------------------------------------------------
    // GATILHOS LEVES SOB DEMANDA
    // ------------------------------------------------------------------------
    let _mvxT = null;
    const runExtras = () => {
        if (!document.querySelector(".at31-shell, .v42-shell, #loc43-shell")) return;
        clearTimeout(_mvxT);
        _mvxT = setTimeout(() => {
            applyInheritedThemes();
            injectViewMapButtonInLocation();
            enhanceAgentCards();
        }, 120);
    };

    Hooks.on("renderDialog", runExtras);
    Hooks.on("updateSetting", (s) => { if (s?.key === `${NS}.${DATA_KEY}`) runExtras(); });
    $(document)
        .off("click.mvExtras")
        .on("click.mvExtras", ".at31-top-tab, .v53-pill, .v42-subtab", runExtras);

    if (game.ready && document.querySelector(".at31-shell, .v42-shell, #loc43-shell")) {
        setTimeout(runExtras, 200);
    }

    console.log("Central MV | Visual, Ver Mapa & Card Custom ativos!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 04_central_visual_card.js:", err);
    }
}
