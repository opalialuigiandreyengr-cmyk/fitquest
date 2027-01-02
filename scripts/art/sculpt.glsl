// Original characters for FitQuest, in a 2D anime look: flat colour, hard shadows and ink lines.
// render.cjs draws them frame by frame, one loop per character.
precision highp float;
layout(location=0) out vec4 oColor; layout(location=1) out vec4 oInk;
uniform float uT; // where in the loop, 0 to 2 pi
uniform vec2 uSize; uniform vec2 uShift; uniform vec3 uTone;
#define ROCK 1.
#define CRYSTAL 2.
#define EYE 3.
#define METAL 4.
#define DARK 5.
#define CLOTH 6.
#define FUR 7.
#define BONE 8.
#define GOLD 9.
#define CAPE 10.

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
float sw(float off){return sin(uT+off);}
// Distance to the nearest edge between random cells: straight, branching cracks.
float crack(vec2 p){vec2 i=floor(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y);float d=length(c+vec2(hash(vec3(c,1.)),hash(vec3(c,5.)))-p);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// Six-sided crystal from a to b, ending in a point.
float shard(vec3 p,vec3 a,vec3 b,float r){vec3 d=b-a;float l=length(d);d/=l;vec3 u=normalize(cross(d,vec3(.3,.1,1.))),v=cross(d,u);p-=a;float y=dot(p,d)/l;vec2 q=vec2(dot(p,u),dot(p,v));
 float an=atan(q.y,q.x);an=mod(an+.5236,1.0472)-.5236;float w=r*min(1.,(1.-y)*1.7)*(.75+.25*smoothstep(0.,.45,y));return max((length(q)*cos(an)-w)*.8,-dot(p,d));}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}

#if KIND==0
// Cragborn: weathered boulders held together by light.
float rock(vec3 p){return (noise(p*2.4)-.5)*.13;}
vec2 map(vec3 p){float side=sign(p.x);vec3 o=p;p.x=abs(p.x);p.x+=.1*smoothstep(.5,.8,p.x);
 p.y-=.022*sw(0.)*smoothstep(-1.2,0.,p.y);o.y=p.y;float n=rock(o);
 vec3 b0=p;p.y-=.02*sw(-.7);p.x-=.012*sw(-.7);
 vec3 ar=p;p=b0;
 float body=ell(p-vec3(0,-.66,-.1),vec3(.9,.86,.52));
 body=smin(body,ell(p-vec3(.36,-.28,.2),vec3(.46,.32,.3)),.1);
 body=smin(body,ell(p-vec3(.2,-.86,.24),vec3(.25,.2,.2)),.07);
 vec3 tr=p;p=ar;float sh=ell(p-vec3(.96,.0,0),vec3(.56,.48,.48));
 float arm=cap(p,vec3(1.2,-.35,.1),vec3(1.24,-.85,.3),.36,.42);
 float fist=ell(p-vec3(1.2,-1.28,.5),vec3(.4,.34,.38));
 fist=smin(fist,cap(p,vec3(1.02,-1.2,.8),vec3(1.02,-1.45,.82),.12,.1),.06);
 fist=smin(fist,cap(p,vec3(1.26,-1.2,.82),vec3(1.26,-1.45,.84),.12,.1),.06);
 p=tr;float hd=ell(p-vec3(0,.3,.34),vec3(.36,.4,.36));
 hd=smin(hd,ell(p-vec3(.16,.44,.62),vec3(.24,.085,.13)),.06);
 hd=smin(hd,ell(p-vec3(0,.07,.56),vec3(.27,.16,.2)),.07);
 hd=smin(hd,ell(p-vec3(0,.3,.68),vec3(.07,.11,.08)),.05);
 hd=smax(hd,-ell(p-vec3(.155,.325+(p.x-.155)*.32,.7),vec3(.13,.055,.14)),.04);
 hd=smax(hd,-box(p-vec3(0,.085,.79),vec3(.17,.012,.1),.01),.03);
 float d=min(body,min(smin(sh,arm,.05),min(fist,hd)))+n;
 vec2 r=vec2(d,ROCK);
 r=U(r,vec2(ell(p-vec3(.155,.325+(p.x-.155)*.32,.6),vec3(.115,.048,.08)),EYE));
 r=U(r,vec2(shard(o,vec3(0,-.5,.34),vec3(0,-.1,.62),.15),CRYSTAL));
 r=U(r,vec2(shard(o,vec3(0,-.42,.4),vec3(0,-.84,.6),.13),CRYSTAL));
 float c=shard(p,vec3(.85,.28,-.05),vec3(.72,.98,-.12),.15);
 c=min(c,shard(p,vec3(1.08,.28,-.05),vec3(1.22,.86,-.1),.13));
 c=min(c,shard(p,vec3(1.25,.1,0.),vec3(1.66,.44,.02),.11));
 c=min(c,shard(p,vec3(.12,.58,.2),vec3(.2,1.0,.1),.085));
 c=min(c,shard(p,vec3(.96,.3,.14),vec3(.98,.66,.3),.08));
 c=min(c,shard(p,vec3(1.36,-.55,.3),vec3(1.68,-.4,.36),.08));
 r=U(r,vec2(c,CRYSTAL));
 r=U(r,vec2(shard(o,vec3(0,.6,.2),vec3(0,1.18,.08),.1),CRYSTAL));
 return r;}
#endif

#if KIND==1
// Duskfang: a great wolf, mane of swept tufts.
float tufts(vec3 p,float count,float r0,float len,float z,float seed,float fat){
 float a=atan(p.y,p.x),s=6.28318/count;float id=floor(a/s+.5);float h=hash(vec3(id,seed,2.));
 p.xy=rot((id*s+(h-.5)*.12))*p.xy;
 vec3 q=p-vec3(r0,0,z);q.y-=.07*sw(h*6.28+seed)*max(0.,q.x)/len;vec3 e=vec3(len*(.72+.5*h),-.05,-.28-.2*h);
 float t=clamp(dot(q,e)/dot(e,e),0.,1.);vec3 c=q-e*t;c.y/=1.35;c.z+=sin(t*3.)*-.06;
 return (length(c)-fat*(1.-t)*(.7+.9*t)-.004)*.55;}
vec2 map(vec3 p){vec3 o=p;float side=sign(p.x);p.x=abs(p.x);
 float streak=0.;p.y-=.03*sw(0.);o.y-=.03*sw(0.);p.z-=.03*sw(.6);
 float h=ell(p-vec3(0,.2,.1),vec3(.5,.46,.46));
 h=smin(h,ell(p-vec3(.27,-.02,.22),vec3(.27,.27,.28)),.14);
 h=smin(h,cap(p,vec3(0,.08,.45),vec3(0,-.13,1.06),.25,.145),.16);
 h=smin(h,cap(p,vec3(.07,.34,.5),vec3(.33,.45,.4),.09,.06),.1);
 h=smin(h,ell(p-vec3(.1,-.15,.98),vec3(.115,.1,.17)),.07);
 h=smax(h,-ell(p-vec3(.235,.235+(p.x-.215)*.5,.66),vec3(.16,.07,.15)),.06);
 // Ears
 vec3 e=p-vec3(.36,.5,.0);e.xy=rot(.28)*e.xy;
 float ear=cap(e,vec3(0),vec3(.02,.66,-.06),.2,.008);ear=max(ear,-(cap(e-vec3(-.01,.02,.13),vec3(0),vec3(.02,.55,-.06),.145,.0)));
 h=smin(h,ear,.07);
 vec2 r=vec2(h+streak,FUR);
 // Lower jaw and mouth
 float jo=.035+.045*sw(1.4);float jaw=cap(p,vec3(0,-.3,.4),vec3(0,-.46-jo,.84),.17,.085);
 r=U(r,vec2(smin(jaw+streak*.6,h+.05,.05),FUR));
 r=U(r,vec2(cap(p,vec3(0,-.22,.4),vec3(0,-.32-jo*.5,.82),.15,.1),DARK));
 float f=cap(p,vec3(.105,-.2,1.04),vec3(.1,-.42,1.06),.035,.004);
 f=min(f,cap(p,vec3(.165,-.2,.88),vec3(.16,-.3,.88),.025,.003));f=min(f,cap(p,vec3(.19,-.18,.76),vec3(.185,-.27,.76),.024,.003));
 f=min(f,cap(p,vec3(.035,-.22,1.13),vec3(.035,-.28,1.14),.02,.004));
 f=min(f,cap(p,vec3(.075,-.44-jo,.88),vec3(.08,-.26-jo,.93),.03,.004));f=min(f,cap(p,vec3(.115,-.4-jo,.76),vec3(.12,-.3-jo,.77),.02,.003));
 r=U(r,vec2(f,BONE));
 r=U(r,vec2(ell(p-vec3(0,-.07,1.18),vec3(.095,.065,.07))+.002,DARK));
 r=U(r,vec2(ell(p-vec3(.215,.225+(p.x-.215)*.5,.53),vec3(.125,.052,.09)),EYE));
 // Mane
 vec3 m=o-vec3(0,-.02,0);
 float t=tufts(m,23.,.36,.56,.06,1.,.125);t=min(t,tufts(m,27.,.46,.74,-.14,4.,.14));t=min(t,tufts(m,31.,.56,.9,-.38,8.,.15));
 t=smin(t,ell(o-vec3(0,-.1,-.4),vec3(.78,.74,.3)),.1);
 // Chest and shoulders
 float c=ell(p-vec3(0,-1.2,-.3),vec3(.8,.8,.4));c=smin(c,ell(p-vec3(.78,-1.15,-.4),vec3(.45,.75,.4)),.2);
 t=min(t,c+(noise(o*vec3(5.,2.,3.))-.5)*.12);
 for(int i=0;i<2;i++){float k=float(i);vec3 q=o-vec3(0,-.3-k*.3,.06-k*.03);float row=tufts(q,19.+k*4.,.1+k*.1,.62+k*.08,.0,11.+k,.13);t=min(t,max(row,q.y-.06));}
 r=U(r,vec2(t+streak,FUR));
 return r;}
#endif

#if KIND==2
// Ironhorn Knight.
vec2 map(vec3 p){p.y-=.02*sw(0.)*smoothstep(-1.5,-.2,p.y);vec3 b0=p;if(p.y>.02){p.y-=.012*sw(-.8);p.xz=rot(.05*sw(-.5)*smoothstep(.0,.2,p.y))*p.xz;}vec3 o=p;p.x=abs(p.x);
 float helm=ell(p-vec3(0,.42,.1),vec3(.34,.43,.4));
 float face=max(ell(p-vec3(0,.36,.16),vec3(.36,.47,.42)),-(p.z-.12+p.y*.1));
 face=smin(face,cap(p,vec3(0,.62,.5),vec3(0,.08,.6),.03,.05),.08);
 helm=min(helm,face);
 helm=smax(helm,-box(p-vec3(.15,.425+(p.x-.15)*.25,.5),vec3(.155,.04,.3),.02),.015);
 for(int i=0;i<3;i++)helm=smax(helm,-box(p-vec3(.085+float(i)*.065,.19-float(i)*.0,.5),vec3(.013,.085-float(i)*.016,.3),.01),.012);
 vec2 r=vec2(helm,METAL);
 r=U(r,vec2(ell(p-vec3(0,.4,.1),vec3(.3,.38,.34)),DARK));
 r=U(r,vec2(ell(p-vec3(.15,.425+(p.x-.15)*.3,.405),vec3(.12,.04,.07)),EYE));
 // Trim
 float trim=max(abs(ell(p-vec3(0,.36,.16),vec3(.37,.48,.43))),abs(p.y-.515-p.x*.08)-.024);trim=max(trim,-(p.z-.1));
 r=U(r,vec2(trim-.006,GOLD));
 // Horns
 float horn=1e3;vec3 a=vec3(.27,.66,.05);float ra=.125;
 vec3 b=vec3(.58,.76,.06);horn=smin(horn,cap(p,a,b,ra,.11),.04);
 vec3 c=vec3(.8,1.0,.1);horn=smin(horn,cap(p,b,c,.11,.08),.05);
 vec3 d=vec3(.82,1.3,.2);horn=smin(horn,cap(p,c,d,.08,.045),.05);
 horn=smin(horn,cap(p,d,vec3(.7,1.52,.3),.045,.006),.04);
 horn+=sin(length(p-vec3(.2,.6,0))*34.)*.008;
 r=U(r,vec2(horn,BONE));
 r=U(r,vec2(max(ell(p-vec3(.3,.67,.05),vec3(.07,.15,.15)),-1.),GOLD));
 // Plume ridge
 r=U(r,vec2(max(ell(o-vec3(0,.72,-.02),vec3(.05,.3,.46)),-1.)+sin(o.z*40.)*.004,GOLD));
 // Neck guard and breastplate
 o=b0;p=b0;p.x=abs(p.x);
 float gor=max(abs(length(vec2(p.x,(p.z-.05)*1.1))-.38+.14*(p.y+.1))-.03,abs(p.y+.1)-.14);r=U(r,vec2(gor-.015,METAL));
 float ch=ell(p-vec3(0,-.55,0),vec3(.78,.62,.47));ch=smin(ch,ell(p-vec3(.27,-.42,.2),vec3(.33,.27,.24)),.08);
 ch=smax(ch,-cap(p,vec3(0,-.3,.56),vec3(0,-1.1,.56),.03,.03),.05);
 for(int i=0;i<4;i++){float k=float(i);vec3 q=p-vec3(0,-1.08-k*.2,0);float w=max((length(q.xz*vec2(1.,1.35))-.5-q.y*-.42-k*.05)*.85,abs(q.y)-.15);ch=min(ch,w-.012);}
 r=U(r,vec2(ch,METAL));
 // Layered shoulder plates
 for(int i=0;i<3;i++){float k=float(i);vec3 q=p-vec3(.9+k*.09,-.1-k*.23,.02);q.xy=rot(-.35-k*.12)*q.xy;
  float s=ell(q,vec3(.52-k*.06,.38,.5-k*.03));s=max(s,-ell(q+vec3(.03,.06,0),vec3(.48-k*.06,.35,.47-k*.03)));s=max(s,-(q.y+.06));
  r=U(r,vec2(s,METAL));float e=max(abs(ell(q,vec3(.525-k*.06,.385,.505-k*.03))),abs(q.y+.045)-.024);r=U(r,vec2(e-.008,GOLD));}
 float sp=cap(p,vec3(.86,.1,0),vec3(.98,.52,-.02),.09,.004);sp=min(sp,cap(p,vec3(1.1,.02,0),vec3(1.4,.32,0),.08,.004));r=U(r,vec2(sp,METAL));
 float arm=cap(p,vec3(1.08,-.55,0),vec3(1.14,-1.5,.15),.24,.25);arm=min(arm,ell(p-vec3(1.15,-.98,.06),vec3(.27,.17,.28)));r=U(r,vec2(arm,METAL));
 // Gem
 vec3 g=o-vec3(0,-.5,.5);float gem=dot(abs(g),normalize(vec3(1.35,1.,1.)))-.115;r=U(r,vec2(gem,EYE));
 r=U(r,vec2(max(abs(length(g.xy*vec2(1.1,.95))-.2)-.022,abs(g.z+.03)-.05)-.01,GOLD));
 // Cape
 float cp=abs(p.z+.5+sin(o.x*9.+o.y*2.+uT)*.06)-.03;cp=max(cp,p.x-1.15-(-p.y)*(.25+.05*sin(uT+p.y*3.)));cp=max(cp,p.y-.1);r=U(r,vec2(cp*.6,CAPE));
 // Sword at its side
 vec3 w=o-vec3(1.5,0,.35);w.xy=rot(.03)*w.xy;float bl=max(dot(abs(w.xz),normalize(vec2(1.,2.)))-.055,abs(w.y-.1)-1.45);bl=max(bl,dot(vec2(abs(w.x),w.y-1.62),normalize(vec2(2.4,1.))));
 r=U(r,vec2(bl,METAL));r=U(r,vec2(max(abs(w.x)-.016,max(abs(w.z)-.045,abs(w.y-.1)-1.2)),EYE));
 return r;}
#endif

#if KIND==3
// Drowse Wisp: an empty hood, half asleep.
vec2 map(vec3 p){p.y-=.05*sw(0.);vec3 o=p;
 float an=atan(o.x,o.z);
 float low=smoothstep(.1,-1.5,o.y);o.x+=.06*low*sin(uT+o.y*3.);
 float fold=sin(an*9.+o.y*2.)*.05*low+sin(an*5.-o.y*3.+uT)*.05*low;
 float h=ell(o-vec3(0,.38,0),vec3(.56,.66,.6));
 h=smin(h,cap(o,vec3(0,.85,-.1),vec3(.12,1.28,-.34),.24,.03),.25);
 float shd=ell(o-vec3(0,-.42,-.05),vec3(.78,.5,.52));
 float robe=cap(o,vec3(0,-.3,-.05),vec3(0,-1.9,-.1),.5,.95)*.9;
 float d=smin(smin(h,shd,.22),robe,.2)+fold;
 float hole=ell(o-vec3(0,.3,.52),vec3(.37,.5,.5));
 d=smax(d,-hole,.07);
 // Torn hem, breaking into smoke
 d=max(d,-(o.y+1.15+.25*sin(an*7.)+.12*sin(an*3.+uT)));
 vec2 r=vec2(d*.5,CLOTH);
 r=U(r,vec2(ell(o-vec3(0,.3,.0),vec3(.42,.5,.38)),DARK));
 vec3 q=o;q.x=abs(q.x);
 // Sleepy eyes: bowls of light
 float ey=ell(q-vec3(.155,.33,.38),vec3(.105,.075,.05));ey=max(ey,q.y-.335-.12*abs(q.x-.155)+.07*smoothstep(.75,1.,sw(2.)));r=U(r,vec2(ey,EYE));
 float mo=ell(o-vec3(0,.1,.37),vec3(.045,.03,.03));r=U(r,vec2(mo,EYE));
 // Clasp
 r=U(r,vec2(length(o-vec3(0,-.3,.5))-.085,GOLD));
 r=U(r,vec2(length(o-vec3(0,-.3,.56))-.05,EYE));
 // Floating sleeves and hands
 vec3 a=q-vec3(.95,-.28,.35);a.y-=.1*sign(o.x)+.07*sin(uT+1.+sign(o.x));
 float sl=cap(a,vec3(-.28,-.0,-.15),vec3(.06,.02,.08),.13,.22);sl=max(sl,-cap(a,vec3(0,0,.05),vec3(.3,.08,.3),.16,.22));r=U(r,vec2(sl*.8,CLOTH));
 float hn=ell(a-vec3(.13,.05,.17),vec3(.1,.085,.07));
 for(int i=0;i<4;i++){float k=float(i);hn=smin(hn,cap(a,vec3(.15,.0+k*.035,.18),vec3(.33-abs(k-1.5)*.03,-.08+k*.095,.22),.038,.024),.03);}
 hn=smin(hn,cap(a,vec3(.1,.09,.18),vec3(.12,.24,.22),.038,.024),.03);
 r=U(r,vec2(hn,CRYSTAL));
 return r;}
#endif

#if KIND==4
// The hero from behind, blade in the right hand.
vec2 map(vec3 p){p.y-=.014*sw(0.);vec3 o=p;float an=atan(o.x,o.z);
 float low=smoothstep(.45,-1.4,o.y);
 float fold=(sin(an*8.+o.y*1.5+.5*sw(0.))*.06+sin(an*4.-o.y*2.+uT)*.06)*low;
 float sh=ell(o-vec3(0,.38,0),vec3(.62,.27,.34));
 // Head and swept hair
 float h=ell(o-vec3(0,1.,.02),vec3(.27,.33,.3));
 for(int i=0;i<15;i++){float k=float(i),a=k*2.399,y=1.-k/9.;vec3 dir=normalize(vec3(cos(a)*1.,y*.9+.25,sin(a)*.9-.25));
  vec3 st=vec3(0,1.02,0)+dir*vec3(.2,.24,.22);h=smin(h,cap(o,st,st+dir*.27+vec3(.05+.045*sin(uT+k),.03+.05*y,-.05),.115,.004),.035);}
  float cl=cap(o,vec3(0,.3,.02),vec3(-.06,-1.9,.16),.44,.78);
 float d=smin(sh,cl,.16)+fold;
 vec2 r=vec2(d*.8,CLOTH);r=U(r,vec2(h*.8,FUR));
 // Raised collar, and a line of light down the coat
 float col=max(abs(length(o.xz*vec2(1.,1.1))-.27-(o.y-.5)*.25)-.022,abs(o.y-.62)-.15);r=U(r,vec2(col,CLOTH));
 r=U(r,vec2(max(abs(length(o.xz*vec2(1.,1.1))-.27-(o.y-.5)*.25)-.026,abs(o.y-.765)-.012),EYE));
 if(o.z<0.)r=U(r,vec2(max(d-.012,max(abs(abs(o.x+.02)-.13-.1*low)-.011,abs(o.y+.75)-.95))*.8,EYE));
 vec3 q=o;q.x=abs(q.x);
 float pl=ell(q-vec3(.64,.4,0),vec3(.25,.2,.28));pl=max(pl,-(q.y-.3));pl=min(pl,max(ell(q-vec3(.72,.27,0),vec3(.22,.18,.25)),-(q.y-.16)));r=U(r,vec2(pl,METAL));
 r=U(r,vec2(max(abs(ell(q-vec3(.64,.4,0),vec3(.255,.205,.285))),abs(q.y-.32)-.018)-.006,GOLD));
 float arm=cap(o,vec3(.76,.2,0),vec3(.98,-.3,.0),.14,.11);r=U(r,vec2(arm,CLOTH));
 float gl=cap(o,vec3(.96,-.26,0),vec3(1.1,-.46,-.1),.115,.09);r=U(r,vec2(gl,METAL));
 r=U(r,vec2(ell(o-vec3(1.13,-.52,-.12),vec3(.1,.1,.1)),DARK));
 vec3 w=o-vec3(1.13,-.52,-.14);w.xy=rot(-.2)*w.xy;w.yz=rot(.2)*w.yz;
 r=U(r,vec2(cap(w,vec3(0,-.2,0),vec3(0,.16,0),.032,.032),DARK));
 r=U(r,vec2(box(w-vec3(0,.18,0),vec3(.17,.03,.045),.02),GOLD));
 float bl=max(dot(abs(w.xz),normalize(vec2(1.,2.6)))-.055,abs(w.y-1.0)-.82);bl=max(bl,dot(vec2(abs(w.x),w.y-1.95),normalize(vec2(3.,1.))));r=U(r,vec2(bl,EYE));
 return r;}
#endif

#if KIND==5
// The hall: a vault of pillars, torches, and a gate burning at the far end.
#define GATE vec3(0,2.05,9.)
#define STONE 1.
vec2 map(vec3 p){vec3 o=p;p.x=abs(p.x);
 float z=mod(p.z-.6,3.2)-1.6;vec3 q=vec3(p.x-2.5,p.y,z);
 float a=atan(q.z,q.x),l=length(q.xz);
 float col=l-.44+.03*cos(a*12.);
 col=min(col,max(max(abs(q.x),abs(q.z))-.62,abs(p.y-.16)-.16)-.02);col=min(col,max(l-.58,abs(p.y-.42)-.09)-.02);
 col=min(col,max(max(abs(q.x),abs(q.z))-.62,abs(p.y-3.55)-.14)-.02);col=min(col,max(l-.57,abs(p.y-3.3)-.08)-.02);
 // Vault and ribs
 float v=2.62-length(vec2(p.x,(p.y-3.5)*1.15));float vault=p.y>3.5?v:10.;vault=p.y>3.5?vault:length(vec2(0.,3.5-p.y))+.1;
 float rib=max(abs(length(vec2(p.x,(p.y-3.5)*1.15))-2.5)-.17,max(abs(z)-.24,3.5-p.y));
 float wall=3.7-p.x;
 float bl=abs(mod(p.y+.35*step(.5,fract(p.z*.5)),.7)-.35);wall+=.03*smoothstep(.03,.0,bl);
 // Floor slabs
 vec2 t=abs(fract(o.xz*.62+.5)-.5);float groove=smoothstep(.03,.0,.5-max(t.x,t.y));
 float fl=p.y+groove*.04;
 float back=max(9.25-p.z,-(length(o.xy-GATE.xy)-1.72));
 float ring=length(vec2(length(o.xy-GATE.xy)-1.78,o.z-9.1))-.17-.03*cos(atan(o.y-2.05,o.x)*16.);
 float d=min(min(min(col,rib),min(vault,wall)),min(fl,min(back,ring)));
 vec2 r=vec2(d*.8,STONE);
 // Rubble, and torches on the pillars
 float ru=ell(p-vec3(1.55,.05,2.2),vec3(.3,.2,.26));ru=min(ru,ell(p-vec3(1.25,.02,2.55),vec3(.16,.11,.15)));ru=min(ru,ell(o-vec3(-1.5,.05,4.9),vec3(.34,.24,.3)));r=U(r,vec2(ru+(fbm(o*4.)-.45)*.1,STONE));
 vec3 k=vec3(p.x-1.93,p.y-2.05,z);r=U(r,vec2(max(length(k.xz)-.1-k.y*.45,abs(k.y)-.13)*.8,GOLD));r=U(r,vec2(cap(k,vec3(.02,0,0),vec3(.4,-.2,0),.03,.03),GOLD));
 vec3 m=k-vec3(0,.3,0);m.x+=sin(m.y*9.+p.z*3.)*.03;r=U(r,vec2(max(cap(m,vec3(0,-.12,0),vec3(0,.3,0),.11,.01),-1.)*.8,EYE));
 return r;}
vec3 normal(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float ao(vec3 p,vec3 n){float s=0.,k=1.;for(int i=1;i<6;i++){float h=.09*float(i);s+=(h-map(p+n*h).x)*k;k*=.7;}return clamp(1.-1.3*s,0.,1.);}
float shadow(vec3 p,vec3 l,float far){float s=1.,t=.06;for(int i=0;i<40;i++){float d=map(p+l*t).x;s=min(s,7.*d/t);t+=clamp(d,.03,.3);if(s<.01||t>far)break;}return clamp(s,0.,1.);}
vec3 shade(vec3 p,vec3 rd,float m){
 if(m==EYE)return vec3(1.7,1.05,.4);
 vec3 n=normal(p),c=vec3(0);float oc=ao(p,n);float q=.5;
 vec3 base=m==GOLD?vec3(.5,.32,.12):mix(vec3(.12,.13,.2),vec3(.34,.35,.46),q);
 vec3 g=GATE-vec3(0,0,.7)-p;float gd=length(g);g/=gd;
 c+=base*uTone*5.5*max(dot(n,g),0.)*shadow(p+n*.02,g,gd-.4)/(1.+gd*gd*.12);
 c+=uTone*.9*pow(max(dot(reflect(rd,n),g),0.),14.)/(1.+gd*.25)*(p.y<.1?1.:.3);
 for(int i=0;i<3;i++)for(int j=0;j<2;j++){vec3 t=vec3(j==0?1.85:-1.85,2.5,-1.+2.2-.0+float(i)*3.2)-p+vec3(0,0,1.);float td=length(t);t/=td;c+=base*vec3(1.,.5,.16)*1.5*(max(dot(n,t),0.)*.85+.15)/(.25+td*td);}
 c+=base*vec3(.1,.15,.34)*(.6+.4*n.y);
 return c*(.25+.75*oc);}
void main(){
 vec2 uv=(gl_FragCoord.xy+uShift)/uSize*2.-1.;uv.x*=uSize.x/uSize.y;
 vec3 ro=vec3(0,1.45,-3.1),rd=normalize(vec3(uv*.62+vec2(0,.02),1.));float t=.1;vec2 h;
 for(int i=0;i<200;i++){h=map(ro+rd*t);if(h.x<.002*t||t>16.)break;t+=h.x*.85;}
 vec3 p=ro+rd*t,c;
 if(p.z>9.28){vec2 w=(p.xy-GATE.xy);float r=length(w),a=atan(w.y,w.x);float s=fbm(vec3(cos(a+r*3.)*r*2.2,sin(a+r*3.)*r*2.2,1.));c=uTone*(.7+1.8*s)+vec3(1.)*pow(max(0.,1.-r/1.5),2.)*.8;}
 else{c=shade(p,rd,h.y);
  // Wet floor
  if(p.y<.12&&h.y==STONE){vec3 n=normalize(normal(p)+vec3(0,2.5,0)),r=reflect(rd,n);float s=.08;vec2 g;for(int i=0;i<70;i++){g=map(p+r*s);if(g.x<.006||s>12.)break;s+=g.x;}vec3 e=p+r*s;vec3 k=e.z>9.2?uTone*1.5:shade(e,r,g.y);c=mix(c,k,.34);}}
 // Glowing air
 float end=min(t,12.);vec3 air=vec3(0);for(int i=0;i<24;i++){vec3 q=ro+rd*end*(float(i)+.5)/24.;float d=length(q-GATE+vec3(0,0,.4));air+=uTone*.2/(1.+d*d*.55);vec3 k=vec3(abs(q.x)-1.9,q.y-2.45,mod(q.z-.6,3.2)-1.6);air+=vec3(1.,.45,.12)*.045/(.05+dot(k,k)*3.);}
 c+=air*end/24.;
 c=mix(c,uTone*.25,smoothstep(5.,14.,t)*.35);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 // Painted in flat steps, like an anime background.
 float l=max(max(c.r,c.g),c.b)+1e-4,k=sqrt(l)*9.;k=(floor(k)+smoothstep(.35,.65,fract(k)))/9.;c*=k*k/l;
 float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.3);
 oColor=vec4(clamp(c,0.,1.),1.);
 vec3 nn=p.z>9.28?vec3(0,0,-1):normal(p);oInk=vec4(nn.xy*.5+.5,clamp(t/16.,0.,1.),h.y/16.+.05);
}
#else
vec3 normal(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shadow(vec3 p,vec3 l){float s=1.,t=.04;for(int i=0;i<28;i++){float d=map(p+l*t).x;s=min(s,9.*d/t);t+=clamp(d,.02,.16);if(s<.01||t>2.6)break;}return clamp(s,0.,1.);}

void main(){
 vec2 uv=((gl_FragCoord.xy+uShift)/uSize*2.-1.);
 vec3 ro=vec3(0,CAMY,7.2),rd=normalize(vec3(uv*ZOOM,-7.2));
 ro.xz=rot(YAW)*ro.xz;rd.xz=rot(YAW)*rd.xz;ro.y+=LIFT;
 float t=4.6;vec2 h=vec2(0);bool hit=false;
 for(int i=0;i<220;i++){h=map(ro+rd*t);if(h.x<.0012){hit=true;break;}t+=h.x*.72;if(t>10.)break;}
 if(!hit){oColor=vec4(0);oInk=vec4(0);return;}
 vec3 p=ro+rd*t,n=normal(p),v=-rd;float m=h.y;
 mat2 cam=rot(YAW);
 vec3 key=normalize(vec3(-.55,.75,.65)),rl=normalize(vec3(.85,.3,-.55)),rr=normalize(vec3(-.9,.25,-.5));key.xz=cam*key.xz;rl.xz=cam*rl.xz;rr.xz=cam*rr.xz;
 float sh=shadow(p+n*.02,key);
 // Flat colours: shadow, base and light for each material.
 vec3 a,b,c;float gloss=1e3;
 if(m==ROCK){a=vec3(.1,.14,.33);b=vec3(.24,.35,.6);c=vec3(.5,.68,.9);}
 if(m==CRYSTAL){a=uTone*.62+vec3(.02,0.,.12);b=uTone*.85+.12;c=vec3(.93,1.,1.);gloss=30.;}
 if(m==METAL){a=vec3(.1,.1,.24);b=vec3(.25,.28,.5);c=vec3(.66,.72,.95);gloss=26.;}
 if(m==GOLD){a=vec3(.56,.24,.12);b=vec3(.96,.66,.2);c=vec3(1.,.95,.66);gloss=20.;}
 if(m==DARK){a=vec3(.03,.02,.08);b=vec3(.06,.05,.13);c=vec3(.3,.3,.5);gloss=40.;}
 if(m==CLOTH){if(KIND==4){a=vec3(.045,.07,.2);b=vec3(.09,.16,.38);c=vec3(.2,.36,.7);}else{a=vec3(.17,.1,.42);b=vec3(.35,.24,.76);c=vec3(.6,.48,.98);}}
 if(m==CAPE){a=vec3(.3,.02,.13);b=vec3(.68,.07,.2);c=vec3(.95,.2,.28);}
 if(m==FUR){a=vec3(.1,.07,.26);b=vec3(.25,.2,.5);c=vec3(.5,.42,.82);if(KIND==4){a=vec3(.09,.07,.2);b=vec3(.2,.17,.4);c=vec3(.42,.72,1.);}
  if(KIND==1&&p.z>.25&&p.y<.12-.2*abs(p.x)){a=vec3(.35,.3,.6);b=vec3(.72,.68,.93);c=vec3(.93,.92,1.);}}
 if(m==BONE){a=vec3(.56,.4,.5);b=vec3(.95,.86,.76);c=vec3(1.,1.,.96);}
 float li=dot(n,key)*(sh>.35?1.:0.);
 vec3 col=li>.22?b:a;
 if(li>.86||(gloss<900.&&pow(max(dot(n,normalize(key+v)),0.),gloss)*sh>.55))col=c;
 // Cragborn's cracks glow.
 if(KIND==0&&m==ROCK&&!(abs(p.x)<.42&&p.y>-.05)){float k=crack(p.xy*1.9+p.z*.7),w=.075*smoothstep(.34,.6,noise(p*1.6+4.));if(k<w)col=mix(uTone,vec3(1.),.4);else if(k<w*1.9)col=vec3(.04,.08,.24);}
 // A hard-edged back light in the gate's colour.
 float edge=1.-max(dot(n,v),0.);
 if(m!=DARK&&edge>.52&&dot(n,rl)>.3)col=mix(uTone,vec3(1.),.25);
 if(m!=DARK&&edge>.62&&dot(n,rr)>.35)col=mix(col,vec3(.5,.7,1.),.65);
 if(m==EYE)col=mix(uTone,vec3(1.),dot(n,v)>.45?.92:.35);
 oColor=vec4(col,1.);
 oInk=vec4(n.xy*.5+.5,clamp((t-4.6)/5.4,0.,1.),m/16.+.05);
}
#endif
