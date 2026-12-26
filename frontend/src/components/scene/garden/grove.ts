import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

// Hundreds of individual leaves share one indexed surface, with colour changes
// along their folds. Seeded growth keeps the same tree on every visit.
class Foliage {
  private xyz: number[] = []
  private rgb: number[] = []
  private triangles: number[] = []
  private pigment = new Color()

  private dot(x: number, y: number, z: number, strength: number) {
    this.xyz.push(x,y,z)
    const { r,g,b } = this.pigment
    this.rgb.push(r*strength, g*strength, b*strength)
    return this.xyz.length/3 - 1
  }

  blade(x: number, y: number, z: number, yaw: number, reach: number, rise: number,
    width: number, lift: number, tint: string) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const u = x+c*reach*.53, v = z+s*reach*.53
    this.pigment.set(tint)
    const i = this.dot(x,y,z,.53)
    this.dot(u-s*width, y+rise*.5+lift, v+c*width,.85)
    this.dot(u,y+rise*.5+lift+width*.4,v,1.18)
    this.dot(u+s*width, y+rise*.5+lift, v-c*width,.95)
    this.dot(x+c*reach,y+rise,z+s*reach,1.42)
    this.triangles.push(i,i+1,i+2, i+1,i+4,i+2, i,i+2,i+3, i+2,i+4,i+3)
  }

  // An irregular cluster has a dark underside, a middle band and sunlit tips.
  cluster(x: number, y: number, z: number, w: number, h: number, d: number, tint: string, n = 7) {
    this.pigment.set(tint)
    const lo = this.dot(x,y-h,z,.49), hi = this.dot(x+w*.11,y+h,z+d*.15,1.46)
    for (let j=0; j<n; j++) {
      const a = j*2*Math.PI/n+x
      const radius = .85+.14*Math.sin(j*5+x*13+z)
      const r = this.dot(x+w*Math.cos(a)*radius,y+.3*h*Math.sin(j*9+x),z+d*Math.sin(a)*radius,.9+Math.sin(j*2+y)*.17)
      const next = j===n-1 ? hi+1 : r+1
      this.triangles.push(lo,r,next, hi,next,r)
    }
  }

  // Two uneven rims give the stones a broad face and a little worn lip.
  stone(x: number, y: number, z: number, w: number, h: number, d: number, tint: string) {
    this.pigment.set(tint)
    const from = this.dot(x,y-h,z,.61)
    const to = this.dot(x+w*.09,y+h,z+d*.1,1.24)
    for (let j=0; j<7; j++) {
      const a = j*tau/7+x, r = .86+.125*Math.sin(j*5+x+z)
      const dx = w*r*Math.cos(a), dz = d*r*Math.sin(a)
      const k = this.dot(x+dx,y-h*(.42+.147*Math.cos(j+x)),z+dz,.76)
      this.dot(x+dx*.84,y+h*(.54+.21*Math.sin(j*3+z)),z+dz*.82,.87+.13*Math.sin(j+z))
      const n = j===6 ? to+1 : k+2
      this.triangles.push(from,k,n, k,k+1,n, n,k+1,n+1, to,n+1,k+1)
    }
  }

  branch(start: Vector3, end: Vector3, base: number, tip: number) {
    const axis = new Vector3().subVectors(end,start).normalize()
    const tangent = new Vector3().crossVectors(axis,Math.abs(axis.z)<.8 ? new Vector3(0,0,1) : new Vector3(1,0,0)).normalize()
    const side = new Vector3().crossVectors(axis,tangent)
    const ring = new Vector3()
    this.pigment.set('#68463c')
    const count = base > .15 ? 9 : 5
    const offset = this.xyz.length/3
    for (let j=0; j<count; j++) {
      const a = j*2*Math.PI/count
      ring.copy(tangent).multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a))
      const k = offset+j*2, l = offset+(j+1)%count*2
      const streak = j%2 ? .74 : 1
      this.dot(start.x+base*ring.x,start.y+base*ring.y,start.z+base*ring.z,streak*.73)
      this.dot(end.x+tip*ring.x,end.y+tip*ring.y,end.z+tip*ring.z,streak*1.13)
      this.triangles.push(k,l,k+1,l,l+1,k+1)
    }
  }

  mesh() {
    const g = new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new Float32BufferAttribute(this.rgb,3))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
    return g
  }
}

const tau = Math.PI*2

export function growGarden(compact: boolean) {
  const grove = new Foliage(), crown = new Foliage(), pond = new Foliage()
  let seed = 93823
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296)
  const bark = (a: number[], b: number[], r: number, s: number) =>
    grove.branch(new Vector3().fromArray(a),new Vector3().fromArray(b),r,s)
  const base = [-3.04,.03,-1.96]
  const bend = [-3.62,1.64,-1.81]
  const fork = [-3.14,2.83,-2.11]
  const trunk = [-2.75,4.38,-2.04]
  bark(base,bend,.47,.293)
  bark(bend,fork,.32,.23)
  bark(fork,trunk,.24,.14)
  grove.cluster(bend[0],bend[1],bend[2],.34,.36,.33,'#65463e')
  for (let i=0; i<7; i++) {
    const a = i*2.4
    bark([-3.16,.38,-1.92],[base[0]+Math.sin(a)*1.21,.145,base[2]+Math.cos(a)],.23,.044)
  }

  const blossom = ['#ee8790','#ffc1ad','#ffb0b1','#f59caa','#ffd1b9']
  const offsets = [[-2.45,4.3,-.39],[-1.5,4.8,1.54],[.48,5.22,1.6],[2.1,4.76,.61],
    [2.8,4.03,-.62],[1.24,5.69,-1.44],[-.85,5.32,-1.78],[-.3,6.18,.22]]
  for (const [index,[ox,y,oz]] of offsets.entries()) {
    const x = base[0]+ox, z = base[2]+oz
    const start = index < 2 || index===4 ? fork : trunk
    const knee = [start[0]+(x-start[0])*.61,start[1]+(y-start[1])*.32,start[2]+(z-start[2])*.61]
    bark(start,knee,.145,.095)
    bark(knee,[x,y,z],.102,.052)
    const pieces = compact ? 8 : 16
    for (let j=0; j<pieces; j++) {
      const a = j*2.4+index, r = Math.sqrt(j/pieces)
      const px = x+1.38*r*Math.cos(a), pz = z+1.09*r*Math.sin(a)
      const py = y+.61*(1-r*r)+random()*.29
      if (j%4===0) bark([x,y-.12,z],[px,py,pz],.062,.014)
      const size = (compact ? .74 : .59) + random()*.32
      crown.cluster(px,py,pz,size,.28+random()*.26,size*.89,blossom[(j+index)%5])
      if (j%2===0) crown.cluster(px,py-.23,pz,size*.91,.24,size*.82,'#a54f64')
      if (compact) continue
      // Pointed sprays break up the large masses along the canopy silhouette.
      for (let k=0; k<6; k++) {
        const b = k*2.4 + random()
        const cx = px+.66*size*Math.cos(b), cz = pz+.64*size*Math.sin(b)
        crown.blade(cx,py,cz,b,.25+random()*.32,.35*random()-.2,.119,.074,blossom[(j+k)%5])
      }
      if (j%4===1) {
        const reach = .56+random()*1.45
        for (let k=0; k<12; k++) {
          const t = k/12, b = .05+.16*(1-t)
          crown.cluster(px+t*.13+Math.sin(k*3)*b*.45,py-t*reach,pz+Math.cos(k*2)*b*.51,b,.16,b,blossom[(j+k)%5],4)
        }
      }
    }
  }

  // Banks follow the outer oval, leaving gaps at each foot of the arched bridge.
  for (let j=0; j<54; j++) {
    const a = j*tau/54
    const r = .976+random()*.049
    const x = Math.cos(a)*5.25*r, z = Math.sin(a)*3.65*r
    // The dunes slope away below the water line. Fill the exposed bank with worn stones.
    const near = Math.sin(a)>.22 && Math.cos(a)<.24
    grove.stone(x*1.025,-.247,z*1.036,.607+.09*Math.cos(a),.417,.625,
      ['#78685d','#88745f','#876953','#a78e6f'][j%4])
    if (near) grove.stone(x*1.096,-.388,z*1.14,.27,.14,.28,j%2 ? '#ab8a65' : '#886c53')
    if (Math.abs(x-1.8)<.89) continue
    const h = .24+.25*random()
    grove.stone(x,.115,z,.47+random()*.26,h,.55,['#898068','#615c52','#686f5b','#968a76'][j%4])
    if (j%3!==1) grove.cluster(x,.15+h*.66,z,.49,h*.44,.458,['#486949','#769747','#648849'][j%3])
    if (compact) continue
    for (let k=0; k<(near?2:3); k++) {
      const b = a+.066*(k-1), m = .92 + random()*.19
      const px = Math.cos(b)*5.29*m, pz = Math.sin(b)*3.67*m
      const reach = near ? .2+random()*.39 : .33+random()*.82
      for (let l=0; l<8; l++) {
        const az = b+l*2.39
        const len = .24 + random()*.34
        grove.blade(px,.24,pz,az,len,reach*(.87-l*.089),.052+random()*.032,.19,
          ['#689744','#88a64f','#538869','#76af68','#a7b965'][l%5])
      }
      if (j%3===0 && k===2) {
        for (let l=0; l<6; l++) grove.blade(px,reach*.69+.28,pz,l*tau/6,.126,.093,.063,.013,'#fff0ad')
      }
    }
  }

  for (let j=0; j<(compact?6:21); j++) {
    const a = j*2.391
    const r = .38 + .44*random()
    const x = r*Math.cos(a)*4.88, z = r*Math.sin(a)*3.24
    if (Math.abs(x-1.8)<.84) continue
    const w = .135+random()*.19
    pond.cluster(x,.20,z,w,.027,w*.93,j%2 ? '#4a986d' : '#87ad54',10)
    if (!compact && j%3===0) {
      for (let k=0; k<12; k++) pond.blade(x,.218,z,k*2.4,k<7?.155:.094,k<7?.093:.135,.065,.012,k<7?'#f699aa':'#ffe5c8')
      pond.cluster(x,.29,z,.041,.053,.04,'#edac49')
    }
  }
  return { grove: grove.mesh(), crown: crown.mesh(), pond: pond.mesh() }
}
