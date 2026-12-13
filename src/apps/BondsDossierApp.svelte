<script>
    import { onMount, onDestroy } from 'svelte';
    import { fade, scale } from 'svelte/transition';
    import { BondsDossierDB, BOARD_THEME_PRESETS } from '../database/BondsDossierDB.js';

    export let actor;
    export let themeColor = "#00ff41";

    const FALLBACK_IMG = "icons/svg/mystery-man.svg";

    let boards = [];
    let selectedBoardId = "";
    let entries = [];
    let searchableEntities = [];

    let searchAddQuery = "";
    let filterListQuery = "";
    let showSearchDropdown = false;

    let activeDossierIndex = null;
    let draftDossier = {};
    let manualNameInput = "";

    let hookBoardsId;
    let hookActorId;

    $: activeBoard = boards.find(b => b.id === selectedBoardId) || boards[0] || null;
    $: preset = BOARD_THEME_PRESETS[activeBoard?.themePreset || "inherit"] || BOARD_THEME_PRESETS.inherit;
    $: primaryCol = activeBoard?.themePreset === "inherit" ? themeColor : (activeBoard?.customPrimary || preset.primary);
    $: accentCol = activeBoard?.themePreset === "inherit" ? themeColor : (activeBoard?.customAccent || preset.accent);

    $: filteredEntries = entries.filter(e => {
        const q = filterListQuery.trim().toLowerCase();
        if (!q) return true;
        return (e.name || "").toLowerCase().includes(q) ||
            Object.values(e.dossier || {}).some(v => String(v || "").toLowerCase().includes(q));
    });

    $: searchMatches = (() => {
        const q = searchAddQuery.trim().toLowerCase();
        if (!q) return [];
        return searchableEntities
            .filter(item =>
                item.name.toLowerCase().includes(q) ||
                (item.cargo || "").toLowerCase().includes(q) ||
                (item.source || "").toLowerCase().includes(q)
            )
            .slice(0, 15);
    })();

    async function loadAll() {
        boards = BondsDossierDB.getVisibleBoardsForActor(actor, game.user);
        searchableEntities = BondsDossierDB.getSearchableEntities();
        if (!selectedBoardId || !boards.some(b => b.id === selectedBoardId)) {
            // Prioriza Castelo Invertido se a ficha for .theme-stp ou já tiver dados lá
            const castelo = boards.find(b => b.id === "castelo_invertido");
            const actorTheme = actor?.flags?.["multiversus-rpg"]?.sheetConfig?.theme;
            if (castelo && (actorTheme === "stp" || actor?.getFlag("multiversus-rpg", "casteloInvertido")?.length > 0)) {
                selectedBoardId = castelo.id;
            } else {
                selectedBoardId = boards[0]?.id || "";
            }
        }
        await loadBoardEntries();
    }

    async function loadBoardEntries() {
        if (!activeBoard || !actor) {
            entries = [];
            return;
        }
        entries = await BondsDossierDB.getActorEntries(actor, activeBoard);
    }

    async function switchBoard(id) {
        selectedBoardId = id;
        activeDossierIndex = null;
        searchAddQuery = "";
        showSearchDropdown = false;
        await loadBoardEntries();
    }

    async function stepBond(entryId, axisId, delta) {
        if (!actor?.isOwner) return ui.notifications.warn("Sem permissão para editar esta ficha.");
        const idx = entries.findIndex(e => e.id === entryId);
        if (idx === -1) return;
        const currentVal = Number(entries[idx].bonds?.[axisId] || 0);
        entries[idx].bonds[axisId] = currentVal + delta;
        entries = [...entries];
        await BondsDossierDB.saveActorEntries(actor, activeBoard, entries);
    }

    async function addEntityToBoard(entity) {
        if (!actor?.isOwner) return ui.notifications.warn("Sem permissão para editar esta ficha.");
        const already = entries.some(e =>
            (entity.actorId && e.actorId === entity.actorId) ||
            e.name.toLowerCase().trim() === entity.name.toLowerCase().trim()
        );
        if (already) {
            ui.notifications.info(`${entity.name} já está na lista.`);
            searchAddQuery = "";
            showSearchDropdown = false;
            return;
        }

        const bonds = {};
        for (const ax of (activeBoard.axes || [])) bonds[ax.id] = 0;

        const dossier = {};
        for (const f of (activeBoard.dossierFields || [])) {
            if (f.id === "cargo" && entity.cargo) dossier[f.id] = entity.cargo;
            else if (f.id === "lore" && entity.lore) dossier[f.id] = entity.lore;
            else dossier[f.id] = "";
        }

        const newEntry = {
            id: foundry.utils.randomID(),
            actorId: entity.actorId || null,
            name: entity.name,
            img: entity.img || FALLBACK_IMG,
            bonds,
            dossier,
            notes: ""
        };

        entries = [newEntry, ...entries];
        await BondsDossierDB.saveActorEntries(actor, activeBoard, entries);
        searchAddQuery = "";
        showSearchDropdown = false;
        ui.notifications.info(`${entity.name} adicionado(a) a ${activeBoard.name}!`);
    }

    async function addManualEntity() {
        const name = (manualNameInput || searchAddQuery).trim();
        if (!name) return;
        await addEntityToBoard({ actorId: null, name, img: FALLBACK_IMG, cargo: "", lore: "" });
        manualNameInput = "";
    }

    async function removeEntry(entryId) {
        if (!actor?.isOwner) return ui.notifications.warn("Sem permissão para editar esta ficha.");
        entries = entries.filter(e => e.id !== entryId);
        await BondsDossierDB.saveActorEntries(actor, activeBoard, entries);
    }

    function openDossier(entryId) {
        const idx = entries.findIndex(e => e.id === entryId);
        if (idx === -1) return;
        activeDossierIndex = idx;
        draftDossier = { ...(entries[idx].dossier || {}) };
    }

    async function saveDossier() {
        if (activeDossierIndex === null || !entries[activeDossierIndex]) return;
        if (!actor?.isOwner) return ui.notifications.warn("Sem permissão para editar esta ficha.");
        entries[activeDossierIndex].dossier = { ...draftDossier };
        entries[activeDossierIndex].notes = draftDossier.manipulacao || draftDossier.notas || "";
        entries = [...entries];
        await BondsDossierDB.saveActorEntries(actor, activeBoard, entries);
        ui.notifications.info(`Dossiê de ${entries[activeDossierIndex].name} salvo!`);
        activeDossierIndex = null;
    }

    function countFilled(entry) {
        const fields = activeBoard?.dossierFields || [];
        return fields.filter(f => String(entry.dossier?.[f.id] || "").trim().length > 0).length;
    }

    function formatBondVal(v) {
        const n = Number(v || 0);
        return n > 0 ? `+${n}` : `${n}`;
    }

    onMount(() => {
        loadAll();
        hookBoardsId = Hooks.on("nexusBondBoardsUpdated", () => loadAll());
        hookActorId = Hooks.on("updateActor", (doc) => {
            if (doc.id === actor?.id) loadBoardEntries();
        });
    });

    onDestroy(() => {
        if (hookBoardsId) Hooks.off("nexusBondBoardsUpdated", hookBoardsId);
        if (hookActorId) Hooks.off("updateActor", hookActorId);
    });
</script>

<div
    class="bonds-shell"
    style="
        --bd-bg: {preset.bg};
        --bd-card: {preset.cardBg};
        --bd-pri: {primaryCol};
        --bd-acc: {accentCol};
        --bd-txt: {preset.text};
        --bd-fhead: {preset.fontHead};
        --bd-fbody: {preset.fontBody};
    "
>
    {#if boards.length > 1}
        <nav class="boards-tabs">
            {#each boards as b (b.id)}
                <button
                    type="button"
                    class="board-tab-btn"
                    class:active={b.id === activeBoard?.id}
                    on:click={() => switchBoard(b.id)}
                >
                    <i class="fas {b.icon || 'fa-project-diagram'}"></i>
                    <span>{b.name}</span>
                </button>
            {/each}
        </nav>
    {/if}

    {#if activeBoard}
        <div class="bd-wrapper">
            <header class="bd-header">
                <h2><i class="fas {activeBoard.icon || 'fa-chess-rook'}"></i> {activeBoard.headerTitle || activeBoard.name}</h2>
                {#if activeBoard.subtitle}
                    <small>{activeBoard.subtitle}</small>
                {/if}
            </header>

            {#if activeBoard.axes && activeBoard.axes.length > 0}
                <div class="bd-rules-bar" style="grid-template-columns: repeat({Math.min(activeBoard.axes.length, 3)}, 1fr);">
                    {#each activeBoard.axes as ax}
                        <div class="bd-rule-box">
                            <strong style="color: {ax.color};">
                                <i class="fas {ax.icon || 'fa-circle'}"></i> {ax.label.toUpperCase()}
                            </strong>
                            <span>{ax.ruleDesc || "Vínculo positivo (+) ou negativo (-)."}</span>
                        </div>
                    {/each}
                </div>
            {/if}

            <div class="bd-controls-row">
                <div class="bd-search-add">
                    <i class="fas fa-user-plus"></i>
                    <input
                        type="text"
                        bind:value={searchAddQuery}
                        on:focus={() => showSearchDropdown = true}
                        on:input={() => showSearchDropdown = true}
                        placeholder="Pesquisar no Foundry, Central MV (Atlas) ou adicionar nome..."
                        autocomplete="off"
                    />
                    {#if searchAddQuery.trim()}
                        <button type="button" class="bd-quick-add" on:click={addManualEntity} title="Adicionar como entrada manual">
                            + Criar
                        </button>
                    {/if}

                    {#if showSearchDropdown && searchAddQuery.trim()}
                        <div class="bd-search-dropdown" transition:fade={{ duration: 100 }}>
                            {#each searchMatches as match}
                                {@const already = entries.some(e => (match.actorId && e.actorId === match.actorId) || e.name.toLowerCase() === match.name.toLowerCase())}
                                <button type="button" class="bd-search-item" on:click={() => addEntityToBoard(match)}>
                                    <img src={match.img || FALLBACK_IMG} alt={match.name} />
                                    <div class="bd-s-meta">
                                        <span class="bd-s-name">{match.name}</span>
                                        <span class="bd-s-sub">{match.source}{match.cargo ? ` • ${match.cargo}` : ''}</span>
                                    </div>
                                    <span class="bd-s-act" class:added={already}>
                                        {already ? '✔ Na lista' : '+ Adicionar'}
                                    </span>
                                </button>
                            {/each}
                            {#if searchMatches.length === 0}
                                <div class="bd-search-empty">
                                    Nenhum registro encontrado. Clique em <strong>+ Criar</strong> para adicionar "{searchAddQuery.trim()}" manualmente.
                                </div>
                            {/if}
                        </div>
                    {/if}
                </div>

                <div class="bd-filter-box">
                    <i class="fas fa-filter"></i>
                    <input type="text" bind:value={filterListQuery} placeholder="Filtrar lista..." />
                </div>
            </div>

            <div class="bd-list custom-scroll" on:click={() => showSearchDropdown = false}>
                {#each filteredEntries as npc (npc.id)}
                    {@const filled = countFilled(npc)}
                    {@const totalFields = (activeBoard.dossierFields || []).length}
                    <div class="bd-card">
                        <div class="bd-npc-info">
                            <img src={npc.img || FALLBACK_IMG} alt={npc.name} class="bd-npc-img" />
                            <div class="bd-npc-text">
                                <span class="bd-npc-name" title={npc.name}>{npc.name}</span>
                                {#if npc.dossier?.cargo}
                                    <span class="bd-npc-cargo">{npc.dossier.cargo}</span>
                                {/if}
                            </div>
                        </div>

                        <div class="bd-bonds-group">
                            {#each (activeBoard.axes || []) as ax}
                                {@const val = Number(npc.bonds?.[ax.id] || 0)}
                                <div class="bd-bond-box" title={ax.label}>
                                    <span class="bd-bond-icon" style="color: {ax.color};">
                                        <i class="fas {ax.icon || 'fa-circle'}"></i>
                                    </span>
                                    <button type="button" class="bd-step-btn" on:click={() => stepBond(npc.id, ax.id, -1)}>-</button>
                                    <span class="bd-bond-val" class:pos={val > 0} class:neg={val < 0}>
                                        {formatBondVal(val)}
                                    </span>
                                    <button type="button" class="bd-step-btn" on:click={() => stepBond(npc.id, ax.id, 1)}>+</button>
                                </div>
                            {/each}
                        </div>

                        <div class="bd-actions">
                            <button
                                type="button"
                                class="bd-note-btn"
                                class:has-notes={filled > 0}
                                on:click={() => openDossier(npc.id)}
                                title="Abrir Dossiê de Inteligência"
                            >
                                <i class="fas fa-scroll"></i>
                                <span>{filled}/{totalFields}</span>
                            </button>
                            <button
                                type="button"
                                class="bd-del-btn"
                                on:click={() => removeEntry(npc.id)}
                                title="Remover da lista"
                            >
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </div>
                {/each}

                {#if filteredEntries.length === 0}
                    <div class="bd-empty">
                        Nenhum vínculo registrado neste quadro ainda. Use a barra acima para buscar fichas do Foundry, NPCs/Facções da Central MV (Atlas) ou criar um registro manual.
                    </div>
                {/if}
            </div>
        </div>
    {:else}
        <div class="bd-empty">Nenhum quadro de vínculos disponível para esta ficha.</div>
    {/if}

    <!-- MODAL DE DOSSIÊ -->
    {#if activeDossierIndex !== null && entries[activeDossierIndex]}
        {@const targetNpc = entries[activeDossierIndex]}
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div class="bd-modal-backdrop" on:click={() => activeDossierIndex = null} transition:fade={{ duration: 150 }}>
            <div class="bd-modal" on:click|stopPropagation transition:scale={{ duration: 150 }}>
                <header class="bd-modal-head">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <img src={targetNpc.img || FALLBACK_IMG} alt={targetNpc.name} class="bd-modal-avatar" />
                        <div>
                            <h3>DOSSIÊ — {targetNpc.name}</h3>
                            <small>{activeBoard.name}</small>
                        </div>
                    </div>
                    <button type="button" class="bd-modal-close" on:click={() => activeDossierIndex = null}>
                        <i class="fas fa-times"></i>
                    </button>
                </header>

                <div class="bd-modal-body custom-scroll">
                    {#each (activeBoard.dossierFields || []) as field}
                        <div class="bd-field-group">
                            <label style="color: {field.color || 'var(--bd-pri)'};">{field.label}</label>
                            {#if field.type === 'text'}
                                <input type="text" bind:value={draftDossier[field.id]} placeholder="..." />
                            {:else}
                                <textarea rows="3" bind:value={draftDossier[field.id]} placeholder="..."></textarea>
                            {/if}
                        </div>
                    {/each}
                </div>

                <footer class="bd-modal-foot">
                    <button type="button" class="bd-cancel-btn" on:click={() => activeDossierIndex = null}>Cancelar</button>
                    <button type="button" class="bd-save-btn" on:click={saveDossier}>
                        <i class="fas fa-save"></i> Salvar Dossiê
                    </button>
                </footer>
            </div>
        </div>
    {/if}
</div>

<style>
    .bonds-shell {
        height: 100%;
        width: 100%;
        display: flex;
        flex-direction: column;
        background: var(--bd-bg);
        color: var(--bd-txt);
        font-family: var(--bd-fbody);
        overflow: hidden;
        position: relative;
    }

    .boards-tabs {
        display: flex;
        gap: 6px;
        padding: 8px 12px;
        background: rgba(0, 0, 0, 0.65);
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
        overflow-x: auto;
        flex-shrink: 0;
    }

    .board-tab-btn {
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #cbd5e1;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-family: var(--bd-fhead);
        font-size: 11px;
        font-weight: bold;
        display: flex;
        align-items: center;
        gap: 6px;
        white-space: nowrap;
        transition: 0.2s;
    }

    .board-tab-btn.active {
        background: var(--bd-pri);
        color: #000;
        border-color: var(--bd-pri);
        box-shadow: 0 0 12px rgba(255, 255, 255, 0.2);
    }

    .bd-wrapper {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 14px;
        min-height: 0;
        overflow: hidden;
    }

    .bd-header {
        text-align: center;
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
        padding-bottom: 8px;
    }
    .bd-header h2 {
        margin: 0;
        font-family: var(--bd-fhead);
        color: var(--bd-pri);
        font-size: 19px;
        letter-spacing: 1.5px;
        text-shadow: 0 0 10px var(--bd-acc);
    }
    .bd-header small {
        font-size: 12px;
        opacity: 0.78;
    }

    .bd-rules-bar {
        display: grid;
        gap: 8px;
        background: rgba(0, 0, 0, 0.55);
        border: 1px solid rgba(255, 255, 255, 0.15);
        padding: 8px 10px;
        border-radius: 5px;
        font-size: 12px;
    }
    .bd-rule-box strong {
        display: block;
        font-family: var(--bd-fhead);
        font-size: 11px;
        margin-bottom: 2px;
    }

    .bd-controls-row {
        display: flex;
        gap: 8px;
        align-items: center;
    }

    .bd-search-add {
        flex: 2;
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(0, 0, 0, 0.75);
        border: 1px solid var(--bd-pri);
        border-radius: 4px;
        padding: 4px 8px;
    }

    .bd-search-add input, .bd-filter-box input {
        flex: 1;
        background: transparent;
        border: none;
        color: #fff;
        font-family: inherit;
        font-size: 13px;
        outline: none;
    }

    .bd-quick-add {
        background: var(--bd-pri);
        color: #000;
        border: none;
        padding: 3px 8px;
        border-radius: 3px;
        font-weight: bold;
        font-size: 11px;
        cursor: pointer;
    }

    .bd-filter-box {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(0, 0, 0, 0.6);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 4px;
        padding: 4px 8px;
    }

    .bd-search-dropdown {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        right: 0;
        background: #0d080c;
        border: 1px solid var(--bd-pri);
        border-radius: 5px;
        max-height: 230px;
        overflow-y: auto;
        z-index: 500;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.95);
    }

    .bd-search-item {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 10px;
        background: transparent;
        border: none;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        color: #fff;
        cursor: pointer;
        text-align: left;
        font-family: inherit;
    }
    .bd-search-item:hover {
        background: rgba(255, 255, 255, 0.08);
    }
    .bd-search-item img {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        object-fit: cover;
        border: 1px solid var(--bd-pri);
    }
    .bd-s-meta { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .bd-s-name { font-weight: bold; font-size: 13px; }
    .bd-s-sub { font-size: 10px; color: #94a3b8; }
    .bd-s-act { font-size: 11px; color: var(--bd-pri); font-weight: bold; }
    .bd-s-act.added { color: #22c55e; }
    .bd-search-empty { padding: 10px; font-size: 12px; color: #94a3b8; text-align: center; }

    .bd-list {
        flex: 1;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-right: 4px;
    }

    .bd-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        background: var(--bd-card);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-left: 3px solid var(--bd-acc);
        border-radius: 5px;
        padding: 8px 12px;
    }

    .bd-npc-info {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1;
        min-width: 0;
    }

    .bd-npc-img {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        object-fit: cover;
        border: 1.5px solid var(--bd-pri);
        flex-shrink: 0;
    }

    .bd-npc-text { display: flex; flex-direction: column; min-width: 0; }
    .bd-npc-name {
        font-family: var(--bd-fhead);
        font-size: 13px;
        font-weight: bold;
        color: #fff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .bd-npc-cargo {
        font-size: 11px;
        color: var(--bd-pri);
        opacity: 0.85;
    }

    .bd-bonds-group {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }

    .bd-bond-box {
        display: flex;
        align-items: center;
        gap: 5px;
        background: rgba(0, 0, 0, 0.55);
        border: 1px solid rgba(255, 255, 255, 0.18);
        padding: 4px 7px;
        border-radius: 4px;
    }

    .bd-bond-icon { font-size: 13px; width: 16px; text-align: center; }
    .bd-bond-val {
        font-family: var(--bd-fhead);
        font-size: 13px;
        font-weight: bold;
        min-width: 24px;
        text-align: center;
        color: #9ca3af;
    }
    .bd-bond-val.pos { color: #22c55e; }
    .bd-bond-val.neg { color: #ef4444; }

    .bd-step-btn {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: var(--bd-pri);
        width: 20px;
        height: 20px;
        border-radius: 3px;
        cursor: pointer;
        font-weight: bold;
        padding: 0;
        line-height: 16px;
    }
    .bd-step-btn:hover { background: var(--bd-acc); color: #fff; }

    .bd-actions { display: flex; gap: 6px; align-items: center; }
    .bd-note-btn {
        background: rgba(0, 0, 0, 0.5);
        border: 1px solid var(--bd-pri);
        color: var(--bd-pri);
        padding: 5px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        display: flex;
        align-items: center;
        gap: 4px;
    }
    .bd-note-btn.has-notes {
        background: var(--bd-acc);
        color: #fff;
        border-color: var(--bd-pri);
    }

    .bd-del-btn {
        background: transparent;
        border: 1px solid #555;
        color: #888;
        padding: 5px 7px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
    }
    .bd-del-btn:hover { border-color: #ef4444; color: #ef4444; }

    .bd-empty {
        text-align: center;
        padding: 30px 20px;
        color: #94a3b8;
        font-size: 13px;
        border: 1px dashed rgba(255, 255, 255, 0.15);
        border-radius: 6px;
    }

    /* MODAL DOSSIÊ */
    .bd-modal-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        padding: 16px;
    }

    .bd-modal {
        width: 540px;
        max-width: 100%;
        max-height: 92%;
        background: #0b070a;
        border: 1.5px solid var(--bd-pri);
        border-radius: 6px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 0 35px rgba(0, 0, 0, 0.95);
    }

    .bd-modal-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 14px;
        background: rgba(0, 0, 0, 0.7);
        border-bottom: 1px solid var(--bd-pri);
    }
    .bd-modal-head h3 { margin: 0; font-family: var(--bd-fhead); font-size: 14px; color: var(--bd-pri); }
    .bd-modal-head small { font-size: 11px; opacity: 0.7; }
    .bd-modal-avatar { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1px solid var(--bd-pri); }
    .bd-modal-close { background: transparent; border: none; color: #fff; cursor: pointer; font-size: 15px; }

    .bd-modal-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .bd-field-group { display: flex; flex-direction: column; gap: 4px; }
    .bd-field-group label { font-size: 12px; font-weight: bold; }
    .bd-field-group input, .bd-field-group textarea {
        width: 100%;
        box-sizing: border-box;
        background: #050305;
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #fff;
        padding: 7px 9px;
        border-radius: 4px;
        font-family: inherit;
        font-size: 13px;
        resize: vertical;
    }

    .bd-modal-foot {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding: 10px 14px;
        background: rgba(0, 0, 0, 0.65);
        border-top: 1px solid rgba(255, 255, 255, 0.12);
    }
    .bd-cancel-btn {
        background: transparent;
        border: 1px solid #666;
        color: #ccc;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
    }
    .bd-save-btn {
        background: var(--bd-pri);
        border: none;
        color: #000;
        padding: 6px 14px;
        border-radius: 4px;
        font-weight: bold;
        cursor: pointer;
    }
</style>
