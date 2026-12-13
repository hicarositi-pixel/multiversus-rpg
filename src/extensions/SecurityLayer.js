// ============================================================================
// MULTIVERSUS RPG — CAMADA UNIFICADA DE SEGURANÇA, FILA DE SETTINGS & SANITIZAÇÃO
// Substitui os múltiplos monkey-patches concorrentes de game.settings.set
// e protege HTML/CSS, URLs e permissões de escrita Jogador -> GM.
// ============================================================================

const MODULE_ID = "multiversus-rpg";
const ATLAS_KEY = "mvAtlasData";

export const EXTENSION_GROUPS = {
    centralAtlas: {
        id: "centralAtlas",
        label: "Central MV & Atlas Holográfico (2D/3D, Facções, Diário, Reputação)",
        defaultEnabled: true
    },
    sessionAudio: {
        id: "sessionAudio",
        label: "Sessão, Áudio Universal (YT/Suno/MP3), Teatro Bridge & Soundboard",
        defaultEnabled: true
    },
    chatGlobalUI: {
        id: "chatGlobalUI",
        label: "Tema Global, Chat Pro, Perfil Discord & Sidebar",
        defaultEnabled: true
    },
    dice3D: {
        id: "dice3D",
        label: "Dados D10 3D (Three.js) + Física, Vazio & Arcade 8-Bit",
        defaultEnabled: true
    },
    combatImmersion: {
        id: "combatImmersion",
        label: "Módulos 1 & 2 (Eco Crítico/Falha, Sussurro, Ferimentos & Anatomia)",
        defaultEnabled: true
    },
    themesAndIcons: {
        id: "themesAndIcons",
        label: "Temas Vazio / Seis Olhos & Editor de Link de Ícone de Poder",
        defaultEnabled: true
    },
    bondsDossier: {
        id: "bondsDossier",
        label: "Rede Universal de Vínculos & Dossiês (inclui Castelo Invertido)",
        defaultEnabled: true
    }
};

export function escapeHtml(str = "") {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function sanitizeUrl(url = "") {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^(javascript|vbscript|data:text\/html)/i.test(raw)) return "";
    if (/^(https?:\/\/|data:image\/|modules\/|systems\/|worlds\/|icons\/|assets\/|\/)/i.test(raw)) {
        return raw;
    }
    return raw.replace(/[<>"'`]/g, "");
}

export function sanitizeHtml(html = "") {
    const raw = String(html || "");
    if (!raw) return "";
    return raw
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/javascript\s*:/gi, "")
        .replace(/vbscript\s*:/gi, "");
}

function safeMergeAtlasData(prev, next) {
    if (!prev || typeof prev !== "object") return next;
    if (!next || typeof next !== "object") return prev;

    const merged = foundry.utils.deepClone(next);
    const protectedArrays = ["items", "events", "factions", "groups", "npcs", "players"];
    for (const key of protectedArrays) {
        const prevArr = Array.isArray(prev[key]) ? prev[key] : [];
        const nextArr = Array.isArray(merged[key]) ? merged[key] : null;
        // Se o novo pacote omitiu o campo ou enviou vazio acidentalmente sobre dados grandes sem flag explícita
        if (nextArr === null) {
            merged[key] = foundry.utils.deepClone(prevArr);
        } else if (nextArr.length === 0 && prevArr.length >= 3 && !merged[`_allowClear_${key}`]) {
            merged[key] = foundry.utils.deepClone(prevArr);
        }
        delete merged[`_allowClear_${key}`];
    }

    if (!merged.themes || (typeof merged.themes === "object" && Object.keys(merged.themes).length === 0 && prev.themes && Object.keys(prev.themes).length > 0)) {
        merged.themes = foundry.utils.deepClone(prev.themes || {});
    }

    // Preserva chaves extras criadas por extensões (ex: diary, session, library, soundboard, etc.)
    for (const [k, v] of Object.entries(prev)) {
        if (merged[k] === undefined && v !== undefined) {
            merged[k] = foundry.utils.deepClone(v);
        }
    }
    return merged;
}

export const SecurityLayer = {
    initSettings() {
        if (!game.settings) return;

        if (!game.settings.settings.has(`${MODULE_ID}.extensionsConfig`)) {
            const defaults = {};
            for (const [k, v] of Object.entries(EXTENSION_GROUPS)) {
                defaults[k] = v.defaultEnabled;
            }
            game.settings.register(MODULE_ID, "extensionsConfig", {
                name: "Configuração de Extensões Absorvidas",
                scope: "world",
                config: false,
                type: Object,
                default: defaults
            });
        }

        // Garante registro retroativo da chave principal do Atlas antes de qualquer extensão
        if (!game.settings.settings.has(`${MODULE_ID}.${ATLAS_KEY}`)) {
            game.settings.register(MODULE_ID, ATLAS_KEY, {
                name: "Atlas Holográfico — Dimensão X",
                scope: "world",
                config: false,
                type: Object,
                default: {
                    mapImage: "",
                    mapSceneId: "",
                    themes: {},
                    items: [],
                    events: [],
                    factions: [],
                    groups: [],
                    npcs: [],
                    players: []
                }
            });
        }
    },

    isGroupEnabled(groupId) {
        try {
            const cfg = game.settings.get(MODULE_ID, "extensionsConfig") || {};
            if (cfg[groupId] === undefined) {
                return EXTENSION_GROUPS[groupId]?.defaultEnabled ?? true;
            }
            return Boolean(cfg[groupId]);
        } catch {
            return true;
        }
    },

    async setGroupEnabled(groupId, enabled) {
        if (!game.user?.isGM) return;
        const cfg = foundry.utils.deepClone(game.settings.get(MODULE_ID, "extensionsConfig") || {});
        cfg[groupId] = Boolean(enabled);
        await game.settings.set(MODULE_ID, "extensionsConfig", cfg);
    },

    installUnifiedSettingsGuard() {
        if (!game.settings?.set || game.settings.set._mvUnifiedGuard) return;

        const origSet = game.settings.set.bind(game.settings);
        const chains = new Map();
        const lastHashes = new Map();
        const stats = { queued: 0, deduped: 0, blockedNonGM: 0, safeMerged: 0 };

        const guardedSet = function (ns, key, value, ...rest) {
            const fullKey = `${ns}.${key}`;
            const settingMeta = game.settings.settings.get(fullKey);

            // 1. Proteção de permissão: impede erro/tentativa indevida de não-GM gravando setting 'world'
            if (settingMeta?.scope === "world" && !game.user?.isGM) {
                stats.blockedNonGM++;
                // Se for tentativa de salvar perfil do jogador em mvAtlasData, roteia de forma segura via socket
                if (ns === MODULE_ID && key === ATLAS_KEY && value && typeof value === "object") {
                    SecurityLayer.requestPlayerAtlasProfileSync(value);
                }
                return Promise.resolve(game.settings.get(ns, key));
            }

            // 2. Fila serializada + anti-flood + safe-merge para settings críticas do módulo
            if (ns === MODULE_ID && (key === ATLAS_KEY || key === "mvLiveBroadcast" || key === "mvGlobalAudioStateV2")) {
                let hash = "";
                try { hash = JSON.stringify(value); } catch {}
                const prevRecord = lastHashes.get(fullKey);
                const now = Date.now();
                if (hash && prevRecord && prevRecord.hash === hash && (now - prevRecord.at) < 900) {
                    stats.deduped++;
                    return Promise.resolve(value);
                }

                stats.queued++;
                const prevChain = chains.get(fullKey) || Promise.resolve();
                const nextChain = prevChain.then(async () => {
                    let payload = value;
                    if (key === ATLAS_KEY) {
                        const livePrev = game.settings.get(ns, key);
                        payload = safeMergeAtlasData(livePrev, value);
                        stats.safeMerged++;
                    }
                    const res = await origSet(ns, key, payload, ...rest);
                    lastHashes.set(fullKey, { hash: JSON.stringify(payload), at: Date.now() });
                    await new Promise(r => setTimeout(r, 120));
                    return res;
                }).catch(err => {
                    console.error(`MVSecurity | Erro controlado ao salvar ${fullKey}:`, err);
                });

                chains.set(fullKey, nextChain);
                return nextChain;
            }

            return origSet(ns, key, value, ...rest);
        };

        guardedSet._mvUnifiedGuard = true;
        guardedSet._mvWriteQueue = true;
        game.settings.set = guardedSet;

        window._mvSafeMergeGuardInstalled = true;
        window._mvSettingsFloodGuardInstalled = true;
        window._mvFloodGuardStats = stats;
        window.MVSecurity = { escapeHtml, sanitizeUrl, sanitizeHtml, stats };
    },

    requestPlayerAtlasProfileSync(candidateAtlas) {
        if (!game.socket || !game.user) return;
        const myPlayers = Array.isArray(candidateAtlas?.players)
            ? candidateAtlas.players.filter(p => {
                if (p.userId === game.user.id) return true;
                if (p.actorId) {
                    const act = game.actors?.get(p.actorId);
                    return Boolean(act?.isOwner);
                }
                return false;
            })
            : [];
        if (myPlayers.length === 0) return;

        game.socket.emit(`module.${MODULE_ID}`, {
            type: "MV_EXT_PLAYER_PROFILE_SYNC",
            userId: game.user.id,
            entries: myPlayers
        });
    },

    installSocketBridge() {
        if (!game.socket || window._mvSecuritySocketInstalled) return;
        window._mvSecuritySocketInstalled = true;

        game.socket.on(`module.${MODULE_ID}`, async (payload) => {
            if (!payload || payload.type !== "MV_EXT_PLAYER_PROFILE_SYNC") return;
            if (!game.user?.isGM) return;
            if (game.users.activeGM && game.users.activeGM.id !== game.user.id) return;

            const sender = game.users.get(payload.userId);
            if (!sender || !Array.isArray(payload.entries) || payload.entries.length === 0) return;

            const current = foundry.utils.deepClone(game.settings.get(MODULE_ID, ATLAS_KEY) || {});
            if (!Array.isArray(current.players)) current.players = [];

            let changed = false;
            for (const entry of payload.entries) {
                if (!entry || typeof entry !== "object") continue;
                // Valida posse estrita: jogador só pode editar perfil que lhe pertence
                const actor = entry.actorId ? game.actors.get(entry.actorId) : null;
                const ownsActor = actor ? actor.testUserPermission(sender, "OWNER") : false;
                const ownsByUser = entry.userId === sender.id;
                if (!ownsActor && !ownsByUser) continue;

                const idx = current.players.findIndex(p =>
                    (entry.id && p.id === entry.id) ||
                    (entry.actorId && p.actorId === entry.actorId)
                );

                // Sanitiza HTML/CSS customizado enviado por jogador
                if (typeof entry.customHtml === "string") entry.customHtml = sanitizeHtml(entry.customHtml);
                if (typeof entry.bio === "string") entry.bio = sanitizeHtml(entry.bio);

                if (idx !== -1) {
                    current.players[idx] = { ...current.players[idx], ...entry, userId: current.players[idx].userId || sender.id };
                    changed = true;
                } else {
                    current.players.push({ ...entry, userId: sender.id });
                    changed = true;
                }
            }

            if (changed) {
                await game.settings.set(MODULE_ID, ATLAS_KEY, current);
            }
        });
    }
};
