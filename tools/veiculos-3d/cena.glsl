#version 300 es
precision highp float; precision highp int;
uniform vec2 uR; uniform float uTopo; uniform float uGordo; uniform vec4 uCam; /* centro xyz, meia-altura */ out vec4 O;
// ---- formas ----
float cx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
float cap2(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return (length(pa-ba*h)-mix(r1,r2,h))*.9;}
float cil(vec2 a,float z,float r,float h,float k){vec2 d=abs(vec2(length(a),z))-vec2(r,h)+k;return min(max(d.x,d.y),0.)+length(max(d,0.))-k;}
float cilZ(vec3 p,float r,float h,float k){return cil(p.xy,p.z,r,h,k);}
float cilX(vec3 p,float r,float h,float k){return cil(p.yz,p.x,r,h,k);}
float cilY(vec3 p,float r,float h,float k){return cil(p.xz,p.y,r,h,k);}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float eli(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float su(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ss(float a,float b,float k){return -su(-a,b,k);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float pol(vec2 p,vec2 v[8]){float d=dot(p-v[0],p-v[0]),s=1.;for(int i=0,j=7;i<8;j=i,i++){vec2 e=v[j]-v[i],w=p-v[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s*=-1.;}return s*sqrt(d);}
float ext(vec2 a,float z,vec2 v[8],float h,float r){vec2 w=vec2(pol(a,v)+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
vec2 M; // distância, material
void u(float d,float m){if(d<M.x)M=vec2(d,m);}
// materiais: 0 roxo 1 branco 2 pneu 3 plástico escuro 4 vidro 5 âmbar 6 metal 7 farol 8 lanterna 9 papelão 10 roxo escuro
vec3 leq(vec3 p,float n){float a=atan(p.y,p.x),s=6.2831853/n;a=mod(a+s*.5,s)-s*.5;return vec3(length(p.xy)*vec2(cos(a),sin(a)),p.z);}
void rodaCarro(vec3 p,float R,float w){
  float t=cilZ(p,R,w,.09);t=max(t,-cilZ(p-vec3(0,0,w),R*.66,.06,.02));u(t,2.);
  float a=cilZ(p,R*.64,w-.045,.03);vec3 q=leq(p,5.);a=max(a,-cilZ(q-vec3(R*.4,0,w),R*.14,.12,.02));u(a,6.);
  u(cilZ(p-vec3(0,0,w-.03),R*.17,.05,.02),5.);
}
void rodaMoto(vec3 p,float R,float r,float n){
  u(tor(p,R-r,r),2.);u(tor(p,R-r*1.95,r*.42),5.);
  vec3 q=leq(p,n);u(cap(q,vec3(.05,0,0),vec3(R-r*1.9,0,0),r*.24),6.);
  u(cilZ(p,R*.17,r*.95,.02),6.);
}
void caixa(vec3 p,float s){
  u(cx(p,vec3(s,s*.86,s),.07*s*2.),5.);
  u(cx(p-vec3(0,s*.62,0),vec3(s*1.05,s*.28,s*1.05),.07*s*2.),5.);
  u(cx(p-vec3(0,s*.02,0),vec3(s*.24,s*.9+.012,s*1.05+.014),.03),11.);
  u(cx(p-vec3(s*1.0,-s*.12,0),vec3(.04,s*.2,s*.34),.03),1.);
}
//VEICULO
vec2 map(vec3 p){M=vec2(1e3,0.);if(uTopo>.5)p.z/=uGordo;cena(p);return M;}
vec3 nor(vec3 p){vec2 e=vec2(1,-1)*.0012;return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float som(vec3 o,vec3 d,float k){float r=1.,t=.03;for(int i=0;i<44;i++){float h=map(o+d*t).x;r=min(r,k*h/t);t+=clamp(h,.02,.18);if(r<.003||t>6.)break;}return smoothstep(0.,1.,clamp(r,0.,1.));}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<6;i++){float h=.02+.1*float(i);o+=(h-map(p+n*h).x)*s;s*=.72;}return clamp(1.-1.15*o,0.,1.);}
vec3 ceu(vec3 d){ // estúdio: teto claro, janela de luz e chão
  vec3 c=mix(vec3(.42,.38,.58),vec3(.95,.95,1.05),smoothstep(-.3,.9,d.y));
  c+=vec3(2.6)*smoothstep(.12,.0,abs(d.y-.72)-.16)*smoothstep(.1,0.,abs(d.x+.25)-.42)*step(0.,d.z+.4);
  c+=vec3(1.1,1.,1.3)*smoothstep(.1,0.,abs(d.x-.86)-.07)*smoothstep(.2,0.,abs(d.y-.2)-.4);
  return c;}
void mat(float m,out vec3 c,out float br,out float ref){br=60.;ref=.10;c=vec3(.165,.052,.86);
  if(m>.5)c=vec3(.93,.93,.97); if(m>1.5){c=vec3(.045,.042,.062);br=14.;ref=.02;} if(m>2.5){c=vec3(.085,.078,.12);br=30.;ref=.05;}
  if(m>3.5){c=vec3(.03,.03,.07);br=160.;ref=.34;} if(m>4.5){c=vec3(1.,.40,.012);br=50.;ref=.07;} if(m>5.5){c=vec3(.66,.67,.75);br=70.;ref=.26;}
  if(m>6.5){c=vec3(1.,.97,.86);br=120.;ref=.15;} if(m>7.5){c=vec3(.9,.03,.05);br=90.;ref=.12;} if(m>8.5){c=vec3(.80,.52,.27);br=8.;ref=.0;} if(m>9.5){c=vec3(.07,.02,.38);br=50.;ref=.08;} if(m>10.5){c=vec3(.165,.052,.86);br=60.;ref=.1;} if(uTopo>.5&&m<.5)c=vec3(.93,.93,.98);}
vec3 cor(vec3 p,vec3 rd,float m){
  vec3 n=nor(p),c;float br,rf;mat(m,c,br,rf);
  vec3 l=normalize(vec3(-.35,1.15,.85)),h=normalize(l-rd);float s=som(p+n*.012,l,9.),a=ao(p,n);
  float d=max(dot(n,l),0.),f=pow(1.-max(dot(n,-rd),0.),4.);
  vec3 amb=mix(vec3(.34,.30,.46),vec3(.72,.74,.88),n.y*.5+.5);
  vec3 r=c*(amb*a*.62+vec3(1.12,1.07,1.0)*d*s);
  r+=c*vec3(.5,.38,.85)*max(dot(n,normalize(vec3(1.,.15,.25))),0.)*.34*a;
  vec3 e=ceu(reflect(rd,n));r+=e*(rf+f*.42*(rf>.03?1.:.35))*mix(.35,1.,a)*(.45+.55*s);
  r+=vec3(1.)*pow(max(dot(n,h),0.),br)*s*(rf>.03?.55:.08);
  if(m>6.5&&m<8.5)r+=c*.38;
  return r;}
void main(){
  vec3 v=normalize(vec3(.62,.46,1.)),ri=normalize(cross(vec3(0,1,0),v)),up=cross(v,ri);if(uTopo>.5){v=vec3(0,1,0);ri=vec3(1,0,0);up=vec3(0,0,-1);}
  vec4 tot=vec4(0);
  for(int k=0;k<4;k++){vec2 j=vec2(float(k%2),float(k/2))*.5+.25;vec2 q=((floor(gl_FragCoord.xy)+j)/uR*2.-1.)*uCam.w;
    vec3 rd=-v,ro=uCam.xyz+ri*q.x+up*q.y+v*7.;float t=0.;vec2 h=vec2(1);bool ok=false;
    for(int i=0;i<190;i++){h=map(ro+rd*t);if(h.x<.0009*(1.)){ok=true;break;}t+=h.x*.82;if(t>15.)break;}
    if(ok){vec3 c=cor(ro+rd*t,rd,h.y);c=c*.98;c=mix(c,1.-exp(-c*1.35),smoothstep(.45,1.3,max(c.r,max(c.g,c.b))));c=pow(clamp(c,0.,1.),vec3(1./2.2));tot+=vec4(c,1.);}
    else{float tg=ro.y/-rd.y;vec3 p=ro+rd*tg;float o=0.;if(tg>0.){for(int i=1;i<9;i++){float y=.085*float(i);o+=max(y-map(p+vec3(0,y,0)).x,0.)/y;}o=o/8.;o=smoothstep(.0,1.,o)*.4;}tot+=vec4(vec3(.055,.03,.14)*o,o);}
  }
  O=tot/4.;}
