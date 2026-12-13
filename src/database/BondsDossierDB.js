// ============================================================================
// MULTIVERSUS RPG — SISTEMA UNIVERSAL DE VÍNCULOS & DOSSIÊS (BONDS DOSSIER DB)
// Evolução modular e customizável do Castelo Invertido.
// 100% retrocompatível com flags.multiversus-rpg.casteloInvertido,
// settings.casteloNpcCache e settings.mvAtlasData (Central MV).
// ============================================================================

import { sanitizeUrl } from '../extensions/SecurityLayer.js';

const MODULE_ID = "multiversus-rpg";
const BOARDS_SETTING = "bondBoardsCatalog";
const CASTELO_CACHE_SETTING = "casteloNpcCache";
const ATLAS_SETTING = "mvAtlasData";
const FALLBACK_IMG = "icons/svg/mystery-man.svg";

const CASTELO_INITIAL_NPCS = [
    "Astra", "Pouf", "Omellum", "Miwa",
    "A Sombra de Shamium", "Alexa", "Algo", "Atlas", "Borges",
    "Comandante Thorne", "Conde Tule", "Desespero", "Julian",
    "Lady Steel", "Lorde Kaito", "Milena", "Promessa de Birmingham",
    "Sir Allister", "Valerius"
];

export const BOARD_THEME_PRESETS = {
    gothic_crimson: {
        id: "gothic_crimson",
        label: "Gótico Carmesim (Castelo Invertido)",
        bg: "radial-gradient(circle at top, #210309 0%, #070001 100%)",
        cardBg: "linear-gradient(90deg, rgba(35, 4, 10, 0.92) 0%, rgba(12, 2, 4, 0.96) 100%)",
        primary: "#d4af37",
        accent: "#dc143c",
        text: "#eadada",
        fontHead: "'Cinzel Decorative', 'Cinzel', Georgia, serif",
        fontBody: "'Cormorant Garamond', Georgia, serif"
    },
    inherit: {
        id: "inherit",
        label: "Herdar Tema da Ficha (Universal)",
        bg: "radial-gradient(circle at top, rgba(15, 22, 32, 0.95) 0%, #05070a 100%)",
        cardBg: "linear-gradient(90deg, rgba(16, 22, 30, 0.9) 0%, rgba(8, 10, 14, 0.95) 100%)",
        primary: "var(--c-primary, #00ff41)",
        accent: "var(--c-secondary, #00e5ff)",
        text: "var(--c-text, #e2e8f0)",
        fontHead: "var(--font-head, 'Share Tech Mono', monospace)",
        fontBody: "var(--font-body, 'Share Tech Mono', monospace)"
    },
    cyber_neon: {
        id: "cyber_neon",
        label: "Cyberpunk Neon / Inteligência",
        bg: "radial-gradient(circle at top, #051829 0%, #02060c 100%)",
        cardBg: "linear-gradient(90deg, rgba(6, 24, 42, 0.9) 0%, rgba(4, 10, 18, 0.96) 100%)",
        primary: "#00e5ff",
        accent: "#00ff88",
        text: "#d8f3ff",
        fontHead: "'Syncopate', 'Share Tech Mono', monospace",
        fontBody: "'Share Tech Mono', monospace"
    },
    royal_gold: {
        id: "royal_gold",
        label: "Conselho Dourado / Real",
        bg: "radial-gradient(circle at top, #1f1708 0%, #080603 100%)",
        cardBg: "linear-gradient(90deg, rgba(38, 28, 10, 0.9) 0%, rgba(14, 10, 4, 0.96) 100%)",
        primary: "#ffcc00",
        accent: "#f59e0b",
        text: "#f5ebd6",
        fontHead: "'Cinzel', Georgia, serif",
        fontBody: "'Rajdhani', sans-serif"
    },
    abyss_void: {
        id: "abyss_void",
        label: "Abismo Violeta / Oculto",
        bg: "radial-gradient(circle at top, #1a062b 0%, #05010a 100%)",
        cardBg: "linear-gradient(90deg, rgba(28, 8, 48, 0.9) 0%, rgba(10, 3, 18, 0.96) 100%)",
        primary: "#c084fc",
        accent: "#ec4899",
        text: "#f3e8ff",
        fontHead: "'Cinzel', Georgia, serif",
        fontBody: "'Share Tech Mono', monospace"
    }
};

export const DEFAULT_BOARDS = {
    castelo_invertido: {
        id: "castelo_invertido",
        name: "Castelo Invertido",
        headerTitle: "✠ CASTELO INVERTIDO ✠",
        subtitle: "Grimório de Vínculos & Dossiê de Inteligência",
        icon: "fa-chess-rook",
        themePreset: "gothic_crimson",
        customPrimary: "#d4af37",
        customAccent: "#dc143c",
        legacyFlagKey: "casteloInvertido",
        accessMode: "themes", // 'all' | 'themes' | 'actors' | 'users' | 'gm'
        allowedThemes: ["stp"],
        allowedActorIds: [],
        allowedUserIds: [],
        axes: [
            {
                id: "submissao",
                label: "Submissão",
                icon: "fa-tint",
                color: "#dc143c",
                ruleDesc: "Vínculo de submissão positivo ou negativo."
            },
            {
                id: "dominacao",
                label: "Dominação",
                icon: "fa-wine-glass-alt",
                color: "#d4af37",
                ruleDesc: "Vínculo de dominação positivo ou negativo."
            }
        ],
        dossierFields: [
            { id: "cargo", label: "👑 Cargo & Hierarquia", type: "text", color: "#d4af37" },
            { id: "aparencia", label: "👁️ Aparência, Hábitos & Rotina", type: "textarea", color: "#d4af37" },
            { id: "lore", label: "📖 Lore & Segredos Descobertos", type: "textarea", color: "#d4af37" },
            { id: "objetivo", label: "🎯 Objetivo Oculto / Suspeitas", type: "textarea", color: "#f87171" },
            { id: "gatilhos", label: "⚖️ Gatilhos (+ Agrada / - Irrita)", type: "textarea", color: "#4ade80" },
            { id: "manipulacao", label: "♟️ Plano de Manipulação & Notas", type: "textarea", color: "#eab308" }
        ],
        initialNpcs: CASTELO_INITIAL_NPCS,
        isBuiltin: true
    },
    rede_relacoes: {
        id: "rede_relacoes",
        name: "Rede de Vínculos",
        headerTitle: "◈ REDE DE VÍNCULOS & DOSSIÊS ◈",
        subtitle: "Mapeamento de Aliados, Rivais, Facções e Inteligência",
        icon: "fa-project-diagram",
        themePreset: "inherit",
        customPrimary: "#00e5ff",
        customAccent: "#00ff88",
        legacyFlagKey: "",
        accessMode: "all",
        allowedThemes: [],
        allowedActorIds: [],
        allowedUserIds: [],
        axes: [
            {
                id: "afinidade",
                label: "Afinidade",
                icon: "fa-heart",
                color: "#22c55e",
                ruleDesc: "Grau de lealdade, simpatia ou hostilidade."
            },
            {
                id: "influencia",
                label: "Influência",
                icon: "fa-chess-king",
                color: "#00e5ff",
                ruleDesc: "Peso político, dívida ou controle sobre o alvo."
            }
        ],
        dossierFields: [
            { id: "cargo", label: "Facção / Cargo", type: "text", color: "#00e5ff" },
            { id: "aparencia", label: "Aparência & Hábitos", type: "textarea", color: "#cbd5e1" },
            { id: "lore", label: "Histórico & Segredos", type: "textarea", color: "#cbd5e1" },
            { id: "objetivo", label: "Objetivos Conhecidos", type: "textarea", color: "#f87171" },
            { id: "gatilhos", label: "Pontos Fracos / Gatilhos", type: "textarea", color: "#4ade80" },
            { id: "notas", label: "Anotações Estratégicas", type: "textarea", color: "#fbbf24" }
        ],
        initialNpcs: [],
        isBuiltin: true
    }
};

function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

export const BondsDossierDB = {
    init() {
        if (!game.settings) return;

        if (!game.settings.settings.has(`${MODULE_ID}.${CASTELO_CACHE_SETTING}`)) {
            game.settings.register(MODULE_ID, CASTELO_CACHE_SETTING, {
                name: "Cache de Retratos do Castelo Invertido",
                scope: "world",
                config: false,
                type: Object,
                default: {}
            });
        }

        if (!game.settings.settings.has(`${MODULE_ID}.${BOARDS_SETTING}`)) {
            game.settings.register(MODULE_ID, BOARDS_SETTING, {
                name: "Catálogo de Quadros de Vínculos e Dossiês",
                scope: "world",
                config: false,
                type: Object,
                default: clone(DEFAULT_BOARDS),
                onChange: () => Hooks.callAll("nexusBondBoardsUpdated")
            });
        }

        // Atualiza cache de retratos retroativamente no GM
        Hooks.once("ready", () => {
            if (game.user?.isGM) {
                BondsDossierDB.refreshPortraitCache();
            }
        });
    },

    async refreshPortraitCache() {
        if (!game.user?.isGM || !game.actors) return;
        const cache = {};
        game.actors.forEach(a => {
            cache[a.name.toLowerCase().trim()] = {
                actorId: a.id,
                name: a.name,
                img: a.img || FALLBACK_IMG
            };
        });
        try {
            await game.settings.set(MODULE_ID, CASTELO_CACHE_SETTING, cache);
        } catch (e) {
            console.warn("BondsDossierDB | Não foi possível atualizar casteloNpcCache:", e);
        }
    },

    getBoards() {
        let saved = {};
        try {
            saved = game.settings.get(MODULE_ID, BOARDS_SETTING) || {};
        } catch {
            saved = {};
        }
        const merged = {};
        for (const [k, def] of Object.entries(DEFAULT_BOARDS)) {
            if (saved[k]?._deleted) continue;
            merged[k] = saved[k] ? { ...clone(def), ...clone(saved[k]) } : clone(def);
        }
        for (const [k, custom] of Object.entries(saved)) {
            if (DEFAULT_BOARDS[k] || custom?._deleted) continue;
            merged[k] = clone(custom);
        }
        return merged;
    },

    async saveBoard(board) {
        if (!game.user?.isGM || !board?.id) return;
        const cleanId = board.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
        if (!cleanId) return;

        const saved = clone(game.settings.get(MODULE_ID, BOARDS_SETTING) || {});
        saved[cleanId] = { ...clone(board), id: cleanId };
        await game.settings.set(MODULE_ID, BOARDS_SETTING, saved);
        Hooks.callAll("nexusBondBoardsUpdated");
    },

    async deleteOrResetBoard(boardId) {
        if (!game.user?.isGM || !boardId) return;
        const saved = clone(game.settings.get(MODULE_ID, BOARDS_SETTING) || {});
        if (DEFAULT_BOARDS[boardId]) {
            delete saved[boardId];
        } else {
            delete saved[boardId];
        }
        await game.settings.set(MODULE_ID, BOARDS_SETTING, saved);
        Hooks.callAll("nexusBondBoardsUpdated");
    },

    canActorUseBoard(board, actor, user = game.user) {
        if (!board) return false;
        if (user?.isGM) return true;

        const mode = board.accessMode || "all";
        if (mode === "gm") return false;
        if (mode === "all") return true;

        const actorTheme = actor?.flags?.[MODULE_ID]?.sheetConfig?.theme || "terminal";
        if (mode === "themes") {
            const themes = Array.isArray(board.allowedThemes) ? board.allowedThemes : [];
            if (themes.includes(actorTheme)) return true;
            // Retrocompatibilidade: se o ator já tem dados gravados no Castelo Invertido, sempre libera
            if (board.legacyFlagKey && actor?.getFlag(MODULE_ID, board.legacyFlagKey)?.length > 0) return true;
            return false;
        }
        if (mode === "actors") {
            return Array.isArray(board.allowedActorIds) && actor && board.allowedActorIds.includes(actor.id);
        }
        if (mode === "users") {
            return Array.isArray(board.allowedUserIds) && user && board.allowedUserIds.includes(user.id);
        }
        return true;
    },

    getVisibleBoardsForActor(actor, user = game.user) {
        const all = BondsDossierDB.getBoards();
        return Object.values(all).filter(b => BondsDossierDB.canActorUseBoard(b, actor, user));
    },

    /**
     * Busca retroativa unificada:
     * 1) game.actors (Foundry)
     * 2) casteloNpcCache (Cache do Castelo Invertido)
     * 3) mvAtlasData (NPCs, Jogadores e Facções da Central MV / Atlas Holográfico)
     */
    getSearchableEntities() {
        const map = new Map();

        // 1. Cache retroativo do Castelo Invertido
        try {
            const cache = game.settings.get(MODULE_ID, CASTELO_CACHE_SETTING) || {};
            Object.values(cache).forEach(c => {
                if (!c?.name) return;
                map.set(c.name.toLowerCase().trim(), {
                    actorId: c.actorId || null,
                    name: c.name,
                    img: sanitizeUrl(c.img) || FALLBACK_IMG,
                    source: "CACHE",
                    cargo: "",
                    lore: ""
                });
            });
        } catch {}

        // 2. Banco retroativo da Central MV / Atlas Holográfico (mvAtlasData)
        try {
            const atlas = game.settings.get(MODULE_ID, ATLAS_SETTING) || {};
            const atlasNpcs = Array.isArray(atlas.npcs) ? atlas.npcs : [];
            const atlasPlayers = Array.isArray(atlas.players) ? atlas.players : [];
            const atlasFactions = Array.isArray(atlas.factions) ? atlas.factions : [];

            atlasNpcs.forEach(n => {
                if (!n?.name) return;
                const key = n.name.toLowerCase().trim();
                const prev = map.get(key) || {};
                map.set(key, {
                    actorId: n.actorId || prev.actorId || null,
                    name: n.name,
                    img: sanitizeUrl(n.img || n.avatar || n.portrait) || prev.img || FALLBACK_IMG,
                    source: "ATLAS NPC",
                    cargo: n.role || n.title || n.faction || prev.cargo || "",
                    lore: n.bio || n.desc || n.summary || prev.lore || ""
                });
            });

            atlasPlayers.forEach(p => {
                if (!p?.name) return;
                const key = p.name.toLowerCase().trim();
                const prev = map.get(key) || {};
                map.set(key, {
                    actorId: p.actorId || prev.actorId || null,
                    name: p.name,
                    img: sanitizeUrl(p.img || p.avatar || p.portrait) || prev.img || FALLBACK_IMG,
                    source: "ATLAS AGENTE",
                    cargo: p.role || p.title || p.faction || prev.cargo || "",
                    lore: p.bio || p.desc || prev.lore || ""
                });
            });

            atlasFactions.forEach(f => {
                if (!f?.name) return;
                const key = `facção:${f.name.toLowerCase().trim()}`;
                map.set(key, {
                    actorId: null,
                    name: f.name,
                    img: sanitizeUrl(f.emblem || f.img || f.banner) || FALLBACK_IMG,
                    source: "FACÇÃO ATLAS",
                    cargo: f.type || "Organização / Facção",
                    lore: f.desc || f.lore || ""
                });
            });
        } catch {}

        // 3. Atores vivos do Foundry (prioridade de retrato atualizado)
        if (game.actors) {
            game.actors.forEach(a => {
                const key = a.name.toLowerCase().trim();
                const prev = map.get(key) || {};
                map.set(key, {
                    actorId: a.id,
                    name: a.name,
                    img: sanitizeUrl(a.img) || prev.img || FALLBACK_IMG,
                    source: prev.source ? `${prev.source} + FOUNDRY` : "FOUNDRY",
                    cargo: prev.cargo || "",
                    lore: prev.lore || ""
                });
            });
        }

        return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
    },

    resolveEntry(entry, board) {
        const entities = BondsDossierDB.getSearchableEntities();
        let found = null;
        if (entry.actorId) found = game.actors?.get(entry.actorId);
        if (!found && entry.name) {
            found = game.actors?.find(a => a.name.toLowerCase().trim() === entry.name.toLowerCase().trim());
        }
        const matchEntity = entry.name
            ? entities.find(e => e.name.toLowerCase().trim() === entry.name.toLowerCase().trim())
            : null;

        // Normaliza eixos (mantendo retrocompatibilidade com submissao/dominacao na raiz)
        const bonds = { ...(entry.bonds || {}) };
        for (const ax of (board.axes || [])) {
            if (bonds[ax.id] === undefined) {
                bonds[ax.id] = Number(entry[ax.id] || 0);
            }
        }

        // Normaliza dossiê
        const rawDos = entry.dossier || {};
        const dossier = {};
        for (const f of (board.dossierFields || [])) {
            if (f.id === "manipulacao" && !rawDos[f.id] && entry.notes) {
                dossier[f.id] = entry.notes;
            } else {
                dossier[f.id] = rawDos[f.id] || "";
            }
        }

        return {
            ...entry,
            id: entry.id || foundry.utils.randomID(),
            actorId: found ? found.id : (matchEntity?.actorId || entry.actorId || null),
            name: found ? found.name : (matchEntity?.name || entry.name || "Desconhecido"),
            img: sanitizeUrl(found?.img || matchEntity?.img || entry.img) || FALLBACK_IMG,
            bonds,
            dossier
        };
    },

    async getActorEntries(actor, board) {
        if (!actor || !board) return [];

        let rawList = null;
        if (board.legacyFlagKey) {
            rawList = actor.getFlag(MODULE_ID, board.legacyFlagKey);
        } else {
            const allCustom = actor.getFlag(MODULE_ID, "customBondBoards") || {};
            rawList = allCustom[board.id];
        }

        if (!Array.isArray(rawList) || rawList.length === 0) {
            const initials = Array.isArray(board.initialNpcs) ? board.initialNpcs : [];
            if (initials.length > 0) {
                const created = initials.map(npcName => BondsDossierDB.resolveEntry({ name: npcName }, board));
                if (actor.isOwner) {
                    await BondsDossierDB.saveActorEntries(actor, board, created);
                }
                return created;
            }
            return [];
        }

        return rawList.map(entry => BondsDossierDB.resolveEntry(entry, board));
    },

    async saveActorEntries(actor, board, entries) {
        if (!actor || !board || !actor.isOwner) return;

        // Mantém submissao/dominacao na raiz quando for legacyFlagKey (retrocompatibilidade total)
        const serialized = entries.map(e => {
            const item = {
                id: e.id || foundry.utils.randomID(),
                actorId: e.actorId || null,
                name: e.name,
                img: e.img || FALLBACK_IMG,
                bonds: { ...(e.bonds || {}) },
                dossier: { ...(e.dossier || {}) },
                notes: e.dossier?.manipulacao || e.dossier?.notas || e.notes || ""
            };
            if (board.legacyFlagKey === "casteloInvertido") {
                item.submissao = Number(item.bonds.submissao || 0);
                item.dominacao = Number(item.bonds.dominacao || 0);
            }
            return item;
        });

        if (board.legacyFlagKey) {
            await actor.setFlag(MODULE_ID, board.legacyFlagKey, serialized);
        } else {
            const allCustom = clone(actor.getFlag(MODULE_ID, "customBondBoards") || {});
            allCustom[board.id] = serialized;
            await actor.setFlag(MODULE_ID, "customBondBoards", allCustom);
        }
    }
};
