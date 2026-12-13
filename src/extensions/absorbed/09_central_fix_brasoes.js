// Absorvido automaticamente de: Central MV — Fix Brasões & Facções Virtuais (id: 4F2SzgDwHUGqByeJ)
// Grupo: centralAtlas
export function initCentralFixBrasoes() {
    try {
// ============================================================================
// CENTRAL MV — MASTER FIX v5 (ULTRA-LEVE | ZERO LOOP NO PERFIL)
// 1) Brasões reais (fac.emblem) centralizados em .v53-crest (position: absolute)
// 2) Ordem fixa de Vínculos & Galeria via CSS puro (zero DOM-move = zero travamento)
// 3) Herança Universal do Tema da Ficha na Central (.at31-shell)
// 4) Tema Vazio em profileThemes + FX Abismo nos Perfis (.v42-shell)
// ============================================================================
(() => {
    if (window._mvMasterFixV5Loaded) return;
    window._mvMasterFixV5Loaded = true;

    const NS = "multiversus-rpg";
    const DATA_KEY = "mvAtlasData";

    const norm = (s = "") => String(s)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .toLowerCase()
        .trim();

    // ========================================================================
    // 0. CSS GLOBAL (BRASÕES ABSOLUTOS + ORDEM DAS ABAS POR CSS + HERANÇA + VAZIO)
    // ========================================================================
    function ensureMasterCSS() {
        if (document.getElementById("mv-master-fix-v5-css")) return;
        const st = document.createElement("style");
        st.id = "mv-master-fix-v5-css";
        st.textContent = `
            @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;800&display=swap');

            /* --- 1. BRASÕES CENTRALIZADOS EM .v53-crest (IMPOSSÍVEL PARTIR/DUPLICAR) --- */
            .v53-crest.mv-has-emblem {
                position: relative !important;
                overflow: hidden !important;
                padding: 0 !important;
                font-size: 0 !important;
                color: transparent !important;
                background: radial-gradient(circle at center, rgba(255,255,255,0.06) 0%, rgba(4,7,14,0.92) 100%) !important;
            }
            .v53-crest.mv-has-emblem > img.mv-emblem-img {
                position: absolute !important;
                top: 4px !important;
                left: 4px !important;
                right: 4px !important;
                bottom: 4px !important;
                width: calc(100% - 8px) !important;
                height: calc(100% - 8px) !important;
                max-width: none !important;
                max-height: none !important;
                margin: 0 !important;
                object-fit: contain !important;
                object-position: center center !important;
                display: block !important;
                border: none !important;
                z-index: 1 !important;
                pointer-events: none !important;
                filter: drop-shadow(0 0 6px rgba(0,0,0,0.9)) drop-shadow(0 0 5px var(--mv-crest-glow, rgba(56,189,248,0.45))) !important;
                transition: transform 0.2s ease, filter 0.2s ease !important;
            }
            .v53-crest.mv-has-emblem:hover > img.mv-emblem-img {
                transform: scale(1.06) !important;
                filter: drop-shadow(0 0 10px var(--mv-crest-glow, rgba(56,189,248,0.8))) !important;
            }
            .v53-crest.mv-has-emblem > .v53-crest-overlay {
                z-index: 3 !important;
                font-size: 9px !important;
                color: #ffffff !important;
            }

            /* --- 2. ORDEM ESTÁVEL DAS ABAS DO PERFIL VIA CSS PURO (ZERO TRAVAMENTO!) --- */
            .v42-subnav {
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                min-height: 38px !important;
            }
            .v42-subnav > .v42-subtab[data-st="dossier"]            { order: 1 !important; }
            .v42-subnav > .v42-subtab[data-st="bio"]                { order: 2 !important; }
            .v42-subnav > .v42-subtab[data-st="assets"]             { order: 3 !important; }
            .v42-subnav > .v42-subtab.v43-extra-tab[data-v43="bonds"]   { order: 4 !important; }
            .v42-subnav > .v42-subtab.v43-extra-tab[data-v43="gallery"] { order: 5 !important; }
            .v42-subnav > .v42-subtab.v43-extra-tab                 { order: 5 !important; }
            .v42-subnav > .v42-subtab[data-st^="html_"]             { order: 6 !important; }
            .v42-subnav > .v42-subtab.hr-historian-tab              { order: 7 !important; }
            .v42-subnav > .v42-subtab#v42-add-htmltab               { order: 99 !important; margin-left: auto !important; }

            /* --- 3. HERANÇA DO TEMA DA FICHA NA CENTRAL (.at31-shell) --- */
            .window-app.mv-inherited-win {
                border: 1px solid var(--mv-inh-primary, #38bdf8) !important;
                box-shadow: 0 0 24px color-mix(in srgb, var(--mv-inh-primary, #38bdf8) 26%, transparent), 0 12px 36px rgba(0,0,0,0.92) !important;
            }
            .window-app.mv-inherited-win > .window-header {
                background: linear-gradient(180deg, var(--mv-inh-panel, #0e111a) 0%, var(--mv-inh-bg, #07080d) 100%) !important;
                border-bottom: 1px solid color-mix(in srgb, var(--mv-inh-primary, #38bdf8) 45%, transparent) !important;
                color: var(--mv-inh-primary, #f1f5f9) !important;
                font-family: var(--mv-inh-font-head, inherit) !important;
            }
            .at31-shell.mv-inherited-shell {
                background: var(--mv-inh-bg, #07080d) !important;
                color: var(--mv-inh-text, #e2e8f0) !important;
            }
            .at31-shell.mv-inherited-shell .at31-btn.active,
            .at31-shell.mv-inherited-shell .at31-tab.active,
            .at31-shell.mv-inherited-shell .at31-nav-btn.active {
                border-color: var(--mv-inh-primary, #38bdf8) !important;
                color: var(--mv-inh-primary, #38bdf8) !important;
                box-shadow: 0 0 12px color-mix(in srgb, var(--mv-inh-primary, #38bdf8) 32%, transparent) !important;
            }
            .at31-shell.mv-inherited-shell ::-webkit-scrollbar-thumb {
                background: color-mix(in srgb, var(--mv-inh-primary, #38bdf8) 45%, transparent) !important;
            }

            /* --- 4. FX PREMIUM DO TEMA VAZIO NOS PERFIS (.v42-shell) --- */
            .v42-shell.mv-vazio-profile-fx {
                position: relative !important;
                overflow: hidden !important;
                background:
                    radial-gradient(circle at 50% 6%, rgba(241, 245, 249, 0.14) 0%, transparent 45%),
                    radial-gradient(circle at 50% 100%, #000000 0%, #07080d 62%, #0e111a 100%) !important;
                border-color: rgba(241, 245, 249, 0.48) !important;
                box-shadow: inset 0 0 70px rgba(0, 0, 0, 0.95), 0 0 28px rgba(241, 245, 249, 0.16) !important;
            }
            .v42-shell.mv-vazio-profile-fx > *:not(.mv-vazio-profile-canvas) {
                position: relative;
                z-index: 2;
            }
            .v42-shell.mv-vazio-profile-fx h1,
            .v42-shell.mv-vazio-profile-fx h2,
            .v42-shell.mv-vazio-profile-fx h3 {
                font-family: 'Cinzel', Georgia, serif !important;
                color: #ffffff !important;
                text-shadow: 0 0 14px rgba(255, 255, 255, 0.45), 0 2px 6px #000 !important;
            }
        `;
        document.head.appendChild(st);
    }

    // ========================================================================
    // 1. BRASÕES REAIS EM .v53-fac-header -> .v53-crest
    // ========================================================================
    function applyCrestsToV53Grid() {
        const headers = document.querySelectorAll(".v53-fac-header");
        if (!headers.length) return;

        const data = game.settings.get(NS, DATA_KEY);
        if (!data?.factions?.length) return;

        const facByNorm = new Map();
        data.factions.forEach((f) => {
            if (f?.name) facByNorm.set(norm(f.name), f);
        });

        headers.forEach((header) => {
            const crest = header.querySelector(".v53-crest");
            if (!crest) return;

            let fac = null;
            for (const d of header.querySelectorAll("div")) {
                if (d.children.length > 0) continue;
                const key = norm(d.textContent);
                if (key && facByNorm.has(key)) {
                    fac = facByNorm.get(key);
                    break;
                }
            }
            if (!fac) return;

            const emblemUrl = String(fac.emblem || fac.crestImg || fac.iconImg || fac.logo || fac.img || "").trim();
            if (!emblemUrl) return;

            crest.style.setProperty("--mv-crest-glow", fac.color || fac.style?.primary || "#38bdf8");

            // Só mexe no DOM se ainda não aplicou este emblemUrl ou se houver img duplicada
            const existingImgs = crest.querySelectorAll("img");
            if (crest.dataset.mvEmblemV5 === emblemUrl && existingImgs.length === 1 && existingImgs[0].classList.contains("mv-emblem-img")) {
                return;
            }

            crest.dataset.mvEmblemV5 = emblemUrl;
            crest.classList.add("mv-has-emblem");

            // Garante estritamente 1 imagem limpa e zero texto solto
            Array.from(crest.childNodes).forEach((node) => {
                if (node.nodeType === Node.TEXT_NODE) node.textContent = "";
            });
            existingImgs.forEach((im) => im.remove());

            const img = document.createElement("img");
            img.className = "mv-emblem-img";
            img.src = emblemUrl;
            img.alt = fac.name;
            crest.prepend(img);
        });
    }

    // ========================================================================
    // 2. HERANÇA UNIVERSAL DO TEMA DA FICHA NA CENTRAL (.at31-shell)
    // ========================================================================
    function readActiveSheetThemeVars() {
        const term = document.querySelector(".root-terminal");
        if (term) {
            const cs = getComputedStyle(term);
            const primary = cs.getPropertyValue("--c-primary").trim();
            const bg = cs.getPropertyValue("--c-bg").trim();
            if (primary && bg) {
                return {
                    primary,
                    secondary: cs.getPropertyValue("--c-secondary").trim() || primary,
                    bg,
                    panel: cs.getPropertyValue("--c-panel").trim() || "#0e111a",
                    text: cs.getPropertyValue("--c-text").trim() || "#e2e8f0",
                    fontHead: cs.getPropertyValue("--font-head").trim() || "'Cinzel', serif"
                };
            }
        }
        try {
            const actor = game.user?.character || canvas?.tokens?.controlled?.[0]?.actor;
            const flags = actor?.flags?.[NS] || {};
            const tKey = flags.sheetTheme || flags.theme || actor?.system?.theme || "";
            if (tKey) {
                const customMap = game.settings.get(NS, "customSheetThemes") || {};
                const src = customMap[tKey] || window.SHEET_THEMES?.[tKey];
                if (src?.vars) {
                    return {
                        primary: src.vars["--c-primary"] || "#38bdf8",
                        secondary: src.vars["--c-secondary"] || src.vars["--c-primary"] || "#38bdf8",
                        bg: src.vars["--c-bg"] || "#07080d",
                        panel: src.vars["--c-panel"] || "#0e111a",
                        text: src.vars["--c-text"] || "#e2e8f0",
                        fontHead: src.vars["--font-head"] || "'Cinzel', serif"
                    };
                }
            }
        } catch (_) {}
        return null;
    }

    function applyThemeInheritanceToCentral() {
        const vars = readActiveSheetThemeVars();
        if (!vars) return;

        document.querySelectorAll(".at31-shell").forEach((shell) => {
            const win = shell.closest(".window-app");
            shell.classList.add("mv-inherited-shell");
            const targets = win ? [win, shell] : [shell];
            targets.forEach((el) => {
                if (el === win) el.classList.add("mv-inherited-win");
                el.style.setProperty("--mv-inh-primary", vars.primary);
                el.style.setProperty("--mv-inh-secondary", vars.secondary);
                el.style.setProperty("--mv-inh-bg", vars.bg);
                el.style.setProperty("--mv-inh-panel", vars.panel);
                el.style.setProperty("--mv-inh-text", vars.text);
                el.style.setProperty("--mv-inh-font-head", vars.fontHead);
                el.style.setProperty("--c-primary", vars.primary);
                el.style.setProperty("--c-secondary", vars.secondary);
            });
        });
    }

    // ========================================================================
    // 3. FX PREMIUM DO TEMA VAZIO NOS PERFIS (.v42-shell)
    // ========================================================================
    function mountVazioCanvasOnProfile(shell) {
        if (shell.querySelector(".mv-vazio-profile-canvas")) return;
        shell.classList.add("mv-vazio-profile-fx");

        const canvas = document.createElement("canvas");
        canvas.className = "mv-vazio-profile-canvas";
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0.9;";
        shell.prepend(canvas);

        const ctx = canvas.getContext("2d");
        const state = {
            t: 0, mx: -999, my: -999,
            motes: Array.from({ length: 22 }, () => ({
                x: Math.random(), y: Math.random(),
                r: 1.1 + Math.random() * 2.1,
                vy: 0.00045 + Math.random() * 0.0008,
                alpha: 0.25 + Math.random() * 0.6,
                lifeblood: Math.random() < 0.15
            })),
            bursts: [],
            tendrils: Array.from({ length: 6 }, (_, i) => ({
                xFrac: 0.1 + i * 0.16,
                phase: Math.random() * Math.PI * 2,
                height: 28 + Math.random() * 34,
                width: 9 + Math.random() * 12
            }))
        };

        shell.addEventListener("mousemove", (e) => {
            const r = shell.getBoundingClientRect();
            state.mx = e.clientX - r.left;
            state.my = e.clientY - r.top;
            if (Math.random() < 0.25 && state.bursts.length < 36) {
                state.bursts.push({
                    x: state.mx, y: state.my,
                    vx: (Math.random() - 0.5) * 0.6,
                    vy: -0.4 - Math.random() * 0.8,
                    r: 1.5 + Math.random() * 2.2,
                    life: 1, dark: Math.random() < 0.45
                });
            }
        }, { passive: true });

        shell.addEventListener("mousedown", (e) => {
            const r = shell.getBoundingClientRect();
            const cx = e.clientX - r.left;
            const cy = e.clientY - r.top;
            for (let i = 0; i < 10; i++) {
                const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
                const spd = 1 + Math.random() * 2.2;
                state.bursts.push({
                    x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                    r: 1.8 + Math.random() * 2.6, life: 1, dark: i % 2 === 0
                });
            }
        }, { passive: true });

        let rafId = 0;
        const draw = () => {
            if (!document.body.contains(shell) || !shell.classList.contains("mv-vazio-profile-fx")) {
                cancelAnimationFrame(rafId);
                return;
            }
            const rect = shell.getBoundingClientRect();
            const w = Math.max(100, Math.floor(rect.width));
            const h = Math.max(100, Math.floor(rect.height));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            state.t += 0.025;
            ctx.clearRect(0, 0, w, h);

            for (const m of state.motes) {
                m.y -= m.vy;
                m.x += Math.sin(state.t + m.y * 7) * 0.0002;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
                ctx.beginPath();
                ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
                ctx.fillStyle = m.lifeblood ? `rgba(92,200,255,${m.alpha})` : `rgba(241,245,249,${m.alpha})`;
                ctx.shadowColor = m.lifeblood ? "#5cc8ff" : "#ffffff";
                ctx.shadowBlur = 8;
                ctx.fill();
            }
            ctx.shadowBlur = 0;

            for (const td of state.tendrils) {
                const bx = td.xFrac * w;
                const sway = Math.sin(state.t * 1.4 + td.phase) * 16;
                const dist = Math.hypot(state.mx - bx, state.my - (h - 24));
                const pull = dist < 150 ? (state.mx - bx) * 0.14 : 0;
                ctx.beginPath();
                ctx.moveTo(bx - td.width, h);
                ctx.quadraticCurveTo(bx + sway * 0.5 + pull, h - td.height * 0.6, bx + sway + pull, h - td.height);
                ctx.quadraticCurveTo(bx + sway * 0.5 + td.width * 0.6 + pull, h - td.height * 0.5, bx + td.width, h);
                ctx.closePath();
                ctx.fillStyle = "rgba(2, 3, 6, 0.88)";
                ctx.fill();
            }

            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w; x += 24) {
                const y = h - 16 + Math.sin(x * 0.016 + state.t) * 5 + Math.cos(x * 0.032 - state.t * 1.2) * 2.5;
                ctx.lineTo(x, y);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fillStyle = "rgba(0, 0, 0, 0.92)";
            ctx.fill();

            for (let i = state.bursts.length - 1; i >= 0; i--) {
                const b = state.bursts[i];
                b.x += b.vx; b.y += b.vy; b.life -= 0.032;
                if (b.life <= 0) { state.bursts.splice(i, 1); continue; }
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
                if (b.dark) {
                    ctx.fillStyle = `rgba(3,4,8,${b.life * 0.95})`;
                    ctx.strokeStyle = `rgba(241,245,249,${b.life * 0.45})`;
                    ctx.lineWidth = 1;
                    ctx.fill();
                    ctx.stroke();
                } else {
                    ctx.fillStyle = `rgba(255,255,255,${b.life * 0.9})`;
                    ctx.fill();
                }
            }
            rafId = requestAnimationFrame(draw);
        };
        rafId = requestAnimationFrame(draw);
    }

    function syncVazioProfiles() {
        document.querySelectorAll(".v42-shell").forEach((shell) => {
            const inline = shell.getAttribute("style") || "";
            const csFx = getComputedStyle(shell).getPropertyValue("--mv-vazio-fx").trim();
            const isVazio = csFx === "1" || inline.includes("--mv-vazio-fx");
            if (isVazio) {
                mountVazioCanvasOnProfile(shell);
            } else if (shell.classList.contains("mv-vazio-profile-fx")) {
                shell.classList.remove("mv-vazio-profile-fx");
                shell.querySelector(".mv-vazio-profile-canvas")?.remove();
            }
        });
    }

    // ========================================================================
    // 4. CICLO LEVE E SEGURO
    // ========================================================================
    function tick() {
        ensureMasterCSS();
        applyCrestsToV53Grid();
        applyThemeInheritanceToCentral();
        syncVazioProfiles();
    }

    if (game.ready) tick();
    else Hooks.once("ready", tick);

    Hooks.on("mvAtlasUpdated", () => setTimeout(tick, 120));
    Hooks.on("renderApplication", () => setTimeout(tick, 150));
    Hooks.on("nexusThemesUpdated", () => setTimeout(applyThemeInheritanceToCentral, 150));
    setInterval(tick, 700);

    console.log("Central MV | ✦ Master Fix v5 (Brasões Centralizados + Abas CSS + Herança + Vazio FX) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 09_central_fix_brasoes.js:", err);
    }
}
