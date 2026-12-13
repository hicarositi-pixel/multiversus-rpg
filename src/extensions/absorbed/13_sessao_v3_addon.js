// Absorvido automaticamente de: Central MV — Sessão v3 Add-On (Mapa de Ação, Pins, Grupos & Entrada RP) (id: tb7GkY3y0v9UI0qC)
// Grupo: sessionAudio
export function initSessaoV3Addon() {
    try {
// Seu código aqui
// ============================================================================
// CENTRAL MV — SESSÃO v3 ADD-ON (MAPA DE AÇÃO, PINS & RELATOS, GRUPOS & ENTRADA RP)
// • Modular: acopla em cima da aba 🎯 SESSÃO v2 + MVAudioEngine + MVTeatroBridge
// • Modal RP escuro com Imagem Customizada + "Colocar no Teatro" só na Aparição
// • Minimizar Locais (▼/▶) + Configurador de Jogadores/Fichas por Grupo
// • Mapa de Ação por Grupo (1 clique, grade tática, pins & raio de alcance)
// • Aba 📌 Pins & Relatos + Pin direto nos Relatos dos Dossiês da Central
// • Biblioteca com envio para Todos, Só Grupo Ativo ou Jogador Específico
// ============================================================================
(() => {
    if (window._mvSessionV3AddonLoaded) return;
    window._mvSessionV3AddonLoaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const DESK_FLAG = "mvSessionDeskV1";
    const DOSSIER_CAST_KEY = "mvDossierCastV2";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => Math.random().toString(36).slice(2, 10);

    // ========================================================================
    // 1. RECEPTOR v3 DE ENTRADA RP & LEITURA DE RELATOS / DOSSIÊS (PARA TODOS)
    // ========================================================================
    let lastV3CastId = "";

    function ensureV3CastCSS() {
        if (document.getElementById("mv-v3-rp-cast-css")) return;
        const st = document.createElement("style");
        st.id = "mv-v3-rp-cast-css";
        st.textContent = `
            #mv-v3-rp-stage {
                position: fixed; inset: 0; z-index: 2147483630;
                background: radial-gradient(circle at center, rgba(6,10,20,0.92) 0%, rgba(1,2,6,0.97) 100%);
                display: flex; flex-direction: column; align-items: center; justify-content: center;
                padding: 24px; text-align: center;
                animation: mvV3RpIn 0.32s ease;
            }
            #mv-v3-rp-stage.leaving { opacity: 0; transition: opacity 0.35s ease; }
            @keyframes mvV3RpIn { from { opacity: 0; transform: scale(1.03); } to { opacity: 1; transform: scale(1); } }
            #mv-v3-rp-stage.cinema::before, #mv-v3-rp-stage.cinema::after {
                content: ""; position: fixed; left: 0; right: 0; height: 9.5vh;
                background: #000; z-index: 1; pointer-events: none;
            }
            #mv-v3-rp-stage.cinema::before { top: 0; border-bottom: 1.5px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 55%, transparent); }
            #mv-v3-rp-stage.cinema::after { bottom: 0; border-top: 1.5px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 55%, transparent); }
            .mv-v3-rp-img {
                max-width: min(380px, 78vw); max-height: 38vh; object-fit: cover;
                border-radius: 10px; border: 2px solid var(--mv-ui-p, #38bdf8);
                box-shadow: 0 0 45px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 55%, transparent), 0 12px 35px #000;
                margin-bottom: 16px; position: relative; z-index: 2;
            }
            .mv-v3-rp-kicker {
                font-family: var(--mv-ui-fh, monospace); font-size: 11px; letter-spacing: 3px;
                color: var(--mv-ui-p, #38bdf8); text-transform: uppercase; margin-bottom: 6px; z-index: 2;
            }
            .mv-v3-rp-title {
                font-family: var(--mv-ui-fh, 'Cinzel', serif); font-size: clamp(24px, 4.2vw, 46px);
                font-weight: 800; color: #fff; text-transform: uppercase; letter-spacing: 2px;
                text-shadow: 0 0 26px var(--mv-ui-p, #38bdf8), 0 4px 12px #000; z-index: 2;
            }
            .mv-v3-rp-quote {
                max-width: 680px; margin-top: 12px; font-size: 15px; line-height: 1.6;
                color: #e2e8f0; font-style: italic; z-index: 2;
            }
            .mv-v3-rp-actions {
                display: flex; gap: 10px; margin-top: 20px; z-index: 3;
            }
            .mv-v3-rp-btn {
                width: auto !important; padding: 7px 14px !important; border-radius: 6px !important;
                background: rgba(255,255,255,0.08) !important;
                border: 1.5px solid var(--mv-ui-p, #38bdf8) !important;
                color: #fff !important; font-family: var(--mv-ui-fh, monospace) !important;
                font-size: 11.5px !important; font-weight: 700 !important; cursor: pointer !important;
            }
            .mv-v3-rp-btn:hover { background: var(--mv-ui-p, #38bdf8) !important; color: #04070e !important; }
            .mv-v3-rp-btn.teatro { border-color: #facc15 !important; color: #fde047 !important; }
            .mv-v3-rp-btn.teatro:hover { background: #facc15 !important; color: #090600 !important; }

            /* Leitor elegante de Relato / Notícia projetado */
            #mv-v3-report-reader {
                position: fixed; inset: 0; z-index: 2147483625;
                background: rgba(2, 4, 10, 0.86); backdrop-filter: blur(5px);
                display: flex; align-items: center; justify-content: center; padding: 20px;
                font-family: var(--mv-ui-fb, 'Share Tech Mono', monospace);
            }
            .mv-v3-rep-card {
                width: min(760px, 94vw); max-height: 88vh; display: flex; flex-direction: column; overflow: hidden;
                background: #060912; border: 2px solid var(--mv-ui-p, #38bdf8); border-radius: 10px;
                box-shadow: 0 24px 80px #000, 0 0 32px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 32%, transparent);
                color: #f1f5f9;
            }
            .mv-v3-rep-hd {
                display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 16px;
                background: linear-gradient(90deg, color-mix(in srgb, var(--mv-ui-p,#38bdf8) 18%, #05070e) 0%, #05070e 100%);
                border-bottom: 1.5px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 50%, transparent);
            }
            .mv-v3-rep-bd { flex: 1; overflow-y: auto; padding: 18px; line-height: 1.65; font-size: 13.5px; }
        `;
        document.head.appendChild(st);
    }

    function openReportReaderModal(val) {
        ensureV3CastCSS();
        document.getElementById("mv-v3-report-reader")?.remove();
        const ov = document.createElement("div");
        ov.id = "mv-v3-report-reader";
        ov.innerHTML = `
            <div class="mv-v3-rep-card">
                <div class="mv-v3-rep-hd">
                    <div>
                        <div style="font-size:10px;color:var(--mv-ui-p,#38bdf8);letter-spacing:1.5px;text-transform:uppercase;">${esc(val.kicker || "ARQUIVO // RELATO")}</div>
                        <strong style="font-family:var(--mv-ui-fh,monospace);font-size:15px;color:#fff;">${esc(val.entryName)}</strong>
                    </div>
                    <button type="button" class="mv-v3-rp-btn" id="mv-v3-rep-x">✕ Fechar</button>
                </div>
                <div class="mv-v3-rep-bd">
                    ${val.img ? `<img src="${esc(val.img)}" style="max-width:100%;max-height:300px;object-fit:contain;border-radius:6px;margin:0 auto 14px;display:block;border:1px solid #334155;" />` : ""}
                    <div style="white-space:pre-line;color:#e2e8f0;">${esc(val.bodyText || val.rpText || "")}</div>
                </div>
            </div>`;
        ov.querySelector("#mv-v3-rep-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        document.body.appendChild(ov);
    }

    function isCurrentUserRecipient(val) {
        if (Array.isArray(val.targetUserIds)) {
            return val.targetUserIds.includes(game.user?.id) || (game.user?.isGM && val.includeGm);
        }
        const t = val.targetUserId || "all";
        return t === "all" || t === game.user?.id;
    }

    function handleV3Cast(val) {
        if (!val?.id || val.id === lastV3CastId || Date.now() - (val.ts || 0) > 20000) return;
        lastV3CastId = val.id;
        if (!isCurrentUserRecipient(val)) return;

        const openTargetContent = () => {
            if (val.kind === "report") {
                openReportReaderModal(val);
            } else if (val.openDossierAfter !== false) {
                window.MVDossierCast?.openLocal?.(val.entryName, val.kind || "npc");
            }
        };

        if (val.style === "direct") {
            openTargetContent();
            return;
        }

        ensureV3CastCSS();
        document.getElementById("mv-v3-rp-stage")?.remove();
        const ov = document.createElement("div");
        ov.id = "mv-v3-rp-stage";
        if (val.style === "cinema") ov.classList.add("cinema");

        const canShowTeatroBtn = game.user?.isGM && val.kind !== "report" && val.kind !== "faction";
        const customImg = (val.customImg || val.img || "").trim();

        if (val.style === "custom_html" && val.customHtml) {
            ov.innerHTML = `
                <div style="max-width:860px;width:92vw;max-height:78vh;overflow:auto;position:relative;z-index:2;">${val.customHtml}</div>
                <div class="mv-v3-rp-actions">
                    ${canShowTeatroBtn ? `<button type="button" class="mv-v3-rp-btn teatro" id="mv-v3-rp-teatro">🎭 Colocar no Teatro</button>` : ""}
                    <button type="button" class="mv-v3-rp-btn" id="mv-v3-rp-go">📖 Abrir Arquivo</button>
                </div>`;
        } else {
            const kicker = val.style === "dragon_alert"
                ? "TERMINAL D.R.A.G.O.N. // ARQUIVO DESCRIPTOGRAFADO"
                : (val.kicker || (val.kind === "report" ? "REGISTRO // RELATO" : "APARIÇÃO IDENTIFICADA"));
            ov.innerHTML = `
                ${customImg ? `<img class="mv-v3-rp-img" src="${esc(customImg)}" />` : ""}
                <div class="mv-v3-rp-kicker">${esc(kicker)}</div>
                <div class="mv-v3-rp-title">${esc(val.entryName)}</div>
                ${val.rpText ? `<div class="mv-v3-rp-quote">"${esc(val.rpText)}"</div>` : ""}
                <div class="mv-v3-rp-actions">
                    ${canShowTeatroBtn ? `<button type="button" class="mv-v3-rp-btn teatro" id="mv-v3-rp-teatro">🎭 Colocar no Teatro</button>` : ""}
                    <button type="button" class="mv-v3-rp-btn" id="mv-v3-rp-go">${val.kind === "report" ? "📰 Ler Relato" : "📖 Abrir Dossiê"}</button>
                </div>`;
        }

        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            ov.classList.add("leaving");
            setTimeout(() => { ov.remove(); openTargetContent(); }, 320);
        };

        const tBtn = ov.querySelector("#mv-v3-rp-teatro");
        if (tBtn) {
            tBtn.onclick = (e) => {
                e.stopPropagation();
                window.MVTeatroBridge?.toggle?.(val.entryName);
                tBtn.textContent = "✔ Enviado ao Teatro";
            };
        }
        ov.querySelector("#mv-v3-rp-go").onclick = (e) => { e.stopPropagation(); finish(); };
        ov.onclick = (e) => { if (e.target === ov) finish(); };
        document.body.appendChild(ov);

        // Se o GM colocou "Colocar no Teatro após a aparição", dispara ao concluir a entrada!
        if (game.user?.isGM && val.autoTeatroAfter && val.kind !== "report") {
            setTimeout(() => {
                if (!window.MVTeatroBridge?.isOnStage?.(window.MVTeatroBridge?.findActor?.(val.entryName)?.id)) {
                    window.MVTeatroBridge?.toggle?.(val.entryName);
                }
            }, (Number(val.durationMs) || 3400) + 150);
        }

        setTimeout(finish, Number(val.durationMs) || 3600);
    }

    function hookBroadcastSettings() {
        const castSet = game.settings.settings.get(`${NS}.${DOSSIER_CAST_KEY}`);
        if (castSet && !castSet._mvV3Wrapped) {
            const orig = castSet.onChange;
            castSet._mvV3Wrapped = true;
            castSet.onChange = (val) => {
                if (val?.v3Handled) return handleV3Cast(val);
                if (typeof orig === "function") orig(val);
            };
        }
        const bcSet = game.settings.settings.get(`${NS}.mvLiveBroadcast`);
        if (bcSet && !bcSet._mvV3Wrapped) {
            const orig = bcSet.onChange;
            bcSet._mvV3Wrapped = true;
            bcSet.onChange = (val) => {
                if (Array.isArray(val?.targetUserIds)) {
                    if (!val.targetUserIds.includes(game.user?.id)) return;
                    val = { ...val, targetUserId: "all" };
                }
                if (typeof orig === "function") orig(val);
            };
        }
    }

    if (game.ready) hookBroadcastSettings();
    else Hooks.once("ready", hookBroadcastSettings);

    if (!game.user?.isGM) return;

    // ========================================================================
    // 2. HELPERS DE DADOS ESTENDIDOS (GRUPOS, MAPA DE AÇÃO, PINS & RECOLHER)
    // ========================================================================
    function getDesk() {
        const raw = game.user.getFlag(NS, DESK_FLAG) || {};
        if (!raw.groupRoster) raw.groupRoster = {};
        if (!raw.groupActionMaps) raw.groupActionMaps = {};
        if (!raw.pinnedReports) raw.pinnedReports = {};
        if (!raw.collapsedBlocks) raw.collapsedBlocks = {};
        return raw;
    }

    async function saveDesk(desk) {
        await game.user.setFlag(NS, DESK_FLAG, desk);
    }

    function getAtlas() {
        const d = game.settings.get(NS, ATLAS_KEY) || {};
        return { factions: d.factions || [], npcs: d.npcs || [], players: d.players || [], items: d.items || [] };
    }

    function getGroupPlayerUserIds(grp) {
        const desk = getDesk();
        const roster = desk.groupRoster[grp] || [];
        return roster.map((r) => r.userId).filter(Boolean);
    }

    function getActionMapForGroup(desk, grp) {
        if (!desk.groupActionMaps[grp]) {
            desk.groupActionMaps[grp] = {
                bgImg: "",
                scaleKm: 100,
                infX: 50,
                infY: 50,
                infRadiusPct: 22,
                infLabel: `Alcance de Influência (${grp})`,
                pins: [] // { id, x, y, title, kind, desc }
            };
        }
        return desk.groupActionMaps[grp];
    }

    // ========================================================================
    // 3. CSS DO ADD-ON v3 (MODAL ESCURO BONITO, MAPA DE AÇÃO, PINS & MINIMIZAR)
    // ========================================================================
    function ensureV3AddonCSS() {
        if (document.getElementById("mv-sd-v3-addon-css")) return;
        const st = document.createElement("style");
        st.id = "mv-sd-v3-addon-css";
        st.textContent = `
            /* Minimizar Local na Mesa (Print 2) */
            .sd-loc-card.is-collapsed .sd-loc-body { display: none !important; }
            .sd-loc-card.is-collapsed .sd-loc-banner { min-height: 54px !important; }

            /* Modal Escuro Temático para Projeção RP & Config Grupo (Print 1 corrigido!) */
            #mv-v3-dark-modal {
                position: fixed; inset: 0; z-index: 2147483615;
                background: rgba(2, 4, 10, 0.82); backdrop-filter: blur(5px);
                display: flex; align-items: center; justify-content: center; padding: 16px;
                font-family: var(--mv-ui-fb, 'Share Tech Mono', monospace);
            }
            .mv-v3-dm-card {
                width: min(560px, 95vw); max-height: 90vh; overflow-y: auto;
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg,#070a12) 96%, #000) 0%, #04060d 100%);
                border: 2px solid var(--mv-ui-p, #38bdf8); border-radius: 10px;
                padding: 16px 18px; color: #f1f5f9; display: flex; flex-direction: column; gap: 10px;
                box-shadow: 0 24px 70px #000, 0 0 30px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 28%, transparent);
            }
            .mv-v3-dm-hd {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p,#38bdf8) 40%, transparent);
                padding-bottom: 8px;
            }
            .mv-v3-dm-hd strong {
                font-family: var(--mv-ui-fh, monospace); font-size: 13.5px; color: var(--mv-ui-p, #38bdf8);
            }
            .mv-v3-dm-field {
                display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: #cbd5e1;
            }
            .mv-v3-dm-field label { font-weight: 700; color: var(--mv-ui-p, #38bdf8); font-size: 10.5px; text-transform: uppercase; }
            .mv-v3-dm-box {
                padding: 9px 11px; border-radius: 7px;
                background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12);
                display: flex; flex-direction: column; gap: 8px;
            }

            /* Mapa de Ação do Grupo (Print 3) */
            .mv-amap-wrap {
                display: grid; grid-template-columns: minmax(0, 1.7fr) 290px; gap: 12px; align-items: start;
            }
            @media (max-width: 960px) { .mv-amap-wrap { grid-template-columns: 1fr; } }
            .mv-amap-board {
                position: relative; width: 100%; height: 470px; border-radius: 8px; overflow: hidden;
                border: 1.5px solid var(--mv-ui-p, #38bdf8);
                background-color: #050811;
                background-image:
                    linear-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(56, 189, 248, 0.08) 1px, transparent 1px);
                background-size: 32px 32px;
                cursor: crosshair; user-select: none;
            }
            .mv-amap-bg {
                position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.48; pointer-events: none;
            }
            .mv-amap-influence {
                position: absolute; transform: translate(-50%, -50%); border-radius: 50%;
                border: 2px dashed var(--mv-ui-p, #38bdf8);
                background: radial-gradient(circle, color-mix(in srgb, var(--mv-ui-p,#38bdf8) 18%, transparent) 0%, color-mix(in srgb, var(--mv-ui-p,#38bdf8) 5%, transparent) 70%, transparent 100%);
                box-shadow: 0 0 24px color-mix(in srgb, var(--mv-ui-p,#38bdf8) 28%, transparent);
                pointer-events: none; transition: width 0.15s, height 0.15s, left 0.15s, top 0.15s;
            }
            .mv-amap-inf-tag {
                position: absolute; top: 8px; left: 50%; transform: translateX(-50%);
                background: rgba(4,7,15,0.88); border: 1px solid var(--mv-ui-p, #38bdf8);
                color: var(--mv-ui-p, #38bdf8); font-size: 9.5px; font-weight: 700;
                padding: 2px 7px; border-radius: 99px; white-space: nowrap;
            }
            .mv-amap-pin {
                position: absolute; transform: translate(-50%, -50%); z-index: 4;
                display: inline-flex; align-items: center; gap: 5px;
                padding: 3px 8px; border-radius: 5px;
                background: rgba(6, 10, 20, 0.94); border: 1.5px solid var(--pin-c, #facc15);
                color: #fff; font-size: 10.5px; font-weight: 700; cursor: pointer;
                box-shadow: 0 4px 12px #000, 0 0 10px color-mix(in srgb, var(--pin-c,#facc15) 45%, transparent);
                white-space: nowrap;
            }
            .mv-amap-pin:hover { transform: translate(-50%, -50%) scale(1.08); z-index: 6; }

            /* Cards de Pins & Relatos (Print 4) */
            .mv-relato-card {
                background: rgba(9, 13, 24, 0.94);
                border: 1px solid rgba(56, 189, 248, 0.35);
                border-left: 3.5px solid var(--rel-c, #38bdf8);
                border-radius: 7px; padding: 10px 12px;
                display: flex; flex-direction: column; gap: 7px;
            }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 4. MODAL ESCURO DE PROJEÇÃO RP (DOSSIÊS & RELATOS + TEATRO SÓ NA APARIÇÃO)
    // ========================================================================
    function openDarkCastModal({ entryName, kind = "npc", defaultImg = "", kicker = "", bodyText = "", defaultTarget = "all" }) {
        ensureV3AddonCSS();
        document.getElementById("mv-v3-dark-modal")?.remove();

        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        const grpUserIds = getGroupPlayerUserIds(grp);
        const actor = kind === "npc" || kind === "player" ? window.MVTeatroBridge?.findActor?.(entryName) : null;
        const charThemes = actor?.flags?.[NS]?.charAudio?.themes || [];

        const playerOpts = (game.users?.contents || []).filter((u) => !u.isGM)
            .map((u) => `<option value="user:${u.id}" ${defaultTarget === u.id ? "selected" : ""}>🎯 Jogador: ${esc(u.name)}</option>`).join("");

        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card">
                <div class="mv-v3-dm-hd">
                    <strong>📢 PROJETAR ${kind === "report" ? "RELATO / NOTÍCIA" : "DOSSIÊ PADRÃO"} — ${esc(entryName)}</strong>
                    <button type="button" class="sd-btn xs danger" id="dm-x">✕</button>
                </div>

                <!-- Ação Instantânea 1-Clique vs Entrada RP -->
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="sd-btn green" id="dm-instant-go" style="flex:1;justify-content:center;padding:8px !important;">
                        ⚡ Abrir Direto Agora (Sem Entrada)
                    </button>
                </div>

                <div class="mv-v3-dm-box">
                    <div class="mv-v3-dm-field">
                        <label>🎯 Destinatários</label>
                        <select id="dm-target" class="sd-sel">
                            <option value="all" ${defaultTarget === "all" ? "selected" : ""}>📢 Todos os Jogadores da Mesa</option>
                            <option value="group" ${grpUserIds.length ? "" : "disabled"}>👥 Só Grupo Ativo: ${esc(grp)} (${grpUserIds.length} jogador(es))</option>
                            ${playerOpts}
                        </select>
                    </div>

                    <div class="mv-v3-dm-field">
                        <label>🎬 Estilo de Entrada RP (Aparição)</label>
                        <select id="dm-style" class="sd-sel">
                            <option value="cinema">🎬 Entrada Cinematográfica (Faixas Pretas + Frase)</option>
                            <option value="dragon_alert">💻 Alerta D.R.A.G.O.N. (Arquivo Descriptografado)</option>
                            <option value="custom_html">✨ Entrada HTML Customizada</option>
                        </select>
                    </div>

                    <div class="mv-v3-dm-field" id="dm-std-fields">
                        <label>🖼️ Link de Imagem Específico para a Entrada (Opcional)</label>
                        <input type="text" id="dm-img" class="sd-inp" value="${esc(defaultImg)}" placeholder="Cole URL de imagem/GIF específica para a entrada..." />
                        <label style="margin-top:4px;">💬 Comando / Texto de Entrada RP</label>
                        <textarea id="dm-rp" class="sd-ta" rows="2" placeholder="Ex: Uma sombra se projeta sobre o salão antes que o arquivo se revele..."></textarea>
                    </div>

                    <div class="mv-v3-dm-field" id="dm-html-field" style="display:none;">
                        <label>✨ Código HTML Customizado da Entrada</label>
                        <textarea id="dm-html" class="sd-ta" rows="4" placeholder="<div style='...'>Sua entrada customizada...</div>"></textarea>
                    </div>

                    <div style="display:flex;flex-direction:column;gap:6px;margin-top:2px;font-size:11.5px;">
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                            <input type="checkbox" id="dm-open-after" checked /> Abrir o ${kind === "report" ? "Relato completo" : "Dossiê Padrão"} logo após a entrada
                        </label>
                        ${(kind === "npc" || kind === "player") ? `
                        <label id="dm-teatro-row" style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#fde047;">
                            <input type="checkbox" id="dm-auto-teatro" /> 🎭 Colocar no Teatro ao concluir a aparição (e botão na tela)
                        </label>` : ""}
                        ${charThemes.length ? `
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#86efac;">
                            <input type="checkbox" id="dm-play-theme" checked /> 🎵 Tocar Música Tema (${esc(charThemes[0].name)}) abaixando a BGM
                        </label>` : ""}
                    </div>

                    <button type="button" class="sd-btn gold" id="dm-rp-go" style="justify-content:center;padding:8px !important;margin-top:4px;">
                        🎬 Disparar Entrada RP & Projetar
                    </button>
                </div>
            </div>
        `;

        const resolveRecipients = () => {
            const val = ov.querySelector("#dm-target").value;
            if (val === "group") return { targetUserIds: grpUserIds, includeGm: false };
            if (val.startsWith("user:")) return { targetUserIds: [val.slice(5)], includeGm: false };
            return { targetUserId: "all" };
        };

        ov.querySelector("#dm-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        ov.querySelector("#dm-style").onchange = function () {
            const isHtml = this.value === "custom_html";
            ov.querySelector("#dm-html-field").style.display = isHtml ? "flex" : "none";
            ov.querySelector("#dm-std-fields").style.display = isHtml ? "none" : "flex";
        };

        const dispatchCast = async (modeStyle) => {
            const rec = resolveRecipients();
            const customImg = (ov.querySelector("#dm-img")?.value || "").trim();
            const rpText = (ov.querySelector("#dm-rp")?.value || "").trim();
            const customHtml = (ov.querySelector("#dm-html")?.value || "").trim();
            const openDossierAfter = ov.querySelector("#dm-open-after")?.isChecked ?? true;
            const autoTeatroAfter = Boolean(ov.querySelector("#dm-auto-teatro")?.checked);

            if (charThemes.length && ov.querySelector("#dm-play-theme")?.checked) {
                window.MVAudioEngine?.playPriorityTheme?.(charThemes[0].url, `${entryName} — ${charThemes[0].name}`, { loop: true, actor });
            }

            await game.settings.set(NS, DOSSIER_CAST_KEY, {
                id: "v3c-" + uid(),
                v3Handled: true,
                ts: Date.now(),
                ...rec,
                entryName,
                kind,
                img: defaultImg,
                customImg,
                kicker,
                bodyText,
                style: modeStyle,
                rpText,
                customHtml,
                openDossierAfter,
                autoTeatroAfter,
                durationMs: 3600
            });
            ov.remove();
            ui.notifications.info(`📢 "${entryName}" projetado!`);
        };

        ov.querySelector("#dm-instant-go").onclick = () => dispatchCast("direct");
        ov.querySelector("#dm-rp-go").onclick = () => dispatchCast(ov.querySelector("#dm-style").value);

        document.body.appendChild(ov);
    }

    // Sobrescreve o promptCast do v1 com a versão escura bonita + adiciona promptCastReport
    window.MVDossierCast = {
        ...(window.MVDossierCast || {}),
        promptCast(entryName, kind = "npc", defaultTarget = "all") {
            const atlas = getAtlas();
            const list = kind === "faction" ? atlas.factions : (kind === "player" ? atlas.players : atlas.npcs);
            const obj = list.find((x) => norm(x?.name) === norm(entryName));
            if (!obj) return ui.notifications.warn(`"${entryName}" não encontrado na Central.`);
            openDarkCastModal({
                entryName: obj.name,
                kind,
                defaultImg: obj.img || obj.iconImg || "",
                kicker: obj.factionName || "ARQUIVO DE INDIVÍDUO",
                defaultTarget
            });
        },
        promptCastReport(rep, defaultTarget = "all") {
            openDarkCastModal({
                entryName: rep.title,
                kind: "report",
                defaultImg: rep.img || "",
                kicker: `${rep.tag || "RELATO"} • ${rep.locName || "CENTRAL MV"}`,
                bodyText: rep.text || rep.summary || "",
                defaultTarget
            });
        }
    };

    // ========================================================================
    // 5. MODAL DE CONFIGURAÇÃO DE GRUPO & JOGADORES (FICHAS POR GRUPO)
    // ========================================================================
    function openGroupConfigModal(onSaved) {
        ensureV3AddonCSS();
        document.getElementById("mv-v3-dark-modal")?.remove();

        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        const roster = desk.groupRoster[grp] || [];
        const players = (game.users?.contents || []).filter((u) => !u.isGM);
        const charActors = game.actors.contents.filter((a) => a.hasPlayerOwner || a.type === "character").sort((a, b) => a.name.localeCompare(b.name));

        const rowsHtml = players.map((u) => {
            const existing = roster.find((r) => r.userId === u.id);
            const checked = Boolean(existing);
            const selActorId = existing?.actorId || u.character?.id || "";
            return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;background:rgba(0,0,0,0.45);border:1px solid ${checked ? "var(--mv-ui-p,#38bdf8)" : "#1e293b"};border-radius:6px;">
                <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px;font-weight:700;">
                    <input type="checkbox" class="gc-uchk" data-uid="${u.id}" ${checked ? "checked" : ""} />
                    <span>${esc(u.name)}</span>
                </label>
                <select class="sd-sel gc-asel" data-uid="${u.id}" style="max-width:230px;">
                    <option value="">— Ficha nesta campanha —</option>
                    ${charActors.map((a) => `<option value="${a.id}" ${a.id === selActorId ? "selected" : ""}>${esc(a.name)}</option>`).join("")}
                </select>
            </div>`;
        }).join("");

        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card">
                <div class="mv-v3-dm-hd">
                    <strong>⚙️ CONFIGURAR GRUPO: ${esc(grp)}</strong>
                    <button type="button" class="sd-btn xs danger" id="gc-x">✕</button>
                </div>
                <p style="margin:0;font-size:11.5px;color:#94a3b8;">
                    Marque os jogadores que pertencem ao grupo <b>${esc(grp)}</b> e vincule a ficha de cada um. Ao trocar de grupo na aba Sessão, a equipe e os envios direcionados mudam automaticamente.
                </p>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:340px;overflow-y:auto;">
                    ${rowsHtml || `<div style="font-size:11.5px;color:#94a3b8;">Nenhum jogador não-GM cadastrado no Foundry.</div>`}
                </div>
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button type="button" class="sd-btn green" id="gc-save">💾 Salvar Equipe do Grupo</button>
                </div>
            </div>`;

        ov.querySelector("#gc-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        ov.querySelector("#gc-save").onclick = async () => {
            const nextRoster = [];
            ov.querySelectorAll(".gc-uchk").forEach((chk) => {
                if (!chk.checked) return;
                const userId = chk.dataset.uid;
                const actorId = ov.querySelector(`.gc-asel[data-uid="${userId}"]`)?.value || "";
                nextRoster.push({ userId, actorId });
            });
            const fresh = getDesk();
            fresh.groupRoster[grp] = nextRoster;
            await saveDesk(fresh);
            ov.remove();
            ui.notifications.info(`⚙️ Equipe do grupo "${grp}" salva (${nextRoster.length} jogador(es))!`);
            if (typeof onSaved === "function") onSaved();
        };
        document.body.appendChild(ov);
    }

    // ========================================================================
    // 6. MAPA DE AÇÃO DEDICADO POR GRUPO (1 CLIQUE — ESTILO PRINT 3)
    // ========================================================================
    function openGroupActionMapOverlay() {
        ensureV3AddonCSS();
        document.getElementById("mv-v3-dark-modal")?.remove();

        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        const amap = getActionMapForGroup(desk, grp);
        let clickMode = "pin"; // "pin" | "influence"

        const PIN_KINDS = {
            objective: { icon: "★", color: "#facc15", label: "Objetivo / Foco" },
            danger:    { icon: "⚠️", color: "#ef4444", label: "Ameaça / Emboscada" },
            ally:      { icon: "🛡️", color: "#22c55e", label: "Aliado / Base" },
            mystery:   { icon: "❓", color: "#38bdf8", label: "Pista / Mistério" }
        };

        const ov = document.createElement("div");
        ov.id = "mv-v3-dark-modal";
        ov.innerHTML = `
            <div class="mv-v3-dm-card" style="width:min(1040px,96vw);">
                <div class="mv-v3-dm-hd">
                    <strong>🗺️ MAPA DE AÇÃO DO GRUPO: ${esc(grp)}</strong>
                    <div class="sd-row">
                        <button type="button" class="sd-btn sm active" id="am-mode-pin">+ Marcar Ponto</button>
                        <button type="button" class="sd-btn sm gold" id="am-mode-inf">🎯 Mover Alcance</button>
                        <button type="button" class="sd-btn sm" id="am-bg-btn">🖼️ Fundo do Mapa</button>
                        <button type="button" class="sd-btn sm gold" id="am-cast-btn">📢 Projetar Mapa</button>
                        <button type="button" class="sd-btn xs danger" id="am-x">✕</button>
                    </div>
                </div>

                <div class="mv-amap-wrap">
                    <div class="mv-amap-board" id="am-board">
                        ${amap.bgImg ? `<img class="mv-amap-bg" src="${esc(amap.bgImg)}" />` : ""}
                        <div class="mv-amap-influence" id="am-inf-ring">
                            <span class="mv-amap-inf-tag" id="am-inf-lbl"></span>
                        </div>
                        <div id="am-pins-layer"></div>
                    </div>

                    <div class="sd-box" style="max-height:470px;overflow-y:auto;">
                        <div class="sd-box-hd"><span>🎯 ALCANCE & PONTOS DA SESSÃO</span></div>
                        <div class="mv-v3-dm-field">
                            <label>Raio de Influência do Grupo (<span id="am-rad-val">${amap.infRadiusPct}</span>% ≈ <span id="am-km-val">${Math.round((amap.infRadiusPct / 100) * amap.scaleKm)}</span> km)</label>
                            <input type="range" id="am-rad-slider" min="6" max="55" step="1" value="${amap.infRadiusPct}" />
                        </div>
                        <div class="mv-v3-dm-field">
                            <label>Escala Total do Setor (km)</label>
                            <input type="number" id="am-scale-in" class="sd-inp" value="${amap.scaleKm}" min="1" />
                        </div>
                        <div style="font-size:10.5px;color:#94a3b8;">
                            Clique no mapa à esquerda para adicionar pontos de sessão ou mover o centro de influência.
                        </div>
                        <div id="am-pins-list" style="display:flex;flex-direction:column;gap:6px;"></div>
                    </div>
                </div>
            </div>`;

        const board = ov.querySelector("#am-board");
        const infRing = ov.querySelector("#am-inf-ring");
        const infLbl = ov.querySelector("#am-inf-lbl");
        const pinsLayer = ov.querySelector("#am-pins-layer");
        const pinsList = ov.querySelector("#am-pins-list");

        const renderMap = () => {
            const dPct = amap.infRadiusPct * 2;
            infRing.style.left = `${amap.infX}%`;
            infRing.style.top = `${amap.infY}%`;
            infRing.style.width = `${dPct}%`;
            infRing.style.paddingBottom = `${dPct}%`; // mantém círculo perfeito proporcional
            const km = Math.round((amap.infRadiusPct / 100) * amap.scaleKm);
            infLbl.textContent = `${amap.infLabel} (~${km} km)`;
            ov.querySelector("#am-rad-val").textContent = amap.infRadiusPct;
            ov.querySelector("#am-km-val").textContent = km;

            pinsLayer.innerHTML = (amap.pins || []).map((p) => {
                const pk = PIN_KINDS[p.kind] || PIN_KINDS.objective;
                return `<div class="mv-amap-pin" data-pid="${p.id}" style="left:${p.x}%;top:${p.y}%;--pin-c:${pk.color};" title="${esc(p.desc || p.title)}">${pk.icon} ${esc(p.title)}</div>`;
            }).join("");

            pinsList.innerHTML = (amap.pins || []).map((p) => {
                const pk = PIN_KINDS[p.kind] || PIN_KINDS.objective;
                return `
                <div style="padding:6px 8px;border-radius:5px;background:rgba(0,0,0,0.45);border:1px solid #1e293b;border-left:3px solid ${pk.color};display:flex;flex-direction:column;gap:3px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="font-size:11px;">${pk.icon} ${esc(p.title)}</strong>
                        <button type="button" class="sd-btn xs danger" data-del-pin="${p.id}">✕</button>
                    </div>
                    ${p.desc ? `<small style="font-size:10px;color:#94a3b8;">${esc(p.desc)}</small>` : ""}
                </div>`;
            }).join("") || `<div style="font-size:10.5px;color:#64748b;">Nenhum ponto marcado neste mapa ainda.</div>`;

            pinsList.querySelectorAll("[data-del-pin]").forEach((b) => {
                b.onclick = async () => {
                    amap.pins = amap.pins.filter((x) => x.id !== b.dataset.delPin);
                    await saveDesk(desk); renderMap();
                };
            });
        };

        ov.querySelector("#am-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        ov.querySelector("#am-mode-pin").onclick = function () {
            clickMode = "pin";
            this.classList.add("active");
            ov.querySelector("#am-mode-inf").classList.remove("active");
        };
        ov.querySelector("#am-mode-inf").onclick = function () {
            clickMode = "influence";
            this.classList.add("active");
            ov.querySelector("#am-mode-pin").classList.remove("active");
        };

        ov.querySelector("#am-rad-slider").oninput = (e) => { amap.infRadiusPct = Number(e.target.value); renderMap(); };
        ov.querySelector("#am-rad-slider").onchange = () => saveDesk(desk);
        ov.querySelector("#am-scale-in").onchange = async (e) => { amap.scaleKm = Math.max(1, Number(e.target.value) || 100); await saveDesk(desk); renderMap(); };

        ov.querySelector("#am-bg-btn").onclick = async () => {
            const url = prompt("Cole a URL da imagem de fundo para o Mapa de Ação (ou deixe vazio para grade limpa):", amap.bgImg || "");
            if (url === null) return;
            amap.bgImg = url.trim();
            await saveDesk(desk);
            let imgEl = board.querySelector(".mv-amap-bg");
            if (amap.bgImg) {
                if (!imgEl) { imgEl = document.createElement("img"); imgEl.className = "mv-amap-bg"; board.prepend(imgEl); }
                imgEl.src = amap.bgImg;
            } else if (imgEl) imgEl.remove();
        };

        ov.querySelector("#am-cast-btn").onclick = async () => {
            const htmlMap = board.outerHTML;
            const grpIds = getGroupPlayerUserIds(grp);
            await game.settings.set(NS, "mvLiveBroadcast", {
                id: "bc-" + uid(), ts: Date.now(),
                targetUserIds: grpIds.length ? grpIds : undefined,
                targetUserId: grpIds.length ? undefined : "all",
                title: `MAPA DE AÇÃO // ${grp}`,
                html: `<div style="position:relative;height:440px;">${htmlMap}</div>`
            });
            ui.notifications.info(`📢 Mapa de Ação projetado para ${grpIds.length ? grp : "todos"}!`);
        };

        board.onclick = async (e) => {
            if (e.target.closest(".mv-amap-pin")) return;
            const r = board.getBoundingClientRect();
            const x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
            const y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;

            if (clickMode === "influence") {
                amap.infX = x; amap.infY = y;
                await saveDesk(desk); renderMap();
                return;
            }

            const title = prompt("Nome do Ponto no Mapa de Ação (ex: Fronteira Atlântida / Emboscada):");
            if (!title?.trim()) return;
            const kindRaw = prompt("Tipo: 1 = Objetivo (★) | 2 = Perigo (⚠️) | 3 = Aliado (🛡️) | 4 = Mistério (❓)", "1");
            const kindMap = { "1": "objective", "2": "danger", "3": "ally", "4": "mystery" };
            const desc = prompt("Nota tática rápida (opcional):", "") || "";
            amap.pins.push({ id: "pin-" + uid(), x, y, title: title.trim(), kind: kindMap[kindRaw] || "objective", desc: desc.trim() });
            await saveDesk(desk); renderMap();
        };

        renderMap();
        document.body.appendChild(ov);
    }

    // ========================================================================
    // 7. SUB-ABA "📌 PINS & RELATOS" + INJEÇÃO DE PIN NOS RELATOS DA CENTRAL (PRINT 4)
    // ========================================================================
    let activePinsView = false;

    function getAllAtlasReports() {
        const atlas = getAtlas();
        const out = [];
        (atlas.items || []).forEach((loc) => {
            const reps = Array.isArray(loc.reports) ? loc.reports : (Array.isArray(loc.relatos) ? loc.relatos : []);
            reps.forEach((r, idx) => {
                out.push({
                    id: r.id || `${loc.id}-rep-${idx}`,
                    locId: loc.id,
                    locName: loc.name || "Local",
                    title: r.title || r.name || "Relato",
                    tag: r.tag || r.category || "RELATO",
                    summary: r.summary || (r.text || "").slice(0, 160),
                    text: r.text || r.content || r.summary || "",
                    img: r.img || loc.img || ""
                });
            });
        });
        return out;
    }

    function renderPinsAndReportsTab(ws) {
        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";
        if (!Array.isArray(desk.pinnedReports[grp])) desk.pinnedReports[grp] = [];
        const pinned = desk.pinnedReports[grp];
        const allAtlasReports = getAllAtlasReports();

        ws.innerHTML = `
            <div class="sd-box" style="margin-bottom:10px;">
                <div class="sd-box-hd">
                    <span>📌 RELATOS & NOTÍCIAS FIXADOS NO GRUPO: ${esc(grp)} (${pinned.length})</span>
                    <div class="sd-row">
                        <button type="button" class="sd-btn sm active" id="pr-new-custom">+ Novo Relato / Notícia Rápida</button>
                        ${allAtlasReports.length ? `<button type="button" class="sd-btn sm gold" id="pr-pick-atlas">📥 Puxar Relato da Central (${allAtlasReports.length})</button>` : ""}
                    </div>
                </div>
                <p style="margin:0;font-size:11px;color:#94a3b8;">
                    Aqui ficam todos os relatos, notícias e pistas separados antecipadamente para o grupo <b>${esc(grp)}</b>. Clique em <b>📢 Projetar</b> para abrir na tela dos jogadores com opção de Entrada RP e link de imagem customizada!
                </p>
            </div>

            <div class="sd-loc-grid">
                ${pinned.map((rep) => {
                    const isAlert = /alerta|flash|perigo|guerra/i.test(rep.tag || "");
                    const col = isAlert ? "#ef4444" : "#38bdf8";
                    return `
                    <div class="mv-relato-card" style="--rel-c:${col};">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:3px;background:rgba(255,255,255,0.08);color:${col};">${esc(rep.tag || "RELATO")}</span>
                            <small style="font-size:10px;color:#94a3b8;">📍 ${esc(rep.locName || "Central MV")}</small>
                        </div>
                        <strong style="font-size:12.5px;color:#fff;">${esc(rep.title)}</strong>
                        <div style="font-size:11px;color:#cbd5e1;line-height:1.45;max-height:72px;overflow:hidden;">${esc(rep.summary || rep.text || "")}</div>
                        <div class="sd-row" style="margin-top:auto;">
                            <button type="button" class="sd-btn xs" data-rep-read="${rep.id}">📖 Ler</button>
                            <button type="button" class="sd-btn xs gold" data-rep-cast="${rep.id}">📢 Projetar c/ Entrada</button>
                            <button type="button" class="sd-btn xs danger" data-rep-del="${rep.id}" style="margin-left:auto;">✕</button>
                        </div>
                    </div>`;
                }).join("") || `<div class="sd-box" style="grid-column:1/-1;text-align:center;color:#94a3b8;">Nenhum relato fixado para este grupo ainda. Abra qualquer Dossiê Geográfico na Central e clique em <b>📌 Sessão</b> no relato, ou crie um novo acima!</div>`}
            </div>
        `;

        ws.querySelector("#pr-new-custom").onclick = () => {
            const title = prompt("Título do Relato / Notícia:");
            if (!title?.trim()) return;
            const tag = prompt("Tag (ex: ALERTA / X-FLASH ou PISTA / BOATO):", "PISTA / BOATO") || "RELATO";
            const locName = prompt("Local / Origem:", grp) || grp;
            const img = prompt("URL de imagem para o relato/entrada (opcional):", "") || "";
            const text = prompt("Texto completo do relato:", "") || "";
            pinned.unshift({ id: "rep-" + uid(), title: title.trim(), tag: tag.trim(), locName: locName.trim(), img: img.trim(), summary: text.slice(0, 160), text });
            saveDesk(desk).then(() => renderPinsAndReportsTab(ws));
        };

        const pickBtn = ws.querySelector("#pr-pick-atlas");
        if (pickBtn) {
            pickBtn.onclick = () => {
                const opts = allAtlasReports.map((r) => `<option value="${esc(r.id)}">[${esc(r.locName)}] ${esc(r.title)}</option>`).join("");
                new Dialog({
                    title: "📥 Fixar Relato da Central MV",
                    content: `<select id="pa-sel" style="width:100%;">${opts}</select>`,
                    buttons: {
                        ok: {
                            label: "📌 Fixar no Grupo",
                            callback: async (html) => {
                                const found = allAtlasReports.find((r) => r.id === html.find("#pa-sel").val());
                                if (!found) return;
                                if (!pinned.some((x) => x.title === found.title)) {
                                    pinned.unshift({ ...found });
                                    await saveDesk(desk);
                                    renderPinsAndReportsTab(ws);
                                }
                            }
                        }
                    },
                    default: "ok"
                }).render(true);
            };
        }

        ws.querySelectorAll("[data-rep-read]").forEach((b) => {
            b.onclick = () => {
                const r = pinned.find((x) => x.id === b.dataset.repRead);
                if (r) openReportReaderModal({ entryName: r.title, kicker: `${r.tag} • ${r.locName}`, img: r.img, bodyText: r.text });
            };
        });
        ws.querySelectorAll("[data-rep-cast]").forEach((b) => {
            b.onclick = () => {
                const r = pinned.find((x) => x.id === b.dataset.repCast);
                if (r) window.MVDossierCast.promptCastReport(r, document.querySelector("#sd-bc-tgt")?.value || "all");
            };
        });
        ws.querySelectorAll("[data-rep-del]").forEach((b) => {
            b.onclick = async () => {
                desk.pinnedReports[grp] = pinned.filter((x) => x.id !== b.dataset.repDel);
                await saveDesk(desk);
                renderPinsAndReportsTab(ws);
            };
        });
    }

    // Injeta botão "📌 Sessão" nos cards de Relatos dentro dos Dossiês Geográficos da Central (Print 4)
    function injectReportPinButtonsInDossiers() {
        document.querySelectorAll("button").forEach((btn) => {
            if (btn.dataset.mvRepPinDone || !/Ler completo/i.test((btn.textContent || "").trim())) return;
            btn.dataset.mvRepPinDone = "1";

            const card = btn.closest("div[style*='border']")?.parentElement || btn.parentElement?.parentElement;
            if (!card || card.querySelector(".mv-sd-rep-pin")) return;

            const pBtn = document.createElement("button");
            pBtn.type = "button";
            pBtn.className = "mv-sd-inline-pin mv-sd-rep-pin";
            pBtn.textContent = "📌 Sessão";
            pBtn.title = "Guardar este relato na aba 📌 Pins & Relatos do Grupo ativo";
            pBtn.onclick = async (e) => {
                e.stopPropagation();
                const desk = getDesk();
                const grp = desk.activeGroup || "Geral";
                if (!Array.isArray(desk.pinnedReports[grp])) desk.pinnedReports[grp] = [];

                const rawLines = (card.innerText || "").split("\n").map((l) => l.trim()).filter(Boolean);
                const tag = rawLines[0] || "RELATO";
                const title = rawLines[2] || rawLines[1] || "Relato da Central";
                const body = rawLines.slice(3, -3).join("\n") || rawLines.join(" ");

                const winTitle = card.closest(".window-app")?.querySelector(".window-title")?.textContent || "";
                const locName = winTitle.replace(/^Dossi[êe]\s*[—-]\s*/i, "").trim() || "Central MV";

                if (!desk.pinnedReports[grp].some((x) => x.title === title)) {
                    desk.pinnedReports[grp].unshift({
                        id: "rep-" + uid(), locName, title, tag, summary: body.slice(0, 170), text: body, img: ""
                    });
                    await saveDesk(desk);
                }
                pBtn.classList.add("pinned");
                pBtn.textContent = "📌 Fixado";
                ui.notifications.info(`📌 Relato "${title}" guardado no grupo ${grp}!`);
            };
            btn.after(pBtn);
        });
    }

    // ========================================================================
    // 8. APRIMORAMENTO DO PAINEL "🎯 SESSÃO" (MINIMIZAR LOCAIS, EQUIPE DO GRUPO & BIBLIOTECA)
    // ========================================================================
    function enhanceSessionDeskUI() {
        ensureV3AddonCSS();
        injectReportPinButtonsInDossiers();

        const pane = document.getElementById("mv-session-desk-pane");
        if (!pane || !pane.closest(".at31-shell.mv-sd-active")) return;

        const desk = getDesk();
        const grp = desk.activeGroup || "Geral";

        // 1) Injeta botões "⚙️ Grupo", "🗺️ Mapa de Ação" e sub-aba "📌 Pins & Relatos" na barra superior
        const topStrip = pane.querySelector(".sd-topstrip");
        if (topStrip && !topStrip.dataset.v3Enhanced) {
            topStrip.dataset.v3Enhanced = "1";
            const navRow = topStrip.children[0];
            const grpRow = topStrip.children[1];

            // Sub-aba 📌 Pins & Relatos
            const pinsCount = (desk.pinnedReports[grp] || []).length;
            const pinsTabBtn = document.createElement("button");
            pinsTabBtn.type = "button";
            pinsTabBtn.className = `sd-btn ${activePinsView ? "active" : ""}`;
            pinsTabBtn.textContent = `📌 Pins & Relatos (${pinsCount})`;
            pinsTabBtn.onclick = () => {
                activePinsView = true;
                navRow.querySelectorAll(".sd-btn").forEach((b) => b.classList.remove("active"));
                pinsTabBtn.classList.add("active");
                const ws = pane.querySelector(".sd-workspace");
                if (ws) renderPinsAndReportsTab(ws);
            };
            navRow.appendChild(pinsTabBtn);

            // Se clicar nas outras sub-abas da v2, sai da vista Pins & Relatos
            navRow.querySelectorAll("[data-sub]").forEach((b) => {
                b.addEventListener("click", () => { activePinsView = false; }, true);
            });

            // Botão ⚙️ Grupo (ao lado do seletor de grupo)
            const addGrpBtn = grpRow?.querySelector("#sd-add-grp");
            if (addGrpBtn) {
                const cfgGrpBtn = document.createElement("button");
                cfgGrpBtn.type = "button";
                cfgGrpBtn.className = "sd-btn sm";
                cfgGrpBtn.textContent = "⚙️ Grupo";
                cfgGrpBtn.title = "Configurar jogadores e fichas deste grupo";
                cfgGrpBtn.onclick = () => openGroupConfigModal(() => {
                    pane.querySelector("#sd-grp-sel")?.dispatchEvent(new Event("change"));
                });
                addGrpBtn.after(cfgGrpBtn);
            }

            // Botão 🗺️ Mapa de Ação (1 clique)
            const mapActBtn = document.createElement("button");
            mapActBtn.type = "button";
            mapActBtn.className = "sd-btn sm gold";
            mapActBtn.textContent = "🗺️ Mapa de Ação";
            mapActBtn.title = "Abrir Mapa de Ação & Alcance de Influência deste Grupo";
            mapActBtn.onclick = openGroupActionMapOverlay;
            grpRow?.appendChild(mapActBtn);
        }

        const ws = pane.querySelector(".sd-workspace");
        if (!ws) return;

        if (activePinsView) {
            if (!ws.querySelector("#pr-new-custom")) renderPinsAndReportsTab(ws);
            return;
        }

        // 2) Minimizar Locais (▼ / ▶) na aba Mesa (Print 2)
        ws.querySelectorAll(".sd-loc-card").forEach((card) => {
            const delBtn = card.querySelector("[data-blk-del]");
            if (!delBtn || card.querySelector(".mv-v3-col-btn")) return;
            const blkId = delBtn.dataset.blkDel;
            const isCol = Boolean(desk.collapsedBlocks[blkId]);
            card.classList.toggle("is-collapsed", isCol);

            const colBtn = document.createElement("button");
            colBtn.type = "button";
            colBtn.className = "sd-btn xs mv-v3-col-btn";
            colBtn.textContent = isCol ? "▶" : "▼";
            colBtn.title = isCol ? "Expandir participantes do local" : "Minimizar participantes do local";
            colBtn.onclick = async (e) => {
                e.stopPropagation();
                const fresh = getDesk();
                const next = !card.classList.contains("is-collapsed");
                card.classList.toggle("is-collapsed", next);
                colBtn.textContent = next ? "▶" : "▼";
                if (next) fresh.collapsedBlocks[blkId] = true;
                else delete fresh.collapsedBlocks[blkId];
                await saveDesk(fresh);
            };
            delBtn.parentElement.insertBefore(colBtn, delBtn);
        });

        // 3) Injeta automaticamente os Jogadores configurados no Grupo ativo na caixa "JOGADORES DA SESSÃO"
        const roster = desk.groupRoster[grp] || [];
        if (roster.length) {
            const playerBoxHd = Array.from(ws.querySelectorAll(".sd-box-hd")).find((h) => /JOGADORES DA SESS[ÃA]O/i.test(h.textContent || ""));
            const playerBox = playerBoxHd?.closest(".sd-box");
            if (playerBox && !playerBox.dataset.v3RosterInjected) {
                playerBox.dataset.v3RosterInjected = "1";
                const listDiv = playerBox.children[1];
                if (listDiv) {
                    const extraRows = roster.map((r) => {
                        const u = game.users.get(r.userId);
                        const a = r.actorId ? game.actors.get(r.actorId) : u?.character;
                        if (!u) return "";
                        const ca = a?.flags?.[NS]?.charAudio || { themes: [] };
                        const onStage = a ? window.MVTeatroBridge?.isOnStage?.(a.id) : false;
                        return `
                        <div class="sd-npc-row" style="flex-wrap:wrap;border-color:color-mix(in srgb,var(--mv-ui-p,#38bdf8) 38%,transparent);">
                            <img src="${esc(a?.img || "icons/svg/mystery-man.svg")}" />
                            <div class="sd-npc-info">
                                <strong>${esc(a?.name || u.name)} <small style="color:var(--mv-ui-p,#38bdf8);">(${esc(u.name)})</small></strong>
                                <small>${(ca.themes || []).length} tema(s) configurado(s)</small>
                            </div>
                            ${a ? `<button type="button" class="sd-btn xs ${onStage ? "green" : ""}" data-v3-teatro="${esc(a.name)}" title="Teatro">🎭</button>
                                   <button type="button" class="sd-btn xs" data-v3-sheet="${a.id}" title="Abrir Ficha">📄</button>` : ""}
                            ${(ca.themes || []).slice(0, 2).map((t) => `<button type="button" class="sd-btn xs gold" data-v3-plth="${esc(t.url)}" data-v3-plnm="${esc((a?.name || u.name) + " — " + t.name)}">🎵 ${esc(t.name.slice(0, 14))}</button>`).join("")}
                        </div>`;
                    }).filter(Boolean).join("");

                    if (extraRows) {
                        if (/Anexe as fichas/i.test(listDiv.textContent || "")) listDiv.innerHTML = extraRows;
                        else listDiv.insertAdjacentHTML("afterbegin", extraRows);

                        listDiv.querySelectorAll("[data-v3-teatro]").forEach((b) => { b.onclick = () => window.MVTeatroBridge?.toggle?.(b.dataset.v3Teatro); });
                        listDiv.querySelectorAll("[data-v3-sheet]").forEach((b) => { b.onclick = () => game.actors.get(b.dataset.v3Sheet)?.sheet?.render(true); });
                        listDiv.querySelectorAll("[data-v3-plth]").forEach((b) => { b.onclick = () => window.MVAudioEngine?.playPriorityTheme?.(b.dataset.v3Plth, b.dataset.v3Plnm, { loop: true }); });
                    }
                }
            }
        }

        // 4) Biblioteca (Print 5): adiciona botão de envio para Só Grupo Ativo / Jogador Específico em cada card
        ws.querySelectorAll("[data-lib-bc]").forEach((bcBtn) => {
            if (bcBtn.dataset.v3LibDone) return;
            bcBtn.dataset.v3LibDone = "1";
            const libId = bcBtn.dataset.libBc;
            const grpUserIds = getGroupPlayerUserIds(grp);

            if (grpUserIds.length) {
                const grpSendBtn = document.createElement("button");
                grpSendBtn.type = "button";
                grpSendBtn.className = "sd-btn sm";
                grpSendBtn.textContent = `👥 Grupo (${grpUserIds.length})`;
                grpSendBtn.title = `Enviar apenas para os jogadores do grupo "${grp}"`;
                grpSendBtn.onclick = async () => {
                    const doc = getDesk().library.find((x) => x.id === libId);
                    if (!doc) return;
                    const isIfr = doc.category === "html_site" || doc.category === "minigame" || /<script|<html/i.test(doc.content || "");
                    await game.settings.set(NS, "mvLiveBroadcast", {
                        id: "bc-" + uid(), ts: Date.now(), targetUserIds: grpUserIds,
                        kind: doc.category === "image" ? "image" : "library",
                        title: doc.title, img: doc.img, text: doc.content, html: doc.content, isIframe: isIfr
                    });
                    ui.notifications.info(`👥 "${doc.title}" enviado apenas para o grupo ${grp}!`);
                };
                bcBtn.after(grpSendBtn);
            }
        });
    }

    if (game.ready) enhanceSessionDeskUI();
    else Hooks.once("ready", enhanceSessionDeskUI);

    Hooks.on("renderApplication", () => setTimeout(enhanceSessionDeskUI, 160));
    setInterval(enhanceSessionDeskUI, 500);

    console.log("Central MV | 🎯 Sessão v3 Add-On (Mapa de Ação, Pins & Relatos, Grupos & Entrada RP) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 13_sessao_v3_addon.js:", err);
    }
}
