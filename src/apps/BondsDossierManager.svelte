<script>
    import { onMount, onDestroy } from 'svelte';
    import { fade } from 'svelte/transition';
    import { BondsDossierDB, BOARD_THEME_PRESETS, DEFAULT_BOARDS } from '../database/BondsDossierDB.js';
    import { SHEET_THEMES } from '../data/SheetThemeDB.js';
    import { EXTENSION_GROUPS, SecurityLayer } from '../extensions/SecurityLayer.js';

    let topTab = 'boards'; // 'boards' | 'extensions'
    let boards = {};
    let selectedId = 'castelo_invertido';
    let isCreating = false;
    let draft = null;
    let newInitialNpc = '';
    let newThemeTag = '';

    let extConfig = {};
    let hookId;

    function refresh() {
        boards = BondsDossierDB.getBoards();
        const cfg = {};
        for (const k of Object.keys(EXTENSION_GROUPS)) {
            cfg[k] = SecurityLayer.isGroupEnabled(k);
        }
        extConfig = cfg;
    }

    function selectBoard(id) {
        isCreating = false;
        selectedId = id;
        const src = boards[id];
        if (src) draft = JSON.parse(JSON.stringify(src));
    }

    function startNewBoard() {
        isCreating = true;
        const newId = `quadro_${Math.floor(Math.random() * 900 + 100)}`;
        selectedId = newId;
        draft = {
            id: newId,
            name: "Novo Quadro de Vínculos",
            headerTitle: "◈ NOVO QUADRO DE VÍNCULOS ◈",
            subtitle: "Relações, Alianças e Dossiês de Inteligência",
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
                { id: "afinidade", label: "Afinidade", icon: "fa-heart", color: "#22c55e", ruleDesc: "Relação positiva ou negativa." }
            ],
            dossierFields: [
                { id: "cargo", label: "Cargo / Facção", type: "text", color: "#00e5ff" },
                { id: "lore", label: "Segredos & Histórico", type: "textarea", color: "#cbd5e1" },
                { id: "notas", label: "Notas Estratégicas", type: "textarea", color: "#fbbf24" }
            ],
            initialNpcs: [],
            isBuiltin: false
        };
    }

    function addAxis() {
        if (!draft) return;
        const id = `eixo_${draft.axes.length + 1}_${foundry.utils.randomID(3).toLowerCase()}`;
        draft.axes = [...draft.axes, { id, label: "Novo Eixo", icon: "fa-star", color: "#00e5ff", ruleDesc: "Descrição do vínculo." }];
    }

    function removeAxis(idx) {
        draft.axes = draft.axes.filter((_, i) => i !== idx);
    }

    function addDossierField() {
        if (!draft) return;
        const id = `campo_${draft.dossierFields.length + 1}_${foundry.utils.randomID(3).toLowerCase()}`;
        draft.dossierFields = [...draft.dossierFields, { id, label: "Novo Campo", type: "textarea", color: "#d4af37" }];
    }

    function removeDossierField(idx) {
        draft.dossierFields = draft.dossierFields.filter((_, i) => i !== idx);
    }

    function addInitialNpc() {
        const val = newInitialNpc.trim();
        if (!val || !draft) return;
        if (!draft.initialNpcs.includes(val)) {
            draft.initialNpcs = [...draft.initialNpcs, val];
        }
        newInitialNpc = "";
    }

    function removeInitialNpc(name) {
        draft.initialNpcs = draft.initialNpcs.filter(n => n !== name);
    }

    function toggleAllowedTheme(tKey) {
        if (!draft) return;
        if (draft.allowedThemes.includes(tKey)) {
            draft.allowedThemes = draft.allowedThemes.filter(x => x !== tKey);
        } else {
            draft.allowedThemes = [...draft.allowedThemes, tKey];
        }
    }

    function addCustomThemeTag() {
        const clean = newThemeTag.trim().toLowerCase().replace(/^theme-/, '');
        if (!clean || !draft) return;
        if (!draft.allowedThemes.includes(clean)) {
            draft.allowedThemes = [...draft.allowedThemes, clean];
        }
        newThemeTag = "";
    }

    function toggleAllowedActor(actorId) {
        if (!draft) return;
        if (draft.allowedActorIds.includes(actorId)) {
            draft.allowedActorIds = draft.allowedActorIds.filter(x => x !== actorId);
        } else {
            draft.allowedActorIds = [...draft.allowedActorIds, actorId];
        }
    }

    function toggleAllowedUser(userId) {
        if (!draft) return;
        if (draft.allowedUserIds.includes(userId)) {
            draft.allowedUserIds = draft.allowedUserIds.filter(x => x !== userId);
        } else {
            draft.allowedUserIds = [...draft.allowedUserIds, userId];
        }
    }

    async function saveBoard() {
        if (!draft?.id?.trim()) return ui.notifications.warn("Defina um ID válido.");
        await BondsDossierDB.saveBoard(draft);
        refresh();
        selectBoard(draft.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
        ui.notifications.info(`Quadro [${draft.name}] salvo e sincronizado!`);
    }

    async function resetOrDelete() {
        if (isCreating) {
            selectBoard('castelo_invertido');
            return;
        }
        const id = selectedId;
        await BondsDossierDB.deleteOrResetBoard(id);
        refresh();
        selectBoard(DEFAULT_BOARDS[id] ? id : 'castelo_invertido');
        ui.notifications.info(DEFAULT_BOARDS[id] ? "Quadro restaurado para o padrão." : "Quadro removido.");
    }

    async function toggleExtGroup(groupId) {
        const next = !extConfig[groupId];
        extConfig[groupId] = next;
        await SecurityLayer.setGroupEnabled(groupId, next);
        ui.notifications.info(`Extensão atualizada. Recarregue (F5) se desejar aplicar desativação imediata.`);
    }

    onMount(() => {
        refresh();
        selectBoard('castelo_invertido');
        hookId = Hooks.on("nexusBondBoardsUpdated", () => refresh());
    });

    onDestroy(() => {
        if (hookId) Hooks.off("nexusBondBoardsUpdated", hookId);
    });

    $: securityStats = window._mvFloodGuardStats || { queued: 0, deduped: 0, blockedNonGM: 0, safeMerged: 0 };
</script>

<div class="bm-root" in:fade={{ duration: 150 }}>
    <header class="bm-topbar">
        <div class="bm-tabs">
            <button class:active={topTab === 'boards'} on:click={() => topTab = 'boards'}>
                <i class="fas fa-chess-rook"></i> QUADROS DE VÍNCULOS & DOSSIÊS ({Object.keys(boards).length})
            </button>
            <button class:active={topTab === 'extensions'} on:click={() => topTab = 'extensions'}>
                <i class="fas fa-shield-alt"></i> EXTENSÕES ABSORVIDAS & SEGURANÇA
            </button>
        </div>

        {#if topTab === 'boards'}
            <div class="bm-top-actions">
                <button class="bm-btn cyan" on:click={startNewBoard}><i class="fas fa-plus"></i> + NOVO QUADRO</button>
                <button class="bm-btn green" on:click={saveBoard}><i class="fas fa-save"></i> SALVAR QUADRO</button>
            </div>
        {/if}
    </header>

    {#if topTab === 'boards'}
        <div class="bm-workspace">
            <aside class="bm-sidebar custom-scroll">
                {#each Object.values(boards) as b (b.id)}
                    <button
                        class="bm-list-item"
                        class:selected={!isCreating && selectedId === b.id}
                        style="--col: {b.customPrimary || '#00e5ff'}"
                        on:click={() => selectBoard(b.id)}
                    >
                        <i class="fas {b.icon || 'fa-project-diagram'}"></i>
                        <div class="bm-li-meta">
                            <strong>{b.name}</strong>
                            <small>
                                {b.accessMode === 'all' ? 'Universal (Todas Fichas)' :
                                 b.accessMode === 'themes' ? `Temas: ${(b.allowedThemes || []).join(', ') || 'nenhum'}` :
                                 b.accessMode === 'actors' ? `${(b.allowedActorIds || []).length} Ficha(s)` :
                                 b.accessMode === 'users' ? `${(b.allowedUserIds || []).length} Jogador(es)` : 'Apenas GM'}
                            </small>
                        </div>
                    </button>
                {/each}
            </aside>

            {#if draft}
                <section class="bm-editor custom-scroll">
                    <div class="bm-sec">
                        <h3>1. IDENTIDADE & ESTILO VISUAL</h3>
                        <div class="grid-2">
                            <label>ID Único
                                <input type="text" bind:value={draft.id} disabled={!isCreating} />
                            </label>
                            <label>Nome do Quadro
                                <input type="text" bind:value={draft.name} />
                            </label>
                            <label>Título do Cabeçalho
                                <input type="text" bind:value={draft.headerTitle} />
                            </label>
                            <label>Ícone (FontAwesome)
                                <input type="text" bind:value={draft.icon} placeholder="fa-chess-rook" />
                            </label>
                        </div>
                        <label>Subtítulo
                            <input type="text" bind:value={draft.subtitle} />
                        </label>
                        <div class="grid-3" style="margin-top:8px;">
                            <label>Tema Visual
                                <select bind:value={draft.themePreset}>
                                    {#each Object.values(BOARD_THEME_PRESETS) as tp}
                                        <option value={tp.id}>{tp.label}</option>
                                    {/each}
                                </select>
                            </label>
                            <label>Cor Primária
                                <input type="color" bind:value={draft.customPrimary} style="height:30px; padding:0;" />
                            </label>
                            <label>Cor de Destaque
                                <input type="color" bind:value={draft.customAccent} style="height:30px; padding:0;" />
                            </label>
                        </div>
                    </div>

                    <div class="bm-sec">
                        <h3>2. DISPONIBILIDADE (QUEM PODE USAR ESTE QUADRO)</h3>
                        <label>Modo de Acesso
                            <select bind:value={draft.accessMode}>
                                <option value="all">🌍 Universal — Disponível em TODAS as fichas</option>
                                <option value="themes">🎨 Por Tema de Ficha (ex: stp, chamas, terminal...)</option>
                                <option value="actors">🪪 Por Ficha / Personagem Específico</option>
                                <option value="users">👤 Por Jogador Específico</option>
                                <option value="gm">🔒 Apenas Mestre (GM)</option>
                            </select>
                        </label>

                        {#if draft.accessMode === 'themes'}
                            <div class="chip-grid" style="margin-top:8px;">
                                {#each Object.keys(SHEET_THEMES) as tk}
                                    <button type="button" class="chip-btn" class:active={draft.allowedThemes.includes(tk)} on:click={() => toggleAllowedTheme(tk)}>
                                        {SHEET_THEMES[tk].label} ({tk})
                                    </button>
                                {/each}
                                {#each draft.allowedThemes.filter(t => !SHEET_THEMES[t]) as extraT}
                                    <button type="button" class="chip-btn active" on:click={() => toggleAllowedTheme(extraT)}>
                                        {extraT} ×
                                    </button>
                                {/each}
                            </div>
                            <div class="inline-add" style="margin-top:6px;">
                                <input type="text" bind:value={newThemeTag} placeholder="Adicionar chave de tema custom (ex: stp, vazio)..." />
                                <button type="button" class="bm-btn cyan" on:click={addCustomThemeTag}>+ Tema</button>
                            </div>
                        {:else if draft.accessMode === 'actors'}
                            <div class="chip-grid" style="margin-top:8px;">
                                {#each (game.actors?.contents || []) as a}
                                    <button type="button" class="chip-btn" class:active={draft.allowedActorIds.includes(a.id)} on:click={() => toggleAllowedActor(a.id)}>
                                        {a.name}
                                    </button>
                                {/each}
                            </div>
                        {:else if draft.accessMode === 'users'}
                            <div class="chip-grid" style="margin-top:8px;">
                                {#each (game.users?.contents || []).filter(u => !u.isGM) as u}
                                    <button type="button" class="chip-btn" class:active={draft.allowedUserIds.includes(u.id)} on:click={() => toggleAllowedUser(u.id)}>
                                        {u.name}
                                    </button>
                                {/each}
                            </div>
                        {/if}
                    </div>

                    <div class="bm-sec">
                        <div class="sec-head">
                            <h3>3. EIXOS DE VÍNCULO (MÉTRICAS +/-)</h3>
                            <button type="button" class="bm-btn cyan" on:click={addAxis}>+ Eixo</button>
                        </div>
                        {#each draft.axes as ax, i}
                            <div class="row-card">
                                <input type="text" bind:value={ax.label} placeholder="Nome (ex: Submissão)" />
                                <input type="text" bind:value={ax.icon} placeholder="fa-tint" style="width:110px;" />
                                <input type="color" bind:value={ax.color} style="width:36px; padding:0;" />
                                <input type="text" bind:value={ax.ruleDesc} placeholder="Descrição da regra..." style="flex:2;" />
                                <button type="button" class="del-x" on:click={() => removeAxis(i)}>×</button>
                            </div>
                        {/each}
                    </div>

                    <div class="bm-sec">
                        <div class="sec-head">
                            <h3>4. CAMPOS DO DOSSIÊ DE INTELIGÊNCIA</h3>
                            <button type="button" class="bm-btn cyan" on:click={addDossierField}>+ Campo</button>
                        </div>
                        {#each draft.dossierFields as f, i}
                            <div class="row-card">
                                <input type="text" bind:value={f.label} placeholder="Rótulo do campo" style="flex:2;" />
                                <select bind:value={f.type} style="width:115px;">
                                    <option value="text">Linha única</option>
                                    <option value="textarea">Texto longo</option>
                                </select>
                                <input type="color" bind:value={f.color} style="width:36px; padding:0;" />
                                <button type="button" class="del-x" on:click={() => removeDossierField(i)}>×</button>
                            </div>
                        {/each}
                    </div>

                    <div class="bm-sec">
                        <h3>5. NPCS / ALVOS INICIAIS AUTOMÁTICOS ({draft.initialNpcs.length})</h3>
                        <div class="inline-add">
                            <input type="text" bind:value={newInitialNpc} placeholder="Nome do NPC / Ficha / Facção..." on:keydown={(e) => e.key === 'Enter' && addInitialNpc()} />
                            <button type="button" class="bm-btn cyan" on:click={addInitialNpc}>+ Adicionar</button>
                        </div>
                        <div class="chip-grid" style="margin-top:8px;">
                            {#each draft.initialNpcs as n}
                                <button type="button" class="chip-btn active" on:click={() => removeInitialNpc(n)}>{n} ×</button>
                            {/each}
                        </div>
                    </div>

                    <div class="bm-footer">
                        <button type="button" class="bm-btn red" on:click={resetOrDelete}>
                            <i class="fas fa-undo"></i> {DEFAULT_BOARDS[draft.id] ? 'RESTAURAR PADRÃO' : 'EXCLUIR QUADRO'}
                        </button>
                        <button type="button" class="bm-btn green" on:click={saveBoard}>
                            <i class="fas fa-save"></i> SALVAR ALTERAÇÕES
                        </button>
                    </div>
                </section>
            {/if}
        </div>
    {:else}
        <div class="bm-ext-view custom-scroll">
            <div class="sec-banner">
                <strong><i class="fas fa-shield-alt"></i> CAMADA DE SEGURANÇA UNIFICADA ATIVA</strong>
                <p>
                    Os 27 scripts do Script Hub foram absorvidos nativamente ao módulo com fila única de gravação, <em>safe-merge</em> anti-perda de dados, sanitização contra XSS e validação de permissão GM/Jogador. Todos os bancos de dados existentes (<code>mvAtlasData</code>, <code>casteloInvertido</code>, <code>combat_forms</code>, etc.) são usados retroativamente sem perda de dados.
                </p>
                <div class="stats-pills">
                    <span>Gravações na Fila: <b>{securityStats.queued}</b></span>
                    <span>Safe-Merges: <b>{securityStats.safeMerged}</b></span>
                    <span>Duplicatas Evitadas: <b>{securityStats.deduped}</b></span>
                    <span>Bloqueios Não-GM: <b>{securityStats.blockedNonGM}</b></span>
                </div>
            </div>

            <div class="ext-grid">
                {#each Object.values(EXTENSION_GROUPS) as g}
                    <div class="ext-card" class:enabled={extConfig[g.id]}>
                        <div class="ext-info">
                            <strong>{g.label}</strong>
                            <small>Módulo: <code>{g.id}</code></small>
                        </div>
                        <button type="button" class="bm-btn {extConfig[g.id] ? 'green' : 'red'}" on:click={() => toggleExtGroup(g.id)}>
                            {extConfig[g.id] ? 'ATIVO' : 'DESATIVADO'}
                        </button>
                    </div>
                {/each}
            </div>
        </div>
    {/if}
</div>

<style>
    .bm-root { height: 100%; display: flex; flex-direction: column; background: rgba(4, 6, 10, 0.96); color: #e2e8f0; font-family: 'Share Tech Mono', monospace; overflow: hidden; }
    .bm-topbar { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: #000; border-bottom: 1px solid var(--c-primary, #00ff41); gap: 10px; flex-wrap: wrap; }
    .bm-tabs { display: flex; gap: 8px; }
    .bm-tabs button { background: #0e131b; border: 1px solid #2b3545; color: #94a3b8; padding: 7px 12px; border-radius: 4px; cursor: pointer; font-family: inherit; font-weight: bold; font-size: 11px; }
    .bm-tabs button.active { background: var(--c-primary, #00ff41); color: #000; border-color: var(--c-primary, #00ff41); }
    .bm-top-actions { display: flex; gap: 8px; }
    .bm-btn { padding: 6px 12px; border-radius: 4px; font-family: inherit; font-weight: bold; font-size: 11px; cursor: pointer; border: 1px solid #444; background: #111; color: #fff; }
    .bm-btn.cyan { border-color: #00e5ff; color: #00e5ff; background: rgba(0, 229, 255, 0.1); }
    .bm-btn.green { border-color: #00ff41; background: #00ff41; color: #000; }
    .bm-btn.red { border-color: #ff4444; color: #ff5555; background: rgba(255, 68, 68, 0.1); }

    .bm-workspace { display: grid; grid-template-columns: 230px 1fr; flex: 1; min-height: 0; overflow: hidden; }
    .bm-sidebar { border-right: 1px solid #1e2631; padding: 8px; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; background: rgba(0,0,0,0.45); }
    .bm-list-item { display: flex; align-items: center; gap: 10px; padding: 9px; background: #0d1118; border: 1px solid #232b38; border-left: 4px solid var(--col); border-radius: 4px; color: #e2e8f0; cursor: pointer; text-align: left; font-family: inherit; }
    .bm-list-item.selected { border-color: var(--col); background: rgba(0, 255, 65, 0.08); }
    .bm-li-meta { display: flex; flex-direction: column; min-width: 0; }
    .bm-li-meta strong { font-size: 12px; }
    .bm-li-meta small { font-size: 9px; color: #94a3b8; }

    .bm-editor { padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
    .bm-sec { background: rgba(12, 16, 24, 0.85); border: 1px solid #1e2631; padding: 12px; border-radius: 6px; }
    .bm-sec h3 { margin: 0 0 10px 0; font-size: 12px; color: var(--c-primary, #00ff41); border-bottom: 1px solid #1e2631; padding-bottom: 5px; }
    .sec-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .sec-head h3 { margin: 0; border: none; padding: 0; }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 8px; }
    .grid-3 { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 10px; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 10px; color: #94a3b8; font-weight: bold; }
    input, select { background: #05070b; border: 1px solid #2b3545; color: #fff; padding: 6px 8px; border-radius: 4px; font-family: inherit; font-size: 11px; }

    .row-card { display: flex; gap: 6px; align-items: center; margin-bottom: 6px; }
    .row-card input { flex: 1; }
    .del-x { background: rgba(255, 68, 68, 0.15); border: 1px solid #ff4444; color: #ff5555; width: 26px; height: 28px; border-radius: 4px; cursor: pointer; font-weight: bold; }

    .inline-add { display: flex; gap: 6px; }
    .inline-add input { flex: 1; }

    .chip-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip-btn { background: #0b1018; border: 1px solid #2b3545; color: #94a3b8; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer; font-family: inherit; }
    .chip-btn.active { background: rgba(0, 255, 65, 0.15); border-color: #00ff41; color: #00ff41; font-weight: bold; }

    .bm-footer { display: flex; justify-content: space-between; padding-top: 8px; }

    .bm-ext-view { padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
    .sec-banner { background: rgba(0, 229, 255, 0.08); border: 1px solid rgba(0, 229, 255, 0.4); padding: 12px 14px; border-radius: 6px; }
    .sec-banner strong { color: #00e5ff; font-size: 13px; }
    .sec-banner p { margin: 6px 0 10px 0; font-size: 11px; color: #cbd5e1; line-height: 1.45; }
    .stats-pills { display: flex; gap: 10px; flex-wrap: wrap; }
    .stats-pills span { background: rgba(0,0,0,0.6); border: 1px solid #2b3545; padding: 4px 10px; border-radius: 4px; font-size: 11px; }
    .stats-pills b { color: #00ff41; }

    .ext-grid { display: flex; flex-direction: column; gap: 8px; }
    .ext-card { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #0b0f17; border: 1px solid #232b38; padding: 10px 14px; border-radius: 6px; }
    .ext-card.enabled { border-left: 4px solid #00ff41; }
    .ext-info { display: flex; flex-direction: column; gap: 3px; }
    .ext-info strong { font-size: 12px; color: #fff; }
    .ext-info small { font-size: 10px; color: #64748b; }
</style>
