(function(){
'use strict';
var VER=(document.currentScript.src.match(/\?v=\w+/)||[''])[0];
document.documentElement.classList.add('js');
var EDIT=/^\?edit/.test(location.search),D=JSON.parse(document.getElementById('data').textContent);
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
// Everything the client can edit is added as plain text, never as code.
function el(tag,cls){var e=document.createElement(tag);if(cls)e.className=cls;for(var i=2;i<arguments.length;i++){var c=arguments[i];if(c!=null)e.append(c)}return e}
function photo(u){return u?'url("'+u+'") center/cover':''}
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function go(id){var t=document.getElementById(id);if(t)window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-(id==='top'?0:20),behavior:calm?'auto':'smooth'});menu(false)}
document.addEventListener('click',function(e){var b=e.target.closest('[data-go]');if(b){e.preventDefault();go(b.getAttribute('data-go'))}});
$('#yr').textContent=new Date().getFullYear();

if(D.studio)$('#arch1').style.background=photo(D.studio);
if(D.round)$('#floaty').style.background=photo(D.round);

// nav
var hasRev=D.reviews.length>0,hasPf=EDIT||D.photos.length>0,hasFaq=D.faqs.length>0;
if(!hasRev)$('#reviews').remove();
if(!hasPf)$('#portfolio').remove();
if(!hasFaq)$('#faq').remove();
var NAV=[['Studio','studio'],['Celebrations','celebrations'],hasPf&&['Portfolio','portfolio'],['Process','process'],hasRev&&['Reviews','reviews'],hasFaq&&['FAQ','faq']].filter(Boolean);
['#links','#mmenu','#flinks'].forEach(function(s){NAV.forEach(function(n){var b=el('button',null,n[0]);b.type='button';b.dataset.go=n[1];$(s).append(b)})});
function menu(on){$('#mmenu').classList.toggle('open',on);$('#burger').textContent=on?'✕':'☰';$('#burger').setAttribute('aria-expanded',on);document.body.style.overflow=on?'hidden':''}
$('#burger').onclick=function(){menu(!$('#mmenu').classList.contains('open'))};

// hero
for(var i=0;i<26;i++){var s=el('span','spark');var z=(1.5+i%3)+'px';s.style.cssText='left:'+((i*37+11)%100)+'%;top:'+(20+(i*53)%75)+'%;width:'+z+';height:'+z+';animation-duration:'+(5+(i*0.733)%5)+'s;animation-delay:'+((i*0.457)%4)+'s';$('#sparks').append(s)}
$('#top').addEventListener('mousemove',function(e){var r=this.getBoundingClientRect();$('#glow').style.transform='translate('+(e.clientX-r.left-300)+'px,'+(e.clientY-r.top-300)+'px)'});
var WORDS=['Nikkah','Reception','Mehndi','Walima','Dholki','Baraat'],wi=0,word=$('#word');
if(!calm)setInterval(function(){word.classList.add('out');setTimeout(function(){wi=(wi+1)%WORDS.length;word.textContent=WORDS[wi];word.classList.remove('out')},400)},2600);
var MQ=['Nikkah','Reception','Mehndi','Dholki','Walima','Baraat','Centerpieces','Engagements','Bridal Showers'];
MQ.concat(MQ).forEach(function(w){$('#marq').append(el('span',null,w))});

// highlights
[['Nikkah',0],['Reception',1],['Mehndi/Dholki',2],['Centerpieces',3],['Process','process'],hasPf&&['Portfolio','portfolio'],hasRev&&['Reviews','reviews']].filter(Boolean).forEach(function(x){
  var b=el('button',null,el('span','ring',el('span',null,'M&H')),x[0]);b.type='button';
  b.onclick=function(){if(typeof x[1]==='number'){setTab(x[1]);go('celebrations')}else go(x[1])};$('#hl').append(b)});

// celebrations
var TYPE=['Nikkah','Reception','Mehndi / Dholki','Reception'],tab=0;
D.services.forEach(function(t,i){var b=el('button','chip',t.name);b.type='button';b.onclick=function(){setTab(i)};$('#tabs').append(b);if(t.img){new Image().src=t.img}});
function setTab(i,first){tab=i;var T=D.services[i];$$('#tabs .chip').forEach(function(b,j){b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)});
  var p=$('#panel');if(!first)p.classList.add('sw');
  setTimeout(function(){
    $('#tarch').style.background='linear-gradient(180deg,transparent 55%,rgba(14,12,10,.45))'+(T.img?','+photo(T.img):'');
    $('#tkick').textContent=T.kicker;$('#tname').textContent=T.name;$('#tcopy').textContent=T.copy;
    $('#tfeats').replaceChildren.apply($('#tfeats'),T.feats.map(function(f){return el('div',null,f)}));
    $('#tbook').replaceChildren('Check '+T.name+' dates ',el('span',null,'→'));
    p.classList.remove('sw')},first?0:300)}
$('#tbook').onclick=function(){setType(TYPE[tab]);setStep(1);go('book')};
setTab(0,true);

// portfolio
if(hasPf){
var filt='All',list=D.photos,lbi=null,from=null,after=null;
var filters=function(){$('#pfil').replaceChildren();
var cats=D.photos.reduce(function(a,p){if(a.indexOf(p.c)<0)a.push(p.c);return a},[]);
if(cats.length>1)['All'].concat(['Nikkah','Reception','Mehndi & Dholki','Centerpieces','Engagement','Other'].filter(function(c){return cats.indexOf(c)>=0})).forEach(function(n){var b=el('button','chip',n);b.type='button';b.onclick=function(){filt=n;renderPF()};b.dataset.n=n;$('#pfil').append(b)})};
filters();
var renderPF=function(){list=filt==='All'?D.photos:D.photos.filter(function(p){return p.c===filt});
  $$('#pfil .chip').forEach(function(b){b.classList.toggle('on',b.dataset.n===filt);b.setAttribute('aria-pressed',b.dataset.n===filt)});
  $('#pf').replaceChildren.apply($('#pf'),list.map(function(p,i){var im=el('img');im.alt=p.t||p.c+' décor';im.loading='lazy';im.decoding='async';im.src=p.s;
    var t=el('button','tile',im,el('div','ov',el('small',null,p.c),p.t?el('b',null,p.t):null));t.type='button';
    t.style.aspectRatio=String(Math.min(1.5,Math.max(.68,p.r+[.05,-.05,.14,0][i%4])));t.style.animationDelay=Math.min(i,12)*50+'ms';t.onclick=function(){from=t;openLb(i)};return t}));if(after)after(list,filt)};
var openLb=function(i){lbi=(i+list.length)%list.length;var p=list[lbi],im=el('img');im.src=p.l;im.alt=p.t||p.c+' décor';$('#lbimg').replaceChildren(im);
  $('#lbc').textContent=p.c+' · '+(lbi+1)+' / '+list.length;$('#lbt').textContent=p.t;var was=$('#lb').classList.contains('open');$('#lb').classList.add('open');if(!was)$('#lbx').focus()};
var closeLb=function(){lbi=null;$('#lb').classList.remove('open');if(from)from.focus()};
$('#lb').onclick=function(e){if(e.target===this)closeLb()};$('#lbx').onclick=closeLb;$('#lbp').onclick=function(){openLb(lbi-1)};$('#lbn').onclick=function(){openLb(lbi+1)};
document.addEventListener('keydown',function(e){if(lbi==null)return;if(e.key==='Escape')closeLb();if(e.key==='ArrowRight')openLb(lbi+1);if(e.key==='ArrowLeft')openLb(lbi-1);
  if(e.key==='Tab'){var f=$$('#lb button'),k=f.indexOf(document.activeElement);e.preventDefault();f[(k+(e.shiftKey?-1:1)+f.length)%f.length].focus()}});
var sx=null;$('#lb').addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
$('#lb').addEventListener('touchend',function(e){if(sx==null)return;var d=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(d)>50)openLb(lbi+(d<0?1:-1))});
renderPF()}

// reviews: only ones the client has added herself
if(hasRev){var R=D.reviews,ri=0,rt;
R.forEach(function(_,i){var b=el('button');b.type='button';b.setAttribute('aria-label','Review '+(i+1));b.onclick=function(){setRev(i)};$('#dots').append(b)});
if(R.length<2)$('.rnav').style.display='none';
var setRev=function(i,first){ri=(i+R.length)%R.length;var q=$('#quote');if(!first)q.classList.add('sw');
  setTimeout(function(){$('#qq').textContent=R[ri].q;$('#qw').textContent=R[ri].who;$('#qx').textContent=R[ri].what;q.classList.remove('sw')},first?0:400);
  $$('#dots button').forEach(function(b,j){b.classList.toggle('on',j===ri)});clearInterval(rt);if(R.length>1&&!calm)rt=setInterval(function(){setRev(ri+1)},8000)};
$('#rp').onclick=function(){setRev(ri-1)};$('#rn').onclick=function(){setRev(ri+1)};setRev(0,true)}

// booking
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'],DOW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var T0=D.today.split('-').map(Number),dates=D.dates||{};
var B={mOff:0,date:null,step:1,type:'Nikkah',guests:200,tier:'Signature',region:'Virginia',pref:'Instagram DM'};
function iso(y,m,d){return y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
function status(k){return k<D.today?'past':dates[k]==='booked'?'booked':dates[k]==='limited'?'lim':'open'}
function fmt(k){if(!k)return'';var p=k.split('-').map(Number);return DOW[new Date(p[0],p[1]-1,p[2]).getDay()]+', '+MONTHS[p[1]-1]+' '+p[2]+', '+p[0]}
function renderCal(anim){var base=new Date(T0[0],T0[1]-1+B.mOff,1),y=base.getFullYear(),m=base.getMonth(),n=new Date(y,m+1,0).getDate(),g=$('#days');
  $('#mname').textContent=MONTHS[m];$('#yname').textContent=y;$('#pm').disabled=B.mOff<=0;$('#nm').disabled=B.mOff>=24;
  g.replaceChildren();for(var i=0;i<base.getDay();i++)g.append(el('span','day blank'));
  for(var d=1;d<=n;d++){(function(d){var k=iso(y,m,d),st=status(k),b=el('button','day '+st,String(d)),sel=B.date===k;b.type='button';
    if(sel)b.classList.add('sel');b.disabled=st==='past'||st==='booked';b.setAttribute('aria-label',fmt(k)+(st==='booked'?', booked':st==='lim'?', limited':''));b.setAttribute('aria-pressed',sel);
    b.onclick=function(){B.date=k;err('');renderCal();renderPick();renderSum();var again=g.querySelector('.sel');if(again)again.focus({preventScroll:true})};g.append(b)})(d)}
  if(anim){g.classList.remove('sw');void g.offsetWidth;g.classList.add('sw')}}
if(!D.dates){$('#legend').style.display='none';$('#calnote').textContent='Live availability isn\u2019t loading right now. Pick your date and we\u2019ll confirm it with you.'}
function renderPick(){$('#slots').classList.toggle('show',!!B.date);$('#sdate').textContent=fmt(B.date);if(D.dates)$('#calnote').textContent=B.date&&dates[B.date]==='limited'?'We have limited room on this date. Send your request and we\u2019ll let you know what\u2019s possible.':''}
function guests(){return B.guests>=800?'800+':String(B.guests)}
function renderSum(){var rows=[['Date',fmt(B.date)||'Select a date',!B.date],['Celebration',B.type],['Guests',guests()],['Look',B.tier],['Region',B.region]];
  $('#sum').replaceChildren.apply($('#sum'),rows.map(function(r){return el('div','row',el('span',null,r[0]),el('span',r[2]?'m':'',r[1]))}))}
$('#pm').onclick=function(){if(B.mOff>0){B.mOff--;renderCal(1)}};$('#nm').onclick=function(){if(B.mOff<24){B.mOff++;renderCal(1)}};
function chips(sel,items,cls,key,cb){items.forEach(function(n){var b=el('button',cls,n);b.type='button';b.dataset.v=n;b.onclick=function(){B[key]=n;mark(sel,key);renderSum();if(cb)cb()};$(sel).append(b)});mark(sel,key)}
function mark(sel,key){$$(sel+' [data-v]').forEach(function(b){var on=b.dataset.v===B[key];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
function setType(t){B.type=t;mark('#types','type');renderSum()}
chips('#types',['Nikkah','Reception','Mehndi / Dholki','Walima','Baraat','Engagement','Bridal Shower','Other event'],'opt','type');
chips('#regions',['Washington DC','Maryland','Virginia','Pennsylvania','New Jersey','Elsewhere'],'chip sm','region');
function showInsta(){$('#insta').style.display=B.pref==='Instagram DM'?'':'none'}
chips('#prefs',['Instagram DM','Phone call','Email'],'chip sm','pref',showInsta);showInsta();
D.looks.forEach(function(t){var b=el('button','tier',el('span','rad'),el('span',null,el('b',null,t.name),el('span',null,t.copy)));b.type='button';b.dataset.v=t.name;b.onclick=function(){B.tier=t.name;mark('#tiers','tier');renderSum()};$('#tiers').append(b)});mark('#tiers','tier');
$('#guests').oninput=function(){B.guests=+this.value;$('#gl').textContent=guests();renderSum()};
function err(t){$('#err').textContent=t}
function setStep(s){B.step=s;err('');$$('.pane').forEach(function(p){p.classList.toggle('on',+p.dataset.p===s)});
  $$('#stepper button').forEach(function(b){var n=+b.dataset.s;b.className=n===s?'cur':n<s?'done':'';if(n===s)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  $('#back').style.visibility=s>1?'visible':'hidden';$('#next').textContent=s<3?'Continue →':'Send request'}
// Keeps the top of the form in view when the step changes.
function show(t){var y=t.getBoundingClientRect().top;if(y<80||y>innerHeight*.6)window.scrollTo({top:y+scrollY-96,behavior:calm?'auto':'smooth'})}
$$('#stepper button').forEach(function(b){b.type='button';b.onclick=function(){setStep(+b.dataset.s);show($('#stepper'))}});
$$('#wiz input,#wiz textarea').forEach(function(f){f.addEventListener('input',function(){err('')})});
$('#back').onclick=function(){setStep(Math.max(1,B.step-1));show($('#stepper'))};
$('#next').onclick=function(){if(B.step<3){setStep(B.step+1);return show($('#stepper'))}
  var v=function(k){return $('#'+k).value.trim()},nm=v('name'),em=v('email'),ph=v('phone'),btn=$('#next');
  if(!B.date){err('Pick your event date in the calendar first.');$('#calnote').textContent='Pick your event date here, then send your request.';return show($('.calhd'))}
  if(!nm)return err('Please add your name.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em))return err('Please add a valid email.');
  if(B.pref==='Phone call'&&!ph)return err('Please add your phone number so we can call.');
  if(B.pref==='Instagram DM'&&!v('insta'))return err('Please add your Instagram handle, or choose another way to reach you.');
  btn.disabled=true;btn.textContent='Sending…';err('');
  fetch('/api/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({from:'site',date:B.date,type:B.type,guests:guests(),look:B.tier,region:B.region,venue:v('venue'),name:nm,email:em,phone:ph,pref:B.pref,instagram:B.pref==='Instagram DM'?v('insta'):'',notes:v('notes'),website:v('website')})})
  .then(function(r){return r.json().catch(function(){return {}}).then(function(j){
    if(r.status===409){dates[B.date]='booked';B.date=null;renderCal();renderPick();renderSum()}
    if(!r.ok)throw new Error(j.error||'');return j})})
  .then(function(j){
    $('#ref').textContent='Request sent · '+j.ref;
    $('#thanks').textContent='Thank you, '+nm.split(' ')[0]+'. We\u2019ve received your request for '+fmt(B.date)+' and will reach out by '+(B.pref==='Instagram DM'?'Instagram':B.pref.toLowerCase())+'.';
    $('#wiz').style.display='none';$('#done').classList.add('on');$('#done').scrollIntoView({block:'center',behavior:calm?'auto':'smooth'})})
  .catch(function(e){err(e.message&&!/fetch|network|load/i.test(e.message)?e.message:'Your request didn\u2019t send. Check your connection and try again, or message us on Instagram.')})
  .then(function(){btn.disabled=false;if(B.step===3)btn.textContent='Send request'})};
$('#again').onclick=function(){B.date=null;['name','email','phone','venue','notes','insta'].forEach(function(k){$('#'+k).value=''});$('#done').classList.remove('on');$('#wiz').style.display='flex';setStep(1);renderCal();renderPick();renderSum()};
if(new Date(T0[0],T0[1],0).getDate()-T0[2]<2)B.mOff=1; // month is nearly over, so open on the next one
setStep(1);renderCal();renderPick();renderSum();

// faq
D.faqs.forEach(function(q,i){var b=el('button',null,q.q,el('i',null,'+')),d=el('div','fi'+(i===0?' open':''),b,el('div','a',el('p',null,q.a)));b.type='button';b.setAttribute('aria-expanded',i===0);
  b.onclick=function(){var o=d.classList.contains('open');$$('.fi').forEach(function(x){x.classList.remove('open');x.firstChild.setAttribute('aria-expanded','false')});if(!o){d.classList.add('open');b.setAttribute('aria-expanded','true')}};$('#faqs').append(d)});

// reveal
var rv=$$('[data-r]');
if('IntersectionObserver' in window&&!calm){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var t=e.target;t.style.transitionDelay=(t.dataset.d||0)+'ms';t.classList.add('in');io.unobserve(t)}})},{threshold:.05,rootMargin:'0px 0px -40px 0px'});rv.forEach(function(t){io.observe(t)})}
else rv.forEach(function(t){t.classList.add('in')});

// scroll effects
var nav=$('#nav'),bar=$('#bar'),hb=$('#herobg'),fl=$('#floaty'),tl=$('#tl'),tlp=$('#tlp'),fab=$('#fab'),bk=$('#book'),tick=false;
function onScroll(){var y=window.scrollY,H=document.documentElement.scrollHeight-innerHeight;
  bar.style.transform='scaleX('+(H>0?y/H:0)+')';nav.classList.toggle('sc',y>40);
  if(y<innerHeight*1.2&&!calm)hb.style.transform='translate3d(0,'+(y*.35)+'px,0) scale('+(1+y*.00015)+')';
  var r=fl.parentElement.getBoundingClientRect();if(!calm)fl.style.transform='translateY('+((r.top+r.height/2-innerHeight/2)*-.12)+'px)';
  r=tl.getBoundingClientRect();tlp.style.transform='scaleX('+Math.min(1,Math.max(0,(innerHeight*.8-r.top)/(r.height+innerHeight*.2)))+')';
  r=bk.getBoundingClientRect();fab.classList.toggle('on',y>innerHeight*.9&&y<H-170&&!(r.top<innerHeight*.7&&r.bottom>innerHeight*.3));tick=false}
window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});
window.addEventListener('resize',onScroll);onScroll();
// Signed-in editing. The editor only loads on /?edit, and the server checks the login on every save.
if(EDIT){window.mhSite={D:D,el:el,tab:function(){return tab},setTab:setTab,show:function(id){go(id)},
  hook:function(f){after=f},redraw:function(){if(filt!=='All'&&!D.photos.some(function(p){return p.c===filt}))filt='All';filters();renderPF()}};
  ['/photo-tools.js','/edit.js'].forEach(function(u){var s=document.createElement('script');s.src=u+VER;s.async=false;document.body.append(s)})}
if(location.hash&&/^#[a-z]+$/.test(location.hash))setTimeout(function(){go(location.hash.slice(1))},50);
})();
