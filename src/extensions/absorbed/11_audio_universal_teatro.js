// Absorvido automaticamente de: Multiversus — Áudio Universal, Teatro Bridge, Dossiê RP & Config Ficha (id: F92EPzNyxE0iUxxk)
// Grupo: sessionAudio
export function initAudioUniversalTeatro() {
    try {
// Seu código aqui
// ============================================================================
// MULTIVERSUS — MOTOR DE ÁUDIO UNIVERSAL (YT/SUNO/MP3 + DUCKING + FILA + SFX),
// PONTE REAL TEATRO-VIDEO v1.1.8, DOSSIÊ RP & UPGRADE CONFIGURAÇÕES DA FICHA
// Escopo: ALL (todos os usuários) | Zero loop | Foundry v13
// ============================================================================
(() => {
    if (window._mvAudioTeatroCoreLoaded) return;
    window._mvAudioTeatroCoreLoaded = true;

    const NS = "multiversus-rpg";
    const ATLAS_KEY = "mvAtlasData";
    const TEATRO_MOD = "teatro-video";
    const AUDIO_STATE_KEY = "mvGlobalAudioStateV2";
    const DOSSIER_CAST_KEY = "mvDossierCastV2";
    const NATIVE_PLAYLIST_NAME = "[GM HUB] Trilhas Externas";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const uid = () => Math.random().toString(36).slice(2, 10);

    const SFX_ICONS = ["⚔️", "🔥", "⚡", "💥", "💀", "🛡️", "🔫", "🌀", "👁️", "🩸", "🔔", "🌧️", "💨", "🎵", "👑", "👻"];

    // ========================================================================
    // 1. PARSER DE LINKS (YOUTUBE, SUNO AI, SPOTIFY & MP3 DIRETO)
    // ========================================================================
    function parseAudioUrl(raw = "") {
        const url = String(raw || "").trim();
        if (!url) return null;

        // YouTube (watch, youtu.be, shorts, music, embed)
        const yt = url.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (yt) return { kind: "youtube", videoId: yt[1], url };

        // Suno AI
        const suno = url.match(/suno\.com\/song\/([a-zA-Z0-9-]+)/);
        if (suno) return { kind: "direct", url: `https://cdn1.suno.ai/${suno[1]}.mp3`, origin: "Suno AI" };

        // Spotify (não permite stream raw sem login; abre mini-card discreto)
        const sp = url.match(/open\.spotify\.com\/(track|playlist|album)\/([a-zA-Z0-9]+)/);
        if (sp) return { kind: "spotify", spType: sp[1], spId: sp[2], url };

        return { kind: "direct", url };
    }

    // ========================================================================
    // 2. CARREGADOR SOB DEMANDA DA YOUTUBE IFRAME API (OCULTO, COM VOLUME REAL)
    // ========================================================================
    let ytReadyPromise = null;
    function ensureYouTubeAPI() {
        if (window.YT?.Player) return Promise.resolve(window.YT);
        if (ytReadyPromise) return ytReadyPromise;

        ytReadyPromise = new Promise((resolve) => {
            const prev = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                if (typeof prev === "function") prev();
                resolve(window.YT);
            };
            if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
                const sc = document.createElement("script");
                sc.src = "https://www.youtube.com/iframe_api";
                document.head.appendChild(sc);
            }
            setTimeout(() => resolve(window.YT || null), 6000);
        });
        return ytReadyPromise;
    }

    function ensureHiddenYtHost(slotId) {
        let host = document.getElementById("mv-yt-hidden-rack");
        if (!host) {
            host = document.createElement("div");
            host.id = "mv-yt-hidden-rack";
            host.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:240px;height:240px;opacity:0.001;pointer-events:none;overflow:hidden;";
            document.body.appendChild(host);
        }
        let el = document.getElementById(slotId);
        if (el) el.remove();
        el = document.createElement("div");
        el.id = slotId;
        host.appendChild(el);
        return slotId;
    }

    // ========================================================================
    // 3. MOTOR DE ÁUDIO MULTI-CAMADAS (BGM + TEMA PRIORITÁRIO C/ DUCKING + SFX + FILA)
    // ========================================================================
    const state = {
        bgmVol: 0.5,
        bgmLoop: true,
        bgmUrl: null,
        bgmName: "Nenhuma faixa tocando",
        bgmMode: "idle", // idle | native | yt | preview
        priorityActive: false,
        priorityName: "",
        priorityUrl: null,
        duckFactor: 0.16,
        queue: [], // [{ name, url }]
        autoCombatTheme: true,
        scheduledTimers: [] // [{ id, name, timeoutId, intervalId, kind }]
    };

    let ytBgmPlayer = null;
    let ytPriorityPlayer = null;
    let htmlPriorityAudio = null;
    let gmPreviewAudio = null;
    const activeLoopSfx = new Map(); // id -> { name, audio?, ytPlayer? }
    let lastAudioSignalId = "";

    function notifyEngineUI() {
        Hooks.callAll("mvAudioEngineUpdated", { ...state, activeLoops: Array.from(activeLoopSfx.entries()).map(([id, v]) => ({ id, name: v.name })) });
    }

    async function setNativeBgmVolume(vol) {
        const pl = game.playlists.getName(NATIVE_PLAYLIST_NAME);
        if (!pl) return;
        const playing = pl.sounds.filter((s) => s.playing);
        for (const s of playing) {
            try {
                if (s.sound) s.sound.volume = vol;
                if (game.user.isGM) await s.update({ volume: vol });
            } catch (_) {}
        }
    }

    function applyBgmDucking(ducked) {
        const targetVol = ducked ? Math.max(0.03, state.bgmVol * state.duckFactor) : state.bgmVol;
        if (ytBgmPlayer?.setVolume) {
            try { ytBgmPlayer.setVolume(Math.round(targetVol * 100)); } catch (_) {}
        }
        if (gmPreviewAudio) {
            try { gmPreviewAudio.volume = targetVol; } catch (_) {}
        }
        setNativeBgmVolume(targetVol);
    }

    function destroyYtPlayer(refName) {
        const p = refName === "bgm" ? ytBgmPlayer : ytPriorityPlayer;
        if (p) {
            try { p.stopVideo?.(); p.destroy?.(); } catch (_) {}
        }
        if (refName === "bgm") ytBgmPlayer = null;
        else ytPriorityPlayer = null;
    }

    async function playYtOnChannel(channel, videoId, volume01, loop, onEnded) {
        const YT = await ensureYouTubeAPI();
        if (!YT?.Player) {
            ui.notifications?.warn("YouTube Player bloqueado pelo navegador.");
            return;
        }
        destroyYtPlayer(channel);
        const slotId = ensureHiddenYtHost(`mv-yt-slot-${channel}`);
        const player = new YT.Player(slotId, {
            width: "200",
            height: "200",
            videoId,
            playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, loop: loop ? 1 : 0, playlist: loop ? videoId : undefined },
            events: {
                onReady: (ev) => {
                    try {
                        ev.target.setVolume(Math.round(volume01 * 100));
                        ev.target.playVideo();
                    } catch (_) {}
                },
                onStateChange: (ev) => {
                    if (ev.data === YT.PlayerState.ENDED) {
                        if (loop) ev.target.playVideo();
                        else if (typeof onEnded === "function") onEnded();
                    }
                }
            }
        });
        if (channel === "bgm") ytBgmPlayer = player;
        else ytPriorityPlayer = player;
    }

    function openSpotifyMiniToast(title, spType, spId) {
        document.getElementById("mv-spotify-mini")?.remove();
        const box = document.createElement("div");
        box.id = "mv-spotify-mini";
        box.style.cssText = "position:fixed;bottom:14px;left:14px;z-index:99990;width:310px;background:#070a12;border:1.5px solid #22c55e;border-radius:10px;padding:8px;box-shadow:0 12px 35px #000;";
        box.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:monospace;font-size:11px;color:#86efac;">
                <span>🎵 ${esc(title)} (Spotify)</span>
                <button type="button" style="width:auto;background:transparent;border:none;color:#f8fafc;cursor:pointer;">✕</button>
            </div>
            <iframe style="border-radius:8px;" src="https://open.spotify.com/embed/${spType}/${spId}?utm_source=generator&theme=0" width="100%" height="80" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media;"></iframe>
        `;
        box.querySelector("button").onclick = () => box.remove();
        document.body.appendChild(box);
    }

    // --- EXECUÇÃO LOCAL DE SINAIS DE ÁUDIO ---
    async function executeAudioSignalLocal(sig) {
        if (!sig || !sig.id || sig.id === lastAudioSignalId) return;
        if (Date.now() - (sig.ts || 0) > 15000) return;
        lastAudioSignalId = sig.id;

        if (sig.cmd === "play_bgm") {
            stopLocalBgmOnly();
            const parsed = parseAudioUrl(sig.url);
            if (!parsed) return;
            state.bgmUrl = sig.url;
            state.bgmName = sig.name || "Trilha";
            state.bgmLoop = sig.loop !== false;
            state.bgmVol = typeof sig.volume === "number" ? sig.volume : state.bgmVol;
            const effVol = state.priorityActive ? Math.max(0.03, state.bgmVol * state.duckFactor) : state.bgmVol;

            if (parsed.kind === "youtube") {
                state.bgmMode = "yt";
                await playYtOnChannel("bgm", parsed.videoId, effVol, state.bgmLoop, () => {
                    if (game.user.isGM) advanceQueueIfAny();
                });
            } else if (parsed.kind === "spotify") {
                state.bgmMode = "spotify";
                openSpotifyMiniToast(sig.name || "Spotify", parsed.spType, parsed.spId);
            } else {
                // Playlist nativa do Foundry é disparada pelo GM; clientes já recebem pelo Foundry!
                state.bgmMode = "native";
            }
            notifyEngineUI();
        } else if (sig.cmd === "stop_bgm") {
            stopLocalBgmOnly();
            state.bgmUrl = null;
            state.bgmName = "Nenhuma faixa tocando";
            state.bgmMode = "idle";
            notifyEngineUI();
        } else if (sig.cmd === "set_bgm_vol") {
            state.bgmVol = Number(sig.volume ?? 0.5);
            applyBgmDucking(state.priorityActive);
            notifyEngineUI();
        } else if (sig.cmd === "play_priority") {
            stopLocalPriorityOnly(false);
            const parsed = parseAudioUrl(sig.url);
            if (!parsed) return;
            state.priorityActive = true;
            state.priorityName = sig.name || "Tema de Personagem";
            state.priorityUrl = sig.url;
            applyBgmDucking(true);

            const vol = typeof sig.volume === "number" ? sig.volume : Math.min(1, state.bgmVol + 0.15);
            const onEnd = () => {
                stopLocalPriorityOnly(true);
                if (game.user.isGM) advanceQueueIfAny();
            };

            if (parsed.kind === "youtube") {
                await playYtOnChannel("priority", parsed.videoId, vol, Boolean(sig.loop), onEnd);
            } else if (parsed.kind === "spotify") {
                openSpotifyMiniToast(sig.name, parsed.spType, parsed.spId);
            } else {
                try {
                    const aud = new Audio(parsed.url);
                    aud.volume = vol;
                    aud.loop = Boolean(sig.loop);
                    aud.onended = onEnd;
                    aud.play().catch(() => {});
                    htmlPriorityAudio = aud;
                } catch (_) {}
            }
            notifyEngineUI();
        } else if (sig.cmd === "stop_priority") {
            stopLocalPriorityOnly(true);
            notifyEngineUI();
        } else if (sig.cmd === "play_sfx") {
            const parsed = parseAudioUrl(sig.url);
            if (!parsed) return;
            const vol = typeof sig.volume === "number" ? sig.volume : 0.65;
            const isLoop = Boolean(sig.loop);
            const sfxId = sig.sfxId || ("sfx-" + uid());

            if (isLoop && activeLoopSfx.has(sfxId)) stopLoopSfxLocal(sfxId);

            if (parsed.kind === "youtube") {
                const YT = await ensureYouTubeAPI();
                if (!YT?.Player) return;
                const slot = ensureHiddenYtHost(`mv-yt-sfx-${sfxId}`);
                const p = new YT.Player(slot, {
                    width: "200", height: "200", videoId: parsed.videoId,
                    playerVars: { autoplay: 1, controls: 0, loop: isLoop ? 1 : 0, playlist: isLoop ? parsed.videoId : undefined },
                    events: {
                        onReady: (ev) => { try { ev.target.setVolume(Math.round(vol * 100)); ev.target.playVideo(); } catch (_) {} },
                        onStateChange: (ev) => {
                            if (ev.data === YT.PlayerState.ENDED && !isLoop) {
                                try { p.destroy(); document.getElementById(slot)?.remove(); } catch (_) {}
                            }
                        }
                    }
                });
                if (isLoop) activeLoopSfx.set(sfxId, { name: sig.name || "SFX", ytPlayer: p, slot });
            } else if (parsed.kind === "direct") {
                try {
                    const aud = new Audio(parsed.url);
                    aud.volume = vol;
                    aud.loop = isLoop;
                    aud.play().catch(() => {});
                    if (isLoop) activeLoopSfx.set(sfxId, { name: sig.name || "SFX", audio: aud });
                } catch (_) {}
            }
            notifyEngineUI();
        } else if (sig.cmd === "stop_sfx") {
            if (sig.sfxId === "__ALL__") {
                Array.from(activeLoopSfx.keys()).forEach((k) => stopLoopSfxLocal(k));
            } else {
                stopLoopSfxLocal(sig.sfxId);
            }
            notifyEngineUI();
        }
    }

    function stopLocalBgmOnly() {
        destroyYtPlayer("bgm");
        if (gmPreviewAudio) { try { gmPreviewAudio.pause(); } catch (_) {} gmPreviewAudio = null; }
        document.getElementById("mv-spotify-mini")?.remove();
    }

    function stopLocalPriorityOnly(restoreDuck = true) {
        destroyYtPlayer("priority");
        if (htmlPriorityAudio) { try { htmlPriorityAudio.pause(); } catch (_) {} htmlPriorityAudio = null; }
        state.priorityActive = false;
        state.priorityName = "";
        state.priorityUrl = null;
        if (restoreDuck) applyBgmDucking(false);
    }

    function stopLoopSfxLocal(sfxId) {
        const entry = activeLoopSfx.get(sfxId);
        if (!entry) return;
        if (entry.audio) { try { entry.audio.pause(); } catch (_) {} }
        if (entry.ytPlayer) { try { entry.ytPlayer.stopVideo?.(); entry.ytPlayer.destroy?.(); } catch (_) {} }
        if (entry.slot) document.getElementById(entry.slot)?.remove();
        activeLoopSfx.delete(sfxId);
    }

    // --- ENVIO SINCRONIZADO (GM via World Setting | Jogador via Actor Flag) ---
    async function broadcastAudioCommand(payload, actorForPlayer = null) {
        const sig = { id: "aud-" + uid(), ts: Date.now(), sender: game.user.name, ...payload };
        if (game.user.isGM) {
            await game.settings.set(NS, AUDIO_STATE_KEY, sig);
        } else {
            const actor = actorForPlayer || game.user.character;
            if (!actor) return executeAudioSignalLocal(sig);
            await actor.setFlag(NS, "mvActorAudioPing", sig);
        }
    }

    async function ensureNativePlaylistSound(name, url) {
        let pl = game.playlists.getName(NATIVE_PLAYLIST_NAME);
        if (!pl) {
            pl = await Playlist.create({ name: NATIVE_PLAYLIST_NAME, mode: CONST.PLAYLIST_MODES.DISABLED });
        }
        let sound = pl.sounds.find((s) => s.path === url);
        if (!sound) {
            const created = await pl.createEmbeddedDocuments("PlaylistSound", [{ name, path: url, volume: state.bgmVol, repeat: state.bgmLoop }]);
            sound = created[0];
        }
        return { pl, sound };
    }

    // --- API PÚBLICA DE CONTROLE DO MOTOR DE ÁUDIO ---
    async function playBgmForAll(url, name = "Trilha", opts = {}) {
        if (!game.user.isGM) return;
        const parsed = parseAudioUrl(url);
        if (!parsed) return;

        // Para playlist nativa antes de trocar
        const pl = game.playlists.getName(NATIVE_PLAYLIST_NAME);
        if (pl) await pl.stopAll();

        if (parsed.kind === "direct") {
            try {
                const { pl: playlist, sound } = await ensureNativePlaylistSound(name, parsed.url);
                const effVol = state.priorityActive ? Math.max(0.03, state.bgmVol * state.duckFactor) : state.bgmVol;
                await sound.update({ volume: effVol, repeat: opts.loop ?? state.bgmLoop });
                await playlist.playSound(sound);
            } catch (err) {
                console.warn("Multiversus Audio | Falha Playlist Nativa, tocando fallback:", err);
            }
        }
        await broadcastAudioCommand({ cmd: "play_bgm", url: parsed.url, name, loop: opts.loop ?? state.bgmLoop, volume: state.bgmVol });
    }

    async function playPreviewLocal(url, name = "Preview") {
        stopLocalBgmOnly();
        const parsed = parseAudioUrl(url);
        if (!parsed) return;
        state.bgmUrl = url;
        state.bgmName = `${name} [SÓ VOCÊ]`;
        state.bgmMode = "preview";
        if (parsed.kind === "youtube") {
            await playYtOnChannel("bgm", parsed.videoId, state.bgmVol, state.bgmLoop);
        } else if (parsed.kind === "spotify") {
            openSpotifyMiniToast(name, parsed.spType, parsed.spId);
        } else {
            const a = new Audio(parsed.url);
            a.volume = state.bgmVol; a.loop = state.bgmLoop;
            a.play().catch(() => ui.notifications.warn("Autoplay bloqueado ou link inválido."));
            gmPreviewAudio = a;
        }
        notifyEngineUI();
    }

    async function stopBgmAll(triggerQueue = false) {
        if (game.user.isGM) {
            const pl = game.playlists.getName(NATIVE_PLAYLIST_NAME);
            if (pl) await pl.stopAll();
            await broadcastAudioCommand({ cmd: "stop_bgm" });
            if (triggerQueue) await advanceQueueIfAny();
        } else {
            stopLocalBgmOnly();
            notifyEngineUI();
        }
    }

    async function playPriorityTheme(url, name, opts = {}) {
        const parsed = parseAudioUrl(url);
        if (!parsed) return ui.notifications.warn("Link de música tema inválido.");
        await broadcastAudioCommand({
            cmd: "play_priority",
            url: parsed.url,
            name: name || "Música Tema",
            loop: opts.loop !== false,
            volume: opts.volume ?? Math.min(1, state.bgmVol + 0.15)
        }, opts.actor || null);
    }

    async function stopPriorityTheme(triggerQueue = true, actor = null) {
        await broadcastAudioCommand({ cmd: "stop_priority" }, actor);
        if (triggerQueue && game.user.isGM) {
            setTimeout(() => advanceQueueIfAny(), 220);
        }
    }

    async function playSfxForAll(url, name, opts = {}) {
        const parsed = parseAudioUrl(url);
        if (!parsed) return;
        await broadcastAudioCommand({
            cmd: "play_sfx",
            sfxId: opts.sfxId || ("sfx-" + uid()),
            url: parsed.url,
            name: name || "Efeito Sonoro",
            loop: Boolean(opts.loop),
            volume: opts.volume ?? 0.65
        }, opts.actor || null);
    }

    async function stopSfxForAll(sfxId = "__ALL__", actor = null) {
        await broadcastAudioCommand({ cmd: "stop_sfx", sfxId }, actor);
    }

    function enqueueTrack(name, url) {
        state.queue.push({ id: "q-" + uid(), name, url });
        notifyEngineUI();
        ui.notifications?.info(`➕ "${name}" adicionada à sequência (posição #${state.queue.length}).`);
    }

    function removeFromQueue(qId) {
        state.queue = state.queue.filter((x) => x.id !== qId);
        notifyEngineUI();
    }

    async function advanceQueueIfAny() {
        if (!game.user.isGM || !state.queue.length) return false;
        const next = state.queue.shift();
        notifyEngineUI();
        await playBgmForAll(next.url, next.name);
        ui.notifications?.info(`⏭️ Tocando próxima da sequência: "${next.name}"`);
        return true;
    }

    function scheduleTimedSfx({ name, url, delaySec = 10, repeatSec = 0, loop = false }) {
        const id = "tm-" + uid();
        const item = { id, name, url, delaySec, repeatSec, timeoutId: null, intervalId: null };
        item.timeoutId = setTimeout(() => {
            playSfxForAll(url, name, { loop });
            if (repeatSec > 0) {
                item.intervalId = setInterval(() => playSfxForAll(url, name, { loop }), repeatSec * 1000);
            } else {
                state.scheduledTimers = state.scheduledTimers.filter((t) => t.id !== id);
                notifyEngineUI();
            }
        }, Math.max(1, delaySec) * 1000);
        state.scheduledTimers.push(item);
        notifyEngineUI();
        ui.notifications?.info(`⏱️ "${name}" agendado para daqui a ${delaySec}s${repeatSec > 0 ? ` (repetindo a cada ${repeatSec}s)` : ""}.`);
    }

    function cancelScheduledTimer(id) {
        const t = state.scheduledTimers.find((x) => x.id === id);
        if (!t) return;
        if (t.timeoutId) clearTimeout(t.timeoutId);
        if (t.intervalId) clearInterval(t.intervalId);
        state.scheduledTimers = state.scheduledTimers.filter((x) => x.id !== id);
        notifyEngineUI();
    }

    // --- AUTO-TEMA NO TURNO DE COMBATE (COMBAT CAROUSEL / TRACKER) ---
    Hooks.on("updateCombat", (combat, changed) => {
        if (!game.user?.isGM || !state.autoCombatTheme) return;
        if (changed.turn === undefined && changed.round === undefined) return;
        if (!combat.started) return;

        const actor = combat.combatant?.actor;
        const charAudio = actor?.flags?.[NS]?.charAudio;
        if (charAudio?.autoCombat && Array.isArray(charAudio.themes) && charAudio.themes.length) {
            const mainTheme = charAudio.themes.find((t) => t.isPrimary) || charAudio.themes[0];
            if (mainTheme?.url) {
                playPriorityTheme(mainTheme.url, `${actor.name} — ${mainTheme.name}`, { loop: true, actor });
                return;
            }
        }
        // Se o próximo turno não tem tema próprio e havia um tema de turno tocando, restaura BGM suavemente
        if (state.priorityActive) {
            stopPriorityTheme(false);
        }
    });

    Hooks.on("deleteCombat", () => {
        if (game.user?.isGM && state.priorityActive) stopPriorityTheme(false);
    });

    // ========================================================================
    // 4. PONTE REAL COM TEATRO-VIDEO v1.1.8 (ATIVA, REMOVE & COR DA AURA!)
    // ========================================================================
    function isActorOnTeatroStage(actorId) {
        if (!actorId) return false;
        if (document.querySelector(`.teatro-actor-wrapper[data-id="${actorId}"]`)) return true;
        try {
            const st = game.settings.get(TEATRO_MOD, "activeVideosState") || {};
            return Boolean(st[actorId]);
        } catch (_) { return false; }
    }

    function findActorForTeatro(nameOrId) {
        if (!nameOrId) return null;
        const byId = game.actors.get(nameOrId);
        if (byId) return byId;
        const t = norm(nameOrId);
        return game.actors.find((a) => norm(a.name) === t)
            || game.actors.find((a) => norm(a.name).includes(t));
    }

    async function ensureTeatroPanelRendered() {
        if (ui.teatroControlPanel?.rendered && ui.teatroControlPanel.element?.length) {
            return ui.teatroControlPanel;
        }
        const btn = document.getElementById("teatro-independent-btn");
        if (!btn) return null;
        btn.click();
        for (let i = 0; i < 20; i++) {
            await new Promise((r) => setTimeout(r, 70));
            if (ui.teatroControlPanel?.rendered && ui.teatroControlPanel.element?.length) {
                return ui.teatroControlPanel;
            }
        }
        return ui.teatroControlPanel || null;
    }

    async function toggleActorInTeatro(nameOrId, opts = {}) {
        let actor = findActorForTeatro(nameOrId);

        // Se o NPC existe só na Central MV e ainda não tem Actor no Foundry, oferece criar na hora!
        if (!actor && game.user.isGM && typeof nameOrId === "string") {
            const atlas = game.settings.get(NS, ATLAS_KEY) || {};
            const npc = (atlas.npcs || []).find((n) => norm(n.name) === norm(nameOrId));
            const img = npc?.img || npc?.iconImg || "";
            const ok = await Dialog.confirm({
                title: `🎭 "${nameOrId}" não existe nos Atores do Foundry`,
                content: `<p>O módulo <b>Teatro em Vídeo</b> precisa de um Ator no Foundry para colocar o personagem em cena. Deseja criar o Ator <b>${esc(nameOrId)}</b> automaticamente com a imagem da Central e colocá-lo no Teatro?</p>`
            });
            if (!ok) return false;
            actor = await Actor.create({
                name: npc?.name || nameOrId,
                type: "character",
                img: img || "icons/svg/mystery-man.svg",
                flags: img ? { [TEATRO_MOD]: { customMedia: img } } : {}
            });
            await new Promise((r) => setTimeout(r, 250));
        }

        if (!actor) {
            ui.notifications.warn(`🎭 Ator "${nameOrId}" não encontrado no Foundry.`);
            return false;
        }

        // Atualiza a cor da aura no teatro-video se foi passada
        if (opts.auraColor) {
            await actor.setFlag(TEATRO_MOD, "auraColor", opts.auraColor);
        }

        // Garante imagem da Central se o ator estiver com mystery-man
        if (game.user.isGM && /mystery-man/i.test(actor.img || "") && !actor.getFlag(TEATRO_MOD, "customMedia")) {
            const atlas = game.settings.get(NS, ATLAS_KEY) || {};
            const npc = (atlas.npcs || []).find((n) => norm(n.name) === norm(actor.name));
            const fallbackImg = npc?.img || npc?.iconImg;
            if (fallbackImg) await actor.setFlag(TEATRO_MOD, "customMedia", fallbackImg);
        }

        const panel = await ensureTeatroPanelRendered();
        if (!panel?.element?.length) {
            ui.notifications.warn("Módulo Teatro em Vídeo não está ativo.");
            return false;
        }

        // Garante que o item existe no DOM do TeatroControlPanel e clica direto no card real!
        let item = panel.element[0].querySelector(`.teatro-actor-item[data-actor-id="${actor.id}"]`);
        if (!item) {
            panel.render(false);
            await new Promise((r) => setTimeout(r, 200));
            item = panel.element[0]?.querySelector(`.teatro-actor-item[data-actor-id="${actor.id}"]`);
        }

        if (item) {
            const wasActive = isActorOnTeatroStage(actor.id);
            item.click();
            ui.notifications.info(wasActive ? `🎭 "${actor.name}" removido do Teatro.` : `🎭 "${actor.name}" entrou em cena no Teatro!`);
            return true;
        }

        ui.notifications.warn(`🎭 "${actor.name}" não tem mídia válida configurada para o Teatro.`);
        return false;
    }

    async function setTeatroAuraColor(nameOrId, hexColor) {
        const actor = findActorForTeatro(nameOrId);
        if (!actor) return ui.notifications.warn(`Ator "${nameOrId}" não encontrado.`);
        await actor.setFlag(TEATRO_MOD, "auraColor", hexColor);
        ui.notifications.info(`🎨 Aura do Teatro de "${actor.name}" definida para ${hexColor}`);
    }

    // ========================================================================
    // 5. PROJEÇÃO DO DOSSIÊ PADRÃO REAL + ENTRADA RP CUSTOMIZADA
    // ========================================================================
    let lastCastId = "";

    function ensureDossierCastCSS() {
        if (document.getElementById("mv-dossier-cast-css")) return;
        const st = document.createElement("style");
        st.id = "mv-dossier-cast-css";
        st.textContent = `
            #mv-rp-intro-overlay {
                position: fixed; inset: 0; z-index: 2147483620;
                background: rgba(2, 4, 9, 0.92);
                display: flex; flex-direction: column; align-items: center; justify-content: center;
                padding: 24px; text-align: center; cursor: pointer;
                animation: mvRpIn 0.35s ease;
            }
            #mv-rp-intro-overlay.leaving { opacity: 0; transition: opacity 0.45s ease; }
            @keyframes mvRpIn { from { opacity: 0; } to { opacity: 1; } }
            .mv-rp-bars::before, .mv-rp-bars::after {
                content: ""; position: fixed; left: 0; right: 0; height: 9vh;
                background: #000; z-index: 1; pointer-events: none;
            }
            .mv-rp-bars::before { top: 0; border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, transparent); }
            .mv-rp-bars::after { bottom: 0; border-top: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, transparent); }
            .mv-rp-portrait {
                width: 150px; height: 150px; border-radius: 50%; object-fit: cover;
                border: 2.5px solid var(--mv-ui-p, #38bdf8);
                box-shadow: 0 0 40px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 60%, transparent);
                margin-bottom: 16px; position: relative; z-index: 2;
            }
            .mv-rp-kicker {
                font-family: var(--mv-ui-fh, monospace); font-size: 11px; letter-spacing: 3px;
                color: var(--mv-ui-p, #38bdf8); text-transform: uppercase; margin-bottom: 8px; z-index: 2;
            }
            .mv-rp-title {
                font-family: var(--mv-ui-fh, 'Cinzel', serif); font-size: clamp(26px, 4.5vw, 48px);
                font-weight: 800; color: #ffffff; letter-spacing: 2.5px; text-transform: uppercase;
                text-shadow: 0 0 28px var(--mv-ui-p, #38bdf8), 0 4px 12px #000; z-index: 2;
            }
            .mv-rp-quote {
                max-width: 680px; margin-top: 14px; font-size: 15px; line-height: 1.55;
                color: #e2e8f0; font-style: italic; z-index: 2;
            }
        `;
        document.head.appendChild(st);
    }

    function openRealDossierLocal(entryName, kind = "npc") {
        const atlas = game.settings.get(NS, ATLAS_KEY) || {};
        const list = kind === "faction" ? (atlas.factions || []) : (kind === "player" ? (atlas.players || []) : (atlas.npcs || []));
        const obj = list.find((x) => norm(x?.name) === norm(entryName));
        if (!obj) return;

        // playerMode = true para jogadores (mantém segredos do GM ocultos!), false só se GM quiser
        const playerMode = !game.user.isGM;
        if (window.MVDragonDB?.openProfile) {
            window.MVDragonDB.openProfile(obj, kind, playerMode);
        }
    }

    function handleIncomingDossierCast(val) {
        if (!val || !val.id || val.id === lastCastId) return;
        if (Date.now() - (val.ts || 0) > 20000) return;
        lastCastId = val.id;

        const target = val.targetUserId || "all";
        if (target !== "all" && target !== game.user?.id) return;

        if (val.style === "direct") {
            openRealDossierLocal(val.entryName, val.kind);
            return;
        }

        ensureDossierCastCSS();
        document.getElementById("mv-rp-intro-overlay")?.remove();
        const ov = document.createElement("div");
        ov.id = "mv-rp-intro-overlay";
        if (val.style === "cinema") ov.classList.add("mv-rp-bars");

        if (val.style === "custom_html" && val.customHtml) {
            ov.innerHTML = `<div style="max-width:860px;width:92vw;max-height:82vh;overflow:auto;position:relative;z-index:2;">${val.customHtml}</div><div style="margin-top:12px;font-size:10px;color:#94a3b8;z-index:2;">Clique para abrir o Dossiê</div>`;
        } else {
            const kicker = val.style === "dragon_alert"
                ? "TERMINAL D.R.A.G.O.N. // ARQUIVO DESCRIPTOGRAFADO"
                : (val.kicker || "PRESENÇA IDENTIFICADA");
            ov.innerHTML = `
                ${val.img ? `<img class="mv-rp-portrait" src="${esc(val.img)}" />` : ""}
                <div class="mv-rp-kicker">${esc(kicker)}</div>
                <div class="mv-rp-title">${esc(val.entryName)}</div>
                ${val.rpText ? `<div class="mv-rp-quote">"${esc(val.rpText)}"</div>` : ""}
                <div style="margin-top:20px;font-size:10px;color:rgba(203,213,225,0.5);letter-spacing:1.5px;z-index:2;">CLIQUE PARA ABRIR O DOSSIÊ</div>
            `;
        }

        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            ov.classList.add("leaving");
            setTimeout(() => {
                ov.remove();
                if (val.openDossierAfter !== false) openRealDossierLocal(val.entryName, val.kind);
            }, 380);
        };
        ov.onclick = finish;
        document.body.appendChild(ov);
        setTimeout(finish, Number(val.durationMs) || 3400);
    }

    function promptCastRealDossier(entryName, kind = "npc", targetUserId = "all") {
        const atlas = game.settings.get(NS, ATLAS_KEY) || {};
        const list = kind === "faction" ? (atlas.factions || []) : (kind === "player" ? (atlas.players || []) : (atlas.npcs || []));
        const obj = list.find((x) => norm(x?.name) === norm(entryName));
        if (!obj) return ui.notifications.warn(`"${entryName}" não encontrado na Central MV.`);

        const actor = findActorForTeatro(entryName);
        const charThemes = actor?.flags?.[NS]?.charAudio?.themes || [];

        new Dialog({
            title: `📢 Projetar Dossiê Padrão — ${obj.name}`,
            content: `
                <div style="display:flex;flex-direction:column;gap:8px;font-family:monospace;">
                    <label style="font-size:11px;font-weight:700;">Estilo de Entrada (RP):</label>
                    <select id="dc-style">
                        <option value="cinema">🎬 Entrada Cinematográfica (Faixas Pretas + Frase) ➔ Dossiê Padrão</option>
                        <option value="dragon_alert">💻 Alerta D.R.A.G.O.N. (Arquivo Descriptografado) ➔ Dossiê Padrão</option>
                        <option value="direct">⚡ Direto no Dossiê Padrão (Sem entrada)</option>
                        <option value="custom_html">✨ Entrada HTML Customizada ➔ Dossiê Padrão</option>
                    </select>
                    <input type="text" id="dc-kicker" value="${esc(obj.factionName || "ARQUIVO DE INDIVÍDUO")}" placeholder="Subtítulo / Cabeçalho da entrada..." />
                    <textarea id="dc-rp" rows="3" placeholder="Frase ou comando de RP na entrada (ex: O ar gela quando as quatro lâminas se erguem...)"></textarea>
                    <textarea id="dc-html" rows="3" style="display:none;" placeholder="Cole HTML customizado da tela de entrada..."></textarea>
                    <label style="font-size:11px;display:flex;gap:6px;align-items:center;"><input type="checkbox" id="dc-open-dos" checked /> Abrir o Dossiê Padrão da Central logo após a entrada</label>
                    <label style="font-size:11px;display:flex;gap:6px;align-items:center;"><input type="checkbox" id="dc-teatro" /> 🎭 Também colocar no Teatro simultaneamente</label>
                    ${charThemes.length ? `<label style="font-size:11px;display:flex;gap:6px;align-items:center;"><input type="checkbox" id="dc-music" checked /> 🎵 Tocar Música Tema (${esc(charThemes[0].name)}) abaixando a BGM</label>` : ""}
                </div>`,
            render: (html) => {
                html.find("#dc-style").on("change", function () {
                    const isCustom = this.value === "custom_html";
                    html.find("#dc-html").toggle(isCustom);
                    html.find("#dc-rp, #dc-kicker").toggle(!isCustom && this.value !== "direct");
                });
            },
            buttons: {
                go: {
                    label: "📢 Projetar Agora",
                    callback: async (html) => {
                        const style = html.find("#dc-style").val();
                        const kicker = html.find("#dc-kicker").val() || "";
                        const rpText = html.find("#dc-rp").val() || "";
                        const customHtml = html.find("#dc-html").val() || "";
                        const openDossierAfter = html.find("#dc-open-dos").is(":checked");

                        if (html.find("#dc-teatro").is(":checked")) {
                            toggleActorInTeatro(obj.name);
                        }
                        if (charThemes.length && html.find("#dc-music").is(":checked")) {
                            playPriorityTheme(charThemes[0].url, `${obj.name} — ${charThemes[0].name}`, { loop: true, actor });
                        }

                        await game.settings.set(NS, DOSSIER_CAST_KEY, {
                            id: "dc-" + uid(), ts: Date.now(), targetUserId,
                            entryName: obj.name, kind, img: obj.img || obj.iconImg || "",
                            style, kicker, rpText, customHtml, openDossierAfter
                        });
                        ui.notifications.info(`📢 Dossiê Padrão de "${obj.name}" projetado!`);
                    }
                }
            },
            default: "go"
        }, { width: 520 }).render(true);
    }

    // ========================================================================
    // 6. MINI-SOUNDBOARD FLUTUANTE DO PERSONAGEM (DUPLO CLIQUE + KEYBINDS)
    // ========================================================================
    function openActorSoundboard(actor) {
        if (!actor) return ui.notifications.warn("Nenhum personagem vinculado.");
        document.getElementById("mv-char-sfx-board")?.remove();
        const cfg = foundry.utils.deepClone(actor.flags?.[NS]?.charAudio || { themes: [], sfx: [], autoCombat: false });

        const box = document.createElement("div");
        box.id = "mv-char-sfx-board";
        box.style.cssText = `
            position:fixed; bottom:70px; right:330px; z-index:99985; width:300px; max-height:70vh;
            display:flex; flex-direction:column; gap:8px; padding:10px 12px;
            background:color-mix(in srgb, var(--mv-ui-bg, #070a12) 95%, #000);
            border:1.5px solid var(--mv-ui-p, #38bdf8); border-radius:8px;
            box-shadow:0 16px 45px rgba(0,0,0,0.92); color:#f1f5f9; font-family:var(--mv-ui-fb, monospace);
        `;

        const themesHtml = (cfg.themes || []).map((t) => `
            <button type="button" class="mv-sb-theme" data-url="${esc(t.url)}" data-nm="${esc(t.name)}" title="DUPLO CLIQUE para tocar música tema para a mesa"
                style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border-radius:5px;background:rgba(255,255,255,0.06);border:1px solid var(--mv-ui-p,#38bdf8);color:#fff;cursor:pointer;font-size:11px;">
                <span>🎭 ${esc(t.name)}</span><small style="color:var(--mv-ui-p,#38bdf8);">2x Clique</small>
            </button>`).join("");

        const sfxHtml = (cfg.sfx || []).map((s) => `
            <button type="button" class="mv-sb-sfx" data-id="${esc(s.id)}" data-url="${esc(s.url)}" data-nm="${esc(s.name)}" data-loop="${s.loop ? "1" : "0"}"
                title="DUPLO CLIQUE para disparar (${s.loop ? "Duradouro" : "Imediato"})${s.keybind ? " | Atalho: " + s.keybind : ""}"
                style="display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 5px;border-radius:6px;background:rgba(0,0,0,0.5);border:1px solid #334155;color:#f8fafc;cursor:pointer;font-size:10.5px;">
                <span style="font-size:18px;">${esc(s.icon || "⚡")}</span>
                <strong style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.name)}</strong>
                <small style="font-size:8.5px;color:#94a3b8;">${s.loop ? "🌧️ Loop" : "⚡ 1x"}${s.keybind ? " • " + esc(s.keybind) : ""}</small>
            </button>`).join("");

        box.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:6px;">
                <strong style="color:var(--mv-ui-p,#38bdf8);font-size:11.5px;">🎛️ SOUNDBOARD — ${esc(actor.name)}</strong>
                <div style="display:flex;gap:4px;">
                    <button type="button" id="mv-sb-stop" title="Parar Tema/SFX" style="width:auto;background:#7f1d1d;border:1px solid #ef4444;color:#fecaca;padding:2px 6px;border-radius:4px;cursor:pointer;font-size:10px;">⏹</button>
                    <button type="button" id="mv-sb-x" style="width:auto;background:transparent;border:1px solid #475569;color:#fff;padding:2px 6px;border-radius:4px;cursor:pointer;font-size:10px;">✕</button>
                </div>
            </div>
            <div style="font-size:9.5px;color:#fbbf24;background:rgba(251,191,36,0.1);border:1px dashed rgba(251,191,36,0.4);padding:4px 7px;border-radius:4px;text-align:center;">
                🛡️ Proteção ativa: use <b>DUPLO CLIQUE</b> para disparar sons (evita cliques acidentais).
            </div>
            ${themesHtml ? `<div style="display:flex;flex-direction:column;gap:4px;">${themesHtml}</div>` : ""}
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;overflow-y:auto;">
                ${sfxHtml || `<div style="grid-column:1/-1;font-size:10.5px;color:#94a3b8;text-align:center;padding:8px;">Nenhum efeito sonoro cadastrado nas Configurações da ficha.</div>`}
            </div>
        `;

        box.querySelector("#mv-sb-x").onclick = () => box.remove();
        box.querySelector("#mv-sb-stop").onclick = () => { stopPriorityTheme(false, actor); stopSfxForAll("__ALL__", actor); };
        box.querySelectorAll(".mv-sb-theme").forEach((b) => {
            b.ondblclick = () => {
                playPriorityTheme(b.dataset.url, `${actor.name} — ${b.dataset.nm}`, { loop: true, actor });
                ui.notifications.info(`🎵 Tema "${b.dataset.nm}" disparado para a mesa!`);
            };
        });
        box.querySelectorAll(".mv-sb-sfx").forEach((b) => {
            b.ondblclick = () => {
                playSfxForAll(b.dataset.url, b.dataset.nm, { sfxId: b.dataset.id, loop: b.dataset.loop === "1", actor });
                ui.notifications.info(`⚡ SFX "${b.dataset.nm}" disparado!`);
            };
        });
        document.body.appendChild(box);
    }

    // Listener de Keybinds de SFX do personagem do jogador (ex: Alt+1 .. Alt+9)
    window.addEventListener("keydown", (e) => {
        if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
        if (!e.altKey || e.ctrlKey || e.metaKey) return;
        const keyStr = `Alt+${e.key.toUpperCase()}`;
        const actor = game.user?.character || canvas?.tokens?.controlled?.[0]?.actor;
        const sfxList = actor?.flags?.[NS]?.charAudio?.sfx || [];
        const match = sfxList.find((s) => String(s.keybind || "").toUpperCase() === keyStr.toUpperCase());
        if (match) {
            e.preventDefault();
            playSfxForAll(match.url, match.name, { sfxId: match.id, loop: Boolean(match.loop), actor });
        }
    });

    // ========================================================================
    // 7. UPGRADE VISUAL & FUNCIONAL NA ABA DE CONFIGURAÇÕES DA FICHA (.terminal-wrapper)
    // ========================================================================
    function openAudioLinkGuidePopup() {
        new Dialog({
            title: "🎵 Como pegar links de Música & Efeitos Sonoros",
            content: `
                <div style="font-family:monospace;font-size:12px;line-height:1.55;color:#e2e8f0;">
                    <p><b>1. YouTube (Mais Fácil — Funciona p/ Todos!):</b><br>
                    Copie o link normal do vídeo (<code>https://www.youtube.com/watch?v=...</code> ou <code>https://youtu.be/...</code>) e cole direto. O som toca oculto e sincronizado para toda a mesa!</p>
                    <p><b>2. Suno AI:</b><br>
                    Cole o link da música (<code>https://suno.com/song/...</code>) — o sistema converte automaticamente para o <code>.mp3</code> direto.</p>
                    <p><b>3. Link Direto (.mp3 / .ogg / GitHub):</b><br>
                    Qualquer link público que termine em <code>.mp3</code> ou <code>.ogg</code> (ex: GitHub Raw, MyInstants, Pixabay).</p>
                    <p style="color:#fbbf24;margin-bottom:0;"><b>Dica:</b> Ao disparar sua Música Tema na sessão ou no seu turno de combate, a música de fundo da cena <b>não pausa</b> — ela apenas abaixa o volume suavemente e volta ao normal quando seu tema termina!</p>
                </div>`,
            buttons: { ok: { label: "Entendi!" } }
        }, { width: 520 }).render(true);
    }

    function ensureSettingsPatchCSS() {
        if (document.getElementById("mv-sheet-cfg-upgrade-css")) return;
        const st = document.createElement("style");
        st.id = "mv-sheet-cfg-upgrade-css";
        st.textContent = `
            .terminal-wrapper .mv-ext-card {
                background: rgba(0, 0, 0, 0.36);
                border: 1px solid color-mix(in srgb, var(--c-primary, #00ff41) 38%, rgba(255,255,255,0.12));
                border-radius: 6px; padding: 12px;
                display: flex; flex-direction: column; gap: 10px;
            }
            .terminal-wrapper .mv-ext-row {
                display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
            }
            .terminal-wrapper .mv-ext-btn {
                width: auto !important; padding: 6px 10px !important; border-radius: 4px;
                background: rgba(255,255,255,0.06);
                border: 1px solid var(--c-primary, #00ff41);
                color: var(--c-primary, #00ff41);
                font-family: var(--font-head, monospace); font-size: 10.5px; font-weight: 700;
                cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: 0.15s;
            }
            .terminal-wrapper .mv-ext-btn:hover {
                background: var(--c-primary, #00ff41); color: #05070e;
                box-shadow: 0 0 12px color-mix(in srgb, var(--c-primary, #00ff41) 45%, transparent);
            }
            .terminal-wrapper .mv-ext-btn.gold { border-color: #eab308; color: #fde047; }
            .terminal-wrapper .mv-ext-btn.gold:hover { background: #eab308; color: #090600; }
            .terminal-wrapper .mv-ext-btn.danger { border-color: #ef4444; color: #fca5a5; }
            .terminal-wrapper .mv-ext-btn.danger:hover { background: #ef4444; color: #fff; }
            .terminal-wrapper .mv-ext-item {
                display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap;
                padding: 6px 8px; border-radius: 5px;
                background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.1);
                font-size: 11.5px;
            }
        `;
        document.head.appendChild(st);
    }

    function resolveActorFromSettingsEl(wrapper) {
        const win = wrapper.closest(".window-app, .application");
        const appId = win?.dataset?.appid ? Number(win.dataset.appid) : null;
        if (appId && ui.windows?.[appId]) {
            const w = ui.windows[appId];
            if (w.actor) return w.actor;
            if (w.object?.documentName === "Actor") return w.object;
        }
        const nameTxt = wrapper.querySelector(".profile-section .actor-id .name")?.textContent?.trim();
        if (nameTxt) return game.actors.find((a) => norm(a.name) === norm(nameTxt)) || null;
        return game.user?.character || null;
    }

    function renderCharacterAudioSections(grid, actor) {
        const cfg = foundry.utils.deepClone(actor.flags?.[NS]?.charAudio || { themes: [], sfx: [], autoCombat: false });
        if (!Array.isArray(cfg.themes)) cfg.themes = [];
        if (!Array.isArray(cfg.sfx)) cfg.sfx = [];

        const saveCharAudio = async () => {
            await actor.setFlag(NS, "charAudio", cfg);
            renderCharacterAudioSections(grid, actor);
        };

        // Remove versões antigas das seções extras para re-render limpo
        grid.querySelectorAll(".mv-cfg-ext-sec").forEach((n) => n.remove());

        // 1. ATALHOS GLOBAIS (TEMA CONTA, DADOS 3D, MENU INICIAL, SOUNDBOARD)
        const skipBootOn = localStorage.getItem("mv_skip_opening_v1") === "1";
        const secSys = document.createElement("section");
        secSys.className = "group mv-cfg-ext-sec";
        secSys.innerHTML = `
            <h2 class="group-title">:: CENTRAL, DADOS 3D & SISTEMA ::</h2>
            <div class="mv-ext-card">
                <div class="mv-ext-row">
                    <button type="button" class="mv-ext-btn" data-x="theme">🎨 Tema Global (Chat & UI)</button>
                    <button type="button" class="mv-ext-btn" data-x="dice3d">🎲 Estúdio Dados D10 3D</button>
                    <button type="button" class="mv-ext-btn gold" data-x="soundboard">🎛️ Abrir Meu Soundboard</button>
                </div>
                <label style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;cursor:pointer;">
                    <span>⚡ Pular Tela Inicial (Menu Principal) automaticamente ao entrar</span>
                    <input type="checkbox" data-x="skipboot" ${skipBootOn ? "checked" : ""} style="width:auto;" />
                </label>
            </div>
        `;
        secSys.querySelector('[data-x="theme"]').onclick = () => window.openMVAccountThemePicker?.();
        secSys.querySelector('[data-x="dice3d"]').onclick = () => window.openMVDiceCustomizer?.();
        secSys.querySelector('[data-x="soundboard"]').onclick = () => openActorSoundboard(actor);
        secSys.querySelector('[data-x="skipboot"]').onchange = async (e) => {
            localStorage.setItem("mv_skip_opening_v1", e.target.checked ? "1" : "0");
            try { await game.user.setFlag(NS, "skipOpeningScreen", e.target.checked); } catch (_) {}
            ui.notifications.info(e.target.checked ? "⚡ Tela de abertura será pulada ao logar." : "🎬 Tela de abertura reativada.");
        };

        // 2. MÚSICAS TEMA DO PERSONAGEM (MÚLTIPLAS + TURNO DE COMBATE + DUCKING)
        const secThemes = document.createElement("section");
        secThemes.className = "group mv-cfg-ext-sec";
        secThemes.innerHTML = `
            <h2 class="group-title" style="display:flex;justify-content:space-between;align-items:center;">
                <span>:: MÚSICAS TEMA DO PERSONAGEM ::</span>
                <button type="button" class="mv-ext-btn" data-x="guide" style="padding:2px 7px !important;font-size:9.5px;">? Como pegar Link</button>
            </h2>
            <div class="mv-ext-card">
                <label style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;cursor:pointer;">
                    <span>⚔️ Tocar Tema Principal (★) automaticamente no meu turno de combate</span>
                    <input type="checkbox" data-x="autocombat" ${cfg.autoCombat ? "checked" : ""} style="width:auto;" />
                </label>
                <div style="display:flex;flex-direction:column;gap:5px;">
                    ${cfg.themes.map((t) => `
                        <div class="mv-ext-item">
                            <span style="flex:1;min-width:120px;"><b>${t.isPrimary ? "★ " : "🎵 "}${esc(t.name)}</b></span>
                            <div class="mv-ext-row">
                                <button type="button" class="mv-ext-btn" data-t-prim="${t.id}" title="Definir como Principal (Combate)">${t.isPrimary ? "★" : "☆"}</button>
                                <button type="button" class="mv-ext-btn" data-t-prev="${t.id}" title="Ouvir só você">▶</button>
                                <button type="button" class="mv-ext-btn gold" data-t-play="${t.id}" title="Tocar na Cena (Abaixa BGM)">📢 Cena</button>
                                <button type="button" class="mv-ext-btn danger" data-t-stop="1" title="Parar Tema">⏹</button>
                                <button type="button" class="mv-ext-btn danger" data-t-del="${t.id}">✕</button>
                            </div>
                        </div>`).join("") || `<div style="font-size:11px;opacity:0.65;">Nenhuma música tema cadastrada ainda.</div>`}
                </div>
                <div style="display:grid;grid-template-columns:1fr 1.4fr auto;gap:6px;">
                    <input type="text" data-x="t-name" placeholder="Nome (ex: Tema Principal)" />
                    <input type="text" data-x="t-url" placeholder="Link YouTube, Suno ou .mp3..." />
                    <button type="button" class="mv-ext-btn" data-x="t-add">+ Tema</button>
                </div>
            </div>
        `;

        secThemes.querySelector('[data-x="guide"]').onclick = openAudioLinkGuidePopup;
        secThemes.querySelector('[data-x="autocombat"]').onchange = (e) => { cfg.autoCombat = e.target.checked; saveCharAudio(); };
        secThemes.querySelector('[data-x="t-add"]').onclick = () => {
            const name = secThemes.querySelector('[data-x="t-name"]').value.trim();
            const url = secThemes.querySelector('[data-x="t-url"]').value.trim();
            if (!name || !url) return ui.notifications.warn("Preencha nome e link do tema!");
            cfg.themes.push({ id: "th-" + uid(), name, url, isPrimary: cfg.themes.length === 0 });
            saveCharAudio();
        };
        secThemes.querySelectorAll("[data-t-prim]").forEach((b) => {
            b.onclick = () => { cfg.themes.forEach((t) => { t.isPrimary = t.id === b.dataset.tPrim; }); saveCharAudio(); };
        });
        secThemes.querySelectorAll("[data-t-prev]").forEach((b) => {
            b.onclick = () => { const t = cfg.themes.find((x) => x.id === b.dataset.tPrev); if (t) playPreviewLocal(t.url, t.name); };
        });
        secThemes.querySelectorAll("[data-t-play]").forEach((b) => {
            b.onclick = () => { const t = cfg.themes.find((x) => x.id === b.dataset.tPlay); if (t) playPriorityTheme(t.url, `${actor.name} — ${t.name}`, { loop: true, actor }); };
        });
        secThemes.querySelectorAll("[data-t-stop]").forEach((b) => { b.onclick = () => stopPriorityTheme(false, actor); });
        secThemes.querySelectorAll("[data-t-del]").forEach((b) => {
            b.onclick = () => { cfg.themes = cfg.themes.filter((x) => x.id !== b.dataset.tDel); saveCharAudio(); };
        });

        // 3. EFEITOS SONOROS DO PERSONAGEM (DUPLO CLIQUE + ÍCONE + KEYBIND)
        const secSfx = document.createElement("section");
        secSfx.className = "group mv-cfg-ext-sec";
        secSfx.innerHTML = `
            <h2 class="group-title">:: EFEITOS SONOROS DO PERSONAGEM (DUPLO CLIQUE) ::</h2>
            <div class="mv-ext-card">
                <div style="font-size:10.5px;color:#fbbf24;">🛡️ Para disparar um efeito na mesa, dê <b>DUPLO CLIQUE</b> no botão (ou use o atalho Alt+Número).</div>
                <div style="display:flex;flex-direction:column;gap:5px;">
                    ${cfg.sfx.map((s) => `
                        <div class="mv-ext-item">
                            <span style="flex:1;min-width:120px;">${esc(s.icon || "⚡")} <b>${esc(s.name)}</b> <small style="opacity:0.7;">(${s.loop ? "Duradouro" : "Imediato"}${s.keybind ? " • " + esc(s.keybind) : ""})</small></span>
                            <div class="mv-ext-row">
                                <button type="button" class="mv-ext-btn gold" data-s-dbl="${s.id}" title="DUPLO CLIQUE para disparar">2x ▶</button>
                                <button type="button" class="mv-ext-btn danger" data-s-del="${s.id}">✕</button>
                            </div>
                        </div>`).join("") || `<div style="font-size:11px;opacity:0.65;">Nenhum efeito sonoro cadastrado.</div>`}
                </div>
                <div style="display:grid;grid-template-columns:64px 1fr 1.2fr;gap:6px;">
                    <select data-x="s-icon" style="background:#060911;color:#fff;border:1px solid #444;border-radius:4px;padding:4px;">
                        ${SFX_ICONS.map((ic) => `<option value="${ic}">${ic}</option>`).join("")}
                    </select>
                    <input type="text" data-x="s-name" placeholder="Nome (ex: Corte Relâmpago)" />
                    <input type="text" data-x="s-url" placeholder="Link YouTube, Suno ou .mp3..." />
                </div>
                <div class="mv-ext-row">
                    <select data-x="s-type" style="background:#060911;color:#fff;border:1px solid #444;border-radius:4px;padding:5px;font-size:11px;">
                        <option value="once">⚡ Efeito Imediato (1x)</option>
                        <option value="loop">🌧️ Efeito Duradouro (Loop)</option>
                    </select>
                    <select data-x="s-key" style="background:#060911;color:#fff;border:1px solid #444;border-radius:4px;padding:5px;font-size:11px;">
                        <option value="">Sem atalho</option>
                        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option value="Alt+${n}">Atalho Alt+${n}</option>`).join("")}
                    </select>
                    <button type="button" class="mv-ext-btn" data-x="s-add" style="margin-left:auto;">+ Adicionar SFX</button>
                </div>
            </div>
        `;

        secSfx.querySelector('[data-x="s-add"]').onclick = () => {
            const name = secSfx.querySelector('[data-x="s-name"]').value.trim();
            const url = secSfx.querySelector('[data-x="s-url"]').value.trim();
            if (!name || !url) return ui.notifications.warn("Preencha nome e link do SFX!");
            cfg.sfx.push({
                id: "sfx-" + uid(),
                icon: secSfx.querySelector('[data-x="s-icon"]').value,
                name, url,
                loop: secSfx.querySelector('[data-x="s-type"]').value === "loop",
                keybind: secSfx.querySelector('[data-x="s-key"]').value
            });
            saveCharAudio();
        };
        secSfx.querySelectorAll("[data-s-dbl]").forEach((b) => {
            b.ondblclick = () => {
                const s = cfg.sfx.find((x) => x.id === b.dataset.sDbl);
                if (s) {
                    playSfxForAll(s.url, s.name, { sfxId: s.id, loop: s.loop, actor });
                    ui.notifications.info(`⚡ Efeito "${s.name}" disparado!`);
                }
            };
        });
        secSfx.querySelectorAll("[data-s-del]").forEach((b) => {
            b.onclick = () => { cfg.sfx = cfg.sfx.filter((x) => x.id !== b.dataset.sDel); saveCharAudio(); };
        });

        grid.appendChild(secSys);
        grid.appendChild(secThemes);
        grid.appendChild(secSfx);
    }

    function scanSettingsPanels() {
        ensureSettingsPatchCSS();
        document.querySelectorAll(".terminal-wrapper .settings-grid").forEach((grid) => {
            if (grid.dataset.mvAudioExtDone === "1") return;
            const wrapper = grid.closest(".terminal-wrapper");
            const actor = resolveActorFromSettingsEl(wrapper);
            if (!actor) return;
            grid.dataset.mvAudioExtDone = "1";
            renderCharacterAudioSections(grid, actor);
        });
    }

    // ========================================================================
    // 8. REGISTRO DE SETTINGS, HOOKS & EXPORTAÇÃO DE APIS GLOBAIS
    // ========================================================================
    function boot() {
        if (!game.settings.settings.has(`${NS}.${AUDIO_STATE_KEY}`)) {
            game.settings.register(NS, AUDIO_STATE_KEY, {
                name: "Multiversus Audio Sync", scope: "world", config: false, type: Object, default: {},
                onChange: (val) => executeAudioSignalLocal(val)
            });
        }
        if (!game.settings.settings.has(`${NS}.${DOSSIER_CAST_KEY}`)) {
            game.settings.register(NS, DOSSIER_CAST_KEY, {
                name: "Multiversus Dossier RP Cast", scope: "world", config: false, type: Object, default: {},
                onChange: (val) => handleIncomingDossierCast(val)
            });
        }
        scanSettingsPanels();
    }

    // Escuta sinais de áudio disparados por jogadores via Actor Flag
    Hooks.on("updateActor", (actor, changes) => {
        const ping = changes?.flags?.[NS]?.mvActorAudioPing;
        if (ping) executeAudioSignalLocal(ping);
    });

    if (game.ready) boot();
    else Hooks.once("ready", boot);
    setInterval(scanSettingsPanels, 550);

    window.MVAudioEngine = {
        state,
        parseAudioUrl,
        playBgmForAll,
        playPreviewLocal,
        stopBgmAll,
        playPriorityTheme,
        stopPriorityTheme,
        playSfxForAll,
        stopSfxForAll,
        enqueueTrack,
        removeFromQueue,
        advanceQueueIfAny,
        scheduleTimedSfx,
        cancelScheduledTimer,
        setVolume: async (v) => {
            state.bgmVol = Number(v);
            applyBgmDucking(state.priorityActive);
            if (game.user.isGM) await broadcastAudioCommand({ cmd: "set_bgm_vol", volume: state.bgmVol });
            notifyEngineUI();
        },
        setLoop: (val) => { state.bgmLoop = Boolean(val); notifyEngineUI(); },
        setAutoCombat: (val) => { state.autoCombatTheme = Boolean(val); notifyEngineUI(); },
        openActorSoundboard,
        openAudioLinkGuidePopup
    };

    window.MVTeatroBridge = {
        toggle: toggleActorInTeatro,
        setAuraColor: setTeatroAuraColor,
        isOnStage: isActorOnTeatroStage,
        findActor: findActorForTeatro
    };

    window.MVDossierCast = {
        promptCast: promptCastRealDossier,
        openLocal: openRealDossierLocal
    };

    console.log("Multiversus | 🎵 Motor de Áudio Universal + Teatro Bridge + Dossiê RP + Config Ficha ativos!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 11_audio_universal_teatro.js:", err);
    }
}
