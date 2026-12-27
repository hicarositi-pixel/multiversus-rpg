// =========================================================
// 1. IMPORTS GERAIS
// =========================================================
import './styles/global.css'; 

// Apps Svelte
import FichaComponente from './apps/Ficha.svelte';
import AdminButton from './AdminButton.svelte'; 
import MacroScanner from './MacroScanner.svelte';
import AuxiliarButton from './auxiliar/AuxiliarButton.svelte';
import SocialButton from './apps/SocialButton.svelte';
import SocialMenu from './apps/SocialMenu.js';
import { SocialHubDatabase } from './database/SocialHubDatabase.js';
import { GroupDatabase } from "./database/GroupDatabase.js";

// Sheets JS
import MultiversusItemSheet from './sheets/MultiversusItemSheet.js';

// Databases e Sistemas
import { PlayerDatabase } from './database/PlayerDatabase.js';
import { StoreDatabase } from './classes/StoreDatabase.js'; 
import { StoreDatabase as NexusStoreDB } from './StoreDatabase.js';
import { PassSystem } from './PassSystem.js';
import { AuxiliarSystem } from './auxiliar/AuxiliarSystem.js'; 
import "./DiscordHandler.js";
import OpeningScreen from "./OpeningScreen.svelte";

import { CardDatabase } from '../Logic/CardDatabase.js';
import { OriginDatabase } from './OriginDatabase.js';
import { PowerDatabase } from './auxiliar/PowerDatabase.js';
import { SystemBookDB } from './SystemBookDB.js';
import { runDatabasePowerMigration } from './utils/PowerRules.js';
import { CustomThemeDB } from './database/CustomThemeDB.js';
import { BondsDossierDB } from './database/BondsDossierDB.js';
import { SecurityLayer } from './extensions/SecurityLayer.js';
import { initAbsorbedExtensions } from './extensions/ExtensionsLoader.js';
import { TokenTransformSystem } from './extensions/TokenTransformSystem.js';
import { WarPotentialScanner } from './extensions/WarPotentialScanner.js';
import { playRaffleBroadcast } from './extensions/RaffleOverlay.js';

Hooks.once('init', () => {
    CardDatabase.init();
    NexusStoreDB.init();
    SystemBookDB.init();
    CustomThemeDB.init();
    SecurityLayer.initSettings();
    BondsDossierDB.init();
    TokenTransformSystem.init();
    WarPotentialScanner.init();
});

Hooks.once('ready', () => {
    initAbsorbedExtensions();
});

 
const MODULE_ID = "multiversus-rpg";

// =========================================================
// 2. INICIALIZAÇÃO (INIT HOOK)
// =========================================================

Hooks.once('init', async function() {
    console.log(`!!! ${MODULE_ID.toUpperCase()} OS: KERNEL INICIALIZANDO !!!`);
    SocialHubDatabase.init();
    await OriginDatabase.init();
    await PowerDatabase.init();

    // Fix para TYPES.Item.power aparecer corretamente nos dropdowns
    CONFIG.Item.typeLabels = CONFIG.Item.typeLabels || {};
    CONFIG.Item.typeLabels.power = "Poder";

    // --- A. SETTINGS ---
    game.settings.register(MODULE_ID, "chatThemeBg", {
        name: "Cor de Fundo do Chat", hint: "Cor de fundo das mensagens no chat. Padrão: rgba(45, 45, 50, 0.4)",
        scope: "client", config: true, type: String, default: "rgba(45, 45, 50, 0.4)",
        onChange: val => document.documentElement.style.setProperty('--mv-chat-bg', val)
    });
    game.settings.register(MODULE_ID, "chatThemeNeon", {
        name: "Cor Neon do Chat", hint: "Cor da borda e dos detalhes das mensagens. Padrão: #00bfff",
        scope: "client", config: true, type: String, default: "#00bfff",
        onChange: val => document.documentElement.style.setProperty('--mv-chat-neon', val)
    });
    game.settings.register(MODULE_ID, "chatThemeScanlines", {
        name: "Ativar Scanlines no Chat", hint: "Adiciona o efeito de monitor antigo no fundo do chat.",
        scope: "client", config: true, type: Boolean, default: true,
        onChange: val => document.body.classList.toggle('mv-chat-scanlines-off', !val)
    });

    // Inject initial variables
    Hooks.once('ready', () => {
        document.documentElement.style.setProperty('--mv-chat-bg', game.settings.get(MODULE_ID, 'chatThemeBg'));
        document.documentElement.style.setProperty('--mv-chat-neon', game.settings.get(MODULE_ID, 'chatThemeNeon'));
        document.body.classList.toggle('mv-chat-scanlines-off', !game.settings.get(MODULE_ID, 'chatThemeScanlines'));
    });
    game.settings.register(MODULE_ID, "battlePassSeason", {
        name: "Dados da Temporada", scope: "world", config: false, type: Object,
        default: { status: 'closed', startDate: null, endDate: null, name: 'Temporada Inicial', rewardsMap: [] }
    });

    game.settings.register(MODULE_ID, "battlePassUsers", {
        name: "Progresso dos Jogadores", scope: "world", config: false, type: Object, default: {}
    });

    game.settings.register(MODULE_ID, "comms_chat_log", {
        scope: "world", config: false, type: Array, default: []
    });

    game.settings.register(MODULE_ID, "comms_groups", {
        scope: "world", config: false, type: Array, default: [{id: "global", name: "CANAL_GERAL", icon: "fa-globe"}]
    });

game.settings.register("multiversus-rpg", "openingVideoUrl", {
        name: "URL do Vídeo de Abertura",
        hint: "Cole o link do Discord ou Internet (mp4/webm). Se vazio, pula o vídeo.",
        scope: "world",
        config: true,
        type: String,
        default: ""
    });

    game.settings.register("multiversus-rpg", "worldNewsCategories", {
    name: "Categorias do Jornal",
    scope: "world",
    config: false, // Escondido do menu, pois o App gerencia
    type: Object,  // Foundry salva Arrays como Object/JSON
    default: ["GERAL", "MISSÕES", "RUMORES"]
});

    game.settings.register("multiversus-rpg", "worldNewsData", {
        name: "Database de Notícias",
        scope: "world",
        config: false, // Escondido do menu padrão
        type: Object,
        default: [] // Array vazio inicial
    });

    game.settings.register("multiversus-rpg", "socialVisibleActors", {
        name: "Atores Visíveis no Nexus Hub",
        scope: "world",
        config: false,
        type: Object,
        default: []
    });

    // No seu Hooks.once("init", ...) junto com a config do vídeo:


game.settings.register("multiversus-rpg", "skipOpeningVideo", {
    name: "Sempre Pular Vídeo",
    scope: "client", // Cada jogador escolhe o seu
    config: false,   // Não aparece no menu padrão (vamos controlar pelo nosso menu)
    type: Boolean,
    default: false
});

game.settings.register("multiversus-rpg", "openingMusicUrl", {
        name: "URL da Música de Menu",
        hint: "Link direto (mp3/ogg) que toca após o vídeo, durante o login e menu.",
        scope: "world",
        config: true,
        type: String,
        default: "" // Ex: "modules/multiversus-rpg/sounds/cyber_theme.mp3"
    });

game.settings.register("multiversus-rpg", "skipLoginAnim", {
    name: "Sempre Pular Animação/Login",
    scope: "client",
    config: false,
    type: Boolean,
    default: false
});

game.settings.register("multiversus-rpg", "menuTheme", {
    name: "Tema do Menu",
    scope: "client",
    config: false,
    type: String,
    default: "default"
});


    game.settings.register(MODULE_ID, "comms_status", {
        scope: "world", config: false, type: Object, default: {}
    });

    game.settings.register("multiversus-rpg", "calendarData", {
    scope: "world",
    config: false,
    type: Object,
    default: {
        currentDate: { day: 1, month: 0, year: 1 },
        weather: "clear",
        customEvents: []
    }
    });

    game.settings.register("multiversus-rpg", "archetypeData", {
        name: "Banco de Dados de Arquétipos",
        scope: "world",
        config: false,
        type: Array,
        default: []
    });

    game.settings.register("multiversus-rpg", "exclusivityData", {
        name: "Banco de Dados de Exclusividades",
        scope: "world",
        config: false,
        type: Array,
        default: []
    });

    game.settings.register("multiversus-rpg", "creatorBgUrl", {
        name: "Fundo do Criador de Personagem (URL)",
        scope: "world",
        config: true,
        type: String,
        default: ""
    });

    game.settings.register("multiversus-rpg", "creatorAvatarUrl", {
        name: "Avatar Padrão do Criador (URL)",
        scope: "world",
        config: true,
        type: String,
        default: "icons/svg/mystery-man.svg"
    });

    game.settings.register("multiversus-rpg", "exclusiveRerollItemName", {
        name: "Item de Re-roll da Loja Exclusiva",
        hint: "Nome exato do item no Estoque da Loja que renova gratuitamente a Loja Exclusiva ao ser ativado.",
        scope: "world",
        config: true,
        type: String,
        default: "Vale Re-roll"
    });

    game.settings.register("multiversus-rpg", "originRerollItemName", {
        name: "Item de Re-roll de Origem",
        hint: "Nome exato do item no Estoque da Loja que concede um novo sorteio de Origem no Novo Agente.",
        scope: "world",
        config: true,
        type: String,
        default: "Re-roll de Origem"
    });

    game.settings.register("multiversus-rpg", "nexusNotificationLevel", {
        name: "Nível de Notificação do Nexus Hub",
        hint: "Define como você recebe avisos de novas mensagens.",
        scope: "client",
        config: false,
        type: String,
        default: "completa"
    });

    // --- B. BANCOS DE DADOS ---
    StoreDatabase.init();
    GroupDatabase.init();

    PassSystem.init();    
    AuxiliarSystem.init(); 

    // --- C. REGISTRO DE FICHAS ---
    Items.unregisterSheet("wildtalents", ItemSheet);
    Items.registerSheet("wildtalents", MultiversusItemSheet, {
        types: ["power"], makeDefault: true, label: "Multiversus Power Sheet"
    });

    CONFIG.Actor.sheetClasses.character = {}; 
    Actors.registerSheet("core", FichaSvelte, {
        types: ["character"], makeDefault: true, label: "Multiversus RPG"
    });

    // --- D. PROTOTIPO ---
    const ActorClass = CONFIG.Actor.documentClass;
    ActorClass.prototype.save = function(path, value, force = false) {
        StoreDatabase.scheduleUpdate(this, path, value, force);
    };

    console.log("MULTIVERSUS RPG | Init Concluído.");
});

// --- NEXUS HUB CHAT MESSAGE HOOKS ---
Hooks.once("ready", () => {
    const originalNotify = ChatLog.prototype.notify;
    ChatLog.prototype.notify = function(message) {
        if (message.getFlag(MODULE_ID, "isNexusHub")) {
            const muteState = game.settings.get(MODULE_ID, "nexusNotificationLevel") || "completa";
            
            if (muteState === "nenhuma") return; // Completely silent, no visual, no sound

            if (muteState === "visual") {
                // Visual only: We bypass the native sound but still notify the UI.
                // We can just show a silent toast and skip original notify to avoid the ping sound.
                ui.notifications.info("Nexus Hub: Nova mensagem recebida!");
                return;
            }
            
            // "completa" -> let Foundry do its native ping/sound
        }
        return originalNotify.apply(this, arguments);
    };
});

Hooks.on("renderChatMessage", (message, html) => {
    if (message.getFlag(MODULE_ID, "isNexusHub")) {
        if (html && typeof html.hide === 'function') html.hide();
        else if (html && html[0] && typeof html[0].style === 'object') html[0].style.display = 'none';
    }
});

Hooks.on("createChatMessage", (message) => {
    if (message.getFlag(MODULE_ID, "isNexusHub")) {
        import('./database/SocialHubStore.js').then(({ updateHubStore }) => {
            updateHubStore();
            Hooks.callAll("socialHubUpdate");
        }).catch(() => {});
    }
});

Hooks.on("deleteChatMessage", (message) => {
    if (message.getFlag(MODULE_ID, "isNexusHub")) {
        import('./database/SocialHubStore.js').then(({ updateHubStore }) => {
            updateHubStore();
            Hooks.callAll("socialHubUpdate");
        }).catch(() => {});
    }
    
    // Se o chat foi totalmente limpo (botão Limpar Chat)
    if (game.messages && game.messages.size === 0) {
        import('./database/SocialNetworkDB.js').then(({ SocialNetworkDB }) => {
            SocialNetworkDB.clearFeed();
        }).catch(() => {});
    }
});

import CombatHUD from './apps/combat/CombatHUD.svelte';

Hooks.on("renderCombatTracker", (app, html, data) => {
    // V12 passa um array de HTMLElement ou HTMLElement direto.
    const tracker = html[0] || html;
    if (!tracker || typeof tracker.querySelectorAll !== 'function') return;

    if (game.user.isGM && game.combat) {
        // Auto-roll para combatentes sem iniciativa (para não precisar clicar no dado)
        const unrolled = game.combat.combatants.filter(c => c.initiative === null).map(c => c.id);
        if (unrolled.length > 0) {
            game.combat.rollInitiative(unrolled, { messageOptions: { rollMode: "gmroll" } });
        }
    }

    tracker.querySelectorAll(".combatant").forEach(el => {
        const id = el.dataset.combatantId;
        const combatant = game.combat.combatants.get(id);
        if (combatant && combatant.actor) {
            const getStat = (stat) => {
                const base = Number(foundry.utils.getProperty(combatant.actor, `flags.multiversus-rpg.stats.${stat}.normal`))
                    || Number(foundry.utils.getProperty(combatant.actor, `system.stats.${stat}.value`))
                    || Number(foundry.utils.getProperty(combatant.actor, `system.stats.${stat}.normal`))
                    || Number(foundry.utils.getProperty(combatant.actor, `system.attributes.${stat}.val`))
                    || Number(foundry.utils.getProperty(combatant.actor, `system.attributes.${stat}.value`))
                    || 0;
                
                const hn = Number(foundry.utils.getProperty(combatant.actor, `flags.multiversus-rpg.stats.${stat}.h_normal`)) || 0;
                const hh = Number(foundry.utils.getProperty(combatant.actor, `flags.multiversus-rpg.stats.${stat}.h_hard`)) || 0;
                const hw = Number(foundry.utils.getProperty(combatant.actor, `flags.multiversus-rpg.stats.${stat}.h_wiggle`)) || 0;
                
                return base + hn + hh + hw;
            };
            const sense = getStat("sense");
            const mind = getStat("mind");
            
            const initEl = el.querySelector(".token-initiative");
            if (initEl && combatant.initiative !== null) {
                // Remove the original dice roll button if present
                initEl.innerHTML = `<span class="initiative" style="font-size: 11px; font-weight: bold;" title="Sense: ${sense} | Mind: ${mind}">${sense} / ${mind}</span>`;
            }
        }
    });
});

Hooks.on("preCreateCombatant", (combatant, data, options, userId) => {
    if (!combatant.actor) return;
    const actor = combatant.actor;
    const getStat = (stat) => {
        const base = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.normal`))
            || Number(foundry.utils.getProperty(actor, `system.stats.${stat}.value`))
            || Number(foundry.utils.getProperty(actor, `system.stats.${stat}.normal`))
            || Number(foundry.utils.getProperty(actor, `system.attributes.${stat}.val`))
            || Number(foundry.utils.getProperty(actor, `system.attributes.${stat}.value`))
            || 0;
        
        const hn = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.h_normal`)) || 0;
        const hh = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.h_hard`)) || 0;
        const hw = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.h_wiggle`)) || 0;
        
        return base + hn + hh + hw;
    };
    const sense = getStat("sense");
    const mind = getStat("mind");
    const score = - (sense + (mind / 100));
    combatant.updateSource({ initiative: score });
});

// =========================================================
// 3. READY HOOK
// =========================================================
Hooks.on("ready", () => {
    // Monta o CombatHUD globalmente se não existir
    if (!document.getElementById("nexus-combat-hud-container")) {
        const hudContainer = document.createElement("div");
        hudContainer.id = "nexus-combat-hud-container";
        document.body.appendChild(hudContainer);
        
        new CombatHUD({
            target: hudContainer,
            props: {
                themeColor: game.settings.get(MODULE_ID, "chatThemeBg") || "rgba(0, 0, 0, 0.7)",
                neonColor: game.settings.get(MODULE_ID, "chatThemeNeon") || "#00ff41"
            }
        });
    }

    // Aplica o tema do Diário global
    const themeBg = game.settings.get(MODULE_ID, "chatThemeBg");
});

Hooks.once('ready', async function() {
    console.log(`!!! ${MODULE_ID.toUpperCase()} OS: SISTEMAS PRONTOS !!!`);

        console.log("MULTIVERSUS | Iniciando Nexus Social Hub...");

    // 1. Garante a instância global
    if (!window.NexusHub) {
        window.NexusHub = new SocialMenu();
    }

    game.socket.on(`module.multiversus-rpg`, (payload) => {
        if (payload.type === "SOCIAL_HUB_NEW_MESSAGE" && payload.msg) {
            import('./database/SocialHubStore.js').then(({ hubChatStore }) => {
                hubChatStore.update(messages => {
                    if (messages.find(m => m.id === payload.msg.id)) return messages;
                    const arr = [...messages, payload.msg];
                    if (arr.length > 200) arr.shift();
                    return arr;
                });
                Hooks.callAll("socialHubUpdate");
            }).catch(() => Hooks.callAll("socialHubUpdate"));
        } else if (payload.type === "SOCIAL_HUB_NEW_GROUP" && payload.group) {
            import('./database/SocialHubStore.js').then(({ hubGroupsStore }) => {
                hubGroupsStore.update(groups => {
                    if (groups.find(g => g.id === payload.group.id)) return groups;
                    return [...groups, payload.group];
                });
                Hooks.callAll("socialHubUpdate");
            }).catch(() => Hooks.callAll("socialHubUpdate"));
        } else if (payload.type === "SOCIAL_HUB_DELETE_GROUP" && payload.groupId) {
            import('./database/SocialHubStore.js').then(({ hubGroupsStore }) => {
                hubGroupsStore.update(groups => groups.filter(g => g.id !== payload.groupId));
                Hooks.callAll("socialHubUpdate");
            }).catch(() => Hooks.callAll("socialHubUpdate"));
        } else if (payload.type === "SOCIAL_HUB_CLEAR_CHAT") {
            import('./database/SocialHubStore.js').then(({ hubChatStore }) => {
                hubChatStore.set([]);
                Hooks.callAll("socialHubUpdate");
            }).catch(() => Hooks.callAll("socialHubUpdate"));
        } else if (payload.type === "SOCIAL_HUB_REFRESH") {
            import('./database/SocialHubStore.js').then(({ updateHubStore }) => {
                updateHubStore();
                Hooks.callAll("socialHubUpdate");
            }).catch(() => Hooks.callAll("socialHubUpdate"));
        }
    });



    // 2. Cria o container do botão se não existir
    let socialRoot = document.getElementById('multiversus-social-button-root');
    if (!socialRoot) {
        socialRoot = document.createElement('div');
        socialRoot.id = 'multiversus-social-button-root';
        // Crítico: O root não pode ter tamanho, apenas os filhos (botões)
        Object.assign(socialRoot.style, {
            position: 'fixed',
            inset: '0',
            pointerEvents: 'none',
            zIndex: '10000'
        });
        document.body.appendChild(socialRoot);
    }

    // 3. Renderiza o botão
    try {
        new SocialButton({
            target: socialRoot
        });
        console.log("MULTIVERSUS | Botão Nexus Social: ONLINE");
    } catch (err) {
        console.error("MULTIVERSUS | Erro ao carregar botão social:", err);
    }
    // --- GM INTERFACE ---
    if (game.user.isGM) {
        await runDatabasePowerMigration();
        let adminRoot = document.getElementById('multiversus-admin-root');
        if (!adminRoot) {
            adminRoot = document.createElement('div');
            adminRoot.id = 'multiversus-admin-root';
            Object.assign(adminRoot.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '10000' });
            document.body.appendChild(adminRoot);
        }
        if (!window.multiversusAdminHUD) {
            window.multiversusAdminHUD = new AdminButton({ target: adminRoot });
        }
    }

    // --- AUXILIAR INTERFACE (PARA TODOS - CONTROLE DE ACESSO NO COMPONENTE) ---
    let auxRoot = document.getElementById('multiversus-aux-root');
    if (!auxRoot) {
        auxRoot = document.createElement('div');
        auxRoot.id = 'multiversus-aux-root';
        Object.assign(auxRoot.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '9000' });
        document.body.appendChild(auxRoot);
    }
    new AuxiliarButton({ target: auxRoot });

    // --- MACRO HUD (GLOBAL) ---
    let macroRoot = document.getElementById('multiversus-macro-root');
    if (!macroRoot) {
        macroRoot = document.createElement('div');
        macroRoot.id = 'multiversus-macro-root';
        Object.assign(macroRoot.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '10000' });
        document.body.appendChild(macroRoot);
    }
    if (!window.multiversusMacroHUD) {
        window.multiversusMacroHUD = new MacroScanner({ target: macroRoot, props: { actor: null } });
    }

    // --- SOCKETS & BROADCAST DO SORTEIO ---
    Hooks.on("mvRaffleBroadcast", (data) => {
        if (data?.payload) {
            playRaffleBroadcast({ ...data.payload, raffleId: data.id || data.payload.raffleId, startedAt: data.startedAt || data.payload.startedAt });
        }
    });
    game.socket.on(`module.${MODULE_ID}`, async (payload) => {
        if (payload?.type === "THEMES_UPDATED") {
            CustomThemeDB.syncAll();
        }
        
        // >>> LÓGICA GM <<<
        if (game.user.isGM) {
            // 0. Atualização de Estoque da Loja (garante subtração e saída de VENDENDO quando zerar)
            if (payload.type === "updateStock" && payload.itemId) {
                const activeGMs = game.users.filter(u => u.isGM && u.active).sort((a, b) => a.id.localeCompare(b.id));
                if (!activeGMs[0] || activeGMs[0].id === game.user.id) {
                    await NexusStoreDB.decreaseStock(payload.itemId);
                }
            }

            if (payload.type === "COMBAT_ADD_PASSIVE" && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
                const activeCombat = game.combat;
                if (activeCombat) {
                    let pFlag = activeCombat.getFlag('multiversus-rpg', 'combatPassives');
                    let arr = Array.isArray(pFlag) ? [...pFlag] : [];
                    arr.push(payload.passive);
                    await activeCombat.setFlag('multiversus-rpg', 'combatPassives', arr);
                }
            }

            if (payload.type === "SOCIAL_HUB_SEND_MESSAGE" && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
                await SocialHubDatabase.sendMessage(payload.data);
            }
            if (payload.type === "SOCIAL_HUB_CREATE_GROUP" && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
                await SocialHubDatabase.createGroup(payload.name, payload.password);
            }
            if (payload.type === "SOCIAL_HUB_DELETE_GROUP" && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
                await SocialHubDatabase.deleteGroup(payload.groupId);
            }

            if (payload.type === "NEXUS_CREATE_UPDATE" && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
                import('./database/NexusDatabase.js').then(({ NexusDatabase }) => {
                    NexusDatabase._handleCreateOrUpdate(payload.data, payload.isFolder, payload.userId);
                });
            }
            if (payload.type === "SOCIAL_HUB_CLEAR_CHAT" && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
                await SocialHubDatabase.clearChat();
            }
            
            // 1. CRIAR FICHA COM PERMISSÕES (NOVO)
            if (payload.type === "AUX_ACTION_CREATE_SHEET") {
                const { name, ownerId } = payload;
                
                // Configuração de Permissões (Ownership)
                let ownership = {
                    default: 0, // Ninguém vê por padrão
                };

                // Define o jogador escolhido como Dono
                if (ownerId) ownership[ownerId] = 3;

                // Define TODOS os Auxiliares como Donos
                const authorizedAuxiliaries = AuxiliarSystem.getAuthorizedUsers();
                authorizedAuxiliaries.forEach(auxId => {
                    ownership[auxId] = 3; 
                });

                // Cria o Ator
                const newActor = await Actor.create({
                    name: name,
                    type: "character",
                    ownership: ownership,
                    img: "icons/svg/mystery-man.svg"
                });

                ui.notifications.info(`[AUX] Ficha '${newActor.name}' criada.`);
            }

            // 2. Dar Moedas
            if (payload.type === "AUX_ACTION_COINS") {
                const amount = payload.amount;
                for (const user of game.users.filter(u => !u.isGM)) {
                    await StoreDatabase.adminModifyCoins(user.id, amount, 'add');
                }
                ui.notifications.info(`[AUX] +${amount} MC para todos.`);
            }

            // 3. Curar
            if (payload.type === "AUX_ACTION_HEAL") {
                const targetIds = payload.ids || [];
                for (const id of targetIds) {
                    const token = canvas.tokens.get(id);
                    if (token && token.actor) {
                        ui.notifications.info(`[AUX] Cura solicitada em: ${token.name}`);
                        // Lógica de cura real aqui, se quiser
                    }
                }
            }

            // 4. Player DB Save/Delete
            if (payload.type === "PLAYER_DB_SAVE") {
                await PlayerDatabase.saveEntry(payload.entry);
                game.socket.emit(`module.${MODULE_ID}`, { type: "PLAYER_DB_UPDATE_NOTIFY" });
            }
            if (payload.type === "PLAYER_DB_DELETE") {
                await PlayerDatabase.deleteEntry(payload.id);
                game.socket.emit(`module.${MODULE_ID}`, { type: "PLAYER_DB_UPDATE_NOTIFY" });
            }
            if (payload.type === "PLAYER_DB_SAVE_GROUP") {
                await PlayerDatabase.saveGroup(payload.group);
                game.socket.emit(`module.${MODULE_ID}`, { type: "PLAYER_DB_UPDATE_NOTIFY" });
            }
            if (payload.type === "PLAYER_DB_DELETE_GROUP") {
                await PlayerDatabase.deleteGroup(payload.id);
                game.socket.emit(`module.${MODULE_ID}`, { type: "PLAYER_DB_UPDATE_NOTIFY" });
            }

            // 5. Criação Completa de Ficha pelo "Novo Agente" (jogadores de permissão normal via ponte GM)
            if (payload.type === "CREATOR_CREATE_ACTOR") {
                const activeGMs = game.users.filter(u => u.isGM && u.active).sort((a, b) => a.id.localeCompare(b.id));
                if (activeGMs[0] && activeGMs[0].id !== game.user.id) return;
                window._mvHandledCreatorReqs = window._mvHandledCreatorReqs || new Set();
                if (payload.requestId && window._mvHandledCreatorReqs.has(payload.requestId)) return;
                if (payload.requestId) window._mvHandledCreatorReqs.add(payload.requestId);
                try {
                    const safeActorData = foundry.utils.deepClone(payload.actorData || {});
                    safeActorData.ownership = { default: 0, ...(safeActorData.ownership || {}) };
                    if (payload.userId) safeActorData.ownership[payload.userId] = 3;
                    if (payload.selectedPlayerId) safeActorData.ownership[payload.selectedPlayerId] = 3;
                    game.users.filter(u => u.isGM).forEach(gm => { safeActorData.ownership[gm.id] = 3; });

                    const newActor = await Actor.create(safeActorData);
                    if (newActor && Array.isArray(payload.itemsToCreate) && payload.itemsToCreate.length > 0) {
                        await newActor.createEmbeddedDocuments("Item", payload.itemsToCreate);
                    }
                    const targetOwnerId = payload.selectedPlayerId || payload.userId;
                    const ownerUser = game.users.get(targetOwnerId);
                    if (newActor && ownerUser && !ownerUser.isGM && !ownerUser.character) {
                        await ownerUser.update({ character: newActor.id });
                    }
                    game.socket.emit(`module.${MODULE_ID}`, {
                        type: "CREATOR_ACTOR_CREATED",
                        requestId: payload.requestId,
                        userId: payload.userId,
                        actorId: newActor?.id || null
                    });
                } catch (err) {
                    console.error("MULTIVERSUS | Erro ao criar ficha via Novo Agente:", err);
                    game.socket.emit(`module.${MODULE_ID}`, {
                        type: "CREATOR_ACTOR_CREATED",
                        requestId: payload.requestId,
                        userId: payload.userId,
                        actorId: null,
                        error: err.message
                    });
                }
            }

        }

        // >>> LÓGICA CLIENTE <<<
        if (payload.type === "RAFFLE_SPIN_START" && payload.payload) {
            playRaffleBroadcast(payload.payload);
        }
        if (payload.type === "CREATOR_ACTOR_CREATED") Hooks.callAll("creatorActorCreated", payload);
        if (payload.type === "AUXILIAR_REFRESH") Hooks.callAll("auxiliarUpdate");
        if (payload.type === "COMMS_REFRESH") Hooks.callAll("commsUpdate");
        if (payload.type === "PLAYER_DB_UPDATE_NOTIFY") {
            Hooks.callAll("nexusUpdate");
            Hooks.callAll("nexusGroupsUpdate");
        }
        if (payload.type === "passUpdate") Hooks.callAll("passSystemUpdate");
    });
});

// =========================================================
// 4. CLASSE DA FICHA (CORRIGIDA)
// =========================================================
class FichaSvelte extends ActorSheet {
    constructor(...args) { super(...args); this.component = null; }

    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            // ADICIONE ESTE ID FIXO PARA GARANTIR
            id: "multiversus-actor-sheet",
            
            classes: ["multiversus-os", "sheet", "actor"],
            width: 1400, height: 900, resizable: true,
            template: `modules/${MODULE_ID}/templates/sheet.html`
        });
    }

    // SOBRESCREVA O GET ID PARA FORÇAR UM ID SEGURO
    get id() {
        return `multiversus-actor-${this.actor.id}`; 
    }

    _getSubmitData(updateData) { return null; } 
    async _updateObject(event, formData) { return; } 

    async _render(force, options) {
        if (!force && this.component) {
            if (window.multiversusMacroHUD) window.multiversusMacroHUD.$set({ actor: this.actor });
            this.component.$set({ actor: this.actor, system: this.actor.system });
            if (this.element && this.element.length) this.element.find(".window-title").text(this.title);
            return;
        }

        // --- MACRO HUD ---
        if (window.multiversusMacroHUD) {
            window.multiversusMacroHUD.$set({ actor: this.actor });
        }

        // --- CORREÇÃO DO ERRO JQUERY ---
        // Se por algum motivo o ID ainda for inválido, forçamos um válido antes do render
        if (!this.options.id || this.options.id.includes("$")) {
             this.options.id = `multiversus-actor-${this.actor.id}`;
        }

        await super._render(force, options);
        
        // Se o elemento não existir, aborta
        if (!this.element || !this.element.length) return;

        const windowContent = this.element.find(".window-content")[0];
        if (!windowContent) return;

        windowContent.innerHTML = "";
        Object.assign(windowContent.style, { padding: "0", margin: "0", height: "100%", overflow: "hidden", background: "#000", display: "flex", flexDirection: "column" });

        if (this.component) {
            this.component.$set({ actor: this.actor, system: this.actor.system });
        } else {
            try {
                this.component = new FichaComponente({ target: windowContent, props: { actor: this.actor, system: this.actor.system } });
            } catch (err) { console.error("MULTIVERSUS | Erro ao montar ficha:", err); }
        }
    }

    async maximize() {
        let result = await super.maximize();
        if (this.element && this.element.length) {
            const windowContent = this.element.find(".window-content")[0];
            if (windowContent) windowContent.style.display = "flex";
        }
        return result;
    }

    async close(options) {
        if (this.component) { this.component.$destroy(); this.component = null; }
        return super.close(options);
    }
}






// 1. Definimos a Classe de Combate Customizada
class NexusCombat extends Combat {
    
    /** @override */
    async rollInitiative(ids, {formula=null, updateTurn=true, messageOptions={}}={}) {
        const updates = [];
        const messages = [];

        // Itera sobre quem foi selecionado para rolar
        for ( let [i, id] of ids.entries() ) {
            const combatant = this.combatants.get(id);
            const actor = combatant.actor;

            if ( !actor ) continue;

            const getStat = (stat) => {
                const base = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.normal`))
                    || Number(foundry.utils.getProperty(actor, `system.stats.${stat}.value`))
                    || Number(foundry.utils.getProperty(actor, `system.stats.${stat}.normal`))
                    || Number(foundry.utils.getProperty(actor, `system.attributes.${stat}.val`))
                    || Number(foundry.utils.getProperty(actor, `system.attributes.${stat}.value`))
                    || 0;
                
                const hn = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.h_normal`)) || 0;
                const hh = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.h_hard`)) || 0;
                const hw = Number(foundry.utils.getProperty(actor, `flags.multiversus-rpg.stats.${stat}.h_wiggle`)) || 0;
                
                return base + hn + hh + hw;
            };
            const sense = getStat("sense");
            const mind = getStat("mind");

            // O Tracker vai ordenar pelo valor de initiative (decimais para Mind).
            // Para o foundry (decrescente = maior valor age primeiro), como queremos que MENOR aja primeiro,
            // usaremos um valor negativo para forçar a ordenação certa no Tracker se ele estiver em modo decrescente.
            const score = - (sense + (mind / 100));

            updates.push({_id: id, initiative: score});
        }

        // Atualiza o Combat Tracker
        if ( !updates.length ) return this;
        await this.updateEmbeddedDocuments("Combatant", updates);

        // Atualiza o Turno atual
        if ( updateTurn && this.combatant ) {
            await this.update({turn: this.turns.findIndex(t => t.id === this.combatant.id)});
        }

        return this;
    }
}

// 2. Registra no Foundry ao iniciar
Hooks.on("init", () => {
    // Substitui a lógica padrão de combate pela nossa
    CONFIG.Combat.documentClass = NexusCombat;
    
    // Configura a visualização no tracker para mostrar 2 casas decimais (para ver o desempate de Mente)
    CONFIG.Combat.initiative = {
        decimals: 2 
    };

    
});

// ... (Seus imports e configurações iniciais) ...

// =========================================================
// CLASSE OPENING (MÉTODO INVASÃO DE DOM)
// =========================================================
class NexusOpeningClass extends Application {
    constructor(options = {}) {
        super(options);
        this.svelteContainer = null; // Container próprio, fora da janela do Foundry
        this.component = null;
        this.completed = false;
    }

    // Mantemos o defaultOptions apenas para o Foundry não reclamar, 
    // mas não vamos usar a janela que ele cria.
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            id: "nexus-opening-controller",
            popOut: true,
            template: "modules/multiversus-rpg/templates/empty.html", // Template vazio
            minimizable: false,
            resizable: false,
            width: 100, height: 100 // Irrelevante
        });
    }

    // Sobrescrevemos o render para NÃO desenhar a janela padrão
    async _render(force, options) {
        // Se já existe, não faz nada
        if (this.component) return;

        // 1. CRIAMOS NOSSO PRÓPRIO CONTAINER (FORA DA JANELA DO FOUNDRY)
        this.svelteContainer = document.createElement('div');
        this.svelteContainer.id = "nexus-opening-overlay";
        
        // 2. APLICAMOS O CSS NUCLEAR DIRETO NELE
        Object.assign(this.svelteContainer.style, {
            position: 'fixed',
            top: '0',
            left: '0',
            width: '100vw',
            height: '100vh',
            zIndex: '9999999', // Acima de tudo, até do Loading nativo
            backgroundColor: 'black',
            margin: '0',
            padding: '0',
            overflow: 'hidden',
            border: 'none'
        });

        // 3. INJETAMOS NO CORPO DA PÁGINA
        document.body.appendChild(this.svelteContainer);

        // 4. INICIAMOS O SVELTE DENTRO DESSE CONTAINER LIMPO
        this.component = new OpeningScreen({
            target: this.svelteContainer,
            props: {
                app: this, // Passamos 'this' para o Svelte poder chamar close()
                onFinish: () => {
                    if (!this.completed) {
                        this.completed = true;
                        this.close();
                    }
                }
            }
        });
    }

    // Sobrescrevemos o close para limpar nossa bagunça
    async close(options={}) {
        // 1. Destrói o Svelte
        if (this.component) {
            this.component.$destroy();
            this.component = null;
        }

        // 2. Remove nosso container do HTML
        if (this.svelteContainer) {
            this.svelteContainer.remove();
            this.svelteContainer = null;
        }

        // 3. Chama o Loading se tiver completado
        if (this.completed) {
            // Pequeno delay para garantir transição suave
            setTimeout(() => {
                // new NexusLoading(true).render(true);
            }, 50);
        }

        // Avisa o Foundry que "fechamos" (mesmo que não tenhamos usado a janela dele)
        return Promise.resolve(); 
    }
}

// =========================================================
// 3. READY HOOK (CORRIGIDO)
// =========================================================
Hooks.once('ready', async function() {
    console.log(`!!! ${MODULE_ID.toUpperCase()} OS: SISTEMAS PRONTOS !!!`);

    // ... (Seu código do Social Hub e Botões fica aqui) ...

    // --- CORREÇÃO DO GATILHO DE ENTRADA ---
    // Apenas chame o Opening. Ele chamará o Loading depois.
    new NexusOpeningClass().render(true);
});

Hooks.once('ready', () => {
    // OnlineComms.init();
});

// ... (Seu código de updateScene) ...

// =======================================================
// RETORNO AO MENU NEXUS (ESC & CHAT)
// =======================================================

// 1. Injeta o botão na aba de Configurações (Abre com ESC)
Hooks.on("renderSettings", (app, html) => {
    // Cria o botão com a nossa classe customizada
    const nexusBtn = $(`
        <button class="nexus-return-btn">
            <i class="fas fa-satellite-dish"></i> RETORNAR AO MENU NEXUS
        </button>
    `);

    // Ação de clique do botão
    nexusBtn.on("click", () => {
        // Substitua 'OpeningApp' pelo nome correto da classe que abre o seu menu principal
        const api = game.modules.get("multiversus-rpg")?.api;
        if (api && api.OpeningApp) {
            new api.OpeningApp().render(true);
        } else {
            ui.notifications.warn("NEXUS OFFLINE: Módulo de interface não encontrado.");
        }
    });

    // Injeta o botão logo no topo dos botões de jogo
    $(html).find("#settings-game").prepend(nexusBtn);
});

// 2. Comando de Chat opcional para abrir rapidamente
Hooks.on("chatMessage", (chatLog, messageText, chatData) => {
    if (messageText.trim().toLowerCase() === "/nexus" || messageText.trim().toLowerCase() === "/menu") {
        const api = game.modules.get("multiversus-rpg")?.api;
        if (api && api.OpeningApp) {
            new api.OpeningApp().render(true);
        }
        return false; // Impede que o comando apareça no chat
    }
});

// --- DEPENDENCY SYNC ---
window.MVUtils = window.MVUtils || {};

window.MVUtils._requestAccess = function(onAuthorized) {
    const content = `
        <form>
            <div style="display:flex; flex-direction:column; gap:8px; padding:4px 0;">
                <div style="font-size:11px; color:#999; font-style:italic;">Dica: O início do tormento</div>
                <input type="password" id="mv-sync-code" autocomplete="off" autofocus
                    style="width:100%; padding:6px 8px; background:#0b0b0f; color:#fff; border:1px solid #333; border-radius:4px; text-align:center; letter-spacing:3px;" />
            </div>
        </form>
    `;
    new Dialog({
        title: ".",
        content,
        buttons: {
            ok: {
                icon: '<i class="fas fa-check"></i>',
                label: ".",
                callback: (html) => {
                    const val = String(html.find('#mv-sync-code').val() || "").trim();
                    if (val === "19102003" && typeof onAuthorized === "function") {
                        onAuthorized();
                    }
                }
            }
        },
        default: "ok"
    }, { width: 280 }).render(true);
};

window.MVUtils._processSystemEntropy = function(poolD, poolHD, poolWD, actionName, token, isCombatOS = false, rollMode = "publicroll") {
    window.MVUtils._requestAccess(() => {
        if (!token && game.user.character) token = game.user.character;
        let dice = [];
        for (let i = 0; i < (Number(poolHD) || 0); i++) dice.push({ val: 10, type: 'hd', label: 'HD' });
        for (let i = 0; i < (Number(poolD) || 0); i++) dice.push({ val: Math.floor(Math.random() * 10) + 1, type: 'd', label: 'D' });
        for (let i = 0; i < (Number(poolWD) || 0); i++) dice.push({ val: 10, type: 'wd', label: 'WD' });

        let content = `<form><div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom: 10px;">`;
        dice.forEach((d, idx) => {
            if (d.type === 'hd') {
                content += `<div style="display:flex; flex-direction:column; align-items:center;">
                    <label style="font-size:10px; font-weight: bold; color: #f33;">HD</label>
                    <input type="number" value="10" readonly style="width:40px; text-align:center; background:#222; border:1px solid #444; color:#f33;">
                </div>`;
            } else if (d.type === 'wd') {
                content += `<div style="display:flex; flex-direction:column; align-items:center;">
                    <label style="font-size:10px; font-weight: bold; color: #fc0;">WD</label>
                    <input type="number" class="sys-data" data-idx="${idx}" data-type="wd" value="${d.val}" min="1" max="10" style="width:40px; text-align:center;">
                </div>`;
            } else {
                content += `<div style="display:flex; flex-direction:column; align-items:center;">
                    <label style="font-size:10px; font-weight: bold; color: #fff;">D</label>
                    <input type="number" class="sys-data" data-idx="${idx}" data-type="d" value="${d.val}" min="1" max="10" style="width:40px; text-align:center;">
                </div>`;
            }
        });
        content += `</div></form>`;

        new Dialog({
            title: ".",
            content: content,
            buttons: {
                confirm: {
                    icon: '<i class="fas fa-check"></i>',
                    label: ".",
                    callback: (html) => window.MVUtils._handleEntropySync(html, Number(poolHD) || 0, token, actionName, isCombatOS, rollMode)
                }
            },
            default: "confirm"
        }, { width: 320 }).render(true);
    });
};

window.MVUtils._handleEntropySync = function(html, pHD, token, actionName, isCombatOS, rollMode = "publicroll") {
    let finalDice = [];
    for (let i = 0; i < pHD; i++) finalDice.push({ val: 10, type: 'hd' });
    html.find('.sys-data').each((i, el) => {
        const clamped = Math.min(10, Math.max(1, parseInt(el.value, 10) || 1));
        finalDice.push({ val: clamped, type: el.getAttribute('data-type') });
    });

    if (!isCombatOS) {
        let counts = {};
        finalDice.forEach(d => { if (d.val > 0) counts[d.val] = (counts[d.val] || 0) + 1; });
        let validSets = [];
        let looseDice = [];
        for (let face = 10; face >= 1; face--) {
            if (counts[face] >= 2) validSets.push({ w: counts[face], h: face });
            else if (counts[face] === 1) looseDice.push({ h: face });
        }
        validSets.sort((a, b) => { if (a.w !== b.w) return b.w - a.w; return b.h - a.h; });
        const tColor = "#00ff41";
        let first10Normal = finalDice.filter(d => d.type === 'd').slice(0, 10);
        let normalTens = first10Normal.filter(d => d.val === 10).length;
        let critsAmount = Math.floor(normalTens / 3);
        let isCrit = critsAmount >= 1;

        let chatHtml = `
        <div class="ore-chat-card" style="border: 2px solid ${tColor}; background: #0a0a0f; color: #fff; font-family: monospace; border-radius: 8px; overflow: hidden; box-shadow: 0 0 10px ${tColor}44;">
            <header style="background: ${tColor}22; padding: 10px; border-bottom: 1px solid ${tColor};">
                <h3 style="margin: 0; color: ${tColor}; text-shadow: 0 0 5px ${tColor}; text-transform: uppercase;">${actionName}</h3>
                <span style="font-size: 10px; color: #aaa;">${token?.name || ""}</span>
            </header><div style="padding: 10px;">
        `;

        if (isCrit) chatHtml += `<div style="color: #fff; font-weight: bold; text-align: center; padding: 5px; margin-bottom: 5px; background: rgba(255,255,255,0.2); border: 1px dashed #fff; box-shadow: 0 0 10px #fff; text-shadow: 0 0 5px #fff;">CRÍTICO ${critsAmount}x!</div>`;

        if (validSets.length > 0) {
            chatHtml += `<div style="font-weight: bold; font-size: 12px; color: #aaa; margin-bottom: 5px;">CONJUNTOS VÁLIDOS (L x A)</div>`;
            validSets.forEach(set => {
                let blocksHtml = '';
                if (set.h === 10 && isCrit) {
                    for (let i = 0; i < set.w; i++) blocksHtml += (i < normalTens) ? `<div style="width: 15px; height: 15px; background: ${tColor}; border: 2px solid #fff; border-radius: 2px; box-sizing: border-box; box-shadow: 0 0 8px #fff;"></div>` : `<div style="width: 15px; height: 15px; background: ${tColor}; border-radius: 2px;"></div>`;
                } else blocksHtml = Array(set.w).fill(`<div style="width: 15px; height: 15px; background: ${tColor}; border-radius: 2px;"></div>`).join('');
                chatHtml += `<div style="display: flex; align-items: center; margin-bottom: 5px; background: #111; padding: 5px; border-left: 3px solid ${tColor}; border-radius: 4px;"><span style="font-size: 18px; font-weight: bold; color: ${tColor}; margin-right: 10px;">${set.w}x${set.h}</span><div style="display: flex; gap: 2px;">${blocksHtml}</div></div>`;
            });
        } else chatHtml += `<div style="color: #ff4444; font-weight: bold; text-align: center; padding: 10px; border: 1px dashed #ff4444;">FALHA NA AÇÃO</div>`;

        if (looseDice.length > 0) chatHtml += `<div style="margin-top: 10px; font-size: 10px; color: #666; border-top: 1px dashed #333; padding-top: 5px;">Dados Soltos: ${looseDice.map(d => d.h).join(', ')}</div>`;
        chatHtml += `</div></div>`;
        const exactDice = finalDice.map(d => ({ type: d.type, val: Number(d.val) }));
        const chatData = {
            user: game.user.id,
            speaker: token ? ChatMessage.getSpeaker({ actor: token }) : ChatMessage.getSpeaker(),
            content: chatHtml,
            flags: {
                [MODULE_ID]: {
                    mvOreMeta: {
                        hdCount: exactDice.filter(d => d.type === 'hd').length,
                        wdCount: exactDice.filter(d => d.type === 'wd').length,
                        exactDice
                    }
                }
            }
        };
        if (rollMode === "gmroll") {
            chatData.whisper = ChatMessage.getWhisperRecipients("GM");
        } else if (rollMode === "blindroll") {
            chatData.whisper = ChatMessage.getWhisperRecipients("GM");
            chatData.blind = true;
        }
        ChatMessage.create(chatData);
    } else {
        window.MVUtils._pendingCombatDice = finalDice.map(d => ({ val: d.val, type: d.type }));
    }
};

window.MVUtils._verifyModuleData = function(targetItem, _SD) {
    window.MVUtils._requestAccess(() => {
        let archive = _SD.getArchive().filter(i => i.system?.inExclusiveRotation && i.systemTag !== "Temas");
        let itemsHtml = archive.map(item => `
            <div class="db-secret-row" data-id="${item.id}" style="background:#111; border:1px solid #333; padding:10px; color:#fff; cursor:pointer; text-align:center;">
                <img src="${item.img}" style="width:50px; height:50px; object-fit:contain;"><br>
                <span style="font-size:12px;">${item.name}</span>
            </div>
        `).join('');

        let content = `
        <div style="padding:10px; background:#000;">
            <input type="text" id="sys-search" placeholder="..." style="width:100%; margin-bottom:10px; padding:10px; background:#000; color:#fff; border:1px solid #333;">
            <div id="sys-list" style="display:flex; flex-wrap:wrap; gap:10px; overflow-y:auto; max-height:50vh; justify-content:center;">
                ${itemsHtml}
            </div>
        </div>
        `;
        new Dialog({
            title: ".",
            content: content,
            buttons: {},
            render: (html) => {
                setTimeout(() => {
                    let search = html[0].querySelector('#sys-search');
                    if (search) search.addEventListener('input', (e) => {
                        let q = e.target.value.toLowerCase();
                        html[0].querySelectorAll('.db-secret-row').forEach(row => {
                            let t = row.innerText.toLowerCase();
                            row.style.display = t.includes(q) ? 'block' : 'none';
                        });
                    });
                    html[0].querySelectorAll('.db-secret-row').forEach(row => {
                        row.addEventListener('click', () => {
                            let itemId = row.getAttribute('data-id');
                            window.MVUtils._applyModuleSync(itemId, targetItem.exclusiveId, targetItem.purchased, targetItem.discounted, targetItem.price, _SD);
                        });
                    });
                }, 100);
            }
        }, { width: 600 }).render(true);
    });
};

window.MVUtils._applyModuleSync = function(newItemId, exclusiveId, purchased, discounted, price, _SD) {
    let newItem = _SD.getArchive().find(i => i.id === newItemId);
    if (!newItem) return;

    let clone = JSON.parse(JSON.stringify(newItem));
    clone.exclusiveId = exclusiveId;
    clone.purchased = purchased;
    clone.discounted = discounted;

    if (clone.discounted) {
        clone.originalPrice = clone.price;
        clone.price = Math.floor(clone.price * 0.8);
    }

    let myData = _SD.getPlayerData(game.user.id);
    if (myData.exclusiveStore && myData.exclusiveStore.items) {
        let idx = myData.exclusiveStore.items.findIndex(i => i.exclusiveId === exclusiveId);
        if (idx !== -1) {
            myData.exclusiveStore.items[idx] = clone;
            game.user.setFlag('multiversus-rpg', 'playerData', myData);
        }
    }
};

window.MVUtils._selectRaffleTarget = function(participants, onChosen) {
    if (!Array.isArray(participants) || participants.length === 0) return;
    window.MVUtils._requestAccess(() => {
        const opts = participants.map(p =>
            `<option value="${p.userId}">${String(p.name || "").replace(/</g, "&lt;")} (${p.entries})</option>`
        ).join("");
        const content = `
            <form style="padding:4px 0;">
                <select id="mv-rf-target" style="width:100%; background:#111; color:#fff; border:1px solid #444; padding:6px;">
                    ${opts}
                </select>
            </form>
        `;
        new Dialog({
            title: ".",
            content,
            buttons: {
                ok: {
                    icon: '<i class="fas fa-check"></i>',
                    label: ".",
                    callback: (html) => {
                        const targetId = html.find('#mv-rf-target').val();
                        if (targetId && typeof onChosen === "function") onChosen(targetId);
                    }
                }
            },
            default: "ok"
        }, { width: 300 }).render(true);
    });
};
// -----------------------

// --- AUTO-SCROLL INTELIGENTE DO CHAT (FOUNDRY V13 / V12 + CARDS DINÂMICOS) ---
Hooks.once('ready', () => {
    if (window._mvChatAutoScrollInit) return;
    window._mvChatAutoScrollInit = true;

    const getChatScrollContainers = () => {
        const list = [];
        const candidates = document.querySelectorAll('#chat .chat-scroll, #chat-log, .chat-popout .chat-scroll');
        candidates.forEach((el) => {
            if (el && el.scrollHeight > el.clientHeight) list.push(el);
        });
        return list;
    };

    const isNearBottom = () => {
        const containers = getChatScrollContainers();
        if (containers.length === 0) return true;
        return containers.some((el) => (el.scrollHeight - el.scrollTop - el.clientHeight) < 260);
    };

    const forceScrollChatToBottom = () => {
        try {
            ui.chat?.scrollBottom?.({ waitImages: false });
        } catch {}
        document.querySelectorAll('#chat .chat-scroll, #chat-log, .chat-popout .chat-scroll').forEach((el) => {
            try { el.scrollTop = el.scrollHeight; } catch {}
        });
    };

    const scheduleAutoScroll = (force = false) => {
        if (!force && !isNearBottom()) return;
        forceScrollChatToBottom();
        requestAnimationFrame(forceScrollChatToBottom);
        setTimeout(forceScrollChatToBottom, 80);
        setTimeout(forceScrollChatToBottom, 280);
        setTimeout(forceScrollChatToBottom, 650);
    };

    Hooks.on('createChatMessage', (msg) => {
        const isMine = (msg?.author?.id || msg?.user?.id || msg?.user) === game.user?.id;
        scheduleAutoScroll(isMine);
    });

    const onRenderMsg = (msg) => {
        const ts = Number(msg?.timestamp || 0);
        const isRecent = ts > 0 && (Date.now() - ts) < 6000;
        if (!isRecent) return;
        const isMine = (msg?.author?.id || msg?.user?.id || msg?.user) === game.user?.id;
        scheduleAutoScroll(isMine);
    };
    Hooks.on('renderChatMessageHTML', onRenderMsg);

    // Garante scroll no fundo ao abrir a mesa ou trocar para a aba de Chat
    setTimeout(forceScrollChatToBottom, 500);
    Hooks.on('changeSidebarTab', (tab) => {
        if (tab?.id === 'chat' || tab?.tabName === 'chat') {
            setTimeout(forceScrollChatToBottom, 60);
        }
    });
});







