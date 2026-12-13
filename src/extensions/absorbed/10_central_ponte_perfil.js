// Absorvido automaticamente de: Multiversus — Ponte de Salvamento de Perfil (Jogadores -> GM) (id: 0h7sisZ7br4c2NfK)
// Grupo: centralAtlas
export function initCentralPontePerfil() {
    try {
// Seu código aqui
// ============================================================================
// MULTIVERSUS — PONTE DE SALVAMENTO DO PERFIL PROFISSIONAL (JOGADORES -> GM)
// Permite que jogadores salvem alterações no Perfil Profissional (mvAtlasData)
// Escopo: ALL (obrigatório rodar tanto no Jogador quanto no GM)
// ============================================================================
(() => {
    if (window._mvProfileSaveBridgeLoaded) return;
    window._mvProfileSaveBridgeLoaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const RELAY_FLAG = "mvProfileSaveRelayV1";

    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Encontra apenas os itens que mudaram entre o array antigo e o novo
    function diffArrayByIdOrName(oldArr = [], newArr = []) {
        const changed = [];
        const oldById = new Map();
        const oldByName = new Map();
        oldArr.forEach((item) => {
            if (item?.id) oldById.set(item.id, item);
            if (item?.name) oldByName.set(norm(item.name), item);
        });

        for (const item of newArr) {
            if (!item || typeof item !== "object") continue;
            const prev = (item.id && oldById.get(item.id)) || (item.name && oldByName.get(norm(item.name)));
            if (!prev || JSON.stringify(prev) !== JSON.stringify(item)) {
                changed.push(item);
            }
        }
        return changed;
    }

    // ========================================================================
    // 1. LADO DO JOGADOR: INTERCEPTA game.settings.set(..., "mvAtlasData")
    // ========================================================================
    function installPlayerBridge() {
        if (game.user?.isGM || game.user?.can?.("SETTINGS_MODIFY")) return;
        if (game.settings._mvProfileBridgeWrapped) return;
        game.settings._mvProfileBridgeWrapped = true;

        const origSet = game.settings.set.bind(game.settings);

        game.settings.set = async function (namespace, key, value, ...rest) {
            if (namespace === NS && key === ATLAS_KEY && value && typeof value === "object") {
                const gmOnline = game.users?.some((u) => u.isGM && u.active);
                if (!gmOnline) {
                    ui.notifications.warn("Nenhum Mestre online no momento para salvar seu Perfil Profissional na Central MV.");
                    return value;
                }

                const current = game.settings.get(NS, ATLAS_KEY) || {};
                const changedPlayers = diffArrayByIdOrName(current.players || [], value.players || []);
                const changedNpcs = diffArrayByIdOrName(current.npcs || [], value.npcs || []);

                if (!changedPlayers.length && !changedNpcs.length) {
                    return value;
                }

                const payload = {
                    id: uid(),
                    ts: Date.now(),
                    senderName: game.user.name,
                    changedPlayers,
                    changedNpcs
                };

                try {
                    await game.user.setFlag(NS, RELAY_FLAG, payload);
                    ui.notifications.info("💾 Alterações do Perfil enviadas para sincronização com a Central MV!");
                } catch (err) {
                    console.error("Multiversus | Erro na ponte de salvamento de perfil:", err);
                    ui.notifications.error("Não foi possível enviar as alterações do Perfil.");
                }
                return value;
            }
            return origSet(namespace, key, value, ...rest);
        };
    }

    // ========================================================================
    // 2. LADO DO MESTRE: RECEBE O DIFF DO JOGADOR E MESCLA NO mvAtlasData
    // ========================================================================
    const processedIds = new Set();
    let saveQueue = Promise.resolve();

    function mergeIntoList(targetList, incomingItems) {
        for (const inc of incomingItems) {
            const idx = targetList.findIndex((x) =>
                (inc.id && x?.id === inc.id) || (inc.name && norm(x?.name) === norm(inc.name))
            );
            if (idx >= 0) targetList[idx] = inc;
            else targetList.push(inc);
        }
    }

    function installGMReceiver() {
        if (!game.user?.isGM) return;

        Hooks.on("updateUser", (user, changes) => {
            const relay = changes?.flags?.[NS]?.[RELAY_FLAG];
            if (!relay?.id || processedIds.has(relay.id)) return;
            if (user.isGM) return;

            // Apenas o GM ativo principal processa (evita duplicidade se houver 2 GMs)
            const primaryGM = game.users.filter((u) => u.isGM && u.active).sort((a, b) => a.id.localeCompare(b.id))[0];
            if (primaryGM && primaryGM.id !== game.user.id) return;

            processedIds.add(relay.id);

            saveQueue = saveQueue.then(async () => {
                try {
                    const atlas = foundry.utils.deepClone(game.settings.get(NS, ATLAS_KEY) || {});
                    if (!Array.isArray(atlas.players)) atlas.players = [];
                    if (!Array.isArray(atlas.npcs)) atlas.npcs = [];

                    if (Array.isArray(relay.changedPlayers) && relay.changedPlayers.length) {
                        mergeIntoList(atlas.players, relay.changedPlayers);
                    }
                    if (Array.isArray(relay.changedNpcs) && relay.changedNpcs.length) {
                        mergeIntoList(atlas.npcs, relay.changedNpcs);
                    }

                    await game.settings.set(NS, ATLAS_KEY, atlas);
                    const names = [...(relay.changedPlayers || []), ...(relay.changedNpcs || [])]
                        .map((x) => x.name).filter(Boolean).join(", ");
                    console.log(`Multiversus | ✔ Perfil salvo via ponte (${relay.senderName}): ${names}`);
                    ui.notifications.info(`✔ Perfil atualizado por ${relay.senderName}${names ? ` (${names})` : ""}.`);
                } catch (err) {
                    console.error("Multiversus | Erro ao mesclar perfil do jogador:", err);
                }
            });
        });
    }

    const boot = () => {
        installPlayerBridge();
        installGMReceiver();
    };

    if (game.ready) boot();
    else Hooks.once("ready", boot);

    console.log("Multiversus | 🔗 Ponte de Salvamento de Perfil Profissional (Jogadores -> GM) ativa!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 10_central_ponte_perfil.js:", err);
    }
}
