#version 300 es
precision highp float;
precision highp sampler2D;
// The man of «Сценарист», modelled with distance fields. Metres, y up, he faces +z, 0 is the
// waist. Every cloth is a solid of its own, so its edge on the next one is sharp.
// sculpt.html turns the solids into meshes; nothing of this runs in the film.
out vec4 outColor;
uniform int uSolid, uPass;
uniform vec3 uFrom; uniform float uStep, uSlice;
uniform sampler2D uPoints, uNormals;

float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.55+noise(p*2.1+3.)*.28+noise(p*4.3+7.)*.17; }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float cap(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
float ell(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }


float hat(vec3 p, int band_){
  p-=vec3(0.,.684,-.002); p.yz=rot(-.13)*p.yz; p.xy=rot(.07)*p.xy;
  float bound=length(p-vec3(0,.04,0))-.25; if(bound>.1) return bound;
  // the brim: snapped down in front, turned up at the back and the sides
  float e=length(p.xz/vec2(.148,.176));
  float f=.017*pow(abs(p.x)/.148,2.4)-.047*smoothstep(.02,.18,p.z)+.026*smoothstep(-.05,-.17,p.z);
  float br=max((e-1.)*.148, abs(p.y-f)-.0035)*.75;
  br=min(br, length(vec2((e-1.)*.148, p.y-f))*.8-.0060);
  // the crown: a crease along the top, two pinches in front
  float h=clamp(p.y/.13,0.,1.);
  float r=mix(.0985,.083,h*h);
  r-=.020*exp(-(pow(abs(p.x)-.062,2.)*900.+pow(p.z-.070,2.)*500.+pow(p.y-.100,2.)*420.));
  float q=length(p.xz/vec2(.90,1.10))-r;
  float top=.128-.030*exp(-p.x*p.x*1900.)*smoothstep(-.11,.0,p.z+.02)-.010*smoothstep(-.02,.09,p.z)+.004*noise(p*30.);
  float cr=smax(q,p.y-top,.020); cr=max(cr,-p.y-.01);
  cr+=.0016*(fbm(p*26.)-.5);
  if(band_==0) return min(br,cr*.8);
  // the red band and its flat bow
  float band=max(abs(q+.001)-.0055, abs(p.y-.021)-.0165+.001*sin(atan(p.x,p.z)*60.)*.3)*.8;
  float res=band;
  vec3 b=p-vec3(.088,.021,-.02); b.xz=rot(.18)*b.xz;
  res=min(res,box(b,vec3(.006,.019,.026),.003)*.9);
  res=min(res,box(b,vec3(.0085,.021,.005),.002)*.9);
  return res;
}
float skull(vec3 p){ vec3 q=p-vec3(0.,.655,0.); float jaw=mix(.66,1.,smoothstep(-.10,-.005,q.y)); float d=ell(vec3(q.x/jaw,q.y,q.z/mix(.86,1.,jaw)),vec3(.072,.108,.090))*.8; d=smin(d,cap(p,vec3(0,.46,-.014),vec3(0,.59,-.016),.050,.046),.02);
  if(q.y>-.085&&q.z<-.012) d-=.004+.003*sin(atan(q.x,q.z)*46.+4.*noise(q*30.))*smoothstep(-.1,-.04,q.y); return d*.8; }
float folds(vec3 p, float a, float deep){
  float w=noise(vec3(a*1.3,p.y*1.7,3.))*2.4+0.;
  float ridge=1.-abs(sin(a*4.5+w*1.6));
  float big=pow(ridge,2.2)*.038*deep;
  float n=fbm(vec3(p.x*9.+w,p.y*3.2,p.z*9.)+3.);
  float fine=pow(1.-abs(n*2.-1.),3.)*.010;
  return big+fine-.004;
}
float bodyShape(vec3 p, float grow){
  float y=p.y;
  float t1=smoothstep(.42,.02,y), t2=smoothstep(.05,-.95,y);
  float rx=mix(mix(.222,.192,t1),.30,t2)+grow, rz=mix(mix(.124,.126,t1),.215,t2)+grow;
  float d=(length(p.xz/vec2(rx,rz))-1.)*min(rx,rz);
  d=max(d,y-.45);
  float wide=.204;
  vec3 s=vec3(abs(p.x),p.y,p.z);
  float sh=cap(s,vec3(.0,.470,-.012),vec3(wide,.410,-.008),.074+grow,.072+grow);
  return smin(d,sh,.07);
}
float coat(vec3 p){
  float a=atan(p.x,-p.z), bx=abs(p.x);
  float deep=mix(.12,1.,smoothstep(.40,-.55,p.y));
  float c=bodyShape(p,.006)-folds(p,a,deep)*.9;
  if(p.z<0.){ c+=.006*exp(-p.x*p.x*30000.)*smoothstep(.45,.40,p.y); c-=.007*smoothstep(.004,.0,abs(p.y-.03)-.022)*smoothstep(.135,.130,bx); }
  float V=.012+.16*smoothstep(.06,.50,p.y)+.05*smoothstep(-.35,-1.,p.y);
  float front=p.z>0.?(V-bx)*.8:-1.;
  c-=.011*smoothstep(.075,.068,bx-V)*smoothstep(-.02,.03,p.y)*step(0.,p.z)*step(0.,bx-V);
  float d=max(max(c,front),-1.02-p.y)*.62;
  float ca=atan(p.x,p.z); float fr=smoothstep(1.25,.35,abs(ca));
  float y0=.425,y1=.605-.135*fr+.012*sin(ca*2.+1.);
  float h=clamp((p.y-y0)/(.18),0.,1.); float R=mix(.104,.142,h*h);
  vec3 q=p-vec3(0,0,-.012+.018*h); float e=abs(length(q.xz/vec2(1.04,.96))-R-.026*fr*h)-.0085;
  e=smax(e,p.y-y1,.008); e=max(e,y0-p.y); e=max(e,(.34-abs(ca))*.1);
  return min(d,e*.7);
}
float inner(vec3 p){ return bodyShape(p,-.024)*.8; }
float brass(vec3 p){ float d=9.; for(int k=0;k<4;k++){ vec3 b=p-vec3(0.,.20-.075*float(k),.104); d=min(d,length(b*vec3(1,1,1.6))-.0095); }
  for(int k=0;k<3;k++) for(int j=0;j<2;j++){ vec3 b=p-vec3(j==0?.085:-.085,-.02-.13*float(k),.152+.028*float(k)); d=min(d,length(b)-.0145); }
  if(p.z<0.) d=min(d,length(vec3(abs(p.x)-.105,p.y-.03,p.z+.139))-.0135); return d; }
float scarf(vec3 p){
vec3 q=p-vec3(0,.505,.002); q.yz=rot(.22)*q.yz; float ca=atan(q.x,q.z);
    float tw=.0075*pow(1.-abs(sin(ca*3.5+q.y*55.+3.*noise(q*18.))),2.);
    vec2 t=vec2(length(q.xz)-.076,q.y*.80); float d=length(t)-.034-tw;
    vec3 g=p-vec3(0,.556,.006); g.yz=rot(-.16)*g.yz; g.xy=rot(.10)*g.xy; 
    float d2=length(vec2(length(g.xz/vec2(.96,1.06))-.073,g.y*.78))-.027-tw;
    d=smin(d,d2,.006);
    // one end in front, one thrown back over the left shoulder
    vec3 e=p-vec3(.030,.335,.150); e.yz=rot(-.16)*e.yz; e.x+=.010*sin(p.y*14.); float w=.036+.010*sin(p.y*9.+1.);
    float d3=box(e-vec3(0,0,.012*sin(p.y*21.)),vec3(w,.165,.009),.008)-.006*pow(abs(sin(p.x*60.+2.*noise(p*12.))),2.);
    vec3 k=p-vec3(-.095,.300,-.142); k.yz=rot(.10)*k.yz; k.xy=rot(.07)*k.xy; k.x+=.012*sin(p.y*12.+1.);
    float d4=box(k-vec3(0,0,.010*sin(p.y*18.)),vec3(.042+.008*sin(p.y*11.),.200,.009),.008)-.006*pow(abs(sin(p.x*60.+2.*noise(p*12.))),2.);
    float d5=cap(p,vec3(-.05,.515,-.075),vec3(-.095,.475,-.125),.030,.026);
    d4=smin(d4,d5,.03);
    return min(d,min(d3,d4))*.62;
}
float legs(vec3 p){ vec3 s=vec3(abs(p.x)-.095,p.y,p.z); float lg=cap(s,vec3(0,-.3,0),vec3(.01,-1.10,0),.085,.062)-.006*pow(1.-abs(sin(p.y*24.+3.*noise(p*9.))),3.);
  float shoe=ell(s-vec3(.012,-1.145,.055),vec3(.050,.048,.135)); shoe=max(shoe,-p.y-1.175); return min(lg,shoe)*.8; }
// the arm hangs straight down from the shoulder: the elbow at -.29, the wrist at -.56
float sleeve(vec3 p){
  float d=cap(p,vec3(0,0,0),vec3(0,-.29,0),.078,.062); d=smin(d,cap(p,vec3(0,-.29,0),vec3(0,-.515,0),.062,.052),.03);
  float bend=exp(-pow((p.y+.29)/.09,2.))+.6*exp(-pow((p.y+.49)/.06,2.))+.25;
  d-=.011*pow(1.-abs(sin(p.y*46.+1.6*sin(atan(p.x,p.z)+.6)+3.*noise(p*13.))),2.)*bend;
  d-=.005*exp(-pow((p.y+.485)/.012,2.)); // the strap of the cuff
  return max(d,-p.y-.525)*.7;
}
float hand(vec3 p){
  float bound=length(p)-.26; if(bound>.1) return bound;
  float d=box(p-vec3(.0,.052,0.),vec3(mix(.034,.043,clamp(p.y/.09,0.,1.)),.047,.0155),.015);
  d=smin(d,cap(p,vec3(.026,.020,-.006),vec3(.030,.052,-.008),.019,.017),.02);
  d=smin(d,cap(p,vec3(0,-.02,0),vec3(0,.02,0),.028,.030),.02);
  // four fingers of three joints
  for(int k=0;k<4;k++){
    float fk=float(k);
    vec3 b=vec3(.0315-fk*.0208,.093-.0035*abs(fk-1.2)*abs(fk-1.2),.002);
    float len=k==0?.92:(k==1?1.04:(k==2?.98:.78));
    float c=.12, sp=(1.2-fk)*.07;
    float r=k==3?.0088:.0100;
    vec3 a=b; float ang=c*.95;
    vec3 dir=vec3(sin(sp)*cos(ang),cos(sp)*cos(ang),-sin(ang));
    vec3 e=a+dir*.044*len; float fd=cap(p,a,e,r+.0012,r);
    ang+=c*1.25; dir=vec3(sin(sp)*cos(ang),cos(sp)*cos(ang),-sin(ang)); a=e; e=a+dir*.028*len; fd=smin(fd,cap(p,a,e,r+.0006,r-.0006),.004);
    ang+=c*.8; dir=vec3(sin(sp)*cos(ang),cos(sp)*cos(ang),-sin(ang)); a=e; e=a+dir*.021*len; fd=smin(fd,cap(p,a,e,r,r-.0016),.004);
    d=smin(d,fd,.0055);
    d=smin(d,length(p-b-vec3(0,.0,.0075))-.0085,.008);
    // the seams on the back of the glove
    if(k<3){ vec3 g=p-vec3(b.x-.0104,.06,.0155); d+=.0022*exp(-g.x*g.x*240000.)*smoothstep(.034,.024,abs(g.y))*step(0.,p.z); }
  }
  { float c=.2; vec3 a=vec3(.033,.030,-.006); vec3 dir=normalize(vec3(.72-c*.35,.66,-.22-c*.55)); vec3 e=a+dir*.042;
    float th=cap(p,a,e,.0150,.0125); dir=normalize(dir+vec3(-.35-.5*c,.35,-.25*c)); a=e; e=a+dir*.032; th=smin(th,cap(p,a,e,.0122,.0100),.005); d=smin(d,th,.012); }
  // leather creases, and the flared end of the glove
  d+=.0011*pow(1.-abs(noise(p*vec3(60,130,60))*2.-1.),4.);
  float cr=length(p.xz*vec2(.92,1.12)); float cf=max(cr-.037-.012*clamp(-p.y/.06,0.,1.),abs(p.y+.030)-.034);
  d=min(d,cf*.8);
  return d*.82;
}
float machine(vec3 q){
  float ax=abs(q.x);
  float b=box(q-vec3(0,.022,-.005),vec3(.168,.020,.172),.014);
  vec3 h=q-vec3(0,.070,.075); h.z+=.35*max(h.y+.02,0.); float ho=box(h,vec3(.166,.062,.085),.024);
  vec3 sd=vec3(ax-.158,q.y-.055,q.z+.02); sd.y-=.10*(q.z+.02); ho=smin(ho,box(sd,vec3(.011,.040,.110),.009),.012);
  // the bowl of the type bars
  vec3 bw=q-vec3(0,.118,-.012); ho=smax(ho,-(length(bw*vec3(.80,1.25,1.0))-.092),.010);
  return min(b,ho);
}

float solid(int k, vec3 p){
  if(k==0) return coat(p); if(k==1) return inner(p); if(k==2) return scarf(p); if(k==3) return hat(p,0); if(k==4) return hat(p,1);
  if(k==5) return skull(p); if(k==6) return legs(p); if(k==7) return brass(p); if(k==8) return sleeve(p); if(k==9) return hand(p); return machine(p);
}
/** What darkens a solid: the whole man for his body, itself for the rest. */
float near(vec3 p){
  if(uSolid>=8) return solid(uSolid,p);
  float d=min(min(coat(p),inner(p)),min(scarf(p),min(hat(p,0),skull(p))));
  vec3 s=vec3(abs(p.x)-.215,p.y-.24,p.z-.03); return min(d,length(vec3(s.x,s.y-clamp(s.y,-.12,.12),s.z))-.055);
}
vec3 normal(vec3 p, float e0){ vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.); n+=e*solid(uSolid,p+e*e0); } return normalize(n); }
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy);
  if(uPass==0){ outColor=vec4(solid(uSolid,uFrom+uStep*vec3(vec2(px),uSlice))); return; }
  vec3 p=texelFetch(uPoints,px,0).xyz;
  if(uPass==1){ for(int i=0;i<4;i++) p-=normal(p,uStep*.35)*clamp(solid(uSolid,p),-uStep,uStep); outColor=vec4(p,1); return; }
  vec3 n=normal(p,uStep*.4);
  if(uPass==2){ outColor=vec4(n,1); return; }
  float o=0., s=1.; for(int i=1;i<7;i++){ float h=.005*float(i*i); o+=max(h-near(p+n*h),0.)*s; s*=.72; }
  outColor=vec4(clamp(1.-4.*o,0.,1.));
}
