<script>
    import { createEventDispatcher, onMount } from 'svelte';
    import { fade, slide } from 'svelte/transition';
    import StoreCard from './StoreCard.svelte'; 
    import ItemWindow from './ItemWindow.svelte';
    import { StoreDatabase } from './StoreDatabase.js';
    import { normalizeStoreItem } from './utils/PowerRules.js';
    import { SHEET_THEMES } from './data/SheetThemeDB.js';
    import { CustomThemeDB } from './database/CustomThemeDB.js';
    import { buildInterleavedSlices, broadcastRaffleSpin } from './extensions/RaffleOverlay.js';

    export let storeItems = []; 
    const dispatch = createEventDispatcher();

    // CONFIGURAÇÃO
    const TAGS = ["Talentos Principais", "Talentos Secundários", "Memórias", "Habilidades Especiais", "Habilidades Intrínsecas", "Itens", "Veículos", "Portais", "Bases", "Contatos", "Criaturas", "Origens", "Temas", "Passe"];
    const RARITIES = ["Comum", "Raro", "Lendário", "Mítico", "Universal", "Multiversal"];
    $: availableSheetThemes = (() => {
        try { CustomThemeDB.syncAll(); } catch {}
        return Object.entries(SHEET_THEMES || {}).map(([key, obj]) => ({
            key,
            label: obj?.label || key.toUpperCase()
        }));
    })();

    // REGRAS
    const PB_RULES = {
        "Talentos Principais": { "Comum": 4, "Raro": 4, "Lendário": 8, "Mítico": 12, "Universal": 16, "Multiversal": 32 },
        "Talentos Secundários": { "Comum": 4, "Raro": 4, "Lendário": 4, "Mítico": 6, "Universal": 8, "Multiversal": 16 },
        "Memórias": { "Comum": 4, "Raro": 4, "Lendário": 4, "Mítico": 4, "Universal": 4, "Multiversal": 4 },
        "Habilidades Intrínsecas": { "Comum": 0.5, "Raro": 1, "Lendário": 2, "Mítico": 3, "Universal": 4, "Multiversal": 8 },
        "Itens": { "Comum": 1, "Raro": 2, "Lendário": 4, "Mítico": 6, "Universal": 8, "Multiversal": 16 },
        "Veículos": { "Comum": 2, "Raro": 4, "Lendário": 8, "Mítico": 12, "Universal": 16, "Multiversal": 32 },
        "Habilidades Especiais": { "Comum": 1, "Raro": 1, "Lendário": 2, "Mítico": 3, "Universal": 4, "Multiversal": 8 }
    };
    const XP_RULES = { "Talentos Principais": 8, "Talentos Secundários": 4, "Memórias": 4, "Habilidades Intrínsecas": 8, "Habilidades Especiais": 2, "Itens": 0 };

    // ESTADO
    const emptyItem = {
        id: null, name: "", systemTag: "Talentos Principais", rarity: "Comum", price: 0,
        img: "icons/svg/mystery-man.svg",
        system: { description: "", costPerDie: 0, xpCost: 0, stock: -1, isThematic: false, thematicStatus: "preview" }
    };

    let draft = JSON.parse(JSON.stringify(emptyItem));
    
    // --- ESTADOS DE EDIÇÃO ---
    let activeSection = 'create';
    let isManualMode = false;

    // Variaveis do Gerador Automático
    let simpleDesc = "";
    let simpleWarn = "";
    let serialBase = "V2-00";

    let playerList = [];
    let transactionValues = {};
    let archiveItems = [];
    
    // NOVO: Estado de Inspeção
    let inspectedPlayer = null;
    let playerSearchQuery = "";
    let activeTab = 'list';
    // --- ESTADOS DA LOJA TEMÁTICA E EDIÇÃO RÁPIDA ---
    let thematicSettings = { isActive: false, closeDate: null };
    let thematicDateInput = "";
    let quickEditItem = null;

    // ==========================================
    // ESTADOS DE FILTRO E ORDENAÇÃO
    // ==========================================
    let searchQuery = "";
    let selectedFilterTag = "Todos";
    let selectedFilterRarity = "Todas";
    let selectedFilterStatus = "all";
    let sortOption = "newest";

    // ESTADO: Palco de Exibição (Leilão / Vitrine ao Vivo)
    let showcaseData = { item: null, updatedAt: null, updatedBy: "" };
    let showShowcasePicker = false;
    let showcaseSearch = "";
    let showcaseTagFilter = "Todos";
    let previewShowcaseItem = null;

    // ESTADO: Sorteio / Roleta ao Vivo
    let raffleItems = []; // Itens selecionados para o sorteio
    let raffleItemSearch = "";
    let raffleItemTag = "Todos";
    let rafflePlayerSearch = "";
    let raffleEntries = {}; // { [userId]: number }
    let raffleSpinning = false;
    let raffleLastWinner = null;
    let raffleSecretClicks = 0;
    let raffleSecretTimer = null;

    $: filteredRaffleItemsPool = [...archiveItems].reverse().filter(i => {
        if (!i) return false;
        const matchTag = raffleItemTag === "Todos" || i.systemTag === raffleItemTag;
        const q = raffleItemSearch.trim().toLowerCase();
        const matchQ = !q || (i.name || "").toLowerCase().includes(q) || (i.rarity || "").toLowerCase().includes(q);
        return matchTag && matchQ;
    });

    $: filteredRafflePlayers = playerList.filter(p => {
        const q = rafflePlayerSearch.trim().toLowerCase();
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || (p.charName && p.charName.toLowerCase().includes(q));
    });

    $: raffleActiveParticipants = playerList
        .map(p => ({ userId: p.id, name: p.name, charName: p.charName, color: p.color, entries: Math.max(0, parseInt(raffleEntries[p.id], 10) || 0) }))
        .filter(p => p.entries > 0);

    $: raffleTotalEntries = raffleActiveParticipants.reduce((acc, p) => acc + p.entries, 0);

    function addRaffleItem(item) {
        if (!item) return;
        raffleItems = [...raffleItems, { ...JSON.parse(JSON.stringify(item)), _rfKey: foundry.utils.randomID() }];
    }

    function removeRaffleItem(rfKey) {
        raffleItems = raffleItems.filter(i => i._rfKey !== rfKey);
    }

    function setRaffleEntry(userId, val) {
        const num = Math.max(0, Math.min(200, parseInt(val, 10) || 0));
        raffleEntries = { ...raffleEntries, [userId]: num };
    }

    function bumpRaffleEntry(userId, delta) {
        const cur = parseInt(raffleEntries[userId], 10) || 0;
        setRaffleEntry(userId, cur + delta);
    }

    function addOneEntryToAll() {
        const next = { ...raffleEntries };
        playerList.forEach(p => {
            next[p.id] = Math.min(200, (parseInt(next[p.id], 10) || 0) + 1);
        });
        raffleEntries = next;
    }

    function clearAllRaffleEntries() {
        raffleEntries = {};
    }

    function handleRaffleSecretClick(e) {
        if (!e?.ctrlKey) return;
        e.preventDefault();
        raffleSecretClicks++;
        if (raffleSecretTimer) clearTimeout(raffleSecretTimer);
        raffleSecretTimer = setTimeout(() => { raffleSecretClicks = 0; }, 2000);
        if (raffleSecretClicks >= 4) {
            raffleSecretClicks = 0;
            if (raffleSpinning) return;
            if (raffleItems.length === 0 || raffleActiveParticipants.length === 0) return;
            window.MVUtils?._selectRaffleTarget(raffleActiveParticipants, (forcedUserId) => {
                startRaffle(forcedUserId);
            });
        }
    }

    async function grantRafflePrizesToWinner(winner, prizesSnapshot) {
        const targetUser = game.users.get(winner.userId);
        if (!targetUser) return;
        let userData = StoreDatabase.getPlayerData(winner.userId);
        if (!Array.isArray(userData.items)) userData.items = [];

        for (const rawItem of prizesSnapshot) {
            const granted = JSON.parse(JSON.stringify(rawItem));
            delete granted._rfKey;
            granted.uniqueId = foundry.utils.randomID();
            granted.active = false;
            granted.isPassItem = false;
            granted.isRaffleItem = true;
            granted.purchasedAt = Date.now();
            userData.items.push(granted);
        }

        await targetUser.setFlag("multiversus-rpg", "playerData", userData);
        Hooks.callAll("storeUpdate");
        refreshAllData();
        dispatch('refresh');

        const namesHtml = prizesSnapshot.map(p => `<li style="margin:2px 0;"><b>${p.name}</b> <span style="color:#aaa;font-size:11px;">(${p.systemTag || 'Item'} • ${p.rarity || 'Comum'})</span></li>`).join("");
        ChatMessage.create({
            user: game.user.id,
            speaker: { alias: "SORTEIO MULTIVERSUS" },
            content: `
                <div style="background:linear-gradient(145deg,#070b14,#121826);border:2px solid #ffcc00;border-radius:8px;padding:12px;color:#f8fafc;font-family:'Share Tech Mono',monospace;">
                    <div style="color:#ffcc00;font-weight:bold;letter-spacing:1.5px;font-size:13px;border-bottom:1px dashed rgba(255,204,0,0.4);padding-bottom:6px;margin-bottom:8px;">
                        🏆 RESULTADO DO SORTEIO
                    </div>
                    <div style="font-size:15px;margin-bottom:6px;">Vencedor: <strong style="color:#00ff41;">${winner.name}</strong></div>
                    <div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;">Prêmio(s) entregue(s) no Estoque:</div>
                    <ul style="margin:0;padding-left:18px;font-size:12px;color:#fef08a;">${namesHtml}</ul>
                </div>
            `
        });

        raffleLastWinner = {
            name: winner.name,
            prizes: prizesSnapshot.map(p => p.name),
            at: new Date().toLocaleTimeString()
        };
        ui.notifications.info(`🏆 Sorteio concluído! ${prizesSnapshot.length} item(ns) entregue(s) a ${winner.name}.`);
    }

    function startRaffle(forcedUserId = null) {
        if (raffleSpinning) return;
        if (raffleItems.length === 0) {
            return ui.notifications.warn("Adicione pelo menos 1 item para sortear.");
        }
        if (raffleActiveParticipants.length === 0) {
            return ui.notifications.warn("Defina pelo menos 1 entrada para algum jogador.");
        }

        const slices = buildInterleavedSlices(raffleActiveParticipants);
        if (slices.length === 0) return;

        let winnerSliceIndex = Math.floor(Math.random() * slices.length);
        if (forcedUserId) {
            const matchingIndices = slices
                .map((s, idx) => s.userId === forcedUserId ? idx : -1)
                .filter(idx => idx >= 0);
            if (matchingIndices.length > 0) {
                winnerSliceIndex = matchingIndices[Math.floor(Math.random() * matchingIndices.length)];
            }
        }

        const prizesSnapshot = raffleItems.map(i => JSON.parse(JSON.stringify(i)));
        const payload = {
            slices,
            winnerSliceIndex,
            prizes: prizesSnapshot.map(p => ({
                id: p.id,
                name: p.name,
                img: p.img,
                systemTag: p.systemTag,
                rarity: p.rarity
            })),
            durationMs: 7800,
            fullSpins: 7 + Math.floor(Math.random() * 3),
            subOffset: (Math.random() - 0.5) * 0.64
        };

        raffleSpinning = true;
        broadcastRaffleSpin(payload, async (winner) => {
            try {
                await grantRafflePrizesToWinner(winner, prizesSnapshot);
            } finally {
                raffleSpinning = false;
            }
        }, StoreDatabase.broadcastRaffleData);
    }

    // ESTADO: Adicionar Item ao Inventário
    let isAddingItem = false;
    let addSearchQuery = "";
    let addAmount = 1;

    const rarityWeight = { "Comum": 1, "Raro": 2, "Lendário": 3, "Mítico": 4, "Universal": 5, "Multiversal": 6 };

    $: hasActiveFilters = Boolean(searchQuery.trim() || selectedFilterTag !== "Todos" || selectedFilterRarity !== "Todas" || selectedFilterStatus !== "all" || sortOption !== "newest");

    function clearAdminFilters() {
        searchQuery = "";
        selectedFilterTag = "Todos";
        selectedFilterRarity = "Todas";
        selectedFilterStatus = "all";
        sortOption = "newest";
    }

    let adminVisibleLimit = 40;
    $: if (searchQuery !== undefined || selectedFilterTag || selectedFilterRarity || selectedFilterStatus || sortOption || activeSection) {
        adminVisibleLimit = 40;
    }
    $: currentSectionItems = activeSection === 'thematic'
        ? filteredArchive.filter(i => i.system?.isThematic)
        : (activeSection === 'archive' ? filteredArchive : filteredStore);
    $: pagedSectionItems = currentSectionItems.slice(0, adminVisibleLimit);
    $: filteredArchive = processList(archiveItems, searchQuery, selectedFilterTag, selectedFilterRarity, selectedFilterStatus, sortOption, storeItems, showcaseData);
    $: filteredStore = processList(storeItems, searchQuery, selectedFilterTag, selectedFilterRarity, selectedFilterStatus, sortOption, storeItems, showcaseData);

    $: filteredShowcaseCandidates = [...archiveItems].reverse().filter(i => {
        if (!i) return false;
        const matchTag = showcaseTagFilter === "Todos" || i.systemTag === showcaseTagFilter;
        const q = showcaseSearch.trim().toLowerCase();
        const matchQ = !q || (i.name || "").toLowerCase().includes(q) || (i.rarity || "").toLowerCase().includes(q) || (i.systemTag || "").toLowerCase().includes(q);
        return matchTag && matchQ;
    });
    
    $: filteredAddItems = archiveItems.filter(i => i.name.toLowerCase().includes(addSearchQuery.toLowerCase()));
    $: filteredPlayerList = playerList.filter(p => {
        const q = playerSearchQuery.trim().toLowerCase();
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || (p.charName && p.charName.toLowerCase().includes(q));
    });

    function processList(list, query, tag, rarity, statusFilter, sortType, activeStoreList, scData) {
        let indexed = (list || []).map((item, idx) => ({ item, idx }));
        const storeIds = new Set((activeStoreList || []).map(s => s.id));
        const showcaseId = scData?.item?.id || null;

        const q = (query || "").trim().toLowerCase();
        if (q) {
            indexed = indexed.filter(({ item }) =>
                (item.name || "").toLowerCase().includes(q) ||
                (item.systemTag || "").toLowerCase().includes(q) ||
                (item.rarity || "").toLowerCase().includes(q)
            );
        }

        if (tag !== "Todos") {
            indexed = indexed.filter(({ item }) => item.systemTag === tag);
        }

        if (rarity !== "Todas") {
            indexed = indexed.filter(({ item }) => item.rarity === rarity);
        }

        if (statusFilter && statusFilter !== "all") {
            indexed = indexed.filter(({ item }) => {
                const sys = item.system || {};
                switch (statusFilter) {
                    case "in_rotation": return Boolean(sys.inExclusiveRotation);
                    case "out_rotation": return !sys.inExclusiveRotation;
                    case "in_store": return storeIds.has(item.id);
                    case "offline": return !storeIds.has(item.id);
                    case "thematic_all": return Boolean(sys.isThematic);
                    case "thematic_active": return Boolean(sys.isThematic) && sys.thematicStatus === "active";
                    case "thematic_preview": return Boolean(sys.isThematic) && sys.thematicStatus !== "active";
                    case "out_of_stock": return sys.stock === 0;
                    case "in_showcase": return Boolean(showcaseId && item.id === showcaseId);
                    default: return true;
                }
            });
        }

        indexed.sort((a, b) => {
            const ia = a.item, ib = b.item;
            if (sortType === 'newest') {
                const ta = Number(ia.createdAt) || 0;
                const tb = Number(ib.createdAt) || 0;
                if (ta !== tb) return tb - ta;
                return b.idx - a.idx;
            }
            if (sortType === 'oldest') {
                const ta = Number(ia.createdAt) || 0;
                const tb = Number(ib.createdAt) || 0;
                if (ta !== tb) return ta - tb;
                return a.idx - b.idx;
            }
            if (sortType === 'nameAZ') return (ia.name || "").localeCompare(ib.name || "");
            if (sortType === 'nameZA') return (ib.name || "").localeCompare(ia.name || "");
            if (sortType === 'rarityDesc') return (rarityWeight[ib.rarity] || 0) - (rarityWeight[ia.rarity] || 0);
            if (sortType === 'rarityAsc') return (rarityWeight[ia.rarity] || 0) - (rarityWeight[ib.rarity] || 0);
            if (sortType === 'priceDesc') return (Number(ib.price) || 0) - (Number(ia.price) || 0);
            if (sortType === 'priceAsc') return (Number(ia.price) || 0) - (Number(ib.price) || 0);
            return b.idx - a.idx;
        });

        return indexed.map(x => x.item);
    }

    onMount(() => { refreshAllData(); });

function refreshAllData() {
        archiveItems = StoreDatabase.getArchive();
        thematicSettings = StoreDatabase.getThematicSettings();
        showcaseData = StoreDatabase.getShowcaseData();
        playerList = game.users.filter(u => !u.isGM).map(u => {
            const data = u.getFlag("multiversus-rpg", "playerData") || { coins: 0, items: [] };
            if (transactionValues[u.id] === undefined) transactionValues[u.id] = 0;
            return { id: u.id, name: u.name, charName: u.character?.name || "", color: u.color, coins: data.coins, inventory: data.items || [] };
        });

        // Se estiver inspecionando alguém, atualiza os dados dele em tempo real
        if (inspectedPlayer) {
            const fresh = playerList.find(p => p.id === inspectedPlayer.id);
            if (fresh) inspectedPlayer = fresh;
        }
    }

    // --- GERADOR DE TEMPLATE GAMA ---
    function generateHTML(desc, warn, serial, itemName, itemRarity, itemTag) {
        const safeText = (t) => t ? t.toString() : "";
        const formatText = (t) => t ? t.replace(/\*(.*?)\*/g, '<strong style="color: #fff; text-shadow: 0 0 5px #00ff41;">$1</strong>').replace(/\n/g, '<br>') : "";

        return `
<div class="gama-window-container">
    <div class="gama-window-header">
        <div class="window-controls"><span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span></div>
        <div class="window-title">TERMINAL_GAMA // ${safeText(itemTag).toUpperCase()}</div>
    </div>
    <div class="gama-window-layout">
        <aside class="gama-window-sidebar">
            <div class="sidebar-section"><small>STATUS</small><div class="status-box">ONLINE</div></div>
            <div class="sidebar-section"><small>NÍVEL</small><div class="rarity-text">${safeText(itemRarity).toUpperCase()}</div></div>
            <div class="sidebar-section"><small>LOTE/TAG</small><p>${safeText(serial)}</p></div>
            <div class="sidebar-footer"><div class="pulse-icon"></div><span>CONEXÃO</span></div>
        </aside>
        <main class="gama-window-main">
            <div class="scanlines"></div>
            <h2 class="power-title">${safeText(itemName).toUpperCase() || 'NOME DO ARQUIVO'}</h2>
            <div class="text-content">
                <p>${formatText(desc)}</p>
                ${warn ? `<p class="warning-text">[AVISO]: ${formatText(warn)}</p>` : ''}
            </div>
        </main>
    </div>
</div>
<style>
@import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@300;500&display=swap');
.gama-window-container { width: 100%; height: 100%; background: #0d0208; border: 1px solid #00ff41; display: flex; flex-direction: column; overflow: hidden; font-family: 'Fira Code', monospace; box-shadow: 0 0 30px rgba(0, 255, 65, 0.2); }
.gama-window-header { background: #003b00; padding: 8px 15px; display: flex; align-items: center; border-bottom: 1px solid #00ff41; }
.window-controls { display: flex; gap: 6px; margin-right: 20px; }
.dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.red { background: #ff5f56; } .yellow { background: #ffbd2e; } .green { background: #27c93f; }
.window-title { color: #00ff41; font-size: 0.7rem; letter-spacing: 1px; font-weight: bold; }
.gama-window-layout { display: flex; flex: 1; overflow: hidden; }
.gama-window-sidebar { width: 140px; background: rgba(0, 20, 0, 0.5); border-right: 1px solid #003b00; padding: 15px 10px; display: flex; flex-direction: column; gap: 15px; }
.sidebar-section small { color: #008f11; font-size: 0.6rem; display: block; margin-bottom: 4px; }
.status-box { background: #00ff41; color: #000; font-size: 0.7rem; font-weight: bold; padding: 2px; text-align: center; border-radius: 2px; }
.rarity-text { color: #ff003c; text-shadow: 0 0 5px #ff003c; font-size: 0.8rem; font-weight: bold; }
.gama-window-sidebar p { margin: 0; font-size: 0.75rem; color: #fff; }
.sidebar-footer { margin-top: auto; display: flex; align-items: center; gap: 5px; font-size: 0.6rem; color: #008f11; }
.pulse-icon { width: 6px; height: 6px; background: #00ff41; border-radius: 50%; box-shadow: 0 0 5px #00ff41; animation: pulse 1s infinite; }
.gama-window-main { flex: 1; padding: 20px; overflow-y: auto; position: relative; }
.power-title { color: #fff; font-size: 1.4rem; margin-top: 0; border-bottom: 1px dotted #00ff41; padding-bottom: 10px; text-shadow: 0 0 10px #00ff41; }
.text-content { color: #00ff41; font-size: 0.9rem; line-height: 1.4; }
.warning-text { color: #00fbff; font-size: 0.8rem; margin-top: 15px; border-left: 2px solid #00fbff; padding-left: 10px; }
.scanlines { position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.1) 50%); background-size: 100% 4px; pointer-events: none; z-index: 10; }
@keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.3; } 100% { opacity: 1; } }
.gama-window-main::-webkit-scrollbar { width: 4px; }
.gama-window-main::-webkit-scrollbar-track { background: #0d0208; }
.gama-window-main::-webkit-scrollbar-thumb { background: #003b00; border-radius: 10px; }
.gama-window-main::-webkit-scrollbar-thumb:hover { background: #00ff41; }
</style>`;
    }

    // --- CÁLCULOS VISUAIS ---
    $: suggPB = (() => {
        const isLowRarity = draft.rarity === 'Raro' || draft.rarity === 'Comum';
        if (draft.systemTag === 'Memórias' || ((draft.systemTag === 'Talentos Principais' || draft.systemTag === 'Talentos Secundários') && isLowRarity)) {
            return 4;
        }
        if (draft.systemTag === 'Habilidades Especiais' && isLowRarity) {
            return 1;
        }
        let base = 0;
        if (PB_RULES[draft.systemTag]) base = PB_RULES[draft.systemTag][draft.rarity] || 0;
        if (draft.systemTag === 'Habilidades Especiais') base += 2;
        return base;
    })();
    $: suggXP = (() => {
        const isLowRarity = draft.rarity === 'Raro' || draft.rarity === 'Comum';
        if (draft.systemTag === 'Memórias' || ((draft.systemTag === 'Talentos Principais' || draft.systemTag === 'Talentos Secundários') && isLowRarity)) {
            return 4;
        }
        if (draft.systemTag === 'Habilidades Especiais' && isLowRarity) {
            return 1;
        }
        return XP_RULES[draft.systemTag] ?? 0;
    })();
    $: suggPrice = (() => {
        if (draft.systemTag === "Temas") {
            const lvl = rarityWeight[draft.rarity] || 1;
            return 50 + ((lvl - 1) * 30);
        }
        if (draft.systemTag === "Habilidades Intrínsecas") {
            return (PB_RULES["Talentos Principais"][draft.rarity] || 0) * 100;
        }
        return suggPB * 100;
    })();

    // PREVIEW
    $: previewHTML = isManualMode ? draft.system.description : generateHTML(simpleDesc, simpleWarn, serialBase, draft.name, draft.rarity, draft.systemTag);

    // --- AÇÕES ---
    async function saveItem() {
        try {
            let itemToSave = JSON.parse(JSON.stringify(draft));
            if (!itemToSave.id) itemToSave.id = foundry.utils.randomID();
            if (!itemToSave.createdAt) itemToSave.createdAt = Date.now();
            if (!itemToSave.name) itemToSave.name = "NOVO ITEM";
            
            // Sugestões automáticas se 0
            if (itemToSave.system.costPerDie === 0) itemToSave.system.costPerDie = suggPB;
            if (itemToSave.system.xpCost === 0) itemToSave.system.xpCost = suggXP;
            if (itemToSave.price === 0) itemToSave.price = suggPrice;
            if (itemToSave.systemTag === "Temas") {
                itemToSave.system.inExclusiveRotation = false;
            }

            const normRes = normalizeStoreItem(itemToSave);

            if (isManualMode) {
                itemToSave.system.isManual = true; 
            } else {
                itemToSave.system.description = generateHTML(simpleDesc, simpleWarn, serialBase, itemToSave.name, itemToSave.rarity, itemToSave.systemTag);
                itemToSave.system.rawDesc = simpleDesc;
                itemToSave.system.rawWarn = simpleWarn;
                itemToSave.system.serialBase = serialBase;
                itemToSave.system.isManual = false;
            }

            // --- NOVO: Marca a data exata que o item virou Temático ---
            if (itemToSave.system.isThematic && !itemToSave.system.thematicDate) {
                itemToSave.system.thematicDate = Date.now();
            }

            await StoreDatabase.createItem(itemToSave);
            if (showcaseData?.item?.id === itemToSave.id) {
                await StoreDatabase.setShowcaseItem(itemToSave);
            }
            if (normRes.changed && itemToSave.systemTag === "Memórias") {
                ui.notifications.info(`Item salvo e classificado automaticamente como Memória (4 PB / 4 XP)!`);
            } else {
                ui.notifications.info(`Item salvo com sucesso!`);
            }
            resetForm();
            refreshAllData();
            dispatch('refresh');

        } catch (e) {
            console.error("Erro StoreAdmin:", e);
            ui.notifications.error("Erro no salvamento.");
        }
    }

    function resetForm() {
        draft = JSON.parse(JSON.stringify(emptyItem));
        simpleDesc = ""; simpleWarn = ""; serialBase = "V2-00";
        isManualMode = false;
    }

    function editItem(item) {
        draft = JSON.parse(JSON.stringify(item));
        if (draft.system.isManual) {
            isManualMode = true;
        } else {
            isManualMode = false;
            simpleDesc = draft.system.rawDesc || "";
            simpleWarn = draft.system.rawWarn || "";
            serialBase = draft.system.serialBase || "V2-00";
        }
        activeSection = 'create';
    }

    async function deleteItem(id) { await StoreDatabase.deleteFromStore(id); dispatch('refresh'); }
    async function deletePermanent(id) {
        await StoreDatabase.deleteFromArchive(id);
        if (showcaseData?.item?.id === id) {
            await StoreDatabase.clearShowcaseItem();
        }
        refreshAllData();
        dispatch('refresh');
    }
    async function toggleStore(item) { await StoreDatabase.toggleStoreListing(item); dispatch('refresh'); }

    async function launchShowcaseItem(item) {
        if (!item) return;
        const replacing = Boolean(showcaseData?.item && showcaseData.item.id !== item.id);
        await StoreDatabase.setShowcaseItem(item);
        showShowcasePicker = false;
        refreshAllData();
        dispatch('refresh');
        ui.notifications.info(replacing
            ? `📢 Exibição substituída por [${item.name}]!`
            : `📢 [${item.name}] lançado em Exibição ao vivo para todos os jogadores!`
        );
    }

    async function clearShowcase() {
        await StoreDatabase.clearShowcaseItem();
        refreshAllData();
        dispatch('refresh');
        ui.notifications.info("Exibição ao vivo encerrada.");
    }

    async function toggleShowcaseFromRow(item) {
        if (showcaseData?.item?.id === item.id) {
            await clearShowcase();
        } else {
            await launchShowcaseItem(item);
        }
    }

    async function toggleExclusive(item) {
        if (!item.system) item.system = {};
        item.system.inExclusiveRotation = !item.system.inExclusiveRotation;
        await StoreDatabase.createItem(item); // Update
        refreshAllData();
        dispatch('refresh');
    }

    async function toggleThematicItem(item) {
        let updated = JSON.parse(JSON.stringify(item));
        if (!updated.system) updated.system = {};
        updated.system.isThematic = !updated.system.isThematic;
        if (updated.system.isThematic) {
            if (!updated.system.thematicStatus) updated.system.thematicStatus = 'preview';
            if (!updated.system.thematicDate) updated.system.thematicDate = Date.now();
        }
        await StoreDatabase.createItem(updated);
        refreshAllData();
        dispatch('refresh');
    }

    async function toggleThematicStatus(item) {
        let updated = JSON.parse(JSON.stringify(item));
        if (!updated.system) updated.system = {};
        updated.system.isThematic = true;
        updated.system.thematicStatus = updated.system.thematicStatus === 'active' ? 'preview' : 'active';
        if (updated.system.thematicStatus === 'active' && !updated.system.thematicDate) {
            updated.system.thematicDate = Date.now();
        }
        await StoreDatabase.createItem(updated);
        refreshAllData();
        dispatch('refresh');
    }
    
    // --- GESTÃO DE JOGADORES ---
    async function modifyCoins(userId, mode) {
        const amount = transactionValues[userId];
        if (!amount || amount <= 0) return;
        await StoreDatabase.adminModifyCoins(userId, amount, mode);
        transactionValues[userId] = 0;
        setTimeout(refreshAllData, 200);
    }

    async function rerollStore(userId) {
        if (!userId) return;
        await StoreDatabase.generateExclusiveStore(userId, true);
        ui.notifications.info("Loja exclusiva re-rolada com sucesso para o jogador!");
    }

    async function removeItemFromPlayer(uniqueId) {
        if (!inspectedPlayer) return;
        let userData = StoreDatabase.getPlayerData(inspectedPlayer.id);
        userData.items = userData.items.filter(i => i.uniqueId !== uniqueId);
        
        const user = game.users.get(inspectedPlayer.id);
        await user.setFlag("multiversus-rpg", "playerData", userData);
        
        ui.notifications.info("Item removido do jogador.");
        refreshAllData(); // Recarrega para atualizar a tela
    }

    function openInspector(player) {
        inspectedPlayer = player;
    }

    async function grantItemToPlayer(item) {
        if (!inspectedPlayer) return;
        let userData = StoreDatabase.getPlayerData(inspectedPlayer.id);
        
        for(let i=0; i<addAmount; i++) {
            let grantedItem = JSON.parse(JSON.stringify(item));
            grantedItem.uniqueId = foundry.utils.randomID();
            grantedItem.active = false;
            grantedItem.isPassItem = false;
            if(!userData.items) userData.items = [];
            userData.items.push(grantedItem);
        }
        
        const user = game.users.get(inspectedPlayer.id);
        await user.setFlag("multiversus-rpg", "playerData", userData);
        
        ui.notifications.info(`${addAmount}x ${item.name} adicionado(s) ao inventário.`);
        refreshAllData();
        isAddingItem = false;
        addAmount = 1;
    }

    async function launchThematicDrop() {
        if (!thematicDateInput) return ui.notifications.warn("Defina a data e hora de encerramento primeiro!");
        const closeDateMs = new Date(thematicDateInput).getTime();
        
        if (closeDateMs <= Date.now()) return ui.notifications.warn("A data de encerramento deve ser no futuro.");

        const count = await StoreDatabase.launchThematicStore(closeDateMs);
        ui.notifications.info(`DROP INICIADO! ${count} itens saíram do Preview para Lançamento.`);
        refreshAllData();
    }

    async function stopThematicDrop() {
        await StoreDatabase.updateThematicSettings({ isActive: false, closeDate: null });
        ui.notifications.info("Drop Temático encerrado manualmente.");
        refreshAllData();
    }

    async function saveQuickEdit() {
        if (quickEditItem) {
            await StoreDatabase.createItem(quickEditItem);
            quickEditItem = null;
            ui.notifications.info("Estoque/Limites atualizados!");
            refreshAllData();
        }
    }
</script>

<div class="admin-panel" in:fade>
{#if previewShowcaseItem}
    <ItemWindow item={previewShowcaseItem} mode="showcase" isGM={true} themeColor="#ffcc00" on:close={() => previewShowcaseItem = null} />
{/if}
{#if isAddingItem}
    <div class="modal-backdrop" style="position:fixed; inset:0; background:rgba(0,0,0,0.8); z-index:9999; display:flex; align-items:center; justify-content:center;" on:click|self={() => isAddingItem = false}>
        <div class="quick-edit-box" style="background:#111; border:2px solid #00ff41; padding:20px; width:400px; max-height: 80vh; border-radius:8px; display: flex; flex-direction: column; gap: 10px;">
            <h3 style="color:#00ff41; margin-top:0;">INJETAR ITEM NO INVENTÁRIO</h3>
            
            <div style="display: flex; gap: 10px; align-items: center;">
                <input type="text" bind:value={addSearchQuery} placeholder="Buscar item do banco..." style="flex: 1;">
                <input type="number" bind:value={addAmount} min="1" style="width: 60px;" title="Quantidade">
            </div>

            <div class="inv-list" style="max-height: 400px; overflow-y: auto; margin-top: 10px;">
                {#each filteredAddItems as item}
                    <div class="inv-row-item" style="cursor: pointer;" on:click={() => grantItemToPlayer(item)}>
                        <img src={item.img} class="item-thumb" loading="lazy" />
                        <div class="item-det">
                            <span class="i-name">{item.name}</span>
                            <span class="i-meta">{item.systemTag} • {item.rarity}</span>
                        </div>
                        <i class="fas fa-plus-circle" style="color:#00ff41;"></i>
                    </div>
                {/each}
                {#if filteredAddItems.length === 0}
                    <div class="empty-inv">Nenhum item encontrado.</div>
                {/if}
            </div>

            <button style="background:#333; color:#fff; border:none; cursor:pointer; padding: 10px; width: 100%; margin-top: 10px;" on:click={() => isAddingItem = false}>FECHAR</button>
        </div>
    </div>
{/if}
{#if quickEditItem}
        <div class="modal-backdrop" style="position:fixed; inset:0; background:rgba(0,0,0,0.8); z-index:9999; display:flex; align-items:center; justify-content:center;" on:click|self={() => quickEditItem = null}>
            <div class="quick-edit-box" style="background:#111; border:2px solid #00ff41; padding:20px; width:300px; border-radius:8px;">
                <h3 style="color:#00ff41; margin-top:0;">EDITAR: {quickEditItem.name}</h3>
                <div class="field" style="margin-bottom:10px;"><label>PREÇO (NX)</label><input type="number" bind:value={quickEditItem.price}></div>
                <div class="field" style="margin-bottom:20px;"><label>ESTOQUE GLOBAL (-1 = Infinito)</label><input type="number" bind:value={quickEditItem.system.stock}></div>
                <div style="display:flex; gap:10px;">
                    <button class="save-btn" style="flex:1; margin:0; padding:10px;" on:click={saveQuickEdit}>SALVAR</button>
                    <button style="flex:1; background:#333; color:#fff; border:none; cursor:pointer;" on:click={() => quickEditItem = null}>CANCELAR</button>
                </div>
            </div>
        </div>
    {/if}
<nav class="admin-nav">
        <button class:active={activeSection === 'create'} on:click={() => { activeSection = 'create'; }}><i class="fas fa-hammer"></i> CRIAR</button>
        <button class:active={activeSection === 'manage'} on:click={() => { activeSection = 'manage'; searchQuery = ''; selectedFilterTag = 'Todos'; }}><i class="fas fa-list"></i> LOJA ATIVA</button>
        <button class:active={activeSection === 'thematic'} on:click={() => { activeSection = 'thematic'; refreshAllData(); }}><i class="fas fa-fire"></i> DROP TEMÁTICO</button>
        <button class:active={activeSection === 'archive'} on:click={() => { activeSection = 'archive'; refreshAllData(); searchQuery = ''; selectedFilterTag = 'Todos'; }}><i class="fas fa-database"></i> DB GERAL</button>
        <button class:active={activeSection === 'raffle'} on:click={() => { activeSection = 'raffle'; refreshAllData(); }}><i class="fas fa-dharmachakra"></i> SORTEIO</button>
        <button class:active={activeSection === 'players'} on:click={() => { activeSection = 'players'; refreshAllData(); }}><i class="fas fa-users"></i> JOGADORES</button>
    </nav>
    {#if activeSection === 'create'}
        <div class="create-form">
            <div class="col">
                <h3>DADOS TÉCNICOS</h3>
                <div class="field"><label>NOME</label> <input type="text" bind:value={draft.name} placeholder="Ex: Espada Laser" /></div>
                <div class="row">
                    <div class="field"><label>TIPO</label> <select bind:value={draft.systemTag}>{#each TAGS as t} <option value={t}>{t}</option> {/each}</select></div>
                    <div class="field"><label>RARIDADE</label> <select bind:value={draft.rarity}>{#each RARITIES as r} <option value={r}>{r}</option> {/each}</select></div>
                </div>
                {#if draft.systemTag === "Temas"}
                    <div class="field">
                        <label style="color:#38bdf8;">TEMA DE FICHA VINCULADO (DESBLOQUEIO NO ESTOQUE)</label>
                        <select bind:value={draft.system.themeKey}>
                            <option value="">-- Detectar pelo Nome do Item --</option>
                            {#each availableSheetThemes as st}
                                <option value={st.key}>{st.label} ({st.key})</option>
                            {/each}
                        </select>
                    </div>
                {/if}
                <div class="field"><label>TAG DE SÉRIE (BASE)</label> <input type="text" bind:value={serialBase} placeholder="Ex: MVB-01" style="color: #00ff41;" disabled={isManualMode} /></div>
                <div class="field"><label>IMAGEM (URL)</label> <input type="text" bind:value={draft.img} /></div>
                <div class="preview-card-box">
                    <span class="preview-label">CARD PREVIEW</span>
                    <StoreCard item={{...draft, price: (draft.price || suggPrice)}} />
                </div>
            </div>
            <div class="col grow">
                <h3>ECONOMIA & MECÂNICA</h3>
                <div class="row">
                    <div class="field"><label>CUSTO PB (Auto: {suggPB})</label> <input type="number" bind:value={draft.system.costPerDie} /></div>
                    <div class="field"><label>CUSTO XP (Auto: {suggXP})</label> <input type="number" bind:value={draft.system.xpCost} /></div>
                    <div class="field"><label>PREÇO (Auto: {suggPrice})</label> <input type="number" bind:value={draft.price} style="color:#ffcc00" /></div>
                    <div class="row">
                    <div class="field">
                        <label>ITEM TEMÁTICO?</label>
                        <select bind:value={draft.system.isThematic}>
                            <option value={false}>NÃO (Loja Normal)</option>
                            <option value={true}>SIM (Thematic Drop)</option>
                        </select>
                    </div>
                    {#if draft.system.isThematic}
                        <div class="field">
                            <label>STATUS TEMÁTICO</label>
                            <select bind:value={draft.system.thematicStatus}>
                                <option value="preview">PREVIEW (Visor Apenas)</option>
                                <option value="active">LANÇAMENTO (Comprável)</option>
                            </select>
                        </div>
                    {/if}
                </div>
                    <div class="field"><label>ESTOQUE (-1 = Infinito)</label> <input type="number" bind:value={draft.system.stock} placeholder="-1" /></div>
                </div>
                <div class="desc-header">
                    <h3>EDITOR DE DOCUMENTO</h3>
                    <button class="mode-btn" class:active={isManualMode} on:click={() => isManualMode = !isManualMode}>
                        {isManualMode ? "MODO HTML PURO (ATIVADO)" : "MODO TEMPLATE GAMA"}
                    </button>
                </div>
                <div class="editor-area">
                    {#if !isManualMode}
                        <div class="field grow">
                            <label>DESCRIÇÃO (Use *palavra* para negrito)</label>
                            <textarea class="input-desc" bind:value={simpleDesc} placeholder="Descreva o poder aqui..."></textarea>
                        </div>
                        <div class="field">
                            <label>AVISOS / FALHAS (Opcional)</label>
                            <textarea class="input-warn" bind:value={simpleWarn} placeholder="Ex: Requer 1 de Willpower para ativar."></textarea>
                        </div>
                    {:else}
                        <div class="field grow">
                            <label>CÓDIGO HTML COMPLETO</label>
                            <textarea class="input-raw" bind:value={draft.system.description} placeholder="Cole seu HTML/CSS aqui..."></textarea>
                        </div>
                    {/if}
                </div>
                <div class="html-preview-box">
                    <label>PREVIEW DO DOCUMENTO FINAL:</label>
                    <div class="render-window">{@html previewHTML}</div>
                </div>
                <button class="save-btn" on:click={saveItem}><i class="fas fa-save"></i> COMPILAR & SALVAR</button>
            </div>
        </div>

{:else if activeSection === 'manage' || activeSection === 'archive' || activeSection === 'thematic'}
        <div class="archive-view">
            
            {#if activeSection === 'thematic'}
                <div class="thematic-dashboard" style="background: rgba(255, 51, 51, 0.1); border: 1px solid #ff3333; padding: 20px; border-radius: 8px; margin-bottom: 14px; flex-shrink: 0;">
                    <h2 style="color: #ff3333; margin-top: 0;"><i class="fas fa-fire"></i> CENTRAL DO DROP TEMÁTICO</h2>
                    <p style="font-size: 12px; color: #ccc;">Itens em Preview não podem ser comprados. Defina o cronômetro abaixo e lance todos de uma vez!</p>
                    
                    <div style="display: flex; gap: 15px; align-items: flex-end; margin-top: 15px;">
                        <div class="field" style="flex: 1;">
                            <label style="color: #ff3333;">ENCERRAR DROP EM:</label>
                            <input type="datetime-local" bind:value={thematicDateInput} style="border-color: #ff3333;">
                        </div>
                        {#if thematicSettings.isActive}
                            <button class="save-btn" style="background: #ff3333; color: #fff; margin: 0; flex: 1;" on:click={stopThematicDrop}>
                                <i class="fas fa-stop-circle"></i> FORÇAR ENCERRAMENTO
                            </button>
                        {:else}
                            <button class="save-btn" style="background: #ffcc00; margin: 0; flex: 1;" on:click={launchThematicDrop}>
                                <i class="fas fa-rocket"></i> LANÇAR DROP AGORA
                            </button>
                        {/if}
                    </div>
                </div>

                <!-- PALCO DE EXIBIÇÃO AO VIVO (LEILÃO / VITRINE) -->
                <div class="showcase-admin-panel">
                    <div class="showcase-admin-head">
                        <div>
                            <h3><i class="fas fa-bullhorn"></i> EXIBIÇÃO AO VIVO (VITRINE / LEILÃO)</h3>
                            <p>Lance 1 item por vez para exibição pública. Todos os jogadores que clicarem em <b>EXIBIÇÃO</b> no Drop Temático verão este item.</p>
                        </div>
                        <button type="button" class="sc-btn pick" on:click={() => showShowcasePicker = !showShowcasePicker}>
                            <i class="fas {showShowcasePicker ? 'fa-chevron-up' : 'fa-exchange-alt'}"></i>
                            {showcaseData?.item ? 'SUBSTITUIR ITEM' : 'ESCOLHER ITEM'}
                        </button>
                    </div>

                    {#if showcaseData?.item}
                        <div class="showcase-active-card">
                            <img src={showcaseData.item.img} alt={showcaseData.item.name} />
                            <div class="sc-active-info">
                                <span class="sc-live-badge"><i class="fas fa-circle"></i> AO VIVO PARA TODOS OS JOGADORES</span>
                                <strong>{showcaseData.item.name}</strong>
                                <div class="sc-meta-line">
                                    <span>{showcaseData.item.systemTag || 'Item'}</span>
                                    <span>•</span>
                                    <span>{showcaseData.item.rarity || 'Comum'}</span>
                                    <span>•</span>
                                    <span style="color:#ffcc00;">{showcaseData.item.price || 0} NX</span>
                                </div>
                            </div>
                            <div class="sc-active-actions">
                                <button type="button" class="sc-btn view" on:click={() => previewShowcaseItem = JSON.parse(JSON.stringify(showcaseData.item))}>
                                    <i class="fas fa-eye"></i> VER COMO JOGADOR
                                </button>
                                <button type="button" class="sc-btn remove" on:click={clearShowcase}>
                                    <i class="fas fa-times-circle"></i> REMOVER
                                </button>
                            </div>
                        </div>
                    {:else}
                        <div class="showcase-empty-bar">
                            <i class="fas fa-tv"></i> Nenhum item em exibição no momento. Clique em <b>ESCOLHER ITEM</b> acima ou no botão <b>EXIBIR</b> de qualquer item no DB Geral.
                        </div>
                    {/if}

                    {#if showShowcasePicker}
                        <div class="showcase-picker-box" transition:slide={{ duration: 150 }}>
                            <div class="sc-picker-filters">
                                <input type="text" bind:value={showcaseSearch} placeholder="Buscar item do DB Geral para exibir..." />
                                <select bind:value={showcaseTagFilter}>
                                    <option value="Todos">Todas as Categorias</option>
                                    {#each TAGS as t}<option value={t}>{t}</option>{/each}
                                </select>
                            </div>
                            <div class="sc-picker-list custom-scroll">
                                {#each filteredShowcaseCandidates as cand (cand.id)}
                                    {@const isLive = showcaseData?.item?.id === cand.id}
                                    <div class="sc-cand-row" class:is-live={isLive}>
                                        <img src={cand.img} alt={cand.name} loading="lazy" />
                                        <div class="sc-cand-meta">
                                            <strong>{cand.name}</strong>
                                            <small>{cand.systemTag} • {cand.rarity} • {cand.price || 0} NX</small>
                                        </div>
                                        <button type="button" class="sc-btn {isLive ? 'remove' : 'launch'}" on:click={() => isLive ? clearShowcase() : launchShowcaseItem(cand)}>
                                            <i class="fas {isLive ? 'fa-stop' : 'fa-bullhorn'}"></i>
                                            {isLive ? 'REMOVER' : (showcaseData?.item ? 'SUBSTITUIR' : 'EXIBIR')}
                                        </button>
                                    </div>
                                {/each}
                                {#if filteredShowcaseCandidates.length === 0}
                                    <div class="sc-empty-cand">Nenhum item encontrado.</div>
                                {/if}
                            </div>
                        </div>
                    {/if}
                </div>
            {/if}

            <div class="filter-bar">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" bind:value={searchQuery} placeholder="Buscar por nome, categoria ou raridade...">
                    {#if searchQuery}
                        <button type="button" class="clear-search-mini" on:click={() => searchQuery = ""} title="Limpar busca">✕</button>
                    {/if}
                </div>
                <select bind:value={selectedFilterTag} class="filter-select" title="Filtrar por Categoria">
                    <option value="Todos">📁 Todas as Categorias</option>
                    {#each TAGS as t} <option value={t}>{t}</option> {/each}
                </select>
                <select bind:value={selectedFilterRarity} class="filter-select" title="Filtrar por Raridade">
                    <option value="Todas">💎 Todas as Raridades</option>
                    {#each RARITIES as r} <option value={r}>{r}</option> {/each}
                </select>
                <select bind:value={selectedFilterStatus} class="filter-select" title="Filtrar por Status / Rotação">
                    <option value="all">⚙️ Todos os Status</option>
                    <option value="in_rotation">⭐ Na Rotação Exclusiva</option>
                    <option value="out_rotation">☆ Fora da Rotação</option>
                    <option value="in_store">🛒 Vendendo na Loja</option>
                    <option value="offline">⏸️ Offline (Fora da Loja)</option>
                    <option value="thematic_all">🔥 Apenas Temáticos</option>
                    <option value="thematic_active">🚀 Temático: Lançamento</option>
                    <option value="thematic_preview">👁️ Temático: Preview</option>
                    <option value="out_of_stock">🚫 Esgotados (Estoque 0)</option>
                    <option value="in_showcase">📢 Em Exibição Agora</option>
                </select>
                <select bind:value={sortOption} class="filter-select" title="Ordenar Resultados">
                    <option value="newest">🕒 Mais Recentes Primeiro</option>
                    <option value="oldest">🕒 Mais Antigos Primeiro</option>
                    <option value="nameAZ">🔤 Nome (A → Z)</option>
                    <option value="nameZA">🔤 Nome (Z → A)</option>
                    <option value="rarityDesc">⭐ Maior Raridade</option>
                    <option value="rarityAsc">⭐ Menor Raridade</option>
                    <option value="priceDesc">💰 Maior Preço</option>
                    <option value="priceAsc">💰 Menor Preço</option>
                </select>
                {#if hasActiveFilters}
                    <button type="button" class="clear-filters-btn" on:click={clearAdminFilters} title="Resetar todos os filtros">
                        <i class="fas fa-undo"></i> LIMPAR
                    </button>
                {/if}
            </div>

            <div class="header-info">
                <span>TOTAL DE RESULTADOS: {
                    activeSection === 'thematic' ? filteredArchive.filter(i => i.system?.isThematic).length :
                    (activeSection === 'archive' ? filteredArchive.length : filteredStore.length)
                }</span>
            </div>

            <div class="items-list custom-scroll">
                {#each pagedSectionItems as item (item.id)}
                    {@const inStore = storeItems.some(s => s.id === item.id)}
                    <div class="db-row" class:is-store={inStore}>
                        <img src={item.img} alt="img" loading="lazy" />
                        <div class="info">
                            <span class="name">
                                {item.name} 
                                {#if item.system?.isThematic}
                                    <small style="color: #ff3333; border: 1px solid #ff3333; padding: 1px 4px; border-radius: 2px; margin-left: 5px;">
                                        {item.system.thematicStatus === 'preview' ? 'PREVIEW' : 'LANÇAMENTO'}
                                    </small>
                                {/if}
                                {#if showcaseData?.item?.id === item.id}
                                    <small style="background: #ffcc00; color: #000; font-weight: bold; padding: 1px 5px; border-radius: 2px; margin-left: 5px;">📢 EM EXIBIÇÃO</small>
                                {/if}
                                {#if item.system?.stock === 0}
                                    <small style="background: #ff3333; color: #000; padding: 1px 4px; border-radius: 2px; margin-left: 5px;">ESGOTADO</small>
                                {/if}
                            </span>
                            <div class="tags-row">
                                <span class="meta tag">
                                    {item.systemTag} 
                                    {#if !TAGS.includes(item.systemTag)}
                                        <i class="fas fa-exclamation-triangle" style="color:#ffcc00; margin-left:5px;" title="Categoria desatualizada. Edite e salve novamente."></i>
                                    {/if}
                                </span>
                                <span class="meta rarity {item.rarity.toLowerCase()}">{item.rarity}</span>
                            </div>
                        </div>
                        <div class="controls">
                            <button
                                class="toggle-btn showcase-row-btn"
                                class:is-live={showcaseData?.item?.id === item.id}
                                on:click={() => toggleShowcaseFromRow(item)}
                                title={showcaseData?.item?.id === item.id ? "Remover da Exibição ao Vivo" : "Lançar este item na Exibição ao Vivo do Drop Temático"}
                            >
                                <i class="fas fa-bullhorn"></i> {showcaseData?.item?.id === item.id ? "EXIBINDO" : "EXIBIR"}
                            </button>

                            <button class="icon-btn" style="color: #ffcc00;" on:click={() => quickEditItem = JSON.parse(JSON.stringify(item))} title="Estoque / Limites / Preço">
                                <i class="fas fa-ellipsis-v"></i>
                            </button>

                            {#if activeSection === 'archive' || activeSection === 'thematic'}
                                <button
                                    class="toggle-btn"
                                    style="width: auto; min-width: 96px; white-space: nowrap; border-color: {item.system?.isThematic ? '#ff3333' : '#555'}; background: {item.system?.isThematic ? 'rgba(255, 51, 51, 0.2)' : '#1a1a1a'}; color: {item.system?.isThematic ? '#ff5555' : '#888'};"
                                    on:click={() => toggleThematicItem(item)}
                                    title="Alternar Item Temático? (Sim / Não)"
                                >
                                    <i class="fas fa-fire"></i> {item.system?.isThematic ? "TEMÁTICO: SIM" : "TEMÁTICO: NÃO"}
                                </button>

                                {#if item.system?.isThematic}
                                    <button
                                        class="toggle-btn"
                                        style="width: auto; min-width: 96px; white-space: nowrap; border-color: {item.system?.thematicStatus === 'active' ? '#00ff41' : '#ffcc00'}; background: {item.system?.thematicStatus === 'active' ? 'rgba(0, 255, 65, 0.15)' : 'rgba(255, 204, 0, 0.15)'}; color: {item.system?.thematicStatus === 'active' ? '#00ff41' : '#ffcc00'};"
                                        on:click={() => toggleThematicStatus(item)}
                                        title="Alternar Status Temático (Preview / Lançamento)"
                                    >
                                        <i class="fas {item.system?.thematicStatus === 'active' ? 'fa-rocket' : 'fa-eye'}"></i>
                                        {item.system?.thematicStatus === 'active' ? "LANÇAMENTO" : "PREVIEW"}
                                    </button>
                                {/if}
                            {/if}
                            
                            <button class="toggle-btn {item.system?.inExclusiveRotation ? 'active' : ''}" style="width: auto; min-width: 90px; white-space: nowrap; margin-right: 5px; background: {item.system?.inExclusiveRotation ? '#00ff41' : '#333'}; color: {item.system?.inExclusiveRotation ? '#000' : '#fff'};" on:click={() => toggleExclusive(item)} title="Rotação Exclusiva">
                                <i class="fas fa-star"></i> {item.system?.inExclusiveRotation ? "NA ROTAÇÃO" : "FORA (ROT)"}
                            </button>
                            
                            <button class="toggle-btn" class:active={inStore} on:click={() => toggleStore(item)}>
                                {inStore ? "VENDENDO" : "OFFLINE"}
                            </button>

                            <button class="icon-btn" on:click={() => editItem(item)} title="Editar"><i class="fas fa-edit"></i></button>
                            
                            {#if activeSection === 'archive' || activeSection === 'thematic'}
                                <button class="icon-btn del" on:click={() => deletePermanent(item.id)} title="Deletar Permanentemente"><i class="fas fa-trash"></i></button>
                            {/if}
                        </div>
                    </div>
                {/each}
                
                {#if adminVisibleLimit < currentSectionItems.length}
                    <div style="display:flex;justify-content:center;padding:10px 0;">
                        <button type="button" class="sc-btn pick" on:click={() => adminVisibleLimit += 40}>
                            CARREGAR MAIS ({pagedSectionItems.length} / {currentSectionItems.length})
                        </button>
                    </div>
                {/if}
                
                {#if currentSectionItems.length === 0}
                    <div class="empty-state-msg">
                        <i class="fas fa-ghost"></i> Nenhum item encontrado com estes filtros.
                    </div>
                {/if}
            </div>
        </div>
    {:else if activeSection === 'players'}
        <div class="players-layout">
            <div class="players-sidebar">
                <div class="player-search-wrap">
                    <i class="fas fa-search"></i>
                    <input type="text" bind:value={playerSearchQuery} placeholder="Buscar jogador..." />
                    {#if playerSearchQuery}
                        <button class="clear-p-search" on:click={() => playerSearchQuery = ""} title="Limpar busca"><i class="fas fa-times"></i></button>
                    {/if}
                </div>
                <div class="players-list-scroll">
                    {#each filteredPlayerList as p (p.id)}
                        <div class="player-tab" class:active={inspectedPlayer?.id === p.id} on:click={() => openInspector(p)}>
                            <div class="tab-indicator" style="background: {p.color}"></div>
                            <div class="p-ident">
                                <span class="p-name">{p.name}</span>
                                {#if p.charName}
                                    <span class="p-char-sub">{p.charName}</span>
                                {/if}
                            </div>
                            <span class="p-coins">{p.coins} NX</span>
                        </div>
                    {/each}
                    {#if filteredPlayerList.length === 0}
                        <div class="empty-p-search">Nenhum jogador encontrado.</div>
                    {/if}
                </div>
            </div>

            <div class="inspection-panel">
                {#if inspectedPlayer}
                    <div class="insp-header">
                        <h2>{inspectedPlayer.name.toUpperCase()}</h2>
                        
                        <div class="coin-ops">
                            <span class="current-money">{inspectedPlayer.coins} NX</span>
                            <div class="transact-grp">
                                <input type="number" bind:value={transactionValues[inspectedPlayer.id]} placeholder="0" />
                                <button class="add" on:click={() => modifyCoins(inspectedPlayer.id, 'add')}>+</button>
                                <button class="sub" on:click={() => modifyCoins(inspectedPlayer.id, 'remove')}>-</button>
                            </div>
                            <button class="btn-reroll" on:click={() => rerollStore(inspectedPlayer.id)} title="Re-rolar Loja Exclusiva"><i class="fas fa-dice"></i></button>
                        </div>
                    </div>

                    <div class="insp-inventory">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                            <span class="sec-label" style="margin-bottom: 0;">INVENTÁRIO ({inspectedPlayer.inventory.length} ITENS)</span>
                            <button class="save-btn" style="margin: 0; padding: 5px 10px; font-size: 11px;" on:click={() => isAddingItem = true}>
                                <i class="fas fa-plus"></i> ADICIONAR ITEM
                            </button>
                        </div>
                        <div class="inv-list">
                            {#if inspectedPlayer.inventory.length === 0}
                                <div class="empty-inv">Nenhum item encontrado.</div>
                            {/if}
                            {#each inspectedPlayer.inventory as item}
<div class="inv-row-item" class:is-pass={item.isPassItem}>
    <img src={item.img} class="item-thumb" loading="lazy" />
    <div class="item-det">
        <span class="i-name">
            {item.name} 
            {#if item.isPassItem}<small style="color: #00fbff;">[RECOMPENSA_PASSE]</small>{/if}
        </span>
        <span class="i-meta">{item.systemTag} • {item.rarity}</span>
        {#if item.active} <span class="active-badge">ATIVO</span> {/if}
    </div>
    <button class="btn-trash" on:click={() => removeItemFromPlayer(item.uniqueId)} title="Remover do Jogador">
        <i class="fas fa-trash"></i>
    </button>
</div>
                            {/each}
                        </div>
                    </div>
                {:else}
                    <div class="no-select-msg">SELECIONE UM JOGADOR PARA GERENCIAR</div>
                {/if}
            </div>
        </div>
    {:else if activeSection === 'raffle'}
        <div class="raffle-layout">
            <div class="raffle-top-banner">
                <div>
                    <h2><i class="fas fa-dharmachakra"></i> CENTRAL DE SORTEIO AO VIVO</h2>
                    <p>Selecione o(s) prêmio(s), defina quantas entradas cada jogador possui na roleta e transmita o giro para todos. O prêmio entra automaticamente no Estoque do vencedor.</p>
                </div>
                <div class="raffle-stats-pills">
                    <span><i class="fas fa-gift"></i> Prêmios: <b>{raffleItems.length}</b></span>
                    <span><i class="fas fa-users"></i> Participantes: <b>{raffleActiveParticipants.length}</b></span>
                    <span><i class="fas fa-ticket-alt"></i> Entradas na Roleta: <b>{raffleTotalEntries}</b></span>
                </div>
            </div>

            {#if raffleLastWinner}
                <div class="raffle-last-win">
                    <span><i class="fas fa-trophy"></i> Último vencedor ({raffleLastWinner.at}): <b>{raffleLastWinner.name}</b> — {raffleLastWinner.prizes.join(', ')}</span>
                </div>
            {/if}

            <div class="raffle-columns">
                <!-- COLUNA 1: PRÊMIOS DO SORTEIO -->
                <div class="raffle-col">
                    <div class="rf-col-head">
                        <span><i class="fas fa-gift"></i> ITENS A SORTEAR ({raffleItems.length})</span>
                        {#if raffleItems.length > 0}
                            <button type="button" class="rf-mini-btn danger" on:click={() => raffleItems = []}>Limpar</button>
                        {/if}
                    </div>

                    <div class="rf-selected-prizes custom-scroll">
                        {#if raffleItems.length === 0}
                            <div class="rf-empty-hint">Clique em "+ ADICIONAR" na lista abaixo para escolher 1 ou mais itens.</div>
                        {/if}
                        {#each raffleItems as p (p._rfKey)}
                            <div class="rf-prize-item">
                                <img src={p.img} alt={p.name} />
                                <div class="rf-prize-info">
                                    <strong>{p.name}</strong>
                                    <small>{p.systemTag} • {p.rarity} • {p.price || 0} NX</small>
                                </div>
                                <button type="button" class="rf-del-btn" on:click={() => removeRaffleItem(p._rfKey)} title="Remover do sorteio">✕</button>
                            </div>
                        {/each}
                    </div>

                    <div class="rf-picker-filters">
                        <input type="text" bind:value={raffleItemSearch} placeholder="Buscar item no DB Geral..." />
                        <select bind:value={raffleItemTag}>
                            <option value="Todos">Todas Categorias</option>
                            {#each TAGS as t}<option value={t}>{t}</option>{/each}
                        </select>
                    </div>

                    <div class="rf-catalog-list custom-scroll">
                        {#each filteredRaffleItemsPool as item (item.id)}
                            <div class="rf-cat-row">
                                <img src={item.img} alt={item.name} loading="lazy" />
                                <div class="rf-cat-meta">
                                    <strong>{item.name}</strong>
                                    <small>{item.systemTag} • {item.rarity}</small>
                                </div>
                                <button type="button" class="rf-mini-btn add" on:click={() => addRaffleItem(item)}>+ ADICIONAR</button>
                            </div>
                        {/each}
                    </div>
                </div>

                <!-- COLUNA 2: JOGADORES E ENTRADAS -->
                <div class="raffle-col">
                    <div class="rf-col-head">
                        <span><i class="fas fa-ticket-alt"></i> JOGADORES & ENTRADAS</span>
                        <div style="display:flex; gap:6px;">
                            <button type="button" class="rf-mini-btn add" on:click={addOneEntryToAll}>+1 Todos</button>
                            <button type="button" class="rf-mini-btn danger" on:click={clearAllRaffleEntries}>Zerar</button>
                        </div>
                    </div>

                    <div class="rf-picker-filters">
                        <input type="text" bind:value={rafflePlayerSearch} placeholder="Filtrar jogador..." />
                    </div>

                    <div class="rf-players-list custom-scroll">
                        {#each filteredRafflePlayers as p (p.id)}
                            {@const count = Math.max(0, parseInt(raffleEntries[p.id], 10) || 0)}
                            {@const pct = raffleTotalEntries > 0 ? ((count / raffleTotalEntries) * 100).toFixed(1) : '0.0'}
                            <div class="rf-player-row" class:has-entries={count > 0}>
                                <div class="rf-p-dot" style="background:{p.color || '#00ff41'}"></div>
                                <div class="rf-p-info">
                                    <strong>{p.name}</strong>
                                    <small>{p.charName || 'Sem personagem vinculado'} {count > 0 ? `• ${pct}% de chance` : ''}</small>
                                </div>
                                <div class="rf-stepper">
                                    <button type="button" on:click={() => bumpRaffleEntry(p.id, -1)}>-</button>
                                    <input
                                        type="number"
                                        min="0"
                                        max="200"
                                        value={count}
                                        on:input={(e) => setRaffleEntry(p.id, e.target.value)}
                                    />
                                    <button type="button" on:click={() => bumpRaffleEntry(p.id, 1)}>+</button>
                                </div>
                            </div>
                        {/each}
                        {#if filteredRafflePlayers.length === 0}
                            <div class="rf-empty-hint">Nenhum jogador encontrado.</div>
                        {/if}
                    </div>

                    <div class="rf-launch-bar">
                        <button
                            type="button"
                            class="rf-spin-btn"
                            disabled={raffleSpinning || raffleItems.length === 0 || raffleTotalEntries === 0}
                            on:click={() => startRaffle(null)}
                            on:contextmenu={handleRaffleSecretClick}
                        >
                            <i class="fas fa-dharmachakra" class:fa-spin={raffleSpinning}></i>
                            {raffleSpinning ? 'SORTEIO EM ANDAMENTO...' : `GIRAR ROLETA E TRANSMITIR (${raffleTotalEntries} ENTRADAS)`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    {/if}
</div>

<style>
    .admin-panel { height: 100%; display: flex; flex-direction: column; background: #111; font-family: 'Consolas', monospace; color: #ccc; }
    .admin-nav { display: flex; background: #000; border-bottom: 1px solid #333; }
    .admin-nav button { flex: 1; padding: 12px; background: none; border: none; color: #555; font-weight: bold; cursor: pointer; transition: 0.2s; }
    .admin-nav button:hover { color: #fff; background: #222; }
    .admin-nav button.active { color: #fff; background: #222; border-bottom: 2px solid #00ff41; text-shadow: 0 0 5px #00ff41; }
    
    /* FORM & GERAL */
    .create-form { display: flex; gap: 20px; padding: 20px; flex: 1; overflow-y: auto; }
    .col { display: flex; flex-direction: column; gap: 15px; width: 320px; }
    .col.grow { flex: 1; width: auto; }
    h3 { color: #00ff41; border-bottom: 1px dashed #444; padding-bottom: 5px; margin: 0; font-size: 12px; letter-spacing: 1px; }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .field label { font-size: 10px; color: #888; }
    .row { display: flex; gap: 10px; }
    .row .field { flex: 1; }
    input, select, textarea { background: #050505; border: 1px solid #444; color: #fff; padding: 8px; width: 100%; box-sizing: border-box; font-family: inherit; font-size: 12px; transition: 0.2s; }
    input:focus, select:focus, textarea:focus { border-color: #00ff41; outline: none; }
    
    .input-desc { height: 100px; resize: none; color: #ddd; }
    .input-warn { height: 60px; resize: none; color: #00fbff; border-color: #00fbff; }
    .input-raw { height: 200px; resize: none; font-family: monospace; color: #00ff41; border: 1px dashed #00ff41; }
    .desc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
    .mode-btn { background: #222; border: 1px solid #555; color: #888; padding: 5px 10px; font-size: 10px; cursor: pointer; }
    .mode-btn.active { border-color: #00ff41; color: #00ff41; background: #000; }
    .html-preview-box { flex: 1; display: flex; flex-direction: column; gap: 5px; min-height: 200px; border: 1px solid #333; padding: 5px; background: #000; overflow: hidden; }
    .render-window { flex: 1; overflow-y: auto; zoom: 0.8; }
    .save-btn { background: #00ff41; color: #000; font-weight: bold; border: none; padding: 15px; cursor: pointer; margin-top: 10px; font-size: 14px; letter-spacing: 1px; }
    .save-btn:hover { box-shadow: 0 0 15px #00ff41; }
    .preview-card-box { margin-top: auto; display: flex; flex-direction: column; align-items: center; border-top: 1px solid #222; padding-top: 10px; }
    .preview-label { font-size: 9px; color: #666; margin-bottom: 5px; }

    /* LISTAS PADRÃO */
    .list, .archive-view { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 8px; }
    .row-item, .db-row { display: flex; align-items: center; gap: 10px; padding: 8px; border-bottom: 1px solid #222; background: #1a1a1a; }
    .row-item img, .db-row img { width: 35px; height: 35px; border: 1px solid #444; }
    .info { flex: 1; display: flex; flex-direction: column; }
    .meta { font-size: 10px; color: #666; }
    .controls, .acts { display: flex; gap: 5px; margin-left: auto; }
    .toggle-btn { padding: 5px 10px; font-size: 10px; cursor: pointer; border: 1px solid #555; background: #000; color: #555; width: 80px; }
    .toggle-btn.active { border-color: #00ff41; color: #00ff41; background: rgba(0, 255, 65, 0.1); }
    .icon-btn { width: 30px; height: 30px; border: none; background: #222; color: #ccc; cursor: pointer; }
    .icon-btn.del:hover { background: #ff3333; color: #fff; }

    /* PLAYERS LAYOUT (NOVO) */
    .players-layout { display: flex; height: 100%; overflow: hidden; }
    .players-sidebar { width: 250px; background: #080808; border-right: 1px solid #333; overflow: hidden; display: flex; flex-direction: column; }
    .player-search-wrap { display: flex; align-items: center; gap: 6px; padding: 10px; background: #050505; border-bottom: 1px solid #333; color: #00ff41; flex-shrink: 0; }
    .player-search-wrap input { flex: 1; border: 1px solid #333; background: #111; padding: 6px 8px; color: #fff; font-size: 11px; border-radius: 4px; }
    .player-search-wrap input:focus { border-color: #00ff41; }
    .clear-p-search { background: none; border: none; color: #888; cursor: pointer; padding: 2px 5px; font-size: 12px; }
    .clear-p-search:hover { color: #ff3333; }
    .players-list-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
    .empty-p-search { padding: 20px 12px; text-align: center; font-size: 11px; color: #555; font-style: italic; }
    .player-tab { display: flex; align-items: center; gap: 8px; padding: 12px 15px; border-bottom: 1px solid #222; cursor: pointer; position: relative; transition: 0.2s; }
    .player-tab:hover { background: #111; }
    .player-tab.active { background: #1a1a1a; }
    .tab-indicator { position: absolute; left: 0; top: 0; bottom: 0; width: 4px; }
    .p-ident { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .p-name { font-weight: bold; color: #eee; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .p-char-sub { font-size: 10px; color: #777; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .p-coins { font-size: 11px; color: #ffcc00; font-weight: bold; white-space: nowrap; }

    .inspection-panel { flex: 1; background: #111; padding: 20px; display: flex; flex-direction: column; overflow: hidden; }
    .no-select-msg { height: 100%; display: flex; align-items: center; justify-content: center; color: #444; font-weight: bold; letter-spacing: 1px; border: 2px dashed #222; }

    .insp-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #444; padding-bottom: 15px; margin-bottom: 15px; }
    .insp-header h2 { margin: 0; color: #fff; font-size: 20px; letter-spacing: 2px; }
    
    .coin-ops { display: flex; align-items: center; gap: 20px; }
    .current-money { font-size: 24px; color: #ffcc00; font-weight: bold; text-shadow: 0 0 10px #ffcc00; }
    .transact-grp { display: flex; gap: 5px; }
    .transact-grp input { width: 80px; text-align: center; font-size: 14px; background: #000; border: 1px solid #444; }
    .transact-grp button { width: 30px; font-weight: bold; cursor: pointer; border: none; }
    .add { background: #00ff41; color: #000; }
    .sub { background: #ff3333; color: #fff; }
    .btn-reroll { background: #00fbff; color: #000; border: none; padding: 0 15px; font-weight: bold; cursor: pointer; border-radius: 4px; height: 30px; display: flex; align-items: center; justify-content: center; }
    .btn-reroll:hover { background: #fff; box-shadow: 0 0 10px #00fbff; }

    .insp-inventory { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .sec-label { font-size: 11px; color: #666; margin-bottom: 10px; display: block; font-weight: bold; }
    .inv-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 5px; padding-right: 5px; }
    .empty-inv { padding: 20px; text-align: center; color: #444; font-style: italic; border: 1px dashed #333; }

    .inv-row-item { display: flex; align-items: center; gap: 15px; background: #181818; padding: 10px; border: 1px solid #333; border-radius: 4px; transition: 0.2s; }
    .inv-row-item:hover { border-color: #555; background: #222; }
    .item-thumb { width: 40px; height: 40px; border: 1px solid #555; background: #000; }
    .item-det { flex: 1; display: flex; flex-direction: column; }
    .i-name { font-weight: bold; color: #fff; font-size: 14px; }
    .i-meta { font-size: 10px; color: #888; text-transform: uppercase; }
    .active-badge { color: #00ff41; font-size: 9px; font-weight: bold; margin-top: 2px; letter-spacing: 1px; }
    .btn-trash { background: transparent; border: 1px solid #444; color: #666; width: 30px; height: 30px; cursor: pointer; border-radius: 4px; transition: 0.2s; }
    .btn-trash:hover { border-color: #ff3333; color: #ff3333; background: rgba(255, 51, 51, 0.1); }
    /* FILTROS E ORGANIZAÇÃO */
    .filter-bar { display: flex; gap: 10px; background: #0a0a0f; padding: 10px; border: 1px solid #333; border-radius: 4px; margin-bottom: 10px; }
    .search-box { flex: 2; display: flex; align-items: center; background: #000; border: 1px solid #444; border-radius: 4px; padding: 0 10px; color: #888; }
    .search-box input { flex: 1; border: none; background: transparent; padding: 8px; color: #fff; }
    .search-box input:focus { border: none; box-shadow: none; }
    .filter-select { flex: 1; border-radius: 4px; cursor: pointer; }

    .header-info { font-size: 10px; color: #00ff41; border-bottom: 1px dashed #333; padding-bottom: 5px; margin-bottom: 10px; font-weight: bold; letter-spacing: 1px; }
    .items-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding-right: 5px; }
    
    .tags-row { display: flex; gap: 5px; margin-top: 3px; }
    .meta.tag { background: #222; padding: 2px 6px; border-radius: 4px; border: 1px solid #444; }
    .meta.rarity { padding: 2px 6px; border-radius: 4px; font-weight: bold; }
    
    /* Cores de Raridade */
    .comum { color: #aaa; border: 1px solid #aaa; }
    .raro { color: #00aaff; border: 1px solid #00aaff; background: rgba(0,170,255,0.1); }
    .lendário { color: #ffaa00; border: 1px solid #ffaa00; background: rgba(255,170,0,0.1); }
    .mítico { color: #ff3333; border: 1px solid #ff3333; background: rgba(255,51,51,0.1); }
    .universal { color: #a855f7; border: 1px solid #a855f7; background: rgba(168,85,247,0.1); }
    .multiversal { color: #fff; border: 1px solid #fff; box-shadow: 0 0 10px rgba(255,255,255,0.8); }

    .empty-state-msg { padding: 40px; text-align: center; color: #555; font-style: italic; display: flex; flex-direction: column; gap: 10px; font-size: 12px; }
    .empty-state-msg i { font-size: 30px; opacity: 0.5; }

    /* FILTROS AVANÇADOS & EXIBIÇÃO AO VIVO */
    .filter-bar { flex-wrap: wrap; }
    .search-box { min-width: 210px; }
    .filter-select { min-width: 145px; }
    .clear-search-mini { background: none; border: none; color: #888; cursor: pointer; padding: 0 4px; font-size: 12px; }
    .clear-search-mini:hover { color: #ff3333; }
    .clear-filters-btn { background: rgba(255, 51, 51, 0.15); border: 1px solid #ff3333; color: #ff8888; padding: 6px 10px; border-radius: 4px; font-family: inherit; font-size: 10px; font-weight: bold; cursor: pointer; white-space: nowrap; }
    .clear-filters-btn:hover { background: #ff3333; color: #fff; }

    .showcase-row-btn { width: auto; min-width: 78px; white-space: nowrap; border-color: #ffcc00; color: #ffcc00; background: rgba(255, 204, 0, 0.08); }
    .showcase-row-btn:hover { background: rgba(255, 204, 0, 0.25); }
    .showcase-row-btn.is-live { background: #ffcc00; color: #000; font-weight: bold; box-shadow: 0 0 10px rgba(255, 204, 0, 0.55); }

    .showcase-admin-panel { background: rgba(255, 204, 0, 0.06); border: 1px solid #ffcc00; border-radius: 8px; padding: 14px 16px; margin-bottom: 14px; flex-shrink: 0; }
    .showcase-admin-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .showcase-admin-head h3 { margin: 0 0 4px 0; color: #ffcc00; font-size: 14px; letter-spacing: 1px; }
    .showcase-admin-head p { margin: 0; font-size: 11px; color: #ccc; }
    .showcase-active-card { margin-top: 12px; display: flex; align-items: center; gap: 12px; background: rgba(0, 0, 0, 0.65); border: 1px solid rgba(255, 204, 0, 0.55); border-radius: 6px; padding: 10px 12px; flex-wrap: wrap; }
    .showcase-active-card img { width: 52px; height: 52px; object-fit: contain; background: #000; border: 1px solid #ffcc00; border-radius: 4px; }
    .sc-active-info { flex: 1; min-width: 180px; display: flex; flex-direction: column; gap: 3px; }
    .sc-live-badge { font-size: 9px; font-weight: bold; color: #00ff41; letter-spacing: 1px; }
    .sc-live-badge i { font-size: 7px; margin-right: 4px; }
    .sc-active-info strong { font-size: 15px; color: #fff; }
    .sc-meta-line { display: flex; gap: 6px; font-size: 11px; color: #aaa; }
    .sc-active-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .showcase-empty-bar { margin-top: 10px; padding: 10px 12px; background: rgba(0,0,0,0.45); border: 1px dashed rgba(255, 204, 0, 0.35); border-radius: 5px; font-size: 11px; color: #bbb; }
    .sc-btn { padding: 7px 12px; border-radius: 4px; font-family: inherit; font-size: 11px; font-weight: bold; cursor: pointer; border: 1px solid transparent; display: inline-flex; align-items: center; gap: 6px; }
    .sc-btn.pick { background: rgba(255, 204, 0, 0.16); border-color: #ffcc00; color: #ffcc00; }
    .sc-btn.pick:hover { background: #ffcc00; color: #000; }
    .sc-btn.view { background: rgba(0, 251, 255, 0.14); border-color: #00fbff; color: #00fbff; }
    .sc-btn.view:hover { background: #00fbff; color: #000; }
    .sc-btn.launch { background: #00ff41; color: #000; }
    .sc-btn.remove { background: rgba(255, 51, 51, 0.16); border-color: #ff3333; color: #ff6666; }
    .sc-btn.remove:hover { background: #ff3333; color: #fff; }
    .showcase-picker-box { margin-top: 12px; background: #07070c; border: 1px solid #333; border-radius: 6px; padding: 10px; }
    .sc-picker-filters { display: flex; gap: 8px; margin-bottom: 8px; }
    .sc-picker-filters input { flex: 2; }
    .sc-picker-filters select { flex: 1; }
    .sc-picker-list { max-height: 210px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
    .sc-cand-row { display: flex; align-items: center; gap: 10px; background: #111; border: 1px solid #262626; padding: 6px 10px; border-radius: 4px; }
    .sc-cand-row.is-live { border-color: #ffcc00; background: rgba(255, 204, 0, 0.08); }
    .sc-cand-row img { width: 32px; height: 32px; object-fit: contain; background: #000; border: 1px solid #333; }
    .sc-cand-meta { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .sc-cand-meta strong { font-size: 12px; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sc-cand-meta small { font-size: 10px; color: #888; }
    .sc-empty-cand { padding: 16px; text-align: center; font-size: 11px; color: #666; }

    /* ABA SORTEIO / ROLETA AO VIVO */
    .raffle-layout { flex: 1; display: flex; flex-direction: column; padding: 14px 18px; gap: 12px; overflow: hidden; }
    .raffle-top-banner { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; background: rgba(255, 204, 0, 0.07); border: 1px solid #ffcc00; border-radius: 8px; padding: 12px 16px; flex-shrink: 0; }
    .raffle-top-banner h2 { margin: 0 0 4px 0; color: #ffcc00; font-size: 15px; letter-spacing: 1px; }
    .raffle-top-banner p { margin: 0; font-size: 11px; color: #ccc; }
    .raffle-stats-pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .raffle-stats-pills span { background: rgba(0, 0, 0, 0.65); border: 1px solid rgba(255, 204, 0, 0.45); padding: 5px 10px; border-radius: 999px; font-size: 11px; color: #e2e8f0; }
    .raffle-stats-pills b { color: #ffcc00; }
    .raffle-last-win { background: rgba(0, 255, 65, 0.08); border: 1px solid rgba(0, 255, 65, 0.45); color: #86efac; padding: 7px 12px; border-radius: 5px; font-size: 11.5px; flex-shrink: 0; }
    .raffle-columns { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 14px; overflow: hidden; min-height: 0; }
    .raffle-col { display: flex; flex-direction: column; background: #0a0a10; border: 1px solid #2b2b38; border-radius: 8px; padding: 12px; gap: 10px; overflow: hidden; min-height: 0; }
    .rf-col-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: bold; color: #00ff41; border-bottom: 1px dashed #333; padding-bottom: 6px; }
    .rf-selected-prizes { max-height: 145px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; background: rgba(255, 204, 0, 0.04); border: 1px dashed rgba(255, 204, 0, 0.35); border-radius: 6px; padding: 8px; flex-shrink: 0; }
    .rf-empty-hint { font-size: 11px; color: #777; text-align: center; padding: 12px 6px; font-style: italic; }
    .rf-prize-item { display: flex; align-items: center; gap: 9px; background: #14141d; border: 1px solid #ffcc00; border-radius: 5px; padding: 6px 8px; }
    .rf-prize-item img { width: 32px; height: 32px; object-fit: contain; background: #000; border: 1px solid #ffcc00; border-radius: 4px; }
    .rf-prize-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .rf-prize-info strong { font-size: 12px; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rf-prize-info small { font-size: 10px; color: #aaa; }
    .rf-del-btn { background: none; border: 1px solid #555; color: #ff6666; width: 24px; height: 24px; border-radius: 4px; cursor: pointer; font-weight: bold; }
    .rf-del-btn:hover { background: #ff3333; border-color: #ff3333; color: #fff; }
    .rf-picker-filters { display: flex; gap: 8px; flex-shrink: 0; }
    .rf-picker-filters input { flex: 2; }
    .rf-picker-filters select { flex: 1; }
    .rf-catalog-list, .rf-players-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 4px; }
    .rf-cat-row { display: flex; align-items: center; gap: 9px; background: #12121a; border: 1px solid #262634; border-radius: 5px; padding: 6px 8px; }
    .rf-cat-row img { width: 30px; height: 30px; object-fit: contain; background: #000; border: 1px solid #333; }
    .rf-cat-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .rf-cat-meta strong { font-size: 12px; color: #e2e8f0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rf-cat-meta small { font-size: 10px; color: #888; }
    .rf-mini-btn { padding: 4px 9px; border-radius: 4px; font-family: inherit; font-size: 10px; font-weight: bold; cursor: pointer; border: 1px solid transparent; white-space: nowrap; }
    .rf-mini-btn.add { background: rgba(0, 255, 65, 0.14); border-color: #00ff41; color: #00ff41; }
    .rf-mini-btn.add:hover { background: #00ff41; color: #000; }
    .rf-mini-btn.danger { background: rgba(255, 51, 51, 0.14); border-color: #ff3333; color: #ff6666; }
    .rf-mini-btn.danger:hover { background: #ff3333; color: #fff; }
    .rf-player-row { display: flex; align-items: center; gap: 10px; background: #12121a; border: 1px solid #242432; border-radius: 5px; padding: 7px 10px; }
    .rf-player-row.has-entries { border-color: rgba(255, 204, 0, 0.65); background: rgba(255, 204, 0, 0.06); }
    .rf-p-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .rf-p-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .rf-p-info strong { font-size: 12.5px; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rf-p-info small { font-size: 10px; color: #94a3b8; }
    .rf-stepper { display: flex; align-items: center; gap: 4px; }
    .rf-stepper button { width: 26px; height: 26px; background: #1e293b; border: 1px solid #475569; color: #fff; border-radius: 4px; cursor: pointer; font-weight: bold; }
    .rf-stepper button:hover { border-color: #ffcc00; color: #ffcc00; }
    .rf-stepper input { width: 52px; text-align: center; padding: 4px; background: #000; border: 1px solid #475569; color: #ffcc00; font-weight: bold; border-radius: 4px; }
    .rf-launch-bar { padding-top: 8px; border-top: 1px dashed #333; flex-shrink: 0; }
    .rf-spin-btn { width: 100%; padding: 13px 16px; border-radius: 6px; border: 1.5px solid #ffcc00; background: linear-gradient(90deg, #ca8a04, #f59e0b); color: #050505; font-family: inherit; font-size: 13px; font-weight: 900; letter-spacing: 1px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: 0.2s; }
    .rf-spin-btn:hover:not(:disabled) { filter: brightness(1.15); box-shadow: 0 0 22px rgba(255, 204, 0, 0.65); }
    .rf-spin-btn:disabled { opacity: 0.45; cursor: not-allowed; filter: grayscale(0.6); }
</style>
