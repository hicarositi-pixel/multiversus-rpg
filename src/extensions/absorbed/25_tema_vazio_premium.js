// Absorvido automaticamente de: Tema Vazio (id: JRNLeQZwWIexkklW)
// Grupo: themesAndIcons
export function initTemaVazioPremium() {
    try {
// ============================================================================
// TEMA VAZIO (PREMIUM) — ABISMO VIVO, LÍQUIDO NEGRO, PARTÍCULAS E ALMA
// Exclusivo para janelas com a classe .theme-vazio | Zero loop infinito
// ============================================================================
(() => {
    if (window._mvVazioPremiumLoaded) return;
    window._mvVazioPremiumLoaded = true;

    const activeCanvases = new Map();

    // ------------------------------------------------------------------------
    // 1. CANVAS DO ABISMO VIVO (Líquido Negro + Gavinhas + Almas + Burst)
    // ------------------------------------------------------------------------
    function initAbyssCanvas(screenEl) {
        if (screenEl.querySelector(".vazio-fx-canvas")) return;

        const canvas = document.createElement("canvas");
        canvas.className = "vazio-fx-canvas";
        canvas.style.cssText = [
            "position:absolute", "inset:0", "width:100%", "height:100%",
            "pointer-events:none", "z-index:1", "opacity:0.92"
        ].join(";");
        screenEl.prepend(canvas);

        const ctx = canvas.getContext("2d");
        const state = {
            w: 0, h: 0, t: 0,
            mouseX: -999, mouseY: -999,
            motes: [],
            bursts: [],
            tendrils: Array.from({ length: 7 }, (_, i) => ({
                xFrac: 0.08 + i * 0.14,
                phase: Math.random() * Math.PI * 2,
                speed: 0.012 + Math.random() * 0.01,
                height: 36 + Math.random() * 44,
                width: 10 + Math.random() * 14
            }))
        };

        const resize = () => {
            const rect = screenEl.getBoundingClientRect();
            const w = Math.max(100, Math.floor(rect.width));
            const h = Math.max(100, Math.floor(rect.height));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
                state.w = w;
                state.h = h;
            }
        };

        for (let i = 0; i < 28; i++) {
            state.motes.push({
                x: Math.random(),
                y: Math.random(),
                r: 1.2 + Math.random() * 2.4,
                vy: 0.0004 + Math.random() * 0.0009,
                vx: (Math.random() - 0.5) * 0.0003,
                alpha: 0.25 + Math.random() * 0.6,
                lifeblood: Math.random() < 0.14
            });
        }

        // Rastro sutil do mouse + estouro de tinta/alma ao clicar
        const onMove = (e) => {
            const r = screenEl.getBoundingClientRect();
            state.mouseX = e.clientX - r.left;
            state.mouseY = e.clientY - r.top;
            if (Math.random() < 0.35 && state.bursts.length < 60) {
                state.bursts.push({
                    x: state.mouseX, y: state.mouseY,
                    vx: (Math.random() - 0.5) * 0.7,
                    vy: -0.4 - Math.random() * 0.9,
                    r: 1.5 + Math.random() * 2.5,
                    life: 1,
                    dark: Math.random() < 0.45
                });
            }
        };
        const onLeave = () => { state.mouseX = -999; state.mouseY = -999; };
        const onClick = (e) => {
            const r = screenEl.getBoundingClientRect();
            const cx = e.clientX - r.left;
            const cy = e.clientY - r.top;
            for (let i = 0; i < 14; i++) {
                const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
                const spd = 1.1 + Math.random() * 2.6;
                state.bursts.push({
                    x: cx, y: cy,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    r: 2 + Math.random() * 3.5,
                    life: 1,
                    dark: i % 2 === 0
                });
            }
        };

        screenEl.addEventListener("mousemove", onMove, { passive: true });
        screenEl.addEventListener("mouseleave", onLeave, { passive: true });
        screenEl.addEventListener("mousedown", onClick, { passive: true });

        let rafId = 0;
        const draw = () => {
            if (!document.body.contains(screenEl) || !screenEl.closest(".theme-vazio")) {
                cancelAnimationFrame(rafId);
                activeCanvases.delete(screenEl);
                return;
            }
            resize();
            const { w, h } = state;
            state.t += 0.025;
            ctx.clearRect(0, 0, w, h);

            // A) Partículas de Alma subindo
            for (const m of state.motes) {
                m.y -= m.vy;
                m.x += m.vx + Math.sin(state.t + m.y * 8) * 0.00018;
                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
                const px = m.x * w;
                const py = m.y * h;
                ctx.beginPath();
                ctx.arc(px, py, m.r, 0, Math.PI * 2);
                ctx.fillStyle = m.lifeblood
                    ? `rgba(92, 200, 255, ${m.alpha})`
                    : `rgba(241, 245, 249, ${m.alpha})`;
                ctx.shadowColor = m.lifeblood ? "#5cc8ff" : "#ffffff";
                ctx.shadowBlur = 8;
                ctx.fill();
            }
            ctx.shadowBlur = 0;

            // B) Gavinhas sutis do Vazio subindo da base
            for (const td of state.tendrils) {
                const bx = td.xFrac * w;
                const sway = Math.sin(state.t * 1.4 + td.phase) * 18;
                const distMouse = Math.hypot(state.mouseX - bx, state.mouseY - (h - 30));
                const pull = distMouse < 160 ? (state.mouseX - bx) * 0.16 : 0;

                ctx.beginPath();
                ctx.moveTo(bx - td.width, h);
                ctx.quadraticCurveTo(bx + sway * 0.5 + pull, h - td.height * 0.6, bx + sway + pull, h - td.height);
                ctx.quadraticCurveTo(bx + sway * 0.5 + td.width * 0.6 + pull, h - td.height * 0.5, bx + td.width, h);
                ctx.closePath();
                ctx.fillStyle = "rgba(2, 3, 6, 0.88)";
                ctx.fill();
            }

            // C) Mar de Líquido Negro na borda inferior
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w; x += 24) {
                const y = h - 18 + Math.sin(x * 0.015 + state.t) * 6 + Math.cos(x * 0.03 - state.t * 1.3) * 3;
                ctx.lineTo(x, y);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fillStyle = "rgba(0, 0, 0, 0.92)";
            ctx.fill();

            // D) Gotas de Vazio / Faíscas de Alma do cursor e clique
            for (let i = state.bursts.length - 1; i >= 0; i--) {
                const b = state.bursts[i];
                b.x += b.vx;
                b.y += b.vy;
                b.life -= 0.032;
                if (b.life <= 0) { state.bursts.splice(i, 1); continue; }
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
                if (b.dark) {
                    ctx.fillStyle = `rgba(3, 4, 8, ${b.life * 0.95})`;
                    ctx.strokeStyle = `rgba(241, 245, 249, ${b.life * 0.45})`;
                    ctx.lineWidth = 1;
                    ctx.fill();
                    ctx.stroke();
                } else {
                    ctx.fillStyle = `rgba(255, 255, 255, ${b.life * 0.9})`;
                    ctx.fill();
                }
            }

            rafId = requestAnimationFrame(draw);
        };

        rafId = requestAnimationFrame(draw);
        activeCanvases.set(screenEl, { rafId });
    }

    // ------------------------------------------------------------------------
    // 2. RECIPIENTE DE ALMA (SOUL VESSEL) NA ABA DE COMBATE — 100% SEGURO
    // ------------------------------------------------------------------------
    function syncSoulOrbVisual(manaMod) {
        const orb = manaMod.querySelector(".vazio-soul-orb");
        const valEl = manaMod.querySelector(".vazio-soul-val");
        if (!orb || !valEl) return;

        const headText = manaMod.querySelector(".mana-head")?.textContent || "";
        const match = headText.match(/(\d+)\s*\/\s*(\d+)/);
        let pct = 0;
        let label = "0 / 0";

        if (match) {
            const cur = Number(match[1]);
            const max = Math.max(1, Number(match[2]));
            pct = Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
            label = `${cur} / ${max}`;
        } else {
            const fillEl = manaMod.querySelector(".mana-bar-fill");
            const wPct = parseFloat(fillEl?.style?.width || "0") || 0;
            pct = Math.max(0, Math.min(100, Math.round(wPct)));
            label = `${pct}%`;
        }

        if (orb.dataset.lastPct !== String(pct)) {
            orb.dataset.lastPct = String(pct);
            orb.style.setProperty("--soul-pct", `${pct}%`);
            orb.style.setProperty("--eyes-op", pct >= 28 ? "0.92" : "0.22");
        }
        if (valEl.textContent !== label) {
            valEl.textContent = label;
        }
    }

    function mountSoulVesselSafe(manaMod) {
        if (!manaMod.querySelector(".vazio-soul-hud")) {
            const hud = document.createElement("div");
            hud.className = "vazio-soul-hud";
            hud.innerHTML = `
                <div class="vazio-soul-orb-wrap" title="Recipiente de Alma (Energia Nexus)">
                    <div class="vazio-soul-orb" style="--soul-pct: 0%; --eyes-op: 0.22;">
                        <div class="vazio-soul-liquid"></div>
                        <div class="vazio-soul-eyes"><span></span><span></span></div>
                    </div>
                </div>
                <div class="vazio-soul-meta">
                    <span class="vazio-soul-title">Alma // Nexus</span>
                    <span class="vazio-soul-val">—</span>
                </div>
            `;
            manaMod.prepend(hud);
        }
        syncSoulOrbVisual(manaMod);
    }

    // ------------------------------------------------------------------------
    // 3. LOOP LEVE (500ms) — NUNCA TRAVA O SVELTE NEM DISPARA LOOP INFINITO
    // ------------------------------------------------------------------------
    setInterval(() => {
        const vazioRoots = document.querySelectorAll(".theme-vazio");
        if (!vazioRoots.length) return;

        vazioRoots.forEach((root) => {
            const screen = root.querySelector(".inner-terminal-screen");
            if (screen) initAbyssCanvas(screen);

            const manaMod = root.querySelector(".mana-module");
            if (manaMod) mountSoulVesselSafe(manaMod);
        });
    }, 500);

    console.log("Multiversus | ✦ Tema Vazio Premium (Abismo Vivo + Soul Vessel Seguro) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 25_tema_vazio_premium.js:", err);
    }
}
