import type { EncounterId } from './expedition'
import { pathIds, type PathId } from './pathStories'
import type { Choices } from '../store/usePathChoices'

interface Testimony {
  speaker: EncounterId
  lines: readonly [string, string]
}

// These memories are derived from the existing save, including choices made before this chapter.
export const testimonies: Record<PathId, Testimony> = {
  letter: { speaker: 'iwao', lines: [
    '«A janela do desenho era a minha. Sabe como descobri? A criança desenhou a rachadura no vidro. Passei três invernos jurando que ninguém via aquela luz.»',
    '«A menor das duas cartas era pra mim. Dentro tinha um desenho meu dormindo. Então foi por isso que pediram a próxima vigília.»',
  ] },
  saucer: { speaker: 'mizuki', lines: [
    '«A primeira veio beber sozinha. Hoje essa mãe trouxe dois bicos a mais. Deixei um espaço na beira do pires pra você ver.»',
    '«Segui aqueles rastros. Dão três voltas na pedra e somem debaixo do junco. É a primeira vez que vejo um ninho tão perto da água.»',
  ] },
  pennant: { speaker: 'chosen', lines: [
    '«Vi a fita de cima da duna. Você puxou o nó duas vezes, igual a ela. A segunda era pra ter certeza de que o vento tinha entendido.»',
    '«Ontem eu vinha olhando pros pés. Foi por isso que vi a fita. Você já voltou pra casa com medo de olhar pra frente?»',
  ] },
  watchbell: { speaker: 'setsuna', lines: [
    '«Fui eu quem respondeu. O sino lá de cima tem uma trinca, ouviu? É o único relógio daqui que ainda me deixa dormir cinco minutos.»',
    '«Achei seu laço ao amanhecer. Iwao dormiu tanto que precisei guardar a sombra do batente num pedaço de carvão pra mostrar a ele.»',
  ] },
  herbarium: { speaker: 'tsumugi', lines: [
    '«A folha secou bem. Na outra página apareceu a mesma data, ao contrário. Agora sei em que dia ela fechou o caderno pela última vez.»',
    '«Você desenhou até a nervura que faltava. Eu reconheço esse buraco. Quando criança, furava as folhas pra espiar o sol.»',
  ] },
  rubbing: { speaker: 'kyoya', lines: [
    '«A mulher que veio procurar o irmão reconheceu o nome pelo último traço. Levou a tira dobrada por dentro da manga.»',
    '«Encontrei seu canto de papel. Quem gravou aquele nome deixou um espaço ao lado. Sentei ali até a sombra cobrir os dois.»',
  ] },
  correction: { speaker: 'raizo', lines: [
    '«O cometa passou pelo seu círculo de novo. Desta vez deixei a espada quieta. Queria saber se o cobre também ia se virar sozinho.»',
    '«Conferi a hora que você anotou. O clarão chegou antes do trovão, mas o ponteiro se mexeu antes dos dois.»',
  ] },
  wind: { speaker: 'haruki', lines: [
    '«Aquele cantil erguido na crista era meu! Toda vez que o balde toca a água, eu sei que já posso descer.»',
    '«A cabra dormiu sob o junco. Fui tirar o guizo de lá e ela abriu um olho só. Deixei bem quietinho.»',
  ] },
  reflection: { speaker: 'lara', lines: [
    '«Foi sua luz que me mostrou a fenda. Eu vinha de costas, segurando uma ponta da maca. A outra pessoa nem soube.»',
    '«Lia quis me mostrar as duas luas. Fiquei de um lado do espelho e ela do outro. Acabamos rindo da mesma cara.»',
  ] },
  nightlamp: { speaker: 'chosen', lines: [
    '«As pegadas eram minhas. Eu subia a escada um pé por vez pra sua luz não acabar antes de eu chegar.»',
    '«Também contei três luzes no vale. A do meio piscou duas vezes. É o nosso jeito antigo de dizer que ainda cabe mais um.»',
  ] },
  doorbell: { speaker: 'iwao', lines: [
    '«Aquele banco range desde a minha primeira ronda. Pelo som, sei que arrumaram um lugar pra você.»',
    '«Vi o barro na corda. Deixei uma bacia na soleira. Agora tem duas mãos pequenas impressas no fundo.»',
  ] },
  bookmark: { speaker: 'tsumugi', lines: [
    '«Na página que você guardou faltava a assinatura. Hoje de manhã tinha um fio de cabelo preso na tinta fresca.»',
    '«O rapaz trouxe a fita da porta de volta. Aprendeu seu laço. Agora consigo abrir os livros dele com uma mão só.»',
  ] },
  wick: { speaker: 'mizuki', lines: [
    '«A luz alcançou o último volume. Era uma lista das sementes da cisterna. Trouxe três pra plantar hoje.»',
    '«A ronda me devolveu dois juncos secos. Do tamanho exato de um pavio. Você ensinou alguém a deixar pro próximo.»',
  ] },
  receipt: { speaker: 'ranmaru', lines: [
    '«Peguei emprestado o atlas dos lugares secos. Na página do nosso vale tem uma mancha de chuva. Juro que já estava lá.»',
    '«O bibliotecário acertou de onde eu vinha. Da próxima vez vou levar um punhado de outra duna só pra ver a cara dele.»',
  ] },
  prism: { speaker: 'kyoya', lines: [
    '«À luz azul, a lombada dizia “Saídas”. Dentro só tinha a planta da sala onde a gente estava. Marquei a porta a lápis.»',
    '«O aprendiz me mostrou o desenho da estrela. A quinta ponta passa da folha. Dei a ele a outra metade da minha página.»',
  ] },
}

export function trailMemories(id: EncounterId, choices: Choices) {
  return pathIds.filter(path => choices[path] !== undefined && testimonies[path].speaker === id)
}

export function hiddenScene(id: EncounterId, choices: Choices) {
  if (id === 'iwao' && choices.letter !== undefined && choices.watchbell !== undefined) {
    return {
      title: 'Quem ficou de guarda?',
      text: choices.letter === 0
        ? 'Iwao põe o desenho contra a última luz. Atrás da janela aparece uma segunda silhueta, pequena, de pé sobre um banco.'
        : 'A carta menor cabe certinho no recorte da maior. Juntas fazem uma janela. Iwao põe uma vela atrás dela.',
      reply: choices.watchbell === 0
        ? '«Sabe por que responderam tão depressa? Era minha filha no sino de cima. Hoje foi a primeira vigília dela.»'
        : '«Passei anos acordando cedo pra ela dormir mais um pouco. Na manhã do seu laço, ela trocou de turno comigo sem dizer nada.»',
    }
  }
  if (id === 'haruki' && choices.saucer !== undefined && choices.wind !== undefined) {
    return {
      title: 'A primeira aula de voo',
      text: choices.saucer === 0
        ? 'No pires, duas asas molhadas batem ao mesmo tempo. Haruki estende o dedo e espera.'
        : 'As pegadas acabam na borda da pedra. Haruki aponta para o outro lado do poço. Há dois pares novos ali.',
      reply: choices.wind === 0
        ? '«Escuta o balde. Eles esperam o guizo tocar pra pular. Eu também preciso de um empurrãozinho às vezes.»'
        : '«Eles pousaram na cabeça da cabra. Ela fingiu que era um galho até os dois aprenderem a sair de lá.»',
    }
  }
  if (id === 'chosen' && choices.correction !== undefined && choices.nightlamp !== undefined) {
    return {
      title: 'A décima luz',
      text: choices.correction === 0
        ? 'Chosen põe o dedo dentro do círculo na carta. Um ponto breve passa pela unha e continua rumo ao vale.'
        : 'Na hora anotada, Chosen apaga a lanterna por um instante. Um rastro atravessa o céu sobre a escada.',
      reply: choices.nightlamp === 0
        ? '«Eu tinha medo de subir sozinha. Hoje, quando você iluminou o degrau, contei a minha luz junto das outras nove.»'
        : '«Aquelas janelas que responderam ficam na casa onde a gente cresceu. Por um minuto eu quis voltar.»',
    }
  }
}
