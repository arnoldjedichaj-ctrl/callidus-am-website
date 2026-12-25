/*!
 * callidus Weltall – Hero über die ganze Breite (WebGL, ohne Abhängigkeiten)
 *
 * Setzt auf dem Markup von src/components/CosmosHero.astro auf: Die Leinwand füllt
 * .cosmos-hero, das Sonnensystem sitzt dort, wo .hero-compass im Layout steht.
 * Links, Texte und Aria-Labels bleiben die des Markups. Ohne WebGL oder JavaScript
 * bleibt die CSS-Darstellung stehen.
 */
(() => {
  'use strict';
  if (window.callidusCosmos) { window.callidusCosmos(); return; }   // nach Seitenwechsel nicht doppelt starten

  // ---------- Einstellungen ----------
  const TILT = { wide: 0.44, narrow: 0.6 };   // Neigung der Bahnebene (Höhe / Breite der Ellipse)
  const CAM = 3.6;            // Kameraabstand: kleiner = stärkere Perspektive
  const SUN_R = 0.19;         // Radius des Logos (1 = halbe Breite von .hero-compass)
  const OUTER = { r: 0.71, speed: 0.075 };
  const INNER = { r: 0.42, speed: -0.115 };
  const BELT = { r: 0.565, width: 0.05, count: 520 };   // Asteroidengürtel
  const STARS = 240;
  const INTRO = 2.6;          // Sekunden, in denen die Planeten herausfliegen
  // type: 0 Ozean/Wirbel, 1 Ringplanet, 2 Vulkan, 3 Erde, 4 Eismond, 5 Gasmond
  const THEMES = [
    { type: 0, size: 0.135, spin: 0.16, axis: 0.35 },
    { type: 1, size: 0.11, spin: 0.22, axis: 0.42 },
    { type: 2, size: 0.126, spin: 0.13, axis: -0.2 },
    { type: 3, size: 0.142, spin: 0.15, axis: 0.41 },
  ];
  const APPS = [
    { type: 4, size: 0.06, spin: 0.25, axis: 0.1, tint: [0.45, 0.86, 0.68] },
    { type: 5, size: 0.064, spin: 0.3, axis: -0.3, tint: [0.68, 0.52, 0.95] },
    { type: 4, size: 0.058, spin: 0.2, axis: 0.25, tint: [0.45, 0.7, 0.98] },
  ];

  const CSS = `
.hero-compass.is-cosmos{background:none!important;perspective:none;border-radius:0;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.hero-compass.is-cosmos::before,.hero-compass.is-cosmos::after,.hero-compass.is-cosmos .compass-track{display:none}
.hero-compass.is-cosmos.is-dragging{cursor:grabbing}
.cosmos-canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.1s ease;pointer-events:none}
.is-ready>.cosmos-canvas{opacity:1}
.hero-compass.is-cosmos .compass-orbit{opacity:0;transition:opacity .9s ease 1.5s}
.is-ready .hero-compass.is-cosmos .compass-orbit{opacity:1}
.hero-compass.is-cosmos .hero-logo{opacity:0;pointer-events:none;animation:none}
.hero-compass.is-cosmos .compass-orbit{transform:none!important;transform-style:flat}
.hero-compass.is-cosmos .compass-app-orbit{z-index:auto}
.hero-compass.is-cosmos .compass-anchor,.hero-compass.is-cosmos .compass-app-anchor{width:0;height:0;margin:0;animation:none;opacity:1}
.hero-compass.is-cosmos .compass-label,.hero-compass.is-cosmos .compass-app{position:absolute;left:calc(var(--r)*-1);top:calc(var(--r)*-1);width:calc(var(--r)*2);height:calc(var(--r)*2);padding:0;overflow:visible;background:none;border:0;box-shadow:none;filter:none;transform:none;color:#fff;-webkit-tap-highlight-color:transparent}
.hero-compass.is-cosmos .compass-label::before,.hero-compass.is-cosmos .compass-label::after,.hero-compass.is-cosmos .compass-app::before,.hero-compass.is-cosmos .compass-dot{display:none}
.hero-compass.is-cosmos .compass-label:focus-visible,.hero-compass.is-cosmos .compass-app:focus-visible{outline:2px solid #f3dc9a;outline-offset:5px}
.cosmos-text{position:absolute;left:50%;top:calc(100% + 7px);transform:translateX(calc(-50% + var(--lx,0px)));display:grid;justify-items:center;gap:3px;width:max-content;opacity:var(--label,1);pointer-events:none;text-shadow:0 0 3px #04090c,0 1px 10px #04090c,0 0 18px #04090c}
.hero-compass.is-cosmos .compass-app>.cosmos-text{position:absolute}
.hero-compass.is-cosmos .is-back>.cosmos-text{top:auto;bottom:calc(100% + 7px)}
a:hover>.cosmos-text,a:focus-visible>.cosmos-text{opacity:1}
.hero-compass.is-cosmos .cosmos-text .planet-title{max-width:none;font-size:clamp(.78rem,1.05vw,1rem);font-weight:750;line-height:1.15;letter-spacing:0;text-transform:none;color:#fff}
.hero-compass.is-cosmos .cosmos-text .planet-meta{padding:0;background:none;color:#d9e2d3;font-size:.76rem;font-weight:550;line-height:1.15;text-transform:none}
.hero-compass.is-cosmos .compass-app .cosmos-text span{font-size:.76rem;font-weight:750;letter-spacing:.04em;color:#fff}
.hero-compass.is-cosmos .compass-app .cosmos-text small{padding:0;background:none;color:#a9e6c4;font-size:.66rem;font-weight:550;line-height:1.1;text-transform:none}
@media (max-width:860px){
.hero-compass.is-cosmos .cosmos-text .planet-title{font-size:.7rem}
.hero-compass.is-cosmos .cosmos-text .planet-meta{font-size:.64rem}
.hero-compass.is-cosmos .compass-app .cosmos-text span{font-size:.62rem}
.hero-compass.is-cosmos .compass-app .cosmos-text small{display:none}
}`;

  // ---------- Shader ----------
  const VERT = `
attribute vec2 a;uniform vec2 uPos;uniform float uExt;varying vec2 p;
void main(){p=a*uExt;gl_Position=vec4(uPos+a*uExt,0.,1.);}`;

  // Ganze Fläche: p in Systemeinheiten (0 = Sonne), uv von 0 bis 1
  const FULL = `
attribute vec2 a;uniform vec2 uHalf,uOff;varying vec2 p,uv;
void main(){uv=a*.5+.5;p=a*uHalf-uOff;gl_Position=vec4(a,0.,1.);}`;

  // Funkelnde Sterne in mehreren Tiefen. a = x, y, Tiefe, Zufall
  const STARV = `
attribute vec4 a;uniform float uT,uDpr,uScroll;uniform vec2 uPar;varying vec3 c;varying float big;
void main(){
float x=fract(a.x+uT*.0016*(.25+a.z))*2.2-1.1,y=a.y*2.2-1.1;
vec2 q=vec2(x,y)-uPar*a.z*.045+vec2(0.,uScroll*a.z*.35);
big=smoothstep(.86,1.,a.z);
gl_PointSize=(1.6+a.z*2.2+big*20.)*uDpr;gl_Position=vec4(q,0.,1.);
float tw=.6+.4*sin(uT*(.6+a.w*1.7)+a.w*40.);
c=mix(vec3(1.,.84,.64),vec3(.74,.88,1.),fract(a.w*7.3))*tw*(.35+.65*a.z);}`;
  const STARF = `
precision mediump float;varying vec3 c;varying float big;
void main(){vec2 d=gl_PointCoord-.5;float L=dot(d,d);
float s=exp(-L*22.)*(1.-smoothstep(.16,.25,L));
float f=exp(-L*620.)+exp(-L*46.)*.16+.42*(exp(-abs(d.x)*13.)*exp(-abs(d.y)*150.)+exp(-abs(d.y)*13.)*exp(-abs(d.x)*150.));
f*=1.-smoothstep(.13,.25,L);
gl_FragColor=vec4(c*mix(s,f,step(.001,big)),0.);}`;

  // Asteroidengürtel. a = Winkel, Radius, Höhe, Zufall
  const BELTV = `
attribute vec4 a;uniform float uT,uTurn,uTilt,uCam,uGrow,uRes;varying vec3 c;
void main(){
float w=a.x+uT*.05*(.8+a.w*.4)+uTurn*.85,R=a.y*uGrow;
vec2 g=vec2(cos(w),sin(w))*R;float k=uCam/(uCam-g.y);
gl_Position=vec4(g.x*k,(-g.y*uTilt+a.z)*k,0.,1.);
gl_PointSize=max(1.2,uRes*(.0022+.0062*a.w*a.w*a.w)*k*k);
float lit=.42+.58*smoothstep(.7,-.5,g.y);
c=mix(vec3(.62,.50,.36),vec3(1.,.87,.64),fract(a.w*9.7))*lit*(.35+.5*fract(a.w*5.1))*uGrow;}`;
  const BELTF = `
precision mediump float;varying vec3 c;
void main(){vec2 d=gl_PointCoord-.5;float L=dot(d,d);float a=1.-smoothstep(.12,.25,L);
gl_FragColor=vec4(c*(1.-.7*smoothstep(-.3,.4,d.y))*a,a*.9);}`;

  const NOISE = `
precision highp float;varying vec2 p;
float h3(vec3 q){q=fract(q*.3183099+vec3(.1,.17,.13));q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 x){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(x);x=x*2.03+vec3(7.1,3.7,5.3);a*=.5;}return s;}
float h2(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
`;

  // Nebel, Staub und Sternfeld: wird nur einmal pro Größe berechnet.
  const SKY = NOISE + `
uniform float uRes;varying vec2 uv;
vec3 stars(vec2 q,float cells,float dens,float size){
vec2 g=q*cells,i=floor(g),f=fract(g)-.5;float r=h2(i+cells);
if(r>dens)return vec3(0);
vec2 o=vec2(h2(i+3.1),h2(i+7.7))-.5;float d=length(f-o*.7)/cells*uRes*.5;
float b=pow(h2(i+11.3),4.)*.95+.12;float t=h2(i+19.);
vec3 c=mix(vec3(1.,.8,.6),vec3(.7,.84,1.),t);
return c*b*exp(-d*d/(size*size));}
void main(){
vec2 q=p;vec3 s=vec3(q*1.7,2.3);
vec3 w=vec3(fbm(s+1.7),fbm(s+9.2),fbm(s+4.4));
float a=fbm(s*1.15+w*1.9);
float b=fbm(s*1.9+w.zxy*2.4+5.);
float band=exp(-pow(dot(q,normalize(vec2(-.45,1.)))+.08+(w.x-.5)*.55,2.)*5.);
float dust=smoothstep(.42,.72,fbm(s*3.1+w*2.8+12.));
vec3 c=vec3(.008,.017,.024);
c+=vec3(.04,.36,.33)*smoothstep(.40,.78,a)*.85;
c+=vec3(.10,.16,.46)*smoothstep(.42,.78,b)*.62;
c+=vec3(.50,.30,.11)*band*smoothstep(.36,.74,a)*.72;
c+=vec3(.34,.12,.22)*band*smoothstep(.44,.76,b)*.34;
c*=1.-dust*.68*(.35+band*.65);
float k=uRes/1200.;
float vis=1.-dust*.6;
c+=stars(q,46.,.42,.75*max(k,.8))*.75*vis;
c+=stars(q+3.3,88.,.35+band*.45,.62*max(k,.8))*.6*vis;
c+=stars(q+8.1,15.,.30,1.25*max(k,.8))*1.05;
gl_FragColor=vec4(pow(c,vec3(.92)),1.);}`;

  // Himmel + Sonnenschein + Sternschnuppe: ganze Fläche, bewusst billig
  const SCENE = `
precision highp float;varying vec2 p,uv;uniform sampler2D uSky;uniform float uRes,uZoom;uniform vec2 uPar;uniform vec4 uMet;
void main(){
float px=2./uRes,r=length(p);
vec3 c=texture2D(uSky,(uv-.5)*uZoom+.5+uPar*.010).rgb;
c+=vec3(1.,.74,.36)*(exp(-r*4.6)*.55+exp(-r*1.7)*.13);
if(uMet.w>0.){vec2 d=vec2(-.8645,-.5026);vec2 v=p-uMet.xy;float al=-dot(v,d),ac=abs(dot(v,vec2(-d.y,d.x)));
if(al>0.&&ac<px*8.)c+=vec3(.9,.96,1.)*exp(-al*5.5)*exp(-ac*ac/(px*px*2.2))*uMet.w;}
gl_FragColor=vec4(c,1.);}`;

  // Bahnen + Kompassrose, nur im Ausschnitt um das System
  const ORBITS = `
precision highp float;varying vec2 p;
uniform float uRes,uT,uTilt,uCam,uDial;uniform vec3 uOut,uIn;uniform float uAO[4],uAI[3];
// Bildpunkt -> Punkt auf der Bahnebene
vec2 plane(vec2 q){float z=q.y*uCam/(q.y-uTilt*uCam);float s=(uCam-z)/uCam;return vec2(q.x*s,z);}
float tail(float a,float b,float dir){float d=mod((b-a)*dir,6.2831853);return exp(-d*2.1);}
void main(){
float px=2./uRes;if(p.y>uTilt*uCam*.8)discard;
vec2 w=plane(p);float R=length(w);
float gr=length(plane(p+vec2(0.,px))-w)+length(plane(p+vec2(px,0.))-w);gr=max(gr*.55,1e-4);
float eo=abs(R-uOut.x)/gr,ei=abs(R-uIn.x)/gr;
bool dl=R>uDial-3.*gr&&R<uDial+.045+3.*gr;
if(eo>3.&&ei>3.&&!dl)discard;
float A=atan(w.y,w.x),dep=.55+.45*smoothstep(-.6,.6,w.y);vec3 c=vec3(0);
if(eo<=3.){float to=0.;for(int i=0;i<4;i++)to=max(to,tail(A,uAO[i],1.));c+=vec3(.66,.86,.76)*exp(-eo*eo)*dep*(.16+to*.75);}
if(ei<=3.){float ti=0.;for(int i=0;i<3;i++)ti=max(ti,tail(A,uAI[i],-1.));c+=vec3(.98,.82,.52)*exp(-ei*ei)*dep*(.14+ti*.62);}
if(dl){float D=uDial,an=A+uT*.02;
float st=6.2831853/96.,ta=abs(mod(an+st*.5,st)-st*.5)*R;
float mj=6.2831853/8.,tm=abs(mod(an+mj*.5,mj)-mj*.5)*R;
float g=exp(-pow((R-D)/gr,2.))*.5;
g+=exp(-pow(ta/gr,2.))*smoothstep(D-gr,D,R)*(1.-smoothstep(D+.022,D+.022+gr,R))*.55;
g+=exp(-pow(tm/(gr*1.5),2.))*smoothstep(D-gr,D,R)*(1.-smoothstep(D+.045,D+.045+gr,R));
c+=vec3(.95,.82,.50)*g*dep*.42;}
gl_FragColor=vec4(c,0.);}`;

  const SUN = NOISE + `
uniform sampler2D uLogo;uniform float uR,uT,uRes;
void main(){
float r=length(p)/uR,px=2./uRes/uR;vec2 d=p/max(length(p),1e-4);
float n=fbm(vec3(d*2.1,uT*.10+r*.55)),m=fbm(vec3(d*5.5,uT*.16-r*1.4));
float o=max(r-1.,0.);
float cor=exp(-o*(5.6-n*4.2))*(.55+.75*m)+exp(-o*13.)*.65;
cor*=1.-smoothstep(1.2,2.05,r);
vec3 cc=mix(vec3(1.,.55,.18),vec3(1.,.90,.64),exp(-o*5.))*cor;
float a=1.-smoothstep(1.-px,1.+px,r);
vec2 uv=p/uR*.5+.5;uv.y=1.-uv.y;
vec4 t=texture2D(uLogo,uv);
float z=sqrt(max(0.,1.-r*r));
vec3 base=mix(vec3(1.,.86,.55),vec3(1.,.985,.93),pow(z,.6));
base*=.965+.06*fbm(vec3(p/uR*4.,uT*.06));
vec3 s=mix(base,t.rgb*mix(vec3(1.,.88,.62),vec3(1.),smoothstep(0.,.55,z)),t.a);
s+=vec3(1.,.78,.4)*pow(1.-z,3.)*.28;
float ca=clamp(max(cc.r,cc.g)*.55,0.,1.)*(1.-a);
gl_FragColor=vec4(min(s,1.)*a+cc*(1.-a),max(a,ca*.6));}`;

  const PLANET = NOISE + `
uniform float uR,uT,uRes,uSpin,uAxis,uHot,uDim;uniform vec3 uL,uTint;
vec3 rotY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 rotZ(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 rotX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 toLocal(vec3 v){return rotX(rotZ(v,-uAxis),-.38);}
float ringD(float r){if(r<1.32||r>2.18)return 0.;
float d=.55+.45*n3(vec3(r*26.,1.,1.));d*=.72+.28*sin(r*46.);
d*=smoothstep(1.32,1.42,r)*(1.-smoothstep(2.06,2.18,r));
d*=1.-.88*smoothstep(.035,.012,abs(r-1.82));return clamp(d,0.,1.);}
void main(){
vec2 q=p/uR;float r=length(q),px=2./uRes/uR;
float a=1.-smoothstep(1.-px*1.2,1.+px*.3,r);
vec3 L=normalize(uL);vec3 col=vec3(0);vec3 atm=vec3(.5);float atmK=.5;
if(a>0.){
vec3 N=vec3(q,sqrt(max(0.,1.-r*r)));vec3 l=toLocal(N),s=rotY(l,uSpin);
float dl=dot(N,L),df=smoothstep(-.12,.95,dl),spec=0.,emi=0.;vec3 V=vec3(0,0,1),H=normalize(L+V);
float sp=pow(max(dot(N,H),0.),48.);

#if TYPE==0
// Ozeanwelt mit Wirbeln
vec3 w=s*vec3(1.5,3.2,1.5);float n=fbm(w+fbm(w*1.4+uT*.015)*1.9);
float m=fbm(s*vec3(3.,8.,3.)+n*2.2);
col=mix(vec3(.02,.09,.27),vec3(.10,.36,.62),smoothstep(.25,.62,n));
col=mix(col,vec3(.42,.74,.90),smoothstep(.50,.74,m)*.65);
float st=length((s-normalize(vec3(.55,-.28,.75)))*vec3(1.,1.9,1.));
col=mix(col,vec3(.02,.05,.17),smoothstep(.34,.12,st)*.8);
col+=smoothstep(.60,.78,fbm(s*vec3(4.,13.,4.)+7.))*.35;
spec=.22;atm=vec3(.30,.62,1.);atmK=.95;
#elif TYPE==1
// Ringplanet
float t=fbm(s*vec3(2.,3.,2.))*.16;float b=s.y+t*.6;
float k=n3(vec3(b*9.,2.,2.))*.6+n3(vec3(b*23.,5.,1.))*.4;
col=mix(vec3(.58,.38,.17),vec3(.97,.83,.55),smoothstep(.2,.75,k));
col=mix(col,vec3(.76,.54,.29),smoothstep(.5,.95,abs(s.y))*.6);
col*=.9+.2*fbm(s*vec3(5.,22.,5.));
vec3 ll=toLocal(L);if(abs(ll.y)>.02){float k2=-l.y/ll.y;if(k2>0.){vec3 h=l+ll*k2;df*=1.-.62*ringD(length(h.xz));}}
atm=vec3(1.,.82,.48);atmK=.4;
#elif TYPE==2
// Vulkanwelt
float n=fbm(s*2.3+fbm(s*3.1)*1.3);float e=.035;
float b0=fbm(s*5.),bx=fbm((s+vec3(e,0,0))*5.),by=fbm((s+vec3(0,e,0))*5.);
df*=clamp(1.+((bx-b0)*L.x+(by-b0)*L.y)*-7.,.35,1.5);
col=mix(vec3(.23,.07,.045),vec3(.74,.31,.18),smoothstep(.28,.66,n));
col=mix(col,vec3(.90,.56,.36),smoothstep(.62,.8,b0)*.7);
float cr=1.-abs(2.*fbm(s*3.4+4.)-.98)*7.;emi=smoothstep(.45,1.,cr)*smoothstep(.62,.36,n);
emi*=.75+.25*sin(uT*1.1+n*22.);
atm=vec3(1.,.40,.20);atmK=.6;
#elif TYPE==3
// Erde
float n=fbm(s*1.75+3.1+fbm(s*3.6)*.55);float land=smoothstep(.50,.525,n);float e=.03;
float b0=fbm(s*7.),bx=fbm((s+vec3(e,0,0))*7.),by=fbm((s+vec3(0,e,0))*7.);
vec3 sea=mix(vec3(.01,.08,.17),vec3(.03,.33,.38),smoothstep(.36,.51,n));
vec3 gnd=mix(vec3(.07,.27,.11),vec3(.30,.44,.17),smoothstep(.35,.62,b0));
gnd=mix(gnd,vec3(.56,.47,.28),smoothstep(.60,.70,n));
gnd*=clamp(1.-((bx-b0)*L.x+(by-b0)*L.y)*5.,.5,1.4);
col=mix(sea,gnd,land);
col=mix(col,vec3(.93,.97,1.),smoothstep(.80,.88,abs(s.y)+(b0-.5)*.28));
vec3 cs=rotY(l,uSpin*1.25);float cl=smoothstep(.50,.72,fbm(cs*vec3(2.5,4.,2.5)+fbm(cs*3.5+uT*.012)*1.7));
col=mix(col,vec3(1.),cl*.88);spec=(1.-land)*(1.-cl)*.75;
emi=0.;atm=vec3(.40,.80,1.);atmK=1.;
#elif TYPE==4
// Eismond mit Kratern
float n=fbm(s*3.+uTint*4.);float cr=0.;
for(int i=0;i<7;i++){float f=float(i)+uTint.x*20.;vec3 c0=normalize(vec3(h2(vec2(f,1.)),h2(vec2(f,2.)),h2(vec2(f,3.)))-.5);
float R=.13+.24*h2(vec2(f,5.));float d=length(s-c0)/R;cr+=smoothstep(1.2,1.,d)*smoothstep(.8,1.,d)*.55-smoothstep(1.,.55,d)*.28;}
col=mix(uTint*.42,mix(uTint,vec3(1.),.62),smoothstep(.28,.7,n))*(1.+cr*.8);
atm=uTint;atmK=.35;spec=.12;
#else
// Gasmond
float t=fbm(s*3.+uT*.02);float k=fbm(vec3(1.,s.y*7.+t*2.4,1.));
col=mix(uTint*.38,mix(uTint,vec3(1.,.86,.95),.6),smoothstep(.25,.72,k));atm=uTint;atmK=.75;
#endif
float fr=pow(1.-N.z,3.);
col=col*(vec3(1.,.95,.86)*df*1.30+vec3(.10,.13,.17)*(.55+.45*N.z))+sp*spec*vec3(1.,.93,.8);

#if TYPE==2
col+=vec3(1.,.42,.10)*emi*1.05;
#endif
col+=atm*fr*atmK*(.14+.95*smoothstep(-.35,.6,dl));
col*=1.+uHot*.16;}
vec4 o=vec4(col*a,a);
// Atmosphäre außen
float ex=max(r-1.,0.);vec3 dN=vec3(q/max(r,1e-4),0.);
float side=.22+.78*smoothstep(-.45,.75,dot(dN,L));
#if TYPE==0
vec3 at=vec3(.30,.62,1.);
#elif TYPE==1
vec3 at=vec3(1.,.82,.48);
#elif TYPE==2
vec3 at=vec3(1.,.42,.22);
#elif TYPE==3
vec3 at=vec3(.40,.80,1.);
#else
vec3 at=uTint;
#endif
float g=(exp(-ex*17.)*.55+exp(-ex*5.)*.13*(1.+uHot*2.2))*side*(1.-a)*(1.-smoothstep(1.7,2.3,r));

#if TYPE==1
g*=.35;
#endif
o.rgb+=at*g;o.a=max(o.a,g*.35);
// Ringe
#if TYPE==1
{
vec3 nr=rotZ(rotX(vec3(0,1,0),.38),uAxis);
float z=-(nr.x*q.x+nr.y*q.y)/nr.z;vec3 h=vec3(q,z);float R=length(h);float d=ringD(R);
if(d>0.&&(z>0.||r>1.)){
float along=dot(h,L);float perp=length(h-L*along);
float shd=along<0.?smoothstep(.93,1.06,perp):1.;
vec3 rc=mix(vec3(.62,.47,.29),vec3(1.,.91,.71),n3(vec3(R*15.,3.,3.)))*(.16+.98*shd);
float ra=d*.88;if(z<=0.)ra*=1.-a;
o=vec4(rc*ra+o.rgb*(1.-ra),ra+o.a*(1.-ra));}}
#endif
o.rgb*=uDim;gl_FragColor=o;}`;

  // ---------- WebGL-Helfer ----------
  // Übersetzung nur anstoßen; der Status wird erst abgefragt, wenn der Treiber fertig ist.
  function program(gl, frag, vert = VERT) {
    const pr = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, 'precision highp float;' + vert], [gl.FRAGMENT_SHADER, frag]].map(([type, src]) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(pr, sh);
      return sh;
    });
    gl.bindAttribLocation(pr, 0, 'a');
    gl.linkProgram(pr);
    const loc = {};
    return {
      done: (ext) => !ext || gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR),
      check: () => {
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) {
          throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(pr) || 'Link');
        }
      },
      use: () => gl.useProgram(pr),
      u: (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n))),
    };
  }

  function texture(gl) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }

  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function start(root) {
    const host = root.closest('.cosmos-hero');
    if (!host) return null;
    const canvas = document.createElement('canvas');
    canvas.className = 'cosmos-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return null;

    let P, jobs = [], quad, starBuf, beltBuf, sky, skyFbo, logoTex;
    const logo = root.querySelector('.hero-logo');

    const uploadLogo = () => {
      if (!logo || !logo.naturalWidth || gl.isContextLost()) return;
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(logo, 0, 0, 512, 512);
      gl.bindTexture(gl.TEXTURE_2D, logoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    };

    const setup = () => {
      P = { planets: [] };
      jobs = [
        () => { P.sky = program(gl, SKY, FULL); }, () => { P.scene = program(gl, SCENE, FULL); }, () => { P.orbits = program(gl, ORBITS); }, () => { P.sun = program(gl, SUN); },
        () => { P.stars = program(gl, STARF, STARV); P.belt = program(gl, BELTF, BELTV); },
        ...[0, 1, 2, 3, 4, 5].map((n) => () => { P.planets[n] = program(gl, '#define TYPE ' + n + '\n' + PLANET); }),
      ];
      const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
      const rnd = Math.random;
      starBuf = buffer(Array.from({ length: STARS }, () => [rnd(), rnd(), rnd(), rnd()]).flat());
      beltBuf = buffer(Array.from({ length: BELT.count }, () => {
        const off = (rnd() + rnd() + rnd()) / 1.5 - 1;
        return [rnd() * 6.2832, BELT.r + off * BELT.width, (rnd() - 0.5) * 0.022, rnd()];
      }).flat());
      quad = buffer([-1, -1, 1, -1, -1, 1, 1, 1]);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      sky = texture(gl);
      skyFbo = gl.createFramebuffer();
      logoTex = texture(gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      uploadLogo();
    };
    const off = new AbortController();
    let ready = false, poll = 0, teardown = () => {};
    const programs = () => [P.sky, P.scene, P.orbits, P.sun, P.stars, P.belt, ...P.planets];
    // Wartet, ohne die Seite zu blockieren
    const whenReady = (fn) => {
      const ext = gl.getExtension('KHR_parallel_shader_compile');
      const step = () => {
        if (off.signal.aborted || gl.isContextLost()) return;
        if (jobs.length) { jobs.shift()(); poll = setTimeout(step, 16); return; }   // ein Shader pro Häppchen
        if (!programs().every((p) => p.done(ext))) { poll = setTimeout(step, 40); return; }
        try { programs().forEach((p) => p.check()); ready = true; fn(); } catch (err) {
          console.warn('callidus Weltall: WebGL nicht nutzbar', err);
          canvas.remove();
          root.classList.remove('is-cosmos');
          host.classList.remove('has-cosmos');
        }
      };
      poll = setTimeout(step, 60);
    };
    host.prepend(canvas);
    root.classList.add('is-cosmos');
    host.classList.add('has-cosmos');
    setup();
    whenReady(run);

    function run() {
    uploadLogo();   // Bild kann während der Shader-Übersetzung fertig geworden sein
    const on = (el, type, fn, opt) => el.addEventListener(type, fn, Object.assign({ signal: off.signal }, opt));

    // Beschriftung aus der Kugel lösen (dieselben Elemente, nur neu gruppiert)
    const bodies = [], widths = [];
    const collect = (sel, defs, orbit) => root.querySelectorAll(sel).forEach((link, i, all) => {
      const text = document.createElement('span');
      text.className = 'cosmos-text';
      link.querySelectorAll(':scope > span:not(.compass-dot), :scope > small').forEach((n) => text.appendChild(n));
      link.appendChild(text);
      const width = () => { b.tw = text.offsetWidth; };
      widths.push(width);
      link.draggable = false;
      const b = { link, anchor: link.parentElement, def: defs[i % defs.length], orbit, phase: (i / all.length) * Math.PI * 2, hot: 0, over: false };
      on(link, 'pointerenter', (e) => { if (e.pointerType === 'mouse') b.over = true; });
      on(link, 'pointerleave', () => { b.over = false; });
      on(link, 'focus', () => { b.over = link.matches(':focus-visible'); wake(); });
      on(link, 'blur', () => { b.over = false; wake(); });
      bodies.push(b);
    });
    collect('.compass-label', THEMES, OUTER);
    collect('.compass-app', APPS, INNER);
    const outer = bodies.filter((b) => b.orbit === OUTER);
    const inner = bodies.filter((b) => b.orbit === INNER);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let size = 0, res = 0, W = 0, H = 0, S = 1, cx = 0, cy = 0, dq = 1, tilt = TILT.wide, scroll = 0, intro = reduced.matches ? 1 : 0, grow = 1, paused = false, bakeTimer = 0;
    let quality = 1, raf = 0, last = 0, visible = true;
    let t = 40, turn = 0.35, vel = 0, flow = 1, dragging = false, moved = 0, lastX = 0, lastMove = 0;
    let par = [0, 0], parTo = [0, 0], slow = 0, frames = 0;

    let baked = '';
    const bakeSky = () => {
      const k = Math.min(window.devicePixelRatio || 1, 2, 2048 / Math.max(W, H));
      const w = Math.round(W * k), h = Math.round(H * k), unit = Math.min(w, h);
      gl.bindTexture(gl.TEXTURE_2D, sky);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, skyFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sky, 0);
      gl.viewport(0, 0, w, h);
      P.sky.use();
      gl.uniform2f(P.sky.u('uHalf'), w / unit, h / unit);
      gl.uniform2f(P.sky.u('uOff'), 0, 0);
      gl.uniform1f(P.sky.u('uRes'), unit);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const resize = () => {
      W = host.clientWidth; H = host.clientHeight; size = root.clientWidth;
      if (!W || !H || !size) return;
      const hb = host.getBoundingClientRect(), rb = root.getBoundingClientRect();
      S = size / 2;
      cx = rb.left - hb.left + rb.width / 2;
      cy = rb.top - hb.top + rb.height / 2;
      widths.forEach((fn) => fn());
      dq = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))) * quality;
      const w = Math.round(W * dq), h = Math.round(H * dq);
      res = size * dq;
      if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
      if (baked === W + 'x' + H) return;
      // Beim Ziehen am Fensterrand erst danach neu berechnen, bis dahin wird der Himmel gestreckt
      clearTimeout(bakeTimer);
      const first = !baked;
      baked = W + 'x' + H;
      if (first) bakeSky(); else bakeTimer = setTimeout(() => { if (ready) { bakeSky(); draw(); } }, 180);
    };

    const draw = () => {
      if (!ready || !res || gl.isContextLost()) return;
      const e = 1 - Math.pow(1 - intro, 4), wind = turn - (1 - e) * 2.4;
      grow = e;
      tilt = (W > 820 ? TILT.wide : TILT.narrow) + scroll * 0.34 + par[1] * 0.035;
      for (const b of bodies) {
        const a = b.phase + (t * b.orbit.speed) + wind * (b.orbit === OUTER ? 1 : 0.75);
        b.a = a;
        b.x = Math.cos(a) * b.orbit.r * e;
        b.z = Math.sin(a) * b.orbit.r * e;              // positiv = zum Betrachter
        b.k = CAM / (CAM - b.z);
        b.sx = b.x * b.k;
        b.sy = -b.z * tilt * b.k;
        b.R = b.def.size * (b.k * b.k) * (1 + b.hot * 0.1) * (0.15 + 0.85 * e);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);

      let q = P.scene;
      q.use();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sky);
      gl.uniform1i(q.u('uSky'), 0);
      gl.uniform2f(q.u('uHalf'), W / size, H / size);
      gl.uniform2f(q.u('uOff'), (cx - W / 2) / S, (H / 2 - cy) / S);
      gl.uniform1f(q.u('uZoom'), 0.9 - (1 - e) * 0.12 - scroll * 0.08);
      gl.uniform1f(q.u('uRes'), res);
      gl.uniform2f(q.u('uPar'), par[0], par[1]);
      // Sternschnuppe alle sieben Sekunden, irgendwo über die obere Hälfte
      const mt = t % 7, mi = Math.floor(t / 7), mr = (n) => { const v = Math.sin(mi * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); };
      const mk = mt / 1.3;
      gl.uniform4f(q.u('uMet'), (W * (0.35 + mr(1) * 0.65) - cx) / S - mk * 1.1, (cy - H * mr(2) * 0.35) / S - mk * 0.64, 0, mt < 1.3 && !reduced.matches ? Math.sin(Math.PI * mk) : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      q = P.stars;
      q.use();
      gl.uniform1f(q.u('uT'), t);
      gl.uniform1f(q.u('uDpr'), dq);
      gl.uniform1f(q.u('uScroll'), scroll);
      gl.uniform2f(q.u('uPar'), par[0], par[1]);
      gl.drawArrays(gl.POINTS, 0, STARS);

      // Ab hier: quadratischer Ausschnitt um die Sonne
      gl.viewport(Math.round((cx - S) * dq), Math.round((H - cy - S) * dq), Math.round(res), Math.round(res));
      const ang = (list, n) => new Float32Array(Array.from({ length: n }, (_, i) => (list[i % list.length] || { a: 0 }).a));
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      q = P.orbits;
      q.use();
      gl.uniform2f(q.u('uPos'), 0, 0);
      gl.uniform1f(q.u('uExt'), 1);
      gl.uniform1f(q.u('uRes'), res);
      gl.uniform1f(q.u('uT'), t);
      gl.uniform1f(q.u('uTilt'), tilt);
      gl.uniform1f(q.u('uCam'), CAM);
      gl.uniform1f(q.u('uDial'), 0.79 * e);
      gl.uniform3f(q.u('uOut'), OUTER.r * e, 0, 0);
      gl.uniform3f(q.u('uIn'), INNER.r * e, 0, 0);
      gl.uniform1fv(q.u('uAO[0]'), ang(outer, 4));
      gl.uniform1fv(q.u('uAI[0]'), ang(inner, 3));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindBuffer(gl.ARRAY_BUFFER, beltBuf);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      q = P.belt;
      q.use();
      gl.uniform1f(q.u('uT'), t);
      gl.uniform1f(q.u('uTurn'), wind);
      gl.uniform1f(q.u('uTilt'), tilt);
      gl.uniform1f(q.u('uCam'), CAM);
      gl.uniform1f(q.u('uGrow'), e);
      gl.uniform1f(q.u('uRes'), res);
      gl.drawArrays(gl.POINTS, 0, BELT.count);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const drawSun = () => {
        const s = P.sun;
        s.use();
        gl.bindTexture(gl.TEXTURE_2D, logoTex);
        gl.uniform1i(s.u('uLogo'), 0);
        gl.uniform2f(s.u('uPos'), 0, 0);
        gl.uniform1f(s.u('uExt'), SUN_R * 2.1);
        gl.uniform1f(s.u('uR'), SUN_R);
        gl.uniform1f(s.u('uT'), t);
        gl.uniform1f(s.u('uRes'), res);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      const drawBody = (b) => {
        const d = b.def, s = P.planets[d.type], tint = d.tint || [1, 1, 1];
        s.use();
        gl.uniform2f(s.u('uPos'), b.sx, b.sy);
        gl.uniform1f(s.u('uExt'), b.R * 2.35);
        gl.uniform1f(s.u('uR'), b.R);
        gl.uniform1f(s.u('uT'), t);
        gl.uniform1f(s.u('uRes'), res);
        gl.uniform1f(s.u('uSpin'), t * d.spin + b.phase);
        gl.uniform1f(s.u('uAxis'), d.axis);
        gl.uniform1f(s.u('uHot'), b.hot);
        gl.uniform1f(s.u('uDim'), 0.8 + 0.2 * smooth(-0.7, 0.2, b.z));
        // Licht kommt vom Logo, leicht zum Betrachter versetzt, damit vorne nichts absäuft
        gl.uniform3f(s.u('uL'), -b.sx, -b.sy + 0.16, 0.62 - b.z * 0.55);
        gl.uniform3f(s.u('uTint'), tint[0], tint[1], tint[2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      const order = bodies.slice().sort((a, b) => a.z - b.z);
      let sun = false;
      order.forEach((b, i) => {
        if (!sun && b.z >= 0) { drawSun(); sun = true; }
        drawBody(b);
        const half = size / 2, st = b.anchor.style, rel = b.z / b.orbit.r;
        st.transform = 'translate(' + (b.sx * half).toFixed(2) + 'px,' + (-b.sy * half).toFixed(2) + 'px)';
        st.zIndex = String(i + 1);
        b.link.style.setProperty('--r', Math.max(b.R * half, 14).toFixed(2) + 'px');
        // Beschriftung wechselt an den Bahnenden unsichtbar von unten nach oben
        let label = smooth(0.03, 0.16, Math.abs(rel)) * (rel < 0 ? 0.82 : 1);
        if (b.orbit === INNER) {   // Mond-Text weicht, wenn ein Planet oder dessen Text dort steht
          const ly = b.sy + (rel < 0 ? 1 : -1) * (b.R + 0.08);
          for (const o of outer) {
            const oy = o.sy + (o.z < 0 ? 1 : -1) * (o.R + 0.09);
            label *= smooth(o.R + 0.03, o.R + 0.12, Math.hypot((o.sx - b.sx) * 0.8, o.sy - ly));
            label *= smooth(0.8, 1.15, Math.hypot((o.sx - b.sx) / 0.32, (oy - ly) / 0.15));
          }
        }
        // Beschriftung nicht über den Bildschirmrand laufen lassen
        const room = Math.max(0, (Math.min(cx, W - cx) - 10 - (b.tw || 0) / 2) / S);
        const lx = Math.max(-room, Math.min(room, b.sx)) - b.sx;
        b.link.style.setProperty('--lx', (lx * half).toFixed(1) + 'px');
        b.link.style.setProperty('--label', label.toFixed(3));
        b.link.classList.toggle('is-back', rel < 0);
      });
      if (!sun) drawSun();
    };

    const tick = (now) => {
      raf = 0;
      const raw = last ? (now - last) / 1000 : 0.016;
      const dt = Math.min(raw, 0.05);
      last = now;
      const still = reduced.matches || paused;
      if (intro < 1) intro = reduced.matches ? 1 : Math.min(1, intro + dt / INTRO);
      const held = dragging || bodies.some((b) => b.over);
      flow += ((held || still ? 0 : 1) - flow) * Math.min(1, dt * 5);
      if (!still) t += dt * flow;
      if (!dragging) { turn += vel * dt; vel *= Math.exp(-dt * 2.2); if (Math.abs(vel) < 0.002) vel = 0; }
      let busy = !still || dragging || vel !== 0 || intro < 1;
      for (const b of bodies) {
        const to = b.over ? 1 : 0;
        b.hot += (to - b.hot) * Math.min(1, dt * 9);
        if (Math.abs(to - b.hot) > 0.01) busy = true;
      }
      par = par.map((v, i) => v + (parTo[i] - v) * Math.min(1, dt * 3));
      // Schwache Geräte: Auflösung einmalig stufenweise senken
      if (!still && intro >= 1 && raw < 0.5 && ++frames > 40) {
        slow += raw > 0.03 ? 1 : -0.5;
        slow = Math.max(0, slow);
        if (slow > 40 && quality > 0.6) { quality -= 0.2; slow = 0; frames = 0; resize(); }
      }
      draw();
      host.classList.add('is-ready');
      if (busy && visible && !document.hidden) raf = requestAnimationFrame(tick); else last = 0;
    };
    function wake() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); }

    // ---------- Bedienung ----------
    // Das bisherige Dreh-Skript würde die Ebene zusätzlich flach mitdrehen.
    ['mousedown', 'touchstart'].forEach((type) => on(root.parentElement || root, type, (e) => { if (root.contains(e.target)) e.stopPropagation(); }, { capture: true, passive: true }));
    on(root, 'dragstart', (e) => e.preventDefault());
    on(root, 'pointerdown', (e) => {
      if (e.button) return;
      dragging = true; moved = 0; vel = 0; lastX = e.clientX; lastMove = e.timeStamp;
      wake();
    });
    on(window, 'pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dt = Math.max(1, e.timeStamp - lastMove) / 1000;
      const box = root.getBoundingClientRect();
      const dir = e.clientY < box.top + box.height / 2 ? 1 : -1;   // hintere Hälfte läuft gegenläufig
      const d = dir * dx / (size * 0.4);
      lastX = e.clientX; lastMove = e.timeStamp;
      moved += Math.abs(dx);
      if (moved > 5) root.classList.add('is-dragging');
      turn += d;
      vel = Math.max(-5, Math.min(5, vel * 0.6 + (d / dt) * 0.4));
      wake();
    });
    const release = (e) => {
      if (!dragging) return;
      dragging = false;
      if (e.timeStamp - lastMove > 90) vel = 0;
      root.classList.remove('is-dragging');
      wake();
    };
    on(window, 'pointerup', release);
    on(window, 'pointercancel', release);
    on(root, 'click', (e) => { if (moved > 5) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, { capture: true });
    on(host, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduced.matches) return;
      const b = host.getBoundingClientRect();
      parTo = [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2];
    });
    on(host, 'pointerleave', () => { parTo = [0, 0]; });
    // Beim Scrollen kippt die Kamera nach oben über das System
    const onScroll = () => { scroll = reduced.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / (H || 1))); wake(); };
    on(window, 'scroll', onScroll, { passive: true });
    onScroll();
    const btn = host.querySelector('[data-cosmos-pause]');
    if (btn) {
      if (!reduced.matches) btn.hidden = false;
      on(btn, 'click', () => {
        paused = !paused;
        btn.classList.toggle('is-paused', paused);
        btn.setAttribute('aria-label', paused ? btn.dataset.play : btn.dataset.pause);
        wake();
      });
    }
    on(document, 'visibilitychange', wake);
    on(reduced, 'change', wake);
    on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); ready = false; });
    on(canvas, 'webglcontextrestored', () => { setup(); whenReady(() => { baked = ''; resize(); wake(); }); });
    if (logo && !logo.complete) on(logo, 'load', () => { uploadLogo(); wake(); });

    const ro = new ResizeObserver(() => { resize(); draw(); wake(); });
    ro.observe(root);
    ro.observe(host);
    const io = new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' });
    io.observe(host);
    resize();
    wake();

    teardown = () => { ro.disconnect(); io.disconnect(); clearTimeout(bakeTimer); cancelAnimationFrame(raf); };
    }

    return () => { off.abort(); clearTimeout(poll); teardown(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  }

  let current = null, stop = null;
  const boot = () => {
    const root = document.querySelector('.hero-compass');
    if (root === current) return;
    if (stop) stop();
    current = root; stop = null;
    if (!root) return;
    if (!document.getElementById('callidus-cosmos-css')) {
      const st = document.createElement('style');
      st.id = 'callidus-cosmos-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    stop = start(root);
  };
  window.callidusCosmos = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  document.addEventListener('astro:page-load', boot);
})();
