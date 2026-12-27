// Absorvido automaticamente de: Multiversus — Módulo 2 v2.2 (Ferimentos, Anatomia, Tipos de Dano & Ajuda) (id: eNHZSamTOs7iX0Ll)
// Grupo: combatImmersion
export function initModulo2FerimentosAnatomia() {
    try {
(function mvModule2V22Source() {
        if (window._mvModule2CombatLoaded) return;
        window._mvModule2CombatLoaded = true;

        const NS = "multiversus-rpg";
        const CATALOG_KEY = "mvWoundCatalogV2";
        const WOUNDS_FLAG = "mvActiveWoundsV1";
        const PINS_FLAG = "mvBodyPinsV1";
        const NOTES_FLAG = "mvCombatQuickNotesV1";
        const ANATOMY_FLAG = "mvLimbAnatomyV1";

        const esc = (s = "") => String(s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        const calcSeverity = (dmg) => Math.max(1, Math.ceil((Number(dmg) || 1) / 2));

        function calcGrade(dmg, maxHp, isCrit) {
            const d = Number(dmg) || 0;
            const hp = Math.max(1, Number(maxHp) || 4);
            if (isCrit || d > hp * 0.5) return 3;
            if (d >= hp * 0.25) return 2;
            return 1;
        }

        const DMG_TYPES = [
            { id: "any",       label: "Qualquer Tipo" },
            { id: "cut",       label: "Cortante" },
            { id: "blunt",     label: "Contundente / Impacto" },
            { id: "pierce",    label: "Perfurante" },
            { id: "elemental", label: "Elemental / Energia" }
        ];

        // ====================================================================
        // 1. CATÁLOGO COMPLETO DO MANUSCRITO (GRAU 1/2/3 + TIPOS DE DANO)
        // ====================================================================
        const DEFAULT_WOUND_CATALOG = {
            head: [
                { id: "h1_brow", name: "Corte no Supercílio", grade: 1, dmgTypes: ["cut", "pierce", "blunt"], icon: "🩸", desc: "O sangue escorre quente sobre um dos olhos, borrando a visão periférica.", effect: "-1d em Percepção visual ou ataques à distância até limpar o rosto (volta após 2 rodadas se não estancado)." },
                { id: "h1_ring", name: "Zumbido Agudo", grade: 1, dmgTypes: ["blunt", "elemental"], icon: "👂", desc: "O impacto faz o ouvido apitar sem parar, abafando passos e vozes.", effect: "-1d em Percepção auditiva e testes de Iniciativa/Declaração baseados em sentidos." },
                { id: "h1_lip", name: "Lábio Partido / Sangue na Boca", grade: 1, dmgTypes: ["blunt", "cut"], icon: "👄", desc: "O gosto metálico de sangue e o inchaço atrapalham a dicção.", effect: "-1d em testes sociais verbais ou técnicas que exijam encantamento falado." },
                { id: "h2_conc", name: "Concussão Moderada", grade: 2, dmgTypes: ["blunt", "elemental"], icon: "💫", desc: "O mundo gira por um segundo e o foco demora a voltar.", effect: "-1d em todas as rolagens de Sentidos e Mente. Não pode declarar Ações Múltiplas." },
                { id: "h2_nose", name: "Nariz Quebrado", grade: 2, dmgTypes: ["blunt"], icon: "👃", desc: "Respiração ruidosa, curta e dolorosa, com lágrimas embaçando a vista.", effect: "-1d em Resistência e Percepção; correr em velocidade máxima custa 1 de Choque extra no Torso." },
                { id: "h2_jaw", name: "Mandíbula Travada", grade: 2, dmgTypes: ["blunt", "cut"], icon: "🦷", desc: "O maxilar desloca parcialmente com um estalo seco.", effect: "-1d em Carisma e Comando; nega habilidades vocais, gritos de guerra ou mordidas." },
                { id: "h3_eye", name: "Hemorragia Ocular / Olho Perfurado", grade: 3, dmgTypes: ["pierce", "cut", "elemental"], icon: "👁️", desc: "Um dos olhos é gravemente lacerado ou esmagado.", effect: "-2d em ataques à distância, Percepção e Esquiva no flanco cego; nega Tiros Mirados." },
                { id: "h3_skull", name: "Trauma Craniano Severo", grade: 3, dmgTypes: ["blunt", "pierce"], icon: "💀", desc: "A dor pulsa como marteladas dentro do crânio e a coordenação falha.", effect: "-2d em Mente e Sentidos; -1 na Largura para Iniciativa e exige Teste de Trauma ao sofrer novo dano na cabeça." },
                { id: "h3_trachea", name: "Traqueia Esmagada", grade: 3, dmgTypes: ["blunt", "pierce", "cut"], icon: "🫁", desc: "Cada puxada de ar soa como um assobio desesperado.", effect: "-2d em Resistência e Comando; nega fala e corrida contínua. Risco de asfixia ao fim da cena." }
            ],
            torso: [
                { id: "t1_plexus", name: "Fôlego Roubado (Plexo Solar)", grade: 1, dmgTypes: ["blunt", "elemental"], icon: "💨", desc: "O impacto afunda o diafragma, deixando o peito ardendo.", effect: "-1d na próxima ação física ou Esquiva; reduz deslocamento em 25% por 2 rodadas." },
                { id: "t1_abd", name: "Corte Superficial no Abdômen", grade: 1, dmgTypes: ["cut", "pierce"], icon: "🩸", desc: "A pele rasga e repuxa sempre que o tronco gira com força.", effect: "-1d em Atletismo ou manobras acrobáticas que exijam flexão do tronco." },
                { id: "t1_rib", name: "Hematoma nas Costelas", grade: 1, dmgTypes: ["blunt"], icon: "🟣", desc: "Uma mancha roxa profunda dói a cada respiração funda.", effect: "-1d em testes de Resistência (Endurance) para aguentar fadiga ou impacto." },
                { id: "t2_ribs", name: "Costela Trincada", grade: 2, dmgTypes: ["blunt"], icon: "🦴", desc: "Um estalo seco ecoa sob a pele; respirar fundo envia agulhadas.", effect: "-1d em Corpo e Coordenação em esforço intenso. Resistir a Knockback custa 1 de Choque extra no Torso." },
                { id: "t2_bleed", name: "Sangramento Interno Leve", grade: 2, dmgTypes: ["blunt", "pierce", "elemental"], icon: "🩸", desc: "O personagem tosse sangue escuro e sente o corpo esfriar.", effect: "-1d em Resistência e Estabilidade. Declarar Ação Proativa de combate sem descansar gera 1 de Choque no Torso." },
                { id: "t2_back", name: "Músculo Dorsal Rasgado", grade: 2, dmgTypes: ["cut", "pierce", "blunt"], icon: "⚡", desc: "A musculatura das costas falha ao tentar sustentar postura firme.", effect: "-1d em Bloqueio e Luta Agarrada; capacidade de carga física reduzida pela metade." },
                { id: "t3_lung", name: "Pulmão Perfurado", grade: 3, dmgTypes: ["pierce", "blunt", "cut"], icon: "🫁", desc: "Sangue borbulha nos lábios e o ar simplesmente não entra.", effect: "-2d em Corpo e Coordenação; nega corrida e Ações Múltiplas. Sofre 1 Letal no Torso a cada 2 rodadas sem suporte." },
                { id: "t3_spine", name: "Coluna Comprometida", grade: 3, dmgTypes: ["blunt", "pierce", "elemental"], icon: "⚡", desc: "Uma descarga elétrica percorre a espinha e as pernas falham.", effect: "-2d em Esquiva e Atletismo. Cai derrubado (Prone) e nega Ações Reativas de movimento." },
                { id: "t3_evisc", name: "Ruptura Abdominal", grade: 3, dmgTypes: ["cut", "pierce", "elemental"], icon: "❤️‍🔥", desc: "O ferimento abre o ventre, exigindo segurar o próprio corpo.", effect: "-2d em ações físicas; precisa manter 1 mão pressionando o ferimento (se soltar, sofre 1 Letal no Torso por rodada)." }
            ],
            arm: [
                { id: "a1_fingers", name: "Dedos Dormentes / Torcidos", grade: 1, dmgTypes: ["blunt", "elemental"], icon: "✋", desc: "A mão treme e os dedos custam a fechar com firmeza.", effect: "-1d em precisão fina (Prestidigitação, recarregar armas, operar dispositivos)." },
                { id: "a1_forearm", name: "Corte no Antebraço", grade: 1, dmgTypes: ["cut", "pierce"], icon: "🩸", desc: "O sangue escorre até a palma, deixando a empunhadura escorregadia.", effect: "-1d para resistir a ser Desarmado ou em testes de Escalada." },
                { id: "a1_shld", name: "Ombro Distendido", grade: 1, dmgTypes: ["blunt"], icon: "💪", desc: "Levantar o braço acima do ombro causa uma fisgada seca.", effect: "-1d em arremessos ou golpes descendentes pesados com este braço." },
                { id: "a2_wrist", name: "Tendão do Pulso Lacerado", grade: 2, dmgTypes: ["cut", "pierce"], icon: "⌚", desc: "A mão perde a firmeza de pinça e o pulso dobra sob pressão.", effect: "-1d em todos os testes com este braço; nega empunhar armas pesadas ou de duas mãos sem penalidade dobrada." },
                { id: "a2_sublux", name: "Ombro Subluxado", grade: 2, dmgTypes: ["blunt"], icon: "🛡️", desc: "A articulação range fora do eixo ideal a cada movimento amplo.", effect: "-1d em ações ofensivas/defensivas com o braço; nega arremessos ou aparar Knockback." },
                { id: "a2_frac", name: "Fratura no Antebraço (Trinca)", grade: 2, dmgTypes: ["blunt"], icon: "🦴", desc: "Qualquer impacto vibra no osso como vidro quebrado.", effect: "-1d em todas as ações com o braço; Bloquear golpe físico gera 1 de Choque extra no membro." },
                { id: "a3_hand", name: "Mão Esmagada / Dedos Decepados", grade: 3, dmgTypes: ["blunt", "cut"], icon: "✋", desc: "A estrutura da mão cede por completo; impossível fechar o punho.", effect: "-2d com o braço; derruba o que segurava e nega armas, escudos, selos de mão ou escalar." },
                { id: "a3_art", name: "Artéria Braquial Rompida", grade: 3, dmgTypes: ["cut", "pierce"], icon: "🩸", desc: "Um jato pulsante de sangue jorra do corte profundo.", effect: "-2d com o braço; usar este braço antes de um torniquete gera 1 Letal no braço ao fim da rodada." },
                { id: "a3_hum", name: "Fratura Exposta no Úmero", grade: 3, dmgTypes: ["blunt", "pierce"], icon: "🦴", desc: "O braço pende em ângulo antinatural, incapaz de sustentar peso.", effect: "-2d em equilíbrio e Esquiva; nega qualquer ação ativa ou reativa com este braço." }
            ],
            leg: [
                { id: "l1_ankle", name: "Tornozelo Torcido", grade: 1, dmgTypes: ["blunt"], icon: "🦶", desc: "O pé falha ao pisar em terreno irregular.", effect: "-1d em Atletismo para saltos e reduz velocidade de corrida em 25%." },
                { id: "l1_calf", name: "Corte na Panturrilha", grade: 1, dmgTypes: ["cut", "pierce"], icon: "🩸", desc: "Cada passo largo repuxa o músculo ferido.", effect: "-1d em Furtividade (passo arrastado) e manobras de perseguição." },
                { id: "l1_knee", name: "Joelho Contundido", grade: 1, dmgTypes: ["blunt"], icon: "🦵", desc: "A patela lateja ao dobrar a perna com força.", effect: "-1d em chutes e testes para se levantar rapidamente." },
                { id: "l2_lig", name: "Ligamento do Joelho Rompido", grade: 2, dmgTypes: ["blunt", "cut"], icon: "🦵", desc: "A perna cede ao mudar de direção bruscamente.", effect: "-1d em movimentação, Esquiva e Atletismo; deslocamento cai pela metade e nega Saltos/investidas." },
                { id: "l2_femur", name: "Fêmur Trincado", grade: 2, dmgTypes: ["blunt"], icon: "🦴", desc: "O peso do corpo causa dor excruciante ao apoiar o pé.", effect: "-1d em combate corpo a corpo; correr ou esquivar com esta perna gera 1 de Choque no membro." },
                { id: "l2_achil", name: "Tendão de Aquiles Atingido", grade: 2, dmgTypes: ["cut", "pierce"], icon: "🦶", desc: "O pé não impulsiona mais o corpo para frente.", effect: "-1d em Esquiva e Iniciativa física; nega correr (Sprint)." },
                { id: "l3_fem", name: "Artéria Femoral Cortada", grade: 3, dmgTypes: ["cut", "pierce"], icon: "🩸", desc: "Ferimento letal na parte interna da coxa; o chão encharca em segundos.", effect: "-2d em ações físicas; sofre 1 Letal na perna toda rodada em que se mover até aplicar torniquete." },
                { id: "l3_knee", name: "Joelho Estilhaçado", grade: 3, dmgTypes: ["blunt", "pierce"], icon: "💀", desc: "A perna dobra para trás ou trava completamente.", effect: "Cai derrubado imediatamente; -2d em Esquiva e nega ficar de pé sem apoio (apenas rastejar)." },
                { id: "l3_tibia", name: "Fratura Exposta na Tíbia", grade: 3, dmgTypes: ["blunt"], icon: "🦴", desc: "O osso rompe a pele com o impacto.", effect: "-2d em Coordenação e Corpo dependentes de postura; nega chutes, saltos, corridas e Esquiva com deslocamento." }
            ],
            wing: [
                { id: "w1_tear", name: "Penas / Membrana Rasgada", grade: 1, dmgTypes: ["cut", "pierce", "elemental"], icon: "🪶", desc: "Um rasgo na borda da asa gera turbulência e assobio no ar.", effect: "-1d em manobra aérea ou Furtividade em voo." },
                { id: "w1_joint", name: "Articulação Distendida (Asa)", grade: 1, dmgTypes: ["blunt"], icon: "🦅", desc: "Bater as asas em velocidade máxima causa fisgadas no dorso.", effect: "Reduz velocidade de voo em 25% e -1d para ganhar altitude." },
                { id: "w2_hole", name: "Perfuração na Membrana", grade: 2, dmgTypes: ["pierce", "cut", "elemental"], icon: "🕳️", desc: "O ar escapa pelo centro da asa, impedindo pairar.", effect: "-1d em todos os testes voando; nega pairar parado no ar." },
                { id: "w2_disl", name: "Asa Deslocada", grade: 2, dmgTypes: ["blunt"], icon: "🦴", desc: "Uma das asas não abre em sua envergadura total.", effect: "-1d em ações aéreas e velocidade de voo pela metade; não pode carregar ninguém voando." },
                { id: "w3_break", name: "Asa Quebrada (Queda Livre)", grade: 3, dmgTypes: ["blunt", "cut", "pierce"], icon: "💥", desc: "A estrutura principal da asa parte-se com um estalo audível.", effect: "Nega totalmente o voo (cai imediatamente se no ar). Em terra, -2d em Furtividade e Esquiva em locais apertados." },
                { id: "w3_base", name: "Base Alar Dilacerada", grade: 3, dmgTypes: ["cut", "pierce", "elemental"], icon: "🩸", desc: "Os músculos que conectam a asa às costas são rasgados.", effect: "-2d com as asas e no Torso; nega voo e habilidades de rajada/defesa com as asas." }
            ],
            tail: [
                { id: "tl1_tip", name: "Ponta da Cauda Lacerada", grade: 1, dmgTypes: ["cut", "blunt", "pierce"], icon: "🦎", desc: "A extremidade da cauda lateja e perde a sensibilidade.", effect: "-1d em precisão com a cauda (agarrar, ferrão ou chicotadas miradas)." },
                { id: "tl1_spasm", name: "Espasmo Muscular (Cauda)", grade: 1, dmgTypes: ["blunt", "elemental"], icon: "⚡", desc: "A cauda treme involuntariamente, atrapalhando o contrapeso.", effect: "-1d em Equilíbrio ou Acrobacia." },
                { id: "tl2_vert", name: "Vértebra Caudal Deslocada", grade: 2, dmgTypes: ["blunt"], icon: "🦴", desc: "Metade da cauda fica rígida e sem resposta.", effect: "-1d com a cauda e -1d em Esquiva; nega agarrão ou sustentar peso com a cauda." },
                { id: "tl2_base", name: "Corte Profundo na Base da Cauda", grade: 2, dmgTypes: ["cut", "pierce"], icon: "🩸", desc: "Qualquer chicotada abre ainda mais a ferida.", effect: "-1d com a cauda; atacar ou bloquear com a cauda gera 1 de Choque extra." },
                { id: "tl3_sev", name: "Cauda Seccionada / Esmagada", grade: 3, dmgTypes: ["cut", "blunt", "pierce"], icon: "💀", desc: "A cauda é inutilizada ou arrancada, rompendo o centro de gravidade.", effect: "Nega todas as ações/habilidades da cauda e impõe -2d em Atletismo, Esquiva e Acrobacia." }
            ],
            paw: [
                { id: "p1_pad", name: "Coxim (Almofada) Cortado", grade: 1, dmgTypes: ["cut", "pierce", "elemental"], icon: "🐾", desc: "O apoio no solo arde a cada pisada.", effect: "-1d em Furtividade (rastros de sangue) e -1d em investidas em terrenos ásperos." },
                { id: "p2_claw", name: "Garras Arrancadas / Quebradas", grade: 2, dmgTypes: ["blunt", "cut"], icon: "🦁", desc: "A pata perde sua arma natural e tração.", effect: "-1d em ataques naturais com esta pata; nega Escalar ou agarrões firmes com garras." },
                { id: "p3_crush", name: "Pata Esmagada (Perda de Tração)", grade: 3, dmgTypes: ["blunt", "pierce"], icon: "💥", desc: "O animal não consegue mais firmar a pata para saltar ou golpear.", effect: "-2d em Atletismo e ataques naturais com este membro; nega Salto (Pounce) e Investida Máxima." }
            ]
        };

        function registerCatalogSetting() {
            if (game.settings.settings.has(`${NS}.${CATALOG_KEY}`)) return;
            game.settings.register(NS, CATALOG_KEY, {
                name: "Catálogo de Ferimentos v2 (Graus & Tipos de Dano)",
                scope: "world",
                config: false,
                type: Object,
                default: DEFAULT_WOUND_CATALOG
            });
        }

        function getCatalog() {
            try {
                const c = game.settings.get(NS, CATALOG_KEY);
                if (c && typeof c === "object" && Object.keys(c).length) return c;
            } catch (_) {}
            return DEFAULT_WOUND_CATALOG;
        }

        function resolveLimbAnatomy(actor, limb) {
            const custom = actor?.getFlag?.(NS, ANATOMY_FLAG)?.[limb.id];
            if (custom && custom !== "default") return custom; // "paw", "wing", "tail"
            const s = `${limb.id} ${limb.name}`.toLowerCase();
            if (s.includes("head") || s.includes("cab")) return "head";
            if (s.includes("torso") || s.includes("peit")) return "torso";
            if (s.includes("asa") || s.includes("wing")) return "wing";
            if (s.includes("cauda") || s.includes("tail")) return "tail";
            if (s.includes("pata") || s.includes("paw")) return "paw";
            if (s.includes("arm") || s.includes("bra") || s.includes("b.")) return "arm";
            if (s.includes("leg") || s.includes("per") || s.includes("p.")) return "leg";
            return "torso";
        }

        function filterWounds(group, grade, dmgType) {
            const cat = getCatalog();
            const all = Array.isArray(cat[group]) && cat[group].length ? cat[group] : (DEFAULT_WOUND_CATALOG[group] || DEFAULT_WOUND_CATALOG.torso);
            const byGrade = all.filter((w) => Number(w.grade || 1) === Number(grade));
            const pool = byGrade.length ? byGrade : all;
            if (!dmgType || dmgType === "any") return pool;
            const byType = pool.filter((w) => !Array.isArray(w.dmgTypes) || w.dmgTypes.includes("any") || w.dmgTypes.includes(dmgType));
            return byType.length ? byType : pool;
        }

        // Estados Estruturais exatos do Manuscrito
        function getLimbStatus(actor, limb) {
            const hp = Number(limb.hp || 0), k = Number(limb.killing || 0), s = Number(limb.shock || 0);
            const free = Math.max(0, hp - k - s);
            const group = resolveLimbAnatomy(actor, limb);

            if (hp > 0 && k >= hp) {
                const msg = group === "head" ? "DECAPITADO / TRAUMA FATAL (MORRENDO)"
                    : group === "torso" ? "COLAPSO VITAL / ANIQUILADO (MORRENDO)"
                    : "QUEBRADO / DESTRUÍDO (INUTILIZADO)";
                return { level: "destroyed", label: msg, color: "#ef4444", icon: "💀", free, hp, k, s };
            }
            if (hp > 0 && (k + s) >= hp) {
                const msg = group === "head" ? "NOCAUTE (INCONSCIENTE)"
                    : group === "torso" ? "FÔLEGO CORTADO (-4dn Corpo/Coord)"
                    : "DESLOCADO (-1d ações com o membro)";
                return { level: "full", label: msg, color: "#f97316", icon: "⚠️", free, hp, k, s };
            }
            if (hp > 0 && free === 1) {
                return { level: "near", label: "CRÍTICO (1 HP LIVRE)", color: "#eab308", icon: "⚡", free, hp, k, s };
            }
            return { level: "ok", label: "ESTÁVEL", color: "#22c55e", icon: "✔", free, hp, k, s };
        }

        // ====================================================================
        // 2. CSS TECNOLÓGICO COMPACTO
        // ====================================================================
        function ensureCSS() {
            document.getElementById("mv-mod2-v21-css")?.remove();
            if (document.getElementById("mv-mod2-v22-css")) return;
            const st = document.createElement("style");
            st.id = "mv-mod2-v22-css";
            st.textContent = `
                .body-dashboard .sidebar .trauma-box { display: none !important; }
                .body-dashboard .mv2-canvas-bar {
                    position: absolute !important; bottom: 8px !important; left: 50% !important;
                    transform: translateX(-50%) !important; z-index: 60 !important;
                    display: inline-flex !important; flex-direction: row !important; flex-wrap: nowrap !important;
                    align-items: center !important; gap: 4px !important;
                    width: max-content !important; max-width: 97% !important;
                    padding: 4px 7px !important; border-radius: 999px !important;
                    background: rgba(5, 8, 16, 0.92) !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 55%, #334155) !important;
                    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.88) !important; backdrop-filter: blur(6px);
                }
                .mv2-btn {
                    width: auto !important; min-width: 0 !important; flex: 0 0 auto !important;
                    white-space: nowrap !important; margin: 0 !important; padding: 4px 8px !important;
                    border-radius: 999px !important; cursor: pointer !important;
                    font-size: 9.5px !important; font-weight: 800 !important; line-height: 1.2 !important;
                    font-family: var(--mv-ui-fh, monospace) !important;
                    background: rgba(255, 255, 255, 0.06) !important; color: #f1f5f9 !important;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, #475569) !important;
                    display: inline-flex !important; align-items: center !important; gap: 4px !important; transition: 0.14s !important;
                }
                .mv2-btn:hover, .mv2-btn.active { background: var(--mv-ui-p, #38bdf8) !important; color: #05070e !important; border-color: var(--mv-ui-p, #38bdf8) !important; }
                .mv2-btn.danger { border-color: rgba(239, 68, 68, 0.7) !important; color: #fca5a5 !important; }
                .mv2-btn.danger:hover { background: #ef4444 !important; color: #fff !important; border-color: #ef4444 !important; }
                .mv2-btn.heal { border-color: rgba(34, 197, 94, 0.7) !important; color: #86efac !important; }
                .mv2-btn.heal:hover { background: #22c55e !important; color: #05070e !important; border-color: #22c55e !important; }
                .mv2-btn.rect { border-radius: 5px !important; }

                .mv2-body-pin {
                    position: absolute; transform: translate(-50%, -50%); z-index: 55;
                    width: 20px; height: 20px; border-radius: 50%;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 11px; cursor: pointer; background: rgba(6, 8, 16, 0.94);
                    border: 2px solid var(--pin-c, #f43f5e); box-shadow: 0 0 10px var(--pin-c, #f43f5e);
                    transition: transform 0.15s ease;
                }
                .mv2-body-pin:hover { transform: translate(-50%, -50%) scale(1.25); z-index: 80; }
                .canvas-area.mv2-pin-placing { cursor: crosshair !important; }

                .mv2-tac-panel {
                    flex: 1 1 auto; display: flex; flex-direction: column;
                    border-top: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 38%, #222);
                    background: rgba(4, 6, 12, 0.72); min-height: 210px;
                }
                .mv2-tac-tabs {
                    display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px;
                    padding: 4px; background: rgba(0, 0, 0, 0.55); border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                }
                .mv2-tac-tab {
                    width: 100% !important; padding: 5px 2px !important; margin: 0 !important;
                    border-radius: 4px !important; border: 1px solid transparent !important;
                    background: transparent !important; color: #94a3b8 !important;
                    font-family: var(--mv-ui-fh, monospace) !important; font-size: 9px !important;
                    font-weight: 800 !important; cursor: pointer !important; text-align: center !important;
                }
                .mv2-tac-tab.active {
                    background: color-mix(in srgb, var(--mv-ui-p, #38bdf8) 22%, #050811) !important;
                    border-color: var(--mv-ui-p, #38bdf8) !important; color: var(--mv-ui-p, #38bdf8) !important;
                }
                .mv2-tac-body { flex: 1; overflow-y: auto; padding: 8px 10px; display: flex; flex-direction: column; gap: 7px; }
                .mv2-w-item {
                    padding: 7px 8px; border-radius: 5px; background: rgba(10, 12, 22, 0.94);
                    border: 1px solid rgba(239, 68, 68, 0.42); border-left: 3px solid var(--w-c, #ef4444);
                    display: flex; flex-direction: column; gap: 4px; font-size: 10px;
                }
                .mv2-w-bar-bg { height: 5px; background: #1e293b; border-radius: 3px; overflow: hidden; }
                .mv2-w-bar-fill { height: 100%; background: linear-gradient(90deg, #f97316, #ef4444); transition: width 0.2s; }
                .mv2-field-lbl { display: flex; flex-direction: column; gap: 3px; font-size: 9.5px; font-weight: 700; color: #94a3b8; text-transform: uppercase; }
                .mv2-field-lbl input, .mv2-field-lbl textarea {
                    width: 100%; box-sizing: border-box; background: #04070e; color: #f8fafc;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 38%, #334155);
                    border-radius: 4px; padding: 5px 6px; font-size: 10.5px; font-family: monospace;
                }

                #mv2-hover-tip {
                    position: fixed; z-index: 2147483645; pointer-events: none; max-width: 260px;
                    padding: 8px 10px; border-radius: 6px; background: rgba(5, 7, 15, 0.96); color: #f1f5f9;
                    border: 1.5px solid var(--mv-ui-p, #38bdf8); box-shadow: 0 10px 28px rgba(0,0,0,0.9);
                    font-family: var(--mv-ui-fb, monospace); font-size: 11px; line-height: 1.35;
                }
                #mv2-player-limb-hud { position: fixed; left: 16px; bottom: 86px; z-index: 2147483620; display: flex; flex-direction: column; gap: 6px; pointer-events: none; }
                .mv2-hud-alert {
                    display: flex; align-items: center; gap: 8px; padding: 6px 11px; border-radius: 6px;
                    background: rgba(6, 8, 16, 0.92); border: 1px solid rgba(255,255,255,0.1);
                    border-left: 4px solid var(--al-c, #ef4444); color: #f8fafc;
                    font-family: var(--mv-ui-fh, monospace); font-size: 10.5px; box-shadow: 0 6px 18px rgba(0,0,0,0.75);
                }

                .mv2-modal-bg {
                    position: fixed; inset: 0; z-index: 2147483642;
                    background: rgba(2, 4, 10, 0.84); backdrop-filter: blur(5px);
                    display: flex; align-items: center; justify-content: center; padding: 16px;
                    font-family: var(--mv-ui-fb, monospace);
                }
                .mv2-modal-card {
                    width: min(580px, 95vw); max-height: 88vh; overflow-y: auto;
                    background: linear-gradient(180deg, #090c18 0%, #04060d 100%);
                    border: 2px solid var(--mv-ui-p, #38bdf8); border-radius: 10px;
                    padding: 16px 18px; color: #f1f5f9; display: flex; flex-direction: column; gap: 10px;
                    box-shadow: 0 24px 70px #000;
                }
                .mv2-modal-card input, .mv2-modal-card select, .mv2-modal-card textarea {
                    width: 100%; box-sizing: border-box; background: #04070e; color: #f8fafc;
                    border: 1px solid color-mix(in srgb, var(--mv-ui-p, #38bdf8) 45%, #334155);
                    border-radius: 5px; padding: 6px 8px; font-size: 11.5px; font-family: monospace;
                }
                .mv2-help-tbl { width: 100%; border-collapse: collapse; font-size: 10.5px; }
                .mv2-help-tbl th, .mv2-help-tbl td { border: 1px solid rgba(255,255,255,0.12); padding: 6px; text-align: left; vertical-align: top; }
                .mv2-help-tbl th { background: rgba(56, 189, 248, 0.14); color: var(--mv-ui-p, #38bdf8); }
            `;
            document.head.appendChild(st);
        }

        function resolveActorFromDashboard(dash) {
            const win = dash?.closest(".window-app, .application");
            if (!win) return null;
            const appId = win.dataset?.appid ? Number(win.dataset.appid) : null;
            const app = (appId && ui.windows?.[appId])
                || Array.from(foundry?.applications?.instances?.values?.() || []).find((i) => i.element === win);
            return app?.actor || (app?.document?.documentName === "Actor" ? app.document : null)
                || (app?.object?.documentName === "Actor" ? app.object : null) || null;
        }

        function getActiveFormLimbs(actor, dash) {
            const forms = actor?.getFlag?.(NS, "combat_forms") || [];
            if (!forms.length) return [];
            const activeTabName = dash?.querySelector(".dash-header .tab.active")?.textContent?.trim();
            return (forms.find((f) => f.name === activeTabName) || forms[0])?.limbs || [];
        }

        function showTip(html, x, y) {
            let tip = document.getElementById("mv2-hover-tip");
            if (!tip) { tip = document.createElement("div"); tip.id = "mv2-hover-tip"; document.body.appendChild(tip); }
            tip.innerHTML = html;
            tip.style.left = `${Math.min(window.innerWidth - 270, x + 14)}px`;
            tip.style.top = `${Math.min(window.innerHeight - 130, y + 14)}px`;
            tip.style.display = "block";
        }
        function hideTip() { const t = document.getElementById("mv2-hover-tip"); if (t) t.style.display = "none"; }

        // ====================================================================
        // 3. MODAL DE AJUDA (REGRAS RESUMIDAS SEM LISTA GIGANTE)
        // ====================================================================
        function openRulesHelpModal() {
            const bg = document.createElement("div");
            bg.className = "mv2-modal-bg";
            bg.innerHTML = `
                <div class="mv2-modal-card" style="width:min(660px,95vw);">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:var(--mv-ui-p,#38bdf8);font-size:13px;"><i class="fas fa-book-medical"></i> GUIA RÁPIDO — FERIMENTOS, ESTADOS & CICATRIZES</strong>
                        <button class="mv2-btn danger" id="hlp-x">✕</button>
                    </div>

                    <div style="font-size:11px;color:#cbd5e1;">O trauma físico atua em duas camadas: <b>Estado Estrutural</b> (caixas de Choque/Letal) e <b>Ferimentos Específicos</b> (lesões táticas curadas separadamente).</div>

                    <table class="mv2-help-tbl">
                        <thead><tr><th>Local</th><th>Choque Cheio / Misto</th><th>Letal Cheio</th><th>Destruído</th></tr></thead>
                        <tbody>
                            <tr><td><b>Membros</b></td><td><b>Deslocado:</b> -1d em ações com o membro.</td><td><b>Quebrado:</b> inutilizado até tratamento médico.</td><td><b>Amputado:</b> dano extra vai pro Torso.</td></tr>
                            <tr><td><b>Torso</b></td><td><b>Fôlego Cortado:</b> -4dn Corpo e Coord.</td><td><b>Colapso Vital:</b> entra em Morrendo.</td><td><b>Aniquilado:</b> morte instantânea.</td></tr>
                            <tr><td><b>Cabeça</b></td><td><b>Nocaute:</b> cai inconsciente na hora.</td><td><b>Trauma Fatal:</b> entra em Morrendo.</td><td><b>Decapitado:</b> morte instantânea.</td></tr>
                        </tbody>
                    </table>

                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:10.5px;">
                        <div style="padding:8px;border-radius:6px;background:rgba(234,179,8,0.1);border:1px solid #eab308;">
                            <strong style="color:#fde047;">GRAU I — LEVE</strong><br>Golpe <b>&lt; 25%</b> do HP máx.<br><small>-1d pontual. Cura: Primeiros Socorros ou 1 noite.</small>
                        </div>
                        <div style="padding:8px;border-radius:6px;background:rgba(249,115,22,0.1);border:1px solid #f97316;">
                            <strong style="color:#fdba74;">GRAU II — SÉRIO</strong><br>Golpe <b>25% a 50%</b> do HP.<br><small>-1d no grupo de ações. Cura: Medicina ou 2 dias.</small>
                        </div>
                        <div style="padding:8px;border-radius:6px;background:rgba(239,68,68,0.12);border:1px solid #ef4444;">
                            <strong style="color:#fca5a5;">GRAU III — CRÍTICO</strong><br>Golpe <b>&gt; 50%</b> ou <b>Crítico</b>.<br><small>-2d + nega ações. Exige cirurgia/milagre.</small>
                        </div>
                    </div>

                    <div style="font-size:10.5px;padding:8px 10px;border-radius:6px;background:rgba(0,0,0,0.45);border-left:3px solid var(--mv-ui-p,#38bdf8);line-height:1.45;">
                        <b>• Gravidade (50%):</b> Metade do dano real causado (arredondado para cima) define a gravidade do ferimento.<br>
                        <b>• Cura Separada:</b> Recuperar HP na barra não apaga o ferimento; use a aba <b>✨ REGEN</b> ou <b>+1 Cura</b> nos ferimentos.<br>
                        <b>• Cicatrizes:</b> Ferimentos Críticos mal tratados podem consolidar em <b>Cicatrizes</b> (fixe na silhueta com <b>📍 +Marca</b>).<br>
                        <b>• Patas (4 Patas):</b> 1 pata comprometida reduz velocidade em apenas 25% (50% só com 2 patas).
                    </div>
                </div>
            `;
            bg.querySelector("#hlp-x").onclick = () => bg.remove();
            bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
            document.body.appendChild(bg);
        }

        // ====================================================================
        // 4. MODAL DE SELEÇÃO ANATÔMICA (ENGRENAGEM DE MEMBROS)
        // ====================================================================
        function openAnatomyModal(actor, dash) {
            const limbs = getActiveFormLimbs(actor, dash);
            const saved = actor.getFlag(NS, ANATOMY_FLAG) || {};
            const bg = document.createElement("div");
            bg.className = "mv2-modal-bg";
            bg.innerHTML = `
                <div class="mv2-modal-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:var(--mv-ui-p,#38bdf8);"><i class="fas fa-dna"></i> SELEÇÃO ANATÔMICA — ${esc(actor.name)}</strong>
                        <button class="mv2-btn danger" id="an-x">✕</button>
                    </div>
                    <div style="font-size:10.5px;color:#94a3b8;">Defina se algum membro usa anatomia especial (<b>Patas</b>, <b>Asas</b> ou <b>Cauda</b>) para o sorteio de ferimentos.</div>
                    <div style="display:flex;flex-direction:column;gap:6px;">
                        ${limbs.map((l) => {
                            const cur = saved[l.id] || "default";
                            return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 8px;background:rgba(0,0,0,0.4);border-radius:5px;">
                                <strong style="font-size:11px;">${esc(l.name)} (Loc ${esc(l.loc)})</strong>
                                <select class="an-sel" data-lid="${esc(l.id)}" style="width:180px;">
                                    <option value="default" ${cur === "default" ? "selected" : ""}>Padrão (Auto)</option>
                                    <option value="paw" ${cur === "paw" ? "selected" : ""}>🐾 Pata (Quadrúpede)</option>
                                    <option value="wing" ${cur === "wing" ? "selected" : ""}>🪶 Asa</option>
                                    <option value="tail" ${cur === "tail" ? "selected" : ""}>🦎 Cauda</option>
                                </select>
                            </div>`;
                        }).join("")}
                    </div>
                    <button class="mv2-btn active rect" id="an-save" style="width:100% !important;justify-content:center;padding:8px;">💾 Salvar Anatomia</button>
                </div>
            `;
            bg.querySelector("#an-x").onclick = () => bg.remove();
            bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
            bg.querySelector("#an-save").onclick = async () => {
                const next = {};
                bg.querySelectorAll(".an-sel").forEach((s) => { next[s.dataset.lid] = s.value; });
                await actor.setFlag(NS, ANATOMY_FLAG, next);
                ui.notifications.info(`✔ Anatomia de ${actor.name} salva!`);
                bg.remove();
            };
            document.body.appendChild(bg);
        }

        // ====================================================================
        // 5. MODAIS: FERIMENTO (GRAU AUTO + TIPO DANO), ENGOLFAR, ESPECIAL, JSON
        // ====================================================================
        function openWoundRollerModal(actor, dash, mode = "single") {
            const limbs = getActiveFormLimbs(actor, dash);
            if (!limbs.length) return ui.notifications.warn("Nenhum membro encontrado nesta forma.");
            const bg = document.createElement("div");
            bg.className = "mv2-modal-bg";

            if (mode === "engulf") {
                bg.innerHTML = `
                    <div class="mv2-modal-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <strong style="color:#f87171;"><i class="fas fa-burst"></i> ENGOLFAR — SORTEIO CONDENSADO</strong>
                            <button class="mv2-btn danger" id="m2-x">✕</button>
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                            <label style="font-size:10.5px;">Dano Causado (por local):<input type="number" id="m2-eng-dmg" value="3" min="1" max="50" /></label>
                            <label style="font-size:10.5px;">Tipo de Dano:<select id="m2-eng-type">${DMG_TYPES.map((t) => `<option value="${t.id}">${t.label}</option>`).join("")}</select></label>
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;">
                            <label style="font-size:10.5px;">Qtd. de locais atingidos:<input type="number" id="m2-eng-cnt" value="${Math.min(4, limbs.length)}" min="1" max="${limbs.length}" /></label>
                            <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;margin-top:12px;"><input type="checkbox" id="m2-eng-crit" style="width:auto;" /> Sucesso Crítico (Grau III)</label>
                        </div>
                        <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;"><input type="checkbox" id="m2-eng-chat" checked style="width:auto;" /> Enviar resumo condensado no Chat</label>
                        <button class="mv2-btn danger rect" id="m2-eng-go" style="width:100% !important;justify-content:center;padding:8px;">💥 Sortear & Aplicar Engolfar</button>
                    </div>
                `;
                bg.querySelector("#m2-x").onclick = () => bg.remove();
                bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
                bg.querySelector("#m2-eng-go").onclick = async () => {
                    const dmg = Math.max(1, Number(bg.querySelector("#m2-eng-dmg").value) || 1);
                    const sev = calcSeverity(dmg);
                    const dmgType = bg.querySelector("#m2-eng-type").value;
                    const isCrit = bg.querySelector("#m2-eng-crit").checked;
                    const cnt = Math.max(1, Math.min(limbs.length, Number(bg.querySelector("#m2-eng-cnt").value) || 3));

                    const shuffled = [...limbs].sort(() => Math.random() - 0.5).slice(0, cnt);
                    const existing = foundry.utils.deepClone(actor.getFlag(NS, WOUNDS_FLAG) || []);
                    const rolled = [];

                    for (const l of shuffled) {
                        const grp = resolveLimbAnatomy(actor, l);
                        const grade = calcGrade(dmg, l.hp, isCrit);
                        const pool = filterWounds(grp, grade, dmgType);
                        const sub = pool[Math.floor(Math.random() * pool.length)];
                        if (!sub) continue;
                        const w = { id: uid(), limbId: l.id, limbName: l.name, subName: sub.name, grade, icon: sub.icon || "🩸", desc: sub.desc, effect: sub.effect, severity: sev, maxSeverity: sev };
                        existing.push(w);
                        rolled.push(w);
                    }
                    await actor.setFlag(NS, WOUNDS_FLAG, existing);
                    if (bg.querySelector("#m2-eng-chat").checked) {
                        const rows = rolled.map((w) => `<li><b>${esc(w.limbName)} — ${esc(w.subName)}</b> [Grau ${w.grade} | Grav. ${w.severity}]: <i>${esc(w.desc)}</i><br><small style="color:#fca5a5;">${esc(w.effect)}</small></li>`).join("");
                        await ChatMessage.create({
                            speaker: ChatMessage.getSpeaker({ actor }),
                            content: `<div style="border:1px solid #ef4444;border-radius:6px;padding:8px;background:rgba(15,5,10,0.9);"><strong style="color:#f87171;">💥 ENGOLFAR — FERIMENTOS EM ${esc(actor.name)}</strong><ul style="margin:6px 0 0 14px;padding:0;font-size:11px;">${rows}</ul></div>`
                        });
                    }
                    bg.remove();
                    renderCombatOverlays(dash, actor);
                };
                document.body.appendChild(bg);
                return;
            }

            bg.innerHTML = `
                <div class="mv2-modal-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:var(--mv-ui-p,#38bdf8);"><i class="fas fa-dice"></i> FERIMENTO LOCALIZADO — ${esc(actor.name)}</strong>
                        <button class="mv2-btn danger" id="m2-x">✕</button>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <label style="font-size:10.5px;">Membro Atingido:<select id="m2-limb">${limbs.map((l) => `<option value="${esc(l.id)}">${esc(l.name)} (HP ${l.hp})</option>`).join("")}</select></label>
                        <label style="font-size:10.5px;">Tipo de Dano:<select id="m2-type">${DMG_TYPES.map((t) => `<option value="${t.id}">${t.label}</option>`).join("")}</select></label>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;">
                        <label style="font-size:10.5px;">Dano Real Causado:<input type="number" id="m2-dmg" value="2" min="1" max="60" /></label>
                        <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;margin-top:12px;"><input type="checkbox" id="m2-crit" style="width:auto;" /> Sucesso Crítico (Grau III)</label>
                    </div>
                    <div id="m2-auto-bar" style="font-size:10.5px;color:#fbbf24;padding:5px 8px;background:rgba(0,0,0,0.45);border-radius:5px;"></div>
                    <div style="display:flex;gap:6px;align-items:flex-end;">
                        <label style="flex:1;font-size:10.5px;">Ferimento Filtrado:<select id="m2-sub"></select></label>
                        <button class="mv2-btn rect" id="m2-roll-sub" style="height:31px;">🎲 Sortear</button>
                    </div>
                    <div id="m2-sub-preview" style="padding:8px;border-radius:6px;background:rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.1);font-size:11px;"></div>
                    <label style="display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer;"><input type="checkbox" id="m2-chat" checked style="width:auto;" /> Anunciar no Chat</label>
                    <button class="mv2-btn danger rect" id="m2-apply" style="width:100% !important;justify-content:center;padding:8px;">🩸 Registrar Ferimento</button>
                </div>
            `;

            const limbSel = bg.querySelector("#m2-limb");
            const typeSel = bg.querySelector("#m2-type");
            const dmgIn = bg.querySelector("#m2-dmg");
            const critChk = bg.querySelector("#m2-crit");
            const autoBar = bg.querySelector("#m2-auto-bar");
            const subSel = bg.querySelector("#m2-sub");
            const prevBox = bg.querySelector("#m2-sub-preview");

            let currentPool = [];
            const refreshPool = () => {
                const l = limbs.find((x) => x.id === limbSel.value) || limbs[0];
                const grp = resolveLimbAnatomy(actor, l);
                const grade = calcGrade(dmgIn.value, l.hp, critChk.checked);
                const sev = calcSeverity(dmgIn.value);
                autoBar.innerHTML = `Anatomia: <b>${grp.toUpperCase()}</b> | Escala: <b>GRAU ${grade === 1 ? "I (Leve)" : grade === 2 ? "II (Sério)" : "III (Crítico)"}</b> | Gravidade: <b>${sev}</b> (50% ↑)`;
                currentPool = filterWounds(grp, grade, typeSel.value);
                subSel.innerHTML = currentPool.map((w, idx) => `<option value="${idx}">${esc(w.icon || "🩸")} ${esc(w.name)}</option>`).join("");
                updatePreview();
            };
            const updatePreview = () => {
                const w = currentPool[Number(subSel.value)] || currentPool[0];
                if (!w) { prevBox.innerHTML = ""; return; }
                prevBox.innerHTML = `<strong>${esc(w.icon || "🩸")} ${esc(w.name)} (Grau ${w.grade || 1})</strong><br><span style="color:#cbd5e1;">${esc(w.desc)}</span><br><small style="color:#fca5a5;">Efeito: ${esc(w.effect)}</small>`;
            };

            limbSel.onchange = refreshPool;
            typeSel.onchange = refreshPool;
            dmgIn.oninput = refreshPool;
            critChk.onchange = refreshPool;
            subSel.onchange = updatePreview;
            bg.querySelector("#m2-roll-sub").onclick = () => {
                if (!currentPool.length) return;
                subSel.value = String(Math.floor(Math.random() * currentPool.length));
                updatePreview();
            };

            bg.querySelector("#m2-x").onclick = () => bg.remove();
            bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
            bg.querySelector("#m2-apply").onclick = async () => {
                const l = limbs.find((x) => x.id === limbSel.value) || limbs[0];
                const wDef = currentPool[Number(subSel.value)] || currentPool[0];
                if (!wDef) return;
                const grade = calcGrade(dmgIn.value, l.hp, critChk.checked);
                const sev = calcSeverity(dmgIn.value);

                const entry = { id: uid(), limbId: l.id, limbName: l.name, subName: wDef.name, grade, icon: wDef.icon || "🩸", desc: wDef.desc, effect: wDef.effect, severity: sev, maxSeverity: sev };
                const existing = foundry.utils.deepClone(actor.getFlag(NS, WOUNDS_FLAG) || []);
                existing.push(entry);
                await actor.setFlag(NS, WOUNDS_FLAG, existing);

                if (bg.querySelector("#m2-chat").checked) {
                    await ChatMessage.create({
                        speaker: ChatMessage.getSpeaker({ actor }),
                        content: `<div style="border-left:3px solid #ef4444;padding:6px 8px;background:rgba(15,5,10,0.88);"><strong style="color:#f87171;">${esc(entry.icon)} FERIMENTO (GRAU ${grade} | GRAV. ${sev}): ${esc(entry.limbName)} — ${esc(entry.subName)}</strong><div style="font-size:11px;margin-top:3px;">${esc(entry.desc)}</div><small style="color:#fca5a5;">${esc(entry.effect)}</small></div>`
                    });
                }
                bg.remove();
                renderCombatOverlays(dash, actor);
            };
            document.body.appendChild(bg);
            refreshPool();
        }

        function openSpecialEffectModal(actor, dash) {
            const limbs = getActiveFormLimbs(actor, dash);
            const bg = document.createElement("div");
            bg.className = "mv2-modal-bg";
            bg.innerHTML = `
                <div class="mv2-modal-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:#c084fc;"><i class="fas fa-bolt"></i> EFEITO / FERIMENTO ESPECIAL (GM)</strong>
                        <button class="mv2-btn danger" id="sp-x">✕</button>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 80px;gap:8px;">
                        <label style="font-size:10.5px;">Nome:<input type="text" id="sp-name" placeholder="Ex: Queimadura Plasmática" /></label>
                        <label style="font-size:10.5px;">Ícone:<input type="text" id="sp-icon" value="⚡" /></label>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <label style="font-size:10.5px;">Local:<select id="sp-limb"><option value="all">CORPO TODO</option>${limbs.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join("")}</select></label>
                        <label style="font-size:10.5px;">Gravidade (Cura necessária):<input type="number" id="sp-sev" value="3" min="1" max="50" /></label>
                    </div>
                    <label style="font-size:10.5px;">Descrição:<input type="text" id="sp-desc" /></label>
                    <label style="font-size:10.5px;">Efeito Mecânico:<input type="text" id="sp-eff" /></label>
                    <button class="mv2-btn active rect" id="sp-go" style="width:100% !important;justify-content:center;padding:8px;">⚡ Aplicar Efeito</button>
                </div>
            `;
            bg.querySelector("#sp-x").onclick = () => bg.remove();
            bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
            bg.querySelector("#sp-go").onclick = async () => {
                const limbId = bg.querySelector("#sp-limb").value;
                const lObj = limbs.find((l) => l.id === limbId);
                const sev = Math.max(1, Number(bg.querySelector("#sp-sev").value) || 1);
                const entry = { id: uid(), limbId, limbName: lObj ? lObj.name : "CORPO", subName: bg.querySelector("#sp-name").value.trim() || "Efeito Especial", grade: 2, icon: bg.querySelector("#sp-icon").value.trim() || "⚡", desc: bg.querySelector("#sp-desc").value.trim(), effect: bg.querySelector("#sp-eff").value.trim(), severity: sev, maxSeverity: sev, special: true };
                const existing = foundry.utils.deepClone(actor.getFlag(NS, WOUNDS_FLAG) || []);
                existing.push(entry);
                await actor.setFlag(NS, WOUNDS_FLAG, existing);
                bg.remove();
                renderCombatOverlays(dash, actor);
            };
            document.body.appendChild(bg);
        }

        function openGMJsonCatalogModal() {
            if (!game.user?.isGM) return ui.notifications.warn("Apenas o Mestre pode editar o catálogo JSON.");
            const bg = document.createElement("div");
            bg.className = "mv2-modal-bg";
            bg.innerHTML = `
                <div class="mv2-modal-card" style="width:min(720px,95vw);">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="color:#fbbf24;"><i class="fas fa-code"></i> EDITOR JSON — CATÁLOGO DE FERIMENTOS v2 (GM)</strong>
                        <button class="mv2-btn danger" id="js-x">✕</button>
                    </div>
                    <div style="font-size:10px;color:#94a3b8;">Chaves: <code>head, torso, arm, leg, wing, tail, paw</code> | <code>grade: 1|2|3</code> | <code>dmgTypes: ["cut","blunt","pierce","elemental"]</code></div>
                    <textarea id="js-area" rows="18" style="font-size:11px;line-height:1.4;">${esc(JSON.stringify(getCatalog(), null, 2))}</textarea>
                    <div style="display:flex;justify-content:space-between;gap:8px;">
                        <button class="mv2-btn danger rect" id="js-reset">↺ Restaurar Manuscrito</button>
                        <button class="mv2-btn active rect" id="js-save">💾 Salvar Catálogo JSON</button>
                    </div>
                </div>
            `;
            bg.querySelector("#js-x").onclick = () => bg.remove();
            bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
            bg.querySelector("#js-reset").onclick = () => { bg.querySelector("#js-area").value = JSON.stringify(DEFAULT_WOUND_CATALOG, null, 2); };
            bg.querySelector("#js-save").onclick = async () => {
                try {
                    await game.settings.set(NS, CATALOG_KEY, JSON.parse(bg.querySelector("#js-area").value));
                    ui.notifications.info("✔ Catálogo JSON v2 salvo!");
                    bg.remove();
                } catch (err) { ui.notifications.error(`JSON inválido: ${err.message}`); }
            };
            document.body.appendChild(bg);
        }

        // ====================================================================
        // 6. INJEÇÃO NA ABA DE COMBATE
        // ====================================================================
        function renderCombatOverlays(dash, actor, forcePanel = false) {
            if (!dash || !actor) return;
            const canvas = dash.querySelector(".canvas-area");
            const sidebar = dash.querySelector(".sidebar");
            if (!canvas || !sidebar) return;

            if (!canvas.querySelector(".mv2-canvas-bar")) {
                const bar = document.createElement("div");
                bar.className = "mv2-canvas-bar";
                bar.innerHTML = `
                    <button type="button" class="mv2-btn danger" data-act="wound" title="Ferimento localizado (Grau I/II/III + Tipo de Dano)">🎲 Ferimento</button>
                    <button type="button" class="mv2-btn danger" data-act="engulf" title="Sorteio condensado de Engolfar">💥 Engolfar</button>
                    <button type="button" class="mv2-btn" data-act="pin" title="Fixar Cicatriz, Dano ou Armadura na silhueta">📍 +Marca</button>
                    <button type="button" class="mv2-btn" data-act="anatomy" title="Configurar Patas, Asas ou Cauda">🦴 Anatomia</button>
                    <button type="button" class="mv2-btn" data-act="help" title="Guia rápido das regras de Ferimentos e Estados">❓</button>
                    ${game.user?.isGM ? `<button type="button" class="mv2-btn" data-act="json" title="Editar catálogo global JSON">⚙️ JSON</button>` : ""}
                `;
                bar.addEventListener("click", (e) => {
                    const btn = e.target.closest("button[data-act]");
                    if (!btn) return;
                    e.stopPropagation();
                    const act = btn.dataset.act;
                    if (act === "wound") openWoundRollerModal(actor, dash, "single");
                    else if (act === "engulf") openWoundRollerModal(actor, dash, "engulf");
                    else if (act === "anatomy") openAnatomyModal(actor, dash);
                    else if (act === "help") openRulesHelpModal();
                    else if (act === "json") openGMJsonCatalogModal();
                    else if (act === "pin") {
                        const active = !canvas.classList.contains("mv2-pin-placing");
                        canvas.classList.toggle("mv2-pin-placing", active);
                        btn.classList.toggle("active", active);
                        if (active) ui.notifications.info("📍 Clique em qualquer ponto da silhueta para marcar.");
                    }
                });
                canvas.appendChild(bar);

                canvas.addEventListener("click", (e) => {
                    if (!canvas.classList.contains("mv2-pin-placing")) return;
                    if (e.target.closest(".limb-node, .mv2-canvas-bar, .mv2-body-pin")) return;
                    const rect = canvas.getBoundingClientRect();
                    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                    canvas.classList.remove("mv2-pin-placing");
                    bar.querySelector('[data-act="pin"]')?.classList.remove("active");

                    new Dialog({
                        title: "📍 Nova Marca / Cicatriz",
                        content: `<div style="display:flex;flex-direction:column;gap:8px;">
                            <label>Tipo:<select id="pin-type" style="width:100%;"><option value="scar">⚡ Cicatriz Permanente</option><option value="wound">🩸 Dano / Ferida</option><option value="armor">🛡️ Nota de Armadura</option></select></label>
                            <label>Título:<input type="text" id="pin-title" placeholder="Ex: Cicatriz no Ombro" style="width:100%;" /></label>
                            <label>Descrição:<textarea id="pin-desc" rows="3" style="width:100%;"></textarea></label>
                        </div>`,
                        buttons: {
                            save: {
                                label: "💾 Fixar",
                                callback: async (html) => {
                                    const pins = foundry.utils.deepClone(actor.getFlag(NS, PINS_FLAG) || []);
                                    pins.push({ id: uid(), x, y, type: html.find("#pin-type").val(), title: html.find("#pin-title").val().trim() || "Marca", desc: html.find("#pin-desc").val().trim() });
                                    await actor.setFlag(NS, PINS_FLAG, pins);
                                    renderCombatOverlays(dash, actor);
                                }
                            },
                            cancel: { label: "Cancelar" }
                        },
                        default: "save"
                    }).render(true);
                });
            }

            // Pinos na silhueta
            canvas.querySelectorAll(".mv2-body-pin").forEach((p) => p.remove());
            (actor.getFlag(NS, PINS_FLAG) || []).forEach((pin) => {
                const el = document.createElement("div");
                el.className = "mv2-body-pin";
                const meta = pin.type === "armor" ? { icon: "🛡️", c: "#38bdf8" } : pin.type === "wound" ? { icon: "🩸", c: "#ef4444" } : { icon: "⚡", c: "#f59e0b" };
                el.style.left = `${pin.x}%`; el.style.top = `${pin.y}%`; el.style.setProperty("--pin-c", meta.c);
                el.textContent = meta.icon;
                const tipHtml = `<strong>${meta.icon} ${esc(pin.title)}</strong>${pin.desc ? `<br><span style="color:#cbd5e1;">${esc(pin.desc)}</span>` : ""}<br><small style="color:#94a3b8;">Clique direito p/ remover</small>`;
                el.onmouseenter = (ev) => showTip(tipHtml, ev.clientX, ev.clientY);
                el.onmousemove = (ev) => showTip(tipHtml, ev.clientX, ev.clientY);
                el.onmouseleave = hideTip;
                el.oncontextmenu = async (ev) => {
                    ev.preventDefault(); ev.stopPropagation(); hideTip();
                    await actor.setFlag(NS, PINS_FLAG, (actor.getFlag(NS, PINS_FLAG) || []).filter((x) => x.id !== pin.id));
                    renderCombatOverlays(dash, actor);
                };
                canvas.appendChild(el);
            });

            // Tooltip de HP Livre + Estado Estrutural nos .limb-node
            canvas.querySelectorAll(".limb-node").forEach((node) => {
                if (node.dataset.mv2TipBound === "1") return;
                node.dataset.mv2TipBound = "1";
                const nameTxt = node.querySelector(".name")?.textContent?.trim();
                const showLimbTip = (ev) => {
                    const l = getActiveFormLimbs(actor, dash).find((x) => x.name === nameTxt);
                    if (!l) return;
                    const st = getLimbStatus(actor, l);
                    const ana = resolveLimbAnatomy(actor, l);
                    showTip(`<strong style="color:${st.color};">${st.icon} ${esc(l.name)} — ${st.label}</strong><br>HP Livre: <b style="color:#4ade80;">${st.free} / ${st.hp}</b> | Anat: <b>${ana.toUpperCase()}</b><br>Shock: <b style="color:#eab308;">${st.s}</b> | Killing: <b style="color:#ef4444;">${st.k}</b>${(l.lar || l.har) ? `<br>Armadura: LAR ${l.lar || 0} / HAR ${l.har || 0}` : ""}`, ev.clientX, ev.clientY);
                };
                node.addEventListener("mouseenter", showLimbTip);
                node.addEventListener("mousemove", showLimbTip);
                node.addEventListener("mouseleave", hideTip);
            });

            // Painel Tático 3 Abas na Sidebar
            let panel = sidebar.querySelector(".mv2-tac-panel");
            const ae = document.activeElement;
            if (panel && !forcePanel && panel.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae?.tagName || "")) return;
            const activeSubTab = panel?.dataset?.subtab || "wounds";
            if (!panel) {
                panel = document.createElement("div");
                panel.className = "mv2-tac-panel";
                panel.dataset.subtab = activeSubTab;
                sidebar.appendChild(panel);
            }

            const wounds = actor.getFlag(NS, WOUNDS_FLAG) || [];
            const notes = actor.getFlag(NS, NOTES_FLAG) || { bonusDmg: "", extraActions: "", diceMods: "", freeNotes: "" };
            const limbs = getActiveFormLimbs(actor, dash);

            let bodyHtml = "";
            if (activeSubTab === "wounds") {
                bodyHtml = `
                    <div style="display:flex;gap:4px;">
                        <button type="button" class="mv2-btn danger rect" id="t-add-w" style="flex:1;justify-content:center;">+ Ferimento</button>
                        ${game.user?.isGM ? `<button type="button" class="mv2-btn rect" id="t-add-sp" style="flex:1;justify-content:center;">⚡ Especial</button>` : ""}
                    </div>
                    ${wounds.length ? wounds.map((w) => {
                        const pct = Math.max(0, Math.min(100, Math.round((w.severity / Math.max(1, w.maxSeverity)) * 100)));
                        const gColor = w.special ? "#c084fc" : w.grade === 3 ? "#ef4444" : w.grade === 2 ? "#f97316" : "#eab308";
                        return `<div class="mv2-w-item" style="--w-c:${gColor};">
                            <div style="display:flex;justify-content:space-between;gap:4px;">
                                <strong>${esc(w.icon || "🩸")} ${esc(w.limbName)}: ${esc(w.subName)}</strong>
                                <span style="color:${gColor};font-weight:800;">G${w.grade || 1} (${w.severity}/${w.maxSeverity})</span>
                            </div>
                            ${w.desc ? `<div style="color:#cbd5e1;font-size:9.5px;">${esc(w.desc)}</div>` : ""}
                            ${w.effect ? `<div style="color:#fda4af;font-size:9px;font-style:italic;">${esc(w.effect)}</div>` : ""}
                            <div class="mv2-w-bar-bg"><div class="mv2-w-bar-fill" style="width:${pct}%;"></div></div>
                            <div style="display:flex;justify-content:flex-end;gap:4px;">
                                <button type="button" class="mv2-btn heal rect" data-h1="${esc(w.id)}" style="padding:2px 6px !important;font-size:9px !important;">+1 Cura</button>
                                <button type="button" class="mv2-btn rect" data-hf="${esc(w.id)}" style="padding:2px 6px !important;font-size:9px !important;">✔ Curar</button>
                            </div>
                        </div>`;
                    }).join("") : `<div style="font-size:10px;color:#64748b;text-align:center;padding:12px 0;">Nenhum ferimento ativo.</div>`}
                `;
            } else if (activeSubTab === "notes") {
                bodyHtml = `
                    <label class="mv2-field-lbl">Bônus de Dano / Perf.<input type="text" id="t-n-dmg" value="${esc(notes.bonusDmg)}" placeholder="+2 Killing, Perf 1..." /></label>
                    <label class="mv2-field-lbl">Ações / Reações Extras<input type="text" id="t-n-act" value="${esc(notes.extraActions)}" placeholder="1 Esquiva extra..." /></label>
                    <label class="mv2-field-lbl">Mods de Dados<input type="text" id="t-n-dice" value="${esc(notes.diceMods)}" placeholder="+1D corpo-a-corpo..." /></label>
                    <label class="mv2-field-lbl">Notas de Turno<textarea id="t-n-free" rows="3" placeholder="Buffs, cargas, lembretes...">${esc(notes.freeNotes)}</textarea></label>
                    <button type="button" class="mv2-btn active rect" id="t-n-save" style="width:100% !important;justify-content:center;">💾 Salvar Notas</button>
                `;
            } else if (activeSubTab === "regen") {
                const rgCfg = actor.getFlag(NS, "mvRegenCfg") || { hpHeal: 2, wHeal: 1, note: "" };
                bodyHtml = `
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                        <label class="mv2-field-lbl">Cura HP (membro)<input type="number" id="t-rg-hp" value="${Number(rgCfg.hpHeal ?? 2)}" min="0" max="50" /></label>
                        <label class="mv2-field-lbl">Cura Ferimentos<input type="number" id="t-rg-w" value="${Number(rgCfg.wHeal ?? 1)}" min="0" max="50" /></label>
                    </div>
                    <label class="mv2-field-lbl">Regra / Notas de Regen<input type="text" id="t-rg-note" value="${esc(rgCfg.note || "")}" placeholder="Ex: 2 HP/turno, regenera membros..." /></label>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:rgba(0,0,0,0.4);border-radius:5px;">
                        ${limbs.map((l) => `<label style="display:flex;align-items:center;gap:3px;font-size:10px;cursor:pointer;"><input type="checkbox" class="t-rg-l" value="${esc(l.id)}" checked style="width:auto;" /> ${esc(l.name)}</label>`).join("")}
                    </div>
                    <div style="display:flex;gap:5px;">
                        <button type="button" class="mv2-btn active rect" id="t-rg-save" style="flex:1;justify-content:center;">💾 Salvar</button>
                        <button type="button" class="mv2-btn heal rect" id="t-rg-go" style="flex:1.4;justify-content:center;">✨ Aplicar Regen</button>
                    </div>
                `;
            }

            panel.innerHTML = `
                <div class="mv2-tac-tabs">
                    <button type="button" class="mv2-tac-tab ${activeSubTab === "wounds" ? "active" : ""}" data-st="wounds">🩸 FERIM. (${wounds.length})</button>
                    <button type="button" class="mv2-tac-tab ${activeSubTab === "notes" ? "active" : ""}" data-st="notes">📝 NOTAS</button>
                    <button type="button" class="mv2-tac-tab ${activeSubTab === "regen" ? "active" : ""}" data-st="regen">✨ REGEN</button>
                </div>
                <div class="mv2-tac-body custom-scroll">${bodyHtml}</div>
            `;

            panel.querySelectorAll(".mv2-tac-tab").forEach((t) => {
                t.onclick = (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    panel.dataset.subtab = t.dataset.st;
                    renderCombatOverlays(dash, actor, true);
                };
            });

            if (activeSubTab === "wounds") {
                panel.querySelector("#t-add-w").onclick = () => openWoundRollerModal(actor, dash, "single");
                const spBtn = panel.querySelector("#t-add-sp");
                if (spBtn) spBtn.onclick = () => openSpecialEffectModal(actor, dash);
                panel.querySelectorAll("[data-h1]").forEach((b) => {
                    b.onclick = async () => {
                        const next = foundry.utils.deepClone(actor.getFlag(NS, WOUNDS_FLAG) || [])
                            .map((w) => w.id === b.dataset.h1 ? { ...w, severity: w.severity - 1 } : w).filter((w) => w.severity > 0);
                        await actor.setFlag(NS, WOUNDS_FLAG, next);
                        renderCombatOverlays(dash, actor);
                    };
                });
                panel.querySelectorAll("[data-hf]").forEach((b) => {
                    b.onclick = async () => {
                        await actor.setFlag(NS, WOUNDS_FLAG, (actor.getFlag(NS, WOUNDS_FLAG) || []).filter((w) => w.id !== b.dataset.hf));
                        renderCombatOverlays(dash, actor);
                    };
                });
            } else if (activeSubTab === "notes") {
                panel.querySelector("#t-n-save").onclick = async () => {
                    await actor.setFlag(NS, NOTES_FLAG, {
                        bonusDmg: panel.querySelector("#t-n-dmg").value,
                        extraActions: panel.querySelector("#t-n-act").value,
                        diceMods: panel.querySelector("#t-n-dice").value,
                        freeNotes: panel.querySelector("#t-n-free").value
                    });
                    ui.notifications.info("✔ Anotações de combate salvas!");
                };
            } else if (activeSubTab === "regen") {
                const saveRegenCfg = async (notify = false) => {
                    const hpHeal = Math.max(0, Number(panel.querySelector("#t-rg-hp")?.value) || 0);
                    const wHeal = Math.max(0, Number(panel.querySelector("#t-rg-w")?.value) || 0);
                    const note = String(panel.querySelector("#t-rg-note")?.value || "");
                    await actor.setFlag(NS, "mvRegenCfg", { hpHeal, wHeal, note });
                    if (notify) ui.notifications.info("💾 Valores de Regeneração salvos!");
                    return { hpHeal, wHeal };
                };
                const saveBtn = panel.querySelector("#t-rg-save");
                if (saveBtn) saveBtn.onclick = () => saveRegenCfg(true);

                panel.querySelector("#t-rg-go").onclick = async () => {
                    const { hpHeal, wHeal } = await saveRegenCfg(false);
                    const chosen = Array.from(panel.querySelectorAll(".t-rg-l:checked")).map((c) => c.value);
                    if (!chosen.length) return ui.notifications.warn("Selecione ao menos um membro.");

                    if (hpHeal > 0) {
                        const forms = foundry.utils.deepClone(actor.getFlag(NS, "combat_forms") || []);
                        const activeTabName = dash?.querySelector(".dash-header .tab.active")?.textContent?.trim();
                        const fIdx = Math.max(0, forms.findIndex((f) => f.name === activeTabName));
                        for (const l of (forms[fIdx]?.limbs || [])) {
                            if (!chosen.includes(l.id)) continue;
                            let rem = hpHeal;
                            while (rem > 0) {
                                if (l.killing > 0) { l.killing--; rem--; }
                                else if (l.shock > 0) { l.shock--; rem--; }
                                else break;
                            }
                        }
                        await actor.update({ [`flags.${NS}.combat_forms`]: forms });
                    }
                    if (wHeal > 0) {
                        const nextW = foundry.utils.deepClone(actor.getFlag(NS, WOUNDS_FLAG) || [])
                            .map((w) => (chosen.includes(w.limbId) || w.limbId === "all") ? { ...w, severity: w.severity - wHeal } : w)
                            .filter((w) => w.severity > 0);
                        await actor.setFlag(NS, WOUNDS_FLAG, nextW);
                    }
                    ui.notifications.info(`✨ Regen aplicada (+${hpHeal} HP / -${wHeal} Gravidade)!`);
                    renderCombatOverlays(dash, actor, true);
                };
            }
        }

        function refreshPlayerLimbAlerts() {
            const actor = game.user?.character;
            if (!actor || game.user?.isGM) { document.getElementById("mv2-player-limb-hud")?.remove(); return; }
            const limbs = (actor.getFlag(NS, "combat_forms") || [])[0]?.limbs || [];
            const alerts = limbs.map((l) => ({ limb: l, st: getLimbStatus(actor, l) })).filter((x) => x.st.level !== "ok");
            let hud = document.getElementById("mv2-player-limb-hud");
            if (!alerts.length) { hud?.remove(); return; }
            if (!hud) { hud = document.createElement("div"); hud.id = "mv2-player-limb-hud"; document.body.appendChild(hud); }
            hud.innerHTML = alerts.map(({ limb, st }) => `<div class="mv2-hud-alert" style="--al-c:${st.color};"><span style="font-size:14px;">${st.icon}</span><div><strong style="color:${st.color};">${esc(limb.name)}</strong><div style="font-size:9.5px;color:#cbd5e1;">${esc(st.label)}</div></div></div>`).join("");
        }

        function scanDashboards() {
            document.querySelectorAll(".body-dashboard").forEach((dash) => {
                const actor = resolveActorFromDashboard(dash);
                if (!actor) return;
                if (!dash.dataset.mv2Ready) { dash.dataset.mv2Ready = "1"; renderCombatOverlays(dash, actor); }
            });
        }

        const boot = () => { ensureCSS(); registerCatalogSetting(); scanDashboards(); refreshPlayerLimbAlerts(); };
        if (game.ready) boot(); else Hooks.once("ready", boot);

        Hooks.on("updateActor", (actor) => {
            document.querySelectorAll(".body-dashboard").forEach((dash) => {
                if (resolveActorFromDashboard(dash)?.id === actor.id) renderCombatOverlays(dash, actor);
            });
            if (actor.id === game.user?.character?.id) refreshPlayerLimbAlerts();
        });

        setInterval(scanDashboards, 700);
        window.MVModule2 = { openJsonCatalog: openGMJsonCatalogModal, openRulesHelp: openRulesHelpModal, getCatalog };
        console.log("Multiversus | 🩸 Módulo 2 v2.2 (Manuscrito Completo, Tipos de Dano, Anatomia & Ajuda) ativo!");
    })();
    } catch (err) {
        console.error("[Multiversus Extensions] Erro ao iniciar 24_modulo2_ferimentos_anatomia.js:", err);
    }
}
