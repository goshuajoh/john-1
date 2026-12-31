// GLSL for film.js. Everything is a function of time, so any frame can be drawn on its own.
window.SHADERS = (() => {
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1);
  return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z); }
float fbm2(vec2 p,int o){ float s=0.,a=.5; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<o;i++){ s+=a*n2(p); p=m*p*2.03+7.1; a*=.5; } return s; }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
`;
  const QUAD = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0,1); }`;
  // px: place on the page with y down, in units where a phone page is 1080x1920. FO, FS: top left corner and size of what the screen shows. rd: view ray.
  const VIEW = `
in vec2 uv; out vec4 o; uniform float T; uniform vec2 J,SH; uniform vec3 CP; uniform mat3 CM; uniform float TN; uniform vec2 LP,FS,FO; uniform float LI;
vec2 px(){ return vec2(uv.x,1.-uv.y)*FS+FO+J; }
vec3 ray(vec2 p){ vec2 n=vec2(p.x/1080.*2.-1.,1.-p.y/1920.*2.)-SH; return normalize(CM*vec3(n.x*.5625*TN,n.y*TN,-1.)); }
`;

  // --- the deep: black water, low cloud, one light
  const ocean = HEAD + VIEW + `
uniform float WY, A; uniform float PU[6]; uniform float TAPS[32], NT;   // TAPS: where a finger touched the water (x, z, when, size)
float hh(vec2 p){ float s=0.,a=.5,t=T*.55; mat2 m=mat2(.8,.6,-.6,.8); p*=vec2(.75,1.25);
  for(int i=0;i<6;i++){ float n=n2(p+vec2(t*(.5+.12*float(i)),-t*.7)); s+=a*(1.-abs(n*2.-1.)); p=m*p*1.93+3.7; a*=.47; } return s; }
void main(){ vec2 p=px(); vec3 rd=ray(p); vec3 col=vec3(0); float hz=.0;
  vec3 toL=normalize(-CP); float ca=max(dot(rd,toL),0.); float ang=acos(min(ca,1.));
  if(rd.y<-.0005){ float t=(WY-CP.y)/rd.y; vec2 q=CP.xz+rd.xz*t; float e=.012+t*.0022; float dst=length(q);
    float h0=hh(q), amp=.20*exp(-t*.012); vec2 g=(vec2(hh(q+vec2(e,0)),hh(q+vec2(0,e)))-h0)/e*amp;
    float lit=0.; for(int i=0;i<6;i++){ float a=T-PU[i]; if(a>0.&&a<7.){ float f=dst-a*3.1; float en=exp(-f*f*1.1)*exp(-a*.42); g+=normalize(q)*cos(f*4.6)*en*.62; lit+=en; } }
    float own=0.; for(int i=0;i<8;i++){ if(float(i)>=NT) break; vec2 w=q-vec2(TAPS[i*4],TAPS[i*4+1]); float a=T-TAPS[i*4+2], k=TAPS[i*4+3]; if(a>0.&&a<4.){ float l=length(w)/k, f=l-a*1.9; float en=exp(-f*f*3.2)*exp(-a*1.1); g+=w/max(l*k,.02)*cos(f*6.)*en*.50; own+=en*(.35+.65*cos(f*6.)*cos(f*6.)); } }
    vec3 n=normalize(vec3(-g.x,1.,-g.y)); vec3 R=reflect(rd,n); R.y=abs(R.y); vec3 P=vec3(q.x,WY,q.y); vec3 L=normalize(-P); float d2=dot(P,P);
    float s=max(dot(R,L),0.); float k=mix(1500.,240.,ss(4.,34.,t)); float F=.03+.97*pow(1.-clamp(dot(-rd,n),0.,1.),5.);
    float sp=pow(s,k)*26.+pow(s,70.)*.34+pow(s,9.)*.010; col=vec3(1.,.66,.34)*sp*LI*F*.60;
    col+=vec3(1.,.62,.30)*LI*.030/(1.+d2*.8)*(.2+h0)*(1.+lit*4.);
    col+=vec3(1.,.66,.36)*own*(.35+h0)*.075; col+=vec3(.0035,.0085,.017)*F*(.5+.9*h0); col*=exp(-max(t-14.,0.)*.018); hz=ss(20.,120.,t); }
  if(rd.y>=-.0005||hz>0.){ vec2 c=vec2(rd.x/(abs(rd.y)+.16),1./(abs(rd.y)+.16)); float cl=fbm2(c*vec2(1.1,.8)+vec2(T*.03,T*.012),6); cl=ss(.34,.82,cl);
    vec3 sky=vec3(.0012,.0030,.0065)*(1.+1.5*exp(-abs(rd.y)*9.))+vec3(1.,.54,.25)*LI*(cl*.085*exp(-ang*6.5)+.004*exp(-ang*3.5))+vec3(.0035,.0070,.0130)*cl*exp(-abs(rd.y)*2.2); col=mix(col,sky,rd.y<-.0005?hz:1.); }   // same limit as the water above: a gap between the two drew a black hairline
  o=vec4(col*A,1.); }`;

  // --- the light itself: a point, that opens into the letter O, and later stands as the star
  const lamp = HEAD + VIEW + `
uniform float RR, RW, SP, CO, SZ, HZ, FL;  // ring radius px, ring weight, star spikes, corona, core size, haze, flash
float spike(vec2 d,float w,float l){ return exp(-abs(d.x)/w)*exp(-abs(d.y)/l)+0.; }
void main(){ vec2 d=px()-LP; float r=length(d), a=atan(d.y,d.x); vec3 warm=vec3(1.,.70,.38), hot=vec3(1.,.90,.74); vec3 c=vec3(0);
  float pt=1.-RW; float s=SZ;
  c+=hot*LI*pt*(24.*exp(-pow(r/(3.4*s),2.))+1.1/(1.+pow(r/(7.*s),2.6)))+warm*LI*pt*(.11/(1.+pow(r/(34.*s),2.))+HZ*.026*exp(-r/260.));
  if(SP>0.){ float tw=1.+.12*sin(T*7.)+.08*sin(T*17.3); c+=hot*LI*SP*tw*(3.2*spike(d,1.5,d.y>0.?210.:120.)+2.2*spike(d.yx,1.4,95.)+.45*spike(vec2(d.x+d.y,d.x-d.y)*.707,1.2,34.)); }
  if(RW>0.){ float e=r-RR, w=RR*.045+1.2; float br=.86+.24*sin(a*1.-T*.5)+.10*sin(a*3.+T*.9); float ne=fbm2(vec2(a*2.2+sin(a)*1.3,T*.22),4);
    vec2 dir=vec2(cos(a),sin(a)); float st=n2(dir*7.+T*.16)*.6+n2(dir*19.-T*.22)*.4; st=pow(st,2.4)*2.6;
    c+=hot*LI*RW*br*(9.*exp(-pow(e/w,2.))+1.0*exp(-abs(e)/(w*2.2)));
    c+=warm*LI*RW*CO*step(0.,e)*(.34*st*exp(-e/(RR*1.0))+.075*exp(-e/(RR*.6))+.016*exp(-e/(RR*3.0)));
    c+=warm*LI*RW*step(e,0.)*(.10*exp(min(e,0.)/(RR*.16))+.003); }
  c+=hot*FL; o=vec4(c,0.); }`;

  // --- night sky with fine stars
  const sky = HEAD + VIEW + `
uniform float A, SC, OY; uniform vec3 TINT;
float st(vec2 p,float g,float th){ vec2 i=floor(p/g),f=p/g-i; float s=0.; vec2 q=h22(i+.5); float m=h21(i*1.7+3.); if(m>th){ float d=length(f-(.15+.7*q))*g; float tw=.75+.25*sin(T*(2.+4.*q.x)+q.y*40.); s=exp(-d*d/(.55+m*.6))*pow((m-th)/(1.-th),3.)*tw; } return s; }
void main(){ vec2 p=px(); vec2 q=(p-LP)/SC+vec2(540.,300.); q.y+=OY; float mw=fbm2(q*.0032+3.,6), b=exp(-pow((q.x*.72+q.y*.52-900.)/420.,2.));
  vec3 c=TINT*(.8+.9*ss(0.,1500.,p.y)); c+=vec3(.018,.024,.040)*b*mw*mw*3.2+vec3(.028,.020,.018)*b*pow(mw,4.)*3.;
  c+=vec3(.86,.93,1.)*(st(q,26.,.80)*.9+st(q+71.,13.,.86)*.4+st(q*1.7+11.,17.,.8)*.25*b)*1.3; c+=vec3(1.,.84,.62)*st(q+310.,74.,.62)*2.2; o=vec4(c*A,A); }`;

  // --- a curved horizon: first the rim of a world, then the hill the tree stands on
  const planet = HEAD + VIEW + `
uniform float A, PR, PY, GR;    // radius px, top-of-limb y px, ground amount
void main(){ vec2 p=px(); vec2 c=vec2(540.,PY+PR); vec2 d=p-c; float r=length(d), e=r-PR; float w=2.; float in_=ss(w,-w,e); float dx=(p.x-LP.x); float near=exp(-abs(dx)/360.)+.22*exp(-abs(dx)/1100.);
  vec3 col=vec3(0); float a=0.;
  float at=exp(-max(e,0.)/mix(26.,60.,GR)); col+=(vec3(.20,.42,1.)*at*.34*(1.-GR*.9)+vec3(1.,.62,.32)*exp(-max(e,0.)/8.)*.9*near)*near*LI*(1.-in_);
  float dep=max(-e,0.); vec2 s=vec2(asin(clamp(d.x/PR,-1.,1.))*PR,dep*5.)*.0042; float cl=ss(.42,.80,fbm2(s*vec2(1.,1.)+vec2(T*.02,2.),6)); float lnd=ss(.48,.60,fbm2(s*.42+9.,5));
  vec3 g=(vec3(1.,.62,.34)*(.15+1.3*cl)+vec3(.25,.42,.8)*.25)*exp(-dep/46.)*near*.55+vec3(.030,.065,.15)*exp(-dep/190.)*(.15+cl+.3*lnd)*near*.55;
  float bl=n2(vec2(p.x*.42,p.y*.055+3.))*n2(vec2(p.x*.11,p.y*.03)); vec3 hill=vec3(1.,.60,.28)*(exp(-dep/6.)*.55+exp(-dep/70.)*.055*(.2+bl*2.6)+exp(-dep/380.)*.008*(.3+bl*2.))*near+vec3(.0012,.0020,.0036);
  col+=mix(g,hill,GR)*in_*LI; a=in_; o=vec4(col*A,a*A); }`;

  // --- the darkness: black smoke that closes on the light (ray-marched at half size)
  const smoke = HEAD + VIEW + `
uniform float CV, DN, SW, HT;   // cavity radius, density, swirl time, heat of the light
float fb(vec3 p){ return n3(p)*.52+n3(p*2.07+3.1)*.27+n3(p*4.3+7.7)*.14+n3(p*8.9+1.3)*.07; }
float dens(vec3 p){ float r=length(vec3(p.xy,p.z*(p.z>0.?.14:.85))); float an=SW*.55/(r+.55); float c=cos(an),s=sin(an); vec3 q=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
  vec3 w=1.25*vec3(n3(q*.8+SW*.12),n3(q*.8+5.2-SW*.10),n3(q*.8+9.4))*1.3; float f=fb(q*.95+w+vec3(0,-SW*.24,SW*.10)); float edge=CV*(1.+.75*(fb(q*1.6/(CV*.35+.65)+w)-.5)*2.);
  return ss(0.,.22+CV*.45,r-edge)*ss(.33,.66,f)*DN*1.5; }
float f3(vec3 q){ return pow(n3(q*1.3+SW*.2),2.)*1.8; }
void main(){ vec2 p=px(); vec2 n=(p-LP)/1920.*2.; vec3 rd=normalize(vec3(n.x*.42,-n.y*.42,-1.)); vec3 ro=vec3(0,0,6.); float t0=1.2,t1=8.4; const int N=60; float dt=(t1-t0)/float(N); float t=t0+dt*h21(p+fract(T)*91.);
  vec3 c=vec3(0); float tr=1.; for(int i=0;i<N;i++){ vec3 q=ro+rd*t; float d=dens(q); if(d>.002){ float r=length(q); vec3 qs=q*.86; float tl=max(length(q.xy)-CV*.7,0.)*.55+dens(qs)*.55; vec3 ab=exp(-tl*vec3(1.5,2.5,4.4)); vec3 li=vec3(1.,.66,.34)*HT*.95*ab/(r*r*r*1.1+.05); li+=vec3(.0030,.0065,.0135)*f3(q);
      float a=1.-exp(-d*dt*3.4); c+=tr*a*li*.55; tr*=1.-a; if(tr<.01)break; } t+=dt; }
  o=vec4(c,1.-tr); }`;

  const big = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 PX;
void main(){ vec2 p=uv*PX, c=floor(p-.5)+.5, f=p-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)/PX, b=(c+w2/w)/PX, d=(c+2.)/PX;
  vec3 s=texture(S,vec2(b.x,a.y)).rgb*(w.x*w0.y)+texture(S,vec2(a.x,b.y)).rgb*(w0.x*w.y)+texture(S,b).rgb*(w.x*w.y)+texture(S,vec2(d.x,b.y)).rgb*(w3.x*w.y)+texture(S,vec2(b.x,d.y)).rgb*(w.x*w3.y); o=vec4(s/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y),1.); }`;
  const blit = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform float K; void main(){ o=texture(S,uv)*K; }`;

  // --- a Blender picture, relit live (star pass + warm pass) and moved in depth
  const plate = HEAD + VIEW + `
uniform sampler2D PA,PB,PD; uniform float PW; uniform vec2 PC,MV; uniform float DZ,SCL,KA,KB,A,NR,FR,QD,FG,OFY,AB; uniform vec3 FC;
vec3 dec(vec3 c){ c=pow(c,vec3(2.2)); return c/max(1.-c,.012); }
float deep(vec2 u){ float d=textureLod(PD,clamp(vec2((u.x-.5)*PW+.5,u.y),0.,1.),0.).r; return mix(NR,FR,QD>0.?d*d:d); }
void main(){ vec2 q=(px()/vec2(1080.,1920.)-PC)/SCL+PC; q.y-=OFY; vec2 u=q; float z=1.; if(PW>=1.) for(int i=0;i<5;i++){ float d=texture(PD,clamp(u,0.,1.)).r; z=mix(NR,FR,QD>0.?d*d:d); u=PC+(q-PC)*(z-DZ)/z+MV/z; }
  else { float n=max(NR,DZ+1.), last=n, hit=0.; vec2 open=q; z=FR; for(int i=1;i<=32;i++){ float y=1./mix(1./n,1./FR,float(i)/32.); vec2 w=PC+(q-PC)*(y-DZ)/y+MV/y; float d=deep(w); if(d>y) open=w; if(d<=y&&y-d<(y-last)*1.6+.02*y){ float a=last,b=y; for(int j=0;j<4;j++){ float m=(a+b)*.5; if(deep(PC+(q-PC)*(m-DZ)/m+MV/m)<=m) b=m; else a=m; } z=b; hit=1.; break; } last=y; } u=PC+(q-PC)*(z-DZ)/z+MV/z; if(hit<.5){ u=open; z=deep(u); } }
  vec2 k=clamp(vec2((u.x-.5)*PW+.5,u.y),.0005,.9995); vec4 a=texture(PA,k); vec3 b=dec(texture(PB,k).rgb), aa=dec(a.rgb); float al=a.a*step(-.02,u.y); vec3 star=AB>0.?aa:b, wrm=AB>0.?b:aa; if(AB<=0.){ float m=max(wrm.r,.0001); wrm*=(m<.5?m:.5+.42*(1.-exp(-(m-.5)*.62)))/m; star/=1.+1.6*max(star.b,max(star.r,star.g)); }
  if(AB>0.) star*=mix(vec3(1.),vec3(.50,.47,.40),ss(.56,.70,u.y)); else star*=mix(1.,.22,ss(.765,.80,u.y));   // dry hills rather than snow; quiet under the manger
  vec3 c=star*KA+wrm*KB; float fg=1.-exp(-max(z-NR,0.)*FG); c=mix(c,FC,fg*al); if(u.y>1.) al=1., c*=exp(-(u.y-1.)*30.); o=vec4(c*al,al)*A; }`;

  // --- warmth that comes off the child
  const halo = HEAD + VIEW + `
uniform vec2 HP; uniform float HS,HK,FACE;
void main(){ vec2 d=(px()-HP)/HS, h=(d-vec2(-90.,-41.))/44.; float face=1.-.66*FACE*exp(-pow(dot(h,h),1.5)); d=mat2(.97,.24,-.24,.97)*d; float a=exp(-pow(length(d/vec2(150.,66.)),2.4)), b=1./(1.+dot(d/vec2(200.,150.),d/vec2(200.,150.))); float br=.94+.06*sin(T*2.1); o=vec4((vec3(1.,.80,.52)*a*.62+vec3(1.,.60,.28)*b*b*.30)*HK*br*face,0.); }`;

  // --- shaft of light from star to stable
  const beam = HEAD + VIEW + `
uniform vec2 B0,B1; uniform float W0,W1,A,GRW;
void main(){ vec2 p=px(); float v=(p.y-B0.y)/(B1.y-B0.y); float x=p.x-mix(B0.x,B1.x,v); float w=mix(W0,W1,clamp(v,0.,1.2)); float g=exp(-pow(x/w,2.)); float dust=.55+.9*fbm2(vec2(x*.018+3.,p.y*.0042-T*.16),4); float str=.7+.5*n2(vec2(x/w*5.+9.,T*.3));
  float e=ss(0.,.02,v)*ss(GRW+.02,GRW-.16,v)*ss(1.06,.94,v); o=vec4(vec3(1.,.84,.62)*g*dust*str*e*A*mix(1.15,.75,v),0.); }`;

  // --- words
  const textV = `#version 300 es
in vec2 a; out vec2 uv; out vec2 sp; uniform vec4 R; uniform vec2 J; uniform float WM; uniform mat3 CM; uniform vec3 CP; uniform float TN; uniform vec2 SH; uniform vec4 CF;
void main(){ uv=vec2(a.x*.5+.5,.5-a.y*.5); vec2 p=R.xy+uv*R.zw; vec4 c;
  if(WM>.5){ vec3 v=transpose(CM)*(vec3(p.x,-p.y,0.)-CP); c=vec4(v.x/(.5625*TN),v.y/TN,-v.z*.0+ -.1,-v.z); c.xy+=SH*c.w; } else c=vec4(p.x/540.-1.,1.-p.y/960.,0,1);
  c.xy-=vec2(J.x/540.,-J.y/960.)*c.w; sp=vec2(c.x/c.w*540.+540.,960.-c.y/c.w*960.); c.xy=c.xy*CF.xy+CF.zw*c.w; gl_Position=c; }`;
  // exposure, edges, colour and film curve
  const GRADE = `uniform float EXP,FADE,SAT;
vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
vec3 grade(vec3 c,float r2){ c*=EXP*FADE; c*=1.-.62*ss(.10,.52,r2); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,SAT); c*=mix(vec3(.72,.94,1.36),mix(vec3(1.05,.985,.86),vec3(1.),ss(.7,2.2,l)),ss(.0,.30,l)); c+=vec3(.0003,.0009,.0019)*FADE;
  c=aces(c*1.18); return pow(c,vec3(1./2.2)); }`;
  const textF = HEAD + GRADE + `in vec2 uv; in vec2 sp; out vec4 o; uniform sampler2D S,SM; uniform float TT,SPN,OUT,K,WL,SMK,SHD; uniform vec2 LP,FS,FO; uniform vec3 COL; uniform float FIN;
void main(){ vec4 b=textureLod(S,uv,0.); float od=b.g; float x=(TT-od*SPN)/.62; float on=ss(0.,1.,x); if(on<=0.||OUT<=0.) discard; float lod=mix(4.6,0.,ss(0.,.85,x)); lod=max(lod,(1.-OUT)*4.); float c=FIN>0.&&lod<.05?texture(S,uv,-.4).r:textureLod(S,uv,lod).r;
  float glow=textureLod(S,uv,5.2).r; float hot=exp(-max(x,0.)*2.1)*3.2; float d=length(sp-LP); float l=mix(1.,.42+1.5/(1.+pow(d/330.,2.)),WL); float sm=mix(1.,1.-texture(SM,vec2((sp.x-FO.x)/FS.x,1.-(sp.y-FO.y)/FS.y)).a,SMK);
  float al=c*on*OUT; if(FIN>0.){ vec2 e=((sp-FO)/FS-.5)*vec2(.8,1.); o=vec4(grade(COL*K*(1.+hot)*l*sm*FIN,dot(e,e))*al,al); return; }
  float sh=min(glow*1.7,1.)*.62*ss(-.4,.6,x)*OUT*(1.-WL)*ss(0.,.24,uv.y)*ss(1.,.76,uv.y)*ss(0.,.05,uv.x)*ss(1.,.95,uv.x); o=vec4(COL*K*(1.+hot)*l*sm*al,max(al*.96*mix(1.,sm,.5),sh*SHD)); }`;

  // --- letters of light. Each point is one Greek letter; it knows every shape it will ever take.
  const dustV = HEAD + `
uniform float T,TN,WY,PXS; uniform vec4 CF; uniform vec2 SH,J,LP; uniform vec3 CP; uniform mat3 CM; uniform sampler2D DATA; uniform int SA,SB; uniform float MX,STG,CRL,GX,TG,CV,RP,LI,BR,RINGR,FOC,DOF; uniform float PU[6]; uniform vec4 BM; uniform vec4 CH; uniform float BU; uniform vec3 PTR; uniform float SPIN; uniform float TAPS[32], NT; uniform float FACE; uniform vec3 PLN; uniform vec2 RPW;
flat out vec4 col; flat out vec3 mt;
uint uh(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float R(int k){ return float(uh(uint(gl_VertexID)*7u+uint(k)*7919u+13u)>>8)/16777216.; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
vec3 uv2w(vec2 q,float z){ float H=2.*10.*TN; return vec3((q.x-.5)*.5625*H,(.5-q.y)*H,0.)*((10.-z)/10.)+vec3(0,0,z); }
const vec3 GOLD=vec3(1.,.70,.36), PALE=vec3(1.,.88,.70), BLUE=vec3(.62,.78,1.);
void st(int s,out vec3 p,out float b,out float z,out vec3 c){ float a=R(1),e=R(2),f=R(3),g=R(4); c=mix(GOLD,PALE,g); b=1.; z=.03; p=vec3(0);
  if(s==0){ float r=.6+14.*pow(a,.7), an=e*6.2832; p=vec3(cos(an)*r*.8,WY+.02,sin(an)*r); float w=0.; for(int i=0;i<6;i++){ float t=T-PU[i]; if(t>0.&&t<7.){ float q=r-t*3.1; float en=exp(-q*q*1.6)*exp(-t*.36); w+=en; p.y+=cos(q*4.6)*en*.12; } } for(int i=0;i<8;i++){ if(float(i)>=NT) break; float t=T-TAPS[i*4+2], k=TAPS[i*4+3]; if(t>0.&&t<4.){ float q=length(p.xz-vec2(TAPS[i*4],TAPS[i*4+1]))/k-t*1.9; float en=exp(-q*q*3.2)*exp(-t*.8); w+=en*.9*ss(1.2,.5,k); p.y+=en*k*.05; } } b=.004+w*.17/(1.+r*.10); z=.055+.05*f; p.y+=.05*sin(T*1.1+a*40.); }
  else if(s==1){ float r=RINGR*(1.25+7.*a*a*a+.3*e), an=e*6.2832+T*(.16+.5/(1.+r*1.6))*(1.+.3*f); p=vec3(cos(an)*r,sin(an)*r,(f-.5)*1.6*a); p.y+=.08*sin(T*.7+g*30.); b=.17*exp(-a*1.7)*step(.45,g); z=.010+.016*f; }
  else if(s==2){ if(a<.80){ float u=pow(e,.62); float r=.35+10.5*u; float arm=floor(f*3.); float sp=(R(5)+R(6)+R(7)-1.5)*(.30+.62*u); float an=arm*2.0944+2.25*log(r+.6)+sp*1.15-T*.42/(.55+r*.12); r*=1.+(R(8)-.5)*.16; p=vec3(cos(an)*r,(R(9)-.5)*.75*exp(-r*.24)+(R(6)-.5)*.10,sin(an)*r); b=(.11+1.1*exp(-r*.42))*(.30+1.5*g*g); c=mix(mix(PALE,GOLD,ss(0.,4.,r)),BLUE,ss(3.,9.5,r)*(.35+.65*step(.4,R(10)))); z=.022+.034*pow(R(11),4.); }
      else { vec3 d=normalize(vec3(e,f,g)-.5); p=d*(9.+26.*R(5)); b=.20; z=.045; c=mix(PALE,BLUE,R(6)); } p*=GX; p.xz=rot(SPIN)*p.xz; }
  else if(s==3){ if(gl_VertexID<46000){ vec4 q=texelFetch(DATA,ivec2(gl_VertexID&255,gl_VertexID>>8),0); float leaf=step(1.,q.w); float gr=q.w-leaf; p=q.xyz; float on=ss(gr*.86,gr*.86+.10,TG); float sway=.028*p.y*p.y*(sin(T*1.3+p.x*2.)+.5*sin(T*2.3+p.z*3.)); p.x+=sway; p+=leaf*(vec3(e,f,g)-.5)*.10*sin(T*1.7+a*50.)*.4; float back=exp(-dot(p.xy-vec2(0.,1.35),p.xy-vec2(0.,1.35))*.55);
          b=on*mix(.13,.012+.13*g*g*g,leaf)*(.35+1.3*back)*(1.+3.*exp(-pow((TG-gr*.86-.05)*16.,2.))); c=leaf>.5?mix(vec3(1.,.60,.22),mix(PALE,vec3(.70,.86,.40),step(.35,R(7))*.55),g):vec3(1.,.50,.20); z=mix(.018,.030+.045*f*f,leaf); p.xz=rot(SPIN)*p.xz; p=vec3(p.x*1.12,p.y*1.02-.06,p.z+.4); }
      else { vec3 d=normalize(vec3(e,f,g)-.5); d.y=abs(d.y); p=d*(14.+24.*R(5)); b=.13; z=.05; c=mix(PALE,BLUE,R(6)); } }
  else if(s==4){ if(gl_VertexID<46000){ float d=pow(a,1.7); float zz=8.2-46.*d; p=vec3((e-.5)*(4.+30.*d+8.),-.62-.25*fract(f*7.)-.06*n2(vec2(e*30.,d*20.)),zz); float cl=ss(.42,.60,n2(vec2(p.x*.45,zz*.28)+4.)); b=(.05+.62*g*g*g)*cl*(.8+.3*sin(T*(3.+4.*f)+g*60.)); z=.030+.028*f; c=mix(vec3(1.,.55,.22),PALE,g*.6); }
      else { vec3 d=normalize(vec3(e,f,g)-.5); d.y=abs(d.y); p=d*(14.+24.*R(5)); b=.13; z=.05; c=mix(PALE,BLUE,R(6)); } }
  else if(s==5){ float cz=2.*R(12)-1., pa=6.28318*R(13); vec3 d=vec3(sqrt(1.-cz*cz)*vec2(cos(pa),sin(pa)),cz); float r=BU*(1.5+13.*pow(a,1.4)); p=d*r; b=(.42*exp(-BU*2.6)+.10)*step(a,.24)*(.2+1.6*g*g*g); z=.024+.05*R(5)*R(5); c=mix(GOLD,PALE,R(6)); }
  else if(s==6){ float v=fract(a+T*(.13+.11*f)); float vv=v*v*.55+v*.45; vec2 q=mix(BM.xy,BM.zw,vv); float wd=mix(.008,.075,vv); q.x+=(e+R(5)-1.)*wd+.006*sin(T*2.+g*50.); p=uv2w(q,0.); b=mix(1.,.05,RP*ss(RPW.x,RPW.x+.07,vv)*ss(RPW.y,RPW.y-.08,vv))*(.05+.45*g*g*g)*ss(0.,.16,v)*ss(1.,.9,v)*step(R(9),.017); z=.050+.085*g*g; }
  else { vec4 q=texelFetch(DATA,ivec2(gl_VertexID%9000&255,192+(gl_VertexID%9000>>8)),0); float keep=step(float(gl_VertexID),8999.); vec2 u=CH.xy+(q.xy-CH.xy)*CH.z; u+=(vec2(e,f)-.5)*.0035; p=uv2w(u,0.); keep*=mix(1.,ss(.018,.028,length((q.xy-vec2(.4167,.6610))*vec2(.5625,1.))),ss(1.,.35,CH.w)*step(.5,CH.z)*FACE); b=keep*CH.w*(.02+.34*pow(.5+.5*sin(T*1.6+q.x*48.+g*3.),6.)+.06*g*g); z=.026+.020*g; c=mix(vec3(1.,.58,.20),PALE,g); } }
vec3 curl(vec3 p){ return vec3(n3(p+1.3)-n3(p+7.7),n3(p.yzx+3.1)-n3(p.yzx+9.2),n3(p.zxy+5.5)-n3(p.zxy+2.4)); }
void main(){ vec3 p,q,c,c2; float b,z,b2,z2; st(SA,p,b,z,c); float h=R(20); float m=clamp(MX*(1.+STG)-h*STG,0.,1.); m=m*m*(3.-2.*m);
  if(m>0.){ st(SB,q,b2,z2,c2); float s=sin(m*PI); p=mix(p,q,m)+curl(mix(p,q,m)*.55+T*.15)*CRL*s; b=mix(b,b2,m)+.25*s*min(b+b2,1.)*step(.01,CRL); z=mix(z,z2,m); c=mix(c,c2,m); }
  if(CV<50.){ float r=length(p-vec3(0,0,0)); b*=ss(CV*1.15,CV*.55,r*.6); }
  vec3 v=transpose(CM)*(p-CP); float d=-v.z; if(PLN.z>0.&&d>.1){ vec2 sc=vec2((v.x/(.5625*TN)/d+SH.x)*540.+540.,960.-(v.y/TN/d+SH.y)*960.); float e=length(sc-vec2(540.,PLN.y+PLN.x))-PLN.x; if(SB==3) b*=1.-PLN.z*(1.-m)*ss(6.,-10.,e); } gl_Position=vec4(2,2,2,1); gl_PointSize=1.; col=vec4(0); mt=vec3(0); if(d<.12||b<=.0008) return;
  vec4 g=vec4(v.x/(.5625*TN),v.y/TN,0.,d); g.xy+=SH*d; g.xy-=vec2(J.x/540.,-J.y/960.)*d; if(PTR.z>.002){ vec2 e=vec2(g.x/d*540.+540.,960.-g.y/d*960.)-PTR.xy; float l=dot(e,e), k=PTR.z*exp(-l/34000.); e/=sqrt(l+2500.); e*=k*(25.+130.*R(24)); g.x+=e.x/540.*d; g.y-=e.y/960.*d; b*=1.+2.4*k; }   // letters part around a finger
  float sz=z*960./TN/d; float coc=abs(1./d-1./FOC)*DOF; float w=sz+coc; if(w>220.){ b*=pow(220./w,2.); w=220.; } float k=min(1.,sz*sz/(w*w)*1.); float mn=1.7; if(w<mn){ k*=w*w/(mn*mn); w=mn; }
  gl_Position=vec4(g.xy*CF.xy+CF.zw*d,0.,d); gl_PointSize=(w*1.3)*PXS; col=vec4(c*b*k*BR*ss(.12,.8,d),1.); float ch=floor(R(21)*32.); mt=vec3(ch,(R(22)-.5)*1.6+T*(R(23)-.5)*.8,clamp(coc/(sz+.01),0.,1.)+ss(9.,3.,w)); }`;
  const dustF = HEAD + `flat in vec4 col; flat in vec3 mt; out vec4 o; uniform sampler2D AT;
void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; float c=cos(mt.y),s=sin(mt.y); vec2 u=mat2(c,-s,s,c)*q*1.3+.5; float g=0.; if(all(greaterThan(u,vec2(.02)))&&all(lessThan(u,vec2(.98)))){ vec2 cell=vec2(mod(mt.x,8.),floor(mt.x/8.)); g=textureGrad(AT,(cell+u)/vec2(8.,4.),dFdx(gl_PointCoord)/vec2(8.,4.),dFdy(gl_PointCoord)/vec2(8.,4.)).r; }
  float disc=ss(1.,.55,r)*.62; float halo=exp(-r*r*5.)*.10; o=vec4(col.rgb*(mix(g*1.7,disc,clamp(mt.z,0.,1.))+halo),0.); }`;

  // --- lens: bloom, light shafts, film response
  const bright = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 PX; void main(){ vec3 c=vec3(0); for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec3 s=texture(S,uv+(vec2(x,y)*2.-1.)*PX).rgb; c+=s/(1.+max(s.r,max(s.g,s.b))*.06); } o=vec4(min(c*.25,vec3(60.)),1.); }`;
  const down = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 PX; void main(){ vec3 c=texture(S,uv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(S,uv+d*PX).rgb*2.+texture(S,uv+d*PX*2.).rgb; } o=vec4(c/16.,1.); }`;
  const up = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 PX; uniform float K; void main(){ vec3 c=vec3(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=texture(S,uv+vec2(x,y)*PX).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(c/16.*K,1.); }`;
  const rays = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 C; uniform float LN; uniform float TH; uniform vec2 FS; uniform float RF; void main(){ vec2 d=(C-uv)*LN/24.; vec2 p=uv+d*(h21(gl_FragCoord.xy)-.5); vec3 c=vec3(0); float w=1.,s=0.; for(int i=0;i<24;i++){ c+=max(texture(S,p).rgb-TH,0.)*w; s+=w; w*=.965; p+=d; } if(RF>0.) c/=1.+pow(length((uv-C)*FS)/RF,4.); o=vec4(c/s,1.); }`;
  const final = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D S,B,Y; uniform vec2 LP; uniform float FRM,RAY,BLM,STR,SX;
${GRADE}
void main(){ vec2 p=uv-.5; float r2=dot(p*vec2(.8,1.),p*vec2(.8,1.)); vec2 ca=p*r2*.0045; vec3 c=vec3(texture(S,uv+ca).r,texture(S,uv).g,texture(S,uv-ca).b); vec3 b=texture(B,uv).rgb; vec3 y=texture(Y,uv).rgb;
  vec3 st=vec3(0); if(STR>0.){ for(int i=-10;i<=10;i++){ float f=float(i); st+=texture(B,uv+vec2(f*.030*SX,0.)).rgb*exp(-abs(f)*.30); } st=max(st/7.-.02,0.)*vec3(1.,.72,.45)*STR; }
  c+=b*BLM+vec3(b.r,b.g*.42,b.b*.18)*.022+y*RAY+st; c=grade(c,r2); vec2 g=floor(gl_FragCoord.xy); float n=(h21(g+FRM*17.13)+h21(g*1.013+FRM*31.7+9.)-1.); float n2_=(h21(floor(g*.5)+FRM*7.7)-.5); float lm=dot(c,vec3(.3,.6,.1)); c+=(n*.030+n2_*.018)*(.45+.9*lm*(1.-lm)*2.); o=vec4(c+(h21(g+.5)-.5)/255.,1.); }`;
  return { QUAD, big, ocean, lamp, sky, planet, smoke, blit, plate, halo, beam, textV, textF, dustV, dustF, bright, down, up, rays, final };
})();
