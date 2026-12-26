import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from './mesh'

const gold = '#deb26b'
const ink = '#252330'
const ivory = '#ead9b9'
const sides = [-1, 1]

export function outfit(id: EncounterId) {
  const { skin, coat, lining, sash, hair } = residents[id]
  const legs = new Parts(), body = new Parts(), head = new Parts(), train = new Parts()
  const broad = id === 'iwao' || id === 'ranmaru' || id === 'raizo'
  const long = ['mizuki', 'tsumugi', 'lara', 'setsuna'].includes(id)
  const mantle = ['iwao','kyoya','chosen','haruki','ranmaru'].includes(id)
  const hem = long ? .17 : id === 'raizo' ? .31 : .54
  const shoulder = broad ? .253 : .213
  const hairColor = id === 'chosen' ? '#483e48' : id === 'tsumugi' ? '#392637' : '#24212b'
  const sheen = id === 'chosen' ? '#cabeb8' : id === 'setsuna' ? '#4d5369' : '#483344'
  for (const side of sides) {
    const x = side * .137
    legs.ball(ink, [x, .069, .054], [.089, .067, .158], [0, side * .12, 0])
    legs.limb('#473637', [x,.067,0], [x,.34,0], .074, .092)
    for (const y of [.135, .178, .222]) legs.limb('#836655', [x,y,0], [x,y+.018,0], .086, .086)
    legs.limb(coat, [x,.275,0], [side*.1,.88,0], .108, .148)
  }
  legs.robe(coat, [[hem,.342,.246],[.71,.278,.207],[.95,.176,.14]], .08)
  legs.robe(lining, [[hem,.345,.249],[hem+.041,.343,.247]], .08)
  legs.robe(gold, [[hem+.058,.34,.245],[hem+.065,.34,.245]], .08)
  if (id === 'lara' || id === 'mizuki' || id === 'tsumugi') {
    // Embroidery follows the flared hem, slightly proud of the pleats.
    for (let i=-3;i<=3;i++) {
      const a = i * Math.PI/8
      const x = Math.sin(a)*.332, z = Math.cos(a)*.248
      const thread = id === 'tsumugi' ? '#f8bfab' : gold
      for (let j=0;j<3;j++) {
        const tilt = (j-1)*.89
        legs.ball(thread,[x+Math.sin(tilt)*.028*Math.cos(a),hem+.101+Math.cos(tilt)*.033,z-Math.sin(tilt)*.023*Math.sin(a)],
          [.01,.027,.009],[0,a,-tilt])
      }
    }
  }
  if (id === 'iwao' || id === 'raizo' || id === 'lara') {
    for (const s of sides) {
      const cord = id === 'lara' ? '#c03729' : sash
      legs.limb(cord,[0,.982,.185],[s*.075,.687,.227],.022,.015)
      legs.limb(cord,[s*.075,.693,.227],[s*.09,.60,.239],.013,.024)
      legs.limb(gold,[s*.074,.70,.226],[s*.076,.681,.228],.02,.021)
    }
  } else {
    legs.block(sash, [.077,.765,.217], [.06,.405,.016], [-.19,0,.13])
    legs.block(gold, [.102,.583,.248], [.063,.013,.02], [-.19,0,.13])
  }
  // The upper body pivots at the obi. Overlapping lapels follow the chest down to the knot.
  body.robe(coat, [[-.035,.197,.151],[.158,.18,.132],[.40,shoulder,.164],[.51,shoulder,.137],[.576,.094,.084]])
  body.limb(skin, [0,.494,0], [0,.708,0], .097,.078)
  if (id !== 'iwao') for (const side of sides) {
    const outer = side === 1
    const top: Point = [side*.095,.56,.111]
    const end: Point = [-side*(outer ? .123 : .023), outer ? .105 : .33, outer ? .158 : .172]
    const middle: Point = [(top[0]+end[0])*.5, (top[1]+end[1])*.5, outer ? .183 : .156]
    for (const [a,b] of [[top,middle],[middle,end]]) {
      body.limb(ivory,a,b,.033,.033,.44)
      body.limb(lining,[a[0]+side*.039,a[1],a[2]+.002],[b[0]+side*.039,b[1],b[2]+.002],.04,.04,.48)
      body.limb(gold,[a[0]+side*.068,a[1],a[2]+.016],[b[0]+side*.068,b[1],b[2]+.016],.005,.005)
    }
  }
  body.robe(sash, [[-.036,.21,.174],[.112,.201,.161]])
  for (const y of [-.02,.071,.1]) body.robe(y === .071 ? ink : gold, [[y,.214,.175],[y+.01,.214,.175]])
  body.block(gold, [0,.042,.175], [.085,.085,.026], [0,0,.785])
  body.block(coat, [0,.042,.191], [.056,.056,.02], [0,0,.785])
  if (mantle) {
    for (const side of sides) {
      body.ball(lining, [0,.519,.018],[.298,.082,.213],[0,0,side*.27])
    }
    train.limb(lining, [0,0,0], [.19,-.42,-.14], .083,.11,.28)
    train.limb(lining, [.19,-.42,-.14], [.36,-.65,-.25], .11,.015,.28)
    train.limb(lining, [-.07,0,0], [-.25,-.54,-.18], .085,.01,.33)
  }
  if (id === 'raizo' || id === 'setsuna' || id === 'tsumugi') {
    const silk = id === 'tsumugi' ? '#8a3051' : lining
    body.limb(silk,[-shoulder,.54,.05],[-.121,.356,.152],.088,.073,.56)
    body.limb(silk,[-.121,.356,.152],[.089,.102,.164],.073,.046,.34)
    body.limb(silk,[-shoulder,.54,.05],[-.212,.304,-.168],.095,.107)
    if (id === 'tsumugi') body.ball(silk,[0,.514,.064],[.257,.083,.168],[0,0,.32])
  }
  if (id === 'ranmaru' || id === 'chosen') {
    for (let j=0;j<3;j++) {
      body.limb(lining,[-.203,.532,.057],[.131+j*.052,.339-j*.049,.173],.064,.009,.33)
    }
  }
  if (id === 'iwao') {
    for (let i=0;i<4;i++) {
      body.block('#534447', [0,.19+i*.073,.162], [.356,.066,.047])
      for (const s of sides) {
        body.ball(gold,[s*.132,.19+i*.073,.19],[.012,.012,.008])
        body.limb(sash,[s*.073,.165+i*.073,.19],[s*.067,.226+i*.073,.191],.007,.007)
      }
    }
  }
  // Sculpted hair silhouette, sideburns and locks sweeping over the temples.
  head.ball(hairColor,[0,.063,-.045],[.201,.182,.198])
  head.ball(hairColor,[0,-.025,-.087],[.186,.18,.145])
  for (const side of sides) {
    head.ball(skin,[side*.166,-.023,.004],[.031,.046,.026])
    head.limb(hairColor,[side*.126,.155,.062],[side*.175,-.081,.065],.062,.004)
    if (long || id === 'chosen') {
      head.limb(gold,[side*.175,-.046,.027],[side*.175,-.097,.027],.004,.005)
      head.ball(lining,[side*.175,-.098,.027],[.011,.019,.011])
    }
  }
  const cropped = hair === 'crop' || hair === 'waves'
  for (let i=0;i<10;i++) {
    const f = i / 9, x = (f - .5) * .31
    const z = .164 - x*x*2.7
    const side = id === 'chosen' || id === 'kyoya' ? (f < .78 ? -1 : 1) : f < .55 ? -1 : 1
    const endX = x + side * (cropped ? .035 : .056)
    const tip = cropped ? .064 + .018*Math.cos(i*4) : .09 - Math.abs(x)*.80 + .018*Math.sin(i*9)
    const crown: Point = [x*.52+.015,.209-Math.abs(x)*.33,.024]
    const ridge: Point = [x,.14-Math.abs(x)*.23,z-.011]
    head.limb(hairColor,crown,ridge,.036,.049)
    head.limb(hairColor,ridge,[endX,tip,z+.007],.049,.002)
    if (id === 'chosen' && i >= 2 && i < 5) {
      head.limb(sheen,[x*.52+.015,.218-Math.abs(x)*.32,.067],[x,.146-Math.abs(x)*.23,z+.031],.013,.022)
      head.limb(sheen,[x,.146-Math.abs(x)*.23,z+.031],[endX,tip,z+.008],.021,.001)
    }
    if (cropped) {
      const spike = hair === 'crop' ? .054 : .024*Math.sin(i*3)
      head.limb(hairColor, ridge,[x*1.41+.047,.221+spike-Math.abs(x)*.42,z-.067],.057,.003)
    }
  }
  if (id === 'haruki') {
    for (let i=-3;i<=3;i++) {
      const y = .177 - .014*Math.abs(i) + .025*Math.cos(i*3.1)
      head.ball(hairColor,[i*.052,y,.063],[.072,.083,.081])
      head.limb(hairColor,[i*.052,y+.048,.08],[i*.052-.045,y+.102,.074],.032,.003)
    }
  }
  if (id === 'chosen' || id === 'kyoya') {
    const streak = id === 'chosen' ? '#e3d4bd' : hairColor
    head.limb(streak,[.045,.188,.124],[-.043,.118,.192],.019,.033)
    head.limb(streak,[-.043,.118,.192],[-.115,.016,.147],.033,.002)
    for (const s of sides) {
      head.limb(hairColor,[s*.148,.017,-.07],[s*.24,-.136,.008],.073,.003)
      head.limb(hairColor,[s*.144,.108,-.024],[s*.269,.03,-.018],.052,.004)
    }
  }
  if (hair === 'knot') {
    head.ball(hairColor,[0,.21,-.117],[.117,.105,.109])
    head.limb(gold,[0,.18,-.11],[0,.21,-.117],.114,.107)
    if (id === 'lara') {
      head.limb(gold,[-.186,.165,-.115],[.224,.297,-.13],.007,.009)
      head.ball('#d55632',[.224,.297,-.13],[.017,.017,.017])
    }
  }
  if (id === 'chosen' || id === 'mizuki' || id === 'setsuna') {
    for (const s of sides) {
      head.limb(hairColor,[s*.159,.092,.074],[s*.196,-.079,.09],.033,.022)
      head.limb(hairColor,[s*.196,-.079,.09],[s*.139,-.28,.163],.022,.001)
    }
  }
  if (hair === 'bob') {
    for (const side of sides) head.ball(hairColor,[side*.159,-.025,-.038],[.056,.177,.128])
    for (let i=0;i<5;i++) head.ball('#c2486e',[.159+.026*Math.sin(i*1.257),.048+.026*Math.cos(i*1.257),.102],[.018,.018,.021])
    head.ball(gold,[.159,.048,.123],[.012,.012,.012])
  }
  if (hair === 'tail' || hair === 'long') {
    const length = hair === 'long' ? .79 : .46
    for (let i=-2;i<=2;i++) {
      const x = i * (hair === 'long' ? .068 : .024)
      train.limb(hairColor,[x,.3,-.015],[x+.04,-length*.5,-.1],.071,.061)
      train.limb(hairColor,[x+.04,-length*.5,-.1],[x+.14,-length+.034*i,-.18],.061,.002)
    }
  }
  return { legs: legs.merge(), body: body.merge(), head: head.merge(), train: mantle || hair === 'tail' || hair === 'long' ? train.merge() : null }
}

export function sleeve(id: EncounterId, side: number) {
  const { skin, coat, lining } = residents[id]
  const arm = new Parts()
  const shoulder: Point = [0,0,0], elbow: Point = [side*.051,-.316,.031]
  const palm: Point = [side*.015,-.565,.137]
  arm.ball(coat, shoulder, [.101,.099,.118])
  arm.limb(coat,shoulder,elbow,.104,.129)
  arm.limb(lining,[side*.049,-.285,.029],elbow,.133,.134)
  if (id === 'lara') {
    for (let i=0;i<3;i++) {
      const t = .169+i*.035
      arm.limb('#ce7447',[side*t*.17,-t,t*.1],[side*t*.17,-t-.009,t*.1],.127,.129)
    }
  }
  if (id === 'setsuna' || id === 'tsumugi' || id === 'mizuki') {
    arm.limb(coat,[side*.031,-.18,.012],[side*.053,-.398,.07],.122,.164)
    arm.limb(lining,[side*.05,-.375,.07],[side*.053,-.398,.07],.164,.166)
  }
  if (id === 'iwao') {
    for (let i=0;i<3;i++) arm.limb('#685455',[side*.011*i,.04-i*.06,.01],[side*.012*i,-.017-i*.06,.01],.121,.137)
  }
  if (id === 'raizo' && side === -1) arm.limb(lining,[0,.044,0],[side*.042,-.19,.023],.122,.156)
  arm.limb(skin,elbow,palm,.079,.042)
  arm.limb(id === 'ranmaru' ? ivory : '#4f3832',[side*.04,-.39,.062],[side*.023,-.523,.119],.073,.055)
  arm.limb(gold,[side*.023,-.499,.11],[side*.022,-.523,.12],.06,.059)
  arm.ball(skin,palm,[.046,.075,.052],[-.32,0,0])
  for (let i=0;i<4;i++) {
    arm.ball(skin,[side*-.002,-.546-i*.022,.163+i*.004],[.037-i*.002,.014,.031],[0,0,.17*side])
  }
  arm.ball(skin,[side*-.022,-.56,.165],[.021,.044,.023],[-.32,0,.16*side])
  return arm.merge()
}
