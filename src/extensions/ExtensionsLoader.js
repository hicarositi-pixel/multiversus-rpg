import { SecurityLayer } from './SecurityLayer.js';
import { initCentralAtlasCore } from './absorbed/01_central_atlas_core.js';
import { initCentralFixMapa2D } from './absorbed/02_central_fix_mapa2d.js';
import { initCentralFixV531 } from './absorbed/03_central_fix_v531.js';
import { initCentralVisualCard } from './absorbed/04_central_visual_card.js';
import { initCentralReputacaoDiario } from './absorbed/05_central_reputacao_diario.js';
import { initCentralFavoritosPerfis } from './absorbed/06_central_favoritos_perfis.js';
import { initCentralSegurancaVital } from './absorbed/07_central_seguranca_vital.js';
import { initCentralNotificacoesTemas } from './absorbed/08_central_notificacoes_temas.js';
import { initCentralFixBrasoes } from './absorbed/09_central_fix_brasoes.js';
import { initCentralPontePerfil } from './absorbed/10_central_ponte_perfil.js';
import { initAudioUniversalTeatro } from './absorbed/11_audio_universal_teatro.js';
import { initSessaoTrilhasBiblioteca } from './absorbed/12_sessao_trilhas_biblioteca.js';
import { initSessaoV3Addon } from './absorbed/13_sessao_v3_addon.js';
import { initSessaoPatchV4Hud } from './absorbed/14_sessao_patch_v4_hud.js';
import { initSessaoPatchV43 } from './absorbed/15_sessao_patch_v43.js';
import { initTemaGlobalUI } from './absorbed/16_tema_global_ui.js';
import { initChatPatchV5Perfil } from './absorbed/17_chat_patch_v5_perfil.js';
import { initChatPatchV6Dock } from './absorbed/18_chat_patch_v6_dock.js';
import { initChatPatchV61Polimento } from './absorbed/19_chat_patch_v61_polimento.js';
import { initChatPatchV63Sidebar } from './absorbed/20_chat_patch_v63_sidebar.js';
import { initDados3DCore } from './absorbed/21_dados_3d_core.js';
import { initDados3DAddonV4 } from './absorbed/22_dados_3d_addon_v4.js';
import { initModulo1EcoSussurro } from './absorbed/23_modulo1_eco_sussurro.js';
import { initModulo2FerimentosAnatomia } from './absorbed/24_modulo2_ferimentos_anatomia.js';
import { initTemaVazioPremium } from './absorbed/25_tema_vazio_premium.js';
import { initTemaSeisOlhos } from './absorbed/26_tema_seis_olhos.js';
import { initPoderLinkImagem } from './absorbed/27_poder_link_imagem.js';

const REGISTRY = [
    { group: 'centralAtlas', fn: initCentralAtlasCore, name: '01_central_atlas_core.js' },
    { group: 'centralAtlas', fn: initCentralFixMapa2D, name: '02_central_fix_mapa2d.js' },
    { group: 'centralAtlas', fn: initCentralFixV531, name: '03_central_fix_v531.js' },
    { group: 'centralAtlas', fn: initCentralVisualCard, name: '04_central_visual_card.js' },
    { group: 'centralAtlas', fn: initCentralReputacaoDiario, name: '05_central_reputacao_diario.js' },
    { group: 'centralAtlas', fn: initCentralFavoritosPerfis, name: '06_central_favoritos_perfis.js' },
    { group: 'centralAtlas', fn: initCentralSegurancaVital, name: '07_central_seguranca_vital.js' },
    { group: 'centralAtlas', fn: initCentralNotificacoesTemas, name: '08_central_notificacoes_temas.js' },
    { group: 'centralAtlas', fn: initCentralFixBrasoes, name: '09_central_fix_brasoes.js' },
    { group: 'centralAtlas', fn: initCentralPontePerfil, name: '10_central_ponte_perfil.js' },
    { group: 'sessionAudio', fn: initAudioUniversalTeatro, name: '11_audio_universal_teatro.js' },
    { group: 'sessionAudio', fn: initSessaoTrilhasBiblioteca, name: '12_sessao_trilhas_biblioteca.js' },
    { group: 'sessionAudio', fn: initSessaoV3Addon, name: '13_sessao_v3_addon.js' },
    { group: 'sessionAudio', fn: initSessaoPatchV4Hud, name: '14_sessao_patch_v4_hud.js' },
    { group: 'sessionAudio', fn: initSessaoPatchV43, name: '15_sessao_patch_v43.js' },
    { group: 'chatGlobalUI', fn: initTemaGlobalUI, name: '16_tema_global_ui.js' },
    { group: 'chatGlobalUI', fn: initChatPatchV5Perfil, name: '17_chat_patch_v5_perfil.js' },
    { group: 'chatGlobalUI', fn: initChatPatchV6Dock, name: '18_chat_patch_v6_dock.js' },
    { group: 'chatGlobalUI', fn: initChatPatchV61Polimento, name: '19_chat_patch_v61_polimento.js' },
    { group: 'chatGlobalUI', fn: initChatPatchV63Sidebar, name: '20_chat_patch_v63_sidebar.js' },
    { group: 'dice3D', fn: initDados3DCore, name: '21_dados_3d_core.js' },
    { group: 'dice3D', fn: initDados3DAddonV4, name: '22_dados_3d_addon_v4.js' },
    { group: 'combatImmersion', fn: initModulo1EcoSussurro, name: '23_modulo1_eco_sussurro.js' },
    { group: 'combatImmersion', fn: initModulo2FerimentosAnatomia, name: '24_modulo2_ferimentos_anatomia.js' },
    { group: 'themesAndIcons', fn: initTemaVazioPremium, name: '25_tema_vazio_premium.js' },
    { group: 'themesAndIcons', fn: initTemaSeisOlhos, name: '26_tema_seis_olhos.js' },
    { group: 'themesAndIcons', fn: initPoderLinkImagem, name: '27_poder_link_imagem.js' }
];

export function initAbsorbedExtensions() {
    SecurityLayer.installUnifiedSettingsGuard();
    SecurityLayer.installSocketBridge();
    for (const item of REGISTRY) {
        if (SecurityLayer.isGroupEnabled(item.group)) {
            item.fn();
        }
    }
    console.log("Multiversus RPG | Extensões absorvidas inicializadas com camada de segurança unificada.");
}
