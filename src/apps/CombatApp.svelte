<script>
    import { onMount, onDestroy } from 'svelte';
    import { fade, slide, scale } from 'svelte/transition';
    import { CombatThemes } from './CombatThemeDB.js'; 
    import { LevelCalculator } from '../LevelSystem.js';
    import { calculateWarPotential } from '../utils/WarPotential.js';

    export let actor;

    const MODULE_ID = "multiversus-rpg";

    let pgRevision = 0;
    $: warPotential = (pgRevision >= 0 && actor) ? calculateWarPotential(actor) : { totalPG: 0, talentsPG: 0, intrinsicPG: 0, statsPG: 0, skillsPG: 0, breakdown: [] };

    function normalizeCombatForms(rawForms) {
        if (!Array.isArray(rawForms) || rawForms.length === 0) return null;
        return foundry.utils.deepClone(rawForms).map(f => ({
            ...f,
            limbs: (f.limbs || []).map(l => ({
                ...l,
                trauma: Array.isArray(l.trauma) ? l.trauma : [],
                alt: l.alt || { lar: 0, har: 0, nonPhysicalDef: false }
            }))
        }));
    }

    let pgHooks = [];
    onMount(() => {
        const bump = (doc) => { if (!doc?.parent || doc.parent.id === actor?.id || doc.id === actor?.id) pgRevision++; };
        const onActorUpdated = (doc) => {
            if (!doc || doc.id !== actor?.id) return;
            pgRevision++;
            // Sincroniza em tempo real Mana, Formas/Membros/Dano e Galeria quando qualquer usuário/GM altera a ficha
            const freshMana = doc.getFlag(MODULE_ID, 'currWillpower');
            if (freshMana !== undefined && freshMana !== localMana) {
                localMana = Number(freshMana) || 0;
            }
            if (!draggingNode) {
                const freshForms = normalizeCombatForms(doc.getFlag(MODULE_ID, 'combat_forms'));
                if (freshForms) {
                    combatForms = freshForms;
                    if (activeFormId !== 'gallery' && !combatForms.some(f => f.id === activeFormId)) {
                        activeFormId = combatForms[0]?.id || 'base';
                    }
                }
            }
            const freshGallery = doc.getFlag(MODULE_ID, 'gallery');
            if (Array.isArray(freshGallery)) {
                const ae = document.activeElement;
                const editingGallery = ae && ae.closest?.('.gallery-area') && /^(INPUT|TEXTAREA)$/i.test(ae.tagName);
                if (!editingGallery) {
                    galleryItems = foundry.utils.deepClone(freshGallery);
                }
            }
        };
        pgHooks = [
            ["createItem", Hooks.on("createItem", bump)],
            ["updateItem", Hooks.on("updateItem", bump)],
            ["deleteItem", Hooks.on("deleteItem", bump)],
            ["updateActor", Hooks.on("updateActor", onActorUpdated)]
        ];
    });
    onDestroy(() => {
        pgHooks.forEach(([ev, id]) => Hooks.off(ev, id));
    });

    // =========================================================
    // 1. SETTINGS E TEMA GLOBAL
    // =========================================================
    
    function ensureSetting(key, defaultVal, type = Object) {
        if (!game.settings.settings.has(`${MODULE_ID}.${key}`)) {
            game.settings.register(MODULE_ID, key, {
                name: key, scope: "world", config: false, type: type, default: defaultVal, onChange: () => {}
            });
        }
        return game.settings.get(MODULE_ID, key);
    }

    let currentThemeKey = ensureSetting('combatThemeKey', 'nexus', String);
    
    const defaultTraumas = {
      "bullet": { icon: "Running Round", color: "#fbbf24", label: "Bala", desc: "Cirurgia." },
      "cut": { icon: "Bleeding Eye", color: "#ef4444", label: "Corte", desc: "Sutura." },
      "break": { icon: "Broken Bone", color: "#fff", label: "Fratura", desc: "Tala." }
    };
    let traumaDB = ensureSetting('traumaDB', defaultTraumas, Object);

    const fallbackTheme = {
        vars: { "--c-primary": "#00ff41", "--c-bg": "#050505", "--c-panel": "#111", "--c-shock": "#eab308", "--c-kill": "#ef4444", "--r-node": "4px", "--r-slot": "2px" },
        css: ""
    };
    $: theme = CombatThemes?.[currentThemeKey] || CombatThemes?.['nexus'] || fallbackTheme;

    // =========================================================
    // 2. ENERGIA NEXUS (MANA) COM REATIVIDADE INSTANTÂNEA
    // =========================================================
    
    // Leitura segura e reativa das flags (recalcula sempre que pgRevision sobe no updateActor)
    $: flags = (pgRevision >= 0 && actor?.flags?.[MODULE_ID]) ? { ...actor.flags[MODULE_ID] } : {};
    $: system = (pgRevision >= 0 && actor?.system) ? { ...actor.system } : {};

    $: currentXP = flags.xp || 0; 
    $: gmMode = flags.gmOverride || false;
    $: customPoints = flags.customPoints || 150;
    $: customXP = Math.max(0, customPoints - 150);
    $: activeLevel = gmMode ? LevelCalculator.getLevelInfo(customXP).level : LevelCalculator.getLevelInfo(currentXP).level;

    $: statCharm = Number(system.stats?.charm?.value || system.attributes?.charm?.value || flags.stats?.charm?.normal || 1);
    $: statCommand = Number(system.stats?.command?.value || system.attributes?.command?.value || flags.stats?.command?.normal || 1);
    $: boughtBaseWill = flags.boughtBaseWill || 0;
    
    $: maxWillpower = (function() {
        let hCharm = 0;
        let hCommand = 0;
        if (flags && flags.stats) {
            if (flags.stats.charm) {
                hCharm = (Number(flags.stats.charm.h_normal) || 0) + (Number(flags.stats.charm.h_hard) || 0) + (Number(flags.stats.charm.h_wiggle) || 0);
            }
            if (flags.stats.command) {
                hCommand = (Number(flags.stats.command.h_normal) || 0) + (Number(flags.stats.command.h_hard) || 0) + (Number(flags.stats.command.h_wiggle) || 0);
            }
        }
        let wMod = Number(flags.willpowerMod) || 0;
        let nMod = Number(flags.nexusEnergyMod) || 0;
        return statCharm + hCharm + statCommand + hCommand + boughtBaseWill + activeLevel + wMod + nMod;
    })();
    
    // BYPASS LOCAL COM GETFLAG: Garante que a UI inicie sem erros de undefined
    let localMana = actor.getFlag(MODULE_ID, 'currWillpower') ?? 0;
    
    // Se for a primeira vez abrindo e a mana estiver 0, preenche com o máximo
    $: { if (localMana === 0 && maxWillpower > 0 && flags.currWillpower === undefined) localMana = maxWillpower; }

    function updateMana(amount) {
        localMana = Math.min(maxWillpower, Math.max(0, localMana + amount));
        actor.update({ [`flags.${MODULE_ID}.currWillpower`]: localMana }, {render: false});
    }

    function setMana(e) {
        localMana = Math.min(maxWillpower, Math.max(0, parseInt(e.target.value) || 0));
        actor.update({ [`flags.${MODULE_ID}.currWillpower`]: localMana }, {render: false});
    }

    // =========================================================
    // 3. DADOS DE CORPO E GALERIA
    // =========================================================
    
    const DEFAULT_LIMBS = [
        { id: 'leg-l', name: 'P.ESQ', loc: '1', hp: 4, lar: 0, har: 0, killing: 0, shock: 0, trauma: [], x: 65, y: 75, nonPhysicalDef: false },
        { id: 'leg-r', name: 'P.DIR', loc: '2', hp: 4, lar: 0, har: 0, killing: 0, shock: 0, trauma: [], x: 35, y: 75, nonPhysicalDef: false },
        { id: 'arm-l', name: 'B.ESQ', loc: '3-4', hp: 4, lar: 0, har: 0, killing: 0, shock: 0, trauma: [], x: 80, y: 40, nonPhysicalDef: false },
        { id: 'arm-r', name: 'B.DIR', loc: '5-6', hp: 4, lar: 0, har: 0, killing: 0, shock: 0, trauma: [], x: 20, y: 40, nonPhysicalDef: false },
        { id: 'torso', name: 'TORSO', loc: '7-9', hp: 7, lar: 0, har: 0, killing: 0, shock: 0, trauma: [], x: 50, y: 40, nonPhysicalDef: false },
        { id: 'head', name: 'CABEÇA', loc: '10', hp: 4, lar: 0, har: 0, killing: 0, shock: 0, trauma: [], x: 50, y: 10, nonPhysicalDef: false }
    ];

    let activeFormId = 'base'; // Id da forma ativa, ou 'gallery'

    // Carregamento com Retrocompatibilidade
    let combatForms = actor.getFlag(MODULE_ID, 'combat_forms');
    
    if (!combatForms) {
        combatForms = [
            {
                id: 'base',
                name: 'Base',
                bg: actor.getFlag(MODULE_ID, 'bg_base') || "",
                img: actor.getFlag(MODULE_ID, 'img_base') || "https://i.imgur.com/1DyBPgD.png",
                limbs: actor.getFlag(MODULE_ID, 'limbs_base') || JSON.parse(JSON.stringify(DEFAULT_LIMBS))
            },
            {
                id: 'trans',
                name: 'Transformação',
                bg: actor.getFlag(MODULE_ID, 'bg_trans') || "",
                img: actor.getFlag(MODULE_ID, 'img_trans') || "https://i.imgur.com/1DyBPgD.png",
                limbs: actor.getFlag(MODULE_ID, 'limbs_trans') || JSON.parse(JSON.stringify(DEFAULT_LIMBS))
            }
        ];
    }

    let activeSet = 1;

    // Garante array de trauma e alt object em caso de dados antigos
    combatForms = combatForms.map(f => ({
        ...f,
        limbs: f.limbs.map(l => ({ ...l, trauma: l.trauma || [], alt: l.alt || { lar: 0, har: 0, nonPhysicalDef: false } }))
    }));

    async function resetLayout() {
        if (!activeForm) return;
        activeForm.limbs = JSON.parse(JSON.stringify(DEFAULT_LIMBS));
        activeForm.limbs.forEach(l => l.alt = { lar: 0, har: 0, nonPhysicalDef: false });
        combatForms = combatForms;
        selectedLimbId = null;
        triggerReactivity();
        saveData();
        ui.notifications.info(`Layout da forma '${activeForm.name}' resetado para o padrão!`);
    }

    let galleryItems = actor.getFlag(MODULE_ID, 'combat_gallery') || [];

    $: activeFormObj = combatForms.find(f => f.id === activeFormId) || combatForms[0];
    $: currentLimbs = activeFormObj.limbs;
    $: currentImg = activeFormObj.img;
    $: currentBg = activeFormObj.bg;

    let selectedLimbId = null;
    let editingMode = false;
    let showConfig = false;
    let showTraumaCreator = false;
    
    let showImgModal = false;
    let imgModalType = ''; 
    let imgModalUrl = '';

    // --- NOVAS VARIÁVEIS DE DANO (PERFURAÇÃO E NÃO-FÍSICO) E REGEN ---
    let inputShock = null;
    let inputKilling = null;
    let inputHeal = null;
    let inputPenetration = null;
    let inputNonPhysical = false;
    let inputEngolfar = false;
    let inputRegen = null;

    let newTrauma = { key: "", label: "", color: "#ffffff", desc: "", icon: "Biohazard" };

    $: selectedLimb = currentLimbs.find(l => l.id === selectedLimbId);

    // =========================================================
    // 4. CORE LOGIC (CÁLCULO E FORÇA REATIVIDADE)
    // =========================================================

    // O Segredo: Reatribuir a array local forçando o Svelte a renderizar INSTANTANEAMENTE
    function triggerReactivity() {
        const idx = combatForms.findIndex(f => f.id === activeFormId);
        if (idx !== -1) {
            combatForms[idx].limbs = [...combatForms[idx].limbs];
            combatForms = [...combatForms];
            saveData();
        }
    }

    async function saveData() {
        await actor.update({ [`flags.${MODULE_ID}.combat_forms`]: combatForms }, { render: false });
    }

    async function addForm() {
        let newForm = {
            id: foundry.utils.randomID(),
            name: `Forma ${combatForms.length + 1}`,
            bg: "",
            img: "https://i.imgur.com/1DyBPgD.png",
            limbs: JSON.parse(JSON.stringify(DEFAULT_LIMBS)).map(l => ({...l, alt: {lar:0, har:0, nonPhysicalDef:false}}))
        };
        combatForms = [...combatForms, newForm];
        activeFormId = newForm.id;
        triggerReactivity();
        saveData();
    }
    
    async function promptRenameForm(formId) {
        let form = combatForms.find(f => f.id === formId);
        if(!form) return;
        const newName = await Dialog.prompt({
            title: "Renomear Forma",
            content: `<input type="text" id="rename-input" value="${form.name}" autofocus />`,
            callback: html => html.find("#rename-input").val()
        });
        if (newName && newName.trim() !== "") {
            form.name = newName.trim();
            triggerReactivity();
            saveData();
        }
    }

    function removeForm(formId) {
        if (combatForms.length <= 1) return ui.notifications.warn("Você não pode deletar a última forma!");
        combatForms = combatForms.filter(f => f.id !== formId);
        if (activeFormId === formId) activeFormId = combatForms[0].id;
        saveData();
    }

    // --- CÁLCULO DE DANO REVISADO (REGRAS ORE + NÃO FÍSICO E PERFURAÇÃO) ---
    async function applyDamage() {
        if (!selectedLimb && !inputEngolfar) return ui.notifications.warn("Selecione um membro ou ative Engolfar!");
        let S_in = Number(inputShock || 0);
        let K_in = Number(inputKilling || 0);
        let Pen_in = Number(inputPenetration || 0);
        let isNonPhysical = inputNonPhysical;

        let targets = inputEngolfar ? currentLimbs : [selectedLimb];

        for (let target of targets) {
            if (!target) continue;

            // 1. Lógica de Armadura (Perfuração afeta LAR e HAR)
            const baseLAR = Number(activeSet === 1 ? (target.lar || 0) : (target.alt?.lar || 0));
            const hasNonPhysDef = activeSet === 1 ? target.nonPhysicalDef : target.alt?.nonPhysicalDef;
            
            // 2. Lógica do Dano Não Físico (Ignora LAR se o membro não possuir Defesa Não Física)
            let ignoreArmor = isNonPhysical && !hasNonPhysDef;
            
            // LAR efetiva pós-perfuração (Mínimo 0)
            let effectiveLAR = ignoreArmor ? 0 : Math.max(0, baseLAR - Pen_in);

            // 3. ORE RULES: LAR reduz Shock para 1.
            let S_final = S_in;
            if (effectiveLAR > 0 && S_in > 0) {
                S_final = 1; 
            }

            // 4. ORE RULES: LAR converte Killing em Shock.
            let converted_K = Math.min(K_in, effectiveLAR);
            let K_final = K_in - converted_K;
            S_final += converted_K; // Shock convertido do Killing não é reduzido para 1

            let curK = target.killing;
            let curS = target.shock;
            const hp = target.hp;
            const occupied = target.trauma.length; 

            let tempK = curK + K_final;
            
            if (tempK >= hp) {
                target.killing = hp; target.shock = 0;
            } else {
                let tempS = curS + S_final;
                let totalSpace = hp - occupied;
                let totalDamage = tempK + tempS;

                if (totalDamage > totalSpace) {
                    let overflow = totalDamage - totalSpace;
                    tempK += overflow;
                    target.killing = Math.min(totalSpace, tempK);
                    target.shock = Math.max(0, totalSpace - target.killing);
                } else {
                    target.killing = tempK; target.shock = tempS;
                }
            }
            if (target.killing >= target.hp && !inputEngolfar) ui.notifications.error(`${target.name} DESTRUÍDO!`);
        }
        
        triggerReactivity(); // Renderiza instantâneo na UI
        
        // Limpa as caixas de dano após a aplicação
        inputShock = null; inputKilling = null; inputPenetration = null; inputNonPhysical = false; inputEngolfar = false;
    }

    async function applyHeal() {
        if (!selectedLimb) return;
        let amount = Number(inputHeal || 0);
        while (amount > 0) {
            if (selectedLimb.killing > 0) { selectedLimb.killing--; amount--; }
            else if (selectedLimb.shock > 0) { selectedLimb.shock--; amount--; }
            else break;
        }
        triggerReactivity();
        inputHeal = null;
    }

    // --- NOVA LÓGICA DE REGENERAÇÃO DE CORPO INTEIRO ---
    async function applyRegen() {
        let amount = Number(inputRegen || 0);
        if(amount <= 0) return;
        
        let totalCured = 0;
        
        // Percorre todos os membros de TODAS as formas, curando 'amount' em CADA membro (Regra Wild Talents)
        for (let form of combatForms) {
            for (let i = 0; i < form.limbs.length; i++) {
                let amt = amount;
                while (amt > 0) {
                    if (form.limbs[i].killing > 0) { form.limbs[i].killing--; amt--; totalCured++; }
                    else if (form.limbs[i].shock > 0) { form.limbs[i].shock--; amt--; totalCured++; }
                    else break;
                }
            }
        }
        
        triggerReactivity();
        inputRegen = null;

        if (totalCured === 0) {
            ui.notifications.info("A regeneração concluiu, mas não havia dano a curar.");
        }
    }

    // --- ARRASTAR E SOLTAR ---
    let draggingNode = null;
    function onNodeDragStart(e, limb) { if (editingMode) draggingNode = limb; }
    function onCanvasDrop(e) {
        if (!editingMode || !draggingNode) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const idx = currentLimbs.findIndex(l => l.id === draggingNode.id);
        currentLimbs[idx].x = ((e.clientX - rect.left) / rect.width) * 100; 
        currentLimbs[idx].y = ((e.clientY - rect.top) / rect.height) * 100;
        draggingNode = null; 
        triggerReactivity();
    }

    let draggingTrauma = null;
    function onTraumaDrop(e, limbId, slotIdx) {
        if (!draggingTrauma) return; 
        const idx = currentLimbs.findIndex(l => l.id === limbId);
        const limb = currentLimbs[idx];
        limb.trauma = limb.trauma.filter(t => t.index !== slotIdx);
        limb.trauma.push({ id: foundry.utils.randomID(), type: draggingTrauma, index: slotIdx });
        if (limb.killing <= slotIdx) limb.killing = slotIdx + 1;
        draggingTrauma = null; 
        triggerReactivity();
    }
    
    function removeTrauma(limbId, traumaId) {
        const idx = currentLimbs.findIndex(l => l.id === limbId);
        currentLimbs[idx].trauma = currentLimbs[idx].trauma.filter(t => t.id !== traumaId);
        triggerReactivity();
    }

    // --- TRAUMA CREATOR ---
    async function createGlobalTrauma() {
        if (!newTrauma.key || !newTrauma.label) return ui.notifications.warn("Preencha ID e Nome.");
        const newDB = { ...traumaDB, [newTrauma.key]: { ...newTrauma } };
        try { await game.settings.set(MODULE_ID, 'traumaDB', newDB); } catch (e) { }
        traumaDB = newDB; showTraumaCreator = false;
        newTrauma = { key: "", label: "", color: "#ffffff", desc: "", icon: "Biohazard" };
    }
    async function deleteGlobalTrauma(key) {
        const newDB = { ...traumaDB }; delete newDB[key];
        try { await game.settings.set(MODULE_ID, 'traumaDB', newDB); } catch (e) { }
        traumaDB = newDB;
    }

    // =========================================================
    // 5. MANAGER DE IMAGENS E GALERIA
    // =========================================================
    
    function openImageModal(type, currentUrl = '') {
        imgModalType = type;
        imgModalUrl = currentUrl.includes('1DyBPgD.png') ? '' : currentUrl;
        showImgModal = true;
    }

    async function applyImageUpdate() {
        const urlToSave = imgModalUrl.trim();
        
        if (imgModalType === 'gallery_new') {
            const newItem = { id: foundry.utils.randomID(), title: "Nova Arte", url: urlToSave, desc: "" };
            galleryItems = [...galleryItems, newItem];
            await actor.update({ [`flags.${MODULE_ID}.combat_gallery`]: galleryItems }, { render: false });
        } 
        else if (imgModalType.startsWith('gallery_edit_')) {
            const idx = parseInt(imgModalType.split('_')[2]);
            galleryItems[idx].url = urlToSave;
            galleryItems = [...galleryItems];
            await actor.update({ [`flags.${MODULE_ID}.combat_gallery`]: galleryItems }, { render: false });
        }
        else {
            const idx = combatForms.findIndex(f => f.id === activeFormId);
            if (idx !== -1) {
                if (imgModalType === 'sil') combatForms[idx].img = urlToSave;
                else combatForms[idx].bg = urlToSave;
                combatForms = [...combatForms];
                saveData();
            }
        }
        showImgModal = false;
    }

    async function updateGalleryItem(idx, field, value) {
        galleryItems[idx][field] = value;
        await actor.update({ [`flags.${MODULE_ID}.combat_gallery`]: galleryItems }, { render: false });
    }
    async function removeGalleryItem(id) {
        galleryItems = galleryItems.filter(i => i.id !== id);
        await actor.update({ [`flags.${MODULE_ID}.combat_gallery`]: galleryItems }, { render: false });
    }

    // --- CORREÇÃO DO ADD E DEL LIMB ---
    async function addLimb() {
        const newLimb = { id: foundry.utils.randomID(), name: 'NOVO', loc: '0', hp: 3, lar:0, har:0, killing:0, shock:0, trauma:[], x: 50, y: 50, nonPhysicalDef: false };
        const idx = combatForms.findIndex(f => f.id === activeFormId);
        if (idx !== -1) {
            combatForms[idx].limbs.push(newLimb);
            triggerReactivity();
        }
    }

    function deleteLimb(limbId) {
        const idx = combatForms.findIndex(f => f.id === activeFormId);
        if (idx !== -1) {
            combatForms[idx].limbs = combatForms[idx].limbs.filter(l => l.id !== limbId);
            if (selectedLimbId === limbId) selectedLimbId = null;
            triggerReactivity();
        }
    }

    function getSlotState(limb, i) {
        const t = limb.trauma.find(x => x.index === i);
        if (t) return { status: 'trauma', data: traumaDB[t.type] || traumaDB['bullet'], id: t.id };
        if (i < limb.killing) return { status: 'killing' };
        if (i < (limb.killing + limb.shock)) return { status: 'shock' };
        return { status: 'empty' };
    }
</script>
<div class="body-dashboard" style="
    --c-primary: {theme.vars['--c-primary']};
    --c-bg: {theme.vars['--c-bg']};
    --c-panel: {theme.vars['--c-panel']};
    --c-shock: {theme.vars['--c-shock']};
    --c-kill: {theme.vars['--c-kill']};
    --f-main: {theme.vars['--f-main']};
    --r-node: {theme.vars['--r-node']};
    --r-slot: {theme.vars['--r-slot']};
">
    {@html `<style>${theme.css || ''}</style>`}

    <div class="dash-header">
        <div class="tabs">
            {#each combatForms as form, idx}
                <div class="tab-wrapper" style="display:flex; align-items:center;">
                    <button class="tab {activeFormId === form.id ? 'active trans-mode' : ''}" on:click={() => activeFormId = form.id}>
                        {form.name}
                    </button>
                    {#if editingMode}
                        <button class="btn-ghost" style="margin-left: 5px; color: #ffeb3b; border: none; padding: 2px 5px; font-size: 10px;" on:click={() => promptRenameForm(form.id)} title="Renomear">
                            <i class="fas fa-edit"></i>
                        </button>
                    {/if}
                    {#if editingMode && combatForms.length > 1}
                        <button class="tab-del" on:click|stopPropagation={() => removeForm(form.id)} title="Excluir"><i class="fas fa-times"></i></button>
                    {/if}
                </div>
            {/each}
            {#if editingMode}
                <button class="tab add-tab" on:click={addForm} title="Adicionar Forma">+</button>
            {/if}
            <button class="tab {activeFormId === 'gallery' ? 'active gallery-mode' : ''}" style="margin-left:auto;" on:click={() => activeFormId = 'gallery'}>GALERIA</button>
        </div>
        <div class="tools">
            <div class="pg-combat-badge" title="Potencial de Guerra — Talentos/Memórias: {warPotential.talentsPG} PG | HIs (×4): {warPotential.intrinsicPG} PG | Atributos: {warPotential.statsPG} PG | Perícias: {warPotential.skillsPG} PG" style="display:flex; align-items:center; gap:5px; padding:3px 9px; border-radius:4px; background:rgba(255,170,0,0.12); border:1px solid #ffaa00; color:#ffea00; font-weight:bold; font-size:11px; margin-right:6px; white-space:nowrap;">
                <i class="fas fa-crosshairs"></i> PG: {warPotential.totalPG}
            </div>
            {#if activeFormId !== 'gallery'}
                <button class="tool-btn {activeSet === 1 ? 'on' : ''}" on:click={() => activeSet = 1}>SET 1</button>
                <button class="tool-btn {activeSet === 2 ? 'on' : ''}" on:click={() => activeSet = 2}>SET 2</button>
                <button class="tool-btn {editingMode ? 'on' : ''}" on:click={() => editingMode = !editingMode} title="Modo Edição"><i class="fas fa-edit"></i> EDITAR</button>
            {/if}
            <button class="tool-btn icon-only" on:click={() => showConfig = true} title="Temas"><i class="fas fa-palette"></i></button>
        </div>
    </div>

    <div class="dash-content">
        
        {#if activeFormId === 'gallery'}
            <div class="gallery-area custom-scroll">
                <button class="add-gallery-btn" on:click={() => openImageModal('gallery_new')}>
                    <i class="fas fa-plus"></i> INSERIR NOVA ARTE À GALERIA (LINK WEB)
                </button>
                
                <div class="gallery-grid">
                    {#each galleryItems as item, idx}
                        <div class="gallery-card" transition:scale>
                            <div class="art-frame" on:click={() => openImageModal('gallery_edit_' + idx, item.url)}>
                                <img src={item.url} alt="Arte" />
                                <div class="overlay-hint"><i class="fas fa-link"></i> TROCAR IMAGEM</div>
                            </div>
                            <div class="art-info">
                                <input type="text" class="art-title" bind:value={item.title} on:change={() => updateGalleryItem(idx, 'title', item.title)} placeholder="Título/Tema">
                                <textarea class="art-desc custom-scroll" bind:value={item.desc} on:change={() => updateGalleryItem(idx, 'desc', item.desc)} placeholder="Anotações sobre este visual..."></textarea>
                                <button class="art-del" on:click={() => removeGalleryItem(item.id)}><i class="fas fa-trash"></i> EXCLUIR</button>
                            </div>
                        </div>
                    {/each}
                    {#if galleryItems.length === 0}
                        <div class="empty-gallery">
                            <i class="fas fa-images"></i>
                            <p>Sua galeria está vazia.</p>
                        </div>
                    {/if}
                </div>
            </div>

        {:else}
            <div class="canvas-area" on:dragover|preventDefault on:drop={onCanvasDrop}>
                
                {#if currentBg}
                    <img src={currentBg} class="bg-layer" alt="bg">
                {/if}
                
                <img src={currentImg} class="silhouette-layer" alt="silhouette">

                {#if editingMode}
                    <div class="edit-overlay-controls">
                        <button on:click={() => openImageModal('sil', currentImg)}><i class="fas fa-user"></i> IMG CORPO</button>
                        <button on:click={() => openImageModal('bg', currentBg)}><i class="fas fa-image"></i> IMG FUNDO</button>
                        <button class="add" on:click={addLimb}><i class="fas fa-plus"></i> NOVO MEMBRO</button>
                        <button class="add" on:click={resetLayout} style="background: #ff4444; color: white;"><i class="fas fa-sync"></i> RESETAR LAYOUT</button>
                    </div>
                {/if}

                {#each currentLimbs as limb (limb.id)}
                    <div class="limb-node {selectedLimbId === limb.id ? 'selected' : ''}"
                         style="left: {limb.x}%; top: {limb.y}%;"
                         draggable={editingMode}
                         on:dragstart={(e) => onNodeDragStart(e, limb)}
                         on:click={() => selectedLimbId = limb.id}
                         in:fade>
                        
                        <div class="node-header">
                            {#if editingMode}
                                <input class="mini-edit" bind:value={limb.loc} on:change={triggerReactivity} placeholder="Loc">
                                <input class="mini-edit" bind:value={limb.name} on:change={triggerReactivity}>
                            {:else}
                                <span class="loc">{limb.loc}</span>
                                <span class="name">{limb.name}</span>
                            {/if}
                        </div>

                        <div class="hp-grid">
                            {#each Array(limb.hp) as _, i}
                                {@const slot = getSlotState(limb, i)}
                                <div class="hp-slot {slot.status}"
                                     on:dragover|preventDefault
                                     on:drop|stopPropagation={(e) => onTraumaDrop(e, limb.id, i)}
                                     on:contextmenu|preventDefault|stopPropagation={() => removeTrauma(limb.id, slot.id)}
                                     title={slot.status === 'trauma' ? slot.data.label : ''}>
                                    {#if slot.status === 'trauma'}
                                        <i class="fas fa-biohazard" style="color: {slot.data.color}"></i>
                                    {/if}
                                </div>
                            {/each}
                        </div>

                        <div class="armor-flags">
                            {#if activeSet === 1}
                                {#if limb.lar > 0}<span class="a-flag l" title="Leve">{limb.lar}</span>{/if}
                                {#if limb.har > 0}<span class="a-flag h" title="Pesada (Visual)">{limb.har}</span>{/if}
                            {:else}
                                {#if limb.alt?.lar > 0}<span class="a-flag l" title="Leve">{limb.alt.lar}</span>{/if}
                                {#if limb.alt?.har > 0}<span class="a-flag h" title="Pesada (Visual)">{limb.alt.har}</span>{/if}
                            {/if}
                        </div>
                        
                        {#if editingMode}
                            <button class="node-del" on:click|stopPropagation={() => deleteLimb(limb.id)}>X</button>
                        {/if}
                    </div>
                {/each}
            </div>

            <div class="sidebar custom-scroll">
                
                <div class="mana-module">
                    <div class="mana-head">
                        <span style="color: var(--c-shock); font-weight: bold;">ENERGIA NEXUS</span>
                        <span style="color: #fff;">{localMana} / {maxWillpower}</span>
                    </div>
                    <div class="mana-bar-bg">
                        <div class="mana-bar-fill" style="width: {(localMana / maxWillpower) * 100}%; background: var(--c-shock);"></div>
                    </div>
                    <div class="mana-controls">
                        <button class="m-btn" on:click={() => updateMana(-1)}>-</button>
                        <input type="number" class="m-input" bind:value={localMana} on:change={setMana}>
                        <button class="m-btn" on:click={() => updateMana(1)}>+</button>
                    </div>
                </div>

<div class="calc-box">
                    <div class="calc-title">{selectedLimb ? selectedLimb.name : "SELECIONE ALVO"}</div>
                    {#if selectedLimb}
                        <div class="armor-edit">
                            {#if activeSet === 1}
                                <label>Arm. Leve<input type="number" bind:value={selectedLimb.lar} on:change={triggerReactivity}></label>
                                <label>Arm. Pesada<input type="number" bind:value={selectedLimb.har} on:change={triggerReactivity}></label>
                                <label style="color: #a855f7;">Não-Físico<input type="checkbox" bind:checked={selectedLimb.nonPhysicalDef} on:change={triggerReactivity} class="custom-chk non-phys"></label>
                            {:else}
                                <label>Arm. Leve<input type="number" bind:value={selectedLimb.alt.lar} on:change={triggerReactivity}></label>
                                <label>Arm. Pesada<input type="number" bind:value={selectedLimb.alt.har} on:change={triggerReactivity}></label>
                                <label style="color: #a855f7;">Não-Físico<input type="checkbox" bind:checked={selectedLimb.alt.nonPhysicalDef} on:change={triggerReactivity} class="custom-chk non-phys"></label>
                            {/if}
                            <label>HP Total<input type="number" bind:value={selectedLimb.hp} on:change={triggerReactivity}></label>
                        </div>
                        <div class="dmg-inputs">
                            <div class="grp"><label style="color:var(--c-shock)">Não Letal</label><input type="number" bind:value={inputShock}></div>
                            <div class="grp"><label style="color:var(--c-kill)">Letal</label><input type="number" bind:value={inputKilling}></div>
                            <div class="grp"><label style="color:#00fbff">Perf.</label><input type="number" bind:value={inputPenetration}></div>
                            <div class="grp"><label style="color: #a855f7;">Não-Físico?</label><input type="checkbox" bind:checked={inputNonPhysical} class="custom-chk non-phys"></div>
                            <div class="grp"><label style="color: #f75555;">Engolfar</label><input type="checkbox" bind:checked={inputEngolfar} class="custom-chk engulf"></div>
                        </div>
                        <button class="btn-hit" on:click={applyDamage}>DANO</button>
                        <div class="heal-row" style="display: flex; gap: 5px;">
                            <input type="number" bind:value={inputHeal} placeholder="Cura" style="flex: 1;">
                            <button on:click={applyHeal} class="btn-square-heal">+</button>
                        </div>
                        <div class="heal-row" style="display: flex; gap: 5px; margin-top: 5px;">
                            <input type="number" bind:value={inputRegen} placeholder="Regen" style="border-color: #3b82f6; flex: 1;">
                            <button style="background: #3b82f6; color: #fff;" class="btn-square-heal" on:click={applyRegen} title="Regen Corpo Todo"><i class="fas fa-dna"></i></button>
                        </div>
                    {/if}
                </div>

                <div class="trauma-box">
                    <div class="box-title">
                        <span>CONDIÇÕES & TRAUMAS</span>
                        <button class="add-cond" on:click={() => showTraumaCreator = true}>+</button>
                    </div>
                    <div class="t-list custom-scroll">
                        {#each Object.entries(traumaDB) as [key, data]}
                            <div class="t-item" draggable="true" on:dragstart={(e) => { draggingTrauma = key; }}>
                                <i class="fas fa-virus" style="color: {data.color}"></i>
                                <span class="t-name">{data.label}</span>
                                <button class="t-del" on:click={() => deleteGlobalTrauma(key)}>×</button>
                            </div>
                        {/each}
                    </div>
                </div>
            </div>
        {/if}
    </div>

    {#if showImgModal}
        <div class="modal-overlay" on:click={() => showImgModal = false} transition:fade>
            <div class="modal-win" style="width: 450px;" transition:scale on:click|stopPropagation role="dialog">
                <div class="modal-header" style="background: var(--c-primary); color: #000; padding: 10px; font-weight: bold; display: flex; justify-content: space-between;">
                    <span><i class="fas fa-link"></i> INSERIR LINK DA ARTE</span>
                    <button class="close-btn-clean" on:click={() => showImgModal = false} style="background:none; border:none; cursor:pointer;"><i class="fas fa-times"></i></button>
                </div>
                <div class="modal-body" style="padding: 20px; display:flex; flex-direction:column; gap:10px;">
                    <p style="font-size: 12px; color: #aaa; margin: 0; line-height: 1.4;">Cole um link direto (URL) da internet.</p>
                    <input type="text" bind:value={imgModalUrl} placeholder="https://..." autofocus style="width: 100%; background: #000; border: 1px solid var(--c-primary); color: #fff; padding: 10px;">
                    <button on:click={applyImageUpdate} style="width: 100%; background: var(--c-primary); color: #000; padding: 10px; border: none; font-weight: bold; cursor: pointer;">SALVAR E APLICAR</button>
                </div>
            </div>
        </div>
    {/if}

    {#if showConfig}
        <div class="modal-overlay" on:click={() => showConfig = false}>
            <div class="modal-win" on:click|stopPropagation>
                <h3 style="color: var(--c-primary); margin-top:0;">TEMAS DE COMBATE</h3>
                <div class="theme-list custom-scroll" style="max-height: 300px;">
                    {#each Object.entries(CombatThemes || {}) as [key, val]}
                        <button class="theme-btn {key === currentThemeKey ? 'selected' : ''}" 
                                on:click={async () => {
                                    await game.settings.set(MODULE_ID, 'combatThemeKey', key);
                                    currentThemeKey = key;
                                }}>{val.name}</button>
                    {/each}
                </div>
                <button class="close-btn" on:click={() => showConfig = false}>FECHAR</button>
            </div>
        </div>
    {/if}

    {#if showTraumaCreator}
        <div class="modal-overlay" on:click={() => showTraumaCreator = false}>
            <div class="modal-win trauma-form" on:click|stopPropagation>
                <h3 style="color: var(--c-primary); margin-top:0;">NOVA CONDIÇÃO</h3>
                <input type="text" placeholder="ID (ex: acid)" bind:value={newTrauma.key} style="width:100%; padding:8px; margin-bottom:5px; background:#000; color:#fff; border:1px solid #444;">
                <input type="text" placeholder="Nome (ex: Ácido)" bind:value={newTrauma.label} style="width:100%; padding:8px; margin-bottom:5px; background:#000; color:#fff; border:1px solid #444;">
                <input type="text" placeholder="Desc" bind:value={newTrauma.desc} style="width:100%; padding:8px; margin-bottom:10px; background:#000; color:#fff; border:1px solid #444;">
                <div class="row">
                    <input type="color" bind:value={newTrauma.color} style="height:35px; width:40px; padding:0; cursor:pointer; border:none;">
                    <button on:click={createGlobalTrauma} style="background:var(--c-primary); color:#000; flex:1; border:none; font-weight:bold; cursor:pointer;">SALVAR</button>
                    <button class="close-btn" on:click={() => showTraumaCreator = false} style="flex:1; border:none; cursor:pointer;">CANCEL</button>
                </div>
            </div>
        </div>
    {/if}
</div>

<style>
    /* =========================================
       HERANÇA DE TEMA (O CSS Injection age aqui)
       ========================================= */
    .body-dashboard { display: flex; flex-direction: column; height: 100%; background: var(--c-bg); color: #ccc; font-family: var(--f-main); overflow: hidden; position: relative; }
    .custom-scroll::-webkit-scrollbar { width: 4px; }
    .custom-scroll::-webkit-scrollbar-thumb { background: #333; }

    /* HEADER E ABAS */
    .dash-header { display: flex; justify-content: space-between; background: rgba(0,0,0,0.8); padding: 5px 10px; border-bottom: 2px solid var(--c-primary); z-index: 20; align-items: center; }
    .tabs { display: flex; gap: 5px; flex: 1; align-items: center; overflow-x: auto;}
    .tabs::-webkit-scrollbar { height: 4px; }
    .tabs::-webkit-scrollbar-thumb { background: var(--c-primary); border-radius: 4px; }
    .tab { background: transparent; border: none; border-bottom: 3px solid transparent; color: #888; padding: 10px 15px; cursor: pointer; font-weight: bold; transition: 0.2s;}
    .tab:hover { color: #fff; }
    .tab.active { color: var(--c-primary); border-bottom-color: var(--c-primary); }
    .tab.trans-mode.active { border-color: #a855f7; color: #a855f7; }
    .tab.gallery-mode.active { border-color: #3b82f6; color: #3b82f6; }
    .tab.add-tab { border: 1px dashed #555; padding: 5px 10px; margin-left: 5px; color: #555; border-radius: 4px; display: flex; align-items: center; justify-content: center; flex-grow: 0 !important; flex-shrink: 0 !important; width: 40px !important; max-width: 40px !important; min-width: 40px !important;}
    .tab.add-tab:hover { border-color: var(--c-primary); color: var(--c-primary);}
    .tab-del { background: transparent; border: none; color: #ff3333; cursor: pointer; padding: 5px; font-size: 10px; margin-left: -5px; }
    
    .tools { display: flex; gap: 5px; align-items: center;}
    .tool-btn { height: 32px; min-width: 32px; display: flex; align-items: center; justify-content: center; gap: 5px; background: #222; border: 1px solid #444; color: #ccc; padding: 0 12px; cursor: pointer; font-size: 11px; font-weight: bold; border-radius: 4px; transition: 0.2s;}
    .tool-btn:hover { background: #333; }
    .tool-btn.on { background: var(--c-primary); color: #000; border-color: var(--c-primary); }
    .tool-btn.icon-only { padding: 0; width: 32px; }

    .dash-content { display: flex; flex: 1; overflow: hidden; position: relative; }
    
    /* =========================================
       CANVAS E NODES DA FICHA (COM --r-node E --r-slot)
       ========================================= */
    .canvas-area { flex: 1; position: relative; overflow: hidden; border-right: 1px solid #333; background: #000; }
    .bg-layer { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.5; z-index: 0; pointer-events: none; }
    .silhouette-layer { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; z-index: 1; pointer-events: none; }
    
    .edit-overlay-controls { position: absolute; top: 10px; left: 10px; z-index: 100; display: flex; flex-direction: column; gap: 5px; }
    .edit-overlay-controls button { background: rgba(0,0,0,0.8); color: #fff; border: 1px solid #fff; cursor: pointer; font-size: 10px; padding: 6px 10px; text-align: left; font-weight: bold; border-radius: 4px;}
    .edit-overlay-controls button.add { background: var(--c-primary); color: #000; border: none; }

    /* Aqui a borda dos Membros usa --r-node */
    .limb-node { position: absolute; transform: translate(-50%, -50%); background: var(--c-panel); padding: 5px; min-width: 80px; display: flex; flex-direction: column; gap: 4px; cursor: pointer; transition: 0.2s; border-radius: var(--r-node); z-index: 10; border: 1px solid #444; }
    .limb-node.selected { border-color: var(--c-primary); box-shadow: 0 0 15px rgba(0,0,0,0.5); z-index: 50; }
    .node-header { display: flex; justify-content: space-between; font-size: 10px; }
    .name { font-weight: bold; color: #fff; }
    .loc { color: var(--c-primary); font-weight: bold;}
    .mini-edit { width: 40px; background: #000; border: 1px solid var(--c-primary); color: #fff; font-size: 9px; text-align: center;}
    
    .hp-grid { display: flex; flex-wrap: wrap; gap: 2px; max-width: 100px; }
    /* Aqui as caixas de vida usam --r-slot */
    .hp-slot { width: 14px; height: 14px; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; font-size: 8px; border-radius: var(--r-slot); border: 1px solid #333; }
    .hp-slot.shock { background: var(--c-shock); }
    .hp-slot.killing { background: var(--c-kill); }
    .hp-slot.trauma { background: #000; border: 1px dashed #fff; }

    .armor-flags { display: flex; gap: 2px; position: absolute; top: -10px; right: 0; }
    .a-flag { font-size: 9px; padding: 2px 4px; border-radius: 2px; color: #fff; font-weight: bold; }
    .a-flag.l { background: #004488; }
    .a-flag.h { background: #5b21b6; }
    .node-del { position: absolute; top: -10px; left: -10px; background: red; color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 12px; font-weight: bold; display: flex; align-items: center; justify-content: center; }

    /* =========================================
       SIDEBAR & MANA
       ========================================= */
    .sidebar { width: 240px; background: #08080a; display: flex; flex-direction: column; z-index: 20; }
    
    .mana-module { padding: 15px; border-bottom: 2px solid #222; background: rgba(0, 170, 255, 0.05); }
    .mana-head { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 10px; letter-spacing: 1px; }
    .mana-bar-bg { width: 100%; height: 12px; background: #111; border-radius: 6px; overflow: hidden; border: 1px solid #333; margin-bottom: 10px;}
    .mana-bar-fill { height: 100%; transition: width 0.2s ease-out; box-shadow: 0 0 10px var(--c-shock);}
    .mana-controls { display: flex; align-items: center; justify-content: center; gap: 8px; }
    .m-btn { background: #222; border: 1px solid #444; color: #fff; width: 30px; height: 30px; cursor: pointer; border-radius: 4px; font-weight: bold;}
    .m-btn:hover { background: var(--c-shock); color: #000; border-color: var(--c-shock); }
    .m-input { width: 50px; height: 30px; background: #000; border: 1px solid var(--c-shock); color: #fff; text-align: center; border-radius: 4px; font-weight: bold;}

    .calc-box { padding: 15px; border-bottom: 1px solid #333; }
    .calc-title { font-size: 13px; color: var(--c-primary); font-weight: bold; text-align: center; margin-bottom: 15px; letter-spacing: 1px;}
    .armor-edit, .dmg-inputs, .heal-row { display: flex; gap: 5px; margin-bottom: 10px; }
    .armor-edit label { flex: 1; font-size: 9px; color: #aaa; text-align: center; display: flex; flex-direction: column; gap: 3px; font-weight: bold;}
    .grp { flex: 1; display: flex; flex-direction: column; gap: 3px; }
    .grp label { font-size: 10px; font-weight: bold; text-align: center;}
    input[type="number"] { width: 100%; background: #000; border: 1px solid #444; color: #fff; text-align: center; padding: 6px; outline: none; border-radius: 4px;}
    input[type="number"]:focus { border-color: var(--c-primary); }
    
    .btn-hit { width: 100%; background: var(--c-kill); color: #fff; padding: 10px; margin-bottom: 10px; border: none; font-weight: bold; border-radius: 4px; cursor: pointer; transition: 0.2s;}
    .btn-hit:hover { background: #fff; color: #000; box-shadow: 0 0 15px var(--c-kill);}
    .heal-row button { background: #22c55e; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer; transition: 0.2s;}
    .heal-row button:hover { background: #16a34a; }
    
    .btn-square-heal { width: 32px; height: 32px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; }

    input.custom-chk {
        appearance: none;
        -webkit-appearance: none;
        width: 28px;
        height: 28px;
        background: #000;
        border: 1px solid #444;
        border-radius: 4px;
        cursor: pointer;
        position: relative;
        margin: 2px auto 0 auto;
        display: block;
    }
    input.custom-chk:checked::after {
        content: '✔';
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 16px;
        color: #fff;
    }
    input.custom-chk.non-phys:checked { background: rgba(168, 85, 247, 0.2); border-color: #a855f7; }
    input.custom-chk.non-phys:checked::after { color: #a855f7; }
    input.custom-chk.engulf:checked { background: rgba(247, 85, 85, 0.2); border-color: #f75555; }
    input.custom-chk.engulf:checked::after { color: #f75555; }

    .trauma-box { flex: 1; padding: 15px; background: rgba(0,0,0,0.3); display: flex; flex-direction: column; }
    .box-title { display: flex; justify-content: space-between; border-bottom: 1px solid #333; margin-bottom: 10px; color: #ccc; font-size: 10px; font-weight: bold; padding-bottom: 5px;}
    .add-cond { background: transparent; color: var(--c-primary); border: 1px solid var(--c-primary); padding: 2px 6px; cursor: pointer; border-radius: 4px;}
    .add-cond:hover { background: var(--c-primary); color: #000; }
    .t-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .t-item { background: #111; padding: 10px; display: flex; align-items: center; gap: 10px; cursor: grab; border: 1px solid #333; border-radius: 4px;}
    .t-item:hover { border-color: #fff; }
    .t-name { font-weight: bold; font-size: 11px; }
    .t-del { background: none; color: #555; margin-left: auto; border: none; cursor: pointer;} 
    .t-del:hover { color: red; }

    /* =========================================
       GALERIA DE ARTES
       ========================================= */
    .gallery-area { flex: 1; padding: 20px; overflow-y: auto; background: rgba(0,0,0,0.5); display: flex; flex-direction: column; gap: 20px;}
    .add-gallery-btn { padding: 15px; background: rgba(255,255,255,0.05); border: 1px dashed var(--c-primary); color: var(--c-primary); font-size: 13px; font-weight: bold; cursor: pointer; border-radius: 4px; transition: 0.2s;}
    .add-gallery-btn:hover { background: var(--c-primary); color: #000; }
    
    .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
    .gallery-card { background: #08080a; border: 1px solid #333; border-radius: 6px; display: flex; flex-direction: column; overflow: hidden;}
    .art-frame { height: 220px; background: #000; position: relative; cursor: pointer; display: flex; align-items: center; justify-content: center; overflow: hidden; border-bottom: 2px solid var(--c-primary);}
    .art-frame img { max-width: 100%; max-height: 100%; object-fit: contain; transition: 0.3s; }
    .overlay-hint { position: absolute; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: bold; opacity: 0; transition: 0.3s; letter-spacing: 1px;}
    .art-frame:hover .overlay-hint { opacity: 1; }
    .art-frame:hover img { transform: scale(1.05); }
    
    .art-info { padding: 15px; display: flex; flex-direction: column; gap: 10px; flex: 1;}
    .art-title { background: transparent; border: none; border-bottom: 1px solid #444; color: #fff; font-size: 16px; font-weight: bold; padding: 5px; outline: none; width: 100%;}
    .art-title:focus { border-color: var(--c-primary); }
    .art-desc { background: rgba(0,0,0,0.5); border: 1px solid #333; color: #ccc; font-size: 12px; padding: 10px; border-radius: 4px; resize: none; min-height: 80px; outline: none; width: 100%;}
    .art-del { background: transparent; border: 1px solid #555; color: #888; padding: 8px; cursor: pointer; border-radius: 4px; font-weight: bold; transition: 0.2s;}
    .art-del:hover { background: #ff3333; color: #fff; border-color: #ff3333;}
    
    .empty-gallery { grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 50px; color: #555; text-align: center; gap: 15px;}

    /* MODALS & OVERLAYS */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.9); display: flex; align-items: center; justify-content: center; z-index: 200; backdrop-filter: blur(2px);}
    .modal-win { background: #0a0a0c; border: 1px solid var(--c-primary); width: 350px; max-width: 90vw; display: flex; flex-direction: column; border-radius: 6px; box-shadow: 0 10px 40px rgba(0,0,0,0.8); overflow: hidden;}
    .theme-list { display: flex; flex-direction: column; gap: 5px; padding: 20px;}
    .theme-btn { padding: 12px; background: #111; border: 1px solid #333; color: #ccc; text-align: left; cursor: pointer; border-radius: 4px; transition: 0.2s; font-weight: bold;}
    .theme-btn:hover { border-color: var(--c-primary); }
    .theme-btn.selected { background: var(--c-primary); color: #000; border-color: var(--c-primary); }
    .close-btn { width: 100%; padding: 12px; background: #222; border: none; border-top: 1px solid #333; color: #fff; cursor: pointer; font-weight: bold;}
    .close-btn:hover { background: #ff3333; }

    /* =========================================
       RESPONSIVIDADE (MOBILE)
       ========================================= */
    @media (max-width: 800px) {
        .dash-content { flex-direction: column; overflow-y: auto;}
        .canvas-area { min-height: 60vh; border-right: none; border-bottom: 2px solid var(--c-primary); flex: none;}
        .sidebar { width: 100%; height: auto; flex: none;}
        .gallery-grid { grid-template-columns: 1fr; }
        .edit-overlay-controls { flex-direction: row; flex-wrap: wrap; }
    }
</style>