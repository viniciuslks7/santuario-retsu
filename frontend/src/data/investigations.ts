import type { EncounterId, ExpeditionRegionId } from './expedition'

export type ControlIndex = 0 | 1 | 2
type ControlValue = 0 | 1 | 2
export type TrialValues = readonly [ControlValue, ControlValue, ControlValue]
export type InvestigationId = 'belfry' | 'palimpsest' | 'cistern'
export type ChapterSite = InvestigationId | 'chamber'
export type Verdict = 'share' | 'archive'

export const CONTROL_INDICES: readonly ControlIndex[] = [0, 1, 2]
export const INVESTIGATION_IDS: readonly InvestigationId[] = ['belfry', 'palimpsest', 'cistern']

interface Investigation {
  title: string
  region: ExpeditionRegionId
  witnesses: readonly EncounterId[]
  intro: string
  clue: string
  hint: string
  controls: readonly [string, string, string]
  settings: readonly [string, string, string]
  initial: TrialValues
  target: TrialValues
  action: string
  reward: string
  recovered: string
  quote: string
  outside: string
  outsideLabel: string
}

export const INVESTIGATIONS: Record<InvestigationId, Investigation> = {
  belfry: {
    title: 'Galeria dos Faróis',
    region: 'gate',
    witnesses: ['iwao', 'setsuna'],
    intro: 'Na escada da muralha, Iwao deixou o ferrolho corrido. Três lanternas iluminam uma maquete do vale. Sob elas, um trilho de bronze repete o risco que Setsuna mostrou no batente.',
    clue: 'A marca mais alta fica à esquerda, para quem já avista a crista. A mais baixa fica no meio, para quem vem carregado. A da direita ilumina a porta na altura dos olhos.',
    hint: 'Aponte a lanterna 1 para o alto, a 2 para baixo e a 3 em frente. As três precisam iluminar o caminho ao mesmo tempo.',
    controls: ['Lanterna esquerda', 'Lanterna central', 'Lanterna direita'],
    settings: ['Para baixo', 'Em frente', 'Para o alto'],
    initial: [1, 1, 2],
    target: [2, 0, 1],
    action: 'Acender o sinal',
    reward: 'A Chapa da Vigília',
    recovered: 'O último facho atravessa o batente. Agora você entende por que o bronze foi limado de um lado. A luz precisa chegar mais abaixo do que a sentinela, perto dos olhos de quem sobe.',
    quote: 'Se uma criança consegue achar a porta, a lanterna está na altura certa.',
    outside: 'Do lado de fora, os três faróis agora mostram o caminho em alturas diferentes.',
    outsideLabel: 'Ver os faróis nos Portões',
  },
  palimpsest: {
    title: 'Arquivo Inferior',
    region: 'archive',
    witnesses: ['tsumugi', 'raizo'],
    intro: 'A agulha de Raizō encontra a emenda no assoalho. Um corredor desce até as caixas de papel. Na mesa de cópia, um fio de Tsumugi passa pelos três cilindros; quando um gira, puxa o próximo.',
    clue: 'A lombada indica a ordem da cópia. Comece pelo círculo do arquivo, passe pelas ondas do papel lavado e termine pelo triângulo da dobra.',
    hint: 'Ajuste da esquerda para a direita. Girar 1 move também 2, e girar 2 move também 3. A peça 3 gira sozinha.',
    controls: ['Cilindro esquerdo', 'Cilindro central', 'Cilindro direito'],
    settings: ['Círculo', 'Triângulo', 'Ondas'],
    initial: [1, 0, 0],
    target: [0, 2, 1],
    action: 'Repassar a folha',
    reward: 'A Folha em Branco',
    recovered: 'A lâmina de madeira avança suavemente. No papel, o desenho antigo para na margem. O espaço em branco tem linhas para acrescentar um nome, uma origem e o lugar onde a pessoa foi vista pela última vez.',
    quote: 'A margem é de quem chegar depois.',
    outside: 'O corredor está aberto. Uma cópia já espera os visitantes na entrada do Arquivo.',
    outsideLabel: 'Ver a cópia no Arquivo',
  },
  cistern: {
    title: 'Câmara da Nascente',
    region: 'oasis',
    witnesses: ['mizuki', 'haruki'],
    intro: 'Mizuki aponta a passagem atrás da figueira. Sob o jardim, a água vibra contra três válvulas. Junto à saída mais distante, Haruki deixou um ninho de gravetos para marcar o túnel que chega às dunas.',
    clue: 'Para levar água até as dunas, mantenha o canteiro da esquerda com meia vazão. Feche a passagem central, que termina na pedra rachada. Abra por inteiro a válvula da direita.',
    hint: 'A água da válvula 1 deve correr devagar. A 2 precisa ficar seca. Abra a 3 para que o fluxo alcance quem espera do lado de fora.',
    controls: ['Válvula esquerda', 'Válvula central', 'Válvula direita'],
    settings: ['Fechada', 'Meia vazão', 'Aberta'],
    initial: [0, 1, 0],
    target: [1, 0, 2],
    action: 'Liberar a nascente',
    reward: 'A Régua da Água',
    recovered: 'A corrente chega aos gravetos secos. No vidro da última caixa, aparecem os riscos de uma régua. O da borda indica o nível em que a água atravessa a muralha sem deixar o jardim seco.',
    quote: 'Reserve uma caneca para quem ainda está no caminho.',
    outside: 'O canal voltou a correr. Junto às pedras dos Jardins, a água segue para quem vem do deserto.',
    outsideLabel: 'Ver o canal nos Jardins',
  },
}

export function cycleControl(id: InvestigationId, values: TrialValues, control: ControlIndex): TrialValues {
  const next = [...values] as [ControlValue, ControlValue, ControlValue]
  next[control] = ((next[control] + 1) % 3) as ControlValue
  if (id === 'palimpsest' && control < 2) {
    const adjacent = control + 1
    next[adjacent] = ((next[adjacent] + 1) % 3) as ControlValue
  }
  return next
}

export function matchesTarget(id: InvestigationId, values: TrialValues) {
  return CONTROL_INDICES.filter((index) => values[index] === INVESTIGATIONS[id].target[index]).length
}

export function isInvestigation(value: unknown): value is InvestigationId {
  return INVESTIGATION_IDS.some((id) => id === value)
}

export function isVerdict(value: unknown): value is Verdict {
  return value === 'share' || value === 'archive'
}
