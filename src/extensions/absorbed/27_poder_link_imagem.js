// Absorvido automaticamente de: Multiversus — Trocar Imagem de Poder por Link (Jogadores + GM) (id: 57jDkRO75fwZrxqf)
// Grupo: themesAndIcons
export function initPoderLinkImagem() {
    try {
// ============================================================================
// MULTIVERSUS — TROCAR IMAGEM/GIF DE PODER POR LINK (JOGADORES + GM) v1.1
// • Clique no ícone na aba Talentos: abre modal c/ "Abrir Poder Normal" + Trocar Link
// • Ctrl + Clique no ícone: abre a Ficha do Poder direto
// • Clique no avatar dentro da Ficha do Poder: abre direto o editor de Link/GIF
// ============================================================================
(() => {
    if (window._mvPowerIconLinkEditorLoaded) return;
    window._mvPowerIconLinkEditorLoaded = true;

    const NS = "multiversus-rpg";
    const DEFAULT_IMG = "icons/svg/aura.svg";

    const esc = (s = "") => String(s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const norm = (s = "") => String(s)
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    function ensureCSS() {
        if (document.getElementById("mv-power-img-editor-css")) return;
        const st = document.createElement("style");
        st.id = "mv-power-img-editor-css";
        st.textContent = `
            #mv-pwr-img-modal {
                position: fixed; inset: 0; z-index: 2147483642;
                background: rgba(2, 4, 10, 0.84); backdrop-filter: blur(5px);
                display: flex; align-items: center; justify-content: center; padding: 16px;
                font-family: var(--mv-ui-fb, 'Share Tech Mono', monospace);
            }
            .mv-pim-card {
                width: min(460px, 94vw);
                background: linear-gradient(180deg, color-mix(in srgb, var(--mv-ui-bg, #070a12) 96%, #000) 0%, #03050b 100%);
                border: 2px solid var(--mv-ui-p, #38bdf8);
                border-radius: var(--mv-ui-rad, 10px);
                padding: 16px 18px; color: #f1f5f9;
                display: flex; flex-direction: column; gap: 12px;
                box-shadow: 0 24px 70px #000, 0 0 32px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 32%, transparent);
            }
            .mv-pim-hd {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                border-bottom: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 40%, transparent);
                padding-bottom: 8px;
            }
            .mv-pim-hd strong {
                font-family: var(--mv-ui-fh, monospace); font-size: 13px;
                color: var(--mv-ui-p, #38bdf8); text-transform: uppercase;
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }
            .mv-pim-open-bar {
                width: 100% !important; padding: 9px 12px !important; border-radius: 6px !important;
                background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 18%, #050811) !important;
                border: 1.5px solid var(--mv-ui-p, #38bdf8) !important;
                color: #ffffff !important; font-family: var(--mv-ui-fh, monospace) !important;
                font-size: 12px !important; font-weight: 800 !important; cursor: pointer !important;
                display: flex; align-items: center; justify-content: center; gap: 7px;
                transition: 0.15s;
            }
            .mv-pim-open-bar:hover {
                background: var(--mv-ui-p, #38bdf8) !important; color: #05070e !important;
                box-shadow: 0 0 14px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 50%, transparent);
            }
            .mv-pim-previews {
                display: flex; align-items: center; justify-content: center; gap: 18px;
                padding: 12px; border-radius: 8px;
                background: rgba(0, 0, 0, 0.5);
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            .mv-pim-prev-box {
                display: flex; flex-direction: column; align-items: center; gap: 5px;
                font-size: 9.5px; color: #94a3b8;
            }
            .mv-pim-prev-sq {
                width: 72px; height: 72px; border-radius: 8px; object-fit: cover;
                border: 2px solid var(--mv-ui-p, #38bdf8); background: #050811;
            }
            .mv-pim-prev-rd {
                width: 64px; height: 64px; border-radius: 50%; object-fit: cover;
                border: 2px solid var(--mv-ui-p, #38bdf8); background: #050811;
                box-shadow: 0 0 14px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 40%, transparent);
            }
            .mv-pim-input {
                width: 100%; box-sizing: border-box;
                background: #04070e; color: #f8fafc;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 50%, #334155);
                border-radius: 6px; padding: 8px 10px;
                font-family: monospace; font-size: 11.5px; outline: none;
            }
            .mv-pim-input:focus {
                border-color: var(--mv-ui-p, #38bdf8);
                box-shadow: 0 0 10px color-mix(in srgb, var(--mv-ui-p, #38bdf8) 35%, transparent);
            }
            .mv-pim-actions {
                display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
            }
            .mv-pim-btn {
                width: auto !important; padding: 7px 12px !important; border-radius: 5px !important;
                background: rgba(255, 255, 255, 0.06) !important;
                border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 55%, #334155) !important;
                color: #f8fafc !important; font-family: var(--mv-ui-fh, monospace) !important;
                font-size: 11px !important; font-weight: 700 !important; cursor: pointer !important;
                display: inline-flex; align-items: center; gap: 5px; transition: 0.14s;
            }
            .mv-pim-btn:hover {
                background: var(--mv-ui-p, #38bdf8) !important; color: #05070e !important;
            }
            .mv-pim-btn.primary {
                background: var(--mv-ui-p, #38bdf8) !important; color: #05070e !important;
                border-color: var(--mv-ui-p, #38bdf8) !important;
            }
            .mv-pim-btn.danger {
                border-color: #ef4444 !important; color: #fca5a5 !important;
            }
            .mv-pim-btn.danger:hover {
                background: #ef4444 !important; color: #fff !important;
            }
            .mv-pwr-clickable-icon {
                cursor: pointer !important;
                transition: transform 0.15s ease, box-shadow 0.15s ease !important;
            }
            .mv-pwr-clickable-icon:hover {
                transform: scale(1.08);
                box-shadow: 0 0 12px var(--mv-ui-p, #38bdf8) !important;
            }
        `;
        document.head.appendChild(st);
    }

    function getAppFromEl(el) {
        const win = el?.closest(".window-app, .application");
        if (!win) return null;
        const appId = win.dataset?.appid ? Number(win.dataset.appid) : null;
        if (appId && ui.windows?.[appId]) return ui.windows[appId];
        if (foundry?.applications?.instances) {
            for (const inst of foundry.applications.instances.values()) {
                if (inst.element === win) return inst;
            }
        }
        return null;
    }

    function resolvePowerItemFromSheet(sheetRoot) {
        const app = getAppFromEl(sheetRoot);
        const direct = app?.item || app?.document || app?.object;
        if (direct?.documentName === "Item") return direct;

        const nameVal = sheetRoot.querySelector(".title-row input")?.value?.trim();
        if (!nameVal) return null;
        const t = norm(nameVal);

        for (const a of (game.actors?.contents || [])) {
            if (!game.user.isGM && !a.isOwner) continue;
            const found = a.items.find((i) => norm(i.name) === t);
            if (found) return found;
        }
        return game.items?.find((i) => norm(i.name) === t) || null;
    }

    function resolvePowerItemFromTalentCard(imgEl) {
        const app = getAppFromEl(imgEl);
        const actor = app?.actor || (app?.document?.documentName === "Actor" ? app.document : null)
            || (app?.object?.documentName === "Actor" ? app.object : null);
        if (!actor || (!game.user.isGM && !actor.isOwner)) return null;

        let card = imgEl.parentElement;
        for (let i = 0; i < 6 && card; i++) {
            if (/ABRIR VISUALIZA[ÇC][ÃA]O/i.test(card.textContent || "")) break;
            card = card.parentElement;
        }
        if (!card || !/ABRIR VISUALIZA[ÇC][ÃA]O/i.test(card.textContent || "")) return null;

        const cardTextNorm = norm(card.textContent || "");
        const candidates = actor.items.contents
            .filter((i) => i.type === "power" || i.flags?.[NS]?.category)
            .sort((a, b) => b.name.length - a.name.length);

        return candidates.find((i) => cardTextNorm.includes(norm(i.name))) || null;
    }

    function openPowerImageEditor(item, fromSheet = false) {
        if (!item) return;
        if (!game.user.isGM && !item.isOwner) {
            return ui.notifications.warn("Você só pode alterar imagens dos seus próprios poderes.");
        }

        ensureCSS();
        document.getElementById("mv-pwr-img-modal")?.remove();

        const currentUrl = item.flags?.[NS]?.customUrl || item.img || "";
        const canBrowse = game.user.isGM || game.user.can?.("FILES_BROWSE");

        const ov = document.createElement("div");
        ov.id = "mv-pwr-img-modal";
        ov.innerHTML = `
            <div class="mv-pim-card">
                <div class="mv-pim-hd">
                    <strong><i class="fas fa-image"></i> ${esc(item.name)}</strong>
                    <button type="button" class="mv-pim-btn danger" id="pim-x" style="padding:3px 8px !important;">✕</button>
                </div>

                ${!fromSheet ? `
                <button type="button" class="mv-pim-open-bar" id="pim-open-power">
                    <i class="fas fa-external-link-alt"></i> Abrir Poder Normal
                </button>` : ""}

                <div class="mv-pim-previews">
                    <div class="mv-pim-prev-box">
                        <img class="mv-pim-prev-rd" id="pim-prev-rd" src="${esc(currentUrl || DEFAULT_IMG)}" />
                        <span>Lista de Talentos</span>
                    </div>
                    <div class="mv-pim-prev-box">
                        <img class="mv-pim-prev-sq" id="pim-prev-sq" src="${esc(currentUrl || DEFAULT_IMG)}" />
                        <span>Ficha do Poder</span>
                    </div>
                </div>

                <div style="display:flex;flex-direction:column;gap:5px;">
                    <label style="font-size:10.5px;color:var(--mv-ui-p,#38bdf8);font-weight:700;">
                        TROCAR IMAGEM OU GIF POR LINK (.png, .jpg, .webp, .gif):
                    </label>
                    <input type="text" class="mv-pim-input" id="pim-url" value="${esc(currentUrl)}" placeholder="Cole o link direto da imagem (ex: https://i.imgur.com/...)" />
                    <small style="font-size:10px;color:#94a3b8;">
                        Dica: segure <b>Ctrl + Clique</b> no ícone para abrir o poder direto sem abrir esta janela.
                    </small>
                </div>

                <div class="mv-pim-actions">
                    <div style="display:flex;gap:6px;">
                        ${canBrowse ? `<button type="button" class="mv-pim-btn" id="pim-browse"><i class="fas fa-folder-open"></i> Galeria</button>` : ""}
                        <button type="button" class="mv-pim-btn danger" id="pim-reset" title="Voltar ao ícone padrão"><i class="fas fa-undo"></i> Padrão</button>
                    </div>
                    <button type="button" class="mv-pim-btn primary" id="pim-save"><i class="fas fa-check"></i> Salvar Imagem</button>
                </div>
            </div>
        `;

        const urlInput = ov.querySelector("#pim-url");
        const prevRd = ov.querySelector("#pim-prev-rd");
        const prevSq = ov.querySelector("#pim-prev-sq");

        const syncPreview = () => {
            const val = urlInput.value.trim() || DEFAULT_IMG;
            prevRd.src = val;
            prevSq.src = val;
        };

        urlInput.addEventListener("input", syncPreview);
        urlInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") ov.querySelector("#pim-save").click();
            if (e.key === "Escape") ov.remove();
        });

        ov.querySelector("#pim-x").onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

        const openPwrBtn = ov.querySelector("#pim-open-power");
        if (openPwrBtn) {
            openPwrBtn.onclick = () => {
                ov.remove();
                item.sheet?.render(true);
            };
        }

        const browseBtn = ov.querySelector("#pim-browse");
        if (browseBtn) {
            browseBtn.onclick = () => {
                new FilePicker({
                    type: "image",
                    current: urlInput.value.trim() || item.img,
                    callback: (path) => {
                        urlInput.value = path;
                        syncPreview();
                    }
                }).render(true);
            };
        }

        ov.querySelector("#pim-reset").onclick = async () => {
            await item.update({ img: DEFAULT_IMG, [`flags.${NS}.customUrl`]: "" });
            ui.notifications.info(`Ícone de "${item.name}" restaurado para o padrão.`);
            ov.remove();
        };

        ov.querySelector("#pim-save").onclick = async () => {
            const url = urlInput.value.trim();
            if (!url) return ui.notifications.warn("Cole um link de imagem válido ou clique em Padrão.");
            try {
                await item.update({ img: url, [`flags.${NS}.customUrl`]: url });
                ui.notifications.info(`✔ Imagem de "${item.name}" atualizada!`);
                ov.remove();
            } catch (err) {
                console.error("Multiversus | Erro ao salvar imagem do poder:", err);
                ui.notifications.error("Não foi possível atualizar a imagem deste poder.");
            }
        };

        document.body.appendChild(ov);
    }

    document.addEventListener("click", (e) => {
        // 1) Avatar dentro da Ficha do Poder
        const avatarFrame = e.target?.closest?.(".rpg-sheet-root .avatar-frame");
        if (avatarFrame) {
            const root = avatarFrame.closest(".rpg-sheet-root");
            const item = resolvePowerItemFromSheet(root);
            if (item && (game.user.isGM || item.isOwner)) {
                e.preventDefault();
                e.stopImmediatePropagation();
                e.stopPropagation();
                openPowerImageEditor(item, true);
            }
            return;
        }

        // 2) Ícone circular na aba de Talentos da Ficha
        const clickedImg = e.target?.closest?.("img");
        if (clickedImg && clickedImg.closest(".window-app, .application") && !clickedImg.closest(".rpg-sheet-root")) {
            const item = resolvePowerItemFromTalentCard(clickedImg);
            if (item) {
                // Ctrl + Clique abre o poder direto
                if (e.ctrlKey || e.metaKey) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                e.stopPropagation();
                openPowerImageEditor(item, false);
            }
        }
    }, true);

    setInterval(() => {
        document.querySelectorAll(".window-app img:not(.mv-pwr-clickable-icon), .application img:not(.mv-pwr-clickable-icon)").forEach((img) => {
            if (img.closest(".rpg-sheet-root")) return;
            const parentCard = img.closest("div")?.parentElement;
            if (parentCard && /ABRIR VISUALIZA[ÇC][ÃA]O/i.test(parentCard.textContent || "")) {
                img.classList.add("mv-pwr-clickable-icon");
                img.title = "Clique: Abrir Poder / Trocar Imagem | Ctrl+Clique: Abrir Poder direto";
            }
        });
    }, 900);

    ensureCSS();
    console.log("Multiversus | 🖼️ Editor de Imagem de Poder v1.1 (com Abrir Poder Normal) ativo!");
})();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 27_poder_link_imagem.js:", err);
    }
}
