// 有人從裡面敲玻璃。黑洞、骰子、走馬燈都是當場算的，和遊戲裡同一份算法。你在這一頁的樣子只留在顯示卡裡，不寫檔、不傳出去
(() => {
'use strict';
const $ = i => document.getElementById(i), box = $('shore'); if (!box) return;
const cv = $('sh'), ov = $('so'), q = $('sq'), go = $('sg'), sx = $('sx'), live = $('sl'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); const flat = t => { box.classList.remove('gl', 'fly'); box.classList.add('flat'); document.documentElement.classList.remove('flying'); document.body.classList.remove('hush'); if (t) q.textContent = t; go.style.display = ''; go.textContent = '看影片'; go.onclick = e => { e.stopImmediatePropagation(); const v = $('vg'); v.scrollIntoView({ block: 'center' }); v.play().catch(() => { }) } };
if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { flat('有人從裡面敲玻璃。'); return }
// ---- 著色器。和遊戲裡同一份算法：每個像素往回追一條光 ----
const VS = `#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const HD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
const float PI=3.14159265,TAU=6.28318531;in vec2 u;
float sm(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float luma(vec3 c){return dot(c,vec3(.30,.59,.11));}
`;
const ACC = `uniform sampler2D nz;uniform float tm;
vec3 ramp(float t){vec3 c=mix(vec3(.10,.012,.002),vec3(.95,.20,.035),sm(.05,.42,t));c=mix(c,vec3(1.,.56,.20),sm(.36,.72,t));c=mix(c,vec3(1.,.88,.70),sm(.66,1.10,t));return mix(c,vec3(.86,.93,1.),sm(1.15,1.9,t));}
float pat(float r,float an,float sh,float lod){float a=an/TAU,lr=log(r),s=a-sh;float n1=textureLod(nz,vec2(s*2.+lr*.55,lr*1.30),max(lod-3.,0.)).r,n2=textureLod(nz,vec2(s*3.+lr*1.10+n1*.06,lr*4.6+n1*.10),max(lod-1.,0.)).g,n3=textureLod(nz,vec2(s*5.+lr*1.9+n1*.08,lr*13.),lod).r;
return(.10+1.25*pow(sm(.22,.86,n1),1.6))*(.34+1.15*sm(.20,.82,n2))*(.52+.92*sm(.18,.86,n3));}
vec4 acc(float r,float an,float g,float lod){const float RI=2.7,RO=12.;if(r<RI*.86||r>RO)return vec4(0.);float om=1./(TAU*pow(r,1.5)),T=26.,p1=fract(tm/T),p2=fract(tm/T+.5),m=abs(p1*2.-1.);
float k=mix(pat(r,an,om*(p1-.5)*T*2.2,lod),pat(r,an+2.1,om*(p2-.5)*T*2.2,lod),m);float ed=sm(RI*.86,RI*1.12,r)*(1.-sm(RO*.42,RO,r)),dens=k*ed,te=pow(RI/r,.75)*1.02*g,lum=pow(RI/r,1.75)*pow(g,2.4);
return vec4(ramp(te*(.72+.45*k))*lum*dens*3.1,clamp(dens*1.25,0.,.96));}
`;
const ray = (brk, hit) => `vec2 sc=vec2(u.x,1.-u.y)*2.-1.-off;vec3 d=normalize(cb*vec3(sc.x*asp*th,sc.y*th,-1.));float r0=length(cp);vec3 rh=cp/r0;float dr=dot(d,rh);vec3 v=normalize(rh*(dr+w)+(d-rh*dr)*bt);
float en=max(ag*(1.+w*dr),1e-4);vec3 L=cross(cp,d),x=cp,hh=cross(x,v);float h2=dot(hh,hh)*1.5;vec3 n=normalize(nrm),a1=normalize(cross(n,vec3(.31,.1,.94))),a2=cross(n,a1);float side=dot(x,n);bool esc=false;float path=0.;int hit=0;
for(int i=0;i<110;i++){float r2=dot(x,x),r=sqrt(r2),vr=dot(x,v);if(r>max(26.,r0*1.02)&&vr>0.){esc=true;break;}if(r<1.&&vr<0.)break;${brk}
float dl=r*(.055+.085*sm(1.5,7.,r));vec3 v2=v-x*(h2/(r2*r2*r)*dl*.5),x2=x+v2*dl;float q=dot(x2,x2);v=v2-x2*(h2/(q*q*sqrt(q))*dl*.5);float s2=dot(x2,n);
if(s2*side<0.){vec3 p=mix(x,x2,side/(side-s2));float rr=length(p);if(rr>2.16&&rr<12.){float om=sqrt(.5/(rr*rr*rr)),ut=1./sqrt(max(1.-1.5/rr,.05)),g=clamp(1./(ut*max(en+om*dot(L,n),.08)),.2,2.2),ds=path+dl*.5,lod=clamp(log2(ds*th*.55*bt/rr+1e-3)+2.4+float(hit)*1.4,0.,6.),an=atan(dot(p,a2),dot(p,a1));hit++;${hit}}}
side=s2;x=x2;path+=dl;}`;
const CAM = `uniform vec3 cp,nrm;uniform mat3 cb;uniform float th,asp,w,bt,ag;uniform vec2 off;
`;
const SKY = `uniform sampler2D pano;uniform mat3 rot;uniform float skg,spx;float sk1=1.;
vec3 neb(vec3 g,float l){vec2 q=vec2(atan(g.x,-g.z)/TAU+.5,.5-asin(clamp(g.y,-1.,1.))/PI);vec3 e=pow(textureLod(pano,q,l).rgb,vec3(2.2));return e/max(1.-e*.98,.03);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 star(vec3 d,float s,float t){vec3 a=abs(d);vec2 f;float k;if(a.x>a.y&&a.x>a.z){f=d.yz/a.x;k=sign(d.x);}else if(a.y>a.z){f=d.xz/a.y;k=sign(d.y)*2.;}else{f=d.xy/a.z;k=sign(d.z)*3.;}
f*=s;vec2 c=floor(f),q=fract(f)-.5;float r=h3(vec3(c+200.,k*17.+s));if(r<t)return vec3(0.);vec2 o=(vec2(h3(vec3(c+207.,k+9.)),h3(vec3(c+213.,k+9.)))-.5)*.7;float m=pow(h3(vec3(c+203.,k+9.)),6.),dd=length(q-o)/s;return mix(vec3(1.,.80,.58),vec3(.68,.84,1.),h3(vec3(c+205.,k+9.)))*exp(-dd*dd/(spx*spx*(.8+1.6*m)))*(.10+5.*m);}
vec3 heaven(vec3 g,float l){return neb(g,l)*skg+(star(g,26.,.62)+star(g,61.,.70)*.34)*sk1;}
`;
const BAKE = HD + CAM + `layout(location=0)out vec4 H1;layout(location=1)out vec4 H2;layout(location=2)out vec4 SK;
void main(){H1=vec4(0.);H2=vec4(0.);${ray('if(hit>1)break;', 'if(hit==1)H1=vec4(rr,an,g,lod);else if(hit==2)H2=vec4(rr,an,g,lod);')}
if(hit>1&&!esc){for(int i=0;i<60;i++){float r2=dot(x,x),r=sqrt(r2),vr=dot(x,v);if(r>max(26.,r0*1.02)&&vr>0.){esc=true;break;}if(r<1.&&vr<0.)break;float dl=r*.14;v-=x*(h2/(r2*r2*r)*dl);x+=v*dl;}}
SK=esc?vec4(normalize(v),1.):vec4(0.);}`;
const SHADE = HD + ACC + SKY + `uniform sampler2D H1,H2,SK;out vec4 o;
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(H1,i,0),b=texelFetch(H2,i,0),s=texelFetch(SK,i,0);vec3 c=vec3(0.);float tr=1.;
if(a.x>0.){vec4 k=acc(a.x,a.y,a.z,a.w);c+=k.rgb;tr*=1.-k.a;}if(b.x>0.){vec4 k=acc(b.x,b.y,b.z,b.w);c+=k.rgb*tr;tr*=1.-k.a;}if(s.w>0.&&tr>.01)c+=tr*heaven(rot*s.xyz,0.);o=vec4(min(c,vec3(40.)),1.);}`;
const FALL = HD + ACC + SKY + CAM + `uniform float expo;out vec4 o;
void main(){vec3 col=vec3(0.);float tr=1.;${ray('if(tr<.02)break;', 'vec4 c=acc(rr,an,g,lod);col+=tr*c.rgb;tr*=1.-c.a;')}
if(esc){vec3 g=rot*normalize(v);float gs=clamp(1./en,.05,30.);sk1=.55/pow(max(gs,1.),1.7);vec3 s=heaven(g,max(log2(bt*th*3.)-.4,0.));s*=pow(gs,1.6);s*=mix(vec3(1.),vec3(.80,.92,1.25),clamp((gs-1.)*.35,0.,1.));s*=mix(vec3(1.),vec3(1.2,.72,.42),clamp((1.-gs)*1.2,0.,1.));col+=tr*s;}
o=vec4(min(col*expo,vec3(40.)),1.);}`;
const TOWER = HD + `uniform sampler2D atlas,nz,tags,order,page;uniform vec2 grid;uniform float cnt,th,asp,pix,ncol,pitch,lit,reach,gold,hot,hotk,tm,opn,smear,fa,cw;uniform vec3 cp;uniform mat3 cb;out vec4 o;
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
vec3 cell(float id,vec2 f,float l){float k=floor(texelFetch(order,ivec2(int(id),0),0).r*255.+.5);vec2 c=vec2(mod(k,grid.x),floor(k/grid.x)),e=vec2(.006,.010)*exp2(l*.7);f=clamp(f,e,1.-e);return dec(textureLod(atlas,vec2(c.x+f.x,c.y+1.-f.y)/grid,l).rgb);}
void main(){vec2 sc=vec2(u.x,1.-u.y)*2.-1.;vec3 d=normalize(cb*vec3(sc.x*asp*th,sc.y*th,-1.));float A=max(dot(d.xy,d.xy),1e-6),B=dot(cp.xy,d.xy),C=dot(cp.xy,cp.xy)-1.,t=(-B+sqrt(max(B*B-A*C,0.)))/A;vec3 p=cp+d*t;
float an=atan(p.y,p.x)/TAU+.5,a=fract(an),wd=TAU/ncol,v=-p.z/pitch-a,row=floor(v),q0=a*ncol,col=floor(q0);vec2 f=vec2(fract(q0),fract(v));float id=row*ncol+col;
float hh=wd*.90*fa/pitch;vec2 m=vec2(.05,(1.-hh)*.42),q=vec2((f.x-m.x)/.90,(f.y-m.y)/hh),px=pix*t/vec2(wd*.90,pitch*hh)/vec2(1.,max(sqrt(max(1.-d.z*d.z,.004)),.06));
float lod=max(log2(max(px.x*cw,px.y*cw*fa)),0.),inq=sm(-px.x,px.x,q.x)*sm(-px.x,px.x,1.-q.x)*sm(-px.y,px.y,q.y)*sm(-px.y,px.y,1.-q.y),mine=step(0.,id)*step(id,cnt-.5),seed=h1(id+3.),dist=length(p-cp),fall=exp(-dist/reach);
float fib=textureLod(nz,vec2(an*9.,p.z*2.3),max(lod-1.,0.)).r,fib2=textureLod(nz,vec2(an*31.,p.z*1.1),lod).g;vec3 im=vec3(0.);
if(mine>.5){im=cell(id,q,lod);if(id==hot)im=mix(im,dec(textureLod(page,vec2(q.x,1.-q.y),max(lod+2.,0.)).rgb),sm(1.2,.2,lod));if(smear>.001){vec3 s=im;for(int i=1;i<6;i++){float k=id+float(i)*smear*.5;s+=cell(clamp(floor(k),0.,cnt-1.),vec2(fract(q.x+float(i)*smear*.13),q.y),lod+1.5);}im=mix(im,s/6.,min(smear,1.));}}
else if(id>=0.&&cnt>0.){float s2=h1(id+9.),s3=h1(id+5.);vec3 oo=cell(floor(seed*max(cnt-1.,0.)),vec2(s2>.5?1.-q.x:q.x,q.y),lod+1.4);im=mix(vec3(.46,.60,.88)*luma(oo),oo,.16)*(.34+.10*sin(tm*(.7+2.*s2)+s3*40.)+.05*sin(tm*23.*s3))*step(.16,s3)+vec3(.006,.008,.012);}
float vig=1.-.42*pow(length((q-.5)*vec2(1.25,1.15))*1.28,3.),lum=luma(im),deep=clamp(gold+sm(0.,6.,dist)*.42,0.,1.)*mine;vec3 pic=mix(im,vec3(1.,.72,.42)*lum*1.5,deep)*(.78+.40*fib)*clamp(vig,0.,1.)*1.9;float on=id==hot?hotk:0.;pic*=1.+on*.5;
vec2 bd=abs(q-.5)-.5;float ed=max(bd.x*wd*.90,bd.y*pitch*hh);vec2 bw=vec2(pix*t,pix*t/max(sqrt(max(1.-d.z*d.z,0.)),.10));float lw=abs(bd.x*wd*.90-ed)<1e-6?bw.x:bw.y,l1=clamp(.0022/(lw+.0022),0.,1.)*sm(.0022+lw,.0016,abs(ed-.0078)),rail=min(abs(fract(v)-.004),abs(fract(v)-.996))*pitch,l2=clamp(.003/(bw.y+.003),0.,1.)*sm(.003+bw.y,.0022,abs(rail-.008));
float shin=pow(max(1.-abs(d.z),0.),3.)*(.4+.6*fib2);vec3 wood=vec3(.0075,.0065,.0070)*(.5+1.5*fib2)+vec3(.05,.045,.05)*shin*.35,avg=mine>.5?cell(id,vec2(.5),6.5):vec3(0.);wood+=avg*(.55*exp(-max(ed,0.)/.018)+.05)*(.6+.6*fib2)*mine;
vec3 gl=vec3(1.,.66,.30)*(.55+.75*fib2);wood+=gl*l1*(.55+.75*dot(avg,vec3(1.))+.5*on)*(.25+.75*mine)+gl*l2*.34;
if(mine>.5){vec2 tq=vec2((.5-f.x)*wd/.230+.5,(f.y-(m.y+hh)-.045)*pitch/.036);if(tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.){vec2 tc=vec2(mod(id,16.),floor(id/16.));wood+=vec3(1.,.76,.46)*textureLod(tags,(tc+tq)/vec2(16.,10.),max(log2(pix*t*128./.230),0.)).a*.62;}}
vec3 c=mix(wood,pic,inq);c*=1.-sm(-.2,-1.4,id/ncol);c*=fall*lit*sm(0.,1.,opn*6.-dist+1.);o=vec4(min(c,vec3(20.)),1.);}`;
const BLOOM = HD + `uniform sampler2D S;out vec4 o;vec3 B(vec2 p,float l){vec2 k=exp2(l)/vec2(textureSize(S,0))*.62;return(textureLod(S,p+k*vec2(1.,.4),l)+textureLod(S,p+k*vec2(-.4,1.),l)+textureLod(S,p+k*vec2(-1.,-.4),l)+textureLod(S,p+k*vec2(.4,-1.),l)).rgb*.25;}
void main(){vec2 p=vec2(u.x,1.-u.y);o=vec4(B(p,2.)*.30+B(p,3.)*.26+B(p,4.)*.20+B(p,5.)*.14+B(p,6.)*.10,1.);}`;
const PAGE = HD + `uniform sampler2D S,Bm,ink,nz;uniform float asp,K,tw,shd,blm,dsz,dh,dk,ina,ch,px;uniform vec2 ctr,dc,par;uniform mat3 dr;uniform mat2 ds;uniform vec4 cur;out vec4 o;
vec3 tone(vec3 x){x=max(x,0.);float l=max(max(x.r,x.g),x.b);x=mix(x,vec3(l),sm(1.2,14.,l)*.75);return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 bgd(vec2 p,float l){return textureLod(S,p,l).rgb;}
float bx(vec3 p){vec3 q=abs(p)-.86;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.14;}
vec3 nrmb(vec3 p){vec3 q=abs(p)-.86;vec3 m=max(q,0.);float l=length(m);return l>1e-4?m/l*sign(p):(q.x>q.y&&q.x>q.z?vec3(sign(p.x),0.,0.):q.y>q.z?vec3(0.,sign(p.y),0.):vec3(0.,0.,sign(p.z)));}
float pd(int n,vec2 q){const float k=.47;float d=9.;if(n==1||n==3||n==5)d=length(q)*(n==1?.72:1.);if(n>1)d=min(d,min(length(q-vec2(-k,k)),length(q-vec2(k,-k))));if(n>3)d=min(d,min(length(q-k),length(q+k)));if(n==6)d=min(d,min(length(q-vec2(k,0.)),length(q+vec2(k,0.))));return d;}
int face(vec3 p,out vec2 q){vec3 a=abs(p);if(a.z>=a.x&&a.z>=a.y){q=vec2(p.x*sign(p.z),p.y);return p.z>0.?1:6;}if(a.x>=a.y){q=vec2(-p.z*sign(p.x),p.y);return p.x>0.?2:5;}q=vec2(p.x,-p.z*sign(p.y));return p.y>0.?3:4;}
vec4 die(vec2 v,vec2 su){float R=dot(v,v);if(R>3.4)return vec4(0.);vec3 ro=vec3(0.,0.,8.),rd=normalize(vec3(v.x,-v.y,-8.));vec3 a=ro*dr,b=rd*dr;float t=6.1,h=0.;for(int i=0;i<34;i++){h=bx(a+b*t);if(h<.0012)break;t+=h;if(t>10.2)return vec4(0.);}if(h>.02)return vec4(0.);
vec3 p=a+b*t,n=nrmb(p),nw=dr*n;float c=max(dot(-b,n),0.),F=.045+.955*pow(1.-c,5.);vec3 rl=reflect(rd,nw);vec3 re=bgd(clamp(vec2(.5+rl.x*.42,.52+rl.y*.42),.02,.98),4.2)*1.1+vec3(.55,.70,1.)*pow(max(dot(rl,normalize(vec3(-.5,.75,.45))),0.),26.)*.9+vec3(1.,.62,.30)*pow(max(dot(rl,normalize(vec3(.85,.2,.4))),0.),12.)*.35;
vec3 r=refract(b,n,1./1.42);vec3 iv=1./r,t2=(sign(r)*.985-p)*iv;float e=min(t2.x,min(t2.y,t2.z));vec3 p2=p+r*e,n2=nrmb(p2*1.0001);vec3 r2=refract(r,-n2,1.42);if(dot(r2,r2)<.01)r2=reflect(r,-n2);vec3 w2=dr*r2,wp=dr*p2;vec2 so=su+vec2((wp.x-v.x)*.05+w2.x*.20,(wp.y+v.y)*.05+w2.y*.20)*vec2(1./asp,1.);
vec3 rf=bgd(clamp(so,.01,.99),1.4)*vec3(.80,.86,.95)*1.15+vec3(.004,.006,.010);vec2 q;int f=face(p,q);float d1=pd(f,q),m=max(abs(q.x),abs(q.y));vec2 qb;int fb=face(p2,qb);float d2=pd(fb,qb),m2=max(abs(qb.x),abs(qb.y));
float fz=textureLod(nz,p2.xy*.35+p2.z*.21,2.).r;vec3 col=rf*(.72+.35*fz)*(1.-F)+re*F;col+=vec3(.95,.90,.80)*(sm(.115,.085,d2)*.55+exp(-d2*d2*55.)*.10)*(1.-F);col+=vec3(1.,.70,.36)*(sm(.030,.008,abs(m2-.88))*.20);
float pp=sm(.142,.118,d1);col=mix(col,vec3(1.,.965,.88)*(2.1+.9*sm(.11,.0,d1)),pp);col+=vec3(1.,.80,.52)*exp(-d1*d1*26.)*.17;float el=sm(.030,.006,abs(m-.885));col+=vec3(1.,.70,.36)*el*(.55+.45*fz);col+=vec3(1.,.72,.40)*pow(1.-c,2.6)*.30;
col+=dh*(vec3(1.,.52,.16)*(.055+.40*pow(1.-c,1.6))+vec3(1.,.72,.36)*el*.9+vec3(1.,.60,.24)*fz*.10);return vec4(col,1.);}
vec4 suck(vec2 s){vec2 d=(s-ctr)*vec2(asp,1.);float r=max(length(d),1e-4),a=atan(d.y,d.x),n=textureLod(nz,vec2(a/TAU*3.,.31),0.).r*.65+textureLod(nz,vec2(a/TAU*17.,.77),1.).g*.35,k=K*(.45+1.1*n),r1=pow(pow(r,1.5)+k,.6667),sw=tw*k/(r+.12);vec4 c=vec4(0.);float W=0.;
for(int i=0;i<5;i++){float q=pow(pow(r,1.5)+k*(1.+float(i)*.05),.6667),g=a-sw*(1.+float(i)*.03);vec2 z=ctr+vec2(cos(g),sin(g))*q/vec2(asp,1.);float w=1.-float(i)*.12;c+=textureLod(ink,z,0.)*step(0.,z.x)*step(z.x,1.)*step(0.,z.y)*step(z.y,1.)*w;W+=w;}
c/=W;float st=clamp(r1/r-1.,0.,6.);c.rgb=mix(c.rgb,c.rgb*vec3(1.25,.78,.42),clamp(st*.5,0.,.85));return c*clamp(1.+st*.25,1.,1.6)*sm(.012,.055,r);}
float arw(vec2 p,float s){p/=s;vec2 V[7];V[0]=vec2(0.);V[1]=vec2(0.,16.6);V[2]=vec2(3.9,12.9);V[3]=vec2(6.4,18.9);V[4]=vec2(8.9,17.8);V[5]=vec2(6.4,11.9);V[6]=vec2(11.7,11.9);float d=dot(p-V[0],p-V[0]),s1=1.;for(int i=0,j=6;i<7;j=i,i++){vec2 e=V[j]-V[i],w=p-V[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=V[i].y,p.y<V[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s1=-s1;}return s1*sqrt(d)*s;}
void main(){vec2 p=vec2(u.x,1.-u.y)+par;vec3 c=bgd(p,0.)+textureLod(Bm,p,0.).rgb*blm;vec2 v=vec2((u.x-dc.x)*asp,u.y-dc.y);float gd=length(v)/max(dsz,1e-3);c*=1.-shd*sm(.30,1.02,u.y)*sm(1.05,.30,u.x);c*=1.-.62*shd*sm(.15,.0,u.y);
if(dsz>0.){c+=(vec3(1.,.66,.34)*(.020+.16*dh)*exp(-gd*gd*.42)+vec3(.35,.50,.8)*.010*exp(-gd*gd*.30));vec2 q=ds*v/dsz;vec4 a=die(q,p),b=vec4(0.);if(a.a>0.||dot(q,q)<3.4){vec2 e=vec2(px,px)*.36/dsz;b=die(q+e*vec2(1.,.4),p);vec4 g=die(q+e*vec2(-.4,1.),p),h=die(q+e*vec2(-.6,-1.),p);a=vec4(a.rgb*a.a+b.rgb*b.a+g.rgb*g.a+h.rgb*h.a,a.a+b.a+g.a+h.a)*.25;}c=c*(1.-a.a)+a.rgb;}
c=pow(tone(c*dk),vec3(1./2.2));vec4 t=K>0.?suck(u):textureLod(ink,u,0.);t*=ina;c=c*(1.-t.a)+t.rgb;
if(cur.z>0.){vec2 q=(u-cur.xy)*vec2(asp,1.)*ch;if(abs(q.x)<60.&&abs(q.y)<60.){float d=arw(q,1.5);float sh=arw(q-vec2(1.5,2.5),1.5);c*=1.-.35*sm(4.,-1.,sh)*cur.z;c=mix(c,vec3(.04),sm(1.2,.2,d)*cur.z);c=mix(c,vec3(1.),sm(-.2,-1.2,d)*cur.z);}}
c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;o=vec4(c,1.);}`;
const REC = HD + `uniform sampler2D scr;uniform float l;out vec4 o;void main(){o=textureLod(scr,vec2(u.x,1.-u.y),l);}`;
const GLASS = HD + `uniform sampler2D scr,nz,you;uniform float mir,room,asp,lean,tm,who,dim,dark,kz;uniform vec2 look;uniform vec4 torch,torch2,rip[6],blk;out vec4 o;
vec3 P(vec2 s,float l){return textureLod(scr,vec2(s.x,1.-s.y),max(l+kz,0.)).rgb;}
vec4 s4(vec2 q,float l){vec2 k=exp2(l)/vec2(384.,256.)*.75;return(textureLod(you,q,l)*2.+textureLod(you,q+k*vec2(1.,.4),l)+textureLod(you,q+k*vec2(-.4,1.),l)+textureLod(you,q+k*vec2(-1.,-.4),l)+textureLod(you,q+k*vec2(.4,-1.),l))/6.;}
float bok(vec2 p,vec2 c,float r){float d=length(p-c);return sm(r+.006,r-.006,d)*(.62+.38*sm(r*.72,r,d));}
void main(){vec2 off=vec2(0.);float ri=0.,rl=0.;for(int i=0;i<6;i++){float t=rip[i].z;if(rip[i].w<=0.||t>2.6)continue;vec2 d=(u-rip[i].xy)*vec2(asp,1.);float r=length(d),R=t*.62,x=(r-R)/.030,wv=sin(x*1.9)*exp(-x*x*.30)*exp(-t*1.9)*rip[i].w;off+=d/max(r,1e-3)*wv*.018;ri+=wv*exp(-r*1.2);rl+=(exp(-pow((r-R)/.075,2.))*1.5+sm(R,0.,r)*.30)*exp(-t*1.35)*rip[i].w;}
vec2 s=u+off/vec2(asp,1.);if(mir>.5)s.x=1.-s.x;float ca=length(off)*.35+.0006*mir;vec3 c=vec3(P(s+vec2(ca,0.),-9.).r,P(s,-9.).g,P(s-vec2(ca,0.),-9.).b);
if(dark>.001){float td=length((u-torch.xy)*vec2(asp,1.))/max(torch.z,.01),t2=length((u-torch2.xy)*vec2(asp,1.))/max(torch2.z,.01),lt0=torch.w*(exp(-td*td*1.6)+.35*exp(-td*1.4))+torch2.w*exp(-t2*t2*1.4),g0=luma(c);vec3 cold=mix(c,g0*vec3(.72,.84,1.10),.55)*.15,lit=c*min(lt0*vec3(1.15,1.,.80)+rl*vec3(.85,.95,1.10),vec3(1.7));lit/=1.+max(luma(lit)-.50,0.)*1.15;c=mix(c,cold+lit,dark);}
if(room>.001){vec2 p=(u-vec2(.5,.36))*vec2(asp,1.),hd=vec2(look.x*.055,look.y*.02+sin(tm*1.15)*.0035-lean*.015);float sc=1.+lean*.09;vec2 yq=p/sc-hd;yq.x+=hd.x*.55*sm(.10,.45,yq.y);vec2 yu=vec2(yq.x/1.5+.5,yq.y+.36);float yl=2.75-lean*.35;vec4 yt=s4(vec2(yu.x,min(yu.y,.97)),yl)*step(0.,yu.x)*step(yu.x,1.)*step(0.,yu.y),yw=s4(vec2(yu.x,min(yu.y,.95)),yl+1.6);float body=sm(.08,.92,yt.a)*who;
float n=textureLod(nz,u*vec2(1.7,1.)*.30+.2,3.).r;vec2 w=vec2((u.x-.5)*asp+.889,u.y);vec3 rm=vec3(.300,.178,.096)*exp(-pow(length((w-vec2(1.244,.30))*vec2(1.,1.25))/.62,2.))*(.75+.5*n)+vec3(.070,.088,.125)*exp(-pow(length(w-vec2(.213,.30))/.50,2.))+vec3(.014,.014,.018);
rm+=vec3(.55,.33,.15)*bok(w,vec2(1.42,.17),.058)*.75+vec3(.50,.28,.12)*bok(w,vec2(1.55,.25),.044)*.45+vec3(.28,.36,.50)*bok(w,vec2(.16,.20),.036)*.50+vec3(.24,.32,.46)*bok(w,vec2(.27,.27),.028)*.38+vec3(.42,.22,.10)*bok(w,vec2(1.31,.29),.030)*.35;
vec3 nn=vec3((yt.rg+.05)/(yt.a+.10)*2.-1.,0.);nn.z=sqrt(max(1.-dot(nn.xy,nn.xy),0.));float ao=(yt.b+.05)/(yt.a+.05);vec3 lt=vec3(0.);
for(int i=0;i<6;i++){vec2 lp=vec2(float(i%3)*.40+.10,float(i/3)*.55+.22);vec3 lc=P(vec2(1.-lp.x,lp.y),7.5);lc=mix(lc,luma(lc)*vec3(1.05,1.,.95),.42)*(1.-.93*dark);vec3 ld=normalize(vec3((lp.x-.5)*2.-yq.x*1.4,-(lp.y-.5)*1.5+(yq.y-.05)*1.2,.95));lt+=(lc*lc*.62+lc*.26+vec3(.016,.019,.026))*pow(max(dot(nn,ld),0.),1.4);}
vec3 td3=normalize(vec3((torch.x-.5)*2.-yq.x*1.4,-(torch.y-.5)*1.5+(yq.y-.05)*1.2,.8));lt+=vec3(.95,.70,.42)*.34*dark*torch.w*pow(max(dot(nn,td3),0.),2.2)*exp(-length((torch.xy-vec2(.5+hd.x/asp,.42))*vec2(asp,1.))*1.1);
vec3 fig=vec3(.009,.010,.013)+lt*mix(vec3(.20,.17,.16),vec3(.62,.50,.43),sm(.24,.10,length((yq-vec2(0.,.03))*vec2(1.3,1.))))*ao*.95;float fr=body*(1.-sm(.35,1.,yw.a))*1.5;fig+=vec3(.62,.36,.16)*fr*sm(-.1,.7,nn.x)*.55+vec3(.16,.25,.42)*fr*sm(-.1,.7,-nn.x)*.42+vec3(.30,.20,.12)*fr*max(nn.y,0.)*.25;
rm*=1.65*(1.-.42*dark);fig*=1.-.25*dark;vec3 by=mix(rm,fig,body),lo=P(s,5.)*.55+P(s,6.2)*.45,ik=max(c-lo*.90,0.)*1.10+c*.20,dd=mix(c,ik*.80,room);float Lm=luma(dd);c=dd+by*room*(1.-sm(.02,.80,Lm))*(1.-dd*.4);
float sheen=sm(.35,0.,abs(fract(u.x*.9+u.y*.35+.18)-.5)-.12)*.012;c+=vec3(.7,.85,1.)*sheen*room;c*=1.-.45*room*sm(.42,.80,length((u-.5)*vec2(1.1,1.)));}
c+=vec3(.85,.93,1.)*max(ri,0.)*.30;c=mix(c*dim,blk.rgb,blk.a);o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;
// ---- 小工具 ----
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }, ez = u => u * u * (3 - 2 * u);
const { sin, cos, PI, sqrt, exp, hypot } = Math, TAU = PI * 2;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => mul(a, 1 / Math.max(1e-9, hypot(...a)));
const rotv = (v, k, a) => add(add(mul(v, cos(a)), mul(cross(k, v), sin(a))), mul(k, dot(k, v) * (1 - cos(a)))), rotB = (b, k, a) => b.map(v => rotv(v, k, a));
const look = (d, up) => { const z = mul(norm(d), -1), x = norm(cross(up, z)); return [x, cross(z, x), z] }, m3 = b => [...b[0], ...b[1], ...b[2]];
// ---- GL ----
let FH = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA32F : gl.RGBA16F; gl.getExtension('EXT_color_buffer_half_float'); const PC = gl.getExtension('KHR_parallel_shader_compile');
class Prog {
	constructor(f) { const s = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o }; this.p = gl.createProgram(); this.f = s(gl.FRAGMENT_SHADER, f); gl.attachShader(this.p, s(gl.VERTEX_SHADER, VS)); gl.attachShader(this.p, this.f); gl.linkProgram(this.p) }
	get done() { return this.U || !PC || gl.getProgramParameter(this.p, PC.COMPLETION_STATUS_KHR) }
	go() { if (!this.U) { if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) throw new Error('著色器：' + gl.getShaderInfoLog(this.f) + gl.getProgramInfoLog(this.p)); this.U = {}; for (let i = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(this.p, i); this.U[a.name.replace('[0]', '')] = [gl.getUniformLocation(this.p, a.name), a.type] } } gl.useProgram(this.p); return this }
	draw(o, w, h, un) {
		this.go(); gl.bindFramebuffer(gl.FRAMEBUFFER, o); if (Array.isArray(w)) gl.viewport(...w); else gl.viewport(0, 0, w, h); let n = 0;
		for (const k in un) { const q = this.U[k]; if (!q) continue; const [l, t] = q, v = un[k]; if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v); else if (t === gl.FLOAT_MAT2) gl.uniformMatrix2fv(l, false, v); else { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, n++) } }
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
}
const par = (t, a, wr = gl.CLAMP_TO_EDGE, mg = gl.LINEAR) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mg); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr) };
const mkt = (w, h, f, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); const nr = f === gl.RGBA32F; par(t, mip ? gl.LINEAR_MIPMAP_LINEAR : nr ? gl.NEAREST : gl.LINEAR, gl.CLAMP_TO_EDGE, nr ? gl.NEAREST : gl.LINEAR); return t };
const fbo = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f };
const mips = t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D) };
const imgt = async (src, wr) => { const im = new Image(); im.src = src; await im.decode(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); par(t, gl.LINEAR_MIPMAP_LINEAR, wr); return t };
// ---- 狀態 ----
let W = 1, H = 1, DPR = 1, asp = 1, PW = 1, PH = 1, SW = 1, SH_ = 1, RS = .84, FS = .5, X = {}, T = {}, pr = {}, inkT = null, inkOK = false;
let clock = 0, clk = 40 + Math.random() * 60, frz = 1, dk = 0, dkt = 0, mode = 'idle', fly = false, vis = true, run = 0, seen = false, first = true, visited = false;
let mp = [.5, .5], mIn = false, hist = [], rips = [], gp = [1.1, .3], ga = 0, gk = 0, gtr = [], ring = null, num = null, blk = [0, 0, 0, 0], cur = [.5, .5], ca = 0, ctr2 = [], room = 0, lean = 0, stl = 0, who = 1;
let die = { a: 0, b: 0, k: 1, h: 0, ht: 0 }, off = [0, 0], dc = [.5, .6], dsz = .08, K = 0, dp = null, F0 = 40, ina = 1, cps = null, tw = null, past = null, goldA = 0, wideL = true;
const N = [0, 1, 0], R0 = 17, H0 = .185, AZ = .6, ROLL = .30, ROT = m3(rotB(rotB([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 1, 0], 2.35), [0, 0, 1], .5));
let hurry = 1, ready = false, ft = []; const STOP = {}, waits = [], anims = [];
const wait = s => { const m = run; return new Promise((r, j) => waits.push([clock + s / hurry, () => m === run ? r() : j(STOP)])) }, anim = (s, f) => { const m = run; return new Promise((r, j) => anims.push({ t: 0, s: s / hurry, f, m, r, j })) };
// ---- 錄這一頁：只在顯示卡裡，不寫檔、不傳出去 ----
const CAP = 150, NX = 10, NY = 15; let ord = [], tms = [], free = [], kc = -1, CW = 256, CH = 144, lastS = -9, tapT = 0;
function thin() { for (let i = 1; i < ord.length - 24 && free.length < 40; i++) if (ord[i] !== kc) { free.push(ord[i]); ord.splice(i, 1); tms.splice(i, 1) } }
function snap() { if (!free.length) thin(); if (!free.length) return -1; const c = free.pop(); page(true); mips(T.P); pr.rec.draw(X.A, [c % NX * CW, Math.floor(c / NX) * CH, CW, CH], 0, { scr: T.P, l: Math.log2(PW / CW) }); ord.push(c); tms.push(clock); return c }
// ---- 鏡頭：和遊戲裡掉進去的那一段同一條路 ----
const rad = u => { if (u >= .74) return 1 + .02 * Math.pow(2e-6, cl((u - .74) / .26)); const s = u / .74; return exp(lerp(Math.log(R0), Math.log(1.02), lerp(s, ez(s), .55))) };
const way = u => { const s = cl(u / .82), h = lerp(lerp(H0, .085, ss(0, .58, u)), .24, ss(.6, .84, u)), f = rotv([cos(AZ), 0, sin(AZ)], N, -TAU * .5 * ez(s)); return add(mul(f, cos(h)), mul(N, sin(h))) };
function pose(u) {
	const r = rad(u), d = way(u), up = norm(add(N, mul(cross(d, N), lerp(ROLL, .34, ss(.1, .6, u))))); let b = look(mul(d, -1), up); b = rotB(b, b[1], -PI * ss(.565, .775, u)); b = rotB(b, b[1], -.1 * sin(PI * ss(.15, .6, u))); b = rotB(b, b[0], .1 * sin(PI * ss(.2, .75, u)));
	let fv = lerp(lerp(F0, Math.max(52, F0), ss(0, .25, u)), 78, ss(.25, .6, u)); fv = lerp(fv, 58, ss(.72, .95, u)); const k = ss(0, .24, u) * (1 - ss(.56, .75, u)), w = sqrt(1 / r) * k, A = sqrt(Math.max(1 - 1 / r, 1e-12)), g = sqrt(Math.max(1 - w * w, 1e-12)), o = 1 - ss(0, .3, u);
	return { cp: mul(d, r), cb: m3(b), nrm: N, th: Math.tan(fv * PI / 360), asp, w, bt: g / A, ag: A / g, off: [off[0] * o, off[1] * o], expo: cl(Math.pow(r / 14, .62), .12, 1) * lerp(1, .75, ss(.75, .9, u)) * (1 - ss(.975, 1, u)) };
}
// ---- 把網頁上的字畫進畫面裡，這樣敲玻璃的時候，字也會跟著晃 ----
const ink = document.createElement('canvas'), ix = ink.getContext('2d');
function paint(el, B) {
	const cs = getComputedStyle(el), o = +cs.opacity; if (cs.visibility === 'hidden' || cs.display === 'none') return; const r = el.getBoundingClientRect(), x0 = r.left - B.left, y0 = r.top - B.top; ix.globalAlpha = 1;
	const bg = cs.backgroundColor; if (bg && !/, 0\)$|transparent/.test(bg)) { ix.fillStyle = el.matches(':hover') && el.dataset.hot || bg; ix.fillRect(x0, y0, r.width, r.height) } const bw = parseFloat(cs.borderTopWidth); if (bw) { ix.strokeStyle = cs.borderTopColor; ix.lineWidth = bw; ix.strokeRect(x0 + bw / 2, y0 + bw / 2, r.width - bw, r.height - bw) }
	if (el === document.activeElement && el.matches(':focus-visible')) { ix.strokeStyle = '#e0ae62'; ix.lineWidth = 2; ix.strokeRect(x0 - 5, y0 - 5, r.width + 10, r.height + 10) }
	const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange();
	while (tw.nextNode()) { const n = tw.currentNode, c = getComputedStyle(n.parentElement); if (c.visibility === 'hidden') continue; ix.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; ix.fillStyle = c.color; ix.shadowColor = el.dataset.sh ? 'rgba(0,0,0,.75)' : 'transparent'; ix.shadowBlur = el.dataset.sh ? 18 * DPR : 0; ix.textBaseline = 'alphabetic'; const s = n.data; for (let i = 0; i < s.length; i++) { if (!s[i].trim()) continue; rg.setStart(n, i); rg.setEnd(n, i + 1); const q = rg.getClientRects()[0]; if (!q || !q.width) continue; const m = ix.measureText(s[i]), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; ix.fillText(s[i], q.left - B.left, q.top - B.top + (q.height - a - d) / 2 + a) } } ix.shadowBlur = 0;
}
function inkUp() {
	if (!inkT) return; ink.width = PW; ink.height = PH; ix.setTransform(DPR, 0, 0, DPR, 0, 0); const B = cv.getBoundingClientRect(); for (const e of box.querySelectorAll('[data-ink]')) paint(e, B); if (fly) for (const e of document.querySelectorAll('nav.top .in>*')) paint(e, { left: 0, top: 0 });
	gl.bindTexture(gl.TEXTURE_2D, inkT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); inkOK = true;
}
let inkQ = false; const inkSoon = () => { inkQ = true; wake() };
function say(t, b, more) { q.textContent = t; go.textContent = b || go.textContent; go.style.display = b ? '' : 'none'; box.classList.toggle('after', !!more); live.textContent = t; inkSoon() }
const cap = (t, h = 3) => { const c = $('sc'); c.textContent = t; live.textContent = t; c.classList.toggle('on', !!t); clearTimeout(cap.t); if (t) cap.t = setTimeout(() => c.classList.remove('on'), h * 1000) }, big = (t, a) => { const c = $('st'); if (t !== null) c.textContent = t; c.style.opacity = a };
// ---- 尺寸 ----
function fit() {
	const w = Math.max(200, box.clientWidth), h = Math.max(200, box.clientHeight); let d = Math.min(devicePixelRatio || 1, 1.5); while (w * d * h * d > 2.35e6) d *= .96; const pw = Math.round(w * d), ph = Math.round(h * d); if (pw === PW && ph === PH && X.P) return; W = w; H = h; DPR = d; PW = pw; PH = ph; asp = W / H; wideL = asp > .95;
	cv.width = ov.width = PW; cv.height = ov.height = PH; F0 = 2 * Math.atan(Math.max(.345, .30 / asp)) * 180 / PI; off = wideL ? [.24, .30] : [0, .52]; dc = wideL ? [.555, .665] : [.5, .525]; dsz = wideL ? .088 : Math.min(.064, .145 * asp);
	for (const k of ['P', 'S', 'B', 'G']) if (X[k]) gl.deleteFramebuffer(X[k]); for (const k of ['P', 'S', 'B', 'H1', 'H2', 'SK']) if (T[k]) gl.deleteTexture(T[k]);
	T.P = mkt(PW, PH, gl.RGBA8, true); X.P = fbo(T.P); SW = Math.round(PW * RS); SH_ = Math.round(PH * RS); T.S = mkt(SW, SH_, gl.RGBA16F, true); X.S = fbo(T.S); T.B = mkt(Math.max(2, SW >> 2), Math.max(2, SH_ >> 2), gl.RGBA16F); X.B = fbo(T.B); T.H1 = mkt(SW, SH_, gl.RGBA16F); T.H2 = mkt(SW, SH_, gl.RGBA16F); T.SK = mkt(SW, SH_, FH); X.G = fbo(T.H1, T.H2, T.SK); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && FH !== gl.RGBA16F) { gl.deleteFramebuffer(X.G); gl.deleteTexture(T.SK); FH = gl.RGBA16F; T.SK = mkt(SW, SH_, FH); X.G = fbo(T.H1, T.H2, T.SK) } X.baked = false;
	if (!inkT) { inkT = gl.createTexture(); par(inkT, gl.LINEAR) }
	if (!T.A) { CW = wideL ? 256 : 160; CH = Math.round(CW / asp / 2) * 2; T.A = mkt(CW * NX, CH * NY, gl.RGBA8, true); X.A = fbo(T.A); free = [...Array(CAP).keys()].reverse() } inkQ = true;
}
// ---- 畫 ----
const FACE = { 1: [0, 0], 6: [0, PI], 2: [0, -PI / 2], 5: [0, PI / 2] };
function dieM() { const u = die.k, e = u < 1 ? (u < .82 ? ez(u / .82) * 1.05 : lerp(1.05, 1, ez((u - .82) / .18))) : 1, a = lerp(die.a, die.b, e), I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; const t = clk * .5; return rotB(rotB(rotB(I, [0, 1, 0], a), [0, 1, 0], -.50 + sin(t * .9) * .06 + (mIn && mode === 'idle' && fine ? (mp[0] - .5) * .25 : 0)), [1, 0, 0], .36 + cos(t * .7) * .04) }
function page(withCur) {
	let c = [0, 0, 0, 0]; if (withCur && mIn && fine) c = [mp[0], mp[1], 1, 0]; if (past && past.p) c = [past.p[0], past.p[1], 1, 0]; let D = dc, z = dsz, M = [1, 0, 0, 1]; if (dp) { D = dp.c; z = dsz * dp.s; M = dp.m } const hop = die.k < 1 ? sin(PI * cl(die.k * 1.1)) * .02 : 0;
	pr.page.draw(X.P, PW, PH, { S: T.S, Bm: T.B, ink: inkT, nz: T.nz, asp, K, tw: .5, shd: mode === 'tower' || mode === 'fall' ? 0 : .72 * ina, blm: mode === 'tower' ? .34 : .62, dsz: mode === 'tower' || mode === 'fall' && !dp ? 0 : z, dh: die.h, dk: 1, ina: mode === 'tower' || !inkOK ? 0 : ina, ch: H, px: 1 / H, ctr: [.5 + off[0] / 2, .5 - off[1] / 2], dc: [D[0], D[1] - hop], par: [0, 0], dr: m3(dieM()), ds: M, cur: c });
}
function render() {
	if (inkQ && !(K > 0)) { inkQ = false; inkUp() }
	if (mode === 'fall') { const w = Math.round(PW * FS), h = Math.round(PH * FS); if (!X.F || X.Fw !== w || X.Fh !== h) { if (X.F) { gl.deleteFramebuffer(X.F); gl.deleteTexture(T.F) } T.F = mkt(w, h, gl.RGBA16F, true); X.F = fbo(T.F); X.Fw = w; X.Fh = h } pr.fall.draw(X.F, w, h, { ...cps, nz: T.nz, pano: T.neb, rot: ROT, skg: SKG, spx: 2 * cps.th / h * .8, tm: clk }); }
	else if (mode === 'tower') pr.tower.draw(X.S, SW, SH_, { ...tw, atlas: T.A, nz: T.nz, tags: T.tags, order: T.ord, page: T.P2 || T.P, tm: clock });
	else { const c = pose(0); if (!X.baked) { pr.bake.draw(X.G, SW, SH_, c); X.baked = true } pr.shade.draw(X.S, SW, SH_, { H1: T.H1, H2: T.H2, SK: T.SK, nz: T.nz, pano: T.neb, rot: ROT, skg: SKG, spx: 2 * c.th / SH_ * .8, tm: clk }) }
	const S = T.S, sS = mode === 'fall'; if (sS) T.S = T.F; mips(T.S); pr.bloom.draw(X.B, Math.max(2, SW >> 2), Math.max(2, SH_ >> 2), { S: T.S });
	if ((mode === 'idle' || mode === 'visit' && !dkt) && clock - lastS > .3 && !past && !fly) { lastS = clock; snap() }
	page(false); if (sS) T.S = S; if (room > .001 || dk > .001) mips(T.P);
	const G = mode === 'glass', tx = G ? [cur[0], cur[1], .30, ca] : [gp[0], gp[1], .30, ga], dx = G ? 1 - dc[0] : dc[0], pp = past && past.p || [.5, .5]; const rp = []; for (let i = 0; i < 6; i++) rp.push(...(rips[i] || [0, 0, 9, 0]));
	pr.glass.draw(null, PW, PH, { scr: T.P, nz: T.nz, you: T.you, mir: G ? 1 : 0, room, asp, lean, tm: clock, who, dim: 1, dark: dk, kz: Math.log2(PH / 1000), look: [(.5 - pp[0]) * 1.6, (pp[1] - .5) * .8], torch: tx, torch2: [dx, dc[1], .13, Math.min(1, die.h * 1.1)], rip: rp, blk }); over();
}
// ---- 玻璃上的東西：兩個游標、毛筆圓、1 → 6 ----
const oc = ov.getContext('2d'), ARW = [[0, 0], [0, 16.6], [3.9, 12.9], [6.4, 18.9], [8.9, 17.8], [6.4, 11.9], [11.7, 11.9]]; let dirty = false;
function arrow(x, y, s, a, flip, press) {
	if (!fine) { oc.beginPath(); oc.arc(x, y, 21 * (1 - press * .18), 0, TAU); oc.fillStyle = `rgba(255,246,226,${.30 * a})`; oc.fill(); oc.strokeStyle = `rgba(255,250,238,${a})`; oc.lineWidth = 2.4; oc.stroke(); return }
	s *= 1 - press * .12; oc.beginPath(); ARW.forEach(([p, q], i) => oc[i ? 'lineTo' : 'moveTo'](x + (flip ? -p : p) * s, y + q * s)); oc.closePath(); oc.fillStyle = `rgba(255,251,240,${a})`; oc.fill(); oc.strokeStyle = `rgba(82,48,13,${a})`; oc.lineWidth = 1.3 * s / 1.5; oc.stroke();
}
function glow(x, y, r, c, a) { const g = oc.createRadialGradient(x, y, 0, x, y, r); for (const [o, k] of [[0, 1], [.12, .52], [.35, .14], [1, 0]]) g.addColorStop(o, `rgba(${c},${a * k})`); oc.globalCompositeOperation = 'lighter'; oc.fillStyle = g; oc.fillRect(x - r, y - r, r * 2, r * 2); oc.globalCompositeOperation = 'source-over' }
function trail(L, a) { oc.lineCap = 'round'; for (let i = 1; i < L.length; i++) { const k = cl(1 - (clock - L[i][2]) / .9); if (k <= 0) continue; oc.beginPath(); oc.moveTo(L[i - 1][0], L[i - 1][1]); oc.lineTo(L[i][0], L[i][1]); oc.strokeStyle = `rgba(255,196,104,${a * k * k * .14})`; oc.lineWidth = 20; oc.stroke(); oc.strokeStyle = `rgba(255,205,122,${a * k * k * .85})`; oc.lineWidth = 3.2; oc.stroke() } }
const fr = x => x - Math.floor(x);
function enso(x, y, r, k, a0, a) {   // 一筆毛筆圓：起筆重、收筆乾，每一根毛自己散
	for (let j = 0; j < 17; j++) {
		const o = (j - 8) / 8, h = fr(sin(j * 12.9898) * 43758.5453), h2 = fr(sin(j * 78.233 + 2) * 12543.123), n = Math.floor(72 * k) + 1; oc.lineWidth = 1.2 + 1.1 * h; let px, py;
		for (let i = 0; i <= n; i++) { const u = Math.min(i / 71, k), w = (3 + 15 * Math.pow(sin(PI * cl(u * .9 + .07)), .8)) * (1 - .32 * u), dry = ss(.12 + .45 * h, .62 + .3 * h, u), g = cl(.42 + .95 * sin(u * (23 + 17 * h) + h2 * 40) * sin(u * (9 + 6 * h2) + h * 20)), al = a * ss(0, .01 + .035 * h, u) * (1 - .3 * Math.abs(o)) * lerp(1, g * g, dry) * (.45 + .55 * h2), t = a0 + TAU * u, R = r + o * w + 2.5 * sin(u * 5 + 1) + (h - .5) * 2.2 * sin(u * 31 * h2), X = x + cos(t) * R, Y = y + sin(t) * R; if (i && al > .01) { oc.beginPath(); oc.moveTo(px, py); oc.lineTo(X, Y); oc.strokeStyle = `rgba(255,${230 - 41 * h | 0},${163 - 61 * h2 | 0},${al})`; oc.stroke() } px = X; py = Y }
	}
}
function over() {
	const on = ga > .003 || ca > .003 || ring || num || goldA > .003; if (!on && !dirty) return; dirty = on; oc.setTransform(DPR, 0, 0, DPR, 0, 0); oc.clearRect(0, 0, W, H); if (!on) return; const S = Math.min(1, W / 900);
	if (ring) { glow(ring.x, ring.y, ring.r * 2.1, '255,190,102', .16 * ring.a * ring.k); enso(ring.x, ring.y, ring.r, ring.k, ring.a0, ring.a * .9) }
	if (goldA > .003 && mode === 'glass') { const x = (1 - dc[0]) * W, y = dc[1] * H, z = .5 + .5 * sin(clock * 3.4); if (kn) { oc.beginPath(); oc.arc(x, y, dsz * H * (1.72 + .10 * z), 0, TAU); oc.strokeStyle = `rgba(255,205,122,${(.35 + .4 * z) * goldA})`; oc.lineWidth = 2; oc.stroke() } }
	if (num) { const x = (mode === 'glass' ? 1 - dc[0] : dc[0]) * W, y = (dc[1] - dsz * 1.95) * H - (1 - Math.min(num.a, 1)) * 12, z = Math.round(H * (wideL ? .078 : .055)); glow(x, y, z * 2.2, '255,190,96', .24 * num.a); oc.font = `900 ${z}px "Noto Serif","Noto Serif TC",serif`; oc.textAlign = 'center'; oc.textBaseline = 'middle'; oc.fillStyle = `rgba(255,230,170,${num.a})`; oc.shadowColor = 'rgba(0,0,0,.8)'; oc.shadowBlur = 14 * DPR; oc.fillText('1 → 6', x, y); oc.shadowBlur = 0 }
	if (ga > .003) { trail(gtr, ga); glow(gp[0] * W - 10, gp[1] * H + 18, 170 * lerp(.7, 1, S), '255,209,128', .36 * ga); arrow(gp[0] * W, gp[1] * H, 2.5, ga, true, gk) }
	if (ca > .003) { trail(ctr2, ca); if (fine || touchT > clock) { glow(cur[0] * W + 10, cur[1] * H + 18, 170 * lerp(.7, 1, S), '255,209,128', .50 * ca); arrow(cur[0] * W, cur[1] * H, 2.5, ca, false, gk) } }
}
// ---- 聲音：都是當場算出來的 ----
let ac, mg, hum = [];
const snd = {
	on() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (!mg) { mg = ac.createGain(); mg.gain.value = .5; const c = ac.createDynamicsCompressor(), d = ac.createDelay(1), f = ac.createGain(), l = ac.createBiquadFilter(); d.delayTime.value = .27; f.gain.value = .34; l.frequency.value = 2400; mg.connect(c); mg.connect(d); d.connect(l); l.connect(f); f.connect(d); f.connect(c); c.connect(ac.destination); const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++)x[i] = Math.random() * 2 - 1; snd.nb = b } } catch { ac = null } },
	env(v, at, a, len) { const g = ac.createGain(), t = ac.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(mg); return g },
	osc(ty, f0, f1, len, v, at = 0, a = .004) { if (!mg) return; const o = ac.createOscillator(), t = ac.currentTime + at; o.type = ty; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(snd.env(v, at, a, len)); o.start(t); o.stop(t + len + .05); hum.push(o) },
	air(f0, f1, qf, len, v, at = 0, a = .01, ty = 'bandpass') { if (!mg) return; const o = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime + at; o.buffer = snd.nb; o.loop = true; f.type = ty; f.Q.value = qf; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(f); f.connect(snd.env(v, at, a, len)); o.start(t, Math.random()); o.stop(t + len + .05); hum.push(o) },
	tok(k = 1, p = 1) { snd.osc('sine', 330 * p, 196 * p, .13, .75 * k); snd.osc('sine', 1310 * p, 1190 * p, .06, .20 * k); snd.air(2100, 900, 1.2, .045, .55 * k, 0, .002) },
	push() { for (const [f, v, l] of [[1318, .20, .9], [1975, .13, .7], [2793, .09, .5], [659, .16, 1.1]]) snd.osc('sine', f, f * .996, l, v); snd.air(3600, 1500, 2, .35, .16) },
	pull(T) { snd.osc('sawtooth', 31, 62, T + .3, .20, 0, T * .8); snd.air(110, 1500, .8, T + .2, .55, 0, T * .92) },
	fall(T) { snd.osc('sine', 54, 27, T, .85, 0, .4); snd.osc('triangle', 81.3, 40, T, .30, 0, .5); snd.air(260, 5200, .7, T * .70, .42, 0, T * .60); snd.osc('sine', 1760, 1756, 3.4, .10, T * .90) },
	tick(k) { snd.osc('triangle', 940 + Math.random() * 120, 620, .035, .10 * k); snd.air(4200, 2500, 3, .02, .16 * k, 0, .001) },
	halt() { snd.osc('sine', 92, 46, .9, .8); snd.air(7000, 300, .8, .5, .20) }, white() { snd.air(500, 6500, .6, 1.1, .35, 0, .8); for (const f of [220, 330, 440, 660]) snd.osc('sine', f, f, 3, .11, .5, .6) },
	off() { for (const o of hum) try { o.stop() } catch { } hum = [] }
};
// ---- 有人從裡面敲玻璃 ----
const KEY = 'kalpa.shore', load = () => { try { const p = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(p) && p.length > 3 && p.every(q => q.length === 3 && q.every(Number.isFinite)) ? p : null } catch { return null } }, keep = p => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { } };
let back = null, rp = [], kn = 0, kat = 0, idle = 0, can = false, done = false, touchT = 0, wake = () => { }, btm = 0;
const ripple = (x, y, k = 1) => { rips.push([x, y, 0, still ? k * .25 : k]); if (rips.length > 6) rips.shift() }, tok = (x, y, k = 1, p = 1) => { ripple(x, y, k); snd.tok(k, p) };
const wob = () => [(sin(clock * 5.3) + .6 * sin(clock * 9.1 + 1)) * 1.1 / W, (cos(clock * 4.7) + .6 * sin(clock * 8.3)) * 1.1 / H];
const put = p => { gp = p; gtr.push([p[0] * W, p[1] * H, clock]); while (gtr.length && clock - gtr[0][2] > .95) gtr.shift() };
const glide = (to, s, bow = 0) => { const a = [gp[0] * W, gp[1] * H]; return anim(s, u => { const e = ez(u), b = to(), B = [b[0] * W, b[1] * H], d = [B[0] - a[0], B[1] - a[1]], k = sin(PI * e) * bow, z = wob(); put([(a[0] + d[0] * e - d[1] * k) / W + z[0], (a[1] + d[1] * e + d[0] * k) / H + z[1]]) }) };
const hang = (to, s) => anim(s, () => { const b = to(), z = wob(); put([lerp(gp[0], b[0] + z[0], .16), lerp(gp[1], b[1] + z[1], .16)]) });
const fade = (get, to, s) => { const a = get[0]; return anim(s, u => get[1](lerp(a, to, u))) };
const roll = async s => { die.a = 0; die.b = -PI; die.k = 0; await anim(s, u => { die.k = u }); die.k = 1 }, isSix = v => { die.a = die.b = v ? -PI : 0; die.k = 1 };
const T0 = () => back ? '有人要進來了。看那顆骰子。' : fine ? '先別動滑鼠。看那顆骰子。' : '先別碰螢幕。看那顆骰子。', T1 = () => back ? '剛才那條路，是你上次走的。' : '剛才動的，不是你。';
const hush = v => document.body.classList.toggle('hush', !!v);
async function visit() {
	if (visited) return; visited = true; mode = 'visit'; const me = () => [mp[0], mp[1]], my = mIn && fine, at = (x, y) => () => [dc[0] + x / W, dc[1] + y / H]; page(true); tapT = clock; kc = snap(); lastS = clock; dkt = 1; hush(1);
	const k0 = wideL ? [.60, .50] : [.5, .40]; for (let i = 0; i < 3; i++) { tok(k0[0] + (i * 7 - 7) / W, k0[1] + (i * 4 - 4) / H, 1, 1 - i * .02); await wait(i < 2 ? .34 : .95) }
	gtr = []; gp = [1.03, .30]; fade([ga, v => ga = v], 1, .4).catch(() => { });
	if (back) { const p = back, L = p.at(-1)[0], sp = Math.max(1, L / 3.4), e = [dc[0] - (1 - p.at(-1)[1]), dc[1] - p.at(-1)[2]]; let j = 0; await anim(L / sp, u => { const t = u * L; while (j < p.length - 2 && p[j + 1][0] < t) j++; const a = p[j], b = p[j + 1], k = cl((t - a[0]) / Math.max(b[0] - a[0], .001)), m = ez(u); put([1 - lerp(a[1], b[1], k) + e[0] * m, lerp(a[2], b[2], k) + e[1] * m]) }) }
	else {
		await glide(() => wideL ? [.80, .36] : [.82, .26], .85, .10); await hang(() => wideL ? [.795, .37] : [.81, .27], .35);
		if (my) {   // 看到你的游標，繞一圈
			const o = [128 / W, -34 / H]; await glide(() => add2(me(), o), .95, -.16); await hang(() => add2(me(), [106 / W, -26 / H]), .4); const a0 = Math.atan2((gp[1] - mp[1]) * H, (gp[0] - mp[0]) * W); ring = { x: 0, y: 0, r: 104, k: 0, a0, a: 1 };
			await anim(1.2, u => { const e = ez(u); ring.x = mp[0] * W; ring.y = mp[1] * H; ring.k = e; const t = a0 + TAU * e; put([lerp(gp[0], mp[0] + cos(t) * 104 / W, .6), lerp(gp[1], mp[1] + sin(t) * 104 / H, .6)]) }); anim(2.4, u => { if (ring) ring.a = 1 - u; if (u >= 1) ring = null }).catch(() => { }); await wait(.2);
		}
		await glide(at(26, -34), .95, .14); die.ht = 1; await hang(at(16, -8), .4); await glide(at(4, 4), .2);
	}
	die.ht = 1; gk = 1; snd.push(); num = { a: 0 }; const r = roll(still ? .01 : 1.45); anim(.5, () => 0).then(() => anim(.4, u => { if (num) num.a = u })).catch(() => { }); await r; gk = 0; await wait(.55); die.ht = 0;
	if (my && !back) { await glide(() => add2(me(), [100 / W, -40 / H]), .8, -.3); await hang(() => add2(me(), [96 / W, -36 / H]), .5) }
	anim(1.0, u => { if (num) num.a = 1 - u; if (u >= 1) num = null }).catch(() => { }); await glide(() => [.93, .25], .75, -.10); tok(gp[0], gp[1], 1, .94); fade([ga, v => ga = v], 0, .4).catch(() => { }); await wait(.3); dkt = 0; hush(0); await wait(.6); say(T1(), back ? '再進去一次' : '進去看是誰'); mode = 'idle'; tapE = clock;
}
let tapE = 0, kb = false, pend = false; const foc = e => { if (kb) e.focus({ preventScroll: true }); else document.activeElement?.blur?.() }; const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]];
// ---- 掉進去 ----
const CN = '零一二三四五六七八九十', num_ = n => n <= 10 ? CN[n] : (n < 20 ? '' : CN[Math.floor(n / 10)] || Math.floor(n / 10)) + '十' + (n % 10 ? CN[n % 10] : ''), ago = s => { const m = Math.floor(s / 60), c = Math.floor(s % 60); return (m ? num_(m) + '分' : '') + (c || !m ? num_(c) + '秒' : '鐘') + '前' };
const pastAt = t => { const x = tapT + t; let a = null, b = null; for (let i = hist.length - 1; i >= 0; i--) if (hist[i][0] <= x) { a = hist[i]; b = hist[i + 1] || a; break } if (!a) a = b = hist[0]; if (!a) return null; const k = cl((x - a[0]) / Math.max(b[0] - a[0], .001)); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)] };
const NC = 9; let TB = 0, tk = 0, tn = 0, PT = .5, lastI = -1;
function bakeTower() {   // 把錄到的格子排好：最新的在最上面
	TB = clock; tn = ord.length; const o = new Uint8Array(CAP); for (let i = 0; i < tn; i++) { o[i] = ord[tn - 1 - i]; if (ord[tn - 1 - i] === kc) tk = i } if (!T.ord) { T.ord = gl.createTexture(); par(T.ord, gl.NEAREST, gl.CLAMP_TO_EDGE, gl.NEAREST) } gl.bindTexture(gl.TEXTURE_2D, T.ord); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, CAP, 1, 0, gl.RED, gl.UNSIGNED_BYTE, o); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); mips(T.A);
	const c = document.createElement('canvas'); c.width = 2048; c.height = 200; const x = c.getContext('2d'); x.font = '600 17px "Noto Sans TC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; for (let i = 0; i < tn; i++) { const s = Math.floor(TB - tms[tn - 1 - i]); x.fillText(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), i % 16 * 128 + 64, Math.floor(i / 16) * 20 + 10) } if (!T.tags) { T.tags = gl.createTexture(); par(T.tags, gl.LINEAR_MIPMAP_LINEAR) } gl.bindTexture(gl.TEXTURE_2D, T.tags); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
	const fa = CH / CW; PT = TAU / NC * .9 * fa / .70; lastI = -1;
	// 那一刻的這一頁，另外留一張清楚的
	const m = mode; mode = 'glass'; past = { t: 0, p: fine ? pastAt(0) : null }; isSix(false); K = 0; dp = null; ina = 1; say(T0(), null); inkQ = false; inkUp(); render(); mips(T.P); if (T.P2) { gl.deleteFramebuffer(X.P2); gl.deleteTexture(T.P2) } T.P2 = mkt(PW, PH, gl.RGBA8, true); X.P2 = fbo(T.P2); pr.rec.draw(X.P2, PW, PH, { scr: T.P, l: 0 }); mips(T.P2); mode = m;
}
function tpose(u) {
	const wd = TAU / NC, fa = CH / CW, hh = wd * .9 * fa / PT, my = (1 - hh) * .42, ac_ = (tk % NC + .5) / NC, zc = -(Math.floor(tk / NC) + my + hh * .5 + ac_) * PT, th0 = (ac_ - .5) * TAU; const s = ez(ss(.14, .80, u)), zz = lerp(.95, zc, lerp(ss(0, .16, u) * .16, 1, s)), fin = ss(.70, .985, u), ph = lerp(-86, 0, ss(.12, .56, u)) * PI / 180, ya = th0 + TAU * 1.35 * (1 - s), tf = Math.tan(lerp(86, 56, ss(.5, .95, u)) * PI / 360), D = wd * .9 / asp / (2 * tf);
	const ro = (1 - D) * fin - .22 * (1 - fin) * ss(.3, .6, u), dr = [cos(ya), sin(ya), 0], fw = [cos(ya) * cos(ph), sin(ya) * cos(ph), sin(ph)], ri = [sin(ya), -cos(ya), 0], ups = cross(ri, fw); let b = [ri, ups, mul(fw, -1)]; b = rotB(b, b[2], .16 * sin(PI * ss(.1, .8, u))); const sp = Math.abs(ya - (tpose.y ?? ya)) * 60; tpose.y = ya;
	tw = { cp: add(mul(dr, ro), [0, 0, zz]), cb: m3(b), th: tf, asp, pix: tf * 2 / SH_, grid: [NX, NY], cnt: tn, ncol: NC, pitch: PT, lit: 1 + .06 * sin(clock * 11) * sin(clock * 7.3), reach: 3.4, gold: .22 * (1 - fin), hot: tk, hotk: ss(.62, .82, u), opn: ss(0, .2, u) * 1.4, smear: cl(sp * .10 - .10, 0, .8) * (1 - fin), fa, cw: CW };
	const i = Math.round(cl((-zz / PT - .5) * NC, 0, tk)); if (Math.floor(i / 2) !== lastI) { lastI = Math.floor(i / 2); if (u > .12) snd.tick(.5 + .5 * (1 - fin)) } big(ago(TB - tms[tn - 1 - i]), ss(.13, .2, u) * (1 - ss(.80, .87, u)));
}
async function enter() {
	if (fly || pend || ord.length < 2) return; if (!visited) { visit().catch(quiet); return }
	if (!pr.fall.done || !pr.tower.done) { pend = true; const t = go.textContent; go.textContent = '等一下……'; inkSoon(); try { while (!pr.fall.done || !pr.tower.done) await wait(.1) } finally { pend = false; go.textContent = t; inkSoon() } }
	run++; ring = num = null; ga = 0; dkt = 0; hush(0); die.ht = 0; isSix(true); gk = 0; cap(''); snap(); fly = true; scrollTo({ top: 0, behavior: 'instant' }); box.classList.remove('after'); box.classList.add('fly'); document.documentElement.classList.add('flying'); fit(); foc(box); inkUp(); snd.on(); btm = 1;
	const c = [.5 + off[0] / 2, .5 - off[1] / 2]; mode = 'suck'; tpose.y = undefined;
	if (!still) {
		snd.pull(2.7); ripple(c[0], c[1], .8);
		await anim(2.7, u => {
			K = 3.4 * Math.pow(u, 4) + (u > .93 ? (u - .93) * 60 : 0); const k = cl((u - .30) / .62), e = Math.pow(k, 2.4); const dx = (c[0] - dc[0]) * asp, dy = c[1] - dc[1], L = hypot(dx, dy), a = [dx / L, dy / L], sx_ = 1 + 2.6 * ss(.18, .80, e), i = 1 / sx_, j = sqrt(sx_), b = L * .2 * sin(PI * e); dp = k > 0 ? { c: [dc[0] + (dx * e - a[1] * b) / asp, dc[1] + dy * e + a[0] * b], s: lerp(1, .03, Math.pow(e, .8)), m: [a[0] * a[0] * i + a[1] * a[1] * j, a[0] * a[1] * (i - j), a[0] * a[1] * (i - j), a[1] * a[1] * i + a[0] * a[0] * j] } : null; if (u > .8) ina = 1 - ss(.86, 1, u);
		});
		K = 0; dp = null; ina = 0; cps = pose(0); mode = 'fall'; const FT = 7.2; snd.fall(FT); let s = 0; await anim(FT, u => { cps = pose(u); if (!s && u > .80) { s = 1; cap('你剛剛看的這一頁，也掉進來了。', 2.4) } }); blk = [0, 0, 0, 1]; await wait(.6); cap(''); bakeTower(); mode = 'tower'; tpose(0); await wait(.05); fade([1, v => blk = [0, 0, 0, v]], 0, .3).catch(() => { }); s = 0;
		await anim(8.6, u => { tpose(u); if (!s && u > .2) { s = 1; cap('你剛剛在這裡的樣子。一格都沒少。', 2.8) } if (s === 1 && u > .52) { s = 2; cap('下面還有。不是你的。先別看。', 2.2) } }); big(null, 0); snd.halt();
	} else { await fade([0, v => blk = [0, 0, 0, v]], 1, .6); bakeTower() }
	await glass();
}
async function glass() {
	mode = 'glass'; isSix(false); K = 0; ina = 1; X.baked = false; past = { t: -4.2, p: null }; room = 0; kn = 0; done = false; can = false; rp = []; idle = 0; lean = stl = 0; cur = fine ? [...mp] : [.5, .5]; ctr2 = []; goldA = 0; render(); if (still) fade([1, v => blk = [0, 0, 0, v]], 0, .6).catch(() => { });
	fade([0, v => ca = v], 1, .8).catch(() => { }); fade([0, v => room = v], 1, 2.4).catch(() => { }); fade([0, v => goldA = v], 1, 1.6).catch(() => { }); cap('這裡是這一頁的背面。', 3); await wait(1.4); can = true; await wait(1.9); if (!kn) cap('那個人還不知道。敲一下。', 7);
	const m = run; while (!done) { await wait(.05); if (m !== run) throw STOP; if (idle > (kn ? 10 : 12)) { const a = [...cur], b = kn ? [1 - dc[0], dc[1]] : [.5, .42]; await anim(1.0, u => { const e = ez(u); cur = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; touchT = clock + 1 }); hit() } if (kn && !done && kat && clock - kat > 1.0) { kat = 0; cap('那顆 1，推過去。', 8) } }
	can = false; cap(''); gk = 1; die.ht = 1; snd.push(); goldA = 0; num = null; await roll(still ? .01 : 1.45); gk = 0; await wait(.45); dkt = 0; die.ht = 0; const e = rp.at(-1)?.[0] ?? 0, L = rp.filter(p => p[0] > e - 8), t0 = L[0]?.[0] ?? 0; let l = -9; keep(L.filter((p, i) => { const k = p[0] - l >= .05 || i === L.length - 1; if (k) l = p[0]; return k }).map(p => [+(p[0] - t0).toFixed(3), +p[1].toFixed(4), +p[2].toFixed(4)]));
	await wait(.5); say(T1Q, null); await wait(2.0); cap('……原來是你。', 3.4); await wait(3.0); snd.white(); await fade([0, v => blk = [1, .95, .86, v]], 1, .8); first = false; leave(true); blk = [1, .95, .86, 1]; await fade([1, v => blk = [1, .95, .86, v]], 0, 1.4);
}
const T1Q = '剛才動的，不是你。';
function hit() { idle = 0; const x = cur[0] - (1 - dc[0]), y = cur[1] - dc[1], near = hypot(x * asp, y) < dsz * 2.1; if (kn && near) { rp.push([clock, cur[0], cur[1]]); tok(cur[0], cur[1], .7, 1.1); done = true; return } kn++; tok(cur[0], cur[1], 1, .82); if (kn === 1) { past.t = 0; stl = 1; dkt = .74; kat = clock; cap('') } }
function leave(ok) {   // 回到網頁
	run++; snd.off(); fly = false; mode = 'idle'; K = 0; dp = null; ina = 1; past = null; room = 0; ca = 0; goldA = 0; dkt = 0; dk = ok ? 0 : dk; ring = num = null; ga = 0; gk = 0; die.ht = 0; isSix(true); blk = [0, 0, 0, 0]; cap(''); big(null, 0); box.classList.remove('fly'); document.documentElement.classList.remove('flying'); fit(); X.baked = false; if (ok) say('……原來是你。', '再進去一次', true); else say(T1(), '進去看是誰'); foc(go); wake();
}
const quiet = e => { if (e !== STOP) { console.error(e); ready = fly = false; flat('有人從裡面敲玻璃。') } };
// ---- 每一格 ----
let raf = 0, last = 0, slow = [], tries = 0;
function step(d) {
	clock += d; frz = lerp(frz, dkt > 0 ? .02 : 1, 1 - exp(-d * 9)); clk += d * frz; dk = lerp(dk, dkt, 1 - exp(-d * (dkt > dk ? 6 : 4))); if (dk < .002) dk = 0; die.h = lerp(die.h, die.ht, 1 - exp(-d * 9)); for (const r of rips) r[2] += d; while (rips.length && rips[0][2] > 2.7) rips.shift();
	if (mIn && fine && !fly && (!visited || clock - tapT < 16)) { hist.push([clock, mp[0], mp[1]]); if (!visited) while (hist.length > 2 && hist[0][0] < clock - 8) hist.shift() }
	if (mode === 'glass') { idle += d; if (fine) cur = [...cur]; if (kn) past.t += d; else past.t = Math.min(past.t + d, -.05); past.p = fine ? pastAt(past.t) : null; stl = Math.max(0, stl - d * 1.5); lean = lerp(lean, kn ? 1 - 3.4 * stl : 0, 1 - exp(-d * (stl > .4 ? 14 : 1.5))); ctr2.push([cur[0] * W, cur[1] * H, clock]); while (ctr2.length && clock - ctr2[0][2] > .95) ctr2.shift(); if (can) rp.push([clock, cur[0], cur[1]]) }
	for (const a of anims.splice(0)) { if (a.m !== run) { a.j(STOP); continue } a.t += d; const u = cl(a.t / a.s); a.f(u); if (a.m !== run) { a.j(STOP); continue } u >= 1 ? a.r() : anims.push(a) } for (const w of waits.splice(0)) clock >= w[0] ? w[1]() : waits.push(w);
	render();
}
function loop(t) { raf = 0; if (!ready || !vis && !fly || document.hidden) { last = 0; return } const raw = last ? t - last : 16; last = t; ft.push(raw); if (ft.length > 90) ft.shift(); if (mode === 'idle' && clock > 1 && tries < 3 && raw < 200) { slow.push(raw); if (slow.length > 44) { slow.sort((a, b) => a - b); if (slow[22] > 23) { tries++; RS *= .8; FS *= .84; PW = 0; fit() } slow = [] } } try { step(Math.min(raw / 1000, .05)) } catch (e) { quiet(e); return } raf = requestAnimationFrame(loop) }
wake = () => { if (!raf && ready) { last = 0; raf = requestAnimationFrame(loop) } };
// ---- 開始 ----
const at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height] };
addEventListener('pointermove', e => { mp = at(e); if (e.pointerType === 'mouse' || e.pointerType === 'pen') mIn = mp[0] > 0 && mp[0] < 1 && mp[1] > 0 && mp[1] < 1; if (mode === 'glass') { if (can || fine) { cur = [...mp]; if (hypot(e.movementX, e.movementY) > 1) idle = 0 } } }, { passive: true }); document.addEventListener('pointerleave', () => mIn = false);
box.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; mp = at(e); if (mode === 'glass') { cur = [...mp]; touchT = clock + .5; if (can) hit(); e.preventDefault(); return } if (fly) return; ripple(mp[0], mp[1], .35); const c = [.5 + off[0] / 2, .5 - off[1] / 2]; if (visited && mode === 'idle' && hypot((mp[0] - c[0]) * asp, mp[1] - c[1]) < .24) enter().catch(quiet) });
go.addEventListener('click', () => { if (ready) enter().catch(quiet) }); sx.addEventListener('click', () => leave(false)); for (const e of [go]) for (const k of ['pointerenter', 'pointerleave', 'focus', 'blur']) e.addEventListener(k, inkSoon);
addEventListener('pointerdown', () => kb = false, true); addEventListener('keydown', () => kb = true, true);
addEventListener('keydown', e => { if (!fly) return; if (e.key === 'Escape') { e.preventDefault(); leave(false) } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement !== sx) { e.preventDefault(); if (mode === 'glass' && can) { if (kn) cur = [1 - dc[0], dc[1]]; hit() } } else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === sx ? box : sx).focus() } });
new IntersectionObserver(e => { vis = e.at(-1).isIntersecting; if (vis) wake() }).observe(box); document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); else { ac?.resume(); wake() } }); new ResizeObserver(() => { if (T.nz) { fit(); wake() } }).observe(box); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); run++; quiet(new Error('顯示卡斷線')) });
const SKG = .62;
(async () => {
	back = load(); q.textContent = T0(); go.style.display = 'none'; const D = window.__shoreData || { nz: 'shore/nz.webp', neb: 'shore/neb.jpg', you: 'shore/you.png' };
	for (const [k, f] of [['shade', SHADE], ['bake', BAKE], ['bloom', BLOOM], ['page', PAGE], ['glass', GLASS], ['rec', REC]]) pr[k] = new Prog(f); const im = Promise.all([imgt(D.nz, gl.REPEAT), imgt(D.neb, gl.REPEAT), imgt(D.you, gl.CLAMP_TO_EDGE)]);[T.nz, T.neb, T.you] = await im; for (let i = 0; i < 400 && !Object.values(pr).every(p => p.done); i++) await new Promise(r => setTimeout(r, 25));
	const F = () => document.fonts ? Promise.race([Promise.all([[900, '永劫歸航先別動滑鼠碰螢幕看那顆骰子剛才的不是你有人要進來了條路上次走原來再去一是誰……。，'], [600, '星艦STARSHIP KALPAversion.γ']].map(([w, s]) => document.fonts.load(w + ' 40px "Noto Serif TC"', s))), new Promise(r => setTimeout(r, 2500))]) : 0; await F().catch?.(() => { }); fit(); ready = true; box.classList.add('gl'); document.fonts?.addEventListener?.('loadingdone', inkSoon); wake();
	pr.fall = new Prog(FALL); pr.tower = new Prog(TOWER); await wait(back ? 2.6 : 3.4); await visit();
})().catch(quiet);
window.__shore = { jump() { visited = true; page(true); tapT = clock; kc = snap(); isSix(true); say(T1(), '進去看是誰') }, get s() { return { ms: ft.slice().sort((a, b) => a - b)[ft.length >> 1], hi: Math.max(...ft), mode, visited, fly, clock, n: ord.length, kn, done, can, dk, ga, RS, FS, PW, PH, tk, tn, room } }, enter: () => enter().catch(quiet), hit, set cur(v) { cur = v }, set hurry(v) { hurry = v }, get die() { return [1 - dc[0], dc[1]] }, get ctr() { return [.5 + off[0] / 2, .5 - off[1] / 2] } };
})();
