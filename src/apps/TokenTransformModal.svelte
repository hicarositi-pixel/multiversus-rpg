<script>
    import { createEventDispatcher } from 'svelte';
    import { fade, scale } from 'svelte/transition';
    import {
        AURA_TYPES,
        applyVisualTransformation,
        removeTokenAura,
        playTransformSound
    } from '../extensions/TokenTransformSystem.js';

    export let actor;
    export let token = null;

    const dispatch = createEventDispatcher();
    const MODULE_ID = "multiversus-rpg";

    let visualProfiles = foundry.utils.deepClone(actor?.getFlag(MODULE_ID, "visualProfiles") || []);
    let editingId = null;

    let newProfile = createBlankProfile();

    function createBlankProfile() {
        return {
            name: "Nova Transformação",
            actorImg: "",
            tokenImg: "",
            halfBodyImg: "",
            soundUrl: "",
            soundVolume: 0.8,
            auraType: "ki_saiyan",
            auraColor: "#ffea00",
            auraColor2: "#ff6600",
            auraIntensity: 1.0,
            customAnimPath: "",
            customUseTint: false,
            customTintColor: "#ffffff",
            customScale: 1.6,
            customOpacity: 0.9,
            customBlendAdd: true,
            customBelowToken: true
        };
    }

    const hasSequencer = Boolean(globalThis.Sequence && globalThis.Sequencer);

    $: activeAura = token?.document?.getFlag(MODULE_ID, "activeAura") || null;

    async function saveProfiles(nextList) {
        visualProfiles = nextList;
        await actor.update({ [`flags.${MODULE_ID}.visualProfiles`]: nextList }, { render: false });
    }

    async function addProfile() {
        if (!newProfile.name.trim()) return ui.notifications.warn("Dê um nome para a transformação.");
        if (!newProfile.actorImg && !newProfile.tokenImg && !newProfile.halfBodyImg && newProfile.auraType === "none") {
            return ui.notifications.warn("Informe ao menos uma imagem ou um efeito de aura.");
        }
        const entry = {
            id: foundry.utils.randomID(),
            ...newProfile
        };
        await saveProfiles([...visualProfiles, entry]);
        newProfile = createBlankProfile();
        ui.notifications.info(`Forma [${entry.name}] adicionada!`);
    }

    async function updateProfileField(id, field, value) {
        const next = visualProfiles.map(p => p.id === id ? { ...p, [field]: value } : p);
        await saveProfiles(next);
    }

    async function deleteProfile(id) {
        await saveProfiles(visualProfiles.filter(p => p.id !== id));
    }

    function bringFilePickerToFront(fp) {
        const bump = () => {
            try {
                const el = fp?.element?.[0] || fp?.element;
                if (el?.style) el.style.zIndex = "100500";
                fp?.bringToTop?.();
            } catch {}
            document.querySelectorAll(".filepicker, .application.filepicker, #filepicker").forEach((node) => {
                if (node?.style) node.style.zIndex = "100500";
            });
        };
        setTimeout(bump, 40);
        setTimeout(bump, 180);
        setTimeout(bump, 400);
    }

    function pickAudio(targetCallback, current = "") {
        const FP = foundry?.applications?.apps?.FilePicker?.implementation || globalThis.FilePicker;
        const fp = new FP({
            type: "audio",
            current,
            callback: (path) => targetCallback(path)
        });
        fp.browse();
        bringFilePickerToFront(fp);
    }

    function pickImage(targetCallback, current = "") {
        const FP = foundry?.applications?.apps?.FilePicker?.implementation || globalThis.FilePicker;
        const fp = new FP({
            type: "imagevideo",
            current,
            callback: (path) => targetCallback(path)
        });
        fp.browse();
        bringFilePickerToFront(fp);
    }

    async function handleTransform(p) {
        await applyVisualTransformation(actor, token, p);
        dispatch("close");
    }

    async function handleClearAura() {
        await removeTokenAura(token);
        activeAura = null;
    }

    function getAuraLabel(typeId) {
        return AURA_TYPES.find(a => a.id === typeId)?.label || "Sem Aura";
    }
</script>

<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div class="tt-backdrop" on:click={() => dispatch('close')} transition:fade={{ duration: 150 }}>
    <div class="tt-window" on:click|stopPropagation transition:scale={{ duration: 150, start: 0.94 }}>
        <header class="tt-header">
            <div class="tt-title">
                <i class="fas fa-bolt"></i>
                <div>
                    <h2>TRANSFORMAÇÃO & VISUAL</h2>
                    <small>{actor?.name || "Personagem"}</small>
                </div>
            </div>
            <div class="tt-head-actions">
                {#if activeAura && activeAura.type !== 'none'}
                    <button type="button" class="tt-btn warn" on:click={handleClearAura} title="Remover aura ativa do Token">
                        <i class="fas fa-ban"></i> REMOVER AURA ({activeAura.profileName || getAuraLabel(activeAura.type)})
                    </button>
                {/if}
                <button type="button" class="tt-close" on:click={() => dispatch('close')}><i class="fas fa-times"></i></button>
            </div>
        </header>

        <div class="tt-body custom-scroll">
            {#if visualProfiles.length === 0}
                <div class="tt-empty">
                    Nenhuma forma/transformação salva nesta ficha ainda. Crie uma abaixo!
                </div>
            {/if}

            {#each visualProfiles as p (p.id)}
                <div class="tt-card" style="--ac1: {p.auraColor || '#00e5ff'}; --ac2: {p.auraColor2 || '#ff6600'};">
                    <div class="tt-card-top">
                        <div class="tt-thumb-wrap">
                            <img src={p.tokenImg || p.actorImg || actor.img} alt={p.name} />
                        </div>
                        <div class="tt-card-meta">
                            <strong>{p.name}</strong>
                            <div class="tt-badges">
                                <span class="tt-badge aura">
                                    <i class="fas fa-fire"></i> {getAuraLabel(p.auraType || 'none')}
                                </span>
                                {#if p.soundUrl}
                                    <span class="tt-badge sound"><i class="fas fa-volume-up"></i> Som configurado</span>
                                {/if}
                                {#if p.halfBodyImg}
                                    <span class="tt-badge"><i class="fas fa-portrait"></i> Half Art</span>
                                {/if}
                            </div>
                        </div>
                        <div class="tt-card-btns">
                            <button type="button" class="tt-btn transform" on:click={() => handleTransform(p)}>
                                <i class="fas fa-bolt"></i> TRANSFORMAR
                            </button>
                            <button type="button" class="tt-btn ghost" on:click={() => editingId = (editingId === p.id ? null : p.id)} title="Editar forma">
                                <i class="fas fa-sliders-h"></i>
                            </button>
                            <button type="button" class="tt-btn danger" on:click={() => deleteProfile(p.id)} title="Excluir">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>

                    {#if editingId === p.id}
                        <div class="tt-edit-drawer">
                            <div class="tt-grid-2">
                                <label>Nome da Forma
                                    <input type="text" value={p.name} on:change={(e) => updateProfileField(p.id, 'name', e.target.value)} />
                                </label>
                                <label>URL do Avatar
                                    <div class="tt-input-pick">
                                        <input type="text" value={p.actorImg || ""} on:change={(e) => updateProfileField(p.id, 'actorImg', e.target.value)} placeholder="https://..." />
                                        <button type="button" on:click={() => pickImage(path => updateProfileField(p.id, 'actorImg', path), p.actorImg)}><i class="fas fa-folder-open"></i></button>
                                    </div>
                                </label>
                                <label>URL do Token
                                    <div class="tt-input-pick">
                                        <input type="text" value={p.tokenImg || ""} on:change={(e) => updateProfileField(p.id, 'tokenImg', e.target.value)} placeholder="https://..." />
                                        <button type="button" on:click={() => pickImage(path => updateProfileField(p.id, 'tokenImg', path), p.tokenImg)}><i class="fas fa-folder-open"></i></button>
                                    </div>
                                </label>
                                <label>URL Arte de Combate (Half)
                                    <div class="tt-input-pick">
                                        <input type="text" value={p.halfBodyImg || ""} on:change={(e) => updateProfileField(p.id, 'halfBodyImg', e.target.value)} placeholder="https://..." />
                                        <button type="button" on:click={() => pickImage(path => updateProfileField(p.id, 'halfBodyImg', path), p.halfBodyImg)}><i class="fas fa-folder-open"></i></button>
                                    </div>
                                </label>
                            </div>

                            <div class="tt-grid-2" style="margin-top:8px;">
                                <label>Som da Transformação (Link MP3/OGG/WAV ou Foundry)
                                    <div class="tt-input-pick">
                                        <input type="text" value={p.soundUrl || ""} on:change={(e) => updateProfileField(p.id, 'soundUrl', e.target.value)} placeholder="https://... ou sounds/..." />
                                        <button type="button" on:click={() => pickAudio(path => updateProfileField(p.id, 'soundUrl', path), p.soundUrl)} title="Escolher Áudio"><i class="fas fa-music"></i></button>
                                        {#if p.soundUrl}
                                            <button type="button" on:click={() => playTransformSound(p.soundUrl, p.soundVolume ?? 0.8)} title="Testar Som"><i class="fas fa-play"></i></button>
                                        {/if}
                                    </div>
                                </label>
                                <label>Volume ({Math.round((p.soundVolume ?? 0.8) * 100)}%)
                                    <input type="range" min="0.1" max="1" step="0.05" value={p.soundVolume ?? 0.8} on:change={(e) => updateProfileField(p.id, 'soundVolume', parseFloat(e.target.value))} />
                                </label>
                            </div>

                            <div class="tt-grid-4" style="margin-top:8px;">
                                <label>Tipo de Aura
                                    <select value={p.auraType || "none"} on:change={(e) => updateProfileField(p.id, 'auraType', e.target.value)}>
                                        {#each AURA_TYPES as at}
                                            <option value={at.id}>{at.label}</option>
                                        {/each}
                                    </select>
                                </label>
                                {#if (p.auraType || "none") !== "custom_anim"}
                                    <label>Cor Primária
                                        <input type="color" value={p.auraColor || "#ffea00"} on:change={(e) => updateProfileField(p.id, 'auraColor', e.target.value)} style="height:28px; padding:0;" />
                                    </label>
                                    <label>Cor Secundária
                                        <input type="color" value={p.auraColor2 || "#ff6600"} on:change={(e) => updateProfileField(p.id, 'auraColor2', e.target.value)} style="height:28px; padding:0;" />
                                    </label>
                                    <label>Intensidade ({(p.auraIntensity ?? 1.0).toFixed(1)}x)
                                        <input type="range" min="0.5" max="2" step="0.1" value={p.auraIntensity ?? 1.0} on:change={(e) => updateProfileField(p.id, 'auraIntensity', parseFloat(e.target.value))} />
                                    </label>
                                {:else}
                                    <label style="grid-column: span 3;">Arquivo da Animação (.webm / .mp4 / .gif / .webp{hasSequencer ? " ou chave Sequencer" : ""})
                                        <div class="tt-input-pick">
                                            <input type="text" value={p.customAnimPath || ""} on:change={(e) => updateProfileField(p.id, 'customAnimPath', e.target.value)} placeholder={hasSequencer ? "modules/jb2a_.../aura.webm ou jb2a.aura..." : "modules/outro-modulo/.../animacao.webm"} />
                                            <button type="button" on:click={() => pickImage(path => updateProfileField(p.id, 'customAnimPath', path), p.customAnimPath || "modules/")} title="Escolher Animação em outro módulo"><i class="fas fa-film"></i></button>
                                        </div>
                                    </label>
                                {/if}
                            </div>

                            {#if (p.auraType || "none") === "custom_anim"}
                                <div class="tt-custom-box">
                                    <div class="tt-grid-4">
                                        <label class="tt-chk-inline">
                                            <input type="checkbox" checked={Boolean(p.customUseTint)} on:change={(e) => updateProfileField(p.id, 'customUseTint', e.target.checked)} />
                                            <span>Tingir Cor Geral</span>
                                        </label>
                                        <label>Cor Geral (Tint)
                                            <input type="color" value={p.customTintColor || "#ffffff"} disabled={!p.customUseTint} on:change={(e) => updateProfileField(p.id, 'customTintColor', e.target.value)} style="height:28px; padding:0; opacity:{p.customUseTint ? 1 : 0.35};" />
                                        </label>
                                        <label>Tamanho ({Number(p.customScale ?? 1.6).toFixed(1)}x)
                                            <input type="range" min="0.5" max="3.5" step="0.1" value={p.customScale ?? 1.6} on:change={(e) => updateProfileField(p.id, 'customScale', parseFloat(e.target.value))} />
                                        </label>
                                        <label>Opacidade ({Math.round(Number(p.customOpacity ?? 0.9) * 100)}%)
                                            <input type="range" min="0.1" max="1" step="0.05" value={p.customOpacity ?? 0.9} on:change={(e) => updateProfileField(p.id, 'customOpacity', parseFloat(e.target.value))} />
                                        </label>
                                    </div>
                                    <div class="tt-custom-toggles">
                                        <label class="tt-chk-inline">
                                            <input type="checkbox" checked={p.customBlendAdd !== false} on:change={(e) => updateProfileField(p.id, 'customBlendAdd', e.target.checked)} />
                                            <span>Brilho Aditivo (Remove fundo preto)</span>
                                        </label>
                                        <label class="tt-chk-inline">
                                            <input type="checkbox" checked={p.customBelowToken !== false} on:change={(e) => updateProfileField(p.id, 'customBelowToken', e.target.checked)} />
                                            <span>Exibir atrás do Token</span>
                                        </label>
                                    </div>
                                </div>
                            {/if}
                        </div>
                    {/if}
                </div>
            {/each}

            <!-- CRIAR NOVA TRANSFORMAÇÃO -->
            <div class="tt-new-box">
                <h3><i class="fas fa-plus-circle"></i> NOVA TRANSFORMAÇÃO / VISUAL</h3>
                <div class="tt-grid-2">
                    <label>Nome da Forma
                        <input type="text" bind:value={newProfile.name} placeholder="ex: Super Saiyajin / Modo Despertar" />
                    </label>
                    <label>URL do Avatar
                        <div class="tt-input-pick">
                            <input type="text" bind:value={newProfile.actorImg} placeholder="https://..." />
                            <button type="button" on:click={() => pickImage(path => newProfile.actorImg = path, newProfile.actorImg)}><i class="fas fa-folder-open"></i></button>
                        </div>
                    </label>
                    <label>URL do Token
                        <div class="tt-input-pick">
                            <input type="text" bind:value={newProfile.tokenImg} placeholder="https://..." />
                            <button type="button" on:click={() => pickImage(path => newProfile.tokenImg = path, newProfile.tokenImg)}><i class="fas fa-folder-open"></i></button>
                        </div>
                    </label>
                    <label>URL Arte de Combate (Half)
                        <div class="tt-input-pick">
                            <input type="text" bind:value={newProfile.halfBodyImg} placeholder="https://..." />
                            <button type="button" on:click={() => pickImage(path => newProfile.halfBodyImg = path, newProfile.halfBodyImg)}><i class="fas fa-folder-open"></i></button>
                        </div>
                    </label>
                </div>

                <div class="tt-grid-2" style="margin-top:8px;">
                    <label>Som da Transformação (Link direto ou Foundry)
                        <div class="tt-input-pick">
                            <input type="text" bind:value={newProfile.soundUrl} placeholder="https://... (MP3/OGG/WAV)" />
                            <button type="button" on:click={() => pickAudio(path => newProfile.soundUrl = path, newProfile.soundUrl)} title="Selecionar Áudio"><i class="fas fa-music"></i></button>
                            {#if newProfile.soundUrl}
                                <button type="button" on:click={() => playTransformSound(newProfile.soundUrl, newProfile.soundVolume)} title="Testar"><i class="fas fa-play"></i></button>
                            {/if}
                        </div>
                    </label>
                    <label>Volume ({Math.round(newProfile.soundVolume * 100)}%)
                        <input type="range" min="0.1" max="1" step="0.05" bind:value={newProfile.soundVolume} />
                    </label>
                </div>

                <div class="tt-grid-4" style="margin-top:8px;">
                    <label>Efeito de Aura no Token
                        <select bind:value={newProfile.auraType}>
                            {#each AURA_TYPES as at}
                                <option value={at.id}>{at.label}</option>
                            {/each}
                        </select>
                    </label>
                    {#if newProfile.auraType !== "custom_anim"}
                        <label>Cor Primária
                            <input type="color" bind:value={newProfile.auraColor} style="height:28px; padding:0;" />
                        </label>
                        <label>Cor Secundária
                            <input type="color" bind:value={newProfile.auraColor2} style="height:28px; padding:0;" />
                        </label>
                        <label>Intensidade ({newProfile.auraIntensity.toFixed(1)}x)
                            <input type="range" min="0.5" max="2" step="0.1" bind:value={newProfile.auraIntensity} />
                        </label>
                    {:else}
                        <label style="grid-column: span 3;">Arquivo da Animação (.webm / .mp4 / .gif / .webp{hasSequencer ? " ou chave Sequencer" : ""})
                            <div class="tt-input-pick">
                                <input type="text" bind:value={newProfile.customAnimPath} placeholder={hasSequencer ? "modules/jb2a_.../aura.webm ou jb2a.aura..." : "modules/outro-modulo/.../animacao.webm"} />
                                <button type="button" on:click={() => pickImage(path => newProfile.customAnimPath = path, newProfile.customAnimPath || "modules/")} title="Escolher Animação em outro módulo"><i class="fas fa-film"></i></button>
                            </div>
                        </label>
                    {/if}
                </div>

                {#if newProfile.auraType === "custom_anim"}
                    <div class="tt-custom-box">
                        <div class="tt-grid-4">
                            <label class="tt-chk-inline">
                                <input type="checkbox" bind:checked={newProfile.customUseTint} />
                                <span>Tingir Cor Geral</span>
                            </label>
                            <label>Cor Geral (Tint)
                                <input type="color" bind:value={newProfile.customTintColor} disabled={!newProfile.customUseTint} style="height:28px; padding:0; opacity:{newProfile.customUseTint ? 1 : 0.35};" />
                            </label>
                            <label>Tamanho ({Number(newProfile.customScale).toFixed(1)}x)
                                <input type="range" min="0.5" max="3.5" step="0.1" bind:value={newProfile.customScale} />
                            </label>
                            <label>Opacidade ({Math.round(Number(newProfile.customOpacity) * 100)}%)
                                <input type="range" min="0.1" max="1" step="0.05" bind:value={newProfile.customOpacity} />
                            </label>
                        </div>
                        <div class="tt-custom-toggles">
                            <label class="tt-chk-inline">
                                <input type="checkbox" bind:checked={newProfile.customBlendAdd} />
                                <span>Brilho Aditivo (Remove fundo preto)</span>
                            </label>
                            <label class="tt-chk-inline">
                                <input type="checkbox" bind:checked={newProfile.customBelowToken} />
                                <span>Exibir atrás do Token</span>
                            </label>
                        </div>
                    </div>
                {/if}

                <div style="display:flex; justify-content:flex-end; margin-top:10px;">
                    <button type="button" class="tt-btn add" on:click={addProfile}>
                        <i class="fas fa-plus"></i> SALVAR NOVA FORMA
                    </button>
                </div>
            </div>
        </div>
    </div>
</div>

<style>
    .tt-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.72);
        z-index: 95;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Share Tech Mono', monospace;
    }

    .tt-window {
        width: 720px;
        max-width: 94vw;
        max-height: 86vh;
        background: radial-gradient(circle at top, #0d1321 0%, #05070c 100%);
        border: 2px solid #00e5ff;
        border-radius: 8px;
        box-shadow: 0 0 40px rgba(0, 229, 255, 0.25), 0 20px 50px rgba(0, 0, 0, 0.9);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        color: #e2e8f0;
    }

    .tt-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: rgba(0, 0, 0, 0.75);
        border-bottom: 1px solid rgba(0, 229, 255, 0.45);
        gap: 10px;
    }

    .tt-title { display: flex; align-items: center; gap: 10px; }
    .tt-title i { font-size: 22px; color: #ffea00; text-shadow: 0 0 12px #ff6600; }
    .tt-title h2 { margin: 0; font-size: 16px; color: #00e5ff; letter-spacing: 1px; }
    .tt-title small { font-size: 11px; color: #94a3b8; }

    .tt-head-actions { display: flex; align-items: center; gap: 8px; }
    .tt-close { background: transparent; border: 1px solid #444; color: #fff; width: 28px; height: 28px; border-radius: 4px; cursor: pointer; }
    .tt-close:hover { border-color: #ff4444; color: #ff4444; }

    .tt-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .tt-empty {
        text-align: center;
        padding: 20px;
        color: #64748b;
        border: 1px dashed #2b3545;
        border-radius: 6px;
        font-size: 12px;
    }

    .tt-card {
        background: rgba(10, 14, 22, 0.92);
        border: 1px solid #263042;
        border-left: 4px solid var(--ac1);
        border-radius: 6px;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .tt-card-top { display: flex; align-items: center; gap: 12px; }
    .tt-thumb-wrap {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        overflow: hidden;
        border: 2px solid var(--ac1);
        box-shadow: 0 0 12px var(--ac2);
        flex-shrink: 0;
        background: #000;
    }
    .tt-thumb-wrap img { width: 100%; height: 100%; object-fit: cover; }

    .tt-card-meta { flex: 1; min-width: 0; }
    .tt-card-meta strong { display: block; font-size: 14px; color: #fff; margin-bottom: 4px; }
    .tt-badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .tt-badge {
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 4px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #cbd5e1;
    }
    .tt-badge.aura { border-color: var(--ac1); color: var(--ac1); }
    .tt-badge.sound { border-color: #22c55e; color: #22c55e; }

    .tt-card-btns { display: flex; gap: 6px; align-items: center; }

    .tt-btn {
        padding: 6px 11px;
        border-radius: 4px;
        font-family: inherit;
        font-weight: bold;
        font-size: 11px;
        cursor: pointer;
        border: 1px solid #444;
        background: #111;
        color: #fff;
        display: inline-flex;
        align-items: center;
        gap: 5px;
    }
    .tt-btn.transform {
        background: linear-gradient(90deg, var(--ac2), var(--ac1));
        color: #000;
        border: none;
        box-shadow: 0 0 12px rgba(255, 234, 0, 0.35);
    }
    .tt-btn.transform:hover { filter: brightness(1.15); transform: scale(1.03); }
    .tt-btn.ghost { border-color: #38465a; color: #cbd5e1; }
    .tt-btn.ghost:hover { border-color: #00e5ff; color: #00e5ff; }
    .tt-btn.danger { border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.1); }
    .tt-btn.warn { border-color: #f59e0b; color: #fbbf24; background: rgba(245, 158, 11, 0.12); }
    .tt-btn.add { background: #00e5ff; color: #000; border: none; padding: 8px 16px; }

    .tt-edit-drawer {
        border-top: 1px dashed #2b3545;
        padding-top: 10px;
    }

    .tt-new-box {
        background: rgba(0, 229, 255, 0.05);
        border: 1px dashed rgba(0, 229, 255, 0.45);
        border-radius: 6px;
        padding: 12px;
        margin-top: 6px;
    }
    .tt-new-box h3 { margin: 0 0 10px 0; font-size: 12px; color: #00e5ff; }

    .tt-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .tt-grid-4 { display: grid; grid-template-columns: 2fr 0.8fr 0.8fr 1.2fr; gap: 8px; }

    label { display: flex; flex-direction: column; gap: 3px; font-size: 10px; color: #94a3b8; font-weight: bold; }
    input, select {
        background: #04060a;
        border: 1px solid #2b3545;
        color: #fff;
        padding: 5px 8px;
        border-radius: 4px;
        font-family: inherit;
        font-size: 11px;
        width: 100%;
        box-sizing: border-box;
    }

    .tt-input-pick { display: flex; gap: 4px; }
    .tt-input-pick button {
        background: #131a26;
        border: 1px solid #38465a;
        color: #00e5ff;
        padding: 0 8px;
        border-radius: 4px;
        cursor: pointer;
    }

    .tt-custom-box {
        margin-top: 8px;
        padding: 8px 10px;
        background: rgba(0, 229, 255, 0.06);
        border: 1px dashed rgba(0, 229, 255, 0.35);
        border-radius: 6px;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .tt-custom-toggles {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        padding-top: 4px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .tt-chk-inline {
        flex-direction: row !important;
        align-items: center;
        gap: 6px !important;
        cursor: pointer;
        color: #cbd5e1 !important;
    }
    .tt-chk-inline input[type="checkbox"] {
        width: 14px !important;
        height: 14px !important;
        margin: 0;
        accent-color: #00e5ff;
        cursor: pointer;
    }
</style>
