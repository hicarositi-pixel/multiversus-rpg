// ============================================================================
// MULTIVERSUS — ROLETA DE SORTEIO AO VIVO (BROADCAST PARA TODOS OS JOGADORES)
// ============================================================================

const MODULE_ID = "multiversus-rpg";

const WHEEL_PALETTE = [
    "#0ea5e9", "#f59e0b", "#10b981", "#ec4899", "#8b5cf6",
    "#ef4444", "#06b6d4", "#84cc16", "#f97316", "#6366f1",
    "#14b8a6", "#e11d48", "#eab308", "#3b82f6", "#a855f7"
];

let activeRaffleCleanup = null;
const playedRaffleIds = new Set();

function ensureRaffleCSS() {
    if (document.getElementById("mv-raffle-overlay-css")) return;
    const style = document.createElement("style");
    style.id = "mv-raffle-overlay-css";
    style.textContent = `
        @keyframes mvRaffleFadeIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
        @keyframes mvRaffleWinPulse {
            0%, 100% { box-shadow: 0 0 22px rgba(255, 204, 0, 0.55), inset 0 0 18px rgba(255, 204, 0, 0.15); }
            50%      { box-shadow: 0 0 42px rgba(255, 204, 0, 0.95), inset 0 0 28px rgba(255, 204, 0, 0.3); }
        }
        #mv-raffle-overlay {
            position: fixed;
            inset: 0;
            z-index: 95000;
            background: radial-gradient(circle at center, rgba(8, 12, 24, 0.88) 0%, rgba(2, 4, 10, 0.96) 100%);
            backdrop-filter: blur(8px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            font-family: 'Share Tech Mono', monospace;
            color: #f8fafc;
        }
        .mv-raffle-card {
            width: min(760px, 95vw);
            max-height: 94vh;
            background: linear-gradient(160deg, #070b14 0%, #0d1324 55%, #060911 100%);
            border: 2px solid #ffcc00;
            border-radius: 12px;
            box-shadow: 0 24px 70px rgba(0, 0, 0, 0.95), 0 0 36px rgba(255, 204, 0, 0.25);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            animation: mvRaffleFadeIn 0.28s ease-out;
        }
        .mv-raffle-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 18px;
            background: linear-gradient(90deg, rgba(255, 204, 0, 0.16), rgba(0, 0, 0, 0.7));
            border-bottom: 1px solid rgba(255, 204, 0, 0.45);
        }
        .mv-raffle-title {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 16px;
            font-weight: 800;
            letter-spacing: 2px;
            color: #ffcc00;
            text-shadow: 0 0 12px rgba(255, 204, 0, 0.65);
        }
        .mv-raffle-tools {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .mv-raffle-tbtn {
            background: rgba(0, 0, 0, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.25);
            color: #e2e8f0;
            padding: 5px 11px;
            border-radius: 5px;
            cursor: pointer;
            font-family: inherit;
            font-size: 12px;
            font-weight: bold;
            transition: 0.15s;
        }
        .mv-raffle-tbtn:hover { border-color: #ffcc00; color: #ffcc00; }
        .mv-raffle-tbtn.close-btn:hover { border-color: #ff3333; background: #ff3333; color: #fff; }
        .mv-raffle-prizes {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 8px;
            padding: 10px 16px;
            background: rgba(0, 0, 0, 0.45);
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .mv-raffle-prize-chip {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: rgba(255, 204, 0, 0.08);
            border: 1px solid rgba(255, 204, 0, 0.45);
            border-radius: 6px;
            padding: 5px 10px;
            font-size: 12px;
        }
        .mv-raffle-prize-chip img {
            width: 28px;
            height: 28px;
            object-fit: contain;
            background: #000;
            border: 1px solid rgba(255, 204, 0, 0.5);
            border-radius: 4px;
        }
        .mv-raffle-prize-chip small {
            display: block;
            font-size: 9px;
            color: #94a3b8;
            text-transform: uppercase;
        }
        .mv-raffle-stage {
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 16px 18px 18px;
            gap: 12px;
            overflow-y: auto;
        }
        .mv-wheel-wrap {
            position: relative;
            width: min(430px, 76vw);
            height: min(430px, 76vw);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .mv-wheel-canvas {
            width: 100%;
            height: 100%;
            display: block;
            filter: drop-shadow(0 10px 28px rgba(0, 0, 0, 0.85));
        }
        .mv-wheel-pointer {
            position: absolute;
            top: -8px;
            left: 50%;
            transform: translateX(-50%);
            width: 0;
            height: 0;
            border-left: 16px solid transparent;
            border-right: 16px solid transparent;
            border-top: 32px solid #ffcc00;
            filter: drop-shadow(0 0 10px rgba(255, 204, 0, 0.9)) drop-shadow(0 3px 4px rgba(0, 0, 0, 0.9));
            z-index: 10;
            transform-origin: 50% 0%;
            transition: transform 0.06s ease-out;
        }
        .mv-wheel-pointer.kick {
            transform: translateX(-50%) rotate(-14deg);
        }
        .mv-raffle-ticker {
            min-width: 260px;
            text-align: center;
            padding: 7px 18px;
            border-radius: 999px;
            background: rgba(0, 0, 0, 0.72);
            border: 1px solid rgba(255, 204, 0, 0.55);
            font-size: 14px;
            font-weight: bold;
            letter-spacing: 1px;
            color: #fef08a;
        }
        .mv-raffle-winner-banner {
            width: 100%;
            max-width: 540px;
            padding: 14px 18px;
            border-radius: 8px;
            background: linear-gradient(135deg, rgba(255, 204, 0, 0.18), rgba(16, 185, 129, 0.14));
            border: 2px solid #ffcc00;
            text-align: center;
            display: none;
            flex-direction: column;
            gap: 6px;
            animation: mvRaffleWinPulse 1.8s infinite;
        }
        .mv-raffle-winner-banner.visible {
            display: flex;
        }
        .mv-raffle-winner-banner .win-lbl {
            font-size: 11px;
            letter-spacing: 3px;
            color: #fde047;
        }
        .mv-raffle-winner-banner .win-name {
            font-size: 26px;
            font-weight: 900;
            color: #ffffff;
            text-shadow: 0 0 16px rgba(255, 204, 0, 0.9);
            letter-spacing: 1.5px;
        }
        .mv-raffle-winner-banner .win-sub {
            font-size: 11px;
            color: #86efac;
        }
    `;
    document.head.appendChild(style);
}

function createRaffleAudio() {
    let ctx = null;
    let muted = false;
    const getCtx = () => {
        if (muted) return null;
        try {
            if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
            if (ctx.state === "suspended") ctx.resume().catch(() => {});
            return ctx;
        } catch (_) {
            return null;
        }
    };
    return {
        toggleMute() {
            muted = !muted;
            return muted;
        },
        isMuted() { return muted; },
        tick(intensity = 1) {
            const c = getCtx();
            if (!c) return;
            const now = c.currentTime;
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(720 + Math.random() * 140, now);
            osc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
            g.gain.setValueAtTime(Math.min(0.08, 0.055 * intensity), now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
            osc.connect(g);
            g.connect(c.destination);
            osc.start(now);
            osc.stop(now + 0.04);
        },
        win() {
            const c = getCtx();
            if (!c) return;
            const now = c.currentTime;
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
                const t = now + i * 0.075;
                const osc = c.createOscillator();
                const g = c.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(0.08, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
                osc.connect(g);
                g.connect(c.destination);
                osc.start(t);
                osc.stop(t + 0.6);
            });
        }
    };
}

/**
 * Intercala as entradas dos jogadores para que nomes repetidos fiquem bem distribuídos na roleta.
 */
export function buildInterleavedSlices(participants) {
    // participants: [{ userId, name, color?, entries }]
    const queues = participants
        .filter(p => (Number(p.entries) || 0) > 0)
        .map((p, idx) => ({
            userId: p.userId,
            name: p.name,
            color: p.color || WHEEL_PALETTE[idx % WHEEL_PALETTE.length],
            remaining: Number(p.entries) || 0
        }))
        .sort((a, b) => b.remaining - a.remaining);

    const slices = [];
    let safety = 0;
    while (queues.some(q => q.remaining > 0) && safety < 2000) {
        safety++;
        for (const q of queues) {
            if (q.remaining > 0) {
                slices.push({
                    userId: q.userId,
                    name: q.name,
                    color: q.color
                });
                q.remaining--;
            }
        }
    }
    return slices;
}

/**
 * Abre e anima a Roleta de Sorteio sincronizada na tela do cliente.
 * @param {object} payload - { slices, winnerSliceIndex, prizes, durationMs, subOffset, fullSpins }
 * @param {function|null} onComplete - chamado quando a roleta parar no vencedor
 */
export function playRaffleBroadcast(payload, onComplete = null) {
    if (!payload || !Array.isArray(payload.slices) || payload.slices.length === 0) return;

    const rid = payload.raffleId || null;
    if (rid) {
        if (playedRaffleIds.has(rid)) return;
        playedRaffleIds.add(rid);
        if (playedRaffleIds.size > 40) {
            const first = playedRaffleIds.values().next().value;
            playedRaffleIds.delete(first);
        }
    }
    if (payload.startedAt && (Date.now() - Number(payload.startedAt)) > 25000 && !onComplete) {
        return;
    }

    if (typeof activeRaffleCleanup === "function") {
        activeRaffleCleanup();
    }

    ensureRaffleCSS();
    const audio = createRaffleAudio();

    const slices = payload.slices;
    const total = slices.length;
    const winIdx = Math.max(0, Math.min(total - 1, Number(payload.winnerSliceIndex) || 0));
    const winner = slices[winIdx];
    const prizes = Array.isArray(payload.prizes) ? payload.prizes : [];
    const durationMs = Number(payload.durationMs) || 7800;
    const fullSpins = Number(payload.fullSpins) || 8;
    const subOffsetRatio = typeof payload.subOffset === "number" ? payload.subOffset : 0; // -0.35..+0.35

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const prizeChipsHtml = prizes.map(p => `
        <div class="mv-raffle-prize-chip">
            <img src="${esc(p.img || 'icons/svg/mystery-man.svg')}" alt="${esc(p.name)}" />
            <div>
                <strong>${esc(p.name)}</strong>
                <small>${esc(p.systemTag || 'Item')} • ${esc(p.rarity || 'Comum')}</small>
            </div>
        </div>
    `).join("");

    const overlay = document.createElement("div");
    overlay.id = "mv-raffle-overlay";
    overlay.innerHTML = `
        <div class="mv-raffle-card">
            <div class="mv-raffle-header">
                <div class="mv-raffle-title">
                    <i class="fas fa-dharmachakra fa-spin" id="mv-rf-spin-icon"></i>
                    <span>SORTEIO AO VIVO // MULTIVERSUS</span>
                </div>
                <div class="mv-raffle-tools">
                    <button type="button" class="mv-raffle-tbtn" id="mv-rf-mute" title="Mutar / Som"><i class="fas fa-volume-up"></i></button>
                    <button type="button" class="mv-raffle-tbtn close-btn" id="mv-rf-close" title="Fechar">[ X ]</button>
                </div>
            </div>
            <div class="mv-raffle-prizes">
                ${prizeChipsHtml || '<span style="font-size:12px;color:#94a3b8;">Prêmio Especial</span>'}
            </div>
            <div class="mv-raffle-stage">
                <div class="mv-wheel-wrap">
                    <div class="mv-wheel-pointer" id="mv-rf-pointer"></div>
                    <canvas class="mv-wheel-canvas" id="mv-rf-canvas" width="540" height="540"></canvas>
                </div>
                <div class="mv-raffle-ticker" id="mv-rf-ticker">GIRANDO ROLETA...</div>
                <div class="mv-raffle-winner-banner" id="mv-rf-winner">
                    <div class="win-lbl">✦ VENCEDOR DO SORTEIO ✦</div>
                    <div class="win-name">${esc(winner.name)}</div>
                    <div class="win-sub"><i class="fas fa-check-circle"></i> Prêmio enviado automaticamente para o Estoque da Loja!</div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const canvas = overlay.querySelector("#mv-rf-canvas");
    const ctx = canvas.getContext("2d");
    const pointerEl = overlay.querySelector("#mv-rf-pointer");
    const tickerEl = overlay.querySelector("#mv-rf-ticker");
    const winnerEl = overlay.querySelector("#mv-rf-winner");
    const spinIcon = overlay.querySelector("#mv-rf-spin-icon");
    const muteBtn = overlay.querySelector("#mv-rf-mute");
    const closeBtn = overlay.querySelector("#mv-rf-close");

    let rafId = 0;
    let closed = false;
    let finished = false;
    let confetti = [];

    const cleanup = () => {
        if (closed) return;
        closed = true;
        cancelAnimationFrame(rafId);
        overlay.remove();
        if (activeRaffleCleanup === cleanup) activeRaffleCleanup = null;
    };
    activeRaffleCleanup = cleanup;

    muteBtn.onclick = () => {
        const m = audio.toggleMute();
        muteBtn.innerHTML = `<i class="fas ${m ? "fa-volume-mute" : "fa-volume-up"}"></i>`;
    };
    closeBtn.onclick = () => cleanup();

    // Matemática exata: ponteiro no topo (-PI/2)
    const arc = (Math.PI * 2) / total;
    const jitter = Math.max(-0.35, Math.min(0.35, subOffsetRatio)) * arc;
    const rawTargetMod = (-Math.PI / 2) - (winIdx + 0.5) * arc + jitter;
    const targetMod = ((rawTargetMod % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const finalRot = fullSpins * Math.PI * 2 + targetMod;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const outerR = 252;
    const wheelR = 236;

    function getSliceAtPointer(rot) {
        const localAng = (((-Math.PI / 2) - rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        return Math.floor(localAng / arc) % total;
    }

    function drawWheel(rot, highlightIdx = -1, nowMs = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Anel metálico externo
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        const rimGrad = ctx.createRadialGradient(cx, cy, wheelR - 4, cx, cy, outerR);
        rimGrad.addColorStop(0, "#1e293b");
        rimGrad.addColorStop(0.6, "#334155");
        rimGrad.addColorStop(1, "#0f172a");
        ctx.fillStyle = rimGrad;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffcc00";
        ctx.stroke();

        // Luzes do aro
        const bulbs = 24;
        const blinkPhase = Math.floor(nowMs / 240) % 2;
        for (let b = 0; b < bulbs; b++) {
            const ang = (b / bulbs) * Math.PI * 2;
            const bx = cx + Math.cos(ang) * (outerR - 8);
            const by = cy + Math.sin(ang) * (outerR - 8);
            const lit = (b % 2) === blinkPhase;
            ctx.beginPath();
            ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = lit ? "#fef08a" : "#475569";
            ctx.fill();
        }
        ctx.restore();

        // Fatias da roleta
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        const fontSize = total > 36 ? 10 : (total > 22 ? 12 : (total > 12 ? 14 : 16));
        const maxChars = total > 30 ? 11 : 16;

        for (let i = 0; i < total; i++) {
            const s = slices[i];
            const startA = i * arc;
            const endA = startA + arc;
            const midA = startA + arc / 2;

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, wheelR, startA, endA);
            ctx.closePath();

            ctx.fillStyle = s.color || WHEEL_PALETTE[i % WHEEL_PALETTE.length];
            ctx.fill();

            if (highlightIdx === i) {
                ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
                ctx.fill();
            }

            ctx.lineWidth = total > 30 ? 1 : 2;
            ctx.strokeStyle = "#060911";
            ctx.stroke();

            // Texto do participante na fatia
            ctx.save();
            ctx.rotate(midA);
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.font = `bold ${fontSize}px 'Share Tech Mono', monospace`;
            const label = s.name.length > maxChars ? `${s.name.slice(0, maxChars - 1)}…` : s.name;
            ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
            ctx.fillText(label, wheelR - 14 + 1.2, 1.2);
            ctx.fillStyle = "#ffffff";
            ctx.fillText(label, wheelR - 14, 0);
            ctx.restore();
        }

        // Centro metálico
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fillStyle = "#090d18";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffcc00";
        ctx.stroke();

        ctx.fillStyle = "#ffcc00";
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("★", 0, 1);

        ctx.restore();

        // Confete após vitória
        if (confetti.length > 0) {
            confetti.forEach(c => {
                c.x += c.vx;
                c.y += c.vy;
                c.vy += 0.14;
                c.rot += c.vr;
                c.life -= 0.008;
                if (c.life > 0) {
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, c.life);
                    ctx.translate(c.x, c.y);
                    ctx.rotate(c.rot);
                    ctx.fillStyle = c.col;
                    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
                    ctx.restore();
                }
            });
            confetti = confetti.filter(c => c.life > 0);
        }
    }

    function spawnConfetti() {
        confetti = [];
        for (let i = 0; i < 95; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 2.5 + Math.random() * 7.5;
            confetti.push({
                x: cx,
                y: cy - 40,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 4,
                w: 6 + Math.random() * 6,
                h: 4 + Math.random() * 5,
                rot: Math.random() * 6,
                vr: (Math.random() - 0.5) * 0.25,
                col: WHEEL_PALETTE[i % WHEEL_PALETTE.length],
                life: 1.2 + Math.random() * 0.5
            });
        }
    }

    const startTs = performance.now();
    let lastSliceIdx = -1;
    let kickTimer = null;

    function frame(now) {
        if (closed) return;
        const elapsed = now - startTs;
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 4.2);
        const curRot = finalRot * eased;

        const curIdx = getSliceAtPointer(curRot);
        if (curIdx !== lastSliceIdx && !finished) {
            lastSliceIdx = curIdx;
            const curName = slices[curIdx]?.name || "";
            tickerEl.textContent = `▸ ${curName}`;
            audio.tick(1 - t * 0.5);
            pointerEl.classList.add("kick");
            clearTimeout(kickTimer);
            kickTimer = setTimeout(() => pointerEl.classList.remove("kick"), 55);
        }

        drawWheel(curRot, finished ? winIdx : -1, now);

        if (t >= 1 && !finished) {
            finished = true;
            spinIcon.classList.remove("fa-spin");
            tickerEl.textContent = `🏆 ${winner.name}`;
            winnerEl.classList.add("visible");
            audio.win();
            spawnConfetti();
            if (typeof onComplete === "function") {
                try { onComplete(winner); } catch (_) {}
            }
        }

        if (!finished || confetti.length > 0) {
            rafId = requestAnimationFrame(frame);
        } else {
            drawWheel(finalRot, winIdx, now);
        }
    }

    rafId = requestAnimationFrame(frame);
}

/**
 * Emite o sorteio para todos os jogadores conectados e inicia a roleta localmente no GM.
 */
export async function broadcastRaffleSpin(payload, onComplete = null, persistFn = null) {
    const stamped = {
        ...payload,
        raffleId: payload.raffleId || foundry.utils.randomID(),
        startedAt: Date.now()
    };
    // 1. Toca localmente no GM (com callback de entrega do prêmio ao concluir)
    playRaffleBroadcast(stamped, onComplete);
    // 2. Emite via socket (caminho rápido)
    game.socket?.emit(`module.${MODULE_ID}`, {
        type: "RAFFLE_SPIN_START",
        payload: stamped
    });
    // 3. Replica via World Setting (garantia 100% igual à Exibição ao Vivo)
    if (typeof persistFn === "function") {
        try { await persistFn(stamped); } catch (_) {}
    }
}
