// ============================================================================
// MULTIVERSUS RPG — CÁLCULO DE POTENCIAL DE GUERRA (PG)
// PG = Σ (PB do Talento/Memória/Habilidade × (D + 2×HD + 4×WD))
//    + Σ (PB da Habilidade Intrínseca × 4)
//    + Σ Atributos: (normal × 5) + (h_normal × 4) + (h_hard × 8) + (h_wiggle × 16)
//    + Σ Perícias:  (normal × 2) + (h_normal × 1) + (h_hard × 2) + (h_wiggle × 4)
// Exclui XP (Pontos Totais e Pontos Disponíveis).
// ============================================================================

import { getMaxPowerPB, normalizePowerCategoryAndRarity, PB_BASE_VALUES } from './PowerRules.js';

const MODULE_ID = "multiversus-rpg";

const STAT_LABELS = {
    body: "CORPO",
    coordination: "COORDENAÇÃO",
    sense: "SENTIDOS",
    mind: "MENTE",
    charm: "CHARME",
    command: "COMANDO"
};

export function resolveItemPB(category, rarity, flags = {}) {
    const explicit = Number(flags.customPB ?? flags.pb ?? flags.pbCost ?? flags.points ?? 0);
    if (explicit > 0) return explicit;

    const norm = normalizePowerCategoryAndRarity(category, rarity);
    if (norm.category === "intrinseca") {
        // HI: usa multiplicador de intrínseca (0.25x do base, mínimo 1 PB)
        const base = PB_BASE_VALUES[norm.rarity] ?? PB_BASE_VALUES[rarity] ?? 2;
        return Math.max(1, Math.floor(base * 0.25));
    }

    const pb = getMaxPowerPB(norm.category, norm.rarity);
    return Math.max(0, Number(pb) || 0);
}

export function calculateWarPotential(actor) {
    if (!actor) {
        return { totalPG: 0, talentsPG: 0, intrinsicPG: 0, statsPG: 0, skillsPG: 0, breakdown: [] };
    }

    const breakdown = [];
    let talentsPG = 0;
    let intrinsicPG = 0;
    let statsPG = 0;
    let skillsPG = 0;

    // 1. Todos os itens da aba de Talentos (type === 'power')
    const items = actor.items ? Array.from(actor.items) : [];
    for (const item of items) {
        if (item.type !== "power") continue;
        const flags = item.flags?.[MODULE_ID] || {};
        const norm = normalizePowerCategoryAndRarity(flags.category || "principal", flags.rarity || "Comum");
        const pb = resolveItemPB(norm.category, norm.rarity, flags);
        if (pb <= 0) continue;

        const isHI = norm.category === "intrinseca";
        let diceWeight = 0;

        if (isHI) {
            // HI: sempre equivale a 4 Dados / 2 HD -> PB × 4
            diceWeight = 4;
        } else {
            const dice = flags.dice || {};
            const dN = Math.max(0, Number(dice.normal) || 0);
            const dH = Math.max(0, Number(dice.hard) || 0);
            const dW = Math.max(0, Number(dice.wiggle) || 0);
            diceWeight = dN + (2 * dH) + (4 * dW);
        }

        const pg = pb * diceWeight;
        if (isHI) intrinsicPG += pg;
        else talentsPG += pg;

        breakdown.push({
            name: flags.customAlias || item.name || "Sem nome",
            category: norm.category,
            rarity: norm.rarity,
            pb,
            diceWeight,
            pg,
            isHI
        });
    }

    // 2. Habilidades Intrínsecas salvas em flags.multiversus-rpg.intrinsicAbilities
    const flagIntrinsics = actor.getFlag?.(MODULE_ID, "intrinsicAbilities")
        || actor.flags?.[MODULE_ID]?.intrinsicAbilities
        || [];

    if (Array.isArray(flagIntrinsics)) {
        for (const hi of flagIntrinsics) {
            if (!hi) continue;
            const rarity = hi.rarity || "Lendário";
            const pb = resolveItemPB("intrinseca", rarity, hi);
            const diceWeight = 4;
            const pg = pb * diceWeight;
            intrinsicPG += pg;
            breakdown.push({
                name: hi.name || "Habilidade Intrínseca",
                category: "intrinseca",
                rarity,
                pb,
                diceWeight,
                pg,
                isHI: true
            });
        }
    }

    // 3. Atributos (flags.multiversus-rpg.stats):
    //    Base (não-Hyper): normal × 5
    //    Hyper: h_normal × 4 + h_hard × 8 + h_wiggle × 16
    const statsObj = actor.getFlag?.(MODULE_ID, "stats")
        || actor.flags?.[MODULE_ID]?.stats
        || {};

    for (const [statKey, st] of Object.entries(statsObj)) {
        if (!st || typeof st !== "object") continue;
        const baseD = Math.max(0, Number(st.normal) || 0);
        const hD = Math.max(0, Number(st.h_normal) || 0);
        const hH = Math.max(0, Number(st.h_hard) || 0);
        const hW = Math.max(0, Number(st.h_wiggle) || 0);
        const pg = (baseD * 5) + (hD * 4) + (hH * 8) + (hW * 16);
        if (pg > 0) {
            statsPG += pg;
            breakdown.push({
                name: STAT_LABELS[statKey] || statKey.toUpperCase(),
                category: "atributo",
                pg
            });
        }
    }

    // 4. Perícias (flags.multiversus-rpg.skills):
    //    Base (não-Hyper): normal × 2
    //    Hyper: h_normal × 1 + h_hard × 2 + h_wiggle × 4
    const skillsObj = actor.getFlag?.(MODULE_ID, "skills")
        || actor.flags?.[MODULE_ID]?.skills
        || {};

    for (const skillList of Object.values(skillsObj)) {
        if (!Array.isArray(skillList)) continue;
        for (const sk of skillList) {
            if (!sk || typeof sk !== "object") continue;
            const baseD = Math.max(0, Number(sk.normal) || 0);
            const hD = Math.max(0, Number(sk.h_normal) || 0);
            const hH = Math.max(0, Number(sk.h_hard) || 0);
            const hW = Math.max(0, Number(sk.h_wiggle) || 0);
            const pg = (baseD * 2) + (hD * 1) + (hH * 2) + (hW * 4);
            if (pg > 0) {
                skillsPG += pg;
                breakdown.push({
                    name: sk.name || "Perícia",
                    category: "pericia",
                    pg
                });
            }
        }
    }

    const totalPG = Math.round(talentsPG + intrinsicPG + statsPG + skillsPG);
    return {
        totalPG,
        talentsPG: Math.round(talentsPG),
        intrinsicPG: Math.round(intrinsicPG),
        statsPG: Math.round(statsPG),
        skillsPG: Math.round(skillsPG),
        breakdown
    };
}
