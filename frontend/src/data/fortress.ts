import type { FortressRoom } from '../components/scene/fortress/fortressViews'

export const FORTRESS_NAME = 'Biblioteca do Fim'
export const FORTRESS_ROOMS = ['threshold', 'archive', 'heart'] as const satisfies readonly FortressRoom[]

export const FORTRESS_STORY = {
  threshold: {
    title: 'Salão da Soleira',
    detail: 'Os degraus somem na pedra. Acima, as torres flutuam. Dois anéis de bronze selam o portão entre a areia e a fortaleza.',
    action: 'Destravar o portão',
    discovery: 'As duas folhas de madeira deslizam. No batente, Iwao deixou um risco para medir a descida do portão. Ele marcou outro ao lado, na altura de uma criança.',
    ahead: 'Entrar na galeria',
  },
  archive: {
    title: 'Galeria dos Copistas',
    detail: 'Os rolos mais antigos repousam perto do chão, longe do calor. Sobre a mesa, um fio lilás conserva fechado um caderno sem título.',
    action: 'Abrir o caderno',
    discovery: 'Entre as folhas há o esboço das nove figuras celestes. Lyana riscou uma nota na margem. “Quando alguém se perder, procure comigo as cinco letras que a noite guarda.”',
    ahead: 'Descer à câmara',
  },
  heart: {
    title: 'Câmara da Âncora',
    detail: 'Atrás de três anéis, uma pedra pulsa no ar. O mesmo traço do caderno volta a aparecer nas juntas de bronze.',
    action: 'Alinhar os anéis',
    discovery: 'Os anéis se encaixam, a pedra se aquieta e um compartimento se abre sob ela. Dentro repousa uma carta dobrada.',
  },
} as const satisfies Record<FortressRoom, {
  title: string
  detail: string
  action: string
  discovery: string
  ahead?: string
}>

export const SOLEIRA_LETTER = {
  title: 'Carta da Soleira',
  quote: '“Ao próximo viajante. Os nomes que a noite guarda também cabem na sua mão. Se alguém bater depois de você, deixe a luz acesa.”',
  signature: 'Lyana',
} as const
