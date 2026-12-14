// ============================================================================
// MULTIVERSUS RPG — SISTEMA DE TRANSFORMAÇÃO NO TOKEN HUD (VISUAL, SOM & AURA)
// Integra-se ao renderTokenHUD, sincroniza som + aura PIXI entre todos os jogadores
// e compartilha 100% os perfis de flags.multiversus-rpg.visualProfiles da aba Perfil.
// ============================================================================

import TokenTransformModal from '../apps/TokenTransformModal.svelte';
import { sanitizeUrl } from './SecurityLayer.js';

const MODULE_ID = "multiversus-rpg";

export const AURA_TYPES = [
    { id: "none", label: "Sem Aura", icon: "fa-ban" },
    { id: "ki_saiyan", label: "Aura Ki (Dragon Ball)", icon: "fa-fire" },
    { id: "particles", label: "Partículas Flutuantes", icon: "fa-sparkles" },
    { id: "lightning", label: "Descarga Elétrica / Raios", icon: "fa-bolt" },
    { id: "flame_ring", label: "Anel de Chamas / Inferno", icon: "fa-fire-alt" },
    { id: "void_pulse", label: "Abismo / Pulso Sombrio", icon: "fa-circle-notch" },
    { id: "divine_halo", label: "Halo Divino / Radiante", icon: "fa-sun" },
    { id: "custom_anim", label: "Animação Personalizada (Outro Módulo / Arquivo)", icon: "fa-film" }
];

function isVideoPath(path) {
    return /\.(webm|mp4|m4v|ogv)(\?.*)?$/i.test(String(path || "").trim());
}

function isSequencerDbKey(path) {
    const clean = String(path || "").trim();
    if (!clean || clean.includes("/") || clean.includes("\\")) return false;
    if (/\.(webm|mp4|m4v|ogv|gif|webp|png|jpe?g|svg)(\?.*)?$/i.test(clean)) return false;
    return Boolean(globalThis.Sequence && globalThis.Sequencer?.Database?.entryExists?.(clean));
}

function stopSequencerAura(token) {
    if (!token) return;
    try {
        if (globalThis.Sequencer?.EffectManager?.endEffects) {
            globalThis.Sequencer.EffectManager.endEffects({ name: `mv-custom-aura-${token.id}`, object: token });
        }
    } catch {}
}

function hexToNumber(hex, fallback = 0xffea00) {
    if (typeof hex === "number") return hex;
    const clean = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-f]{6}$/i.test(clean)) return parseInt(clean, 16);
    if (/^[0-9a-f]{3}$/i.test(clean)) {
        return parseInt(clean.split("").map(c => c + c).join(""), 16);
    }
    return fallback;
}

export function playTransformSound(url, volume = 0.8) {
    const clean = sanitizeUrl(url);
    if (!clean) return;
    const vol = Math.min(1, Math.max(0, Number(volume ?? 0.8)));

    // Links externos HTTP/HTTPS funcionam de forma mais estável com HTML5 Audio
    if (/^https?:\/\//i.test(clean)) {
        try {
            const audio = new Audio(clean);
            audio.volume = vol;
            audio.loop = false;
            audio.play().catch(() => {
                // Fallback via Foundry AudioHelper
                const helper = foundry?.audio?.AudioHelper || globalThis.AudioHelper;
                helper?.play?.({ src: clean, volume: vol, autoplay: true, loop: false }, false);
            });
            return;
        } catch {}
    }

    try {
        const helper = foundry?.audio?.AudioHelper || globalThis.AudioHelper;
        if (helper?.play) {
            helper.play({ src: clean, volume: vol, autoplay: true, loop: false }, false);
        } else {
            const audio = new Audio(clean);
            audio.volume = vol;
            audio.play().catch(() => {});
        }
    } catch {}
}

// ============================================================================
// MOTOR DE RENDERIZAÇÃO PIXI DAS AURAS NO CANVAS
// ============================================================================
const activeBursts = [];
let tickerBound = false;

export function triggerTransformBurst(token, color1 = "#ffea00", color2 = "#ff6600") {
    if (!token || !globalThis.PIXI) return;
    const g = new PIXI.Graphics();
    g.zIndex = 200;
    token.addChild(g);
    activeBursts.push({
        token,
        graphics: g,
        c1: hexToNumber(color1, 0xffea00),
        c2: hexToNumber(color2, 0xff6600),
        progress: 0
    });
    ensureTicker();
}

function removeAuraGraphics(token) {
    if (!token) return;
    stopSequencerAura(token);
    if (token._mvAuraState?.videoEl) {
        try {
            token._mvAuraState.videoEl.pause();
            token._mvAuraState.videoEl.removeAttribute("src");
            token._mvAuraState.videoEl.load();
        } catch {}
    }
    if (token._mvAuraState?.sprite) {
        try {
            token._mvAuraState.sprite.parent?.removeChild(token._mvAuraState.sprite);
            token._mvAuraState.sprite.destroy({ texture: Boolean(token._mvAuraState.ownsTexture), baseTexture: Boolean(token._mvAuraState.ownsTexture) });
        } catch {}
    }
    if (token._mvAuraState?.graphics) {
        try {
            token._mvAuraState.graphics.parent?.removeChild(token._mvAuraState.graphics);
            token._mvAuraState.graphics.destroy();
        } catch {}
    }
    token._mvAuraState = null;
}

function mountCustomAnimationAura(token, aura) {
    const rawPath = String(aura.customAnimPath || "").trim();
    if (!rawPath) {
        removeAuraGraphics(token);
        return;
    }

    const scaleMult = Math.min(3.5, Math.max(0.4, Number(aura.customScale ?? 1.6)));
    const opacity = Math.min(1, Math.max(0.1, Number(aura.customOpacity ?? 0.9)));
    const useTint = Boolean(aura.customUseTint);
    const tintNum = useTint ? hexToNumber(aura.customTintColor || aura.color, 0xffffff) : 0xffffff;
    const blendAdd = aura.customBlendAdd !== false;
    const belowToken = aura.customBelowToken !== false;

    const sig = JSON.stringify({ rawPath, scaleMult, opacity, useTint, tintNum, blendAdd, belowToken });
    if (token._mvAuraState?.isCustom && token._mvAuraState.customSig === sig) {
        return;
    }

    removeAuraGraphics(token);

    // 1) Se for chave do banco do Sequencer e o módulo Sequencer estiver ativo
    if (isSequencerDbKey(rawPath)) {
        try {
            const seq = new globalThis.Sequence();
            const eff = seq.effect()
                .file(rawPath)
                .name(`mv-custom-aura-${token.id}`)
                .attachTo(token)
                .scaleToObject(scaleMult)
                .opacity(opacity)
                .belowTokens(belowToken)
                .persist();
            if (useTint) eff.tint(tintNum);
            seq.play();
            token._mvAuraState = { isCustom: true, isSequencer: true, customSig: sig, aura };
            return;
        } catch (err) {
            console.warn("[MV Transform] Falha ao tocar animação via Sequencer, tentando PIXI:", err);
        }
    }

    // 2) Renderização nativa PIXI Sprite (funciona com .webm, .mp4, .gif, .webp, .png de qualquer módulo sem depender do Sequencer!)
    const cleanPath = sanitizeUrl(rawPath) || rawPath;
    let texture = null;
    let videoEl = null;
    let ownsTexture = false;

    try {
        if (isVideoPath(cleanPath)) {
            videoEl = document.createElement("video");
            videoEl.src = cleanPath;
            videoEl.crossOrigin = "anonymous";
            videoEl.loop = true;
            videoEl.muted = true;
            videoEl.playsInline = true;
            videoEl.autoplay = true;
            videoEl.play().catch(() => {});
            texture = PIXI.Texture.from(videoEl);
            ownsTexture = true;
        } else {
            texture = PIXI.Texture.from(cleanPath);
        }
    } catch (err) {
        console.warn("[MV Transform] Falha ao carregar animação personalizada:", err);
        return;
    }

    const sprite = new PIXI.Sprite(texture);
    sprite.anchor.set(0.5, 0.5);
    sprite.alpha = opacity;
    sprite.tint = tintNum;
    sprite.zIndex = belowToken ? -10 : 120;
    try {
        sprite.blendMode = blendAdd ? (PIXI.BLEND_MODES?.ADD ?? "add") : (PIXI.BLEND_MODES?.NORMAL ?? "normal");
    } catch {}

    const syncSize = () => {
        if (sprite.destroyed || !token.document) return;
        const w = token.w || (token.document.width * (canvas.grid?.size || 100));
        const h = token.h || (token.document.height * (canvas.grid?.size || 100));
        const targetSize = Math.max(w, h) * scaleMult;
        sprite.position.set(w / 2, h / 2);
        sprite.width = targetSize;
        sprite.height = targetSize;
    };
    syncSize();
    if (videoEl) {
        videoEl.addEventListener("loadedmetadata", syncSize, { once: true });
    } else if (texture?.baseTexture && !texture.baseTexture.valid) {
        texture.baseTexture.once?.("loaded", syncSize);
    }

    try {
        if (belowToken) token.addChildAt(sprite, 0);
        else token.addChild(sprite);
    } catch {
        token.addChild(sprite);
    }

    token._mvAuraState = {
        isCustom: true,
        isSequencer: false,
        customSig: sig,
        sprite,
        videoEl,
        ownsTexture,
        syncSize,
        aura
    };
    ensureTicker();
}

export function syncTokenAura(token) {
    if (!token || !token.document || !globalThis.PIXI) return;
    const aura = token.document.getFlag(MODULE_ID, "activeAura");
    if (!aura || !aura.type || aura.type === "none") {
        removeAuraGraphics(token);
        return;
    }

    if (aura.type === "custom_anim") {
        mountCustomAnimationAura(token, aura);
        return;
    }

    if (token._mvAuraState?.isCustom) {
        removeAuraGraphics(token);
    }

    if (!token._mvAuraState || !token._mvAuraState.graphics || token._mvAuraState.graphics.destroyed) {
        const g = new PIXI.Graphics();
        // Insere atrás da arte do token quando possível
        try {
            token.addChildAt(g, 0);
        } catch {
            token.addChild(g);
        }
        const particles = Array.from({ length: 24 }, () => ({
            angle: Math.random() * Math.PI * 2,
            dist: 0.4 + Math.random() * 0.55,
            speed: 0.012 + Math.random() * 0.028,
            rise: Math.random(),
            size: 1.8 + Math.random() * 3.8,
            phase: Math.random() * Math.PI * 2
        }));
        token._mvAuraState = {
            graphics: g,
            time: Math.random() * 10,
            particles,
            aura
        };
    } else {
        token._mvAuraState.aura = aura;
    }

    ensureTicker();
}

function drawAuraFrame(token, state, deltaSec) {
    const g = state.graphics;
    const aura = state.aura;
    if (!g || g.destroyed || !token.document) return;

    state.time += deltaSec;
    const t = state.time;

    const w = token.w || (token.document.width * (canvas.grid?.size || 100));
    const h = token.h || (token.document.height * (canvas.grid?.size || 100));
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.max(w, h) * 0.56;
    const intensity = Math.min(2.2, Math.max(0.4, Number(aura.intensity ?? 1.0)));
    const c1 = hexToNumber(aura.color, 0xffea00);
    const c2 = hexToNumber(aura.color2 || aura.color, 0xff6600);

    g.clear();

    // Blend mode aditivo para auras luminosas (efeito neon/energia real no canvas PIXI)
    try {
        const addMode = PIXI.BLEND_MODES?.ADD ?? "add";
        const normalMode = PIXI.BLEND_MODES?.NORMAL ?? "normal";
        g.blendMode = aura.type === "void_pulse" ? normalMode : addMode;
    } catch {}

    const drawSoftGlow = (x, y, radius, col, maxAlpha, steps = 4) => {
        g.lineStyle(0);
        for (let s = steps; s >= 1; s--) {
            const frac = s / steps;
            g.beginFill(col, (maxAlpha / steps) * (1.25 - frac * 0.55));
            g.drawCircle(x, y, radius * (0.45 + frac * 0.72));
            g.endFill();
        }
    };

    if (aura.type === "ki_saiyan") {
        // Aura Ki estilo Dragon Ball: brilho radial suave + manto de chamas ascendentes + núcleo branco + faíscas SSJ2 + partículas subindo
        const pulse = 1 + Math.sin(t * 11) * 0.055;
        drawSoftGlow(cx, cy, baseR * 1.26 * pulse, c2, 0.24 * Math.min(1.5, intensity), 5);
        drawSoftGlow(cx, cy, baseR * 0.98 * pulse, c1, 0.28 * Math.min(1.5, intensity), 4);

        // Camada externa de chamas Ki pontiagudas subindo com curvas suaves
        const spikes = 22;
        g.lineStyle(2.8 * intensity, c2, 0.55);
        g.beginFill(c2, 0.22);
        for (let i = 0; i <= spikes; i++) {
            const ang = (i / spikes) * Math.PI * 2;
            const isTop = Math.sin(ang) < 0;
            const upwardBias = isTop ? (1.22 + Math.abs(Math.sin(ang)) * 0.26) : 0.92;
            const wave = Math.sin(t * 14 + i * 2.3) * 0.14 + Math.cos(t * 9 - i * 1.4) * 0.08;
            const r = baseR * (1.04 + wave) * upwardBias * (0.86 + 0.14 * intensity);
            const lift = isTop ? Math.abs(Math.sin(t * 11 + i)) * 15 * intensity : 0;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r - lift;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
        g.endFill();

        // Camada intermediária brilhante
        g.lineStyle(2 * intensity, c1, 0.88);
        g.beginFill(c1, 0.22);
        for (let i = 0; i <= 18; i++) {
            const ang = (i / 18) * Math.PI * 2 + 0.15;
            const isTop = Math.sin(ang) < 0;
            const r = baseR * (0.9 + Math.sin(t * 16 + i * 1.9) * 0.11) * (isTop ? 1.15 : 0.94);
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r - (isTop ? 9 * intensity : 0);
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
        g.endFill();

        // Núcleo branco-quente interno
        g.lineStyle(1.4, 0xffffff, 0.72);
        g.beginFill(0xffffff, 0.09);
        for (let i = 0; i <= 14; i++) {
            const ang = (i / 14) * Math.PI * 2 - 0.1;
            const r = baseR * (0.76 + Math.sin(t * 19 + i * 2.1) * 0.08);
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r - (Math.sin(ang) < 0 ? 5 * intensity : 0);
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
        g.endFill();

        // Partículas de Ki subindo rápido
        for (let i = 0; i < 12; i++) {
            const p = state.particles[i];
            p.rise = (p.rise + deltaSec * (0.85 + (i % 3) * 0.22) * intensity) % 1;
            const px = cx + Math.cos(p.angle + Math.sin(t * 4 + i) * 0.18) * baseR * (0.5 + p.dist * 0.55);
            const py = cy + baseR * 0.65 - p.rise * h * 1.35;
            const a = Math.sin(p.rise * Math.PI) * 0.85;
            g.lineStyle(0);
            g.beginFill(c1, a * 0.5);
            g.drawEllipse(px, py, p.size * 0.7, p.size * 2.2);
            g.endFill();
            g.beginFill(0xffffff, a * 0.85);
            g.drawCircle(px, py, p.size * 0.45);
            g.endFill();
        }

        // Faíscas elétricas ocasionais (estilo SSJ2)
        if (Math.sin(t * 17) > 0.25) {
            const startAng = (Math.floor(t * 10) * 1.7) % (Math.PI * 2);
            const pts = [];
            for (let s = 0; s <= 5; s++) {
                const a2 = startAng + s * 0.32;
                const rad = baseR * (0.82 + (s % 2 ? 0.3 : -0.04));
                pts.push([cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad]);
            }
            g.lineStyle(4.5, c1, 0.35);
            pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
            g.lineStyle(1.8, 0xffffff, 0.95);
            pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        }
    } else if (aura.type === "particles") {
        // Halo luminoso suave + orbes brilhantes com núcleo branco e halo externo flutuando/orbitando
        drawSoftGlow(cx, cy, baseR * 1.15, c1, 0.22 * Math.min(1.5, intensity), 4);

        g.lineStyle(2.5, c2, 0.22);
        g.drawCircle(cx, cy, baseR * (1.02 + Math.sin(t * 3) * 0.04));
        g.lineStyle(1.2, c1, 0.55);
        g.drawCircle(cx, cy, baseR * (0.94 + Math.cos(t * 2.4) * 0.03));

        for (const p of state.particles) {
            p.angle += p.speed * intensity;
            p.rise = (p.rise + deltaSec * 0.48 * intensity) % 1;
            const px = cx + Math.cos(p.angle) * baseR * (0.58 + p.dist * 0.62);
            const py = cy + Math.sin(p.angle) * baseR * 0.52 - (p.rise - 0.5) * h * 1.3;
            const alpha = Math.sin(p.rise * Math.PI) * 0.92;
            const sz = p.size * (0.68 + 0.32 * intensity);
            const col = p.size > 3.5 ? c1 : c2;
            g.lineStyle(0);
            g.beginFill(col, alpha * 0.28);
            g.drawCircle(px, py, sz * 2.1);
            g.endFill();
            g.beginFill(col, alpha * 0.85);
            g.drawCircle(px, py, sz);
            g.endFill();
            g.beginFill(0xffffff, alpha * 0.9);
            g.drawCircle(px, py, sz * 0.42);
            g.endFill();
        }
    } else if (aura.type === "lightning") {
        // Descarga elétrica de alta voltagem com brilho duplo (halo colorido + núcleo branco) e arcos ramificados
        drawSoftGlow(cx, cy, baseR * 1.18, c2, 0.24 * Math.min(1.5, intensity), 4);

        const bolts = 5;
        for (let b = 0; b < bolts; b++) {
            const baseAng = t * 2.8 + (b * Math.PI * 2) / bolts;
            const segs = 7;
            const pts = [];
            for (let s = 0; s <= segs; s++) {
                const ang = baseAng + (s / segs) * 1.3;
                const jitter = Math.sin(t * 48 + b * 7 + s * 13) * 0.22 + Math.cos(t * 31 - s * 5) * 0.08;
                const r = baseR * (0.94 + jitter) * (0.85 + 0.15 * intensity);
                pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
            }
            g.lineStyle(5.2 * intensity, b % 2 === 0 ? c1 : c2, 0.32);
            pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
            g.lineStyle(1.8 * intensity, 0xffffff, 0.95);
            pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        }
    } else if (aura.type === "flame_ring") {
        // Anel de chamas duplo ondulante + brasas luminosas subindo
        drawSoftGlow(cx, cy, baseR * 1.2, c2, 0.25 * Math.min(1.5, intensity), 4);

        const pts = 32;
        g.lineStyle(6 * intensity, c2, 0.38);
        g.beginFill(c2, 0.14);
        for (let i = 0; i <= pts; i++) {
            const ang = (i / pts) * Math.PI * 2;
            const r = baseR * (1.06 + Math.sin(ang * 7 + t * 9) * 0.1 + Math.cos(ang * 4 - t * 6) * 0.06);
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
        g.endFill();

        g.lineStyle(2.6 * intensity, c1, 0.9);
        g.beginFill(c1, 0.16);
        for (let i = 0; i <= pts; i++) {
            const ang = (i / pts) * Math.PI * 2;
            const r = baseR * (0.96 + Math.sin(ang * 6 - t * 10) * 0.08);
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.closePath();
        g.endFill();

        for (let i = 0; i < 14; i++) {
            const p = state.particles[i];
            p.rise = (p.rise + deltaSec * 0.72 * intensity) % 1;
            const ang = p.angle + Math.sin(t * 3.5 + i) * 0.22;
            const px = cx + Math.cos(ang) * baseR * (0.9 + (i % 3) * 0.08);
            const py = cy + Math.sin(ang) * baseR * 0.9 - p.rise * 34 * intensity;
            const a = (1 - p.rise) * 0.92;
            g.lineStyle(0);
            g.beginFill(c2, a * 0.4);
            g.drawCircle(px, py, p.size * 1.4);
            g.endFill();
            g.beginFill(0xffffff, a * 0.9);
            g.drawCircle(px, py, p.size * 0.55);
            g.endFill();
        }
    } else if (aura.type === "void_pulse") {
        // Pulso sombrio / abismo gravitacional com núcleo escuro, anéis implosivos e partículas sendo sugadas
        drawSoftGlow(cx, cy, baseR * 1.24, 0x05000c, 0.72, 4);

        for (let ring = 0; ring < 4; ring++) {
            const phase = (t * 0.65 + ring / 4) % 1;
            const r = baseR * (1.42 - phase * 0.75);
            const a = Math.sin(phase * Math.PI) * 0.88;
            g.lineStyle(4.2 * intensity, ring % 2 === 0 ? c1 : c2, a * 0.35);
            g.drawCircle(cx, cy, r);
            g.lineStyle(1.6 * intensity, ring % 2 === 0 ? c1 : c2, a);
            g.drawCircle(cx, cy, r);
        }

        for (let i = 0; i < 14; i++) {
            const p = state.particles[i];
            p.angle -= p.speed * 1.4 * intensity;
            p.rise = (p.rise + deltaSec * 0.65 * intensity) % 1;
            const rad = baseR * (1.45 - p.rise * 0.85);
            const px = cx + Math.cos(p.angle) * rad;
            const py = cy + Math.sin(p.angle) * rad;
            const a = Math.sin(p.rise * Math.PI) * 0.9;
            g.lineStyle(0);
            g.beginFill(i % 2 === 0 ? c1 : c2, a);
            g.drawCircle(px, py, p.size * 0.85);
            g.endFill();
        }
    } else if (aura.type === "divine_halo") {
        // Halo divino radiante com brilho celestial, anéis duplos contra-rotativos, feixes de luz e motas douradas
        drawSoftGlow(cx, cy, baseR * 1.32, c1, 0.28 * Math.min(1.5, intensity), 5);

        g.lineStyle(4.5 * intensity, c1, 0.3);
        g.drawCircle(cx, cy, baseR * 1.06);
        g.lineStyle(2 * intensity, 0xffffff, 0.9);
        g.drawCircle(cx, cy, baseR * 1.06);

        g.lineStyle(1.5, c2, 0.75);
        g.drawCircle(cx, cy, baseR * (1.2 + Math.sin(t * 2.5) * 0.03));

        const rays = 12;
        for (let i = 0; i < rays; i++) {
            const ang = t * 0.7 + (i * Math.PI * 2) / rays;
            const rIn = baseR * 0.94;
            const rOut = baseR * (i % 2 === 0 ? 1.42 : 1.24) + Math.sin(t * 4 + i) * 6;
            g.lineStyle(3.5 * intensity, c1, 0.25);
            g.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
            g.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
            g.lineStyle(1.4 * intensity, 0xffffff, 0.85);
            g.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
            g.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
        }

        for (let i = 0; i < 10; i++) {
            const p = state.particles[i];
            p.angle += p.speed * 0.6;
            const rad = baseR * (1.02 + Math.sin(t * 3 + i) * 0.18);
            const px = cx + Math.cos(p.angle) * rad;
            const py = cy + Math.sin(p.angle) * rad;
            const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * 5 + i));
            g.lineStyle(0);
            g.beginFill(0xffffff, twinkle);
            g.drawCircle(px, py, 2.2 * intensity);
            g.endFill();
        }
    }
}

function tickAllAuras(tickerOrDelta) {
    if (!canvas?.ready || !canvas.tokens?.placeables) return;
    const deltaMs = typeof tickerOrDelta === "number"
        ? (tickerOrDelta * (1000 / 60))
        : (tickerOrDelta?.deltaMS || 16.6);
    const deltaSec = Math.min(0.05, deltaMs / 1000);

    for (const token of canvas.tokens.placeables) {
        if (token._mvAuraState) {
            if (token._mvAuraState.isCustom) {
                token._mvAuraState.syncSize?.();
            } else {
                drawAuraFrame(token, token._mvAuraState, deltaSec);
            }
        }
    }

    // Atualiza flashes de explosão de transformação
    for (let i = activeBursts.length - 1; i >= 0; i--) {
        const b = activeBursts[i];
        b.progress += deltaSec * 1.35;
        if (!b.graphics || b.graphics.destroyed || b.progress >= 1) {
            try {
                b.graphics?.parent?.removeChild(b.graphics);
                b.graphics?.destroy();
            } catch {}
            activeBursts.splice(i, 1);
            continue;
        }
        const w = b.token.w || 100;
        const h = b.token.h || 100;
        const cx = w / 2;
        const cy = h / 2;
        const maxR = Math.max(w, h) * 1.85;
        const ease = 1 - Math.pow(1 - b.progress, 3);
        const r = maxR * (0.25 + ease * 0.75);
        const alpha = 1 - b.progress;

        try { b.graphics.blendMode = PIXI.BLEND_MODES?.ADD ?? "add"; } catch {}
        b.graphics.clear();
        b.graphics.lineStyle(8 * alpha, b.c2, alpha * 0.55);
        b.graphics.beginFill(b.c1, alpha * 0.22);
        b.graphics.drawCircle(cx, cy, r);
        b.graphics.endFill();
        b.graphics.lineStyle(3 * alpha, 0xffffff, alpha * 0.95);
        b.graphics.drawCircle(cx, cy, r * 0.88);
        // Feixes radiais da explosão inicial
        b.graphics.lineStyle(2 * alpha, 0xffffff, alpha * 0.75);
        for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + b.progress * 0.6;
            b.graphics.moveTo(cx + Math.cos(ang) * r * 0.5, cy + Math.sin(ang) * r * 0.5);
            b.graphics.lineTo(cx + Math.cos(ang) * r * 1.12, cy + Math.sin(ang) * r * 1.12);
        }
    }
}

function ensureTicker() {
    if (tickerBound || !canvas?.app?.ticker) return;
    canvas.app.ticker.add(tickAllAuras);
    tickerBound = true;
}

// ============================================================================
// APLICAÇÃO DE TRANSFORMAÇÃO (VISUAL + TOKEN + SOM 1X + AURA PERSISTENTE)
// ============================================================================
export async function applyVisualTransformation(actor, token, profile) {
    if (!actor || !profile) return;

    const updates = {};
    if (profile.actorImg) updates.img = profile.actorImg;
    if (profile.tokenImg) {
        updates["prototypeToken.texture.src"] = profile.tokenImg;
        updates[`flags.${MODULE_ID}.tokenImg`] = profile.tokenImg;
    }
    if (profile.halfBodyImg) {
        updates[`flags.${MODULE_ID}.halfBodyImg`] = profile.halfBodyImg;
    }
    if (profile.name) updates["prototypeToken.name"] = profile.name;

    await actor.update(updates, { render: false });

    const hasAura = profile.auraType && profile.auraType !== "none";
    const auraPayload = hasAura
        ? {
            type: profile.auraType,
            color: profile.auraColor || "#ffea00",
            color2: profile.auraColor2 || profile.auraColor || "#ff6600",
            intensity: Number(profile.auraIntensity ?? 1.0),
            customAnimPath: String(profile.customAnimPath || "").trim(),
            customUseTint: Boolean(profile.customUseTint),
            customTintColor: profile.customTintColor || profile.auraColor || "#ffffff",
            customScale: Number(profile.customScale ?? 1.6),
            customOpacity: Number(profile.customOpacity ?? 0.9),
            customBlendAdd: profile.customBlendAdd !== false,
            customBelowToken: profile.customBelowToken !== false,
            profileId: profile.id,
            profileName: profile.name
        }
        : null;

    const targetTokens = [];
    if (token?.document) {
        targetTokens.push(token);
    } else {
        targetTokens.push(...actor.getActiveTokens());
    }

    for (const t of targetTokens) {
        const tUpdates = {};
        if (profile.tokenImg) tUpdates["texture.src"] = profile.tokenImg;
        if (profile.name) tUpdates["name"] = profile.name;
        if (auraPayload) {
            tUpdates[`flags.${MODULE_ID}.activeAura`] = auraPayload;
        } else {
            tUpdates[`flags.${MODULE_ID}.-=activeAura`] = null;
        }
        await t.document.update(tUpdates);
        syncTokenAura(t);
        if (hasAura) {
            triggerTransformBurst(t, auraPayload.color, auraPayload.color2);
        }
    }

    // Toca o som da transformação 1x localmente e sincroniza com todos os jogadores
    const soundUrl = (profile.soundUrl || "").trim();
    const soundVolume = Number(profile.soundVolume ?? 0.8);
    if (soundUrl) {
        playTransformSound(soundUrl, soundVolume);
    }

    const firstToken = targetTokens[0];
    if (game.socket && (soundUrl || hasAura)) {
        game.socket.emit(`module.${MODULE_ID}`, {
            type: "MV_TOKEN_TRANSFORM_FX",
            sceneId: canvas.scene?.id || null,
            tokenId: firstToken?.id || null,
            soundUrl,
            soundVolume,
            hasAura,
            color1: auraPayload?.color || "#ffea00",
            color2: auraPayload?.color2 || "#ff6600"
        });
    }

    ui.notifications.info(`Transformação aplicada: ${profile.name}`);
}

export async function removeTokenAura(token) {
    if (!token?.document) return;
    await token.document.unsetFlag(MODULE_ID, "activeAura");
    removeAuraGraphics(token);
    ui.notifications.info("Aura removida do Token.");
}

// ============================================================================
// ABERTURA DO MODAL PELO TOKEN HUD
// ============================================================================
let activeModalInstance = null;
let activeModalHost = null;

export function openTokenTransformModal(token) {
    const actor = token?.actor;
    if (!actor) return ui.notifications.warn("Este Token não possui ficha vinculada.");

    if (activeModalInstance) {
        try { activeModalInstance.$destroy(); } catch {}
        activeModalHost?.remove();
        activeModalInstance = null;
        activeModalHost = null;
    }

    const host = document.createElement("div");
    host.id = "mv-token-transform-root";
    document.body.appendChild(host);
    activeModalHost = host;

    activeModalInstance = new TokenTransformModal({
        target: host,
        props: { actor, token }
    });

    activeModalInstance.$on("close", () => {
        try { activeModalInstance.$destroy(); } catch {}
        host.remove();
        activeModalInstance = null;
        activeModalHost = null;
    });
}

// ============================================================================
// INICIALIZAÇÃO DOS HOOKS DO FOUNDRY
// ============================================================================
export const TokenTransformSystem = {
    init() {
        if (window._mvTokenTransformInit) return;
        window._mvTokenTransformInit = true;

        // 1. Botão "Transformação" no Token HUD
        Hooks.on("renderTokenHUD", (hud, html) => {
            const token = hud?.object;
            if (!token || !token.actor) return;
            if (!token.isOwner && !game.user.isGM) return;

            const rootEl = html instanceof HTMLElement ? html : html?.[0];
            if (!rootEl) return;

            const col = rootEl.querySelector(".col.right") || rootEl.querySelector(".col.left");
            if (!col || col.querySelector(".mv-transform-hud-btn")) return;

            const hasActiveAura = Boolean(token.document?.getFlag(MODULE_ID, "activeAura")?.type);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `control-icon mv-transform-hud-btn ${hasActiveAura ? "active" : ""}`;
            btn.dataset.action = "mv-transform";
            btn.title = "Transformação (Visual, Som & Aura)";
            btn.innerHTML = `<i class="fas fa-bolt" style="color: ${hasActiveAura ? '#ffea00' : '#00e5ff'};"></i>`;

            btn.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                openTokenTransformModal(token);
            });

            col.appendChild(btn);
        });

        // 2. Sincronização das Auras PIXI no Canvas
        Hooks.on("canvasReady", () => {
            tickerBound = false;
            ensureTicker();
            for (const token of canvas.tokens?.placeables || []) {
                syncTokenAura(token);
            }
        });

        Hooks.on("drawToken", (token) => syncTokenAura(token));
        Hooks.on("refreshToken", (token) => {
            if (token.document?.getFlag(MODULE_ID, "activeAura")?.type && !token._mvAuraState) {
                syncTokenAura(token);
            }
        });
        Hooks.on("updateToken", (doc, changes) => {
            if (changes?.flags?.[MODULE_ID] !== undefined) {
                const token = doc.object;
                if (token) syncTokenAura(token);
            }
        });
        Hooks.on("destroyToken", (token) => removeAuraGraphics(token));

        // 3. Socket para sincronizar som (1x) + flash de transformação para todos os jogadores
        Hooks.once("ready", () => {
            if (!game.socket) return;
            game.socket.on(`module.${MODULE_ID}`, (payload) => {
                if (!payload || payload.type !== "MV_TOKEN_TRANSFORM_FX") return;
                if (payload.sceneId && canvas.scene?.id && payload.sceneId !== canvas.scene.id) return;

                if (payload.soundUrl) {
                    playTransformSound(payload.soundUrl, payload.soundVolume ?? 0.8);
                }
                if (payload.hasAura && payload.tokenId) {
                    const tok = canvas.tokens?.get(payload.tokenId);
                    if (tok) {
                        syncTokenAura(tok);
                        triggerTransformBurst(tok, payload.color1, payload.color2);
                    }
                }
            });
        });
    }
};
