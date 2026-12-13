// Absorvido automaticamente de: Multiversus — Patch v6.1 (Polimento Chat, Perfil Limpo & MacroScanner) (id: UrUHrO1n7xsW0h14)
// Grupo: chatGlobalUI
export function initChatPatchV61Polimento() {
    try {
// ============================================================================
// MULTIVERSUS — PATCH v6.1 ADD-ON
// • Remove resquícios do v5 no header do Chat + Horário no topo direito
// • Títulos longos quebram limpo abaixo do nome + Alinhamento exato do Chat
// • Controles de privacidade do Chat (#chat-controls) tematizados sem sobrepor
// • Perfil do Chat: URLs ocultas que aparecem no hover com botão Copiar
// • MacroScanner (Rodinha): herda Tema Global + Trava para nunca sair da tela
// ============================================================================
(() => {
    if (window._mvPatchV61Loaded) return;
    window._mvPatchV61Loaded = true;

    const NS = "multiversus-rpg";

    function ensureV61CSS() {
        if (document.getElementById("mv-patch-v61-css")) return;
        const st = document.createElement("style");
        st.id = "mv-patch-v61-css";
        st.textContent = `
            /* ================================================================
               1. REMOVE RESQUÍCIOS DO v5 NO CHAT (PRINT 2)
               ================================================================ */
            li.chat-message .mv-chat-id-avatar,
            li.chat-message .mv-chat-id-fac-tag {
                display: none !important;
            }

            /* ================================================================
               2. ALINHAMENTO DO CHAT, TÍTULOS LONGOS & HORÁRIO NO TOPO (PRINT 4)
               ================================================================ */
            body.mv-ui-themed #chat {
                display: flex !important;
                flex-direction: column !important;
                overflow: hidden !important;
            }
            body.mv-ui-themed .mv-chat-theme-bar {
                width: calc(100% - 12px) !important;
                margin: 6px 6px 4px 6px !important;
                box-sizing: border-box !important;
            }
            body.mv-ui-themed ol.chat-log {
                padding: 4px 6px !important;
                margin: 0 !important;
                box-sizing: border-box !important;
            }
            body.mv-ui-themed li.chat-message {
                width: 100% !important;
                box-sizing: border-box !important;
                margin: 0 0 8px 0 !important;
            }
            body.mv-ui-themed li.chat-message .message-header {
                display: flex !important;
                flex-wrap: nowrap !important;
                align-items: flex-start !important;
                justify-content: space-between !important;
                gap: 6px !important;
                padding: 6px 9px !important;
            }
            body.mv-ui-themed li.chat-message .message-sender {
                flex: 1 1 auto !important;
                min-width: 0 !important;
                margin: 0 !important;
                padding: 0 !important;
                line-height: 1.2 !important;
            }
            body.mv-ui-themed li.chat-message .message-metadata {
                flex: 0 0 auto !important;
                display: inline-flex !important;
                align-items: center !important;
                gap: 5px !important;
                font-size: 9px !important;
                color: #94a3b8 !important;
                opacity: 0.78 !important;
                white-space: nowrap !important;
                margin: 2px 0 0 0 !important;
            }
            body.mv-ui-themed li.chat-message .message-metadata:hover {
                opacity: 1 !important;
            }

            /* Cabeçalho estilo Discord com quebra limpa de título longo */
            .mv-dc-msg-hdr {
                display: flex !important;
                align-items: flex-start !important;
                gap: 8px !important;
                min-width: 0 !important;
                width: 100% !important;
            }
            .mv-dc-msg-av {
                width: 34px !important;
                height: 34px !important;
                margin-top: 1px !important;
            }
            .mv-dc-msg-meta {
                display: flex !important;
                flex-direction: column !important;
                gap: 2px !important;
                min-width: 0 !important;
                flex: 1 1 auto !important;
            }
            .mv-dc-msg-top {
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                gap: 4px !important;
                min-width: 0 !important;
            }
            .mv-dc-msg-name {
                font-size: 12px !important;
                line-height: 1.2 !important;
                word-break: break-word !important;
                white-space: normal !important;
            }
            .mv-dc-msg-sub {
                font-size: 9px !important;
                line-height: 1.25 !important;
                color: #cbd5e1 !important;
                opacity: 0.85 !important;
                white-space: normal !important;
                overflow: visible !important;
                text-overflow: unset !important;
                word-break: break-word !important;
            }
            .mv-dc-msg-fac {
                display: inline-flex !important;
                align-items: center !important;
                gap: 4px !important;
                font-size: 8.5px !important;
                padding: 1px 6px !important;
                max-width: 100% !important;
                white-space: normal !important;
                line-height: 1.2 !important;
            }
            .mv-dc-msg-fac span {
                white-space: normal !important;
                overflow: visible !important;
                text-overflow: unset !important;
                word-break: break-word !important;
            }

            /* ================================================================
               3. CONTROLES DO CHAT (#chat-controls) NO TEMA + ABERTURA (PRINT 3)
               ================================================================ */
            body.mv-ui-themed #chat-controls,
            body.mv-ui-themed .chat-controls {
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                gap: 6px !important;
                padding: 5px 6px !important;
                margin: 4px 6px 4px 6px !important;
                border-radius: var(--mv-ui-rad, 6px) !important;
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 92%, #000) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 42%, transparent) !important;
                position: relative !important;
                z-index: 4 !important;
                box-sizing: border-box !important;
            }
            body.mv-ui-themed #chat-controls button,
            body.mv-ui-themed .chat-controls button,
            body.mv-ui-themed .chat-control-icon {
                background: rgba(255,255,255,0.05) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 38%, transparent) !important;
                color: var(--mv-ui-text, #e2e8f0) !important;
                border-radius: var(--mv-ui-rad, 4px) !important;
                transition: 0.14s ease !important;
            }
            body.mv-ui-themed #chat-controls button:hover,
            body.mv-ui-themed #chat-controls button.active,
            body.mv-ui-themed #chat-controls button[aria-pressed="true"],
            body.mv-ui-themed .chat-controls button:hover,
            body.mv-ui-themed .chat-controls button.active,
            body.mv-ui-themed .chat-controls button[aria-pressed="true"] {
                background: var(--mv-ui-p, #38bdf8) !important;
                color: var(--mv-v6-on-primary, #05070e) !important;
                border-color: var(--mv-ui-p, #38bdf8) !important;
                box-shadow: 0 0 10px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, transparent) !important;
            }
            body.mv-ui-themed #chat-form {
                padding: 0 6px 6px 6px !important;
                margin: 0 !important;
                box-sizing: border-box !important;
                display: flex !important;
                flex-direction: column !important;
                gap: 5px !important;
            }
            body.mv-ui-themed #chat-message {
                width: 100% !important;
                box-sizing: border-box !important;
                margin: 0 !important;
                background: color-mix(in srgb, var(--mv-ui-bg, #070a12) 94%, #000) !important;
                border: 1.5px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 48%, transparent) !important;
                border-radius: var(--mv-ui-rad, 6px) !important;
                color: var(--mv-ui-text, #f8fafc) !important;
                font-family: var(--mv-ui-fb, monospace) !important;
            }
            /* Modo Chat Rápido (sidebar recolhida): garante abertura limpa p/ controles */
            #chat-notifications {
                gap: 6px !important;
                padding-bottom: 6px !important;
            }

            /* ================================================================
               4. ESTÚDIO DE PERFIL LIMPO — LINKS APARECEM NO HOVER C/ COPIAR (PRINT 1)
               ================================================================ */
            .mv-url-pill-wrap {
                position: relative;
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 5px 8px;
                border-radius: 5px;
                background: rgba(4, 7, 15, 0.9);
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 38%, #334155);
                font-size: 11px;
                min-height: 30px;
                box-sizing: border-box;
            }
            .mv-url-pill-wrap .mv-up-status {
                flex: 1;
                min-width: 0;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                color: #cbd5e1;
            }
            .mv-url-pill-wrap .mv-up-hover {
                display: none;
                position: absolute;
                left: 0; right: 0; bottom: calc(100% + 4px);
                z-index: 30;
                padding: 5px 7px;
                border-radius: 5px;
                background: #04070e;
                border: 1px solid var(--mv-ui-p, #38bdf8);
                box-shadow: 0 8px 24px rgba(0,0,0,0.92);
                align-items: center;
                gap: 6px;
                font-size: 10px;
            }
            .mv-url-pill-wrap:hover .mv-up-hover {
                display: flex;
            }
            .mv-url-pill-wrap .mv-up-linktxt {
                flex: 1;
                min-width: 0;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                color: var(--mv-ui-p, #38bdf8);
                font-family: monospace;
            }

            /* ================================================================
               5. MACROSCANNER (RODINHA) — HERDA 100% O TEMA GLOBAL
               ================================================================ */
            .macro-scanner-root,
            .apps-overlay .arch-manager-global-wrapper {
                --c-primary: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fb, 'Share Tech Mono', monospace) !important;
            }
            .macro-scanner-root .finger-trigger {
                background: color-mix(in srgb, var(--mv-ui-bg, #050508) 94%, #000) !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-ui-p, #00ff41) !important;
                box-shadow: 0 6px 20px rgba(0,0,0,0.88), 0 0 16px color-mix(in srgb, var(--mv-ui-p, #00ff41) 35%, transparent) !important;
            }
            .macro-scanner-root .finger-trigger.is-active {
                background: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-v6-on-primary, #04070e) !important;
                box-shadow: 0 0 26px var(--mv-ui-p, #00ff41) !important;
            }
            .macro-scanner-root .tech-ring,
            .macro-scanner-root .hex-wireframe {
                border-color: var(--mv-ui-p, #00ff41) !important;
            }
            .macro-scanner-root .m-btn {
                background: color-mix(in srgb, var(--mv-ui-bg, #0a0a0f) 94%, #000) !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-ui-p, #00ff41) !important;
                box-shadow: 0 5px 15px rgba(0,0,0,0.85), 0 0 10px color-mix(in srgb, var(--mv-ui-p, #00ff41) 25%, transparent) !important;
            }
            .macro-scanner-root .m-btn:hover:not(.locked) {
                background: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-v6-on-primary, #04070e) !important;
                box-shadow: 0 0 20px var(--mv-ui-p, #00ff41) !important;
            }
            .macro-scanner-root .board-selector-hud {
                background: color-mix(in srgb, var(--mv-ui-bg, #05050a) 95%, #000) !important;
                border: 1.5px solid var(--mv-ui-p, #00ff41) !important;
                border-radius: var(--mv-ui-rad, 8px) !important;
                font-family: var(--mv-ui-fb, monospace) !important;
            }
            .macro-scanner-root .selector-title {
                color: var(--mv-ui-p, #00ff41) !important;
                border-bottom-color: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
            }
            .macro-scanner-root .sel-option:hover:not(.locked) {
                background: var(--mv-ui-p, #00ff41) !important;
                color: var(--mv-v6-on-primary, #04070e) !important;
                border-color: var(--mv-ui-p, #00ff41) !important;
            }
            .apps-overlay .arch-manager-global-wrapper {
                background: color-mix(in srgb, var(--mv-ui-bg, #05070e) 96%, #000) !important;
                border: 1.5px solid var(--mv-ui-p, #00ff41) !important;
                border-radius: var(--mv-ui-rad, 8px) !important;
            }
            .apps-overlay .arch-header {
                background: color-mix(in srgb, var(--mv-ui-p, #00ff41) 14%, #05070e) !important;
                border-bottom-color: var(--mv-ui-p, #00ff41) !important;
            }
            .apps-overlay .arch-header h3 {
                color: var(--mv-ui-p, #00ff41) !important;
                font-family: var(--mv-ui-fh, monospace) !important;
            }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 1. ESTÚDIO DE PERFIL: TRANSFORMA INPUTS DE URL EM PÍLULAS C/ HOVER+COPIAR
    // ========================================================================
    function enhanceProfileUrlInput(inputEl, labelText, iconHtml) {
        if (!inputEl || inputEl.dataset.mvV61Pill === "1") return;
        inputEl.dataset.mvV61Pill = "1";

        const wrap = document.createElement("div");
        wrap.className = "mv-url-pill-wrap";
        const hasVal = Boolean(inputEl.value?.trim());

        wrap.innerHTML = `
            <span class="mv-up-status">${iconHtml} <b>${labelText}:</b> ${hasVal ? "Configurado (passe o mouse)" : "<span style='opacity:0.6;'>Nenhum</span>"}</span>
            <button type="button" class="mv-partial-rev-btn" data-up="edit" title="Editar ou colar novo link">✏️</button>
            <div class="mv-up-hover">
                <span class="mv-up-linktxt">${hasVal ? inputEl.value.trim() : "Sem link definido"}</span>
                ${hasVal ? `<button type="button" class="mv-partial-rev-btn" data-up="copy" title="Copiar link">📋 Copiar</button>` : ""}
            </div>
        `;

        // Esconde o input bruto até o usuário clicar em ✏️
        inputEl.style.display = "none";
        inputEl.parentElement.insertBefore(wrap, inputEl);

        wrap.querySelector('[data-up="edit"]').onclick = (e) => {
            e.preventDefault();
            const show = inputEl.style.display === "none";
            inputEl.style.display = show ? "block" : "none";
            if (show) { inputEl.focus(); inputEl.select(); }
        };

        const cpBtn = wrap.querySelector('[data-up="copy"]');
        if (cpBtn) {
            cpBtn.onclick = (e) => {
                e.preventDefault(); e.stopPropagation();
                navigator.clipboard?.writeText(inputEl.value.trim())
                    .then(() => ui.notifications.info(`📋 Link de ${labelText} copiado!`));
            };
        }

        inputEl.addEventListener("input", () => {
            const v = inputEl.value.trim();
            wrap.querySelector(".mv-up-status").innerHTML = `${iconHtml} <b>${labelText}:</b> ${v ? "Configurado (passe o mouse)" : "<span style='opacity:0.6;'>Nenhum</span>"}`;
            wrap.querySelector(".mv-up-linktxt").textContent = v || "Sem link definido";
        });
    }

    function checkProfileStudioPills() {
        const root = document.getElementById("mv-dc-studio-root");
        if (!root) return;
        const avIn = root.querySelector("#dc-av");
        const embIn = root.querySelector("#dc-emb");
        if (avIn) enhanceProfileUrlInput(avIn, "Avatar / GIF", "🖼️");
        if (embIn) enhanceProfileUrlInput(embIn, "Brasão", "🛡️");
    }

    // ========================================================================
    // 2. SEGURANÇA DO MACROSCANNER (NUNCA SAIR DA TELA + ÓRBITA ADAPTÁVEL)
    // ========================================================================
    let lastFixedHubFlagTs = 0;

    function clampMacroScannerInViewport(saveFlagIfClamped = false) {
        const root = document.querySelector(".macro-scanner-root");
        if (!root) return;

        const pad = 12;
        const size = 60;
        const curX = parseFloat(root.style.left) || root.offsetLeft || 100;
        const curY = parseFloat(root.style.top) || root.offsetTop || 100;

        const maxX = Math.max(pad, window.innerWidth - size - pad);
        const maxY = Math.max(pad, window.innerHeight - size - pad);
        const clampedX = Math.max(pad, Math.min(maxX, Math.round(curX)));
        const clampedY = Math.max(pad, Math.min(maxY, Math.round(curY)));

        if (Math.abs(clampedX - curX) > 1 || Math.abs(clampedY - curY) > 1) {
            root.style.left = `${clampedX}px`;
            root.style.top = `${clampedY}px`;
            if (saveFlagIfClamped && Date.now() - lastFixedHubFlagTs > 2000) {
                lastFixedHubFlagTs = Date.now();
                game.user?.setFlag?.(NS, "hubPos", { x: clampedX, y: clampedY }).catch(() => {});
            }
        }

        // Mantém a órbita de 240px e o seletor do Detetive 100% dentro da tela quando abertos!
        const orbit = root.querySelector(".star-orbit");
        if (orbit) {
            const orbitHalf = 125;
            const centerX = clampedX + 30;
            const centerY = clampedY + 30;
            let shiftX = 0, shiftY = 0;
            if (centerX - orbitHalf < 10) shiftX = (10 + orbitHalf) - centerX;
            else if (centerX + orbitHalf > window.innerWidth - 10) shiftX = (window.innerWidth - 10 - orbitHalf) - centerX;
            if (centerY - orbitHalf < 10) shiftY = (10 + orbitHalf) - centerY;
            else if (centerY + orbitHalf > window.innerHeight - 10) shiftY = (window.innerHeight - 10 - orbitHalf) - centerY;
            orbit.style.marginLeft = `${Math.round(shiftX)}px`;
            orbit.style.marginTop = `${Math.round(shiftY)}px`;
        }

        const boardHud = root.querySelector(".board-selector-hud");
        if (boardHud) {
            // Se estiver perto da borda direita, abre o seletor do Detetive para a esquerda!
            const nearRight = clampedX + 360 > window.innerWidth;
            boardHud.style.left = nearRight ? "auto" : "160px";
            boardHud.style.right = nearRight ? "160px" : "auto";
        }
    }

    // ========================================================================
    // 3. BOOT & LISTENERS LEVES
    // ========================================================================
    const boot = () => {
        ensureV61CSS();
        clampMacroScannerInViewport(true);
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    window.addEventListener("resize", () => clampMacroScannerInViewport(false));
    window.addEventListener("mouseup", () => setTimeout(() => clampMacroScannerInViewport(true), 60));

    setInterval(() => {
        checkProfileStudioPills();
        clampMacroScannerInViewport(false);
    }, 450);

    console.log("Multiversus | ✨ Patch v6.1 (Chat Limpo, Perfil Hover-Link & MacroScanner Temático/Blindado) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 19_chat_patch_v61_polimento.js:", err);
    }
}
