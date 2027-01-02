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
#define SKIN 11.
#define HIDE 12.
#define BELLY 13.
#define WING 14.
#define EDGE 15.
#define HERO (KIND==4||KIND==6)
// KIND 13 is Tala and 14 the Idle King, both from the main story.
// Gear from the shop. OUTFIT 0 the coat everyone starts with, 1 wanderer, 2 wolf, 3 eclipse, 4 sun.
// FORM 0 the man, 1 the woman: a softer face, narrower shoulders and a high ponytail. Same clothes and weapons.
// BLADE 0 blade of light, 1 kampilan, 2 kalis, 3 frost shard, 4 moon scythe, 5 dawn greatsword.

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
/** A flat outline given a thickness that thins toward its edge. */
float honed(float flat_,float z){return max((flat_+2.6*abs(z))/2.785,abs(z)-.05);}
// A ring of fur: points that hang from an oval of size `r`, `n` of them, `len` long.
float fringe(vec3 p,vec2 r,float n,float len,float fat,float seed){float a=atan(p.x/r.x,p.z/r.y),s=6.2832/n,c=floor(a/s+.5),d=9.;
 for(int i=-1;i<2;i++){float k=c+float(i),g=k*s+(hash(vec3(k,seed,2.))-.5)*s*.5,l=len*(.7+.6*hash(vec3(k,seed,1.)));vec3 o=vec3(sin(g)*r.x,0.,cos(g)*r.y),u=normalize(vec3(o.x,0.,o.z));
  d=min(d,cap(p,o*.9+vec3(0,.05,0),o+u*l*.34+vec3(.03,-l,0),fat,.004));}return d;}
// A woven cone hat, leaning by `tip`. `y` is its brim, `w` how wide and `t` how tall.
vec2 salakot(vec3 p,float y,float w,float t,float tip){p.y-=y;p.yz=rot(tip)*p.yz;float l=length(p.xz),k=clamp(p.y/t,0.,1.);
 vec2 r=vec2(max((l-w*(1.-k)*(1.-.22*sin(k*3.14))-.02)*.62,max(-p.y,p.y-t)*.8),BONE);
 r=U(r,vec2(length(vec2(l-w-.005,p.y+.005))-.03,GOLD));r=U(r,vec2(max(abs(l-w*.46)-.05,abs(p.y-t*.42)-.022),CAPE));
 return U(r,vec2(ell(p-vec3(0,t,0),vec3(.05,.1,.05)),GOLD));}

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
#ifdef BLADE
// What the hero holds. It lies under the body, so the hand closes around it.
vec2 map(vec3 p){vec3 w=p-vec3(1.13,-.52,-.14);
#if BLADE==4
 w.xy=rot(.02)*w.xy;
#elif BLADE==5||BLADE==3||BLADE==1
 w.xy=rot(-.1)*w.xy;
#else
 w.xy=rot(-.2)*w.xy;
#endif
 w.yz=rot(.2)*w.yz;
 vec2 r=vec2(cap(w,vec3(0,-.2,0),vec3(0,.16,0),.032,.032),DARK);
#if BLADE==0
 r=U(r,vec2(box(w-vec3(0,.18,0),vec3(.17,.03,.045),.02),GOLD));
 float bl=max(dot(abs(w.xz),normalize(vec2(1.,2.6)))-.055,abs(w.y-1.0)-.82);bl=max(bl,dot(vec2(abs(w.x),w.y-1.95),normalize(vec2(3.,1.))));r=U(r,vec2(bl,EYE));
#endif
#if BLADE==1
 // Narrow at the hand and broad at the end, with a horn on its back and a forked hilt.
 float f=max(-w.x-.1,w.x-.06-.13*(w.y-.2));f=max(f,.2-w.y);f=max(f,dot(w.xy-vec2(-.1,1.62),normalize(vec2(-.9,1.))));
 f=min(f,max(w.x+.05,-w.x-.26+1.1*abs(w.y-1.42+.5*(w.x+.1))));
 r=U(r,vec2(honed(f,w.z),EDGE));
 r=U(r,vec2(box(w-vec3(0,.19,0),vec3(.15,.035,.05),.02),GOLD));
 r=U(r,vec2(cap(w,vec3(0,-.18,0),vec3(-.13,-.36,0),.05,.03),GOLD));r=U(r,vec2(cap(w,vec3(0,-.18,0),vec3(.13,-.34,0),.05,.03),GOLD));
 r=U(r,vec2(cap(w,vec3(-.03,.3,.05),vec3(-.03,1.25,.05),.02,.02),GOLD));
#endif
#if BLADE==2
 // Waves like a flame.
 float y=w.y-.2,k=clamp(y/1.72,0.,1.);float x=w.x-.075*sin(y*9.2)*smoothstep(0.,.25,k)*(1.-.35*k);
 float f=max((abs(x)-.15*(1.-k*k*.86)-.07*smoothstep(.14,0.,y))*.72,max(-y,y-1.74));r=U(r,vec2(honed(f,w.z),EDGE));
 r=U(r,vec2(cap(vec3(abs(w.x),w.yz),vec3(0,.17,0),vec3(.2,.27,0),.045,.02),GOLD));
 r=U(r,vec2(length(w-vec3(0,-.24,0))-.065,GOLD));r=U(r,vec2(dot(abs(w-vec3(0,.2,.06)),normalize(vec3(1.3,1.,1.)))-.05,CRYSTAL));
#endif
#if BLADE==3
 // Grown, not forged.
 float f=shard(w,vec3(0,.14,0),vec3(.0,2.02,0),.17);f=min(f,shard(w,vec3(-.03,.2,.03),vec3(-.34,1.05,.03),.105));f=min(f,shard(w,vec3(.04,.22,.03),vec3(.2,.9,.04),.085));
 f=min(f,shard(w,vec3(-.02,.9,.03),vec3(-.24,1.5,.03),.075));r=U(r,vec2(f*.9,CRYSTAL));
 r=U(r,vec2(box(w-vec3(0,.16,0),vec3(.14,.05,.07),.02),METAL));r=U(r,vec2(shard(w,vec3(0,-.16,0),vec3(0,-.42,0),.06),CRYSTAL));
#endif
#if BLADE==4
 // A long staff that carries the moon.
 r=vec2(cap(w,vec3(0,-.95,0),vec3(0,1.86,0),.036,.03),DARK);
 vec2 c=w.xy-vec2(-.52,1.18);float f=max(length(c)-.83,-(length(c-vec2(-.1,-.24))-.8));f=max(f,-c.x*.75-c.y*.66-.42);f=max(f,-c.y-.02);
 r=U(r,vec2(honed(f*.9,w.z*.9),EDGE));
 r=U(r,vec2(box(w-vec3(0,1.62,0),vec3(.075,.17,.075),.03),GOLD));r=U(r,vec2(length(w-vec3(0,1.62,.08))-.055,CRYSTAL));
 r=U(r,vec2(shard(w,vec3(.0,1.7,0),vec3(.17,2.08,0),.06),EDGE));r=U(r,vec2(box(w-vec3(0,.3,0),vec3(.05,.04,.05),.02),GOLD));
#endif
#if BLADE==5
 // Broad enough to hide behind, split around a line of light.
 float f=max(abs(w.x)-.21-.05*smoothstep(.55,.25,w.y),.24-w.y);f=max(f,dot(vec2(abs(w.x),w.y-2.08),normalize(vec2(1.5,1.))));f=max(f,-box(vec3(abs(w.x)-.27,w.y-.62,0.),vec3(.07,.06,1.),.0));
 float slot=max(abs(w.x)-.045,abs(w.y-1.02)-.56);r=U(r,vec2(max(honed(f,w.z),-slot),EDGE));r=U(r,vec2(max(slot,abs(w.z)-.02),EYE));
 r=U(r,vec2(max(max(abs(slot-.02)-.02,abs(w.z)-.075),f+.02),GOLD));
 r=U(r,vec2(cap(vec3(abs(w.x),w.yz),vec3(0,.2,0),vec3(.28,.3,0),.06,.03),GOLD));r=U(r,vec2(length(w-vec3(0,.2,.07))-.06,CRYSTAL));r=U(r,vec2(length(w-vec3(0,-.25,0))-.075,GOLD));
#endif
 return r;}
#else
#if FORM==1
float lock4(vec3 p,vec3 a,vec3 b,float w){return cap(p,a,b,w,.004);}
#endif
// The hero from behind. What the right hand holds is drawn apart, under BLADE.
vec2 map(vec3 p){p.y-=.014*sw(0.);vec3 o=p;float an=atan(o.x,o.z);
 float low=smoothstep(.45,-1.4,o.y);
 float fold=(sin(an*8.+o.y*1.5+.5*sw(0.))*.06+sin(an*4.-o.y*2.+uT)*.06)*low;
 float sh=ell(o-vec3(0,.38,0),vec3(.62,.27,.34));
 // Head and swept hair
 float h=ell(o-vec3(0,1.,.02),vec3(.27,.33,.3));
#if FORM==0
 for(int i=0;i<15;i++){float k=float(i),a=k*2.399,y=1.-k/9.;vec3 dir=normalize(vec3(cos(a)*1.,y*.9+.25,sin(a)*.9-.25));
  vec3 st=vec3(0,1.02,0)+dir*vec3(.2,.24,.22);h=smin(h,cap(o,st,st+dir*.27+vec3(.05+.045*sin(uT+k),.03+.05*y,-.05),.115,.004),.035);}
#else
 h=ell(o-vec3(0,1.01,.02),vec3(.28,.34,.31));
 for(int i=0;i<6;i++){float k=float(i),x=(k-2.5)*.1;vec3 st=vec3(x*1.5,.98,.16);h=smin(h,lock4(o,st,vec3(x*2.1,.66-.06*mod(k,2.),.2),.1),.05);}
#endif
#if OUTFIT==1
 h=max(h,o.y-1.12);
#endif
#if OUTFIT==2
 h=1e3;
#endif
#if FORM==1
 // The ponytail: high and tied, or low under a hat or a hood.
#if OUTFIT==1||OUTFIT==2
 vec3 t0=vec3(-.04,.74,.3),t1=vec3(-.1,.45,.52),t2=vec3(-.18,-.1,.7),t3=vec3(-.06,-.75,.86);
#else
 vec3 t0=vec3(-.06,1.26,.2),t1=vec3(-.34,1.44,.34),t2=vec3(-.62,.82,.5),t3=vec3(-.36,-.42,.72);
#endif
 vec3 w4=o;w4.x+=.03*sin(o.y*5.+1.);
 float tl=smin(cap(w4,t0,t1,.07,.12),cap(w4,t1,t2,.12,.15),.12);tl=smin(tl,lock4(w4,t2,t3,.15),.08);tl=smin(tl,lock4(w4,t2+vec3(-.06,.1,0),t3+vec3(-.34,.3,-.04),.12),.05);tl=smin(tl,lock4(w4,t2+vec3(.05,.1,0),t3+vec3(.16,.42,-.02),.1),.05);
 h=min(h,tl);
#endif
 vec3 whole=o;
#if FORM==1
 o.x*=1.+.15*smoothstep(.75,.45,o.y);
#endif
 float cl=cap(o,vec3(0,.3,.02),vec3(-.06,-1.9,.16),.44,.78);
#if FORM==1
 sh=ell(o-vec3(0,.38,0),vec3(.62,.27,.34));cl+=.1*exp(-pow((o.y+.25)/.32,2.));
#endif
 float d=smin(sh,cl,.16)+fold;
 vec2 r=vec2(d*.8,CLOTH);r=U(r,vec2(h*.8,FUR));
 // Raised collar, and a line of light down the coat
 float col=max(abs(length(o.xz*vec2(1.,1.1))-.27-(o.y-.5)*.25)-.022,abs(o.y-.62)-.15);r=U(r,vec2(col,CLOTH));
 r=U(r,vec2(max(abs(length(o.xz*vec2(1.,1.1))-.27-(o.y-.5)*.25)-.026,abs(o.y-.765)-.012),EYE));
#if OUTFIT!=2
 if(o.z<0.)r=U(r,vec2(max(d-.012,max(abs(abs(o.x+.02)-.13-.1*low)-.011,abs(o.y+.75)-.95))*.8,EYE));
#endif
 vec3 q=o;q.x=abs(q.x);
#if OUTFIT==0
 float pl=ell(q-vec3(.64,.4,0),vec3(.25,.2,.28));pl=max(pl,-(q.y-.3));pl=min(pl,max(ell(q-vec3(.72,.27,0),vec3(.22,.18,.25)),-(q.y-.16)));r=U(r,vec2(pl,METAL));
 r=U(r,vec2(max(abs(ell(q-vec3(.64,.4,0),vec3(.255,.205,.285))),abs(q.y-.32)-.018)-.006,GOLD));
#endif
#if OUTFIT==1
 r=U(r,salakot(o-vec3(0,0,.02),1.05,.66,.52,.16));
 // Wide sleeves, a shawl over the shoulders and a sash.
 float sl=ell(q-vec3(.66,.3,0),vec3(.24,.27,.27));r=U(r,vec2(sl,CLOTH));
 float hem=.03+.05*sin(an*6.);float shawl=max(d-.05,abs(o.y-.28-hem)-.24);r=U(r,vec2(shawl*.7,CAPE));r=U(r,vec2(max(abs(d-.055)-.014,abs(o.y-.05-hem)-.02)*.7,GOLD));
 r=U(r,vec2(max(d-.045,abs(o.y+.44+.1*o.x)-.085)*.7,CAPE));r=U(r,vec2(max(d-.06,abs(o.y+.44+.1*o.x)-.018)*.7,GOLD));
 r=U(r,vec2(cap(o,vec3(-.2,-.46,.66),vec3(-.34,-1.3,.86),.07,.1),CAPE));r=U(r,vec2(cap(o,vec3(-.2,-.46,.66),vec3(-.12,-1.14,.84),.06,.08),CAPE));
#endif
#if OUTFIT==2
 // A wolf's pelt: a hood with ears, and a ragged mantle.
 float hd=ell(o-vec3(0,1.,.03),vec3(.38,.42,.4));hd=smin(hd,cap(o,vec3(0,.8,.12),vec3(0,.5,.2),.3,.28),.12);
 hd=smin(hd,cap(q,vec3(.2,1.22,.02),vec3(.35,1.66,-.02),.15,.01),.06);hd=smin(hd,fringe(o-vec3(0,.98,.04),vec2(.37,.4),13.,.2,.09,3.),.03);hd=smin(hd,fringe(o-vec3(0,1.2,.05),vec2(.32,.35),11.,.18,.08,7.),.03);r=U(r,vec2(hd*.75,HIDE));
 r=U(r,vec2(cap(q,vec3(.22,1.27,.12),vec3(.33,1.54,.06),.075,.005),DARK));
 float mn=ell(o-vec3(0,.36,0),vec3(.8,.24,.44));mn=smin(mn,fringe(o-vec3(0,.36,0),vec2(.8,.44),22.,.36,.14,1.),.05);r=U(r,vec2(mn*.7,HIDE));
 float m2=fringe(o-vec3(0,.1,0),vec2(.78,.47),19.,.4,.15,5.);r=U(r,vec2(m2*.7,BELLY));
 // The dark stripe down a wolf's back.
 r=U(r,vec2(max(min(hd,mn)-.012,abs(o.x-.03*sin(o.y*22.))-.075)*.7,BELLY));
#endif
#if OUTFIT==3
 // Night plate: horns, spikes, and shards down the spine.
 float pl=max(ell(q-vec3(.68,.38,0),vec3(.33,.25,.32)),-(q.y-.28+.12*(q.x-.6)));pl=min(pl,max(ell(q-vec3(.75,.24,0),vec3(.27,.21,.28)),-(q.y-.1)));r=U(r,vec2(pl,METAL));
 r=U(r,vec2(max(abs(ell(q-vec3(.68,.38,0),vec3(.335,.255,.325))),abs(q.y-.3+.12*(q.x-.6))-.018)-.006,EYE));
 float sp=shard(q,vec3(.62,.5,0),vec3(.8,1.02,0),.1);sp=min(sp,shard(q,vec3(.84,.42,0),vec3(1.16,.74,0),.08));r=U(r,vec2(sp,METAL));
 for(int i=0;i<4;i++){float y=.28-float(i)*.36;r=U(r,vec2(shard(o,vec3(0.,y-.08,.42+float(i)*.06),vec3(0.,y+.2,.68+float(i)*.06),.085),CRYSTAL));}
 float hn=cap(q,vec3(.22,1.12,0),vec3(.5,1.2,0),.085,.065);hn=smin(hn,cap(q,vec3(.5,1.2,0),vec3(.54,1.66,-.02),.065,.005),.05);r=U(r,vec2(hn*.9,DARK));
 r=U(r,vec2(max(abs(cap(q,vec3(.22,1.12,0),vec3(.5,1.2,0),.095,.075)),abs(q.x-.38)-.02)-.004,EYE));
#endif
#if OUTFIT==4
 // Sunlit white: gold shoulders with feathers, and a halo.
 float pl=max(ell(q-vec3(.66,.38,0),vec3(.29,.24,.3)),-(q.y-.28));pl=min(pl,max(ell(q-vec3(.74,.25,0),vec3(.24,.2,.27)),-(q.y-.12)));r=U(r,vec2(pl,GOLD));
 for(int i=0;i<4;i++){float k=float(i);vec3 e=q-vec3(.7,.44-k*.05,.1);e.xy=rot(-.12-k*.36)*e.xy;float l=.72-k*.1;r=U(r,vec2(max(ell(e-vec3(0,l*.5,0),vec3(.085,l*.5,.03)),-e.y)*.8,BONE));}
 vec3 z=o-vec3(0,1.06,.42);float l=length(z.xy);r=U(r,vec2(length(vec2(l-.5,z.z))-.026,GOLD));
 float ra=mod(atan(z.y,z.x)+.196,.3927)-.196;vec2 y=l*vec2(cos(ra),sin(ra));r=U(r,vec2(max(max(abs(y.y)-.05*clamp((.7-y.x)/.16,0.,1.),abs(y.x-.62)-.08),abs(z.z)-.02)*.8,GOLD));
 float stole=max(d-.02,abs(abs(o.x)-.24-.1*low)-.05);if(o.z>0.)r=U(r,vec2(max(stole,abs(o.y+.7)-1.)*.75,GOLD));
#endif
 o=whole;
#if FORM==1
 
#if OUTFIT!=2
 vec3 tie=w4-t0-vec3(-.05,.035,.03);tie.xy=rot(-.55)*tie.xy;r=U(r,vec2(max(length(tie.yz)-.125,abs(tie.x)-.035)*.8,GOLD));
#endif
 float arm=cap(o,vec3(.64,.22,0),vec3(.98,-.3,.0),.12,.095);
#else
 float arm=cap(o,vec3(.76,.2,0),vec3(.98,-.3,.0),.14,.11);
#endif
 r=U(r,vec2(arm,CLOTH));
 float gl=cap(o,vec3(.96,-.26,0),vec3(1.1,-.46,-.1),.115,.09);r=U(r,vec2(gl,METAL));
 r=U(r,vec2(ell(o-vec3(1.13,-.52,-.12),vec3(.1,.1,.1)),DARK));
 return r;}
#endif
#endif
#if KIND==6
// The hero's portrait. LOOK 0 vanguard: twin swords. 1 ranger: bow and scarf. 2 sentinel: heavy armour.
float lock_(vec3 p,vec3 a,vec3 b,float w){return cap(p*vec3(1.,1.,1.),a,b,w,.004);}
vec2 map(vec3 p){vec3 o=p;vec3 q=p;q.x=abs(q.x);
 // Face
#if FORM==1
 float f=ell(o-vec3(0,.38,0),vec3(.42,.48,.44));
 f=smin(f,ell(vec3(sqrt(o.x*o.x+.006),o.yz)-vec3(.08,.05,.17),vec3(.18,.18,.22)),.16);
 f=smin(f,ell(o-vec3(0,-.09,.25),vec3(.065,.07,.1)),.13);
 f=smin(f,cap(o,vec3(0,.2,.43),vec3(0,.145,.475),.01,.022),.05);
 const float neck=.145;
#else
 float f=ell(o-vec3(0,.36,0),vec3(.43,.5,.45));
 f=smin(f,ell(q-vec3(.1,.02,.16),vec3(.22,.2,.24)),.16);
 f=smin(f,ell(o-vec3(0,-.11,.24),vec3(.09,.09,.12)),.12);
 f=smin(f,cap(o,vec3(0,.24,.43),vec3(0,.13,.5),.012,.03),.05);
 const float neck=.19;
#endif
 vec2 r=vec2(f,SKIN);
 r=U(r,vec2(ell(q-vec3(.43,.2,-.02),vec3(.06,.13,.09)),SKIN));
 r=U(r,vec2(cap(o,vec3(0,0,-.05),vec3(0,-.5,-.08),neck,neck+.02),SKIN));
 // Hair: a cap, swept spikes, and a fringe
 float h=ell(o-vec3(0,.5,-.1),vec3(.5,.5,.5));h=max(h,-(o.y-.62+.9*max(0.,-o.z+.12)+(o.z>.12?0.:-.0)));
 h=min(h,max(ell(o-vec3(0,.42,-.16),vec3(.5,.56,.46)),o.z-.02));
#if FORM==0
 for(int i=0;i<13;i++){float k=float(i),a=-1.75+k*.29;float l=.34+.17*hash(vec3(k,3.,1.));vec3 st=vec3(sin(a)*.38,.56+cos(a)*.36,-.12+.1*sin(k*2.)),e=st+vec3(sin(a+.22)*l,cos(a+.22)*l*.95,-.1);h=smin(h,lock_(o,st,e,.19),.04);}
 for(int i=0;i<7;i++){float k=float(i),x=-.36+k*.12;float l=.3+.14*hash(vec3(k,9.,2.))+(i==0||i==6?.24:0.)-(i==3?.02:0.);vec3 st=vec3(x*.9,.82-abs(x)*.25,.3-abs(x)*.5),e=vec3(x*1.16+.05,.8-l-abs(x)*.25,.5-abs(x)*.62);h=smin(h,lock_(o,st,e,.115),.07);}
 h=smin(h,lock_(q,vec3(.42,.5,-.02),vec3(.5,-.06,.06),.11),.02);
#else
 // A smooth crown, a fringe swept to one side, and long locks beside the face.
 h=min(h,ell(o-vec3(0,.53,-.1),vec3(.5,.5,.5)));h=max(h,-ell(o-vec3(0,.3,.42),vec3(.42,.52,.4)));
 for(int i=0;i<8;i++){float k=float(i),x=-.38+k*.109;float l=.25+.12*hash(vec3(k,7.,2.))+.3*abs(x);vec3 st=vec3(x*.5+.12,.96-abs(x)*.16,.2-abs(x)*.3),m=vec3(x*1.+.02,.79-x*x*1.3,.46-abs(x)*.5),e=vec3(x*1.2-.07,.79-l-abs(x)*.2,.5-abs(x)*.6);h=smin(h,cap(o,st,m,.1,.1),.05);h=smin(h,lock_(o,m,e,.1),.05);}
 h=smin(h,cap(q,vec3(.43,.55,.02),vec3(.47,.05,.1),.1,.08),.05);h=smin(h,lock_(q,vec3(.47,.05,.1),vec3(.38,-.42,.24),.08),.04);
#endif
#if OUTFIT==1
 h=max(h,(o.y-.72-o.z*.2));
#endif
#if OUTFIT==2
 h=max(h,ell(o-vec3(0,.36,.05),vec3(.6,.62,.66)));
#endif
#if FORM==1
 vec3 w6=o;w6.x+=.03*sin(o.y*6.);
#if OUTFIT==1||OUTFIT==2
 // Under a hat or a hood the hair falls over one shoulder.
 h=min(h,smin(cap(w6,vec3(.44,.2,-.05),vec3(.5,-.35,.2),.12,.15),lock_(w6,vec3(.5,-.35,.2),vec3(.34,-1.25,.56),.15),.06));
#else
 float tl=smin(cap(w6,vec3(.1,.95,-.4),vec3(.42,1.16,-.48),.13,.17),cap(w6,vec3(.42,1.16,-.48),vec3(.86,.72,-.42),.17,.21),.16);
 tl=smin(tl,cap(w6,vec3(.86,.72,-.42),vec3(.94,.1,-.36),.21,.18),.14);tl=smin(tl,lock_(w6,vec3(.94,.1,-.36),vec3(.74,-.62,-.24),.18),.08);tl=smin(tl,lock_(w6,vec3(.9,.45,-.4),vec3(1.2,-.3,-.34),.15),.05);tl=smin(tl,lock_(w6,vec3(.84,.35,-.36),vec3(.66,-.2,-.28),.13),.05);
 h=min(h,tl);
 vec3 tie=o-vec3(.2,1.02,-.43);tie.xy=rot(-.55)*tie.xy;r=U(r,vec2(max(length(tie.yz)-.19,abs(tie.x)-.05)*.8,GOLD));
#endif
 float slim=1.+.2*smoothstep(-.2,-.55,p.y);o.x*=slim;q.x*=slim;
#endif
 r=U(r,vec2(h*.85,FUR));
 // Coat, collar and its line of light
 float sh=ell(o-vec3(0,-.95,-.1),vec3(1.06,.5,.46));sh=smin(sh,ell(o-vec3(0,-1.5,-.05),vec3(.85,.8,.5)),.2);
 sh=smax(sh,-cap(o,vec3(0,-.45,.5),vec3(0,-1.5,.62),.16,.05),.03);
 r=U(r,vec2(sh,CLOTH));
 float cr=.34+(o.y+.5)*.34+.06*smoothstep(.2,.5,o.z);float co=max(abs(length(o.xz*vec2(1.,.95)-vec2(0,-.06))-cr)-.028,abs(o.y+.4)-.2);co=max(co,o.z-.12-abs(o.x)*1.1-(.0-o.y-.2)*.5);
 r=U(r,vec2(co*.8,CLOTH));
 float li=max(abs(length(o.xz*vec2(1.,.95)-vec2(0,-.06))-cr)-.036,abs(o.y+.205)-.016);li=max(li,o.z-.12-abs(o.x)*1.1-(.0-o.y-.2)*.5);r=U(r,vec2(li*.8,EYE));
#if OUTFIT==1
 r=U(r,salakot(o-vec3(0,0,-.04),.72,.86,.5,-.2));
 r=U(r,vec2(ell(q-vec3(.98,-.86,0),vec3(.4,.42,.42)),CLOTH));
 float an=atan(o.x,o.z),dr=max(sh-.045,abs(o.y+.72-.04*sin(an*7.))-.2);r=U(r,vec2(max(dr,-(length(o.xz)-.38))*.7,CAPE));
 r=U(r,vec2(max(max(abs(sh-.05)-.014,abs(o.y+.93-.04*sin(an*7.))-.02),-(length(o.xz)-.38))*.7,GOLD));
#endif
#if OUTFIT==2
 float hd=ell(o-vec3(0,.42,-.14),vec3(.64,.66,.62));hd=smin(hd,fringe(o-vec3(0,.5,-.1),vec2(.6,.52),17.,.3,.12,3.),.04);hd=smin(hd,fringe(o-vec3(0,.16,-.1),vec2(.56,.5),15.,.34,.13,8.),.04);
 hd=smax(hd,-ell(o-vec3(0,.26,.44),vec3(.48,.56,.64)),.03);
 hd=smin(hd,cap(q,vec3(.36,.86,-.12),vec3(.58,1.27,-.16),.19,.012),.08);r=U(r,vec2(hd*.7,HIDE));
 r=U(r,vec2(cap(q,vec3(.395,.91,.0),vec3(.55,1.15,-.09),.095,.008),CAPE));
 float mn=ell(o-vec3(0,-.66,-.08),vec3(1.,.26,.5));mn=smin(mn,fringe(o-vec3(0,-.64,-.06),vec2(1.,.5),24.,.42,.17,1.),.06);mn=max(mn,-cap(o,vec3(0,-.3,.5),vec3(0,-1.3,.85),.17,.12));r=U(r,vec2(mn*.7,HIDE));
 float m2=fringe(o-vec3(0,-.94,-.06),vec2(1.02,.52),21.,.46,.18,5.);r=U(r,vec2(max(m2,-cap(o,vec3(0,-.3,.5),vec3(0,-1.5,.85),.15,.1))*.7,BELLY));
 // A cord of fangs.
 for(int i=0;i<5;i++){float x=float(i-2)*.095,y=-.68+x*x*2.2;r=U(r,vec2(cap(o,vec3(x,y,.5-x*x),vec3(x*.9,y-.15,.53-x*x),.036,.005),BONE));}
#endif
#if OUTFIT==3
 for(int i=0;i<2;i++){float k=float(i);vec3 a=q-vec3(.95+k*.14,-.68-k*.24,.02);a.xy=rot(-.2)*a.xy;float pl=ell(a,vec3(.48-k*.04,.35,.46));pl=max(pl,-(a.y+.08));r=U(r,vec2(pl,METAL));r=U(r,vec2(max(abs(ell(a,vec3(.49-k*.04,.36,.47))),abs(a.y+.05)-.026)-.008,EYE));}
 float sp=shard(q,vec3(.76,-.46,0.),vec3(.9,.2,-.1),.12);sp=min(sp,shard(q,vec3(1.04,-.5,0.),vec3(1.36,.04,-.08),.11));
#if LOOK!=2
 r=U(r,vec2(sp,METAL));
#endif
 float hn=cap(q,vec3(.34,.74,.02),vec3(.66,.84,.02),.1,.085);hn=smin(hn,cap(q,vec3(.66,.84,.02),vec3(.74,1.34,-.04),.085,.006),.06);r=U(r,vec2(hn*.9,DARK));
 r=U(r,vec2(max(abs(cap(q,vec3(.34,.74,.02),vec3(.66,.84,.02),.11,.095)),abs(q.x-.55)-.024)-.004,EYE));
 float br=ell(o-vec3(0,-1.25,.06),vec3(.72,.62,.46));r=U(r,vec2(br,METAL));vec3 g=o-vec3(0,-.98,.5);r=U(r,vec2(dot(abs(g),normalize(vec3(1.3,1.,1.)))-.1,CRYSTAL));
#endif
#if OUTFIT==4
 float pl=max(ell(q-vec3(.94,-.72,0),vec3(.42,.32,.42)),-(q.y+.86));pl=min(pl,max(ell(q-vec3(1.04,-.92,0),vec3(.38,.3,.4)),-(q.y+1.06)));r=U(r,vec2(pl,GOLD));
 for(int i=0;i<4;i++){float k=float(i);vec3 e=q-vec3(.9,-.58-k*.06,-.14);e.xy=rot(-.02-k*.34)*e.xy;float l=.94-k*.13;r=U(r,vec2(max(ell(e-vec3(0,l*.5,0),vec3(.115,l*.5,.035)),-e.y)*.8,BONE));}
 vec3 z=o-vec3(0,.44,-.62);float l=length(z.xy);r=U(r,vec2(length(vec2(l-.78,z.z))-.032,GOLD));
 float ra=mod(atan(z.y,z.x)+.196,.3927)-.196;vec2 y=l*vec2(cos(ra),sin(ra));r=U(r,vec2(max(max(abs(y.y)-.06*clamp((1.06-y.x)/.2,0.,1.),abs(y.x-.94)-.1),abs(z.z)-.02)*.8,GOLD));
 r=U(r,vec2(max(sh-.025,abs(abs(o.x)-.3+.1*(o.y+.6))-.05)*.75,GOLD));r=U(r,vec2(dot(abs(o-vec3(0,-.72,.42)),normalize(vec3(1.2,1.,1.)))-.075,CRYSTAL));
#endif
#if LOOK==0
#if OUTFIT==0
 float pl=ell(q-vec3(.92,-.72,0),vec3(.42,.3,.42));pl=max(pl,-(q.y+.86));r=U(r,vec2(pl,METAL));
 r=U(r,vec2(max(abs(ell(q-vec3(.92,-.72,0),vec3(.43,.31,.43))),abs(q.y+.83)-.03)-.008,GOLD));
 r=U(r,vec2(max(abs(ell(q-vec3(.92,-.72,0),vec3(.43,.31,.43))),abs(q.x-.84-.2*(q.y+.7))-.022)-.008,GOLD));
#endif
 // Crossed hilts behind
 vec3 w=q-vec3(.98,.3,-.55);w.xy=rot(-.62)*w.xy;
 r=U(r,vec2(cap(w,vec3(0,0,0),vec3(0,.52,0),.055,.05),CAPE));r=U(r,vec2(box(w-vec3(0,-.03,0),vec3(.24,.05,.07),.03),GOLD));r=U(r,vec2(length(w-vec3(0,.58,0))-.085,GOLD));
 r=U(r,vec2(max(dot(abs(w.xz),normalize(vec2(1.,2.)))-.075,abs(w.y+.9)-.85),METAL));
#endif
#if LOOK==1
 // Scarf over the chin, and the bow
#if OUTFIT<2
 float sc=length(vec2(length(o.xz*vec2(1.,.92)-vec2(0,.02))-.36,(o.y+.27-.05*sin(atan(o.x,o.z)*3.))*.8))-.145;sc=smin(sc,length(vec2(length(o.xz*vec2(1.,.92)-vec2(0,.02))-.44,(o.y+.45)*.9))-.13,.03);
 r=U(r,vec2(sc*.8,CAPE));
 r=U(r,vec2(cap(o,vec3(-.42,-.4,.28),vec3(-.62,-1.3,.5),.13,.17)+.02*sin(o.y*12.),CAPE));
#endif
 vec3 b=o-vec3(.55,.1,-.6);b.xy=rot(-.3)*b.xy;float bw=length(vec2(length(b.xy-vec2(-.75,0))-1.5,b.z))-.05-.03*smoothstep(.35,.0,abs(b.y));bw=max(bw,abs(b.y)-1.2);r=U(r,vec2(bw*.8,GOLD));
 r=U(r,vec2(max(length(vec2(b.x-.17,b.z))-.012,abs(b.y)-1.18),EYE));
 for(int i=0;i<3;i++){float k=float(i);vec3 a=vec3(-.72-k*.15,-.4,-.5),e=vec3(-1.02-k*.17,.62-k*.14,-.55);r=U(r,vec2(cap(o,a,e,.022,.022),BONE));vec3 d=o-e;d.xy=rot(-.28)*d.xy;r=U(r,vec2(box(d,vec3(.075-abs(d.y)*.15,.14,.012),.01),CAPE));}
#endif
#if LOOK==2
#if OUTFIT==0
 for(int i=0;i<2;i++){float k=float(i);vec3 a=q-vec3(.94+k*.16,-.68-k*.26,.02);a.xy=rot(-.25)*a.xy;float pl=ell(a,vec3(.5-k*.04,.37,.47));pl=max(pl,-(a.y+.08));r=U(r,vec2(pl,METAL));r=U(r,vec2(max(abs(ell(a,vec3(.51-k*.04,.38,.48))),abs(a.y+.05)-.03)-.008,GOLD));}
#endif
#if OUTFIT!=3
 float sp;
#endif
 const float root=OUTFIT==0?0.:.2;
 sp=shard(q,vec3(.8,-.42-root,0.),vec3(.98,.22,-.1),.13);sp=min(sp,shard(q,vec3(1.08,-.5-root,0.),vec3(1.42,-.02,-.08),.11));r=U(r,vec2(sp,CRYSTAL));
#if OUTFIT==0
 float go=max(abs(length(o.xz*vec2(1.,.95)-vec2(0,-.04))-.44-(o.y+.5)*.1)-.05,abs(o.y+.52)-.15);r=U(r,vec2(go-.01,METAL));r=U(r,vec2(max(abs(length(o.xz*vec2(1.,.95)-vec2(0,-.04))-.44-(o.y+.5)*.1)-.066,abs(o.y+.375)-.022)-.006,GOLD));
 float br=ell(o-vec3(0,-1.25,.06),vec3(.72,.62,.46));r=U(r,vec2(br,METAL));vec3 g=o-vec3(0,-.98,.5);r=U(r,vec2(dot(abs(g),normalize(vec3(1.3,1.,1.)))-.1,EYE));
#endif
#endif
 return r;}
/** Eyes, brows and mouth are drawn on, as in anime. */
#if FORM==1
vec3 face(vec3 p,vec3 col){
 if(p.z<.1)return col;vec3 ink=vec3(.07,.03,.12);float s=p.x<0.?-1.:1.;vec2 e=vec2(abs(p.x)-.18,p.y-.235);
 float lid=.08-e.x*e.x*4.6+e.x*.2;float low=-.072+e.x*e.x*4.;
 if(e.y<lid&&e.y>low&&abs(e.x)<.114){col=vec3(.98,.97,1.);vec2 i=e-vec2(s*.01-.008,.002);float d=length(i*vec2(1.15,.85));
  if(d<.075)col=mix(vec3(.05,.2,.62),uTone,smoothstep(.05,-.06,i.y));if(d<.075&&d>.064)col=vec3(.04,.06,.26);if(d<.028)col=vec3(.03,.03,.15);
  if(length(i-vec2(-.022,.036))<.02||length(i-vec2(.024,-.03))<.01)col=vec3(1.);if(e.y>lid-.022)col=mix(col,vec3(.2,.16,.42),.5);}
 if(abs(e.y-lid)<.014+.012*smoothstep(-.1,.12,e.x)&&e.x>-.117&&e.x<.142)col=ink;
 if(e.x>.1&&e.x<.17&&abs(e.y-lid-(e.x-.1)*.6)<.012)col=ink;
 if(abs(e.y-low)<.005&&e.x>-.01&&e.x<.09)col=ink;
 float bro=.158+e.x*.26-e.x*e.x*1.3;if(abs(e.y-bro)<.013*smoothstep(.17,-.09,e.x)+.004&&e.x>-.105&&e.x<.145)col=vec3(.16,.06,.18);
 if(abs(p.y-.01-p.x*p.x*2.2)<.0085&&abs(p.x-.004)<.066)col=vec3(.66,.14,.24);
 if(abs(p.y-.1)<.022&&abs(abs(p.x)-.27)<.06&&fract((p.x+p.y*.6)*26.)<.34)col=vec3(.98,.5,.48);
 return col;}
#else
vec3 face(vec3 p,vec3 col){
 if(p.z<.1)return col;vec3 ink=vec3(.05,.03,.12);float s=p.x<0.?-1.:1.;vec2 e=vec2(abs(p.x)-.185,p.y-.245);
 float lid=.072-e.x*e.x*4.+e.x*.22;float low=-.062+e.x*e.x*3.+e.x*.1;
 bool in_=e.y<lid&&e.y>low&&abs(e.x+.005)<.118;
 if(in_){col=vec3(.97,.98,1.);vec2 i=e-vec2(s*.012-.012,.004);float d=length(i*vec2(1.25,.85));
  if(d<.066)col=mix(vec3(.05,.2,.62),uTone,smoothstep(.05,-.06,i.y));if(d<.066&&d>.056)col=vec3(.03,.06,.25);if(d<.026)col=vec3(.02,.03,.14);
  if(length(i-vec2(s*-.02,.034))<.017)col=vec3(1.);if(e.y>lid-.022)col=mix(col,vec3(.12,.16,.42),.55);}
 if(abs(e.y-lid)<.013+.009*smoothstep(-.1,.12,e.x)&&e.x>-.12&&e.x<.145)col=ink;
 if(abs(e.y-low)<.006&&e.x>-.02&&e.x<.11)col=ink;
 float bro=.155+e.x*.34-e.x*e.x*.9;if(abs(e.y-bro)<.02*smoothstep(.17,-.09,e.x)+.004&&e.x>-.115&&e.x<.16)col=ink;
 if(abs(p.y+.005-p.x*p.x*1.2)<.0075&&abs(p.x-.008)<.075)col=vec3(.35,.1,.12);
 return col;}
#endif
#endif

#if KIND==13
// Tala, keeper of the lanterns: long pale hair, a star in it, a night-blue hood and a lantern of starlight.
float lock_(vec3 p,vec3 a,vec3 b,float w){return cap(p,a,b,w,.004);}
vec2 map(vec3 p){vec3 o=p;vec3 q=p;q.x=abs(q.x);
 float f=ell(o-vec3(0,.38,0),vec3(.42,.48,.44));
 f=smin(f,ell(vec3(sqrt(o.x*o.x+.006),o.yz)-vec3(.08,.05,.17),vec3(.18,.18,.22)),.16);
 f=smin(f,ell(o-vec3(0,-.09,.25),vec3(.065,.07,.1)),.13);
 f=smin(f,cap(o,vec3(0,.2,.43),vec3(0,.145,.475),.01,.022),.05);
 vec2 r=vec2(f,SKIN);
 r=U(r,vec2(ell(q-vec3(.42,.2,-.02),vec3(.055,.12,.08)),SKIN));
 r=U(r,vec2(cap(o,vec3(0,0,-.05),vec3(0,-.5,-.08),.145,.17),SKIN));
 // Hair: a smooth crown, a soft fringe swept to one side, and long locks over the shoulders.
 float h=ell(o-vec3(0,.5,-.08),vec3(.5,.49,.5));h=max(h,-(o.y-.6+.9*max(0.,-o.z+.12)));
 h=min(h,max(ell(o-vec3(0,.34,-.18),vec3(.52,.64,.44)),o.z-.02));
 for(int i=0;i<8;i++){float k=float(i),x=-.38+k*.109;float l=.27+.1*hash(vec3(k,4.,2.))+.16*abs(x)*2.;vec3 st=vec3(x*.5+.1,.93-abs(x)*.16,.2-abs(x)*.3),m=vec3(x*1.05,.74-abs(x)*.2,.46-abs(x)*.5),e=vec3(x*1.18-.05,.76-l-abs(x)*.2,.5-abs(x)*.6);h=smin(h,cap(o,st,m,.1,.1),.05);h=smin(h,lock_(o,m,e,.1),.05);}
 for(int i=0;i<3;i++){float k=float(i);vec3 a=vec3(.43+k*.03,.5-k*.05,.04-k*.1),b=vec3(.5+k*.07,-.25,.1-k*.1),e=vec3(.4+k*.12,-1.02-k*.12,.42-k*.09);float w=.02*sin(o.y*7.+k*2.);h=smin(h,cap(q-vec3(w,0,0),a,b,.12,.14),.05);h=smin(h,lock_(q-vec3(w,0,0),b,e,.14),.05);}
 r=U(r,vec2(h*.8,FUR));
 // The star she wears.
 vec3 z=o-vec3(-.3,.83,.33);z.xz=rot(.5)*z.xz;z.xy=rot(.2)*z.xy;float sa=atan(z.y,z.x),sr=length(z.xy);float five=mod(sa+.6283,1.2566)-.6283;vec2 sp=sr*vec2(cos(five),abs(sin(five)));r=U(r,vec2(max(dot(sp-vec2(.17,0.),normalize(vec2(.62,1.)))*.9,abs(z.z)-.03)*.7,GOLD));
 // Hood thrown back, cloak, and a collar of gold.
 float hd=ell(o-vec3(0,-.34,-.32),vec3(.72,.42,.42));hd=smax(hd,-ell(o-vec3(0,-.1,-.1),vec3(.5,.42,.46)),.05);
 float sh=ell(o-vec3(0,-.98,-.1),vec3(.86,.5,.42));sh=smin(sh,ell(o-vec3(0,-1.6,-.05),vec3(.84,.9,.5)),.25);sh=smin(sh,hd,.1);
 float fold=.02*sin(atan(o.x,o.z)*16.)*smoothstep(-.8,-1.4,o.y);
 float gap=cap(o,vec3(0,-.5,.5),vec3(0,-1.9,.7),.13,.26);
 r=U(r,vec2(smax(sh+fold,-gap,.03)*.8,CLOTH));
 r=U(r,vec2(max(max(abs(sh+fold)-.03,abs(gap-.03)-.032),-(o.z-.05))*.8,GOLD));
 r=U(r,vec2(ell(o-vec3(0,-1.35,-.02),vec3(.6,.9,.42)),CAPE));
 r=U(r,vec2(dot(abs(o-vec3(0,-.66,.38)),normalize(vec3(1.3,1.,1.)))-.085,CRYSTAL));
 // The lantern hangs from her staff.
 vec3 w=o-vec3(1.12,0,.1);r=U(r,vec2(cap(w,vec3(.12,-2.,0),vec3(.12,.78,0),.04,.035),WING));
 float hook=max(abs(length(w.xy-vec2(-.03,.78))-.15)-.028,-(w.y-.76));hook=max(hook,abs(w.z)-.03);r=U(r,vec2(hook*.9,GOLD));
 vec3 l=w-vec3(-.18,.3,.0);float la=abs(l.y)-.26;
 r=U(r,vec2(cap(l,vec3(0,.34,0),vec3(0,.5,0),.02,.02),GOLD));
 float six=max(abs(l.x)*.866+abs(l.z)*.5,abs(l.z));
 r=U(r,vec2(max(six-.15-.05*l.y,la+.05),EYE));
 float bars=max(max(abs(six-.165-.05*l.y)-.02,la),min(abs(abs(l.x)-.0)-.018,abs(abs(l.x)-.17)-.022));r=U(r,vec2(bars*.8,GOLD));
 r=U(r,vec2(max(six-.235+max(0.,l.y-.24)*1.5,abs(l.y-.29)-.06)*.7,GOLD));r=U(r,vec2(max(six-.2,abs(l.y+.25)-.045)*.8,GOLD));
 // The hand that holds it.
 vec3 a=o-vec3(1.22,-.72,.12);r=U(r,vec2(cap(o,vec3(.72,-1.2,.05),vec3(1.1,-.86,.16),.25,.17),CLOTH));r=U(r,vec2(max(abs(cap(o,vec3(.72,-1.2,.05),vec3(1.1,-.86,.16),.26,.18)),abs(dot(o-vec3(1.07,-.885,.16),normalize(vec3(.38,.34,.1))))-.028)-.006,GOLD));
 float hn=ell(a-vec3(-.03,0,.03),vec3(.11,.12,.09));for(int i=0;i<4;i++){float k=float(i);hn=smin(hn,cap(a,vec3(-.1,.085-k*.06,.1),vec3(.09,.075-k*.06,.1),.034,.03),.015);}r=U(r,vec2(hn,SKIN));
 return r;}
vec3 face(vec3 p,vec3 col){
 if(p.z<.1||p.x>.6)return col;vec3 ink=vec3(.07,.03,.12);float s=p.x<0.?-1.:1.;vec2 e=vec2(abs(p.x)-.18,p.y-.235);
 float lid=.083-e.x*e.x*5.+e.x*.14;float low=-.075+e.x*e.x*4.;
 if(e.y<lid&&e.y>low&&abs(e.x)<.112){col=vec3(.98,.97,1.);vec2 i=e-vec2(s*.01-.008,.002);float d=length(i*vec2(1.15,.85));
  if(d<.075)col=mix(vec3(.52,.2,.08),vec3(1.,.72,.2),smoothstep(.05,-.06,i.y));if(d<.075&&d>.064)col=vec3(.3,.1,.08);if(d<.028)col=vec3(.2,.05,.06);
  if(length(i-vec2(-.022,.036))<.02||length(i-vec2(.024,-.03))<.01)col=vec3(1.);if(e.y>lid-.022)col=mix(col,vec3(.3,.16,.34),.5);}
 if(abs(e.y-lid)<.014+.012*smoothstep(-.1,.12,e.x)&&e.x>-.115&&e.x<.14)col=ink;
 // Lashes at the outer corner.
 if(e.x>.1&&e.x<.165&&abs(e.y-lid-(e.x-.1)*.55)<.011)col=ink;
 if(abs(e.y-low)<.005&&e.x>-.01&&e.x<.09)col=ink;
 float bro=.165+e.x*.08-e.x*e.x*1.6;if(abs(e.y-bro)<.011&&e.x>-.1&&e.x<.13)col=vec3(.42,.36,.58);
 // A small smile, and a little colour in the cheeks.
 if(abs(p.y-.015-p.x*p.x*2.4)<.0075&&abs(p.x)<.07)col=vec3(.55,.12,.2);
 if(abs(p.y-.1)<.022&&abs(abs(p.x)-.27)<.06&&fract((p.x+p.y*.6)*26.)<.34)col=vec3(.98,.5,.48);
 return col;}
#endif

#if KIND==14
// The Idle King: an empty robe under a broken crown, too bored to lift its own head.
vec2 map(vec3 p){vec3 o=p;
 // The head leans on the fist.
 vec3 h=o-vec3(.1,.42,.12);h.xy=rot(.3)*h.xy;
 float hood=ell(h,vec3(.5,.58,.52));hood=smin(hood,cap(h,vec3(0,.3,-.2),vec3(0,-.5,-.34),.36,.5),.2);hood=smin(hood,cap(h,vec3(0,.02,.4),vec3(0,-.52,.34),.12,.1)+.12,.1);
 hood=smax(hood,-ell(h-vec3(0,-.03,.46),vec3(.33,.46,.42)),.05);
 float an=atan(o.x,o.z),fold=.045*sin(an*11.+o.y*1.5)*smoothstep(-.3,-1.2,o.y);
 float body=ell(o-vec3(0,-.72,-.15),vec3(1.12,.55,.52));body=smin(body,cap(o,vec3(0,-.7,-.15),vec3(0,-2.2,-.1),.72,1.15),.3)+fold;
 vec2 r=vec2(smin(hood,body,.12)*.6,CLOTH);
 r=U(r,vec2(ell(h-vec3(0,.0,.04),vec3(.4,.5,.4)),DARK));
 // Half-closed eyes: two thin lines of cold light.
 for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 e=h-vec3(s*.15,.04,.415);e.xy=rot(-s*.16)*e.xy;float ey=max(ell(e,vec3(.105,.06,.05)),e.y-.006);r=U(r,vec2(ey,EYE));}
 // The crown, with one point snapped off.
 vec3 c=h-vec3(0,.43,-.02);c.yz=rot(-.12)*c.yz;float cl=length(c.xz)-.43-c.y*.16;r=U(r,vec2(max(abs(cl)-.035,abs(c.y)-.085)*.8,BONE));
 for(int i=0;i<9;i++){float k=float(i),a=k*.698+.1;vec3 d=vec3(sin(a),0,cos(a));float tall=i==1?.16:.42+.3*hash(vec3(k,2.,3.));r=U(r,vec2(shard(c,d*.44,d*(.5+tall*.22)+vec3(0,tall,0),.085),BONE));}
 r=U(r,vec2(dot(abs(c-vec3(0,0,.47)),normalize(vec3(1.3,1.,1.)))-.085,CRYSTAL));
 // A heavy ruff of grey fur.
 float m=ell(o-vec3(0,-.42,-.12),vec3(.95,.24,.5));m=smin(m,fringe(o-vec3(0,-.42,-.1),vec2(.92,.5),22.,.4,.17,2.),.06);m=max(m,-ell(o-vec3(.1,.0,.45),vec3(.3,.36,.45)));r=U(r,vec2(m*.7,FUR));
 // The arm that holds the head up, its elbow on the arm of the throne.
 vec3 el=vec3(1.0,-1.28,.62),wr=vec3(.7,-.3,.62);
 float ar=cap(o,el,wr,.31,.18);ar=smin(ar,cap(o,vec3(1.1,-.75,-.05),el,.34,.31),.1);ar+=.02*sin(o.y*15.);r=U(r,vec2(ar*.8,CLOTH));
 r=U(r,vec2(max(abs(cap(o,el,wr,.325,.195)),abs(dot(o-mix(el,wr,.93),normalize(wr-el)))-.045)-.006,GOLD));
 vec3 a=o-vec3(.63,-.1,.62);a.xy=rot(.25)*a.xy;float hn=ell(a,vec3(.15,.15,.12));
 for(int i=0;i<4;i++){float k=float(i);vec3 k0=vec3(-.02-k*.005,.12-k*.075,.1),k1=vec3(-.17,.12-k*.07,.06);hn=smin(hn,cap(a,vec3(.1,.11-k*.075,.03),k0,.045,.05),.02);hn=smin(hn,cap(a,k0,k1,.048,.036),.02);}
 r=U(r,vec2(hn*.9,METAL));
 // The other hand hangs over the edge.
 vec3 b=o-vec3(-1.02,-1.02,.5);r=U(r,vec2((cap(o,vec3(-1.02,-.72,-.05),vec3(-1.05,-1.05,.42),.34,.27)+.02*sin(o.y*15.))*.8,CLOTH));
 for(int i=0;i<4;i++){float k=float(i);vec3 k0=vec3(-.13+k*.09,-.16,.16),k1=vec3(-.14+k*.095,-.42-.05*sin(k*1.2),.12);r=U(r,vec2(min(cap(b,vec3(-.08+k*.05,0,.05),k0,.07,.05),cap(b,k0,k1,.05,.018)),METAL));}
 r=U(r,vec2(dot(abs(o-vec3(.05,-.74,.5)),normalize(vec3(1.2,1.,1.)))-.1,CRYSTAL));
 return r;}
#endif

#if KIND==7
// Painted night: moon, clouds, peaks and pines. GATE_ON adds the great gate and its road.
vec2 map(vec3 p){return vec2(1.);}
float tri(float x,float seed){float i=floor(x),f=fract(x);return mix(hash(vec3(i,seed,1.)),hash(vec3(i+1.,seed,1.)),f);}
float ridge(float x,float s){return tri(x,s)*.6+tri(x*2.3+4.,s+1.)*.28+tri(x*5.7,s+2.)*.12;}
vec3 peaks(vec3 c,vec2 u,float base,float tall,float wide,float seed,vec3 dark,vec3 light_,float snow){
 float x=u.x*wide+seed*7.,h=base+tall*ridge(x,seed);if(u.y>h)return c;
 // The lit side of each peak is found from which way its edge runs, a little lower for each step down.
 float down=h-u.y,lean=ridge(x+down*wide*.55+.05,seed)-ridge(x+down*wide*.55-.05,seed);float jag=tri(u.y*26.+x*3.,seed+5.)*.03;
 vec3 r=lean+jag>.01?light_:dark;if(snow>0.&&down<tall*snow*(.35+.9*tri(x*9.,seed+8.)))r=lean+jag>.01?vec3(.86,.94,1.):vec3(.45,.58,.88);
 return mix(r,mix(vec3(.16,.3,.66),uTone,.25),smoothstep(h-tall*.2,base-.35,u.y)*.55);}
float pines(vec2 u,float base,float n,float size,float seed){float d=0.;for(int k=0;k<2;k++){float x=u.x*n+float(k)*.5+seed;float i=floor(x),f=fract(x)-.5+(hash(vec3(i,seed,3.))-.5)*.3;float t=size*(.6+.6*hash(vec3(i,seed,4.+float(k))));float y=(u.y-base)/t;float w=(1.-y)*.34*(.62+.38*(1.-fract(y*5.)));if(y<1.&&abs(f)<w)d=1.;}return u.y<base?1.:d;}
#if SCENE>0
// Places in the main story, painted in flat steps of colour.
vec3 steps_(vec3 c){return floor(c*26.)/26.;}
vec3 stars(vec3 c,vec2 u,float lo){vec2 g=fract(u*17.)-.5,id=floor(u*17.);float st=hash(vec3(id,2.));g-=vec2(hash(vec3(id,5.)),hash(vec3(id,6.)))*.6-.3;if(st>.66&&u.y>lo){float z=.05+.09*fract(st*31.);if(abs(g.x)+abs(g.y)<z*.6||min(abs(g.x),abs(g.y))<.008&&max(abs(g.x),abs(g.y))<z*1.4)return vec3(.9,.94,1.);}return c;}
vec3 moon(vec3 c,vec2 m,float r){float d=length(m)/r;c+=vec3(.12,.18,.36)*(.55*step(d,1.75)+.5*step(d,1.35));if(d<1.){c=vec3(.95,.97,1.);if(length(m-vec2(-.24,.1)*r)>r)c=vec3(.7,.79,.98);if(length(m-vec2(.34,.3)*r)<.16*r||length(m-vec2(-.17,-.34)*r)<.22*r||length(m-vec2(.4,-.2)*r)<.1*r)c=vec3(.79,.87,1.);}return c;}
vec3 clouds(vec3 c,vec2 u,float y,float thick,vec3 lit,vec3 dark,float seed){vec2 v=vec2(u.x*1.5+seed,(u.y-y)*5.);float n=fbm(vec3(v,seed))+thick-abs(v.y)*.13;if(n>.6)return fbm(vec3(v+vec2(.12,.3),seed))+thick-abs(v.y+.3)*.13>.6?dark:lit;return c;}
// A lantern on a post: everything warm in the story is lit by one.
vec3 lantern(vec3 c,vec2 u,vec2 at,float k){vec2 q=(u-at)/k;float d=length(q-vec2(0,.0));c+=vec3(1.,.6,.2)*(.16*step(d,1.5)+.2*step(d,.95)+.2*step(d,.55));if(abs(q.x+.3)<.045&&q.y<.55&&q.y>-2.1)c=vec3(.05,.04,.13);if(abs(q.y-.5)<.045&&q.x>-.34&&q.x<.05)c=vec3(.05,.04,.13);if(abs(q.x)<.02&&q.y>.2&&q.y<.5)c=vec3(.05,.04,.13);
 if(abs(q.x)<.19-.1*max(0.,q.y)&&abs(q.y)<.27){c=vec3(.16,.08,.1);if(abs(q.x)<.13&&abs(q.y)<.2)c=q.x<-.02?vec3(1.,.97,.8):vec3(1.,.78,.3);if(abs(q.x)<.014)c=vec3(.16,.08,.1);}return c;}
// A house on stilts with a steep roof of palm leaves.
vec3 hut(vec3 c,vec2 u,vec2 at,float k,float warm){vec2 q=(u-at)/k;float a=abs(q.x);vec3 ink=vec3(.035,.03,.11);
 if(q.y<0.&&q.y>-.42&&(abs(a-.52)<.045||abs(a-.15)<.04))c=ink;
 if(a<.66&&q.y>-.05&&q.y<.5){c=q.x<.1?vec3(.34,.19,.2):vec3(.21,.12,.19);if(fract(q.x*9.)<.1)c*=.72;if(q.y<.03)c=ink;vec2 w=vec2(a-.34,q.y-.24);if(abs(w.x)<.15&&abs(w.y)<.13){c=vec3(1.,.74,.3)*warm;if(w.y<-.02-w.x*.4)c=vec3(1.,.9,.58)*warm;if(abs(w.x)<.017||abs(w.y)<.014)c=ink;}if(a<.115&&q.y<.36)c=vec3(.95,.55,.2)*warm;}
 float ro=1.02-(q.y-.38)*.92;if(q.y>.38-.05*fract(q.x*7.)&&q.y<1.22&&a<ro){c=q.x<-.06*(q.y)?vec3(.62,.42,.3):vec3(.36,.22,.26);float row=fract(q.y*6.+.1*sin(q.x*30.));if(row<.16)c*=.7;if(q.y<.46)c*=.62;if(a>ro-.05)c=ink;}
 if(abs(q.x)<.34&&abs(q.y-1.2)<.05)c=vec3(.2,.11,.16);return c;}
void main(){
 vec2 u=(gl_FragCoord.xy/uSize)*2.-1.;vec3 c=vec3(0);
#if SCENE==1
 c=mix(vec3(.62,.27,.5),vec3(.07,.06,.27),smoothstep(-.35,.65,u.y));c=steps_(c);c=stars(c,u,.25);c=moon(c,u-vec2(-.34,.6),.2);
 c=clouds(c,u,.3,.15,vec3(.98,.56,.58),vec3(.4,.2,.5),3.1);c=clouds(c,u,.02,.13,vec3(1.,.66,.52),vec3(.56,.26,.5),7.7);
 c=peaks(c,u,-.22,.62,1.1,3.,vec3(.16,.12,.38),vec3(.36,.24,.58),.25);
 if(pines(u,-.3,9.,.3,2.)>.5)c=vec3(.11,.08,.27);
 c=hut(c,u,vec2(-.27,-.33),.17,.95);c=hut(c,u,vec2(.34,-.36),.2,1.);
 if(u.y<-.4+.03*sin(u.x*4.))c=vec3(.13,.13,.32);
 c=hut(c,u,vec2(-.74,-.5),.34,1.);c=hut(c,u,vec2(.86,-.54),.37,1.);
 if(u.y<-.62+.04*sin(u.x*3.+1.)){c=vec3(.09,.09,.25);if(fract(tri(u.x*40.,3.)+u.y*9.)<.12)c=vec3(.13,.15,.36);}
 {float y=-.4-u.y;if(y>0.){float w=.05+y*.42,x=u.x-.1*sin(y*5.);if(abs(x)<w){c=abs(x)<w*.8?vec3(.42,.28,.42):vec3(.28,.18,.35);if(fract(x/w*2.5+step(.5,fract(y*9.)))*w<.012)c=vec3(.28,.18,.35);}}}
 c=lantern(c,u,vec2(-.3,-.42),.15);c=lantern(c,u,vec2(.36,-.58),.22);
#endif
#if SCENE==2
 c=steps_(mix(vec3(.1,.34,.44),vec3(.03,.09,.24),smoothstep(-.4,1.,u.y)+.35*abs(u.x)));
 {float a=(u.x+.25-(u.y-1.2)*.28);float ray=fract(a*2.3+.1*tri(a*9.,2.));if(ray<.35&&u.y>-.5)c+=vec3(.1,.22,.2)*(1.-abs(u.x)*.6);}
 for(int k=0;k<4;k++){float q=float(k),n=5.5-q*1.15,x=u.x*n+q*3.7+.5*q,i=floor(x),f=fract(x)-.5;float w=(.1+.1*hash(vec3(i,q,1.)))*(1.+.6*smoothstep(-.2,-.75-q*.05,u.y))+.014*sin(u.y*23.+i*3.);float off=(hash(vec3(i,q,7.))-.5)*.5+(u.y*.08)*(hash(vec3(i,q,8.))-.5);
  vec3 t=mix(vec3(.08,.26,.38),vec3(.02,.05,.15),q/3.);bool mid=q>1.5&&abs((i+.5+off-q*3.7-.5*q)/n)<.42;
  float ground=-.42-q*.13+.03*sin(u.x*5.+q*2.);if(!mid&&abs(f-off)<w&&u.y>ground-.06){c=t;if(f-off<-w*.45)c=t*1.7+vec3(.0,.03,.04);if(q>1.&&fract(u.y*6.+tri(u.y*9.+i,4.)*1.4)<.08)c=t*.6;}
  if(u.y<ground)c=t*(1.1-.1*q)+vec3(0,.015,.0);
  float leaf=fbm(vec3(u*vec2(4.,5.)+q*5.,q));if(u.y>.52+q*.12-.5*(leaf-.3)-.14*abs(u.x))c=leaf>.52?t*1.35:t;}
 {float y=-.44-u.y;if(y>0.){float w=.06+y*.55,x=u.x-.12*sin(y*6.);if(abs(x)<w)c=abs(x)<w*.75?vec3(.13,.3,.38):vec3(.07,.18,.28);}}
 for(int i=0;i<16;i++){float k=float(i);vec2 e=vec2(hash(vec3(k,1.,4.))*1.8-.9,hash(vec3(k,2.,4.))*1.1-.65);float d=length(u-e);c+=vec3(.5,.8,.3)*.16*step(d,.03);if(d<.009)c=vec3(.92,1.,.6);}
 c=lantern(c,u,vec2(.34,-.34),.2);
#endif
#if SCENE==3
 float line=-.16;vec2 v=u;bool wet=u.y<line;if(wet){v.y=line+(line-u.y)*1.15;v.x+=.018*sin(u.y*90.+2.*sin(u.x*9.))*(.4+(line-u.y)*2.);}
 c=steps_(mix(vec3(.14,.26,.58),vec3(.03,.04,.17),smoothstep(-.3,.9,v.y)));c=stars(c,v,.1);c=moon(c,v-vec2(.1,.5),.24);
 c=clouds(c,v,.24,.14,vec3(.55,.64,.95),vec3(.2,.25,.57),4.4);c=peaks(c,v,-.3,.66,1.2,6.,vec3(.1,.14,.4),vec3(.25,.38,.76),.3);
 if(pines(v,-.2,12.,.24,4.)>.5)c=vec3(.05,.1,.27);
 if(wet){c=c*.68+vec3(.01,.05,.13);float y=line-u.y;if(fract(u.x*(3.-y*2.)+tri(floor(y*26./(1.+y)),3.)*7.)<.16&&fract(y*26./(1.+y))<.22)c=vec3(.5,.72,1.);}
 // An old stone bridge.
 {float top=-.13-.16*u.x*u.x*1.4,a=(u.x+1.5)*1.6,i=floor(a),f=fract(a)-.5,arch=-.33+.15*sqrt(max(0.,1.-f*f*6.3));bool st=u.y<top&&(u.y>arch||abs(f)>.397)&&u.y>-.52;if(st){c=u.y>top-.045?vec3(.5,.57,.84):vec3(.2,.24,.5);vec2 b=vec2(u.x*9.+.5*mod(floor(u.y*16.),2.),u.y*16.);if(u.y<top-.045&&(fract(b.x)<.07||fract(b.y)<.12))c=vec3(.1,.12,.32);if(u.y>=arch&&u.y<arch+.03&&abs(f)<.42)c=vec3(.36,.43,.7);}
  if(u.y>top&&u.y<top+.075&&fract(u.x*8.)<.2)c=vec3(.2,.24,.5);if(abs(u.y-top-.08)<.014)c=vec3(.5,.57,.84);}
 if(u.y<-.74+.05*sin(u.x*4.)+.1*abs(u.x)){c=vec3(.05,.07,.2);if(u.y>-.77+.05*sin(u.x*4.)+.1*abs(u.x))c=vec3(.15,.22,.45);}
 if(pines(u,-.92,10.,.24,9.)>.5&&abs(u.x)>.45)c=vec3(.025,.04,.13);
 c=lantern(c,u,vec2(-.36,.13),.14);c=lantern(c,u,vec2(.44,.11),.14);
#endif
#if SCENE==4
 c=steps_(mix(vec3(.42,.56,.82),vec3(.1,.16,.42),smoothstep(-.3,.95,u.y)));c=clouds(c,u,.72,.17,vec3(.72,.8,.98),vec3(.3,.4,.7),2.2);
 {float x=abs(u.x-.04),d=.95-x*1.75-.1*tri(u.x*9.,3.)-.04*tri(u.x*31.,5.);if(u.y<d){float e=u.x-.04+.14*(tri(u.y*7.,8.)-.5)+.05*tri(u.y*24.,3.);c=e<0.?vec3(.42,.55,.87):vec3(.19,.27,.58);float sn=.9*(d-u.y)+.0;if(sn<.2+.25*tri(u.x*13.,9.)||fract(u.y*3.5+e*2.+tri(u.x*12.,2.)*.7)<.2)c=e<0.?vec3(.95,.98,1.):vec3(.58,.7,.95);c=mix(c,vec3(.42,.56,.82),smoothstep(.15,-.5,u.y)*.7);}}
 c=peaks(c,u,-.5,.66,1.7,3.,vec3(.16,.24,.52),vec3(.36,.5,.82),.5);
 {float x=abs(u.x)+.05*tri(u.y*9.,1.);float w=.52+.2*u.y+.05*tri(u.y*21.,6.);if(x>w&&u.y<.8){bool l=u.x<0.;c=l?vec3(.11,.16,.4):vec3(.16,.23,.5);float s=fract(u.y*2.7+(l?1.:-1.)*u.x*1.3+.3*tri(x*9.,4.));if(s<.24)c=l?vec3(.55,.66,.92):vec3(.86,.93,1.);if(s>.24&&s<.3)c=vec3(.06,.09,.26);if(x<w+.02)c=vec3(.5,.63,.92);}}
 if(u.y<-.46-.06*cos(u.x*3.)){c=vec3(.72,.82,.99);if(fbm(vec3(u*vec2(3.,9.),2.))>.5)c=vec3(.88,.95,1.);float y=-.46-u.y,w=.07+y*.5,x=u.x-.1*sin(y*7.);if(abs(x)<w)c=abs(x)<w*.7?vec3(.48,.6,.88):vec3(.58,.7,.95);}
 c=lantern(c,u,vec2(-.28,-.28),.16);c=lantern(c,u,vec2(.38,-.46),.24);
 for(int k=0;k<3;k++){float q=7.+float(k)*5.;vec2 g=u*q+vec2(float(k)*3.+u.y*1.5,0.),i=floor(g);g=fract(g)-.5-(vec2(hash(vec3(i,1.)),hash(vec3(i,2.)))-.5)*.7;if(hash(vec3(i,3.))>.5&&length(g)<.07)c=vec3(1.);}
#endif
#if SCENE==5
 vec2 s=u-vec2(0,.02);float d=length(s),a=atan(s.y,s.x);c=mix(vec3(1.,.72,.36),vec3(.2,.24,.62),smoothstep(-.05,.95,u.y+.25*abs(u.x)));c=mix(c,vec3(.95,.4,.45),.5*smoothstep(.45,.0,abs(u.y-.34-.1*abs(u.x))));c=steps_(c);
 if(fract(a*3.82+.1)<.5&&s.y>-.05)c+=vec3(.13,.1,.03);c+=vec3(.2,.16,.05)*(step(d,.52)+step(d,.38));if(d<.27)c=vec3(1.,.97,.8);if(d<.27&&length(s-vec2(-.03,.03))>.25)c=vec3(1.,.86,.5);
 c=clouds(c,u,.66,.15,vec3(1.,.8,.66),vec3(.72,.4,.58),5.2);c=clouds(c,u,.32,.1,vec3(1.,.9,.7),vec3(.86,.46,.5),8.4);
 c=peaks(c,u,-.28,.42,1.5,4.,vec3(.42,.24,.5),vec3(.95,.55,.5),.2);
 // A sea of clouds below the summit.
 for(int k=0;k<4;k++){float q=float(k),y=-.08-q*.13,x=u.x*(2.6-q*.35)+q*1.7;float top=y+.1*abs(sin(x*2.1))*(.5+.5*tri(x,q))+.045*abs(sin(x*6.3+q))-.02;if(u.y<top){vec3 w=mix(vec3(1.,.82,.66),vec3(.5,.34,.62),q/3.);c=u.y>top-.035?min(vec3(1.),w*1.25):w;}}
 {float top=-.42-.55*abs(u.x)*abs(u.x)-.1*tri(u.x*6.,3.)*abs(u.x)*2.;if(u.y<top){c=vec3(.2,.13,.36);float f=fract(u.x*3.+u.y*2.+tri(u.y*11.,5.)*.5);if(f<.3)c=vec3(.31,.2,.46);if(u.y>top-.05)c=vec3(1.,.8,.6);if(u.y<=top-.05&&u.y>top-.075)c=vec3(.62,.36,.5);}}
 c=lantern(c,u,vec2(-.38,-.24),.2);c=lantern(c,u,vec2(.48,-.27),.2);
#endif
 oColor=vec4(clamp(c,0.,1.),1.);oInk=vec4(.5,.5,.5,.5);}
#else
void main(){
 vec2 u=(gl_FragCoord.xy/uSize)*2.-1.;vec3 c=mix(vec3(.1,.22,.55),vec3(.03,.035,.16),smoothstep(-.5,.9,u.y));
 c=mix(c,vec3(.3,.2,.62),.55*smoothstep(.55,.0,abs(u.y+.02)));
 c=floor(c*26.)/26.;
 vec2 g=fract(u*17.)-.5,id=floor(u*17.);float st=hash(vec3(id,2.));vec2 o=vec2(hash(vec3(id,5.)),hash(vec3(id,6.)))*.6-.3;g-=o;if(st>.66&&u.y>-.1){float z=.05+.09*fract(st*31.);if(abs(g.x)+abs(g.y)<z*.6||min(abs(g.x),abs(g.y))<.008&&max(abs(g.x),abs(g.y))<z*1.4)c=vec3(.85,.94,1.);}
 // Moon
 vec2 m=u-MOON;float md=length(m);c+=vec3(.14,.24,.5)*.55*step(md,.5)+vec3(.16,.24,.42)*.5*step(md,.39);
 if(md<.29){c=vec3(.93,.97,1.);if(length(m-vec2(-.07,.03))>.29)c=vec3(.66,.78,.98);if(length(m-vec2(.1,.09))<.045||length(m-vec2(-.05,-.1))<.065||length(m-vec2(.12,-.06))<.03)c=vec3(.76,.86,1.);}
 // Clouds in two flat tones
 for(int k=0;k<3;k++){float q=float(k);vec2 v=vec2(u.x*1.5+q*3.1,(u.y-.5+q*.27)*5.5);float n=fbm(vec3(v,q*4.))+.16*(1.-abs(v.y)*.8);if(n>.6){float n2=fbm(vec3(v+vec2(.12,.3),q*4.))+.16*(1.-abs(v.y+.3)*.8);c=n2>.6?vec3(.2,.24,.56)+q*.03:vec3(.5,.58,.92);}}
 c=peaks(c,u,-.32,.75,1.25,2.,vec3(.1,.15,.42),vec3(.24,.37,.76),.34);
 c=peaks(c,u,-.52,.55,1.9,5.,vec3(.06,.09,.28),vec3(.14,.23,.54),.16);
#if GATE_ON
 // The gate: a ring of carved stone around moving light
 vec2 w=(u-vec2(0,.02))*vec2(1.12,.84);float l=length(w),an=atan(w.y,w.x);
 c+=uTone*(.5*step(l,.78)+.5*step(l,.68))*.3;
 if(l<.6){c=vec3(.1,.13,.3);float bl=fract(an*3.8197+.5);if(l>.475&&l<.585){bool up=dot(normalize(w),vec2(-.5,.85))>.1;c=up?vec3(.5,.6,.88):vec3(.22,.27,.54);if(l>.56)c=up?vec3(.78,.88,1.):vec3(.34,.4,.7);if(bl<.07)c=vec3(.05,.06,.18);if(abs(bl-.53)<.1&&abs(l-.52)<.02)c=uTone*.6+.4;}}
 if(l<.45){float s=fbm(vec3(cos(an+l*7.)*l*6.,sin(an+l*7.)*l*6.,3.)),b=s+.28-l*.75;c=vec3(.05,.2,.62);if(b>.36)c=mix(uTone,vec3(.1,.35,.9),.5);if(b>.5)c=uTone;if(b>.64)c=vec3(.82,.96,1.);}
 if(l<.472&&l>.45)c=vec3(.9,.98,1.);
#endif
 bool clear=GATE_ON==1&&abs(u.x)<.4;
 if(!clear&&pines(u,-.58,13.,.3,1.)>.5)c=vec3(.05,.1,.27);
 if(!clear&&pines(u,-.74,8.,.42,7.)>.5)c=vec3(.03,.05,.16);
#if GATE_ON
 if(u.y<-.44){float ro_=.3+(-.44-u.y)*.62+.02*tri(u.y*40.,2.);if(abs(u.x)<ro_){float q=abs(u.x)/ro_;c=vec3(.07,.13,.36);if(q<.72)c=vec3(.11,.24,.58);if(q<.34+.1*tri(u.y*30.,4.))c=mix(uTone,vec3(.1,.3,.8),.4);float yy=1./(-.25-u.y);if(fract(yy*2.6)<.07*yy*.5||abs(fract(u.x/ro_*2.+.5*step(.5,fract(yy*1.3)))-.5)<.014)c*=.55;if(q>.965)c=uTone*.7+.3;}}
#endif
 oColor=vec4(c,1.);oInk=vec4(.5,.5,.5,.5);}
#endif
#else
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
 if(m==SKIN){a=vec3(.8,.47,.42);b=vec3(1.,.77,.63);c=vec3(1.,.77,.63);}
 if(m==CLOTH){if(HERO){a=vec3(.045,.07,.2);b=vec3(.09,.16,.38);c=vec3(.2,.36,.7);}else{a=vec3(.17,.1,.42);b=vec3(.35,.24,.76);c=vec3(.6,.48,.98);}}
 if(m==CAPE){a=vec3(.3,.02,.13);b=vec3(.68,.07,.2);c=vec3(.95,.2,.28);}
 if(m==FUR){a=vec3(.1,.07,.26);b=vec3(.25,.2,.5);c=vec3(.5,.42,.82);if(HERO&&FORM==1){a=vec3(.17,.05,.18);b=vec3(.36,.13,.33);c=vec3(.95,.55,.78);}else if(HERO){a=vec3(.09,.07,.2);b=vec3(.2,.17,.4);c=vec3(.42,.72,1.);}
  if(KIND==1&&p.z>.25&&p.y<.12-.2*abs(p.x)){a=vec3(.35,.3,.6);b=vec3(.72,.68,.93);c=vec3(.93,.92,1.);}}
 if(m==BONE){a=vec3(.56,.4,.5);b=vec3(.95,.86,.76);c=vec3(1.,1.,.96);}
#if KIND==4||KIND==6
 if(m==EDGE){a=vec3(.3,.4,.62);b=vec3(.74,.84,.97);c=vec3(1.);gloss=18.;}
#ifdef BLADE
 if(m==EDGE&&BLADE==2){a=vec3(.62,.1,.12);b=vec3(1.,.44,.14);c=vec3(1.,.93,.55);if(abs(n.z)<.99&&p.y<-.1+.0*p.x)b=vec3(1.,.6,.2);}
 if(m==EDGE&&BLADE==4){a=vec3(.22,.1,.46);b=vec3(.56,.36,.96);c=vec3(.93,.87,1.);}
 if(m==EDGE&&BLADE==5){a=vec3(.78,.55,.34);b=vec3(1.,.94,.78);c=vec3(1.);}
#endif
#if OUTFIT==1
 if(m==CLOTH){a=vec3(.17,.03,.1);b=vec3(.42,.07,.14);c=vec3(.74,.19,.2);}if(m==CAPE){a=vec3(.42,.26,.22);b=vec3(.86,.68,.46);c=vec3(1.,.9,.68);}if(m==METAL){a=vec3(.2,.1,.1);b=vec3(.46,.26,.18);c=vec3(.76,.52,.34);}
 if(m==BONE){a=vec3(.5,.28,.16);b=vec3(.86,.62,.32);c=vec3(1.,.87,.56);if(abs(fract(atan(p.x,p.z)*4.5)-.5)<.07)a=b=c=vec3(.44,.24,.15);}
#endif
#if OUTFIT==2
 if(m==CLOTH){a=vec3(.03,.1,.16);b=vec3(.07,.23,.32);c=vec3(.18,.46,.55);}if(m==HIDE){a=vec3(.27,.31,.47);b=vec3(.62,.69,.82);c=vec3(.95,.98,1.);}if(m==BELLY){a=vec3(.13,.16,.3);b=vec3(.31,.37,.54);c=vec3(.5,.57,.74);}if(m==CAPE){a=vec3(.3,.12,.2);b=vec3(.62,.34,.42);c=b;}
#endif
#if OUTFIT==3
 if(m==CLOTH){a=vec3(.03,.02,.08);b=vec3(.1,.07,.2);c=vec3(.25,.17,.44);}if(m==METAL){a=vec3(.05,.03,.12);b=vec3(.17,.12,.32);c=vec3(.56,.42,.86);}
#endif
#if OUTFIT==4
 if(m==CLOTH){a=vec3(.5,.5,.72);b=vec3(.88,.9,.98);c=vec3(1.);}if(m==METAL){a=vec3(.56,.24,.12);b=vec3(.96,.66,.2);c=vec3(1.,.95,.66);}if(m==BONE){a=vec3(.66,.64,.84);b=vec3(.96,.96,1.);c=vec3(1.);}
#endif
#endif
#if KIND>=8
 if(KIND==8){if(m==HIDE){a=vec3(.3,.04,.12);b=vec3(.74,.16,.12);c=vec3(1.,.5,.22);}if(m==BELLY){a=vec3(.68,.3,.14);b=vec3(1.,.72,.3);c=vec3(1.,.93,.62);}if(m==WING){a=vec3(.24,.03,.16);b=vec3(.5,.07,.18);c=vec3(.5,.07,.18);if(length(p.xy*vec2(sign(p.x),1.)-vec2(.5,-.4))<.95)b=c=vec3(.66,.14,.17);}}
 if(KIND==9){if(m==HIDE){a=vec3(.16,.09,.34);b=vec3(.32,.2,.6);c=vec3(.6,.46,.9);}if(m==CLOTH){a=vec3(.09,.05,.24);b=vec3(.21,.12,.48);c=vec3(.46,.32,.86);}if(m==FUR){a=vec3(.5,.36,.66);b=vec3(.9,.8,.96);c=vec3(1.);}
  if(m==WING){vec2 q=vec2(abs(p.x),p.y);a=vec3(.2,.07,.36);b=vec3(.46,.17,.62);c=b;float d=length(q-vec2(1.16,.46)),e=length((q-vec2(.98,-.9))*vec2(1.,1.2));float f=min(d,e*1.25);float ve=abs(fract(atan(q.y+.35,q.x-.1)*5.)-.5);
   if(ve<.035)a=b=c=vec3(.15,.05,.3);if(f<.34)a=b=c=vec3(.13,.05,.28);if(f<.28)a=b=c=uTone;if(f<.2)a=b=c=vec3(.07,.03,.16);if(f<.12)a=b=c=vec3(1.,.9,.6);if(length(q-vec2(1.12,.5))<.04)a=b=c=vec3(1.);
   if(length((rot(.55)*(q-vec2(1.03,.33)))/vec2(.86,.52))>.86&&q.y>-.25&&q.x>.6)a=b=c=vec3(.93,.56,.72);}}
 if(KIND==12){if(m==FUR){a=vec3(.24,.12,.16);b=vec3(.5,.29,.24);c=vec3(.78,.52,.36);}if(m==BELLY){a=vec3(.66,.46,.42);b=vec3(.97,.86,.7);c=vec3(1.,.96,.86);if(p.y<-.3&&fract(p.y*5.+abs(fract(p.x*4.)-.5))<.22)a=b=c=vec3(.66,.42,.32);}if(m==CLOTH){a=vec3(.04,.14,.24);b=vec3(.08,.32,.42);c=vec3(.2,.56,.6);}}
 if(KIND==13){if(m==FUR){a=vec3(.52,.5,.78);b=vec3(.86,.88,.98);c=vec3(1.);}if(m==CLOTH){a=vec3(.07,.06,.24);b=vec3(.14,.15,.45);c=vec3(.3,.36,.78);}if(m==CAPE){a=vec3(.66,.6,.8);b=vec3(.95,.93,1.);c=vec3(1.);}if(m==WING){a=vec3(.24,.12,.14);b=vec3(.48,.28,.22);c=vec3(.7,.46,.34);}}
 if(KIND==14){if(m==CLOTH){a=vec3(.1,.1,.19);b=vec3(.24,.25,.38);c=vec3(.42,.45,.6);}if(m==FUR){a=vec3(.34,.33,.46);b=vec3(.66,.66,.76);c=vec3(.9,.91,.98);}if(m==BONE){a=vec3(.46,.38,.44);b=vec3(.84,.78,.72);c=vec3(1.,.99,.93);}if(m==METAL){a=vec3(.13,.12,.22);b=vec3(.34,.34,.47);c=vec3(.66,.68,.82);}if(m==GOLD){a=vec3(.3,.22,.24);b=vec3(.6,.5,.42);c=vec3(.86,.78,.62);}}
 if(KIND==10){if(m==HIDE){a=vec3(.05,.2,.2);b=vec3(.2,.5,.26);c=vec3(.56,.83,.36);if(noise(p*3.2+2.)>.68)b=vec3(.11,.36,.26);}if(m==BELLY){a=vec3(.56,.5,.32);b=vec3(.93,.88,.58);c=vec3(1.,.99,.84);}}
 if(KIND==11){if(m==HIDE){a=vec3(.08,.2,.27);b=vec3(.2,.44,.47);c=vec3(.48,.76,.68);}if(m==BELLY){a=vec3(.42,.35,.34);b=vec3(.78,.67,.5);c=vec3(.95,.88,.7);}if(m==ROCK){a=vec3(.13,.13,.27);b=vec3(.3,.31,.47);c=vec3(.52,.56,.7);if(crack(p.xy*1.75+vec2(.5,.2))<.1)a=b=c=vec3(.07,.07,.18);if(n.y>.3&&noise(p*4.)>.36||n.y>.1&&noise(p*6.)>.62){a=vec3(.08,.3,.2);b=vec3(.24,.56,.27);c=vec3(.56,.82,.36);}}if(m==BONE){a=vec3(.44,.36,.33);b=vec3(.84,.74,.55);c=vec3(1.,.95,.8);}}
#endif
 float li=dot(n,key)*(sh>.35?1.:0.);
 vec3 col=li>.22?b:a;
 if(li>.86||(gloss<900.&&pow(max(dot(n,normalize(key+v)),0.),gloss)*sh>.55))col=c;
 // Cragborn's cracks glow.
 if(KIND==0&&m==ROCK&&!(abs(p.x)<.42&&p.y>-.05)){float k=crack(p.xy*1.9+p.z*.7),w=.075*smoothstep(.34,.6,noise(p*1.6+4.));if(k<w)col=mix(uTone,vec3(1.),.4);else if(k<w*1.9)col=vec3(.04,.08,.24);}
#if KIND==6||KIND==13
 if(m==SKIN)col=face(p,col);
#endif
 // A hard-edged back light in the gate's colour.
 float edge=1.-max(dot(n,v),0.);
 if(m!=DARK&&edge>.52&&dot(n,rl)>.3)col=mix(uTone,vec3(1.),.25);
 if(m!=DARK&&edge>.62&&dot(n,rr)>.35)col=mix(col,vec3(.5,.7,1.),.65);
 if(m==EYE)col=mix(uTone,vec3(1.),dot(n,v)>.45?.92:.35);
 oColor=vec4(col,1.);
 oInk=vec4(n.xy*.5+.5,clamp((t-4.6)/5.4,0.,1.),m/16.+.05);
}
#endif
#endif
