// callidus Universum: Nebel, Sterne und Planeten werden einmal hochaufgelöst berechnet und danach nur noch angezeigt.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { rnd } from './bau.js';

const RAUSCH = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;

export const ARTEN = {
  erde: 'float h=fbm(d*2.3+3.),f=fbm(d*9.),w=smoothstep(.50,.70,fbm(d*3.2+fbm(d*4.)*1.7));c=mix(vec3(.010,.075,.12),vec3(.02,.22,.24),smoothstep(.35,.5,h));vec3 g=mix(vec3(.06,.22,.09),vec3(.34,.27,.13),smoothstep(.5,.68,f+h*.2));c=mix(c,g,smoothstep(.495,.52,h));c=mix(c,vec3(.8,.86,.84),w*.82);',
  glut: 'float h=fbm(d*3.+fbm(d*5.)*1.2),r=1.-abs(fbm(d*4.4+2.)*2.-1.);c=mix(vec3(.045,.02,.016),vec3(.32,.09,.035),smoothstep(.35,.7,h));c+=vec3(1.7,.46,.08)*pow(smoothstep(.86,1.,r),2.);',
  blau: 'float h=fbm(vec3(d.x*1.6,d.y*5.,d.z*1.6)+fbm(d*3.)*1.3);c=mix(vec3(.03,.07,.24),vec3(.24,.42,.72),smoothstep(.34,.7,h));c=mix(c,vec3(.62,.58,.86),smoothstep(.62,.8,h)*.6);',
  gold: 'float y=d.y+fbm(d*3.)*.13,b2=n3(vec3(y*11.,1.,2.))*.6+n3(vec3(y*31.,4.,2.))*.4;c=mix(vec3(.30,.18,.075),vec3(.88,.68,.38),b2);c=mix(c,vec3(.95,.86,.66),smoothstep(.7,.95,b2));',
  gruen: 'float h=fbm(d*3.+fbm(d*6.)),w=smoothstep(.52,.72,fbm(d*3.4+fbm(d*5.)*1.5));c=mix(vec3(.03,.15,.08),vec3(.30,.50,.16),smoothstep(.35,.68,h));c=mix(c,vec3(.02,.14,.20),smoothstep(.42,.36,h));c=mix(c,vec3(.86,.92,.84),w*.7);',
  violett: 'float y=d.y+fbm(d*2.6)*.3,b2=n3(vec3(y*9.,3.,2.))*.6+n3(vec3(y*27.,8.,2.))*.4;c=mix(vec3(.16,.09,.32),vec3(.66,.50,.88),b2);c+=vec3(.35,.18,.30)*smoothstep(.62,.8,fbm(d*5.+2.));',
  rot: 'float h=fbm(d*3.2+fbm(d*5.)),r=grat(d*3.4);c=mix(vec3(.30,.085,.045),vec3(.80,.36,.20),smoothstep(.3,.72,h));c*=.65+.6*r;c=mix(c,vec3(.92,.88,.84),smoothstep(.80,.92,abs(d.y)+(h-.5)*.2));',
  sonnig: 'float h=fbm(d*2.6+fbm(d*4.)*1.6),w=smoothstep(.5,.7,fbm(d*4.+3.));c=mix(vec3(.80,.42,.10),vec3(1.,.80,.36),smoothstep(.32,.7,h));c=mix(c,vec3(1.,.94,.80),w*.55);',
};

// Grate statt Wolken: daraus entstehen die feinen Fäden im Nebel
const GRATE = `float grat(vec3 p){float a=.5,s=0.,v=1.;for(int i=0;i<6;i++){float n=1.-abs(n3(p)*2.-1.);n*=n;s+=a*n*v;v=clamp(n*1.6,0.,1.);p=p*2.07+vec3(3.1,1.7,7.3);a*=.5;}return s;}`;
// Große Flächen in Kacheln rechnen, damit schwache Grafikkarten nicht abbrechen
function kacheln(renderer, ziel, teile, male) { const w = ziel.width / teile, h = ziel.height / teile, gl = renderer.getContext(); ziel.scissorTest = true; for (let y = 0; y < teile; y++) for (let x = 0; x < teile; x++) { ziel.scissor.set(x * w, y * h, w, h); male(); gl.finish(); } ziel.scissorTest = false; renderer.setRenderTarget(null); }
const flach = (frag) => new FullScreenQuad(new THREE.ShaderMaterial({ toneMapped: false, blending: THREE.NoBlending, depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${RAUSCH}${GRATE}${frag}` }));
export function oberflaeche(renderer, art, w = 1024) { // Planetenoberfläche in einem Durchgang berechnen
  const rt = new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 4 });
  const q = flach(`void main(){float l=u.x*6.28318,b=(u.y-.5)*3.14159;vec3 d=vec3(cos(b)*cos(l),sin(b),cos(b)*sin(l));vec3 c;${art} gl_FragColor=vec4(c,1.);}`);
  renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(null); q.dispose(); return rt.texture;
}
// Spiralgalaxie von oben: Kern, Arme, dunkle Staubbahnen, rosa Sternentstehungsgebiete. Farbe ist als Wurzel gespeichert.
export function galaxieBild(renderer, w = 1536) {
  const rt = new THREE.WebGLRenderTarget(w, w, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const q = flach(`void main(){vec2 p=u*2.-1.;float r=length(p)+1e-4,a=atan(p.y,p.x),k=3.1*log(r+.06);
    vec2 s=mat2(cos(k),-sin(k),sin(k),cos(k))*p;float grob=fbm(vec3(s*3.2,1.)),fein=fbm(vec3(s*9.+grob*2.,4.)),korn=fbm(vec3(s*26.,9.));
    float ph=2.*(a-k)+(grob-.5)*2.4,arm=pow(.5+.5*cos(ph),2.2),zwi=pow(.5+.5*cos(ph*2.+1.4),4.)*.35,aus=smoothstep(1.,.62,r+(fein-.5)*.28);
    float licht=(arm+zwi*.6)*(.12+2.2*fein*fein*fein*2.)*exp(-r*1.5)*aus*1.5+.10*exp(-r*3.)*aus;
    float staub=smoothstep(.36,.78,grat(vec3(s*5.2,2.)))*smoothstep(.10,.24,r)*(.35+.65*pow(.5+.5*cos(ph+1.25),2.));
    vec3 c=mix(vec3(1.,.74,.42),mix(vec3(.30,.72,.86),vec3(.52,.55,1.),smoothstep(.4,.7,grob)),smoothstep(.12,.55,r))*licht;
    c+=vec3(1.,.28,.42)*pow(smoothstep(.60,.80,fbm(vec3(s*13.,7.))),1.5)*arm*exp(-r*1.4)*aus*1.5;
    c+=vec3(.75,.9,1.)*smoothstep(.72,.9,korn)*arm*aus*.9;
    c*=(1.-.9*staub)*.5;c+=vec3(1.,.72,.40)*(exp(-r*r*95.)*.6+exp(-r*8.5)*.3);
    float d=clamp((licht*.9+staub*arm*.55*aus)+exp(-r*9.),0.,.94)*aus;
    gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),d);}`);
  kacheln(renderer, rt, 3, () => { renderer.setRenderTarget(rt); q.render(renderer); }); q.dispose(); return rt.texture;
}

export function himmel(szene, renderer, laufend) {
  // Tiefer Raum mit Milchstraße und Nebelfäden, einmal als Würfel berechnet (Farbe als Wurzel gespeichert)
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 r;${RAUSCH}${GRATE}
    float zelle(vec3 p,float s){vec3 i=floor(p),f=fract(p)-.5;float k=h3(i);if(k<s)return 0.;vec3 o=(vec3(h3(i+3.1),h3(i+7.7),h3(i+5.3))-.5)*.7;return smoothstep(.17,.0,length(f-o))*pow((k-s)/(1.-s),2.);}
    void main(){vec3 d=normalize(r),w=vec3(fbm(d*2.),fbm(d*2.+5.2),fbm(d*2.+9.7)),q=d*1.55+w*1.15;
    float hoehe=dot(d,normalize(vec3(.34,.84,.42)))+(w.x-.5)*.32,band=exp(-hoehe*hoehe*13.),kern=pow(max(0.,dot(d,normalize(vec3(.55,-.05,-.83)))),5.);
    float wolke=fbm(q*2.3),faden=grat(q*1.9),fein=grat(q*4.6+3.),dunst=smoothstep(.42,.74,fbm(q*3.4+11.));
    vec3 c=vec3(.0022,.0042,.0085)+vec3(.004,.012,.022)*wolke;
    vec3 m=mix(vec3(.10,.15,.25),vec3(.30,.19,.10),kern)*band*(.12+1.5*wolke*wolke*wolke)*(.55+kern*.9);m*=1.-.94*dunst;c+=m;
    float n1=smoothstep(.50,.76,fbm(d*1.35+2.7)),n2=smoothstep(.53,.78,fbm(d*1.5+8.4)),n3b=smoothstep(.56,.80,fbm(d*1.7+15.));
    c+=n1*(vec3(.015,.13,.14)*pow(faden,1.6)*2.3+vec3(.10,.52,.50)*pow(fein,3.)*1.3);
    c+=n2*(vec3(.17,.035,.075)*pow(faden,1.6)*2.1+vec3(.72,.24,.27)*pow(fein,3.)*1.05);
    c+=n3b*(vec3(.05,.06,.20)*pow(faden,1.5)*2.1+vec3(.42,.40,.85)*pow(fein,3.2)*.9);
    c*=1.-.5*dunst*(1.-kern);
    float st=zelle(d*150.,.90-band*.10)*.55+zelle(d*88.,.955)*.9;c+=mix(vec3(.75,.86,1.),vec3(1.,.86,.66),h3(floor(d*88.)+1.))*st*(.5+band*.8);
    gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}` }));
  const s = new THREE.Scene(); s.add(kugel);
  const ziel = new THREE.WebGLCubeRenderTarget(1536, { generateMipmaps: false, minFilter: THREE.LinearFilter, depthBuffer: false }), cc = new THREE.CubeCamera(.1, 50, ziel); cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem(); cc.updateMatrixWorld(true);
  cc.children.forEach((k, i) => kacheln(renderer, ziel, 3, () => { renderer.setRenderTarget(ziel, i); renderer.render(s, k); }));
  szene.userData.all = ziel.texture;
  const rueck = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { all: { value: ziel.texture } }, vertexShader: 'varying vec3 r;void main(){r=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 r;uniform samplerCube all;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}void main(){vec3 c=textureCube(all,vec3(-r.x,r.yz)).rgb;gl_FragColor=vec4(c*c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.;}` })); rueck.frustumCulled = false; rueck.renderOrder = 900; szene.add(rueck); szene.background = new THREE.Color('#02050a');

  // Spiegelungen: Nebel plus warme Sonne und zwei weiche Lichtflächen
  const licht = (f, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  kugel.material = new THREE.MeshBasicMaterial({ color: '#8d8072', side: THREE.BackSide }); licht('#ffe9cc', 6, 4, 6, 3, 3, 3); licht('#ffe6c6', 3, -7, 3.4, -2, 4, 2); licht('#ffe9c4', 2.4, 1, 4, -8, 6, 1.6); licht('#6b5a4a', 1.2, 0, -6, 0, 14, 14);
  const pm = new THREE.PMREMGenerator(renderer); szene.environment = pm.fromScene(s, .02).texture; pm.dispose();

  // Sterne in drei Größen
  for (const [n, gr, op] of [[2600, 1.1, .75], [520, 2, .95], [70, 3.4, 1]]) {
    const p = [], f = [], c = new THREE.Color(); for (let i = 0; i < n; i++) { const y = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 800, y * 800, Math.sin(a) * r * 800); c.set(['#ffffff', '#ffe7bd', '#cfe6ff', '#fff6e4'][i % 4]).multiplyScalar(.5 + rnd() * .5); f.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
    szene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: gr, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: op, depthWrite: false })));
  }

  const karte = (art) => oberflaeche(renderer, art);
  const arten = ARTEN;
  const planet = (art, r, x, y, z, schein, ring) => {
    const g = new THREE.Group(); g.position.set(x, y, z); szene.add(g); const glut = art === 'glut', t = karte(arten[art]);
    const k = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.MeshStandardMaterial({ map: t, roughness: .85, envMapIntensity: .12, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glut ? .5 : .07, fog: false })); g.add(k);
    const hof = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { f: { value: new THREE.Color(schein) } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform vec3 f;void main(){float a=pow(max(0.,dot(normalize(n),v))*1.75,3.);gl_FragColor=vec4(f*a,a);}' })); g.add(hof);
    if (ring) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 4; const q = cv.getContext('2d'); for (let i = 0; i < 512; i++) { const a = Math.max(0, .55 + Math.sin(i * .09) * .2 + (rnd() - .5) * .45) * (i > 300 && i < 330 ? .06 : 1) * Math.min(1, i / 40, (511 - i) / 40); q.fillStyle = `rgba(${225 + rnd() * 25},${190 + rnd() * 30},${125 + rnd() * 40},${a})`; q.fillRect(i, 0, 1, 4); }
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const rg = new THREE.RingGeometry(r * 1.35, r * 2.35, 128), p = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) / r - 1.35), .5);
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.rotation.set(1.32, .38, 0); g.add(m);
    }
    laufend.push((t2, dt) => { k.rotation.y += dt * .012; });
  };
  planet('gold', 62, 170, 60, -430, '#e8b860', true); planet('erde', 58, -330, 40, -260, '#66d9c4'); planet('glut', 30, 370, 40, -70, '#ff7a3a'); planet('blau', 44, -250, 60, 330, '#8fb4ff');
}
