import type { EncounterId } from '../../../data/expedition'
import type { Choices } from '../../../store/usePathChoices'
import { Parts, type Point } from '../paintedParts'

const paper = '#ffdfa2'
const brass = '#d8a24c'
const rust = '#aa4536'
const ink = '#583535'

// Small props are baked together like the costume, with the origin at the left palm.
export function keepsake(id: EncounterId, choices: Choices) {
  const prop = new Parts()
  const line = (from: Point, to: Point, tint = ink, r = .004) => prop.limb(tint, from, to, r, r)
  if (id === 'iwao' && choices.letter !== undefined) {
    if (choices.letter === 0) {
      prop.block(paper,[.085,.03,0],[.24,.223,.01])
      prop.block(ink,[.084,.039,.007],[.109,.116,.005])
      for (const x of [.059,.109]) for (const y of [.012,.065]) {
        prop.block('#ffb53f',[x,y,.011],[.04,.043,.003])
      }
      line([.111,.088,.015],[.123,.068,.015])
      line([.123,.068,.015],[.115,.049,.015])
      line([-.018,-.026,.008],[.18,-.026,.008])
      line([.016,.106,.008],[.151,.11,.008],rust)
    } else {
      for (const [x,y,z,width] of [[.062,.045,0,.196],[.069,-.012,.026,.143]]) {
        prop.block(paper,[x,y,z],[width,width*.57,.013])
        for (const sign of [-1,1]) line([x+sign*width*.5,y+width*.26,z+.008],[x,y-.008,z+.008],rust)
      }
    }
  } else if (id === 'chosen' && choices.nightlamp !== undefined) {
    line([0,.05,0],[0,-.094,0],brass,.009)
    prop.limb(choices.nightlamp === 0 ? '#ffc063' : '#ffdc9d',[0,-.23,0],[0,-.096,0],.067,.072)
    for (let i=0;i<6;i++) {
      const x = Math.cos(i*Math.PI/3)*.07, z = Math.sin(i*Math.PI/3)*.07
      line([x,-.1,z],[x,-.23,z],ink,.006)
    }
    for (const y of [-.24,-.11]) prop.limb(ink,[0,y,0],[0,y+.021,0],.084,.076)
    prop.limb(brass,[0,-.09,0],[0,-.059,0],.08,.016)
  } else if (id === 'tsumugi') {
    for (const y of [-.088,.068]) prop.limb(ink,[0,y,0],[0,y+.022,0],.062,.062)
    prop.limb(choices.bookmark === 1 ? rust : '#ce7a99',[0,-.067,0],[0,.069,0],.051,.051)
    for (let i=-2;i<=2;i++) prop.limb('#eaa2b1',[0,i*.021,0],[0,i*.021+.005,0],.052,.052)
    if (choices.herbarium !== undefined) {
      line([.021,.055,0],[.141,.193,0],brass)
      prop.ball(choices.herbarium === 0 ? '#86984e' : paper,[.106,.146,0],[.037,.09,.008],[0,0,-.69])
    }
  } else if (id === 'setsuna' && choices.watchbell !== undefined || id === 'haruki' && choices.wind !== undefined) {
    const tied = (id === 'setsuna' ? choices.watchbell : choices.wind) === 1
    line([0,.06,0],[0,-.123,0],rust,.009)
    prop.limb(brass,[0,-.174,0],[0,-.102,0],.059,.027)
    prop.ball(ink,[0,-.178,0],[.021,.024,.021])
    if (tied) for (const s of [-1,1]) prop.ball(rust,[s*.042,-.084,0],[.049,.022,.014],[0,0,s*.36])
  } else if (id === 'raizo' && choices.correction !== undefined || id === 'lara' && choices.reflection !== undefined) {
    line([0,-.055,0],[0,.137,0],brass,.014)
    prop.limb(brass,[0,.188,-.016],[0,.188,.012],.102,.102)
    prop.limb(id === 'lara' ? '#a2d5cc' : '#954b35',[0,.188,.012],[0,.188,.018],.089,.089)
    if (id === 'lara') line([-.055,.184,.021],[.005,.244,.021],'#fbf5db',.006)
    else line([0,.188,.021],[choices.correction === 0 ? -.055 : .055,.229,.021],paper,.006)
  } else if (id === 'ranmaru' && choices.receipt !== undefined || id === 'kyoya' && (choices.rubbing !== undefined || choices.prism !== undefined)) {
    prop.block(id === 'ranmaru' ? '#9d442c' : '#584169',[.062,.041,0],[.176,.231,.067])
    prop.block(paper,[.076,.042,0],[.163,.221,.052])
    prop.block(brass,[.069,.074,.036],[.061,.061,.005],[0,0,.785])
    prop.block(rust,[.119,-.046,0],[.022,.162,.014])
  } else return null
  return prop.merge()
}
