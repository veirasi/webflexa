window.V={
moto:{cam:[.05,1.1,0,1.86],g:`void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));
 rodaMoto(p-vec3(1.2,.55,0),.55,.155,7.);rodaMoto(p-vec3(-1.08,.55,0),.55,.175,7.);
 u(cilZ(p-vec3(1.2,.55,.12),.25,.02,.01),6.);
 u(cap(q,vec3(1.2,.55,.2),vec3(.72,1.52,.2),.052),6.);u(cap(q,vec3(1.2,.55,.2),vec3(1.0,.95,.2),.078),3.);
 {vec3 w=p-vec3(1.17,.58,0);float f=max(abs(length(w.xy)-.63)-.03,abs(w.z)-.17)-.02;f=max(f,-(w.y-.3));u(f,0.);}
 float t=eli(p-vec3(.3,1.3,0),vec3(.56,.31,.31));t=su(t,cap2(p,vec3(.62,1.36,0),vec3(.86,1.42,0),.24,.17),.16);t=su(t,cap2(q,vec3(.55,1.12,.2),vec3(.32,.82,.2),.17,.07),.14);u(t,0.);
 u(cilY(p-vec3(.34,1.61,0),.085,.03,.015),6.);
 {vec3 w=q-vec3(.42,1.14,.355);w.xy=rot(w.xy,-.5);u(cx(w,vec3(.2,.045,.035),.03),5.);}
 {vec3 w=p-vec3(1.0,1.46,0);w.xy=rot(w.xy,.12);u(cilX(w,.2,.12,.07),3.);u(cilX(w-vec3(.1,0,0),.155,.05,.03),7.);}
 u(cap(q,vec3(.72,1.6,0.),vec3(.62,1.8,.3),.038),6.);u(cap(q,vec3(.62,1.8,.3),vec3(.48,1.82,.56),.056),3.);
 u(cap(q,vec3(.62,1.82,.38),vec3(.62,2.03,.5),.022),3.);u(eli(q-vec3(.62,2.1,.54),vec3(.06,.085,.12)),3.);
 {float s=cap2(p,vec3(-.1,1.33,0),vec3(-.95,1.45,0),.17,.15);s=max(s,-(p.y-1.27));u(s,3.);}
 {float s=cap2(p,vec3(-.1,1.2,0),vec3(-1.02,1.34,0),.17,.11);u(s,0.);}
 u(cx(p-vec3(-1.16,1.35,0),vec3(.05,.05,.12),.03),8.);
 {vec3 w=p-vec3(.14,.72,0);float e=cx(w,vec3(.3,.24,.2),.07);u(e,3.);for(int i=0;i<4;i++)u(cx(w-vec3(.12-.05*float(i)*.3,.2+.075*float(i),0),vec3(.17,.02,.21),.015),6.);u(cilZ(w-vec3(-.1,-.03,.2),.17,.06,.03),6.);}
 u(cap(q,vec3(-.12,.72,.17),vec3(-1.08,.55,.17),.05),3.);u(cap(q,vec3(-.2,1.12,.16),vec3(-.62,.68,.16),.045),6.);u(cap(q,vec3(.5,1.1,.12),vec3(.3,.55,.12),.045),3.);
 u(cap(p,vec3(.3,.5,.2),vec3(-.35,.46,.27),.05),6.);u(cap2(p,vec3(-.35,.46,.28),vec3(-1.1,.66,.33),.085,.115),6.);u(cap(p,vec3(-1.1,.66,.33),vec3(-1.17,.68,.335),.075),2.);
 {vec3 w=p-vec3(-1.02,.6,0);float f=max(abs(length(w.xy)-.65)-.025,abs(w.z)-.15)-.02;f=max(f,-(w.y-.36));f=max(f,w.x-.25);u(f,3.);}
 caixa(p-vec3(-.88,1.96,0),.42);u(cx(p-vec3(-.88,1.55,0),vec3(.32,.03,.26),.02),3.);}`},
scooter:{cam:[-.03,1.12,0,1.76],g:`void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));
 rodaMoto(p-vec3(1.08,.42,0),.42,.15,5.);rodaMoto(p-vec3(-.95,.42,0),.42,.16,5.);
 u(cap(q,vec3(1.08,.42,.19),vec3(.86,.95,.17),.045),6.);
 {float f=eli(p-vec3(1.06,.66,0),vec3(.42,.27,.23));f=max(f,-(length(p.xy-vec2(1.08,.42))-.47));f=max(f,-(p.y-.5));u(f,0.);}
 {vec3 w=p-vec3(.72,1.02,0);w.xy=rot(w.xy,-.27);float e=cx(w,vec3(.1,.58,.36-.09*smoothstep(-.1,.6,w.y)),.1);
  float b=cx(p-vec3(.14,.48,0),vec3(.6,.1,.31),.09);e=su(e,b,.24);
  float r=eli(p-vec3(-.68,.84,0),vec3(.68,.42,.37));r=max(r,-(length(p.xy-vec2(-.95,.42))-.49));r=su(r,cx(p-vec3(-.34,.86,0),vec3(.16,.34,.29),.12),.2);e=su(e,r,.16);u(e,0.);}
 u(cx(p-vec3(.16,.585,0),vec3(.36,.02,.25),.02),3.);
 {vec3 w=p-vec3(.84,1.0,0);w.xy=rot(w.xy,-.27);u(cx(w,vec3(.035,.3,.15),.03),1.);}
 {float s=cap2(p,vec3(-.32,1.24,0),vec3(-.98,1.3,0),.17,.18);s=max(s,-(p.y-1.18));u(s,3.);}
 {float c=eli(p-vec3(.6,1.62,0),vec3(.24,.18,.25));u(c,0.);u(cilX(p-vec3(.8,1.6,0),.12,.05,.035),7.);}
 u(cap(q,vec3(.55,1.66,.12),vec3(.47,1.72,.34),.045),3.);u(cap(q,vec3(.47,1.72,.34),vec3(.4,1.72,.55),.06),3.);
 u(cap(q,vec3(.53,1.74,.3),vec3(.55,1.98,.42),.02),6.);u(eli(q-vec3(.55,2.04,.45),vec3(.045,.095,.105)),3.);
 u(cx(p-vec3(-1.34,.98,0),vec3(.04,.06,.16),.03),8.);
 u(cap2(p,vec3(-.45,.4,.27),vec3(-1.14,.5,.31),.06,.1),6.);u(cap(p,vec3(-1.14,.5,.31),vec3(-1.2,.51,.31),.065),2.);
 {vec3 w=q-vec3(-.74,.92,.36);u(cx(w,vec3(.3,.035,.03),.03),5.);}
 caixa(p-vec3(-1.02,1.86,0),.4);u(cx(p-vec3(-1.02,1.47,0),vec3(.28,.03,.22),.02),3.);}`},
bicicleta:{cam:[-.03,1.06,0,1.8],g:`void rb(vec3 p){u(tor(p,.6,.062),2.);u(tor(p,.53,.032),5.);vec3 q=leq(p,12.);u(cap(q,vec3(.04,0,0),vec3(.52,0,0),.011),6.);u(cilZ(p,.06,.09,.02),6.);}
void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));rb(p-vec3(1.02,.66,0));rb(p-vec3(-1.02,.66,0));
 vec3 bb=vec3(-.12,.56,0),st=vec3(-.38,1.36,0),ht=vec3(.66,1.46,0),hb=vec3(.72,1.24,0);
 float f=cap(p,bb,st,.07);f=su(f,cap(p,st-vec3(-.03,.12,0),ht-vec3(0,.06,0),.07),.06);f=su(f,cap(p,bb,hb,.082),.06);f=su(f,cap(p,ht,hb,.09),.05);u(f,0.);
 u(cap(q,bb+vec3(0,0,.06),vec3(-1.02,.66,.11),.045),0.);u(cap(q,st+vec3(.03,-.12,.05),vec3(-1.02,.66,.11),.04),0.);
 u(cap(q,vec3(.73,1.2,.03),vec3(.8,1.05,.115),.055),0.);u(cap(q,vec3(.8,1.05,.115),vec3(1.02,.66,.115),.05),0.);
 u(cap(p,st,vec3(-.43,1.55,0),.042),6.);{float s=cap2(p,vec3(-.26,1.6,0),vec3(-.6,1.63,0),.055,.13);s=su(s,cap(q,vec3(-.6,1.62,0),vec3(-.62,1.62,.08),.09),.1);u(s,3.);}
 u(cap(p,ht,vec3(.63,1.66,0),.045),6.);u(cap(q,vec3(.68,1.68,0),vec3(.62,1.7,.3),.04),6.);u(cap(q,vec3(.62,1.7,.3),vec3(.46,1.7,.46),.056),3.);
 {vec3 c=p-bb;u(max(cilZ(c-vec3(0,0,.1),.2,.022,.01),-(length(c.xy)-.12)),3.);u(cilZ(c-vec3(0,0,.1),.07,.05,.02),6.);
 u(cap(p,bb+vec3(0,0,.15),bb+vec3(.2,-.22,.16),.034),6.);u(cx(p-bb-vec3(.21,-.24,.26),vec3(.1,.03,.085),.025),3.);u(cap(p,bb+vec3(0,0,-.15),bb+vec3(-.2,.22,-.16),.034),6.);u(cx(p-bb-vec3(-.21,.24,-.26),vec3(.1,.03,.085),.025),3.);}
 {vec3 c=p-vec3(-.12,.56,.1);u(cap(p,vec3(-.12,.75,.1),vec3(-1.02,.74,.1),.014),3.);u(cap(p,vec3(-.12,.37,.1),vec3(-1.02,.58,.1),.014),3.);u(cilZ(p-vec3(-1.02,.66,.1),.085,.02,.01),3.);}
 u(cilX(p-vec3(.82,1.5,0),.085,.06,.03),3.);u(cilX(p-vec3(.87,1.5,0),.062,.03,.015),7.);
 u(cx(p-vec3(-1.03,1.4,0),vec3(.36,.022,.2),.02),3.);u(cap(q,vec3(-1.12,1.4,.17),vec3(-1.02,.66,.13),.022),3.);u(cx(p-vec3(-1.42,1.36,0),vec3(.03,.045,.09),.02),8.);
 caixa(p-vec3(-1.04,1.79,0),.39);}`},
patinete:{cam:[.0,1.1,0,1.68],g:`void rp(vec3 p){u(cilZ(p,.27,.075,.06),2.);u(cilZ(p,.165,.085,.02),5.);u(cilZ(p,.07,.1,.02),6.);}
void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));rp(p-vec3(1.0,.27,0));rp(p-vec3(-1.0,.27,0));
 float d=cx(p-vec3(-.08,.33,0),vec3(.76,.075,.25),.07);d=su(d,cap(p,vec3(.62,.36,0),vec3(.84,.66,0),.1),.16);u(d,0.);
 u(cx(p-vec3(-.14,.41,0),vec3(.6,.015,.2),.015),3.);u(cx(q-vec3(-.1,.33,.25),vec3(.42,.02,.012),.012),5.);
 {vec3 w=p-vec3(-1.,.27,0);float f=max(abs(length(w.xy)-.335)-.02,abs(w.z)-.1)-.02;f=max(f,-(w.y-.08-w.x*.3));u(f,0.);}u(cap(q,vec3(-.78,.33,.13),vec3(-1.,.27,.13),.045),0.);
 u(cx(p-vec3(-1.31,.42,0),vec3(.03,.04,.07),.02),8.);
 {vec3 w=p-vec3(1.,.27,0);float f=max(abs(length(w.xy)-.335)-.02,abs(w.z)-.1)-.02;f=max(f,-(w.y-.12));u(f,0.);}u(cap(q,vec3(1.,.27,.125),vec3(.9,.62,.1),.042),0.);u(cap(q,vec3(.9,.62,.1),vec3(.87,.7,0.),.055),0.);
 u(cap(p,vec3(.87,.66,0),vec3(.6,1.98,0),.066),0.);u(cap(p,vec3(.7,1.5,0),vec3(.6,1.98,0),.069),3.);
 u(cap(q,vec3(.6,2.,0),vec3(.56,2.03,.28),.045),3.);u(cap(q,vec3(.56,2.03,.28),vec3(.53,2.03,.48),.062),3.);u(cx(p-vec3(.6,2.06,0),vec3(.09,.035,.11),.03),3.);
 u(cilX(p-vec3(.7,1.86,0),.085,.06,.03),3.);u(cilX(p-vec3(.75,1.86,0),.062,.03,.015),7.);
 caixa(p-vec3(-.36,.8,0),.38);}`},
carro:{cam:[.0,.72,0,2.0],g:`void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));
 vec2 a[8]=vec2[8](vec2(-1.72,.34),vec2(1.7,.34),vec2(1.8,.62),vec2(1.62,.86),vec2(.85,1.0),vec2(-1.3,1.04),vec2(-1.74,.98),vec2(-1.8,.6));
 float afin=1.-.1*smoothstep(.7,1.9,abs(p.x));float b=ext(p.xy,p.z/afin,a,.88,.19)*.9;
 vec2 c[8]=vec2[8](vec2(-1.42,.9),vec2(1.05,.9),vec2(.78,1.1),vec2(.36,1.42),vec2(.02,1.53),vec2(-.62,1.53),vec2(-1.02,1.42),vec2(-1.32,1.12));
 float tz=1.-.24*smoothstep(.95,1.6,p.y);float k=ext(p.xy,p.z/tz,c,.8,.15)*.85;
 float arc=1e3;for(int i=0;i<2;i++){float x=i==0?1.1:-1.08;arc=min(arc,length(p.xy-vec2(x,.42))-.49);}arc=max(arc,-(abs(p.z)-.5));
 float corpo=ss(su(b,k,.1),arc,.05);
 // vidros: faixa lateral, para-brisa e traseiro
 vec2 g[8]=vec2[8](vec2(-1.12,1.06),vec2(.8,1.06),vec2(.62,1.18),vec2(.29,1.40),vec2(.0,1.445),vec2(-.58,1.445),vec2(-.88,1.38),vec2(-1.06,1.2));
 float lat=max(pol(p.xy,g)+.02,.35-abs(p.z));lat=max(lat,.035-abs(p.x+.2));
 float par=max(max(abs(p.z)-.58*(1.-.2*smoothstep(1.,1.5,p.y)),1.09-p.y),max(p.y-1.44,.3-p.x));
 float tra=max(max(abs(p.z)-.55,1.13-p.y),max(p.y-1.42,p.x+.95));
 float vid=min(lat,min(par,tra));u(corpo,0.);if(vid<0.&&corpo<.02)M.y=4.;u(max(corpo-.004,vid),4.);
 // friso das portas e saia
 {float l=max(abs(p.x+.2)-.008,max(abs(p.y-.75)-.3,.6-abs(p.z)));if(corpo<.01&&l<0.)M.y=10.;}
 {float l=max(abs(p.y-.42)-.045,max(abs(p.x)-.58,.6-abs(p.z)));if(corpo<.01&&l<0.)M.y=5.;}
 u(cx(q-vec3(-.38,.93,.875),vec3(.1,.022,.03),.02),1.);
 {vec3 w=q-vec3(1.66,.72,.56);w.xz=rot(w.xz,.32);u(eli(w,vec3(.12,.1,.22)),7.);}
 u(cx(p-vec3(1.76,.47,0),vec3(.06,.07,.42),.05),3.);u(cx(q-vec3(-1.75,.8,.55),vec3(.07,.075,.2),.05),8.);
 u(cap(q,vec3(.62,1.06,.78),vec3(.6,1.12,.95),.03),3.);u(eli(q-vec3(.6,1.15,1.0),vec3(.075,.085,.12)),0.);
 vec3 w=vec3(p.x>0.01?p.x-1.1:p.x+1.08,p.y-.42,abs(p.z)-.72);rodaCarro(w,.42,.19);}`},
van:{cam:[.02,1.12,0,2.26],g:`void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));
 vec2 a[8]=vec2[8](vec2(-1.85,.36),vec2(1.82,.36),vec2(1.9,.8),vec2(1.72,1.08),vec2(1.3,1.24),vec2(.82,2.02),vec2(.55,2.16),vec2(-1.85,2.16));
 float tz=1.-.09*smoothstep(1.,2.2,p.y)-.08*smoothstep(1.2,1.95,p.x);float b=ext(p.xy,p.z/tz,a,.94,.17)*.9;
 float arc=min(length(p.xy-vec2(1.18,.46))-.53,length(p.xy-vec2(-1.14,.46))-.53);arc=max(arc,-(abs(p.z)-.55));b=ss(b,arc,.05);u(b,0.);
 vec2 g[8]=vec2[8](vec2(.36,1.24),vec2(1.2,1.24),vec2(1.12,1.38),vec2(.92,1.7),vec2(.78,1.9),vec2(.66,1.94),vec2(.5,1.94),vec2(.36,1.9));
 float lat=max(pol(p.xy,g)+.015,.5-abs(p.z));
 float par=max(max(abs(p.z)-.68,1.29-p.y),max(p.y-1.98,.87-p.x+(1.98-p.y)*.0));
 float vid=min(lat,par);u(max(b-.004,vid),4.);
 // faixa branca e âmbar no baú
 {float l=max(max(abs(p.y-1.24+p.x*.0)-.30,p.x-.12),max(-1.68-p.x,.6-abs(p.z)));if(b<.01&&l<0.&&M.y<.5)M.y=1.;}
 {float l=max(max(abs(p.y-.83)-.045,p.x-1.6),max(-1.8-p.x,.5-abs(p.z)));if(b<.01&&l<0.&&M.y<.5)M.y=5.;}
 {float l=max(abs(p.x-.24)-.009,max(abs(p.y-1.2)-.78,.6-abs(p.z)));if(b<.01&&l<0.)M.y=10.;}
 // seta no baú
 {vec3 w=q-vec3(-.78,1.24,.90);float s=cap(w,vec3(-.34,0,0),vec3(.3,0,0),.05);s=min(s,cap(w,vec3(.32,0,0),vec3(.12,.17,0),.05));s=min(s,cap(w,vec3(.32,0,0),vec3(.12,-.17,0),.05));if(b<.01&&max(s,.6-abs(p.z))<0.)M.y=0.;}
 if(uTopo>.5&&p.y>2.){vec3 w=vec3(p.x+.62,0,q.z);float s=cap(w,vec3(-.5,0,0),vec3(.45,0,0),.085);s=min(s,cap(w,vec3(.48,0,0),vec3(.14,0,.34),.085));if(b<.01&&s<0.)M.y=11.;}
 u(cx(q-vec3(.4,1.08,.925),vec3(.1,.022,.03),.02),1.);
 {vec3 w=q-vec3(1.79,.86,.6);w.xz=rot(w.xz,.25);u(eli(w,vec3(.1,.15,.2)),7.);}
 u(cx(p-vec3(1.86,.55,0),vec3(.07,.12,.62),.06),3.);u(cx(p-vec3(1.87,.86,0),vec3(.04,.045,.3),.03),3.);u(cx(q-vec3(-1.84,1.0,.78),vec3(.04,.2,.07),.03),8.);
 u(cap(q,vec3(1.08,1.3,.86),vec3(1.06,1.34,1.04),.03),3.);u(cx(q-vec3(1.06,1.42,1.08),vec3(.06,.15,.085),.05),3.);
 vec3 w=vec3(p.x>0.?p.x-1.18:p.x+1.14,p.y-.46,abs(p.z)-.76);rodaCarro(w,.46,.2);}`},
caminhao:{cam:[.0,1.2,0,2.42],g:`void cena(vec3 p){vec3 q=vec3(p.xy,abs(p.z));
 vec2 a[8]=vec2[8](vec2(1.0,.42),vec2(2.05,.42),vec2(2.12,.9),vec2(2.08,1.25),vec2(1.86,1.86),vec2(1.7,1.98),vec2(1.35,2.0),vec2(1.0,2.0));
 float b=ext(p.xy,p.z/(1.-.07*smoothstep(1.2,2.,p.y)),a,.92,.16)*.9;b=ss(b,max(length(p.xy-vec2(1.5,.46))-.52,-(abs(p.z)-.55)),.05);
 vec2 g[8]=vec2[8](vec2(1.2,1.22),vec2(1.93,1.22),vec2(1.88,1.4),vec2(1.76,1.72),vec2(1.68,1.82),vec2(1.5,1.84),vec2(1.35,1.84),vec2(1.2,1.84));
 float vid=min(max(pol(p.xy,g)+.03,.5-abs(p.z)),max(max(abs(p.z)-.68,1.27-p.y),max(p.y-1.8,1.8-p.x)));
 u(b,0.);u(max(b-.004,vid),4.);{float l=max(abs(p.x-1.14)-.009,max(abs(p.y-1.2)-.6,.6-abs(p.z)));if(b<.01&&l<0.)M.y=10.;}
 u(cx(q-vec3(1.28,1.08,.92),vec3(.09,.022,.03),.02),1.);
 float c=cx(p-vec3(-.62,1.62,0),vec3(1.5,.92,.98),.1);u(c,1.);
 {float l=max(abs(p.y-.86)-.06,.6-abs(p.z));if(c<.01&&l<0.)M.y=5.;}
 {vec3 w=q-vec3(-.62,1.72,.98);float s=cap(w,vec3(-.62,0,0),vec3(.55,0,0),.085);s=min(s,cap(w,vec3(.58,0,0),vec3(.24,.32,0),.085));s=min(s,cap(w,vec3(.58,0,0),vec3(.24,-.32,0),.085));if(c<.01&&max(s,.6-abs(p.z))<0.)M.y=11.;}
 if(p.y>2.3){vec3 w=vec3(p.x+.62,0,q.z);float s=cap(w,vec3(-.6,0,0),vec3(.52,0,0),.09);s=min(s,cap(w,vec3(.56,0,0),vec3(.18,0,.38),.09));if(c<.01&&s<0.)M.y=11.;}
 u(cx(p-vec3(-.1,.58,0),vec3(1.95,.1,.55),.05),3.);u(cx(q-vec3(.12,.52,.78),vec3(.34,.16,.1),.05),6.);
 {vec3 w=q-vec3(2.06,.78,.62);u(eli(w,vec3(.08,.1,.18)),7.);}u(cx(p-vec3(2.08,.54,0),vec3(.08,.11,.8),.06),3.);u(cx(p-vec3(2.1,.92,0),vec3(.04,.06,.36),.03),3.);u(cx(q-vec3(-2.08,.72,.74),vec3(.05,.07,.14),.03),8.);
 u(cap(q,vec3(1.86,1.45,.86),vec3(1.9,1.5,1.06),.03),3.);u(cx(q-vec3(1.9,1.5,1.1),vec3(.05,.2,.08),.04),3.);
 vec3 w=vec3(p.x>.4?p.x-1.5:p.x+1.2,p.y-.46,abs(p.z)-.76);rodaCarro(w,.46,.2);}`}
};
