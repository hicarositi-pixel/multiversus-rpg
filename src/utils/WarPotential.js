// ============================================================================
// MULTIVERSUS RPG — CÁLCULO DE POTENCIAL DE GUERRA (PG)
// PG = Σ (PB do Talento/Memória/Habilidade × (D + 2×HD + 4×WD))
//    + Σ (PB da Habilidade Intrínseca × 4)
// Tudo que possui PB na aba de Talentos entra no cálculo.
// ============================================================================

import { getMaxPowerPB, normalizePowerCategoryAndRarity, PB_BASE_VALUES } from './PowerRules.js';

const MODULE_ID = "multiversus-rpg";

export function resolveItemPB(category, rarity, flags = {}) {
    const explicit = Number(flags.customPB ?? flags.pb ?? 0);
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
        return { totalPG: 0, talentsPG: 0, intrinsicPG: 0, breakdown: [] };
    }

    const breakdown = [];
    let talentsPG = 0;
    let intrinsicPG = 0;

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
            // HI: sempre equivale a 4 Dados / 2 HD -> multiplica por 4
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

    const totalPG = Math.round(talentsPG + intrinsicPG);
    return {
        totalPG,
        talentsPG: Math.round(talentsPG),
        intrinsicPG: Math.round(intrinsicPG),
        breakdown
    };
}
