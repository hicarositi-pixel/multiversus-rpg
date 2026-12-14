// ============================================================================
// MULTIVERSUS RPG — SCANNER DE POTENCIAL DE GUERRA (TECLA T)
// Integrado aos Perfis Profissionais da Central MV (mvAtlasData):
// • Tecla T sobre/mirando/selecionando um Token envia pedido ao Mestre.
// • Mestre recebe pop-up já pré-preenchido com os dados do Perfil Profissional
//   do alvo (Título, Facção, Status, Idade, Antecedentes) e decide quais
//   campos liberar (por padrão, apenas o PG).
// • Ao autorizar: salva novos dados retroativamente na ficha e no Perfil
//   Profissional, foca a câmera no Token, executa animação circular PIXI,
//   exibe HUD tático e envia whisper privado para o jogador + Mestres.
// ============================================================================

import { calculateWarPotential } from '../utils/WarPotential.js';
import { escapeHtml } from './SecurityLayer.js';
import { SHEET_THEMES } from '../data/SheetThemeDB.js';
import { CustomThemeDB } from '../database/CustomThemeDB.js';
import { ThemeEngine } from '../database/ThemeEngine.js';

const MODULE_ID = "multiversus-rpg";
const ATLAS_KEY = "mvAtlasData";

const MAIN_UI_PALETTES = {
    terminal:    { label: "TERMINAL_OS",       primary: "#00ff41", secondary: "#00bfff", bg: "#040806", panel: "rgba(6, 16, 10, 0.86)",   text: "#e2ffe8", font: "'Share Tech Mono', monospace" },
    chamas:      { label: "PROTOCOLO_INFERNO", primary: "#ff5a1f", secondary: "#ffcc00", bg: "#0d0401", panel: "rgba(22, 8, 3, 0.88)",    text: "#ffe4d1", font: "'Share Tech Mono', monospace" },
    blue_magic:  { label: "BLUE_MAGIC",        primary: "#00e5ff", secondary: "#3b82f6", bg: "#020817", panel: "rgba(5, 16, 36, 0.88)",   text: "#d8f8ff", font: "'Cinzel', 'Share Tech Mono', serif" },
    lobby:       { label: "LOBBY_TECH",        primary: "#00f3ff", secondary: "#9d4edd", bg: "#06060d", panel: "rgba(10, 12, 26, 0.88)",  text: "#dcfaff", font: "'Rajdhani', 'Share Tech Mono', sans-serif" },
    antimatter:  { label: "ANTI-MATÉRIA",      primary: "#c026d3", secondary: "#7c3aed", bg: "#06020a", panel: "rgba(18, 6, 28, 0.88)",   text: "#f3e8ff", font: "'Orbitron', 'Share Tech Mono', sans-serif" },
    heroking:    { label: "HERO KING",         primary: "#fbbf24", secondary: "#ef4444", bg: "#0d0303", panel: "rgba(24, 9, 6, 0.88)",    text: "#fef3c7", font: "'Cinzel', 'Rajdhani', serif" },
    novoimortal: { label: "O NOVO IMORTAL",    primary: "#00d4ff", secondary: "#ff4d2e", bg: "#03070d", panel: "rgba(8, 16, 26, 0.88)",   text: "#f0f9ff", font: "'Cinzel', 'Rajdhani', serif" },
    stp:         { label: "SÓ O TEMPO DIRÁ",   primary: "#dc143c", secondary: "#d4af37", bg: "#090103", panel: "rgba(22, 4, 9, 0.88)",    text: "#f3e2e5", font: "'Cinzel', Georgia, serif" },
    hueco_mundo: { label: "HOLLOW",            primary: "#f8fafc", secondary: "#9333ea", bg: "#05040a", panel: "rgba(14, 10, 24, 0.88)",  text: "#f1f5f9", font: "'Share Tech Mono', monospace" },
    seis_olhos:  { label: "INFINITO",          primary: "#00d4ff", secondary: "#ff1e42", bg: "#04040b", panel: "rgba(8, 10, 24, 0.88)",   text: "#f0f9ff", font: "'Orbitron', 'Share Tech Mono', sans-serif" },
    gameplay:    { label: "ARCADE",            primary: "#39ff14", secondary: "#facc15", bg: "#101522", panel: "rgba(20, 26, 43, 0.88)",  text: "#f8fafc", font: "'VT323', 'Share Tech Mono', monospace" },
    vazio:       { label: "VAZIO",             primary: "#f1f5f9", secondary: "#8ea4c8", bg: "#06070c", panel: "rgba(11, 14, 22, 0.88)",  text: "#e2e8f0", font: "'Cinzel', Georgia, serif" }
};

function resolveUserTheme() {
    try {
        CustomThemeDB.syncAll();
    } catch {}

    // 1) Prioridade máxima: Tema Principal escolhido no menu "Tema" (mainUiTheme / mv_account_theme_v2 / body[data-mv-theme])
    const savedMain = game.user?.getFlag?.(MODULE_ID, "mainUiTheme")
        || localStorage.getItem("mv_account_theme_v2")
        || document.body?.dataset?.mvTheme
        || "";
    const charThemeKey = game.user?.character?.flags?.[MODULE_ID]?.sheetConfig?.theme || "";
    const lastThemeKey = (typeof ThemeEngine?.getLastAppliedKey === "function" ? ThemeEngine.getLastAppliedKey() : "") || "";

    const activeKey = (savedMain && savedMain !== "auto")
        ? savedMain
        : (document.body?.dataset?.mvTheme || charThemeKey || lastThemeKey || "terminal");

    const preset = MAIN_UI_PALETTES[activeKey] || null;
    const sheetObj = SHEET_THEMES?.[activeKey] || {};
    const sheetVars = sheetObj.vars || {};

    // Também lê as CSS vars ativas do Tema Global v3 (--mv-ui-p, --mv-ui-s, --mv-ui-bg, etc.)
    let cssP = "", cssS = "", cssBg = "", cssPanel = "", cssTxt = "", cssFont = "";
    try {
        const cs = getComputedStyle(document.body || document.documentElement);
        cssP = (cs.getPropertyValue("--mv-ui-p") || "").trim();
        cssS = (cs.getPropertyValue("--mv-ui-s") || "").trim();
        cssBg = (cs.getPropertyValue("--mv-ui-bg") || "").trim();
        cssPanel = (cs.getPropertyValue("--mv-ui-panel") || "").trim();
        cssTxt = (cs.getPropertyValue("--mv-ui-txt") || "").trim();
        cssFont = (cs.getPropertyValue("--mv-ui-font-b") || cs.getPropertyValue("--mv-ui-font-h") || "").trim();
    } catch {}

    const primary = cssP || preset?.primary || sheetVars["--c-primary"] || game.user?.getFlag?.(MODULE_ID, "globalTheme") || "#00ff41";
    const secondary = cssS || preset?.secondary || sheetVars["--c-secondary"] || primary;
    const bg = cssBg || preset?.bg || sheetVars["--c-bg"] || "#070b12";
    const panel = cssPanel || preset?.panel || sheetVars["--c-panel"] || "rgba(10, 16, 26, 0.94)";
    const text = cssTxt || preset?.text || sheetVars["--c-text"] || "#e2e8f0";
    const font = cssFont || preset?.font || sheetVars["--font-main"] || "'Share Tech Mono', 'Consolas', monospace";
    const label = preset?.label || sheetObj.label || activeKey.toUpperCase();

    return { key: activeKey, primary, secondary, bg, panel, text, font, label };
}

function openTargetProfessionalProfile(opts = {}) {
    const theme = resolveUserTheme();
    const themeVars = { primary: theme.primary, accent: theme.secondary };

    try {
        const data = window.MVDragonDB?.getData?.()
            || (game.settings.settings.has(`${MODULE_ID}.${ATLAS_KEY}`) ? game.settings.get(MODULE_ID, ATLAS_KEY) : null);

        if (data && typeof window.MVDragonDB?.openProfile === "function") {
            const players = Array.isArray(data.players) ? data.players : [];
            const npcs = Array.isArray(data.npcs) ? data.npcs : [];
            const targetId = opts.profileId || "";
            const actorId = opts.targetActorId || "";
            const nameNorm = String(opts.profileName || opts.name || "").trim().toLowerCase();

            let entry = null;
            let kind = opts.profileKind || "";

            if (kind === "player" || !kind) {
                entry = players.find(p => (targetId && p.id === targetId) || (actorId && p.actorId === actorId) || (nameNorm && String(p.name || "").trim().toLowerCase() === nameNorm));
                if (entry) kind = "player";
            }
            if (!entry && (kind === "npc" || !kind)) {
                entry = npcs.find(n => (targetId && n.id === targetId) || (actorId && n.actorId === actorId) || (nameNorm && String(n.name || "").trim().toLowerCase() === nameNorm));
                if (entry) kind = "npc";
            }

            if (entry) {
                window.MVDragonDB.openProfile(entry, kind, !game.user.isGM, themeVars);
                return true;
            }
        }
    } catch (err) {
        console.warn("[MV PG Scanner] Falha ao abrir Perfil D.R.A.G.O.N. direto:", err);
    }

    if (typeof window.openDragonDatabase === "function") {
        window.openDragonDatabase(themeVars);
        return true;
    }
    if (typeof window.openMVAtlas === "function") {
        window.openMVAtlas({ actor: game.user.character || null, forcePlayerMode: !game.user.isGM });
        return true;
    }
    ui.notifications?.warn("Perfil Profissional / Database D.R.A.G.O.N. não disponível neste momento.");
    return false;
}

function isTypingInField(target) {
    if (!target) return false;
    const tag = (target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (target.isContentEditable) return true;
    if (target.closest?.(".ProseMirror, .tox, .editor-content")) return true;
    return false;
}

const CRIMINAL_NOTE_PREFIX = "[FICHA CRIMINAL] ";
const activeGMDialogs = new Map();

function extractCriminalFromNotes(notes) {
    if (!Array.isArray(notes) || notes.length === 0) return "";
    const found = notes.find(n =>
        n && (n.tag === "criminal" || /^\[FICHA CRIMINAL\]/i.test(String(n.text || "").trim()))
    );
    if (!found) return "";
    return String(found.text || "").replace(/^\[FICHA CRIMINAL\]\s*/i, "").trim();
}

function resolveTargetToken() {
    if (!canvas?.ready || !canvas.tokens) return null;

    // Prioriza o token sob o cursor (funciona perfeitamente para jogadores mesmo sem selecionar ou antes do toggle do Target)
    if (canvas.tokens.hover?.actor) return canvas.tokens.hover;

    const targeted = game.user.targets ? Array.from(game.user.targets)[0] : null;
    if (targeted?.actor) return targeted;

    const controlled = canvas.tokens.controlled || [];
    if (controlled.length > 0) {
        const other = controlled.find(t => t.actor && t.actor.id !== game.user.character?.id);
        if (other) return other;
        if (controlled[0]?.actor) return controlled[0];
    }

    return null;
}

function findProfessionalProfile(actor) {
    const empty = {
        found: false,
        bucket: null,
        kind: "",
        entryId: null,
        entry: null,
        title: "",
        faction: "",
        status: "",
        age: "",
        criminalRecord: ""
    };
    if (!actor) return empty;

    const savedScan = actor.getFlag(MODULE_ID, "scanProfile") || {};
    const actorAtlasFlag = actor.getFlag(MODULE_ID, "atlasProfile") || {};

    let atlas = {};
    try {
        atlas = game.settings.get(MODULE_ID, ATLAS_KEY) || {};
    } catch {
        atlas = {};
    }

    const nameNorm = (actor.name || "").trim().toLowerCase();
    const factions = Array.isArray(atlas.factions) ? atlas.factions : [];
    const resolveFactionName = (entry) => {
        if (!entry) return "";
        if (entry.factionName && typeof entry.factionName === "string") return entry.factionName;
        if (entry.faction && typeof entry.faction === "string") {
            const byId = factions.find(f => f.id === entry.faction);
            return byId ? byId.name : entry.faction;
        }
        if (entry.factionId) {
            const byId = factions.find(f => f.id === entry.factionId);
            if (byId) return byId.name;
        }
        return "";
    };

    const matchEntry = (arr) => {
        if (!Array.isArray(arr)) return null;
        return arr.find(e => e && e.actorId === actor.id)
            || arr.find(e => e && (e.name || "").trim().toLowerCase() === nameNorm)
            || null;
    };

    let bucket = null;
    let entry = matchEntry(atlas.players);
    if (entry) {
        bucket = "players";
    } else {
        entry = matchEntry(atlas.npcs);
        if (entry) bucket = "npcs";
    }

    const factionStr = resolveFactionName(entry) || savedScan.affiliation || actorAtlasFlag.faction || "";
    const statusParts = [];
    if (entry?.status) statusParts.push(entry.status);
    else if (entry?.vitalStatus) statusParts.push(entry.vitalStatus);
    if (entry?.fame !== undefined && entry?.fame !== "") statusParts.push(`Fama: ${entry.fame}`);
    else if (entry?.reputation !== undefined && entry?.reputation !== "") statusParts.push(`Rep: ${entry.reputation}`);

    const criminalFromNotes = extractCriminalFromNotes(entry?.playerNotes);

    return {
        found: Boolean(entry),
        bucket,
        kind: bucket === "players" ? "player" : (bucket === "npcs" ? "npc" : ""),
        entryId: entry?.id || null,
        entry: entry || null,
        title: savedScan.title || entry?.title || entry?.role || actorAtlasFlag.title || "",
        faction: factionStr,
        status: savedScan.status || statusParts.join(" • ") || "",
        age: savedScan.age || entry?.age || actorAtlasFlag.age || "",
        criminalRecord: criminalFromNotes || entry?.criminalRecord || entry?.crimes || savedScan.criminalRecord || ""
    };
}

async function syncProfileRetroactively(actor, profMeta, values, pgVal) {
    if (!actor || !game.user?.isGM) return;

    // 1. Salva na flag da ficha
    await actor.setFlag(MODULE_ID, "scanProfile", {
        title: values.title,
        age: values.age,
        affiliation: values.affiliation,
        status: values.status,
        criminalRecord: values.criminalRecord,
        lastPG: pgVal
    });

    // 2. Se existir Perfil Profissional no mvAtlasData, atualiza retroativamente (incluindo Ficha Criminal como Anotação)
    if (profMeta?.found && profMeta.bucket && profMeta.entryId) {
        try {
            const atlas = foundry.utils.deepClone(game.settings.get(MODULE_ID, ATLAS_KEY) || {});
            const arr = atlas[profMeta.bucket];
            if (Array.isArray(arr)) {
                const idx = arr.findIndex(e => e && e.id === profMeta.entryId);
                if (idx !== -1) {
                    if (values.age) arr[idx].age = values.age;
                    if (values.title && !arr[idx].title) arr[idx].title = values.title;
                    arr[idx].warPotential = pgVal;

                    const crimClean = String(values.criminalRecord || "").trim();
                    if (crimClean) {
                        arr[idx].criminalRecord = crimClean;
                        if (!Array.isArray(arr[idx].playerNotes)) arr[idx].playerNotes = [];
                        const noteText = `${CRIMINAL_NOTE_PREFIX}${crimClean}`;
                        const existingIdx = arr[idx].playerNotes.findIndex(n =>
                            n && (n.tag === "criminal" || /^\[FICHA CRIMINAL\]/i.test(String(n.text || "").trim()))
                        );
                        const noteObj = {
                            id: existingIdx >= 0 ? (arr[idx].playerNotes[existingIdx].id || foundry.utils.randomID(6)) : foundry.utils.randomID(6),
                            tag: "criminal",
                            author: game.user.name,
                            date: new Date().toLocaleDateString("pt-BR"),
                            text: noteText
                        };
                        if (existingIdx >= 0) {
                            arr[idx].playerNotes[existingIdx] = noteObj;
                        } else {
                            arr[idx].playerNotes.unshift(noteObj);
                        }
                    }

                    await game.settings.set(MODULE_ID, ATLAS_KEY, atlas);
                }
            }
        } catch (err) {
            console.warn("WarPotentialScanner | Falha ao sincronizar com mvAtlasData:", err);
        }
    }
}

function playScanBeep() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1180, ctx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.48);
    } catch {}
}

function runCanvasScanAnimation(token, payload) {
    if (!token) return;

    try {
        if (canvas?.animatePan && token.center) {
            canvas.animatePan({
                x: token.center.x,
                y: token.center.y,
                scale: Math.max(canvas.stage?.scale?.x || 1, 1.35),
                duration: 700
            });
        }
    } catch {}

    playScanBeep();

    if (globalThis.PIXI && canvas?.app?.ticker) {
        const g = new PIXI.Graphics();
        g.zIndex = 500;
        token.addChild(g);

        const durationMs = 2600;
        const start = performance.now();

        const tick = () => {
            const elapsed = performance.now() - start;
            const p = Math.min(1, elapsed / durationMs);

            if (g.destroyed || !token.document || p >= 1) {
                canvas.app.ticker.remove(tick);
                try {
                    g.parent?.removeChild(g);
                    g.destroy();
                } catch {}
                return;
            }

            const w = token.w || 100;
            const h = token.h || 100;
            const cx = w / 2;
            const cy = h / 2;
            const baseR = Math.max(w, h) * 0.68;
            const fade = p < 0.15 ? (p / 0.15) : (p > 0.85 ? ((1 - p) / 0.15) : 1);

            g.clear();

            const rot1 = elapsed * 0.0032;
            g.lineStyle(3, 0x00e5ff, 0.85 * fade);
            for (let i = 0; i < 4; i++) {
                const a0 = rot1 + (i * Math.PI) / 2;
                g.arc(cx, cy, baseR * 1.15, a0, a0 + 0.95);
                g.moveTo(cx + Math.cos(a0 + Math.PI / 2) * baseR * 1.15, cy + Math.sin(a0 + Math.PI / 2) * baseR * 1.15);
            }

            const rot2 = -elapsed * 0.0045;
            g.lineStyle(2, 0xffea00, 0.9 * fade);
            for (let i = 0; i < 3; i++) {
                const a0 = rot2 + (i * Math.PI * 2) / 3;
                g.moveTo(cx + Math.cos(a0) * baseR * 0.92, cy + Math.sin(a0) * baseR * 0.92);
                g.arc(cx, cy, baseR * 0.92, a0, a0 + 1.15);
            }

            const sweep = elapsed * 0.006;
            g.lineStyle(0);
            g.beginFill(0x00e5ff, 0.18 * fade);
            g.moveTo(cx, cy);
            g.arc(cx, cy, baseR * 1.12, sweep, sweep + 0.6);
            g.lineTo(cx, cy);
            g.endFill();

            const lockScale = 1.35 - Math.min(1, p * 2.4) * 0.35;
            const br = baseR * lockScale;
            const cornerLen = 14;
            g.lineStyle(2.5, 0x00ff88, 0.95 * fade);
            const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
            for (const [sx, sy] of corners) {
                const x = cx + sx * br;
                const y = cy + sy * br;
                g.moveTo(x - sx * cornerLen, y);
                g.lineTo(x, y);
                g.lineTo(x, y - sy * cornerLen);
            }
        };

        canvas.app.ticker.add(tick);
    }

    showScanHudOverlay(payload);
}

function showScanHudOverlay(payload) {
    const old = document.getElementById("mv-pg-scan-overlay");
    if (old) old.remove();

    const extras = payload.extras || {};
    let extrasHtml = "";
    if (extras.showName && extras.name) {
        const titleSuffix = extras.title ? ` — ${extras.title}` : "";
        extrasHtml += `<div class="pg-ex-row"><span>IDENTIDADE</span><strong>${escapeHtml(extras.name + titleSuffix)}</strong></div>`;
    }
    if (extras.showAge && extras.age) {
        extrasHtml += `<div class="pg-ex-row"><span>IDADE</span><strong>${escapeHtml(extras.age)}</strong></div>`;
    }
    if (extras.showAffiliation && extras.affiliation) {
        extrasHtml += `<div class="pg-ex-row"><span>FACÇÃO / AFILIAÇÃO</span><strong>${escapeHtml(extras.affiliation)}</strong></div>`;
    }
    if (extras.showStatus && extras.status) {
        extrasHtml += `<div class="pg-ex-row"><span>STATUS / REGISTRO</span><strong>${escapeHtml(extras.status)}</strong></div>`;
    }
    if (extras.showCriminal && extras.criminalRecord) {
        extrasHtml += `<div class="pg-ex-block"><span>ANTECEDENTES CRIMINAIS</span><p>${escapeHtml(extras.criminalRecord)}</p></div>`;
    }

    const canOpenAtlas = Boolean(
        extras.allowOpenProfile
        && (typeof window.MVDragonDB?.openProfile === "function" || typeof window.openDragonDatabase === "function" || typeof window.openMVAtlas === "function")
    );
    const theme = resolveUserTheme();

    const el = document.createElement("div");
    el.id = "mv-pg-scan-overlay";
    el.innerHTML = `
        <style>
            #mv-pg-scan-overlay {
                --mv-p: ${theme.primary};
                --mv-s: ${theme.secondary};
                --mv-bg: ${theme.bg};
                --mv-txt: ${theme.text};
                position: fixed; bottom: 110px; left: 50%; transform: translateX(-50%);
                z-index: 99990; width: 390px; max-width: 92vw;
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-bg) 96%, #000), rgba(3, 7, 13, 0.98));
                border: 2px solid var(--mv-p); border-radius: 8px;
                box-shadow: 0 0 30px color-mix(in srgb, var(--mv-p) 35%, transparent), 0 12px 35px rgba(0,0,0,0.9);
                font-family: ${theme.font}; color: var(--mv-txt);
                padding: 12px 16px; animation: mvPgIn 0.35s ease-out;
            }
            @keyframes mvPgIn { from { opacity: 0; transform: translate(-50%, 16px) scale(0.95); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }
            #mv-pg-scan-overlay .pg-hd { display:flex; justify-content:space-between; align-items:center; font-size:11px; color:var(--mv-p); border-bottom:1px solid color-mix(in srgb, var(--mv-p) 35%, transparent); padding-bottom:6px; margin-bottom:10px; letter-spacing:1px; font-weight:bold; }
            #mv-pg-scan-overlay .pg-close { cursor:pointer; color:#94a3b8; }
            #mv-pg-scan-overlay .pg-close:hover { color:#fff; }
            #mv-pg-scan-overlay .pg-main { text-align:center; padding:8px 0; background:color-mix(in srgb, var(--mv-p) 10%, rgba(255,170,0,0.06)); border:1px solid color-mix(in srgb, var(--mv-p) 50%, #ffaa00); border-radius:6px; }
            #mv-pg-scan-overlay .pg-main small { display:block; font-size:10px; color:var(--mv-p); letter-spacing:1.5px; }
            #mv-pg-scan-overlay .pg-main strong { font-size:28px; color:#ffea00; text-shadow:0 0 14px color-mix(in srgb, var(--mv-p) 55%, rgba(255,170,0,0.7)); }
            #mv-pg-scan-overlay .pg-extras { margin-top:10px; display:flex; flex-direction:column; gap:5px; font-size:11px; }
            #mv-pg-scan-overlay .pg-ex-row { display:flex; justify-content:space-between; gap:8px; background:rgba(255,255,255,0.04); padding:4px 8px; border-radius:4px; border-left:2px solid var(--mv-p); }
            #mv-pg-scan-overlay .pg-ex-row span { color:#94a3b8; }
            #mv-pg-scan-overlay .pg-ex-block { background:rgba(239,68,68,0.09); border-left:3px solid #ef4444; padding:6px 8px; border-radius:4px; }
            #mv-pg-scan-overlay .pg-ex-block span { display:block; color:#f87171; font-size:10px; font-weight:bold; margin-bottom:3px; }
            #mv-pg-scan-overlay .pg-ex-block p { margin:0; color:#f1f5f9; font-size:11px; line-height:1.35; white-space:pre-wrap; }
            #mv-pg-scan-overlay .pg-atlas-btn { margin-top:10px; width:100%; background:color-mix(in srgb, var(--mv-p) 15%, transparent); border:1px solid var(--mv-p); color:var(--mv-p); padding:6px 10px; border-radius:4px; font-family:inherit; font-weight:bold; font-size:11px; cursor:pointer; }
            #mv-pg-scan-overlay .pg-atlas-btn:hover { background:var(--mv-p); color:#000; }
            #mv-pg-scan-overlay .pg-foot { margin-top:8px; text-align:center; font-size:9px; color:#64748b; }
        </style>
        <div class="pg-hd">
            <span><i class="fas fa-crosshairs"></i> ANÁLISE DE POTENCIAL CONCLUÍDA</span>
            <span class="pg-close" id="mv-pg-close-btn">[ × ]</span>
        </div>
        <div class="pg-main">
            <small>POTENCIAL DE GUERRA ESTIMADO</small>
            <strong>${escapeHtml(String(payload.pg))} PG</strong>
        </div>
        ${extrasHtml ? `<div class="pg-extras">${extrasHtml}</div>` : ""}
        ${canOpenAtlas ? `<button type="button" class="pg-atlas-btn" id="mv-pg-open-atlas"><i class="fas fa-id-card"></i> ABRIR PERFIL PROFISSIONAL (CENTRAL MV)</button>` : ""}
        <div class="pg-foot">Resultado registrado no chat privado</div>
    `;

    el.querySelector("#mv-pg-close-btn")?.addEventListener("click", () => el.remove());
    el.querySelector("#mv-pg-open-atlas")?.addEventListener("click", () => {
        el.remove();
        openTargetProfessionalProfile(extras);
    });

    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 9000);
}

async function sendPrivateScanChatMessage(requesterUser, targetActor, pg, extras = {}) {
    const gmIds = game.users.filter(u => u.isGM).map(u => u.id);
    const whisperTargets = Array.from(new Set([requesterUser?.id, ...gmIds].filter(Boolean)));

    let extraRows = "";
    if (extras.showName && extras.name) {
        const titleSuffix = extras.title ? ` (${extras.title})` : "";
        extraRows += `<div><span style="color:#94a3b8;">Identidade:</span> <b style="color:#fff;">${escapeHtml(extras.name + titleSuffix)}</b></div>`;
    }
    if (extras.showAge && extras.age) {
        extraRows += `<div><span style="color:#94a3b8;">Idade:</span> <b style="color:#fff;">${escapeHtml(extras.age)}</b></div>`;
    }
    if (extras.showAffiliation && extras.affiliation) {
        extraRows += `<div><span style="color:#94a3b8;">Facção / Afiliação:</span> <b style="color:#fff;">${escapeHtml(extras.affiliation)}</b></div>`;
    }
    if (extras.showStatus && extras.status) {
        extraRows += `<div><span style="color:#94a3b8;">Status / Registro:</span> <b style="color:#fff;">${escapeHtml(extras.status)}</b></div>`;
    }
    if (extras.showCriminal && extras.criminalRecord) {
        extraRows += `<div style="margin-top:6px; padding:6px; background:rgba(239,68,68,0.1); border-left:3px solid #ef4444; border-radius:3px;"><b style="color:#f87171; font-size:10px; display:block;">ANTECEDENTES CRIMINAIS:</b><span style="color:#f1f5f9; white-space:pre-wrap;">${escapeHtml(extras.criminalRecord)}</span></div>`;
    }

    const theme = resolveUserTheme();
    const atlasBtnHtml = extras.allowOpenProfile
        ? `<button type="button" class="mv-pg-chat-atlas-btn"
                data-profile-id="${escapeHtml(extras.profileId || "")}"
                data-profile-kind="${escapeHtml(extras.profileKind || "")}"
                data-actor-id="${escapeHtml(extras.targetActorId || targetActor?.id || "")}"
                data-profile-name="${escapeHtml(extras.profileName || targetActor?.name || "")}"
                style="margin-top:8px; width:100%; background:color-mix(in srgb, ${theme.primary} 16%, rgba(0,0,0,0.5)); border:1px solid ${theme.primary}; color:${theme.primary}; padding:6px 10px; border-radius:4px; font-family:${theme.font}; font-weight:bold; font-size:11px; cursor:pointer;">
                <i class="fas fa-id-card"></i> ABRIR PERFIL PROFISSIONAL (CENTRAL MV)
           </button>`
        : "";

    const html = `
        <div style="background:${theme.bg}; border:1.5px solid ${theme.primary}; border-radius:6px; padding:10px; font-family:${theme.font}; color:${theme.text}; box-shadow:0 0 12px color-mix(in srgb, ${theme.primary} 25%, transparent);">
            <div style="font-size:11px; color:${theme.primary}; font-weight:bold; border-bottom:1px solid color-mix(in srgb, ${theme.primary} 35%, transparent); padding-bottom:5px; margin-bottom:8px;">
                <i class="fas fa-crosshairs"></i> MEDIÇÃO DE POTENCIAL DE GUERRA
            </div>
            <div style="font-size:11px; color:#cbd5e1; margin-bottom:8px;">
                <b>${escapeHtml(requesterUser?.name || "Agente")}</b> realizou uma leitura de potencial no alvo selecionado.
            </div>
            <div style="text-align:center; background:color-mix(in srgb, ${theme.primary} 12%, rgba(0,0,0,0.5)); border:1px solid ${theme.primary}; border-radius:5px; padding:8px; margin-bottom:${extraRows ? '8px' : '0'};">
                <div style="font-size:10px; color:${theme.primary}; letter-spacing:1px;">POTENCIAL DE GUERRA</div>
                <div style="font-size:22px; font-weight:bold; color:#ffea00; text-shadow:0 0 10px color-mix(in srgb, ${theme.primary} 55%, rgba(255,170,0,0.6));">${escapeHtml(String(pg))} PG</div>
            </div>
            ${extraRows ? `<div style="font-size:11px; display:flex; flex-direction:column; gap:3px;">${extraRows}</div>` : ""}
            ${atlasBtnHtml}
        </div>
    `;

    await ChatMessage.create({
        user: game.user.id,
        whisper: whisperTargets,
        content: html
    });
}

function openGMApprovalDialog(reqPayload) {
    if (reqPayload.requestId && activeGMDialogs.has(reqPayload.requestId)) return;

    const requester = game.users.get(reqPayload.requesterId);
    const sceneToken = (reqPayload.tokenId && canvas?.tokens?.get(reqPayload.tokenId))
        || (reqPayload.sceneId && reqPayload.tokenId && game.scenes?.get(reqPayload.sceneId)?.tokens?.get(reqPayload.tokenId))
        || null;
    const targetActor = sceneToken?.actor || game.actors.get(reqPayload.targetActorId) || null;
    if (!targetActor) {
        ui.notifications?.warn("Medição de Potencial: não foi possível localizar a ficha do alvo.");
        return;
    }

    const calc = calculateWarPotential(targetActor);
    const prof = findProfessionalProfile(targetActor);
    const theme = resolveUserTheme();
    const dlgId = `mv-pg-dlg-${foundry.utils.randomID()}`;
    const targetImg = sceneToken?.document?.texture?.src || targetActor.img || "icons/svg/mystery-man.svg";

    const content = `
        <style>
            .mv-pg-gm-dialog {
                --mv-p: ${theme.primary};
                --mv-s: ${theme.secondary};
                --mv-bg: ${theme.bg};
                --mv-panel: ${theme.panel};
                --mv-txt: ${theme.text};
                --mv-font: ${theme.font};
                background: #05080f !important;
                border: 1.5px solid var(--mv-p) !important;
                border-radius: 10px !important;
                box-shadow: 0 0 32px color-mix(in srgb, var(--mv-p) 28%, transparent), 0 18px 50px rgba(0,0,0,0.92) !important;
                overflow: hidden !important;
            }
            .mv-pg-gm-dialog .window-header {
                background: linear-gradient(90deg, color-mix(in srgb, var(--mv-p) 22%, #060a12), #070b14) !important;
                border-bottom: 1px solid color-mix(in srgb, var(--mv-p) 50%, transparent) !important;
                color: var(--mv-p) !important;
                font-family: var(--mv-font) !important;
                font-size: 12px !important;
                letter-spacing: 0.8px !important;
                text-transform: uppercase !important;
                padding: 6px 12px !important;
            }
            .mv-pg-gm-dialog .window-header .window-title {
                color: var(--mv-p) !important;
                font-weight: 700 !important;
                text-shadow: 0 0 10px color-mix(in srgb, var(--mv-p) 45%, transparent) !important;
            }
            .mv-pg-gm-dialog .window-header a {
                color: #94a3b8 !important;
            }
            .mv-pg-gm-dialog .window-header a:hover {
                color: var(--mv-p) !important;
            }
            .mv-pg-gm-dialog .window-content {
                background: radial-gradient(circle at top right, color-mix(in srgb, var(--mv-p) 10%, transparent), transparent 55%),
                            linear-gradient(180deg, color-mix(in srgb, var(--mv-bg) 94%, #020408), #04070d) !important;
                color: var(--mv-txt) !important;
                font-family: var(--mv-font) !important;
                padding: 14px !important;
            }
            #${dlgId} {
                display: flex;
                flex-direction: column;
                gap: 12px;
                font-family: var(--mv-font);
                color: var(--mv-txt);
            }
            #${dlgId} .mv-pg-hero {
                display: flex;
                align-items: center;
                gap: 12px;
                background: rgba(255,255,255,0.03);
                border: 1px solid color-mix(in srgb, var(--mv-p) 40%, transparent);
                border-left: 4px solid var(--mv-p);
                border-radius: 8px;
                padding: 10px 12px;
                position: relative;
            }
            #${dlgId} .mv-pg-avatar {
                width: 54px;
                height: 54px;
                border-radius: 8px;
                object-fit: cover;
                border: 1.5px solid var(--mv-p);
                box-shadow: 0 0 12px color-mix(in srgb, var(--mv-p) 35%, transparent);
                flex-shrink: 0;
                background: #000;
            }
            #${dlgId} .mv-pg-meta {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 3px;
            }
            #${dlgId} .mv-pg-kicker {
                font-size: 10px;
                letter-spacing: 1.2px;
                color: color-mix(in srgb, var(--mv-p) 85%, #fff);
                text-transform: uppercase;
            }
            #${dlgId} .mv-pg-target {
                font-size: 16px;
                font-weight: 800;
                color: #ffffff;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            #${dlgId} .mv-pg-requester {
                font-size: 11px;
                color: #94a3b8;
            }
            #${dlgId} .mv-pg-requester b {
                color: var(--mv-p);
            }
            #${dlgId} .mv-pg-badge {
                align-self: flex-start;
                font-size: 10px;
                font-weight: 700;
                padding: 4px 8px;
                border-radius: 999px;
                white-space: nowrap;
                letter-spacing: 0.4px;
            }
            #${dlgId} .mv-pg-badge.ok {
                background: rgba(34, 197, 94, 0.14);
                border: 1px solid #22c55e;
                color: #4ade80;
            }
            #${dlgId} .mv-pg-badge.none {
                background: rgba(148, 163, 184, 0.1);
                border: 1px solid rgba(148, 163, 184, 0.4);
                color: #94a3b8;
            }
            #${dlgId} .mv-pg-core {
                background: linear-gradient(135deg, color-mix(in srgb, var(--mv-p) 12%, rgba(0,0,0,0.65)), rgba(12, 18, 28, 0.9));
                border: 1px solid color-mix(in srgb, var(--mv-p) 55%, transparent);
                border-radius: 8px;
                padding: 10px 14px;
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
            }
            #${dlgId} .mv-pg-core-left {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            #${dlgId} .mv-pg-core-title {
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 1px;
                color: var(--mv-p);
            }
            #${dlgId} .mv-pg-pills {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                font-size: 10px;
            }
            #${dlgId} .mv-pg-pill {
                background: rgba(0,0,0,0.45);
                border: 1px solid rgba(255,255,255,0.12);
                border-radius: 4px;
                padding: 2px 7px;
                color: #cbd5e1;
            }
            #${dlgId} .mv-pg-pill b {
                color: #ffea00;
            }
            #${dlgId} .mv-pg-input-wrap {
                display: flex;
                align-items: center;
                gap: 6px;
                background: rgba(0,0,0,0.65);
                border: 1.5px solid var(--mv-p);
                border-radius: 6px;
                padding: 4px 10px;
                box-shadow: 0 0 14px color-mix(in srgb, var(--mv-p) 25%, transparent);
            }
            #${dlgId} #pg-override-val {
                width: 78px !important;
                background: transparent !important;
                border: none !important;
                color: #ffea00 !important;
                font-size: 20px !important;
                font-weight: 800 !important;
                text-align: right !important;
                font-family: var(--mv-font) !important;
                box-shadow: none !important;
                padding: 0 !important;
                height: 28px !important;
            }
            #${dlgId} .mv-pg-unit {
                font-size: 12px;
                font-weight: 800;
                color: var(--mv-p);
            }
            #${dlgId} .mv-pg-sec-head {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 8px;
                padding-bottom: 4px;
                border-bottom: 1px dashed color-mix(in srgb, var(--mv-p) 35%, transparent);
            }
            #${dlgId} .mv-pg-sec-title {
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 0.9px;
                color: var(--mv-p);
                text-transform: uppercase;
            }
            #${dlgId} .mv-pg-quick-btns {
                display: flex;
                gap: 6px;
            }
            #${dlgId} .mv-pg-mini-btn {
                background: rgba(255,255,255,0.05);
                border: 1px solid color-mix(in srgb, var(--mv-p) 45%, transparent);
                color: var(--mv-txt);
                font-size: 10px;
                font-family: var(--mv-font);
                padding: 2px 8px;
                border-radius: 4px;
                cursor: pointer;
                transition: all 0.15s ease;
            }
            #${dlgId} .mv-pg-mini-btn:hover {
                background: color-mix(in srgb, var(--mv-p) 20%, transparent);
                color: #fff;
            }
            #${dlgId} .mv-pg-fields {
                display: flex;
                flex-direction: column;
                gap: 7px;
            }
            #${dlgId} .mv-pg-row {
                display: flex;
                align-items: center;
                gap: 8px;
                background: rgba(255,255,255,0.025);
                border: 1px solid rgba(255,255,255,0.08);
                border-radius: 6px;
                padding: 6px 9px;
                transition: border-color 0.15s ease, background 0.15s ease;
            }
            #${dlgId} .mv-pg-row.is-on {
                background: color-mix(in srgb, var(--mv-p) 10%, rgba(0,0,0,0.45));
                border-color: color-mix(in srgb, var(--mv-p) 70%, transparent);
            }
            #${dlgId} .mv-pg-row.is-crim.is-on {
                background: rgba(239, 68, 68, 0.1);
                border-color: rgba(239, 68, 68, 0.7);
            }
            #${dlgId} .mv-pg-row input[type="checkbox"] {
                accent-color: var(--mv-p);
                width: 15px;
                height: 15px;
                cursor: pointer;
                margin: 0;
                flex-shrink: 0;
            }
            #${dlgId} .mv-pg-lbl {
                width: 92px;
                font-size: 11px;
                font-weight: 700;
                color: #cbd5e1;
                flex-shrink: 0;
                cursor: pointer;
            }
            #${dlgId} .mv-pg-row input[type="text"],
            #${dlgId} .mv-pg-row textarea {
                flex: 1;
                background: rgba(0, 0, 0, 0.55) !important;
                border: 1px solid rgba(255, 255, 255, 0.14) !important;
                border-radius: 4px !important;
                color: #f8fafc !important;
                font-family: var(--mv-font) !important;
                font-size: 12px !important;
                padding: 4px 8px !important;
                transition: border-color 0.15s ease;
            }
            #${dlgId} .mv-pg-row input[type="text"]:focus,
            #${dlgId} .mv-pg-row textarea:focus {
                border-color: var(--mv-p) !important;
                box-shadow: 0 0 8px color-mix(in srgb, var(--mv-p) 30%, transparent) !important;
                outline: none !important;
            }
            #${dlgId} .mv-pg-crim-wrap {
                display: flex;
                flex-direction: column;
                gap: 6px;
                width: 100%;
            }
            #${dlgId} .mv-pg-crim-head {
                display: flex;
                align-items: center;
                gap: 8px;
                cursor: pointer;
            }
            #${dlgId} .mv-pg-atlas-opt {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 10px;
                border-radius: 6px;
                background: color-mix(in srgb, var(--mv-p) 9%, rgba(0,0,0,0.4));
                border: 1px dashed color-mix(in srgb, var(--mv-p) 55%, transparent);
                font-size: 11px;
                color: var(--mv-txt);
                cursor: pointer;
            }
            #${dlgId} .mv-pg-atlas-opt input[type="checkbox"] {
                accent-color: var(--mv-p);
                width: 15px;
                height: 15px;
                margin: 0;
            }
            #${dlgId} .mv-pg-atlas-opt b {
                color: var(--mv-p);
            }
            .mv-pg-gm-dialog .dialog-buttons {
                display: flex !important;
                gap: 10px !important;
                margin-top: 12px !important;
                padding-top: 10px !important;
                border-top: 1px solid color-mix(in srgb, var(--mv-p) 30%, transparent) !important;
            }
            .mv-pg-gm-dialog .dialog-buttons button {
                flex: 1 !important;
                height: 36px !important;
                border-radius: 6px !important;
                font-family: var(--mv-font) !important;
                font-size: 12px !important;
                font-weight: 800 !important;
                letter-spacing: 0.8px !important;
                text-transform: uppercase !important;
                cursor: pointer !important;
                transition: all 0.18s ease !important;
            }
            .mv-pg-gm-dialog .dialog-buttons button.approve,
            .mv-pg-gm-dialog .dialog-buttons button[data-button="approve"] {
                background: color-mix(in srgb, var(--mv-p) 22%, #07131a) !important;
                border: 1.5px solid var(--mv-p) !important;
                color: var(--mv-p) !important;
                box-shadow: 0 0 14px color-mix(in srgb, var(--mv-p) 22%, transparent) !important;
            }
            .mv-pg-gm-dialog .dialog-buttons button.approve:hover,
            .mv-pg-gm-dialog .dialog-buttons button[data-button="approve"]:hover {
                background: var(--mv-p) !important;
                color: #020408 !important;
                box-shadow: 0 0 20px color-mix(in srgb, var(--mv-p) 55%, transparent) !important;
            }
            .mv-pg-gm-dialog .dialog-buttons button.deny,
            .mv-pg-gm-dialog .dialog-buttons button[data-button="deny"] {
                background: rgba(239, 68, 68, 0.12) !important;
                border: 1.5px solid rgba(239, 68, 68, 0.65) !important;
                color: #f87171 !important;
            }
            .mv-pg-gm-dialog .dialog-buttons button.deny:hover,
            .mv-pg-gm-dialog .dialog-buttons button[data-button="deny"]:hover {
                background: #ef4444 !important;
                color: #ffffff !important;
                box-shadow: 0 0 16px rgba(239, 68, 68, 0.45) !important;
            }
        </style>

        <form id="${dlgId}">
            <div class="mv-pg-hero">
                <img class="mv-pg-avatar" src="${escapeHtml(targetImg)}" alt="${escapeHtml(targetActor.name)}" />
                <div class="mv-pg-meta">
                    <span class="mv-pg-kicker"><i class="fas fa-radar"></i> SOLICITAÇÃO DE ANÁLISE TÁTICA // ${escapeHtml(theme.label)}</span>
                    <div class="mv-pg-target">${escapeHtml(targetActor.name)}</div>
                    <div class="mv-pg-requester">Solicitante: <b>${escapeHtml(requester?.name || reqPayload.requesterName || "Jogador")}</b></div>
                </div>
                <span class="mv-pg-badge ${prof.found ? "ok" : "none"}">
                    <i class="fas ${prof.found ? "fa-id-badge" : "fa-user-slash"}"></i>
                    ${prof.found ? "Perfil no Atlas" : "Sem Perfil no Atlas"}
                </span>
            </div>

            <div class="mv-pg-core">
                <div class="mv-pg-core-left">
                    <span class="mv-pg-core-title"><i class="fas fa-bolt"></i> POTENCIAL DE GUERRA ESTIMADO</span>
                    <div class="mv-pg-pills">
                        <span class="mv-pg-pill">Talentos/Memórias: <b>${calc.talentsPG} PG</b></span>
                        <span class="mv-pg-pill">HIs (×4): <b>${calc.intrinsicPG} PG</b></span>
                        <span class="mv-pg-pill">Atributos: <b>${calc.statsPG} PG</b></span>
                        <span class="mv-pg-pill">Perícias: <b>${calc.skillsPG} PG</b></span>
                    </div>
                </div>
                <div class="mv-pg-input-wrap" title="Você pode ajustar o valor final antes de liberar">
                    <input type="number" id="pg-override-val" value="${calc.totalPG}" />
                    <span class="mv-pg-unit">PG</span>
                </div>
            </div>

            <div class="mv-pg-sec-head">
                <span class="mv-pg-sec-title"><i class="fas fa-sliders-h"></i> Campos Extras a Revelar (Opcional)</span>
                <div class="mv-pg-quick-btns">
                    <button type="button" class="mv-pg-mini-btn" id="pg-btn-only">Só PG</button>
                    <button type="button" class="mv-pg-mini-btn" id="pg-btn-all">Marcar Todos</button>
                </div>
            </div>

            <div class="mv-pg-fields">
                <div class="mv-pg-row">
                    <input type="checkbox" id="pg-chk-name" />
                    <label class="mv-pg-lbl" for="pg-chk-name">Nome / Título</label>
                    <input type="text" id="pg-in-name" value="${escapeHtml(targetActor.name)}" placeholder="Nome" />
                    <input type="text" id="pg-in-title" value="${escapeHtml(prof.title)}" placeholder="Título / Cargo" />
                </div>

                <div class="mv-pg-row">
                    <input type="checkbox" id="pg-chk-age" />
                    <label class="mv-pg-lbl" for="pg-chk-age">Idade</label>
                    <input type="text" id="pg-in-age" value="${escapeHtml(prof.age)}" placeholder="ex: 27 anos / Desconhecida" />
                </div>

                <div class="mv-pg-row">
                    <input type="checkbox" id="pg-chk-aff" />
                    <label class="mv-pg-lbl" for="pg-chk-aff">Facção</label>
                    <input type="text" id="pg-in-aff" value="${escapeHtml(prof.faction)}" placeholder="Facção / Afiliação" />
                </div>

                <div class="mv-pg-row">
                    <input type="checkbox" id="pg-chk-status" />
                    <label class="mv-pg-lbl" for="pg-chk-status">Status / Fama</label>
                    <input type="text" id="pg-in-status" value="${escapeHtml(prof.status)}" placeholder="Status vital / Reputação" />
                </div>

                <div class="mv-pg-row is-crim">
                    <div class="mv-pg-crim-wrap">
                        <label class="mv-pg-crim-head" for="pg-chk-crim">
                            <input type="checkbox" id="pg-chk-crim" />
                            <span style="color:#f87171; font-weight:700; font-size:11px; letter-spacing:0.6px;">
                                <i class="fas fa-gavel"></i> ANTECEDENTES CRIMINAIS
                            </span>
                        </label>
                        <textarea id="pg-in-crim" rows="3" placeholder="Insira registros, ocorrências ou suspeitas...">${escapeHtml(prof.criminalRecord)}</textarea>
                    </div>
                </div>

                ${prof.found ? `
                <label class="mv-pg-atlas-opt" for="pg-chk-open-atlas">
                    <input type="checkbox" id="pg-chk-open-atlas" />
                    <span><i class="fas fa-id-card"></i> Liberar botão de atalho para abrir o <b>Perfil Profissional (Central MV)</b></span>
                </label>` : ""}
            </div>
        </form>
    `;

    const dlg = new Dialog({
        title: `SCANNER DE POTENCIAL // ${requester?.name || "Jogador"} → ${targetActor.name}`,
        content,
        render: (html) => {
            const syncRowStates = () => {
                html.find(".mv-pg-row").each((_, rowEl) => {
                    const checked = $(rowEl).find('input[type="checkbox"]').is(":checked");
                    $(rowEl).toggleClass("is-on", checked);
                });
            };
            html.find('.mv-pg-row input[type="checkbox"]').on("change", syncRowStates);
            html.find("#pg-btn-only").on("click", (ev) => {
                ev.preventDefault();
                html.find('input[type="checkbox"]').prop("checked", false);
                syncRowStates();
            });
            html.find("#pg-btn-all").on("click", (ev) => {
                ev.preventDefault();
                html.find('input[type="checkbox"]').prop("checked", true);
                syncRowStates();
            });
            syncRowStates();
        },
        close: () => {
            if (reqPayload.requestId) activeGMDialogs.delete(reqPayload.requestId);
        },
        buttons: {
            approve: {
                icon: '<i class="fas fa-check-circle"></i>',
                label: "Autorizar Medição",
                callback: async (html) => {
                    if (reqPayload.requestId) {
                        activeGMDialogs.delete(reqPayload.requestId);
                        game.socket?.emit(`module.${MODULE_ID}`, {
                            type: "MV_PG_SCAN_RESOLVED",
                            requestId: reqPayload.requestId
                        });
                    }
                    const finalPG = Number(html.find("#pg-override-val").val());
                    const pgVal = Number.isFinite(finalPG) ? finalPG : calc.totalPG;

                    const titleVal = String(html.find("#pg-in-title").val() || "").trim();
                    const ageVal = String(html.find("#pg-in-age").val() || "").trim();
                    const affVal = String(html.find("#pg-in-aff").val() || "").trim();
                    const statusVal = String(html.find("#pg-in-status").val() || "").trim();
                    const crimVal = String(html.find("#pg-in-crim").val() || "").trim();

                    // Salva retroativamente na ficha e no Perfil Profissional do mvAtlasData (incluindo Ficha Criminal como Anotação)
                    await syncProfileRetroactively(targetActor, prof, {
                        title: titleVal,
                        age: ageVal,
                        affiliation: affVal,
                        status: statusVal,
                        criminalRecord: crimVal
                    }, pgVal);

                    const extras = {
                        showName: html.find("#pg-chk-name").is(":checked"),
                        name: String(html.find("#pg-in-name").val() || targetActor.name).trim(),
                        title: titleVal,
                        showAge: html.find("#pg-chk-age").is(":checked"),
                        age: ageVal,
                        showAffiliation: html.find("#pg-chk-aff").is(":checked"),
                        affiliation: affVal,
                        showStatus: html.find("#pg-chk-status").is(":checked"),
                        status: statusVal,
                        showCriminal: html.find("#pg-chk-crim").is(":checked"),
                        criminalRecord: crimVal,
                        allowOpenProfile: html.find("#pg-chk-open-atlas").is(":checked"),
                        targetActorId: targetActor.id,
                        profileId: prof.entryId || prof.entry?.id || "",
                        profileKind: prof.kind || "",
                        profileName: prof.entry?.name || targetActor.name
                    };

                    await sendPrivateScanChatMessage(requester || game.user, targetActor, pgVal, extras);

                    if (requester && requester.id !== game.user.id) {
                        game.socket.emit(`module.${MODULE_ID}`, {
                            type: "MV_PG_SCAN_APPROVED",
                            targetUserId: requester.id,
                            sceneId: reqPayload.sceneId,
                            tokenId: reqPayload.tokenId,
                            pg: pgVal,
                            extras
                        });
                    } else {
                        const tok = canvas.tokens?.get(reqPayload.tokenId);
                        if (tok) runCanvasScanAnimation(tok, { pg: pgVal, extras });
                    }
                }
            },
            deny: {
                icon: '<i class="fas fa-ban"></i>',
                label: "Negar",
                callback: () => {
                    if (reqPayload.requestId) {
                        activeGMDialogs.delete(reqPayload.requestId);
                        game.socket?.emit(`module.${MODULE_ID}`, {
                            type: "MV_PG_SCAN_RESOLVED",
                            requestId: reqPayload.requestId
                        });
                    }
                    if (requester && requester.id !== game.user.id) {
                        game.socket.emit(`module.${MODULE_ID}`, {
                            type: "MV_PG_SCAN_DENIED",
                            targetUserId: requester.id
                        });
                    }
                }
            }
        },
        default: "approve"
    }, { width: 560, classes: ["dialog", "mv-pg-gm-dialog"] });

    if (reqPayload.requestId) activeGMDialogs.set(reqPayload.requestId, dlg);
    dlg.render(true);
}

export const WarPotentialScanner = {
    init() {
        if (window._mvWarPotentialScannerInit) return;
        window._mvWarPotentialScannerInit = true;

        let lastTriggerAt = 0;

        // Listener delegado para o botão "Abrir Perfil Profissional" nos cards do chat
        document.addEventListener("click", (ev) => {
            const btn = ev.target?.closest?.(".mv-pg-chat-atlas-btn");
            if (!btn) return;
            ev.preventDefault();
            ev.stopPropagation();
            openTargetProfessionalProfile({
                profileId: btn.dataset.profileId || "",
                profileKind: btn.dataset.profileKind || "",
                targetActorId: btn.dataset.actorId || "",
                profileName: btn.dataset.profileName || ""
            });
        });

        // Usa capture: true para rodar ANTES do keybinding nativo "Target Token (T)" do Foundry
        window.addEventListener("keydown", (e) => {
            if (e.key !== "t" && e.key !== "T") return;
            if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
            if (isTypingInField(document.activeElement)) return;
            if (!game?.ready || !canvas?.ready) return;

            const now = Date.now();
            if (now - lastTriggerAt < 900) return;

            const targetToken = resolveTargetToken();
            if (!targetToken || !targetToken.actor) return;

            lastTriggerAt = now;

            const payload = {
                type: "MV_PG_SCAN_REQUEST",
                requestId: foundry.utils.randomID(),
                requesterId: game.user.id,
                requesterName: game.user.name,
                sceneId: canvas.scene?.id || null,
                tokenId: targetToken.id,
                targetActorId: targetToken.actor.id,
                targetName: targetToken.name || targetToken.actor.name
            };

            if (game.user.isGM) {
                openGMApprovalDialog(payload);
            } else {
                const onlineGMs = game.users.filter(u => u.isGM && u.active);
                if (onlineGMs.length === 0) {
                    ui.notifications.warn("Nenhum Mestre online para autorizar a Medição de Potencial.");
                    return;
                }
                game.socket.emit(`module.${MODULE_ID}`, payload);
                ui.notifications.info(`Medição de Potencial em [${payload.targetName}] solicitada. Aguardando autorização do Mestre...`);
            }
        }, { capture: true });

        const bindSocket = () => {
            if (window._mvPGScannerSocketBound || !game?.socket) return;
            window._mvPGScannerSocketBound = true;

            game.socket.on(`module.${MODULE_ID}`, (payload) => {
                if (!payload) return;

                if (payload.type === "MV_PG_SCAN_REQUEST" && game.user.isGM) {
                    playScanBeep();
                    ui.notifications?.info(`📡 ${payload.requesterName || "Jogador"} solicitou Medição de Potencial em [${payload.targetName || "Alvo"}].`);
                    openGMApprovalDialog(payload);
                }

                if (payload.type === "MV_PG_SCAN_RESOLVED" && game.user.isGM && payload.requestId) {
                    const existing = activeGMDialogs.get(payload.requestId);
                    if (existing) {
                        activeGMDialogs.delete(payload.requestId);
                        try { existing.close(); } catch {}
                    }
                }

                if (payload.type === "MV_PG_SCAN_APPROVED" && payload.targetUserId === game.user.id) {
                    const tok = canvas.tokens?.get(payload.tokenId);
                    if (tok) {
                        runCanvasScanAnimation(tok, payload);
                    } else {
                        showScanHudOverlay(payload);
                    }
                }

                if (payload.type === "MV_PG_SCAN_DENIED" && payload.targetUserId === game.user.id) {
                    ui.notifications.warn("O Mestre negou a solicitação de Medição de Potencial.");
                }
            });
        };

        if (game?.ready && game?.socket) {
            bindSocket();
        } else {
            Hooks.once("ready", bindSocket);
        }
    }
};
