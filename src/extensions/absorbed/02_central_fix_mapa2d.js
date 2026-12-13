// Absorvido automaticamente de: Central MV — Fix Mapa 2D (id: EY7DMsF6WV3dM8vT)
// Grupo: centralAtlas
export function initCentralFixMapa2D() {
    try {
// ============================================================================
// CENTRAL MV — FIX MAPA 2D (TRAVA FÍSICA DE ZOOM CONTRA SALTO P/ 61% / 100%)
// Script independente no MV Script Hub • Zero interferência no Globo 3D
// ============================================================================
(() => {
    if (window._mvMap2DFixInstalled) return;
    window._mvMap2DFixInstalled = true;

    const proto = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "transform")
        ? CSSStyleDeclaration.prototype
        : (window.CSS2Properties?.prototype || null);
    const desc = proto ? Object.getOwnPropertyDescriptor(proto, "transform") : null;

    if (!desc?.set || !desc?.get) {
        console.warn("Central MV | Fix Mapa 2D: navegador não expõe setter de transform.");
        return;
    }

    let activeStageEl = null;
    let lockedScale = null;
    let lockedTransform = "";
    let zoomIntentUntil = 0;
    let isDraggingMap = false;

    const parseScale = (tf = "") => {
        const m = String(tf).match(/scale\(\s*([0-9.]+)\s*\)/i);
        return m ? parseFloat(m[1]) : null;
    };

    const syncZoomLabel = (z) => {
        const lbl = document.getElementById("t31-zval");
        if (lbl && z) lbl.textContent = `${Math.round(z * 100)}%`;
    };

    // Intercepta a escrita de transform APENAS no .at31-stage do Mapa 2D (síncrono, antes de pintar)
    Object.defineProperty(proto, "transform", {
        configurable: true,
        enumerable: desc.enumerable,
        get() {
            return desc.get.call(this);
        },
        set(val) {
            if (typeof val === "string" && val.includes("scale(")) {
                const vp = document.getElementById("at31-viewport");
                if (vp) {
                    if (!activeStageEl || !activeStageEl.isConnected) {
                        activeStageEl = vp.querySelector(".at31-stage");
                    }
                    if (activeStageEl && activeStageEl.style === this) {
                        const incomingScale = parseScale(val);
                        const now = Date.now();

                        // 1. Usuário está dando zoom intencional (rodinha ou botões + / - / ◎ / 🎯)
                        if (now <= zoomIntentUntil || lockedScale === null) {
                            if (incomingScale !== null) {
                                lockedScale = incomingScale;
                                lockedTransform = val;
                            }
                            return desc.set.call(this, val);
                        }

                        // 2. Usuário está arrastando o mapa: aceita o translate, mas TRAVA o scale
                        if (isDraggingMap) {
                            if (incomingScale !== null && Math.abs(incomingScale - lockedScale) > 0.01) {
                                val = val.replace(/scale\(\s*[0-9.]+\s*\)/i, `scale(${lockedScale})`);
                                syncZoomLabel(lockedScale);
                            }
                            lockedTransform = val;
                            return desc.set.call(this, val);
                        }

                        // 3. Clique em pin / re-render acidental tentando resetar para 61% ou 100%: bloqueia
                        if (incomingScale !== null && Math.abs(incomingScale - lockedScale) > 0.02) {
                            syncZoomLabel(lockedScale);
                            return desc.set.call(this, lockedTransform || val.replace(/scale\(\s*[0-9.]+\s*\)/i, `scale(${lockedScale})`));
                        }

                        lockedTransform = val;
                    }
                }
            }
            return desc.set.call(this, val);
        }
    });

    // Libera mudança de scale APENAS em ações explícitas de zoom/foco/reset
    document.addEventListener("wheel", (e) => {
        if (e.target?.closest?.("#at31-viewport")) {
            zoomIntentUntil = Date.now() + 250;
        }
    }, { capture: true, passive: true });

    document.addEventListener("mousedown", (e) => {
        const vp = e.target?.closest?.("#at31-viewport");
        if (vp && e.button === 0 && !e.target.closest(".at31-pin, .at31-ev-pin, .at31-vertex, .at31-midpoint, button, .at31-sel-dock")) {
            isDraggingMap = true;
        }
    }, true);

    window.addEventListener("mouseup", () => {
        isDraggingMap = false;
    }, true);

    document.addEventListener("click", (e) => {
        const t = e.target;
        if (t?.closest?.("#t31-zin, #t31-zout, #dk31-foc, #at32-search-go")) {
            zoomIntentUntil = Date.now() + 350;
        } else if (t?.closest?.("#t31-center, #at31-m2d, #at31-m3d")) {
            lockedScale = null;
            lockedTransform = "";
            activeStageEl = null;
            zoomIntentUntil = Date.now() + 450;
        }
    }, true);

    console.log("Central MV | Fix Mapa 2D (Trava Física de Zoom) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 02_central_fix_mapa2d.js:", err);
    }
}
