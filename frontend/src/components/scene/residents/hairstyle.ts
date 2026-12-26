import type { EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { Parts, type Point } from '../paintedParts'

const brass = '#dfae58'
const hairTone: Record<EncounterId,string> = {
  iwao: '#2f2630', setsuna: '#1f2333', lara: '#2e212b', tsumugi: '#392337',
  raizo: '#291e24', kyoya: '#302132', mizuki: '#1d2631', haruki: '#372328',
  ranmaru: '#231e23', chosen: '#463841',
}

function templeFlower(head: Parts, x: number, y: number, z: number, color: string) {
  for (let i=0;i<5;i++) {
    const a = i*Math.PI*.4
    head.ball(color,[x+.026*Math.sin(a),y+.026*Math.cos(a),z],[.016,.023,.011],[0,0,-a])
  }
  head.ball(brass,[x,y,z+.009],[.012,.012,.01])
}

// The brow and side locks turn with the skull. Long tresses share the wind
// pivot behind the shoulders, never the projected facial texture.
export function hairstyle(id: EncounterId, head: Parts, train: Parts) {
  const { hair, skin, lining } = residents[id]
  const base = hairTone[id]
  const lock = (a: Point,b: Point,c: Point,w: number, color = base) =>
    head.sweep(color,a,b,c,w,Math.min(.041,w*.69),.018,1.85)
  head.ball(base,[0,.067,-.059],[.201,.178,.193])
  head.ball(base,[0,.158,-.026],[.184,.089,.151])
  head.ball(base,[0,-.026,-.098],[.182,.165,.125])
  for (const s of [-1,1]) {
    head.ball(skin,[s*.165,-.023,.001],[.031,.048,.024])
    lock([s*.135,.132,.05],[s*.19,.056,.059],[s*.163,-.066,.049],.043)
    if (['tsumugi','mizuki','lara','chosen'].includes(id)) {
      head.limb(brass,[s*.181,-.045,.024],[s*.181,-.098,.024],.004,.004)
      head.ball(lining,[s*.181,-.103,.024],[.011,.021,.011])
    }
  }

  if (id === 'haruki') {
    // Tousled curls, offset around the crown and grazing the temples.
    for (let i=0;i<12;i++) {
      const a = i*.362-.42, x = .163*Math.cos(a), y = .177*Math.sin(a)+.045
      const sign = i%2 ? 1 : -1
      lock([x*.6,y*.72,.025],[x*1.6+.035*sign,y*1.46,.061],
        [x*1.3-.035*sign,y*1.35-.033,.058],.055)
    }
    for (let i=-3;i<=3;i++) {
      const x = i*.051, d = 1-Math.abs(x)*1.9
      lock([x-.012,.198*d,.085*d],[x+.076,.169*d,.235*d],
        [x-.012,(.056+.029*Math.sin(i*3.7))*d,.174*d],.048)
    }
  } else if (id === 'ranmaru') {
    for (let i=-5;i<=5;i++) {
      const x=i*.033
      const y=.118-x*x*1.45, h=.124+.022*Math.sin(i*2.35)
      const z=.141-x*x*2.7
      lock([x,y,z],[x+.022,y+h*.63,z+.018],[x*1.31+.081,y+h+.051-.034*Math.cos(i*3.2),-.067],.048)
      lock([x,y+.031,z],[x-.02,y,z+.034],[x-.027,y-.055+.015*Math.sin(i*3),z+.016],.027)
    }
    for (const s of [-1,1]) lock([s*.164,.105,0],[s*.193,.114,0],[s*.225,.093,-.054],.04)
  } else if (id === 'chosen' || id === 'kyoya') {
    // A pronounced off-centre part breaks the silhouette on each side.
    const chosen = id === 'chosen'
    const length = chosen ? .184 : .091
    for (const s of [-1,1]) {
      for (let j=0;j<5;j++) {
        const x=s*(.242+.038*Math.sin(j*2))
        const y=.18-j*.07
        lock([s*.088,y*.5,-.03],[s*.187,y+.093,.04],
          [x-.034,y-.018-.07*j/5,-.012-j*.016],.052)
      }
      lock([s*.161,.135,.058],[s*.248,-.024,.106],[s*.137,-length,.11],.034)
      lock([s*.124,.172,.069],[s*.221,.033,.163],[s*.151,-.081,.086],.02)
    }
    const dye = chosen ? '#c9bcb6' : base
    lock([.09,.157,.08],[.016,.292,.134],[-.183,.104,.138],.045)
    lock([.044,.159,.094],[.138,.273,.097],[.227,.028,.068],.046)
    lock([.044,.183,.111],[.149,.172,.185],[.197,-.021,.085],.039)
    lock([.073,.192,.089],[.045,.08,.21],[.127,.046,.124],.028)
    lock([.062,.192,.081],[-.025,.119,.204],[-.202,.019,.117],.052)
    lock([.067,.20,.143],[-.01,.113,.263],[-.248,.039,.123],.029,dye)
    lock([.075,.192,.119],[-.018,.116,.203],[-.062,.044,.157],.023,dye)
    lock([.056,.188,.134],[-.026,.14,.214],[-.169,.086,.159],.009,chosen?'#554144':'#523647')
    if (chosen) {
      lock([-.081,.111,.141],[-.164,.006,.203],[-.309,.003,.024],.023,dye)
      lock([-.114,.092,.131],[-.242,.029,.148],[-.278,-.093,.039],.03)
      lock([-.135,-.003,-.093],[-.26,-.084,.009],[-.223,-.236,.039],.05)
      lock([.03,.199,.011],[.132,.336,.06],[.196,.232,.04],.012)
    } else {
      lock([.051,.153,.119],[-.085,.123,.201],[-.138,-.065,.118],.018)
      lock([-.146,.091,.03],[-.28,-.084,.091],[-.233,-.263,.093],.047)
      lock([-.133,.118,.064],[-.243,.032,.04],[-.317,.054,.001],.034)
    }
  } else {
    const part = id === 'tsumugi' ? .054 : id === 'lara' ? .033 : id === 'setsuna' ? -.032 : .012
    for (const s of [-1,1]) {
      for (let i=0;i<3;i++) {
        const d=i*.025
        lock([part+s*d,.181+d,.079-d],[part+s*(.131+d),.168+d*.46,.198-d],
          [s*(.171+d*.54),.018+d,.057-d],.045)
      }
      if (hair === 'long' || hair === 'tail' || id === 'lara') {
        const length = id === 'lara' ? .188 : .29
        lock([s*.117,.126,.122],[s*.24,-.022,.088],[s*.145,-length,.163],
          hair === 'long' ? .025 : .009)
      }
    }
    if (hair === 'bob') {
      for (const s of [-1,1]) {
        head.ball(base,[s*.149,-.002,-.048],[.079,.183,.147])
        for (let j=0;j<4;j++) {
          lock([s*(.141+j*.011),.086,.011*j],[s*.245,.006+j*.023,.081],
            [s*(.137+j*.015),-.111-j*.022,.084-j*.049],.039)
        }
      }
      for (let j=-3;j<=2;j++) {
        const x=j*.038
        lock([x+.047,.176,.083],[x+.023,.107,.186],[x-.017,.043+Math.cos(x*70)*.018,.17-x*x*2],.023)
      }
      templeFlower(head,.175,.04,.127,'#c14363')
      head.sweep('#b5466a',[.174,.037,.116],[.197,-.032,.14],[.201,-.121,.107],.013,.008,.8)
    }
    if (id === 'setsuna' || id === 'mizuki') {
      lock([part,.177,.12],[part-.045,.088,.193],[part-.013,.035,.163],.009)
      lock([part,.183,.127],[part+.063,.129,.182],[.077,.043,.157],.015)
      if (id==='setsuna') lock([-.081,.088,.165],[-.206,.016,.149],[-.237,-.086,.071],.013)
    }
    if (hair === 'knot') {
      const lady = id === 'lara'
      const x = lady ? -.054 : -.015
      const y = id === 'raizo' ? .282 : .245
      head.ball(base,[x,y,-.129],[.132,.102,.122])
      head.limb(brass,[x,y-.063,-.107],[x,y-.046,-.111],.137,.123)
      for (let j=-2;j<=2;j++) {
        const bias=.034*j
        lock([x+bias,y-.045,-.06],[x+bias*1.7,y+.118,-.096],[x+bias*.85,y+.017,-.219],.044)
      }
      if (lady) {
        head.limb(brass,[-.203,.175,-.081],[.188,.314,-.089],.007,.008)
        templeFlower(head,-.157,.18,.021,'#b62b2a')
        for (let j=0;j<3;j++) {
          const tx=-.182-j*.012
          head.limb(brass,[tx,.173,.029],[tx,.081-j*.021,.028],.003,.003)
          head.ball(j===1?'#dc5736':brass,[tx,.081-j*.021,.029],[.008,.01,.009])
        }
      } else {
        const high = id === 'iwao'
        for (let j=-2;j<=2;j++) {
          const a = high ? -.241 : -.158
          lock([.009,y,-.111],[a,y+.16+j*.022,-.116],[a-.017*j,y-.018+j*.037,-.144],.022)
        }
        for (const s of [-1,1]) {
          lock([s*.046,.159,.067],[s*.156,.145,.119],[s*.249,.071,-.12],.022)
          lock([s*.075,.177,.089],[s*.169,.195,.134],[s*.243,.057,.028],.019)
          if (!high) lock([s*.05,.172,.089],[s*.155,.09,.18],[s*.112,-.026,.112],.009)
        }
      }
    }
  }

  if (hair === 'long' || hair === 'tail') {
    const waterfall = hair === 'long'
    const drop = waterfall ? .89 : .54
    const sweep = id === 'kyoya' ? -.309 : .181
    for (let i=-3;i<=3;i++) {
      const x = i*(waterfall ? .047 : .017)
      train.sweep(base,[x*.72,.312,-.003],[x*1.7,-drop*.61,-.153],
        [x*1.31+sweep,-drop+.072*Math.sin(i*3.3+1),-.204],.069,.054,.01,1.5)
    }
    if (!waterfall) train.ball(lining,[0,.016,-.08],[.092,.036,.049])
  }
}
