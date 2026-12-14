<script>
    import { createEventDispatcher, onMount } from 'svelte';
    import { fade, slide } from 'svelte/transition';
    import StoreCard from './StoreCard.svelte'; 
    import { StoreDatabase } from './StoreDatabase.js';
    import { normalizeStoreItem } from './utils/PowerRules.js';
    import { SHEET_THEMES } from './data/SheetThemeDB.js';
    import { CustomThemeDB } from './database/CustomThemeDB.js';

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
    let sortOption = "recent"; // 'recent', 'nameAZ', 'nameZA', 'rarity'

    // ESTADO: Adicionar Item ao Inventário
    let isAddingItem = false;
    let addSearchQuery = "";
    let addAmount = 1;

    const rarityWeight = { "Comum": 1, "Raro": 2, "Lendário": 3, "Mítico": 4, "Universal": 5, "Multiversal": 6 };

    // Essa linha reativa (começa com $:) refaz a lista sempre que você digita ou muda o filtro
    $: filteredArchive = processList(archiveItems, searchQuery, selectedFilterTag, sortOption);
    $: filteredStore = processList(storeItems, searchQuery, selectedFilterTag, sortOption);
    
    $: filteredAddItems = archiveItems.filter(i => i.name.toLowerCase().includes(addSearchQuery.toLowerCase()));
    $: filteredPlayerList = playerList.filter(p => {
        const q = playerSearchQuery.trim().toLowerCase();
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || (p.charName && p.charName.toLowerCase().includes(q));
    });

    function processList(list, query, tag, sortType) {
        let result = [...list]; // Faz uma cópia segura para não alterar a DB original
        
        // 1. Filtro por Pesquisa (Nome)
        if (query) {
            result = result.filter(i => i.name.toLowerCase().includes(query.toLowerCase()));
        }
        
        // 2. Filtro por Tag/Pasta
        if (tag !== "Todos") {
            result = result.filter(i => i.systemTag === tag);
        }
        
        // 3. Ordenação
        result.sort((a, b) => {
            if (sortType === 'nameAZ') return a.name.localeCompare(b.name);
            if (sortType === 'nameZA') return b.name.localeCompare(a.name);
            if (sortType === 'rarity') return (rarityWeight[b.rarity] || 0) - (rarityWeight[a.rarity] || 0);
            return 0; // 'recent' mantém a ordem do array (últimos criados ficam no fim ou começo dependendo de como a DB entrega)
        });
        
        return result;
    }

    onMount(() => { refreshAllData(); });

function refreshAllData() {
        archiveItems = StoreDatabase.getArchive();
        thematicSettings = StoreDatabase.getThematicSettings();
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
    async function deletePermanent(id) { await StoreDatabase.deleteFromArchive(id); refreshAllData(); dispatch('refresh'); }
    async function toggleStore(item) { await StoreDatabase.toggleStoreListing(item); dispatch('refresh'); }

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
                <div class="thematic-dashboard" style="background: rgba(255, 51, 51, 0.1); border: 1px solid #ff3333; padding: 20px; border-radius: 8px; margin-bottom: 20px; flex-shrink: 0;">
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
            {/if}

            <div class="filter-bar">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" bind:value={searchQuery} placeholder="Buscar pelo nome...">
                </div>
                <select bind:value={selectedFilterTag} class="filter-select">
                    <option value="Todos">📁 Todas as Categorias</option>
                    {#each TAGS as t} <option value={t}>{t}</option> {/each}
                </select>
                <select bind:value={sortOption} class="filter-select">
                    <option value="recent">🕒 Ordem de Criação</option>
                    <option value="nameAZ">🔤 Nome (A-Z)</option>
                    <option value="nameZA">🔤 Nome (Z-A)</option>
                    <option value="rarity">⭐ Maior Raridade</option>
                </select>
            </div>

            <div class="header-info">
                <span>TOTAL DE RESULTADOS: {
                    activeSection === 'thematic' ? filteredArchive.filter(i => i.system?.isThematic).length :
                    (activeSection === 'archive' ? filteredArchive.length : filteredStore.length)
                }</span>
            </div>

            <div class="items-list custom-scroll">
                {#each (activeSection === 'thematic' ? filteredArchive.filter(i => i.system?.isThematic) : (activeSection === 'archive' ? filteredArchive : filteredStore)) as item (item.id)}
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
                
                {#if (activeSection === 'archive' && filteredArchive.length === 0) || (activeSection === 'manage' && filteredStore.length === 0) || (activeSection === 'thematic' && filteredArchive.filter(i => i.system?.isThematic).length === 0)}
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
</style>
