// Absorvido automaticamente de: Multiversus — Patch v6.3 (Sidebar Pro, Fix Abas, Rodinha & Temas) (id: 58El0lsfUnaYNP3t)
// Grupo: chatGlobalUI
export function initChatPatchV63Sidebar() {
    try {
(function mvPatchV63Source() {
        if (window._mvPatchV63Loaded) return;
        window._mvPatchV63Loaded = true;

        const NS = "multiversus-rpg";

        const THEME_SCANNER_ICONS = {
            stp:         "fa-tint",
            gameplay:    "fa-gamepad",
            vazio:       "fa-moon",
            blue_magic:  "fa-hat-wizard",
            seis_olhos:  "fa-eye",
            chamas:      "fa-fire",
            heroking:    "fa-crown",
            hueco_mundo: "fa-skull",
            antimatter:  "fa-atom",
            lobby:       "fa-door-open",
            terminal:    "fa-microchip"
        };

        function detectThemeKey() {
            const saved = game.user?.getFlag?.(NS, "mainUiTheme") || localStorage.getItem("mv_account_theme_v2") || "auto";
            if (saved && saved !== "auto") return saved;
            return game.user?.character?.flags?.[NS]?.sheetConfig?.theme || "terminal";
        }

        function openCentralMV() {
            const goMapTab = () => {
                setTimeout(() => {
                    const mapBtn = Array.from(document.querySelectorAll(".at31-shell button"))
                        .find((b) => /^MAPA$/i.test((b.textContent || "").trim()));
                    if (mapBtn && !mapBtn.classList.contains("active")) mapBtn.click();
                }, 220);
            };

            // 1) Se a Central MV já estiver aberta, traz pra frente e foca no MAPA
            const existing = document.querySelector(".at31-shell");
            if (existing) {
                const appId = Number(existing.closest(".window-app, .application")?.dataset?.appid);
                if (appId && ui.windows?.[appId]) ui.windows[appId].bringToTop();
                goMapTab();
                return;
            }

            // 2) Procura o botão flutuante verde "MV" na tela (funciona p/ GM e Jogadores!)
            let mvBtn = document.querySelector("#mv-atlas-btn, .at31-open-btn, [id*='atlas-btn'], [id*='central-mv']");
            if (!mvBtn) {
                const match = Array.from(document.querySelectorAll("button, div, a, span")).find((el) => {
                    if (el.closest("#sidebar, .window-app, .macro-scanner-root, #chat-notifications")) return false;
                    const txt = (el.textContent || "").replace(/\s+/g, "").trim();
                    const title = (el.title || "").toLowerCase();
                    return txt === "MV" || txt === "MV.." || title.includes("central multiversus") || title.includes("atlas hologr");
                });
                if (match) mvBtn = match.closest("button, a, div[id], div[style*='cursor']") || match;
            }
            if (mvBtn) {
                mvBtn.click();
                goMapTab();
                return;
            }

            // 3) Fallback por função global, se exposta pelo Atlas
            for (const fn of ["openMVAtlas", "openCentralMV", "openAtlasHolografico"]) {
                if (typeof window[fn] === "function") { window[fn](); goMapTab(); return; }
            }
            if (typeof window.MVAtlas?.open === "function") { window.MVAtlas.open(); goMapTab(); return; }

            ui.notifications?.warn("Botão MV da Central não encontrado na tela.");
        }

        function ensureV63CSS() {
            document.getElementById("mv-patch-v62-css")?.remove();
            if (document.getElementById("mv-patch-v63-css")) return;
            const st = document.createElement("style");
            st.id = "mv-patch-v63-css";
            st.textContent = `
                /* ============================================================
                   1. FIX DEFINITIVO: #chat NUNCA VAZA EM ATORES / CENAS / ITENS
                   ============================================================ */
                body.mv-ui-themed #sidebar #chat:not(.active),
                body.mv-ui-themed #sidebar-content #chat:not(.active),
                body.mv-ui-themed section#chat:not(.active),
                body.mv-ui-themed #chat:not(.active) {
                    display: none !important;
                    visibility: hidden !important;
                    height: 0 !important;
                    overflow: hidden !important;
                }
                body.mv-ui-themed #sidebar #chat.active,
                body.mv-ui-themed #sidebar-content #chat.active {
                    display: flex !important;
                    flex-direction: column !important;
                    visibility: visible !important;
                }

                /* ============================================================
                   2. TRILHO DE ÍCONES (#sidebar-tabs) SEPARADO E TEMATIZADO
                   ============================================================ */
                body.mv-ui-themed #sidebar {
                    background: transparent !important;
                    border: none !important;
                    box-shadow: none !important;
                    gap: 6px !important;
                }
                body.mv-ui-themed #sidebar-tabs {
                    background: color-mix(in srgb, var(--mv-ui-bg, #05070e) 95%, #000) !important;
                    border: 1.5px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 60%, transparent) !important;
                    border-radius: var(--mv-ui-rad, 8px) !important;
                    padding: 5px 4px !important;
                    margin: 6px 0 6px 6px !important;
                    gap: 4px !important;
                    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.85), inset 0 0 12px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 14%, transparent) !important;
                    flex-shrink: 0 !important;
                }
                body.mv-ui-themed #sidebar.collapsed #sidebar-tabs {
                    margin: 6px 6px 6px 0 !important;
                }
                body.mv-ui-themed #sidebar-tabs button,
                body.mv-ui-themed #sidebar-tabs .item,
                body.mv-ui-themed #sidebar-tabs a {
                    border-radius: var(--mv-ui-rad, 5px) !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 18%, transparent) !important;
                    color: color-mix(in srgb, var(--mv-ui-text, #cbd5e1) 78%, transparent) !important;
                    background: rgba(255, 255, 255, 0.03) !important;
                    transition: all 0.15s ease !important;
                }
                body.mv-ui-themed #sidebar-tabs button:hover,
                body.mv-ui-themed #sidebar-tabs .item:hover,
                body.mv-ui-themed #sidebar-tabs a:hover {
                    border-color: var(--mv-ui-p, #38bdf8) !important;
                    color: var(--mv-ui-p, #38bdf8) !important;
                    background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 16%, transparent) !important;
                }
                body.mv-ui-themed #sidebar-tabs button.active,
                body.mv-ui-themed #sidebar-tabs button[aria-pressed="true"],
                body.mv-ui-themed #sidebar-tabs .item.active,
                body.mv-ui-themed #sidebar-tabs a.active {
                    background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 26%, #050811) !important;
                    border-color: var(--mv-ui-p, #38bdf8) !important;
                    color: var(--mv-ui-p, #38bdf8) !important;
                    box-shadow: 0 0 12px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 50%, transparent) !important;
                }

                /* Painel interno da sidebar com a linha temática limpa na borda esquerda */
                body.mv-ui-themed #sidebar-content {
                    background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 95%, #000) !important;
                    border-left: 2.5px solid var(--mv-ui-p, #38bdf8) !important;
                    box-shadow: -8px 0 28px rgba(0, 0, 0, 0.8) !important;
                    position: relative !important;
                }

                /* ============================================================
                   3. CHAT RÁPIDO ANCORADO EMBAIXO (SEMPRE VISÍVEL, SEM HOVER)
                      + #roll-privacy COMPACTO SEM ESTOURAR A BORDA
                   ============================================================ */
                body.mv-ui-themed #chat-notifications {
                    opacity: 1 !important;
                    display: flex !important;
                    flex-direction: column !important;
                    justify-content: flex-end !important;
                    padding: 0 10px 10px 0 !important;
                    gap: 6px !important;
                    pointer-events: none !important;
                }
                body.mv-ui-themed #chat-notifications > * {
                    pointer-events: auto !important;
                }
                body.mv-ui-themed #chat-notifications #chat-form,
                body.mv-ui-themed #chat-notifications .chat-form {
                    opacity: 1 !important;
                    margin-top: auto !important;
                    margin-bottom: 0 !important;
                    background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 92%, #000) !important;
                    border: 1.5px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 55%, transparent) !important;
                    border-radius: var(--mv-ui-rad, 8px) !important;
                    padding: 6px !important;
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.88) !important;
                }
                body.mv-ui-themed #sidebar.collapsed #roll-privacy,
                body.mv-ui-themed #sidebar-tabs #roll-privacy {
                    position: relative !important;
                    display: flex !important;
                    flex-direction: column !important;
                    align-items: center !important;
                    width: 34px !important;
                    padding: 3px 2px !important;
                    margin: 4px auto 0 !important;
                    gap: 3px !important;
                    background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 95%, #000) !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 50%, transparent) !important;
                    border-radius: var(--mv-ui-rad, 6px) !important;
                    box-sizing: border-box !important;
                    overflow: hidden !important;
                }
                body.mv-ui-themed #sidebar.collapsed #roll-privacy button,
                body.mv-ui-themed #sidebar-tabs #roll-privacy button {
                    width: 28px !important;
                    height: 28px !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    display: inline-flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                }

                

                /* MV-WHISPER-HDR-FIX */
                body.mv-ui-themed li.chat-message .message-header {
                    display: flex !important;
                    flex-wrap: wrap !important;
                    align-items: flex-start !important;
                    gap: 4px 8px !important;
                }
                body.mv-ui-themed li.chat-message .message-header .message-sender {
                    flex: 1 1 140px !important;
                    min-width: 140px !important;
                    white-space: normal !important;
                    word-break: normal !important;
                    overflow-wrap: break-word !important;
                }
                body.mv-ui-themed li.chat-message .message-header .message-metadata {
                    flex: 0 0 auto !important;
                    margin-left: auto !important;
                }
                body.mv-ui-themed li.chat-message .message-header .whisper-to {
                    flex: 1 0 100% !important;
                    width: 100% !important;
                    order: 99 !important;
                    margin-top: 2px !important;
                    padding-top: 4px !important;
                    border-top: 1px dashed rgba(255, 255, 255, 0.14) !important;
                    font-size: 10.5px !important;
                    opacity: 0.85 !important;
                }
                /* MV-WHISPER-HDR-END */

                /* ============================================================
                   4. TEMA GLOBAL EM TODAS AS ABAS (ATORES, CENAS, ITENS, ETC.)
                   ============================================================ */
                body.mv-ui-themed #sidebar .tab.sidebar-tab,
                body.mv-ui-themed #sidebar .directory {
                    background: transparent !important;
                    color: var(--mv-ui-text, #f1f5f9) !important;
                    font-family: var(--mv-ui-fb, monospace) !important;
                }
                body.mv-ui-themed #sidebar .directory-header {
                    padding: 6px !important;
                    border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 32%, transparent) !important;
                    background: rgba(0, 0, 0, 0.3) !important;
                }
                body.mv-ui-themed #sidebar .directory-header .action-buttons button,
                body.mv-ui-themed #sidebar .directory-footer button {
                    background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 12%, rgba(8, 12, 20, 0.9)) !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 52%, transparent) !important;
                    color: var(--mv-ui-text, #f8fafc) !important;
                    font-family: var(--mv-ui-fh, monospace) !important;
                    border-radius: var(--mv-ui-rad, 5px) !important;
                }
                body.mv-ui-themed #sidebar .directory-header .action-buttons button:hover,
                body.mv-ui-themed #sidebar .directory-footer button:hover {
                    background: var(--mv-ui-p, #38bdf8) !important;
                    color: var(--mv-v6-on-primary, #05070e) !important;
                }
                body.mv-ui-themed #sidebar .directory-header input[type="search"],
                body.mv-ui-themed #sidebar .directory-header input[type="text"] {
                    background: rgba(4, 7, 15, 0.92) !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, #334155) !important;
                    color: var(--mv-ui-text, #f8fafc) !important;
                    border-radius: var(--mv-ui-rad, 5px) !important;
                }
                body.mv-ui-themed #sidebar .folder > .folder-header {
                    background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 12%, rgba(8, 12, 22, 0.92)) !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 30%, transparent) !important;
                    border-left: 3px solid var(--mv-ui-p, #38bdf8) !important;
                    border-radius: var(--mv-ui-rad, 4px) !important;
                    margin: 2px 4px !important;
                }
                body.mv-ui-themed #sidebar .directory-item.entry:hover,
                body.mv-ui-themed #sidebar .directory-item.document:hover {
                    background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 15%, transparent) !important;
                }

                /* ============================================================
                   5. VISUAL EXCLUSIVO POR TEMA (LINHA LATERAL, CHAT & RODINHA)
                   ============================================================ */
                /* VAMPIRO / CASTELO INVERTIDO (stp): Linha de sangue + gota pulsante */
                body[data-mv-theme="stp"] #sidebar-content,
                body[data-mv-theme="stp"] #sidebar-tabs {
                    border-color: #dc2626 !important;
                    box-shadow: -6px 0 26px rgba(220, 38, 38, 0.45), inset 3px 0 16px rgba(153, 27, 27, 0.35) !important;
                }
                body[data-mv-theme="stp"] #sidebar-content::before {
                    content: "";
                    position: absolute; left: -6px; top: 14%; z-index: 25; pointer-events: none;
                    width: 10px; height: 14px;
                    background: radial-gradient(circle at 40% 60%, #ff4d6d 0%, #b91c1c 65%, #450a0a 100%);
                    border-radius: 50% 50% 50% 0;
                    transform: rotate(-45deg);
                    box-shadow: 0 0 12px #ef4444;
                    animation: mvBloodDropV63 3s ease-in-out infinite;
                }
                @keyframes mvBloodDropV63 {
                    0%, 100% { transform: translateY(0) rotate(-45deg) scale(0.95); opacity: 0.85; }
                    50%      { transform: translateY(14px) rotate(-45deg) scale(1.15); opacity: 1; }
                }
                body[data-mv-theme="stp"] li.chat-message {
                    border-left: 4px solid #dc2626 !important;
                    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.78), inset 3px 0 12px rgba(220, 38, 38, 0.16) !important;
                }

                /* ARCADE (gameplay): Bordas pixeladas 16-bit + botões carimbo 3D */
                body[data-mv-theme="gameplay"] #sidebar-content,
                body[data-mv-theme="gameplay"] #sidebar-tabs {
                    border: 3px solid #39ff14 !important;
                    border-radius: 2px !important;
                    box-shadow: -4px 4px 0 #05070c !important;
                }
                body[data-mv-theme="gameplay"] li.chat-message {
                    border-width: 2px !important;
                    border-radius: 2px !important;
                    box-shadow: 4px 4px 0 #05070c !important;
                }
                body[data-mv-theme="gameplay"] .macro-scanner-root .finger-trigger,
                body[data-mv-theme="gameplay"] .macro-scanner-root .m-btn {
                    border-radius: 4px !important;
                    box-shadow: 0 4px 0 #05070c !important;
                }

                /* BLUE MAGIC: Linha mágica ciano-índigo pulsante */
                body[data-mv-theme="blue_magic"] #sidebar-content,
                body[data-mv-theme="blue_magic"] #sidebar-tabs {
                    border-color: #38bdf8 !important;
                    box-shadow: -8px 0 28px rgba(56, 189, 248, 0.5), inset 4px 0 18px rgba(99, 102, 241, 0.28) !important;
                }

                /* VAZIO: Fenda espectral pálida */
                body[data-mv-theme="vazio"] #sidebar-content,
                body[data-mv-theme="vazio"] #sidebar-tabs {
                    border-color: #f8fafc !important;
                    box-shadow: -10px 0 32px rgba(255, 255, 255, 0.26), inset 6px 0 24px rgba(0, 0, 0, 0.92) !important;
                }

                /* CHAMAS: Brasa viva */
                body[data-mv-theme="chamas"] #sidebar-content,
                body[data-mv-theme="chamas"] #sidebar-tabs {
                    border-color: #f97316 !important;
                    box-shadow: -8px 0 30px rgba(249, 115, 22, 0.52) !important;
                }

                /* SEIS OLHOS: Energia infinita ciano-violeta */
                body[data-mv-theme="seis_olhos"] #sidebar-content,
                body[data-mv-theme="seis_olhos"] #sidebar-tabs {
                    border-color: #00e5ff !important;
                    box-shadow: -8px 0 28px rgba(0, 229, 255, 0.45), inset 3px 0 16px rgba(168, 85, 247, 0.25) !important;
                }

                /* ============================================================
                   6. RODINHA SEM LUPA (n6) E 6 BOTÕES EM HEXÁGONO SIMÉTRICO
                   ============================================================ */
                .macro-scanner-root .star-orbit .n6 { display: none !important; }
                .macro-scanner-root .star-orbit .n1 { top: 4% !important;  left: 50% !important; }
                .macro-scanner-root .star-orbit .n2 { top: 27% !important; left: 90% !important; }
                .macro-scanner-root .star-orbit .n3 { top: 73% !important; left: 90% !important; }
                .macro-scanner-root .star-orbit .n4 { top: 96% !important; left: 50% !important; }
                .macro-scanner-root .star-orbit .n5 { top: 73% !important; left: 10% !important; }
                .macro-scanner-root .star-orbit .n7 { top: 27% !important; left: 10% !important; }
            `;
            document.head.appendChild(st);
        }

        function patchScannerOrbit(root) {
            if (!root) return;

            // Ícone central da rodinha de acordo com o tema
            const themeKey = detectThemeKey();
            const coreIcon = root.querySelector(".finger-trigger i");
            if (coreIcon && !coreIcon.classList.contains("fa-fingerprint")) {
                const want = THEME_SCANNER_ICONS[themeKey] || "fa-microchip";
                if (!coreIcon.classList.contains(want)) coreIcon.className = `fas ${want}`;
            }

            // Substitui a Mira (.n3) pelo botão Mapa -> abre a Central MV direto!
            const miraBtn = root.querySelector(".star-orbit .n3");
            if (miraBtn && !miraBtn.dataset.mvCentralV63) {
                miraBtn.dataset.mvCentralV63 = "1";
                miraBtn.title = "CENTRAL MULTIVERSUS (MAPA & DATABASE)";
                miraBtn.innerHTML = `<i class="fas fa-map-marked-alt"></i>`;
                miraBtn.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    openCentralMV();
                    root.querySelector(".finger-trigger.is-active")?.click();
                }, true);
            }
        }

        
        
    
        
        
    
        /* MV-V63-PRIVACY-DOCK-START */
        function ensurePrivacyDockCSS() {
            let s = document.getElementById("mv-v63-priv-dock-css");
            if (!s) {
                s = document.createElement("style");
                s.id = "mv-v63-priv-dock-css";
                document.head.appendChild(s);
            }
            s.textContent = `
                #chat-notifications .mv-chat-quick-row {
                    display: flex !important;
                    flex-direction: row !important;
                    align-items: flex-end !important;
                    gap: 6px !important;
                    width: 332px !important;
                    max-width: 100% !important;
                    height: auto !important;
                    flex: 0 0 auto !important;
                    margin-top: auto !important;
                    pointer-events: auto !important;
                }
                #chat-notifications .mv-chat-quick-main {
                    order: 1 !important;
                    flex: 1 1 auto !important;
                    min-width: 260px !important;
                    display: flex !important;
                    flex-direction: column !important;
                    gap: 5px !important;
                }
                #chat-notifications .mv-chat-quick-main #chat-message {
                    width: 100% !important;
                    height: 60px !important;
                    margin: 0 !important;
                }
                #chat-notifications .mv-chat-quick-row #roll-privacy {
                    order: 2 !important;
                    position: static !important;
                    inset: auto !important;
                    transform: none !important;
                    display: grid !important;
                    grid-template-columns: 1fr !important;
                    grid-auto-rows: 24px !important;
                    gap: 3px !important;
                    flex: 0 0 34px !important;
                    width: 34px !important;
                    min-width: 34px !important;
                    max-width: 34px !important;
                    height: auto !important;
                    max-height: 120px !important;
                    margin: 0 !important;
                    padding: 3px !important;
                    background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 94%, #000) !important;
                    border: 1.5px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 58%, transparent) !important;
                    border-radius: var(--mv-ui-rad, 6px) !important;
                    box-sizing: border-box !important;
                    overflow: hidden !important;
                }
                #chat-notifications .mv-chat-quick-row #roll-privacy > div,
                #chat-notifications .mv-chat-quick-row #roll-privacy > menu,
                #chat-notifications .mv-chat-quick-row #roll-privacy > ul {
                    display: contents !important;
                }
                #chat-notifications .mv-chat-quick-row #roll-privacy button,
                #chat-notifications .mv-chat-quick-row #roll-privacy li {
                    position: static !important;
                    transform: none !important;
                    width: 26px !important;
                    height: 24px !important;
                    min-height: 24px !important;
                    max-height: 24px !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    display: inline-flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                }
                #chat-notifications > #chat-controls.mv-empty-ctrl {
                    display: none !important;
                }
            `;
        }

        function dockRollPrivacyBesideInput() {
            ensurePrivacyDockCSS();
            const chatNotif = document.getElementById("chat-notifications");
            const chatMsg = document.getElementById("chat-message");
            const privacy = document.getElementById("roll-privacy");
            const controls = document.getElementById("chat-controls");
            const diceTray = document.querySelector("section.dice-tray, .dice-tray");
            if (!chatNotif || !chatMsg || !privacy) return;

            const chatOpen = document.getElementById("chat")?.classList.contains("active");

            if (chatOpen) {
                if (controls && privacy.parentElement !== controls) {
                    controls.classList.remove("mv-empty-ctrl");
                    controls.prepend(privacy);
                }
                const oldRow = chatNotif.querySelector(".mv-chat-quick-row");
                if (oldRow) {
                    if (diceTray && oldRow.contains(diceTray) && chatMsg.parentElement) {
                        chatMsg.after(diceTray);
                    }
                    oldRow.remove();
                }
                return;
            }

            let row = chatNotif.querySelector(".mv-chat-quick-row");
            if (!row) {
                row = document.createElement("div");
                row.className = "mv-chat-quick-row";
                const mainCol = document.createElement("div");
                mainCol.className = "mv-chat-quick-main";
                row.appendChild(mainCol);
                chatNotif.appendChild(row);
            }
            const mainCol = row.querySelector(".mv-chat-quick-main");
            if (chatMsg.parentElement !== mainCol) mainCol.appendChild(chatMsg);
            if (diceTray && diceTray.parentElement !== mainCol) mainCol.appendChild(diceTray);
            if (privacy.parentElement !== row) row.appendChild(privacy);
            if (controls && controls.parentElement === chatNotif) {
                controls.classList.add("mv-empty-ctrl");
            }
        }
        /* MV-V63-PRIVACY-DOCK-END */
        function enforceChatTabVisibility() {
            const chatEl = document.getElementById("chat");
            if (!chatEl) return;
            if (!chatEl.classList.contains("active")) {
                chatEl.style.setProperty("display", "none", "important");
            } else {
                chatEl.style.removeProperty("display");
            }
        }

        let scannerObserved = false;
        function syncAll() {
            ensureV63CSS();
            const themeKey = detectThemeKey();
            if (document.body.dataset.mvTheme !== themeKey) {
                document.body.dataset.mvTheme = themeKey;
            }
            enforceChatTabVisibility();
            dockRollPrivacyBesideInput();

            const root = document.querySelector(".macro-scanner-root");
            if (root) {
                patchScannerOrbit(root);
                if (!scannerObserved) {
                    scannerObserved = true;
                    new MutationObserver(() => patchScannerOrbit(root)).observe(root, { childList: true, subtree: true });
                }
            }
        }

        if (game.ready) syncAll();
        else Hooks.once("ready", syncAll);

        Hooks.on("changeSidebarTab", () => setTimeout(enforceChatTabVisibility, 20));
        setInterval(syncAll, 450);

        console.log("Multiversus | ✨ Patch v6.3 (Fix Abas, Trilho Separado, Rodinha c/ Mapa Central & Temas) ativo!");
    })();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 20_chat_patch_v63_sidebar.js:", err);
    }
}
