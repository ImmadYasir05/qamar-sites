document.documentElement.classList.add('js');
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};

/* ---------- reveals: start before the element arrives ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target);count(e.target)}}),{rootMargin:'0px 0px 12% 0px'});
$$('.rv,#giant').forEach(el=>io.observe(el));
function count(el){const d=el.querySelector('dd[data-n]');if(!d||calm)return;const n=+d.dataset.n,s=d.dataset.s,t0=performance.now();const go=t=>{const k=cl((t-t0)/900),v=Math.round(n*(1-(1-k)**3));d.innerHTML=s?`${Math.max(1,v)}<sup>${s}</sup>`:v;if(k<1)requestAnimationFrame(go)};requestAnimationFrame(go)}
setTimeout(()=>$$('.rv').forEach(e=>{if(e.getBoundingClientRect().top<innerHeight*1.1)e.classList.add('on')}),1200);

/* ---------- the bread, in GLSL ---------- */
const LIB=`precision highp float;uniform vec2 R;uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float f(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float sdb(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float shp(vec2 p,float S){return S<.5?length(p)-1.:sdb(p,vec2(1.34,.98),.14);}
/* one honeycomb bread seen from above. q: radius 1 units. TP: topping per wedge. DZ: drizzle progress */
vec4 bread(vec2 q,float px,float sc,float S,vec3 TP,float WS,float WA,float DZ,vec3 DC,float GL){
 vec2 p=q*sc;const vec2 r=vec2(1.,1.7320508);vec2 a=mod(p,r)-r*.5,b=mod(p-r*.5,r)-r*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 id=p-g,c=id/sc,ir=floor(id*2.+.5);
 float e=shp(c,S);float inc=step(e,-.3/sc),inn=step(e,-1.5/sc);
 float sd=length(g),hd=max(abs(g.x),abs(g.x)*.5+abs(g.y)*.8660254),d=mix(sd,hd,.5),u=d/.52,uu=min(u,1.);
 float rid=h(ir+7.13);
 float cov=inc*max(inn,1.-smoothstep(1.-px*sc*2.4,1.,u));
 float z=sqrt(max(1.-uu*uu,0.));vec2 gd=g/max(sd,1e-4);vec3 N=normalize(vec3(gd*uu*1.05,z+.18));
 float tx=f(p*5.+rid*20.);
 float ang=atan(c.y,c.x)-WA,kk=floor(mod(ang,6.2831853)/6.2831853*WS);float t=kk<.5?TP.x:(kk<1.5?TP.y:TP.z);
 vec3 col=mix(vec3(.6,.3,.09),vec3(.82,.5,.19),smoothstep(0.,.62,uu));col=mix(col,vec3(.96,.82,.56),smoothstep(.62,1.,uu));
 col*=.88+.22*rid;col*=.9+.2*tx;float gl=GL;
 if(t<.5||t>4.5&&t<5.5||t>6.5){for(int i=0;i<5;i++){float fi=float(i);vec2 sp=(vec2(h(ir+fi*1.37+.11),h(ir+fi*2.71+.53))-.5)*.62;float an=h(ir+fi*5.3)*6.28;vec2 v=g-sp;v=mat2(cos(an),sin(an),-sin(an),cos(an))*v;v.y*=2.3;col=mix(col,vec3(.07,.05,.04),smoothstep(.042,.028,length(v))*step(length(sp),.31));}}
 if(t>.5&&t<1.5){float m=smoothstep(.86,.76,uu);float rg=sin(atan(g.y,g.x)*9.+uu*7.+rid*6.);vec3 ch=vec3(.16,.075,.04)*(.85+.25*rg)+vec3(.05,.02,.0)*(1.-uu);col=mix(col,ch,m);N=normalize(N+vec3(vec2(-gd.y,gd.x)*rg*.22*m,0.));gl=mix(gl,1.3,m);}
 if(t>1.5&&t<3.5){float m=smoothstep(.9,.74,uu);float c1=n(p*24.+rid*9.),c2=n(p*52.+3.);vec3 k1=t<2.5?vec3(.6,.36,.13):vec3(.36,.46,.14),k2=t<2.5?vec3(.9,.66,.34):vec3(.68,.74,.32);
  vec3 cr=mix(k1,k2,c2)*(.75+.5*smoothstep(.3,.7,c1));col=mix(col,cr,m*smoothstep(.2,.42,c1+.1));gl=mix(gl,t<2.5?.12:.5,m);}
 if(t>3.5&&t<4.5){float m=smoothstep(.93,.8,uu);float bl=n(p*8.+rid*4.),ts=smoothstep(.45,.8,n(p*13.+7.)+.3*uu);vec3 mw=mix(vec3(.99,.95,.88),vec3(.74,.46,.22),ts);col=mix(col,mw,m*smoothstep(.3,.45,bl+.15));gl=mix(gl,.3,m);}
 if(t>4.5&&t<5.5){vec2 q2=p*7.;vec2 ci=floor(q2),cf=fract(q2)-.5;float hh=h(ci+rid);if(hh<.38&&uu<.82){float an=hh*40.;cf=mat2(cos(an),sin(an),-sin(an),cos(an))*cf;float rod=smoothstep(.07,.04,abs(cf.y))*smoothstep(.24,.2,abs(cf.x));vec3 sc2=hh<.1?vec3(.86,.12,.16):hh<.2?vec3(.97,.62,.7):hh<.3?vec3(.98,.96,.92):vec3(.25,.56,.3);col=mix(col,sc2,rod);}}
 if(t>5.5&&t<6.5){col=mix(col,col*vec3(.66,.5,.42),smoothstep(1.,.2,uu));float ic=smoothstep(.035,.018,abs(g.y+.06*sin(g.x*34.+rid*5.)))*step(abs(g.x),.3);col=mix(col,vec3(.98,.96,.92),ic);gl=mix(gl,1.,ic);}
 if(t>6.5){float bb=smoothstep(.15,.0,length(g-vec2(.08,.1)))*step(.55,rid);col=mix(col,vec3(.97,.95,.9),bb*step(.4,n(g*60.)));}
 vec3 L=normalize(vec3(-.42,.55,.72));float df=max(dot(N,L),0.),sp=pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),26.);
 float ao=smoothstep(1.03,.6,u)*(1.-(1.-inn)*.0);
 vec3 o=col*(.3+.86*df)*mix(.28,1.,ao)+vec3(1.,.88,.66)*sp*gl*ao*(.8+.2*sin(T*1.7+rid*20.));
 if(t>6.5){vec2 pp=vec2(h(ir+3.1)-.5,h(ir+9.7)-.5)*.5;vec2 pv=g-pp;float pr=.1+.05*h(ir);float pd=length(pv)/pr;if(pd<1.&&rid<.62){vec3 pn=vec3(pv/pr,sqrt(1.-pd*pd));float pdf=max(dot(pn,L),0.),psp=pow(max(dot(reflect(-L,pn),vec3(0,0,1)),0.),40.);o=mix(o,vec3(1.,.74,.3)*(.25+.9*pdf)+vec3(1.,.95,.8)*psp*1.2,smoothstep(1.,.9,pd));}}
 if(DZ>0.){vec2 w=mat2(.92,.39,-.39,.92)*q;float sp2=.17,wd=.016;
  float v=(w.y+.05*sin(w.x*12.))/sp2,k=floor(v),dd=abs(fract(v)-.5)*sp2;float xr=clamp((w.x+1.5)/3.,0.,1.);xr=mod(k,2.)<1.?xr:1.-xr;float vis=step((k+9.+xr)/18.,DZ);
  float v2=(w.y+.022+.05*sin(w.x*12.))/sp2,d2=abs(fract(v2)-.5)*sp2;float k2=floor(v2);float x2=clamp((w.x+1.5)/3.,0.,1.);x2=mod(k2,2.)<1.?x2:1.-x2;
  float shd=smoothstep(wd*1.6,0.,d2)*step((k2+9.+x2)/18.,DZ);o*=1.-.38*shd*cov;
  float ln=smoothstep(wd,wd-px*1.6,dd)*vis*step(shp(q,S),.04);float pr=clamp(1.-dd/wd,0.,1.);
  vec3 dcol=DC*(.5+.65*pr)+vec3(1.,.95,.82)*pow(pr,5.)*.8;o=mix(o,dcol,ln*.94);cov=max(cov,ln);}
 return vec4(o,cov);}
`;
/* hero: the honey sun behind a dark disc, then the dive */
const SKY=LIB+`uniform vec2 C,M;uniform float P,A;
void main(){vec2 s=gl_FragCoord.xy;float mn=min(R.x,R.y),rv=smoothstep(0.,.3,P),z=smoothstep(.34,.6,P);
 float far=length(R)*.5,r=A*exp(z*log(far/A*3.2));vec2 c=mix(C,R*.5,z);vec2 q=(s-c)/r;float d=length(q),px=1.2/r;
 vec2 dir=q/max(d,.001),mo=vec2(.03,.022)+M*.012+rv*vec2(2.1,1.25);float cov=1.-smoothstep(.02,1.1,length(mo)-.03);
 vec3 o=vec3(.05,.025,.012)*(1.15-.5*length((s-R*.5)/R));
 vec2 g=s/(mn/40.);g.y-=T*.35;vec2 gi=floor(g);float st=h(gi);if(st>.955){vec2 e=fract(g)-.5+vec2(sin(T*.6+st*40.)*.2,0.);o+=vec3(1.,.78,.42)*smoothstep(.12,0.,length(e))*(st-.945)*12.*(.6+.4*sin(T*1.3+st*900.))*smoothstep(1.1,2.2,d);}
 float s1=f(dir*1.7+vec2(3.1,T*.025)),s2=f(dir*6.+vec2(d*.35-T*.02,1.)),x=max(d-1.,0.);
 float co=exp(-x*mix(8.,1.5,smoothstep(.25,.75,s1)))*(.18+1.05*s1)*(.55+.9*s2);
 o+=co*mix(vec3(.62,.3,.06),vec3(1.,.9,.62),exp(-x*3.6))*mix(.2,1.2,cov);
 o+=vec3(1.,.86,.55)*exp(-x*22.)*.7*cov;
 float ro=T*.015;vec2 qb=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*q;
 vec4 b=bread(qb,px,5.4,0.,vec3(0.),1.,0.,smoothstep(.28,.62,P)*1.02,vec3(.88,.56,.13),.75);
 float md=length(q-mo);vec3 k=b.rgb*mix(.14,1.,smoothstep(.98,1.5,md+rv*.35));k=mix(k,k*.2+vec3(.05,.025,.01),cov*.9);
 o=mix(o,k,b.a);
 vec2 fl=q-mo-normalize(vec2(-.55,-.42))*1.02;float fd=length(fl);float pk=cov*(.5+1.3*smoothstep(0.,.05,rv));
 vec3 moon=vec3(.03,.015,.008)+vec3(.05,.025,.012)*f((q-mo)*3.)*smoothstep(1.1,.2,md);
 o=mix(moon,o,smoothstep(-px*1.5,px*1.5,md-1.07));
 o+=vec3(1.,.88,.6)*(exp(-fd*9.)*.7+.012/(fd*fd*18.+.02)*.35)*pk;
 o=mix(o,vec3(.13,.065,.028)+o*.08*(1.-smoothstep(.86,1.,P)),smoothstep(.52,.68,P));
 o+=(h(s+fract(T)*61.)-.5)*.035;gl_FragColor=vec4(o,1.);}`;
/* menu: the bread on a dark plate, an eclipse wipes one flavour into the next */
const MENU=LIB+`uniform vec3 TP,TP2;uniform float WS,WS2,WA,WA2,DZ,DZ2,S;uniform vec3 DC,DC2;
vec3 plate(vec2 q,float px){float d=length(q);vec3 p=vec3(.035,.025,.02)*(1.+.4*smoothstep(.5,-1.,dot(q,vec2(-.6,.7))));p+=vec3(.5,.4,.3)*smoothstep(.02,0.,abs(d-1.1))*.25*smoothstep(-.2,.9,dot(q/max(d,.01),vec2(-.6,.7)));return p;}
void main(){vec2 s=gl_FragCoord.xy;float r=R.x*.36;vec2 q=(s-R*.5)/r;float l=length(q),px=1.2/r;vec2 m=mix(vec2(-2.6,-.9),vec2(2.6,.9),S);bool nw=dot(q-m,vec2(.95,.32))<0.;
 float ro=T*.02;vec2 qr=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*q;
 vec4 b=nw?bread(qr,px,5.,0.,TP2,WS2,WA2,DZ2,DC2,.7):bread(qr,px,5.,0.,TP,WS,WA,DZ,DC,.7);
 vec3 o=plate(q,px);float bs=smoothstep(-.05,.18,length(q-vec2(.04,-.06))-1.);o*=mix(.35,1.,bs);o=mix(o,b.rgb,b.a);
 float w=length(q-m);o*=mix(.1,1.,smoothstep(1.2,1.6,w));o=mix(vec3(.02,.01,.006),o,smoothstep(-.01,.01,w-1.2));
 float al=1.-smoothstep(-px,px,l-1.16);float sh=.55*smoothstep(1.4,1.05,length(q+vec2(-.08,.12)));
 gl_FragColor=vec4(o*al,al+(1.-al)*sh);}`;
/* stills: flat lays on linen, rendered once into images */
const STILL=LIB+`uniform vec3 TP,BG,DC;uniform float WS,WA,DZ,S,Z,GL;uniform vec2 O;
void main(){vec2 s=gl_FragCoord.xy;float r=min(R.x,R.y)*.4*Z;vec2 q=(s-R*.5)/r-O;float px=1.3/r;
 vec3 o=BG*(.9+.08*f(s/7.)+.04*sin(s.x*1.7)*sin(s.y*1.7));o*=1.-.25*length((s-R*.5)/R.y);o+=vec3(.05,.04,.03)*smoothstep(.55,.9,f(q*.9+4.));
 float pd=S<.5?length(q)-1.12:sdb(q,vec2(1.46,1.1),.1);
 float sh=smoothstep(-.1,.42,(S<.5?length(q-vec2(.08,-.11))-1.12:sdb(q-vec2(.08,-.11),vec2(1.46,1.1),.1)));o*=mix(.45,1.,sh);
 vec3 pl=S<.5?vec3(.04,.03,.025)*(1.+.5*smoothstep(.6,-1.,dot(q,vec2(-.6,.7))))+vec3(.6,.5,.4)*smoothstep(.025,0.,abs(pd+.02))*.3:vec3(.62,.55,.45)*(.8+.3*smoothstep(-1.,1.,q.x-q.y))*(1.-.35*smoothstep(-.08,-.02,pd));
 o=mix(pl,o,smoothstep(-px,px,pd));
 float bsh=smoothstep(-.04,.16,shp(q-vec2(.035,-.05),S));o*=mix(.4,1.,bsh);
 vec4 b=bread(q,px,S<.5?5.:5.4,S,TP,WS,WA,DZ,DC,GL);o=mix(o,b.rgb,b.a);
 o+=(h(s)-.5)*.02;gl_FragColor=vec4(o,1.);}`;

function dbg(m){console.error(m);if(/debug/.test(location.search)){const e=document.createElement('pre');e.className='glerr';e.style.cssText='position:fixed;z-index:99;top:60px;left:10px;right:10px;background:#000;color:#0f0;font:11px monospace;white-space:pre-wrap;max-height:40vh;overflow:auto';e.textContent=m;document.body.append(e)}}
function gl(cv,fs,cap,keep){const g=cv.getContext('webgl',{alpha:true,antialias:false,preserveDrawingBuffer:!!keep,premultipliedAlpha:true});if(!g){dbg('no context');return null}
 const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}'],[g.FRAGMENT_SHADER,fs]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)){dbg('compile '+g.getShaderInfoLog(o));return null}g.attachShader(p,o)}
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS)){dbg('link '+g.getProgramInfoLog(p));return null}g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const at=g.getAttribLocation(p,'v');g.enableVertexAttribArray(at);g.vertexAttribPointer(at,2,g.FLOAT,false,0,0);
 const U={},o={g,k:1,on:false,w:0,h:0,size(w,h){o.k=Math.min(devicePixelRatio||1,cap);o.w=w??cv.clientWidth;o.h=h??cv.clientHeight;cv.width=Math.round(o.w*o.k);cv.height=Math.round(o.h*o.k);g.viewport(0,0,cv.width,cv.height)},
 draw(u){for(const n in u){const l=U[n]??=g.getUniformLocation(p,n),x=u[n];if(l===null)continue;x.length?g['uniform'+x.length+'fv'](l,x):g.uniform1f(l,x)}g.drawArrays(g.TRIANGLES,0,3)}};
 if(!keep)new IntersectionObserver(e=>o.on=e[0].isIntersecting).observe(cv);return o}
const small=innerWidth<760,sky=gl($('#sky'),SKY,small?1.5:1.25),cupGl=gl($('#cup'),MENU,1.5);dbg('sky '+!!sky+' cup '+!!cupGl);

/* ---------- menu ---------- */
const HONEY=[.88,.56,.13],CHOC=[.2,.09,.05];
const D=[
['The Classic','Honey, nigella seed.','Golden rounds baked close together and glazed with honey.',{TP:[0,0,0],WS:1,WA:0,DZ:1.02,DC:HONEY}],
['Chocolate','Piped chocolate.','A swirl of chocolate over every round.',{TP:[1,1,1],WS:1,WA:0,DZ:0,DC:CHOC}],
['Golden Crumb','Crumb, honey.','A buttery golden crumb over soft rounds.',{TP:[2,2,2],WS:1,WA:0,DZ:0,DC:HONEY}],
["S'mores",'Marshmallow, chocolate.','Toasted marshmallow under a chocolate drizzle.',{TP:[4,4,4],WS:1,WA:0,DZ:1.02,DC:CHOC}],
['Half and Half','Two flavours, one round.','Chocolate on one side, golden crumb on the other.',{TP:[1,2,0],WS:2,WA:.6,DZ:0,DC:HONEY}],
['Festive','Sprinkles, seasonal.','A holiday round, bright with sprinkles.',{TP:[5,5,5],WS:1,WA:0,DZ:0,DC:HONEY}],
['Gingerbread','Spiced, iced.','A seasonal spiced round with white icing.',{TP:[6,6,6],WS:1,WA:0,DZ:0,DC:HONEY}],
['Celebration','Gold pearls, florals.','Dressed in gold for weddings, Aqd and big birthdays.',{TP:[7,1,7],WS:2,WA:1.2,DZ:0,DC:HONEY}]];
const list=$('#list');list.innerHTML=D.map((d,i)=>`<li><button type="button" aria-pressed="false"><strong class="caps">${d[0]}</strong><small><span><em>${d[1]} ${d[2]}</em><u><span class="tbc">Price to come</span></u></span></small></button></li>`).join('');
const li=[...list.children];let cur=0,prev=0,S=1,lastPick=0,ly=-1;
function pick(i,user){if(i===cur&&S>=1){li[i].classList.add('on');return}if(i!==cur){prev=cur;cur=i;S=0}li.forEach((l,j)=>{l.classList.toggle('on',j===i);l.firstChild.setAttribute('aria-pressed',j===i)});if(user)lastPick=performance.now()}
li.forEach((l,i)=>l.firstChild.onclick=()=>pick(i,1));pick(0);

/* ---------- hero words ---------- */
const sayP=$('#say');sayP.innerHTML=sayP.textContent.split(' ').map(w=>`<b${/^(honey\.?|hive|golden)$/i.test(w.replace(/[,.]/g,''))?' class="s"':''}>${w}</b>`).join(' ');const wd=$$('#say b');
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',second:'2-digit'}),tick=()=>$('#clock').textContent=fmt.format(new Date())+' ET';tick();setInterval(tick,1000);

/* ---------- stills ---------- */
const CREAM=[.92,.86,.77],SAND=[.86,.78,.66],LIN=[.95,.91,.85];
const ART={
 classic:{TP:[0,0,0],WS:1,WA:0,DZ:0,DC:HONEY,S:0,Z:.92,O:[0,0],BG:CREAM,GL:.8},
 choc:{TP:[1,1,1],WS:1,WA:0,DZ:0,DC:CHOC,S:0,Z:.92,O:[0,0],BG:SAND,GL:.7},
 smores:{TP:[4,4,4],WS:1,WA:0,DZ:1.02,DC:CHOC,S:1,Z:.66,O:[0,0],BG:LIN,GL:.7},
 half:{TP:[1,2,2],WS:2,WA:.5,DZ:0,DC:HONEY,S:0,Z:.92,O:[0,0],BG:CREAM,GL:.7},
 holiday:{TP:[6,5,1],WS:3,WA:.3,DZ:0,DC:HONEY,S:0,Z:.92,O:[0,0],BG:[.84,.8,.74],GL:.7},
 gold:{TP:[7,1,7],WS:2,WA:1.2,DZ:0,DC:HONEY,S:0,Z:.92,O:[0,0],BG:LIN,GL:.75},
 eid:{TP:[0,0,0],WS:1,WA:0,DZ:1.02,DC:HONEY,S:1,Z:.62,O:[0,0],BG:CREAM,GL:.8},
 holiday2:{TP:[5,5,5],WS:1,WA:0,DZ:0,DC:HONEY,S:0,Z:.9,O:[0,0],BG:SAND,GL:.7},
 gold2:{TP:[7,7,7],WS:1,WA:0,DZ:0,DC:HONEY,S:0,Z:.9,O:[0,0],BG:LIN,GL:.75},
 wide:{TP:[0,0,0],WS:1,WA:0,DZ:1.02,DC:HONEY,S:1,Z:1.05,O:[.1,0],BG:CREAM,GL:.85,w:1600,h:1000},
 macro:{TP:[0,0,0],WS:1,WA:0,DZ:.62,DC:HONEY,S:0,Z:2.6,O:[-.18,.12],BG:CREAM,GL:.9},
 crumb:{TP:[2,2,2],WS:1,WA:0,DZ:0,DC:HONEY,S:0,Z:.95,O:[0,0],BG:SAND,GL:.6,w:900,h:900}};
function stills(){const cv=document.createElement('canvas'),st=gl(cv,STILL,1,true);if(!st)return;const sc=small?.62:1,urls={},keys=Object.keys(ART);let i=0;
 const next=()=>{if(i>=keys.length){st.g.getExtension('WEBGL_lose_context')?.loseContext();return}const k=keys[i++],a=ART[k],w=Math.round((a.w||720)*sc),hh=Math.round((a.h||900)*sc);
  st.size(w,hh);st.draw({R:[w,hh],T:3,TP:a.TP,WS:a.WS,WA:a.WA,DZ:a.DZ,DC:a.DC,S:a.S,Z:a.Z,O:a.O,BG:a.BG,GL:a.GL});
  cv.toBlob(b=>{if(b){urls[k]=URL.createObjectURL(b);$$(`img[data-art="${k}"]`).forEach(m=>{m.onload=()=>m.classList.add('ok');m.src=urls[k]})}setTimeout(next,16)},'image/webp',.9)};next()}
(window.requestIdleCallback||setTimeout)(stills,{timeout:700});

/* ---------- rail ---------- */
const rail=$('#rail'),step=d=>rail.scrollBy({left:d*(rail.firstElementChild.offsetWidth+20),behavior:calm?'auto':'smooth'});
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);rail.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();step(d)}};
let dx=null,vx=0;rail.onpointerdown=e=>{if(e.pointerType!=='mouse')return;dx=[e.clientX,rail.scrollLeft];vx=0;rail.setPointerCapture(e.pointerId);rail.classList.add('drag')};
rail.onpointermove=e=>{if(!dx)return;const n=dx[1]-(e.clientX-dx[0]);vx=n-rail.scrollLeft;rail.scrollLeft=n};
rail.onpointerup=rail.onpointercancel=()=>{if(!dx)return;dx=null;const g=()=>{if(Math.abs(vx)<.5||dx){rail.classList.remove('drag');return}rail.scrollLeft+=vx;vx*=.93;requestAnimationFrame(g)};g()};

/* ---------- occasion image that follows the pointer ---------- */
const peek=$('#peek'),pi=$$('#peek img'),pos=[0,0,0,0];$$('.row').forEach((r,i)=>r.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse')return;peek.classList.add('on');pi.forEach((m,j)=>{m.style.zIndex=j===i?2:1;m.classList.toggle('on',j===i)})}));
$('#rows').addEventListener('pointerleave',()=>peek.classList.remove('on'));
const mouse=[0,0],ms=[0,0];addEventListener('pointermove',e=>{pos[2]=e.clientX;pos[3]=e.clientY;mouse[0]=e.clientX/innerWidth*2-1;mouse[1]=1-e.clientY/innerHeight*2},{passive:true});

/* ---------- frame ---------- */
const top0=$('#top'),stage=$('.stage'),mark=$('.mark'),lead=$('.lead'),meta=$('.meta'),duo=$('.duo'),wide=$('#wide'),wimg=$('#wide img'),par=$$('[data-par]'),cards=$$('.art img');
let rad=200,vh=innerHeight;
const size=()=>{vh=stage.clientHeight;rad=Math.min(stage.clientWidth*.385,vh*.29);stage.style.setProperty('--r',rad+'px');sky?.size();cupGl?.size()};
const ro=new ResizeObserver(size);ro.observe(stage);ro.observe($('#cup'));size();
let len;try{if(!calm&&window.Lenis){len=new Lenis({lerp:.14,anchors:true})}}catch{}
let P=-1,lt=0,lw=-1;const t00=performance.now();
function frame(t){requestAnimationFrame(frame);len?.raf(t);const dt=Math.min(50,t-lt);lt=t;const T=calm?8:8+(t-t00)/1000,y=scrollY;
 if(sky?.on||P<0||y<top0.offsetHeight){const p=cl(y/(top0.offsetHeight-vh));
  if(p!==P){P=p;const o=1-ss(.02,.1,p);mark.style.opacity=o;mark.style.transform=`translate(-50%,-50%) scale(${1+p*1.6})`;lead.style.opacity=meta.style.opacity=o;lead.style.visibility=o?'':'hidden';
   duo.style.opacity=ss(.1,.19,p)*(1-ss(.36,.43,p));duo.firstElementChild.style.transform=`translateX(${(1-ss(.08,.24,p))*-6}vw)`;duo.lastElementChild.style.transform=`translateX(${(1-ss(.08,.24,p))*6}vw)`;
   const w=cl((p-.6)/.3)*(wd.length+6);wd.forEach((b,i)=>b.style.opacity=ss(.52,.6,p)*(.16+.84*cl((w-i)/5)))}
  for(const i of[0,1])ms[i]+=(mouse[i]-ms[i])*.06;
  if(sky?.on)sky.draw({R:[sky.w*sky.k,sky.h*sky.k],T,P:Math.max(0,P),C:[sky.w*sky.k*.5,sky.h*sky.k*.56],A:rad*sky.k,M:ms})}
 if(cupGl?.on){S=Math.min(1,S+dt/900);const e=S<.5?2*S*S:1-2*(1-S)**2,A=D[prev][3],B=D[cur][3];cupGl.draw({R:[cupGl.w*cupGl.k,cupGl.h*cupGl.k],T,S:e,TP:A.TP,WS:A.WS,WA:A.WA,DZ:A.DZ,DC:A.DC,TP2:B.TP,WS2:B.WS,WA2:B.WA,DZ2:B.DZ,DC2:B.DC});
  if(t-lastPick>900&&y!==ly){ly=y;const mid=innerWidth<761?innerHeight*.66:innerHeight*.5;let bi=0,bd=1e9;li.forEach((l,i)=>{const r=l.firstChild.firstChild.getBoundingClientRect(),d=Math.abs((r.top+r.bottom)/2-mid);if(d<bd){bd=d;bi=i}});pick(bi)}}
 if(y!==lw){lw=y;const w=wide.getBoundingClientRect();if(w.top<innerHeight&&w.bottom>0){wide.style.setProperty('--c',(1-ss(innerHeight,innerHeight*.15,w.top))*9+'vw');const k=cl((innerHeight-w.top)/(innerHeight+w.height));if(!calm)wimg.style.transform=`translateY(${-15*k}%)`}
  if(!calm)par.forEach(m=>{const r=m.parentNode.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)m.style.transform=`translateY(${-10.7*cl((innerHeight-r.top)/(innerHeight+r.height))}%)`})}
 if(!calm){const w=innerWidth;cards.forEach(m=>{const r=m.parentNode.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0&&r.right>0&&r.left<w)m.style.setProperty('--x',cl((r.left+r.width/2)/w-.5,-1,1)*-8+'%')})}
 if(peek.classList.contains('on')){pos[0]+=(pos[2]-pos[0])*.14;pos[1]+=(pos[3]-pos[1])*.14;peek.style.transform=`translate(${pos[0]+24}px,${pos[1]}px) translateY(-50%) rotate(${cl((pos[2]-pos[0])*.04,-8,8)}deg)`}
}
requestAnimationFrame(frame);

/* ---------- calendar and order message ---------- */
const now=new Date(),di=$('#date');let vm=new Date(now.getFullYear(),now.getMonth(),1);const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,long=v=>{const[y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})};
function cal(){const y=vm.getFullYear(),m=vm.getMonth();$('#mon').textContent=vm.toLocaleDateString('en-US',{month:'long',year:'numeric'});$('#pm').disabled=y===now.getFullYear()&&m===now.getMonth();
 let s='Su Mo Tu We Th Fr Sa'.split(' ').map(d=>`<span>${d}</span>`).join('');for(let i=0,n=new Date(y,m+1,0).getDate();i<n;i++){const d=new Date(y,m,i+1),v=iso(d);s+=`<button type="button" data-v="${v}" aria-label="${long(v)}" aria-pressed="${di.value===v}" ${v<iso(now)?'disabled':''} ${i?'':`style="grid-column:${d.getDay()+1}"`}>${i+1}</button>`}$('#days').innerHTML=s;$('#picked').textContent=di.value?long(di.value)+'. We will confirm if it is open.':'Choose the day you have in mind.'}
cal();$('#pm').onclick=()=>{vm.setMonth(vm.getMonth()-1);cal()};$('#nm').onclick=()=>{vm.setMonth(vm.getMonth()+1);cal()};
$('#days').onclick=e=>{const v=e.target.dataset.v;if(!v||e.target.disabled)return;di.value=v;$$('#days button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('#picked').textContent=long(v)+'. We will confirm if it is open.'};
$('#ask').onsubmit=e=>{e.preventDefault();const g=i=>$('#'+i).value.trim(),fl=$$('#fl input:checked').map(x=>x.value);$('#msg').textContent=[`Salam Om Ali's! I'm ${g('who')} and I'd love to order honeycomb bread.`,'',`Occasion: ${g('type')}`,`Date: ${g('date')?long(g('date')):'Flexible'}`,fl.length?`Flavours: ${fl.join(', ')}`:null,`Size: ${g('size')}`,g('qty')?`How many: ${g('qty')}`:null,`Where: ${g('place')}`,`Email: ${g('mail')}`,g('more')?`\n${g('more')}`:null].filter(x=>x!==null).join('\n');const o=$('#out');o.hidden=false;o.focus({preventScroll:true});o.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'})};
$('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText($('#msg').textContent);b.textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents($('#msg'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Selected, now copy'}setTimeout(()=>b.textContent='Copy message',2200)};
}
