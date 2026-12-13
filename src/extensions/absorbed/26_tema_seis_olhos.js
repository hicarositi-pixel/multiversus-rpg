// Absorvido automaticamente de: Multiversus — Tema Infinito / Seis Olhos (Fix + UI Global) (id: 2bgYX57rFB8mfPsR)
// Grupo: themesAndIcons
export function initTemaSeisOlhos() {
    try {
// ============================================================================
// MULTIVERSUS — TEMA SEIS OLHOS / INFINITO (SATORU GOJO) — FIX & UI GLOBAL
// • Remove o zoom/balanço (scale 1.02) e loops pesados na ficha .theme-seis_olhos
// • Mantém Lapso (#00d4ff) + Vazio Roxo (#a855f7) + Reversão (#ff1e42)
// • Estende o visual para Chat, Sidebar, Dock, Roll Engine e Rodinha (só p/ quem usa)
// Escopo: ALL | Ativo
// ============================================================================
(() => {
    if (window._mvSeisOlhosUpgradeLoaded) return;
    window._mvSeisOlhosUpgradeLoaded = true;

    const NS = "multiversus-rpg";

    function detectThemeKey() {
        const saved = game.user?.getFlag?.(NS, "mainUiTheme") || localStorage.getItem("mv_account_theme_v2") || "auto";
        if (saved && saved !== "auto") return saved;
        return game.user?.character?.flags?.[NS]?.sheetConfig?.theme || "terminal";
    }

    function ensureSeisOlhosCSS() {
        if (document.getElementById("mv-seis-olhos-pro-css")) return;
        const st = document.createElement("style");
        st.id = "mv-seis-olhos-pro-css";
        st.textContent = `
            /* ================================================================
               1. FIX DA FICHA (.theme-seis_olhos) — ZERO BALANÇO / ZERO BORRÃO
               ================================================================ */
            .theme-seis_olhos .inner-terminal-screen {
                animation: none !important;
                transform: none !important;
                background:
                    radial-gradient(circle at 14% 50%, rgba(0, 212, 255, 0.16) 0%, transparent 42%),
                    radial-gradient(circle at 86% 50%, rgba(255, 30, 66, 0.16) 0%, transparent 42%),
                    radial-gradient(circle at 50% 45%, rgba(168, 85, 247, 0.18) 0%, #04030a 74%) !important;
                box-shadow:
                    inset 18px 0 42px rgba(0, 212, 255, 0.10),
                    inset -18px 0 42px rgba(255, 30, 66, 0.10),
                    inset 0 0 55px rgba(168, 85, 247, 0.22) !important;
            }

            /* Borda superior/inferior limpa (sem loop pesado de drop-shadow) */
            .theme-seis_olhos .code-border {
                animation: none !important;
                filter: none !important;
                background: linear-gradient(90deg, #00d4ff 0%, #a855f7 50%, #ff1e42 100%) !important;
                box-shadow: 0 0 10px rgba(168, 85, 247, 0.45) !important;
                opacity: 0.92 !important;
            }

            /* Grade espacial discreta e estática para ótima leitura */
            .theme-seis_olhos .grid-layer {
                opacity: 0.45 !important;
            }

            /* Olhos do Rikugan (HP): estáveis em repouso, brilham no hover */
            .theme-seis_olhos .hp-slot,
            .theme-seis_olhos .hp-slot.empty {
                animation: none !important;
                box-shadow: 0 0 6px rgba(0, 212, 255, 0.55), inset 0 0 3px rgba(255, 255, 255, 0.7) !important;
                transition: transform 0.18s ease, box-shadow 0.18s ease !important;
            }
            .theme-seis_olhos .hp-slot:hover {
                transform: rotate(45deg) scale(1.16) !important;
                box-shadow: 0 0 14px #38bdf8, inset 0 0 5px #ffffff !important;
            }
            .theme-seis_olhos .hp-slot.killing {
                animation: none !important;
                box-shadow: 0 0 9px rgba(255, 30, 66, 0.8), 0 0 14px rgba(168, 85, 247, 0.45) !important;
            }

            /* Orbes do desktop: colisão suave no hover sem "pulo" exagerado */
            .theme-seis_olhos .icon-btn:hover .icon-frame {
                transform: translateY(-2px) scale(1.06) !important;
            }

            /* ================================================================
               2. VARIÁVEIS GLOBAIS (SÓ QUANDO O USUÁRIO USA TEMA SEIS OLHOS)
               ================================================================ */
            body[data-mv-theme="seis_olhos"] {
                --mv-ui-p: #00d4ff;
                --mv-ui-s: #ff1e42;
                --mv-ui-purple: #a855f7;
                --mv-ui-bg: #04030a;
                --mv-ui-text: #f0f9ff;
                --mv-ui-fh: 'Syncopate', 'Cinzel', sans-serif;
                --mv-ui-fb: 'Rajdhani', sans-serif;
                --mv-ui-rad: 6px;
            }

            /* ================================================================
               3. SIDEBAR, TRILHO LATERAL & DIRETÓRIOS (AZUL -> ROXO -> VERMELHO)
               ================================================================ */
            body[data-mv-theme="seis_olhos"] #sidebar-content {
                background:
                    radial-gradient(circle at 0% 25%, rgba(0, 212, 255, 0.08), transparent 45%),
                    radial-gradient(circle at 100% 75%, rgba(255, 30, 66, 0.08), transparent 45%),
                    rgba(4, 3, 10, 0.96) !important;
                border-left: 2.5px solid transparent !important;
                border-image: linear-gradient(180deg, #00d4ff 0%, #a855f7 50%, #ff1e42 100%) 1 !important;
                box-shadow: -8px 0 28px rgba(168, 85, 247, 0.28) !important;
            }

            body[data-mv-theme="seis_olhos"] #sidebar-tabs {
                background: rgba(5, 4, 14, 0.96) !important;
                border: 1.5px solid rgba(168, 85, 247, 0.65) !important;
                box-shadow:
                    0 0 18px rgba(168, 85, 247, 0.25),
                    inset 0 10px 16px -12px rgba(0, 212, 255, 0.55),
                    inset 0 -10px 16px -12px rgba(255, 30, 66, 0.55) !important;
            }
            body[data-mv-theme="seis_olhos"] #sidebar-tabs button.active,
            body[data-mv-theme="seis_olhos"] #sidebar-tabs button[aria-pressed="true"],
            body[data-mv-theme="seis_olhos"] #sidebar-tabs .item.active,
            body[data-mv-theme="seis_olhos"] #sidebar-tabs a.active {
                background: linear-gradient(135deg, rgba(0, 212, 255, 0.25), rgba(168, 85, 247, 0.35), rgba(255, 30, 66, 0.25)) !important;
                border-color: #00d4ff !important;
                color: #ffffff !important;
                box-shadow: 0 0 12px rgba(168, 85, 247, 0.6) !important;
            }

            /* Pastas e botões de Atores / Cenas / Itens */
            body[data-mv-theme="seis_olhos"] #sidebar .folder > .folder-header {
                background: linear-gradient(90deg, rgba(0, 212, 255, 0.10), rgba(168, 85, 247, 0.14), rgba(255, 30, 66, 0.08)) !important;
                border-left: 3px solid #a855f7 !important;
            }
            body[data-mv-theme="seis_olhos"] #sidebar .directory-header .action-buttons button:hover,
            body[data-mv-theme="seis_olhos"] #sidebar .directory-footer button:hover {
                background: linear-gradient(90deg, #00d4ff, #a855f7, #ff1e42) !important;
                color: #ffffff !important;
                border-color: #f5d0fe !important;
            }

            /* ================================================================
               4. CHAT, CARDS & DOCK RÁPIDO (VAZIO ROXO + LAPSO/REVERSÃO)
               ================================================================ */
            body[data-mv-theme="seis_olhos"] .mv-chat-theme-bar {
                background: linear-gradient(90deg, rgba(0, 52, 92, 0.88) 0%, rgba(34, 10, 64, 0.94) 50%, rgba(92, 10, 32, 0.88) 100%) !important;
                border: 1px solid rgba(168, 85, 247, 0.72) !important;
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.75) !important;
            }

            body[data-mv-theme="seis_olhos"] li.chat-message {
                background: linear-gradient(180deg, rgba(10, 8, 22, 0.95) 0%, rgba(4, 3, 10, 0.97) 100%) !important;
                border: 1px solid rgba(168, 85, 247, 0.42) !important;
                border-top: 2px solid transparent !important;
                border-image: linear-gradient(90deg, #00d4ff 0%, #a855f7 50%, #ff1e42 100%) 1 0 0 0 !important;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.72) !important;
            }
            body[data-mv-theme="seis_olhos"] li.chat-message:hover {
                border-color: rgba(0, 212, 255, 0.65) !important;
                box-shadow: -3px 0 12px rgba(0, 212, 255, 0.2), 3px 0 12px rgba(255, 30, 66, 0.2) !important;
            }

            body[data-mv-theme="seis_olhos"] .mv-v6-dock {
                background: linear-gradient(180deg, rgba(9, 7, 20, 0.96) 0%, #04030a 100%) !important;
                border: 1.5px solid rgba(168, 85, 247, 0.68) !important;
                box-shadow: -4px 0 14px rgba(0, 212, 255, 0.16), 4px 0 14px rgba(255, 30, 66, 0.16) !important;
            }
            body[data-mv-theme="seis_olhos"] .mv-v6-dbtn {
                border-color: rgba(168, 85, 247, 0.45) !important;
            }
            body[data-mv-theme="seis_olhos"] .mv-v6-dbtn.is-roll {
                background: linear-gradient(90deg, rgba(0, 212, 255, 0.24), rgba(168, 85, 247, 0.30), rgba(255, 30, 66, 0.24)) !important;
                border-color: #00d4ff !important;
            }
            body[data-mv-theme="seis_olhos"] .mv-v6-dbtn:hover {
                background: linear-gradient(90deg, #00d4ff 0%, #a855f7 55%, #ff1e42 100%) !important;
                color: #ffffff !important;
                border-color: #f5d0fe !important;
                box-shadow: 0 0 14px rgba(168, 85, 247, 0.65) !important;
            }
            body[data-mv-theme="seis_olhos"] .mv-v6-dbtn:hover i {
                color: #ffffff !important;
            }

            /* ================================================================
               5. ROLL ENGINE (COLISÃO MURASAKI NO BOTÃO PRINCIPAL)
               ================================================================ */
            body[data-mv-theme="seis_olhos"] .roll-engine-overlay .roll-box {
                background:
                    radial-gradient(circle at 12% 20%, rgba(0, 212, 255, 0.14), transparent 42%),
                    radial-gradient(circle at 88% 80%, rgba(255, 30, 66, 0.14), transparent 42%),
                    #04030a !important;
                border: 2px solid #a855f7 !important;
                box-shadow: -10px 0 34px rgba(0, 212, 255, 0.22), 10px 0 34px rgba(255, 30, 66, 0.22), 0 20px 60px #000 !important;
            }
            body[data-mv-theme="seis_olhos"] .roll-engine-overlay .re-header h2 {
                background: linear-gradient(90deg, #38bdf8, #e879f9, #fb7185);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
            body[data-mv-theme="seis_olhos"] .roll-engine-overlay .execute-btn,
            body[data-mv-theme="seis_olhos"] .roll-engine-overlay #re5-send-req {
                background: linear-gradient(90deg, #0284c7 0%, #7e22ce 50%, #e11d48 100%) !important;
                color: #ffffff !important;
                border: 1px solid #f5d0fe !important;
                box-shadow: 0 0 18px rgba(168, 85, 247, 0.5) !important;
            }
            body[data-mv-theme="seis_olhos"] .roll-engine-overlay .execute-btn:hover,
            body[data-mv-theme="seis_olhos"] .roll-engine-overlay #re5-send-req:hover {
                filter: brightness(1.16);
                box-shadow: -6px 0 18px rgba(0, 212, 255, 0.6), 6px 0 18px rgba(255, 30, 66, 0.6) !important;
            }

            /* ================================================================
               6. MACROSCANNER / RODINHA (ÍRIS DOS SEIS OLHOS + ÓRBITA DUAL)
               ================================================================ */
            body[data-mv-theme="seis_olhos"] .macro-scanner-root .finger-trigger {
                border-radius: 50% !important;
                background: radial-gradient(circle at center,
                    #020617 0%, #020617 24%,
                    rgba(0, 212, 255, 0.45) 30%,
                    rgba(168, 85, 247, 0.32) 60%,
                    #04030a 100%
                ) !important;
                border: 2px solid #00d4ff !important;
                color: #e0f2fe !important;
                box-shadow:
                    -4px 0 16px rgba(0, 212, 255, 0.45),
                    4px 0 16px rgba(255, 30, 66, 0.35),
                    0 0 22px rgba(168, 85, 247, 0.45) !important;
            }
            body[data-mv-theme="seis_olhos"] .macro-scanner-root .finger-trigger.is-active {
                background: radial-gradient(circle, #c084fc 0%, #6b21a8 58%, #1e052b 100%) !important;
                border-color: #f5d0fe !important;
                color: #ffffff !important;
                box-shadow: -6px 0 22px #00d4ff, 6px 0 22px #ff1e42, 0 0 28px #a855f7 !important;
            }
            body[data-mv-theme="seis_olhos"] .macro-scanner-root .m-btn {
                background: rgba(6, 5, 16, 0.96) !important;
                border-color: #a855f7 !important;
                color: #38bdf8 !important;
            }
            body[data-mv-theme="seis_olhos"] .macro-scanner-root .m-btn:hover:not(.locked) {
                background: linear-gradient(135deg, #00d4ff 0%, #a855f7 50%, #ff1e42 100%) !important;
                border-color: #ffffff !important;
                color: #ffffff !important;
                box-shadow: -5px 0 16px #00d4ff, 5px 0 16px #ff1e42 !important;
            }
            body[data-mv-theme="seis_olhos"] .macro-scanner-root .tech-ring {
                border-color: #a855f7 !important;
                opacity: 0.45 !important;
            }

            /* Scrollbar global quando o tema está ativo */
            body[data-mv-theme="seis_olhos"] ::-webkit-scrollbar-thumb {
                background: linear-gradient(180deg, #00d4ff, #a855f7, #ff1e42) !important;
                border-radius: 3px;
            }
        `;
        document.head.appendChild(st);
    }

    function syncSeisOlhosTheme() {
        ensureSeisOlhosCSS();
        const key = detectThemeKey();
        if (key === "seis_olhos" && document.body.dataset.mvTheme !== "seis_olhos") {
            document.body.dataset.mvTheme = "seis_olhos";
        }
    }

    if (game.ready) syncSeisOlhosTheme();
    else Hooks.once("ready", syncSeisOlhosTheme);

    setInterval(syncSeisOlhosTheme, 600);
    console.log("Multiversus | 👁️ Tema Seis Olhos / Infinito (Estável + UI Global) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 26_tema_seis_olhos.js:", err);
    }
}
