
/* r7 F-12 + W-07: the record chart. A column is a year: a mouse over it, a tap on it or the left / right arrow keys select one, and
   the readout under the chart says that year in one line ('2019 · attendance 93% · 2 no votes · 23 sponsored') and how it was counted
   on a second; the year's column lights and prints its three values. Leaving with the mouse, or Esc, goes back to the year the reader
   chose (at first, the latest). One set of listeners serves every chart on the page, however late its record was filled. */
var plRC=(function(){
  var HOV=window.matchMedia('(hover:hover)'), cur=null;
  function data(rc){ if(!rc.__yr){ try{ rc.__yr=JSON.parse(rc.getAttribute('data-yr'))||[]; }catch(e){ rc.__yr=[]; } } return rc.__yr; }
  function served(rc){ var o=[]; data(rc).forEach(function(e,i){ if(e) o.push(i); }); return o; }
  function nf(n){ return Number(n).toLocaleString('en-US'); }
  function pl(n,one,many){ return nf(n)+' '+(n===1?one:many); }
  function read(rc,i){
    var d=data(rc), s=served(rc), y=d[s[0]][0]-s[0]+i, e=d[i];
    if(!e) return '<b>'+y+'</b> &middot; not serving that year<span class="r2"> Their years in this record: '+d[s[0]][0]+
      (s.length>1?'&ndash;'+d[s[s.length-1]][0]:'')+'.</span>';
    var att=e[1]?Math.round(100*(e[1]-e[2])/e[1])+'%':'not readable';
    return '<b>'+e[0]+'</b> &middot; attendance '+att+' &middot; '+pl(e[3],'no vote','no votes')+' &middot; '+nf(e[4])+' sponsored'+
      '<span class="r2"> Present at '+nf(e[1]-e[2])+' of '+pl(e[1],'meeting','meetings')+' with a recorded vote'+
      (rc.getAttribute('data-sofar')===String(e[0])?' so far':'')+' &middot; '+pl(e[5],'motion made','motions made')+'.</span>';
  }
  function show(rc,i){
    [].forEach.call(rc.querySelectorAll('.rc-g>span.on,.rc-ax>span.on'),function(c){ c.classList.remove('on'); });
    [].forEach.call(rc.querySelectorAll('.rc-g,.rc-ax'),function(g){ var c=g.children[i]; if(c) c.classList.add('on'); });
    var r=rc.querySelector('.rc-read');
    if(r&&rc.__shown!==i){ rc.__shown=i; r.innerHTML=read(rc,i); }
  }
  function home(rc){ var s=served(rc); return rc.__sel!=null?rc.__sel:s[s.length-1]; }
  function at(rc,x){
    var g=rc.querySelector('.rc-g'); if(!g) return -1;
    var r=g.getBoundingClientRect(), n=g.children.length; if(!n||x<r.left||x>r.right) return -1;
    return Math.max(0,Math.min(n-1,Math.floor((x-r.left)/(r.width/n))));
  }
  function init(root){
    [].forEach.call((root||document).querySelectorAll('.rc'),function(rc){ if(rc.__init||!served(rc).length) return; rc.__init=1; show(rc,home(rc)); });
  }
  function back(){ if(cur){ show(cur,home(cur)); cur=null; } }
  document.addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse'||!HOV.matches) return;
    var p=e.target.closest&&e.target.closest('.rc-p'), rc=p&&p.closest('.rc'), i=rc?at(rc,e.clientX):-1;
    if(cur&&cur!==rc) back();
    if(i<0){ back(); return; }
    cur=rc; show(rc,i);
  });
  document.documentElement.addEventListener('mouseleave',back);
  document.addEventListener('click',function(e){
    var p=e.target.closest&&e.target.closest('.rc-p'); if(!p) return;
    var rc=p.closest('.rc'), i=at(rc,e.clientX); if(i<0) return;
    rc.__sel=i; cur=null; show(rc,i);
  });
  document.addEventListener('keydown',function(e){
    var p=e.target.closest&&e.target.closest('.rc-p'); if(!p||e.target!==p) return;
    var rc=p.closest('.rc'), s=served(rc); if(!s.length) return;
    /* before the reader has chosen a year the chart shows the latest: the right arrow then starts the walk at the first year */
    var k=e.key, j=rc.__sel==null?(k==='ArrowRight'?-1:s.length-1):s.indexOf(rc.__shown), nx=null;
    if(k==='ArrowRight') nx=s[Math.min(s.length-1,j+1)];
    else if(k==='ArrowLeft') nx=s[Math.max(0,j-1)];
    else if(k==='Home') nx=s[0];
    else if(k==='End') nx=s[s.length-1];
    else if(k==='Escape'){ rc.__sel=null; show(rc,home(rc)); return; }      /* (a sheet around it still closes on the same key) */
    else return;
    e.preventDefault(); rc.__sel=nx; show(rc,nx);
  });
  return {init:init};
})();
/* r7 W-06 + API.md: one Share - the chrome's PL.share (the share sheet on a touch screen, else the link copied, a toast either way);
   until a page has it, the toast module's share / copy */
function plShare(url,title){
  if(window.PL&&PL.share) return PL.share({url:url,title:title});
  if(window.PL&&PL.shareLink) return PL.shareLink(title,url,{coarse:true});
  if(window.PL&&PL.copyText) return PL.copyText(url,'Link copied');
}
var phoneMQ=window.matchMedia('(max-width:640px)');
function $(id){ return document.getElementById(id); }
/* r6 F-15: a record's panel fills from the page's payload the first time it opens (on a desk, in the sheet, by its address, for print).
   r7 F-13: the payload is a file beside the page once the build stamps it; if it did not load, the list says so above itself and a
   record opened says so in its place - the shared failure message (PL.dataFail) with a Try again that asks for the file again. */
var LZ=null, lzBusy=false;
function payload(){
  if(LZ) return LZ;
  var d=window.PLD&&PLD['pl-lazy'];
  if(!d){ var el=$('pl-lazy'); if(el){ try{ d=JSON.parse(el.textContent); }catch(x){ d=null; } } }
  return (LZ=d||null);
}
function fill(ext){
  if(!ext||!ext.hasAttribute('data-pl-lazy')) return true;
  var d=payload(); if(!d||!d[ext.id]) return false;
  ext.innerHTML=d[ext.id]; ext.removeAttribute('data-pl-lazy'); return true;
}
function failIn(el,retry){
  if(!el) return;
  if(window.PL&&PL.dataFail){ PL.dataFail(el,retry); return; }
  el.innerHTML='<p class="lz-msg" role="status">'+(navigator.onLine===false?'You&rsquo;re offline: this part needs a connection.':'This part of the page didn&rsquo;t load: the connection may have dropped.')+
    ' <button type="button" class="pl-pill lz-retry">Try again</button></p>';
  var b=el.querySelector('.lz-retry'); if(b) b.addEventListener('click',function(){ if(!retry){ location.reload(); return; } var r=retry(); if(r&&r.then) r.then(null,function(){ failIn(el,retry); }); });
}
function lzFail(){ var f=$('lzFail'); if(f){ f.hidden=false; failIn(f,lzRetry); } }
function lzRetry(){
  return new Promise(function(ok,no){
    if(payload()){ lzOk(); ok(); return; }
    var s=document.querySelector('script[data-pl-payload="pl-lazy"]');
    if(!s){ location.reload(); return; }
    if(lzBusy){ no(); return; } lzBusy=true;
    var n=document.createElement('script'); n.src=s.src+(s.src.indexOf('?')<0?'?':'&')+'try='+Date.now();
    n.onload=function(){ lzBusy=false; if(payload()){ lzOk(); ok(); } else no(); };
    n.onerror=function(){ lzBusy=false; no(); };
    document.body.appendChild(n);
  });
}
function lzOk(){
  var f=$('lzFail'); if(f){ f.hidden=true; f.innerHTML=''; }
  /* a record that was open when its file failed fills now, on a desk or in the sheet */
  [].forEach.call(document.querySelectorAll('.lext[data-pl-lazy]:not([hidden])'),function(x){ if(fill(x)) plRC.init(x); });
  if(!SHEET.el.hidden&&SHEET.opener){ var x=$(SHEET.opener.getAttribute('aria-controls')); if(fill(x)){ $('lsBody').innerHTML=x.innerHTML; plRC.init($('lsBody')); } }
}
if(!((window.PLD&&PLD['pl-lazy'])||$('pl-lazy'))) lzFail();
window.addEventListener('beforeprint',function(){ [].forEach.call(document.querySelectorAll('.lext[data-pl-lazy]'),function(x){ if(fill(x)) plRC.init(x); }); });
/* r7 R-15: paper lists every member from any window - the earlier members' fold opens only on a wide screen (a phone printed 14 fewer) */
(function(){ var e=$('earlier'), was=null; if(!e) return;
  window.addEventListener('beforeprint',function(){ if(was===null){ was=e.open; e.open=true; } });
  window.addEventListener('afterprint',function(){ if(was!==null){ e.open=was; was=null; } }); })();
/* a member's row is a disclosure: on a desk it opens the record below it; on a phone it opens the record in a bottom sheet
   (see openSheet), so the page never jumps and nothing pushes the other members down */
document.addEventListener('click',function(e){
  var b=e.target.closest('.lbtn'); if(!b) return;
  if(phoneMQ.matches){ openSheet(b); return; }
  var open=b.getAttribute('aria-expanded')==='true', ext=$(b.getAttribute('aria-controls'));
  if(!open){ if(fill(ext)) plRC.init(ext); else failIn(ext,lzRetry); }
  b.setAttribute('aria-expanded',String(!open));
  ext.hidden=open;
  b.closest('.lm').classList.toggle('open',!open);
  memberHash(open?null:b.closest('.lm').id);      /* r4 F-03: the open record is the page's address */
});
/* MOB-15: the member's record as a bottom sheet. The sheet is filled from the row's own record (the same chart, numbers and
   links into the register); opening it pushes ONE history entry so Back closes it and never leaves the page. */
var SHEET={el:$('lsheet'), opener:null, from:null}, LAYER=PL.layer({hide:function(fromPop){ closeSheet(true); }, isOpen:function(){ return !SHEET.el.hidden; }});
/* r4 F-03: the record in view is the address (#m-<name>), replaced in place so Back still means what it meant; null takes it off */
function memberHash(id){
  try{ var u=new URL(location.href); u.hash=id?'#'+id:''; history.replaceState(history.state,'',u.href.replace(/#$/,'')); }catch(e){}
}
function openSheet(b,from,noPush){
  if(!SHEET.el.hidden) return;      /* r4 F-03: one record at a time (an address and the exit runtime may both ask) */
  var li=b.closest('.lm'), ext=$(b.getAttribute('aria-controls')), body=$('lsBody');
  $('lsTitle').textContent=li.getAttribute('data-full')||li.getAttribute('data-name');
  $('lsSub').textContent=li.getAttribute('data-sub');
  if(fill(ext)){ body.innerHTML=ext.innerHTML; plRC.init(body); } else failIn(body,lzRetry);
  body.scrollTop=0;
  SHEET.opener=b; SHEET.from=from||null; b.setAttribute('aria-expanded','true');
  SHEET.el.hidden=false; document.documentElement.style.overflow='hidden';
  /* r4 F-03: the sheet's own entry carries the record's address; a record opened BY its address (a shared link) pushes no entry */
  if(noPush) memberHash(li.id); else LAYER.push(location.pathname+location.search+'#'+li.id);
  /* the page model's one sheet: the rest of the page goes inert, Tab stays inside it, it is aria-modal (the backdrop is the
     tap-to-close target, so it carries data-pl-keep and stays live) */
  LAYER.modal(SHEET.el.querySelector('.sheet'),{opener:from||b,focus:'#lsClose'});
}
function closeSheet(fromPop){
  if(SHEET.el.hidden) return;
  LAYER.unmodal({focus:false});
  SHEET.el.hidden=true; document.documentElement.style.overflow='';
  var sh=SHEET.el.querySelector('.sheet'); sh.style.transform=''; sh.classList.remove('dragging');
  var b=SHEET.opener, f=SHEET.from; SHEET.opener=null; SHEET.from=null;
  if(b){ b.setAttribute('aria-expanded','false'); var t=(f&&f.isConnected)?f:b; if(t.isConnected) t.focus({preventScroll:true}); }
  if(!fromPop){ if(!LAYER.pop()) memberHash(null); }
  else memberHash(null);
}
$('lsClose').addEventListener('click',function(){ closeSheet(false); });
$('lsBack').addEventListener('click',function(){ closeSheet(false); });
document.addEventListener('keydown',function(e){
  if(SHEET.el.hidden) return;
  if(e.key==='Escape'){ e.preventDefault(); closeSheet(false); }      /* Tab is trapped by the layer */
});
/* a swipe down on the sheet's header (or its handle) dismisses it; the body keeps its own scroll */
(function(){
  var sh=SHEET.el.querySelector('.sheet'), head=$('lsHead'), y0=null, dy=0;
  head.addEventListener('touchstart',function(e){ if(!e.touches||!e.touches[0]) return; y0=e.touches[0].clientY; dy=0; sh.classList.add('dragging'); },{passive:true});
  head.addEventListener('touchmove',function(e){ if(y0===null||!e.touches||!e.touches[0]) return; dy=Math.max(0,e.touches[0].clientY-y0); sh.style.transform='translateY('+dy+'px)'; },{passive:true});
  function end(){ if(y0===null) return; sh.classList.remove('dragging'); sh.style.transform=''; var d=dy; y0=null; dy=0; if(d>90) closeSheet(false); }
  head.addEventListener('touchend',end); head.addEventListener('touchcancel',end);
})();
/* a phone rotated or a window widened: the sheet is a phone thing */
if(phoneMQ.addEventListener) phoneMQ.addEventListener('change',function(){ if(!phoneMQ.matches) closeSheet(false); });
/* find your legislator by address (PL-01): the tax estimate's address search - the City's final roll, the same matching, the same
   rows - over data/districts/nt-2026.json, every parcel's district in the roll's order (tools/build_districts.py), both fetched on
   first use. A pick names the district, its legislator and the census block that decides it; a parcel the State's map does not draw
   says so rather than guess. r7 F-13: if either file fails to load, the answer's place says so (the shared failure message) with a
   Try again that fetches them again; the Board of Elections lookup below stays. */
/* r10 W-03: the 'Your home' card, one component on the front, taxes.html and legislators.html (tools/home_card.py inlines it). It works out
   the answers for a parcel and prints them; the pages own their boxes and their memory (pl-home). Figures come from the files, nothing is typed. */
window.PLHC=(function(){
  var B36='0123456789abcdefghijklmnopqrstuvwxyz';
  function m0(n){ return (n<0?'−$':'$')+Math.round(Math.abs(n)).toLocaleString('en-US'); }
  function hx(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
  function slug(s){ return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''); }
  /* Only a single result at the typed house number can be opened by default. */
  function prompt(q,hits,tokens){
    if(!hits.length) return 'No matching address. Check the house number and street.';
    if(!/^\d/.test(q[0])) return 'Add a house number or choose an address.';
    if(tokens[hits[0]][0]!==q[0]) return 'No match for that house number. Choose a nearby address or check the number.';
    if(hits.slice(1).some(function(i){ return tokens[i][0]===q[0]; })) return 'More than one parcel matches. Choose the one you mean.';
    return '';
  }
  function rowLabel(R,i){
    return R.a.indexOf(R.a[i])!==R.a.lastIndexOf(R.a[i])?' · roll row '+(i+1).toLocaleString('en-US'):'';
  }
  /* A row number on its own can point at another home after an assessment update. */
  function parcelKey(R,i){
    var s=[R.a[i],R.v[i],R.c&&R.c[i]].join('|'), x=0x811c9dc5;
    for(var j=0;j<s.length;j++){ x^=s.charCodeAt(j); x=Math.imul(x,0x01000193)>>>0; }
    return R.year+'.'+i+'.'+x.toString(16);
  }
  function parcelIndex(R,key){
    var i=Number(String(key).split('.')[1]);
    return Number.isInteger(i)&&i>=0&&i<R.a.length&&parcelKey(R,i)===key?i:-1;
  }
  function rememberRow(R,i){
    try{
      var k=parcelKey(R,i), x=JSON.parse(localStorage.getItem('pl-home-x')||'{}');
      if(x.a!==R.a[i]||x.parcel!==k) x={a:R.a[i],parcel:k};
      localStorage.setItem('pl-home-x',JSON.stringify(x));
    }catch(e){}
  }
  function savedIndex(R,a,key){
    if(!key) try{ var x=JSON.parse(localStorage.getItem('pl-home-x')||'{}'); if(x.a===a) key=x.parcel; }catch(e){}
    var i=parcelIndex(R,key);
    if(i>=0&&R.a[i]===a) return i;
    var j=R.a.indexOf(a);
    return j===R.a.lastIndexOf(a)?j:-1;
  }
  /* the roll's property class in plain words, the State's own categories by code */
  function cls(c){ c=+c||0; if(c===210||c===215) return 'one-family home'; if(c===220) return 'two-family home'; if(c===230) return 'three-family home'; if(c===260) return 'seasonal home'; if(c===270) return 'mobile home'; if(c===280||c===281) return 'multi-family home'; if(c===283) return 'home with a business'; if(c>=200&&c<300) return 'residential'; if(c>=300&&c<400) return 'vacant land'; if(c===411) return 'apartments'; if(c>=400&&c<500) return 'commercial'; if(c>=500&&c<600) return 'recreation'; if(c>=600&&c<700) return 'community service'; if(c>=700&&c<800) return 'industrial'; if(c>=800&&c<900) return 'utility'; if(c>=900) return 'public land'; if(c>=100&&c<200) return 'farm'; return ''; }
  /* the answers for parcel i, worked the way their pages work them: market value = the taxable value over the roll's uniform percentage, to
     the nearest $1,000; each line its rate at full precision, rounded to dollars (the tax estimate's own arithmetic, so the two pages agree);
     the parcel's census block in the district law. c: {key, tax, pct, who(district) -> the member or null, noRoster} */
  function answer(i,R,DT,c){
    var a=R.a[i], v=R.v[i], k=R.c?R.c[i]:0, t=c.tax, o={k:c.key, a:a, cls:cls(k), av:v, y:R.year, parcel:parcelKey(R,i)}, same=0;
    /* the edges said as the roll says them - its wholly exempt section; one address the roll lists for several parcels */
    if((R.ex||[]).indexOf(i)>=0) o.ex=1;
    R.a.forEach(function(s){ if(s===a) same++; }); if(same>1) o.dup=same;
    if(v && t){ var mv=Math.round(v/c.pct/1000)*1000, n={s:mv/1000*t.s, m:mv/1000*t.m, c:mv/1000*t.c}; o.mv=mv;
      o.tax={t:m0(mv/1000*(t.s+t.m+t.c)), s:m0(n.s), m:m0(n.m), c:m0(n.c)};
      /* r10 W-03: one policy, the estimate's: the total and each line are each rounded from the exact figure, so the lines can add to a dollar
         off the total. The card prints the same figures as the tax estimate and says so when it happens */
      var sum=Math.round(n.s)+Math.round(n.m)+Math.round(n.c); if(m0(sum)!==o.tax.t) o.tax.sum=m0(sum); }
    if(DT){ var code=DT.r.substr(2*i,2);
      if(code==='--') o.dist={why:(DT.why && DT.why.sub && DT.why.sub.indexOf(i)>=0)?'sub':'new'};
      else { var bl=DT.blocks[B36.indexOf(code.charAt(0))*36+B36.indexOf(code.charAt(1))];
        o.dist={d:bl[2], tr:bl[0], bk:bl[1], pg:bl[3]}; if(DT.near && DT.near[i]!=null) o.dist.near=DT.near[i];
        var m=c.who ? c.who(bl[2]) : null;
        if(m) o.leg={n:m.n, p:m.p||'', s:m.s, k:m.k, no:m.no, y0:m.y0}; else if(c.noRoster) o.dist.ro0=1; } }
    return o;
  }
  function hd(c,step,cl,inner){ var l=(c.hl||3)+step; return '<h'+l+' class="'+cl+'">'+inner+'</h'+l+'>'; }
  function lk(h,inner,cl){ return '<a'+(cl?' class="'+cl+'"':'')+' href="'+hx(h)+'">'+inner+'</a>'; }
  /* the money: the estimate, its three governments in the estimate's own marks (the bar's order, the City hatched, each named in its row) and
     its limits beside it */
  function taxPart(o,c){
    var t=c.tax, go=c.taxHref, x=o.tax, s='<div class="hc-sec hc-tax">';
    if(x && t){ var tot=t.s+t.m+t.c, seg=function(k,r,h){ return '<i class="hc-g-'+k+(h?' hatch':'')+'" style="width:'+(r/tot*100).toFixed(2)+'%"></i>'; },
        row=function(k,lab,val,h){ return '<li>'+lk(go,'<i class="hc-g-'+k+(h?' hatch':'')+'" aria-hidden="true"></i><span>'+lab+'</span><b class="num">'+val+'</b>')+'</li>'; };
      s+=hd(c,0,'hc-h','Estimated annual property tax')+
        lk(go,'<b class="num">'+x.t+'</b><span>a year, at FY'+t.y+' rates</span>','hc-big')+
        '<div class="hc-bar" aria-hidden="true">'+seg('s',t.s)+seg('m',t.m,1)+seg('c',t.c)+'</div>'+
        (c.compact ? lk(go,'<span>School <b class="num">'+x.s+'</b></span><span>City <b class="num">'+x.m+'</b></span><span>County <b class="num">'+x.c+'</b></span>','hc-line')
          : '<ul class="hc-rows">'+row('s','School district',x.s)+row('m','City',x.m,1)+row('c','County',x.c)+'</ul>')+
        '<p class="hc-lim">On about '+lk(go,m0(o.mv))+' of market value: the '+o.y+' roll&rsquo;s city taxable value of '+lk(go,m0(o.av))+' over its '+Math.round(c.pct*100)+
        '% uniform percentage. Exemptions in that value can make it lower than a sale price. STAR is not applied. An estimate, not a bill.'+
        (x.sum?' Each line is rounded to the dollar, so the three add to '+x.sum+'.':'')+'</p>';
    } else if(o.ex){
      s+=hd(c,0,'hc-h','Estimated annual property tax')+lk(go,'<b class="num">$0</b><span>wholly exempt</span>','hc-big')+
        '<p class="hc-lim">The '+o.y+' roll lists this parcel in its wholly exempt section: no city, county or school taxable value, so every published rate comes to $0 on it.</p>';
    } else if(!x && o.av){
      s+=hd(c,0,'hc-h','Estimated annual property tax')+'<p class="hc-lim">The rates didn&rsquo;t load, so nothing is priced here.</p>';
    } else {
      s+=hd(c,0,'hc-h','Estimated city property tax')+lk(go,'<b class="num">$0</b><span>no city taxable value</span>','hc-big')+
        '<p class="hc-lim">The '+o.y+' roll lists no city taxable value here, so the city&rsquo;s rate comes to $0 on it. The school district and the county tax on values of their own, not read here.</p>';
    }
    return s+'</div>';
  }
  /* the person: who it is and how that is known. No district is ever guessed: a parcel the State's map does not place says why */
  function legPart(o,c,opt){
    var d=o.dist, L=o.leg, s='';
    if(opt.who!==false){ s+=hd(c,0,'hc-h','Your county legislator');
      if(L) s+=lk('legislators/'+L.s+'.html',hx(L.n),'hc-name')+
        '<p class="hc-who">'+lk(c.findHref,'District '+d.d)+(L.p?' &middot; '+hx(L.p):'')+' &middot; '+
        (L.no ? lk('legislators/'+L.s+'.html#no-votes',L.no.toLocaleString('en-US')+' no vote'+(L.no===1?'':'s')) : 'no no votes')+' since '+L.y0+'</p>';
      else if(d && d.d) s+=lk(c.findHref,'District '+d.d,'hc-name')+'<p class="hc-who">'+(d.ro0?'The legislators&rsquo; list didn&rsquo;t load.':'')+' '+lk(c.findHref,'Who it is')+'</p>';
      else if(d) s+='<p class="hc-name hc-none">No district shown</p><p class="hc-who">'+(d.why==='sub'
        ? 'The roll assesses this apart from a land parcel (a utility line, a billboard, a tower), so the State&rsquo;s parcel map does not draw it.'
        : 'This parcel is newer than the State&rsquo;s parcel map, so no district is guessed.')+' '+lk(c.boe,'Board of Elections lookup')+'</p>';
      else s+='<p class="hc-name hc-none">Not read here</p><p class="hc-who">The district file didn&rsquo;t load. '+lk(c.findHref,'The legislators page finds it by address')+'</p>';
    }
    if(L && d && d.near!=null) s+='<p class="hc-near"><b>On a district line.</b> The State&rsquo;s point for this parcel is within '+(c.nearM||10)+' metres of '+(d.near?'District '+d.near:'another district')+
      ', so confirm it with the '+lk(c.boe,'Board of Elections lookup')+'.</p>';
    if(L) s+='<div class="hc-vs" data-hc-votes></div>';
    s+='<p class="hc-links">'+(L?'<a'+(c.recordCls?' class="'+c.recordCls+'"':'')+' data-slug="'+hx(L.s)+'" href="'+hx(c.recordHref(L.s))+'">Their record</a>'+lk('legislators/'+L.s+'.html','Their page'):'')+lk(c.allHref||'decisions.html','Every resolution')+'</p>';
    return '<div class="hc-sec hc-leg">'+s+'</div>';
  }
  /* opt: {tax:1, leg:1, who:false}; a page that already answers one half asks for the other */
  function html(o,c,opt){
    var parts=[]; if(opt.tax) parts.push(taxPart(o,c)); if(opt.leg) parts.push(legPart(o,c,opt));
    return parts.join('');
  }
  /* r10 W-03: what the record establishes, in words and a shape (the record pages' roll-call marks: Aye plain, No a heavy left rule and bold,
     Absent dashed), never a colour; a member with no entry was not seated for that resolution */
  var WORD={A:'Aye',N:'No',X:'Absent','?':'Not established from this record'}, CL={A:'a',N:'n',X:'x','?':'q'};
  function pick(o,V){
    var k=o.leg.k, rows=[];
    V.rows.forEach(function(r){ var m=r.v[k]||(r.u?'?':''); if(m) rows.push({i:r.i,d:r.d,t:r.t,ay:r.ay,no:r.no,ab:r.ab,o:r.o,m:m,w:(m==='N'&&r.wo)?1:0}); });
    return {to:V.to, months:V.months, res:V.res, nv:V.noVote, rows:rows};
  }
  function n(x,w){ return x+' '+w+(x===1?'':(w==='no'?'es':'s')); }
  function voteRow(r,L){
    return '<li>'+lk('r/'+encodeURIComponent(r.i)+'.html','<span class="hc-vt"><span class="hc-vn">'+hx(r.t)+'</span><span class="hc-vm"><span class="num">'+r.d+'</span> &middot; '+
      n(r.ay,'aye')+', '+n(r.no,'no')+(r.ab?', '+r.ab+' absent':'')+(r.o?' &middot; '+hx(r.o):'')+'</span></span>'+
      '<span class="hc-m hc-m-'+CL[r.m]+'"><span class="pl-vh">'+hx(L.n)+': </span>'+WORD[r.m]+(r.w?', worked out':'')+'</span>')+'</li>';
  }
  function votesHTML(o,c){
    var S=o.vs, L=o.leg, l=(c.hl||3)+1, h='<h'+l+' class="hc-vh">Recent split votes</h'+l+'>';
    var yrs=S.months===12?'12 months':(S.months+' months');
    if(!S.rows.length) return h+'<p class="hc-vsub">No resolution drew a no in the '+yrs+' to '+S.to+' while '+hx(L.n)+' held the seat. Unanimous votes are on their record.</p>';
    return h+'<p class="hc-vsub">Every resolution with at least one no, in the '+yrs+' to '+S.to+'.</p><ol class="hc-vl">'+S.rows.map(function(r){ return voteRow(r,L); }).join('')+'</ol>'+
      (c.few && S.rows.length>2 ? '<button type="button" class="hc-allv" data-hc-allv>All '+S.rows.length+' split votes</button>' : '')+
      (S.nv?'<p class="hc-vnote">'+S.nv+' of the '+S.res.toLocaleString('en-US')+' resolutions in those months have no vote in the minutes read here, so a split among them would not show.</p>':'');
  }
  var got=null;
  function file(u){ if(!got) got=fetch(u).then(function(r){ if(!r.ok) throw new Error(u); return r.json(); }).catch(function(e){ got=null; throw e; }); return got; }
  /* the votes arrive when an address is answered (the file is small and nothing else loads it); done(o) lets the page remember them */
  function mount(root,o,c,done){
    var el=root.querySelector('[data-hc-votes]'); if(!el||!o.leg) return;
    /* the opened list survives a trip to a record and back (a flag for this tab, never the address) */
    if(c.few){ var all=false; try{ all=sessionStorage.getItem('pl-hc-all')==='1'; }catch(e){} el.classList.toggle('hc-few',!all);
      el.onclick=function(e){ if(!e.target.closest('[data-hc-allv]')) return; el.classList.remove('hc-few'); try{ sessionStorage.setItem('pl-hc-all','1'); }catch(x){}
        var b=el.querySelectorAll('.hc-vl a')[2]; if(b) b.focus(); }; }
    if(o.vs){ el.innerHTML=votesHTML(o,c); return; }
    el.innerHTML='<p class="hc-vsub hc-vload" role="status">Loading recent split votes&hellip;</p>';
    function go(){ return file(c.cardUrl).then(function(V){ o.vs=pick(o,V); if(el.isConnected){ el.innerHTML=votesHTML(o,c); } if(done) done(o); }); }
    go().catch(function(){ if(!el.isConnected) return;
      el.innerHTML=''; if(window.PL&&PL.dataFail) PL.dataFail(el,function(){ el.innerHTML=''; return go(); });
      else el.innerHTML='<p class="hc-vsub">Recent split votes didn&rsquo;t load: the connection may have dropped.</p>'; });
  }
  /* a card being worked out holds the answered card's place: the real layout, unseen and out of the tab order (r7 R-10) */
  function pending(c,opt){
    var f={a:'',av:100000,mv:300000,y:2026,tax:{t:'$0,000',s:'$0,000',m:'$0,000',c:'$0,000'},dist:{d:0},leg:{n:'A name',p:'Party',s:'x',k:'x',no:10,y0:2015},
      vs:{to:'',months:12,res:0,nv:0,rows:[1,2,3,4].map(function(){ return {i:'x',d:'',t:'A resolution',ay:9,no:4,ab:2,o:'',m:'A'}; })}};
    var h=html(f,c,opt); return h.replace('<div class="hc-vs" data-hc-votes></div>','<div class="hc-vs">'+votesHTML(f,c)+'</div>');
  }
  return {answer:answer, html:html, mount:mount, pending:pending, file:file, cls:cls, m0:m0, hx:hx, slug:slug,
    prompt:prompt, rowLabel:rowLabel, parcelKey:parcelKey, parcelIndex:parcelIndex, rememberRow:rememberRow, savedIndex:savedIndex};
})();

var FIND=(function(){
  var box=$('afind'), F=JSON.parse($('find-data').textContent), inp=$('addr-leg'), list=$('addrL-leg'), res=$('fres'), how=$('findHow'),
      R=null, T=null, DT=null, hits=[], act=-1, loading=false, moved=false, pend=null, pendA='', me={i:null,a:null,restore:function(i,a){ pend=[i,a]; load(); }};
  /* r5 W-01: 'your home' - an address picked here, on the tax estimate or on the front page is kept on this device only (localStorage:
     never sent, never in an address), so this finder answers for it on arrival; 'Forget this address' removes it */
  function homeGet(){try{return localStorage.getItem('pl-home')||''}catch(e){return ''}}function homeSet(a){try{localStorage.setItem('pl-home',String(a).slice(0,120))}catch(e){}}function homeForget(){try{localStorage.removeItem('pl-home');localStorage.removeItem('pl-home-x')}catch(e){}}function homeNote(k,v){try{var a=localStorage.getItem('pl-home')||'';if(!a)return;var x=JSON.parse(localStorage.getItem('pl-home-x')||'{}');if(x.a!==a)x={a:a};x[k]=v;localStorage.setItem('pl-home-x',JSON.stringify(x))}catch(e){}}
  var B36='0123456789abcdefghijklmnopqrstuvwxyz';
  /* matching: every typed word must start a word of the address, as typed or in its long form ('e' or 'eas' finds East,
     'st' finds St, '16th' finds Sixteenth) - so a half-typed word never loses the match */
  var LONG={e:'east',w:'west',n:'north',s:'south',st:'street',ave:'avenue',av:'avenue',rd:'road',dr:'drive',pl:'place',ct:'court',
    ln:'lane',blvd:'boulevard',pkwy:'parkway',terr:'terrace',ter:'terrace',cir:'circle',hwy:'highway',sq:'square',
    '1st':'first','2nd':'second','3rd':'third','4th':'fourth','5th':'fifth','6th':'sixth','7th':'seventh','8th':'eighth','9th':'ninth',
    '10th':'tenth','11th':'eleventh','12th':'twelfth','13th':'thirteenth','14th':'fourteenth','15th':'fifteenth','16th':'sixteenth',
    '17th':'seventeenth','18th':'eighteenth','19th':'nineteenth','20th':'twentieth'};
  function words(s){return String(s).toLowerCase().replace(/[,#]|\.(?=\s|$)/g,' ').split(/\s+/).filter(Boolean)}
  function addrToks(s){var w=words(s);return w.concat(w.map(function(x){return LONG[x]}).filter(Boolean))}
  /* PL-12 (UX audit 2026-10-31): the roll's property class in plain words, the state's own categories by code */
  function clsOf(c){ c=+c||0; if(c===210||c===215) return 'one-family home'; if(c===220) return 'two-family home'; if(c===230) return 'three-family home'; if(c===260) return 'seasonal home'; if(c===270) return 'mobile home'; if(c===280||c===281) return 'multi-family home'; if(c===283) return 'home with a business'; if(c>=200&&c<300) return 'residential'; if(c>=300&&c<400) return 'vacant land'; if(c===411) return 'apartments'; if(c>=400&&c<500) return 'commercial'; if(c>=500&&c<600) return 'recreation'; if(c>=600&&c<700) return 'community service'; if(c>=700&&c<800) return 'industrial'; if(c>=800&&c<900) return 'utility'; if(c>=900) return 'public land'; if(c>=100&&c<200) return 'farm'; return ''; }
  function starts(t,w){var l=LONG[w];return t.some(function(x){return x.indexOf(w)===0||(l&&x.indexOf(l)===0)})}
  function hx(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
  function fmt(n){return '$'+Math.round(n).toLocaleString('en-US')}
  /* a street name is a word of three letters or more, or an ordinal ('16th'): a house number alone is not an address (PL-19) */
  function named(w){return /[a-z]{3,}/.test(w)||/^\d+(st|nd|rd|th)$/.test(w)}
  /* r8 F-10: a file that fails - or that hangs - says so under the box within 5 s (the shared message, Try again fetches both again);
     a late arrival still answers, and takes the message away */
  var slow=null;
  function failNow(){ close(); res.hidden=false; how.hidden=false; failIn(res,function(){ res.hidden=true; res.innerHTML=''; loading=false; load(); }); }
  function load(){
    if(DT||loading) return; loading=true;
    function get(u){ return fetch(u).then(function(r){ if(!r.ok) throw 0; return r.json(); }); }
    clearTimeout(slow); slow=setTimeout(function(){ if(!DT&&loading) failNow(); },4500);
    Promise.all([get(F.roll),get(F.table)]).then(function(a){
      if(a[1].year!==a[0].year||a[1].parcels!==a[0].a.length) throw 0;      /* the table is this roll's own, or the box says nothing */
      clearTimeout(slow); if(res.querySelector('.pl-fail,.lz-msg')){ res.innerHTML=''; res.hidden=true; }
      R=a[0]; DT=a[1]; T=R.a.map(addrToks); loading=false;
      if(pend){ var p=pend; pend=null; if(R.a[p[0]]===p[1]) show(p[0],false); }
      else if(pendA){ var k=PLHC.savedIndex(R,pendA); if(k>=0) show(k,false);
        else if(R.a.indexOf(pendA)>=0){ inp.value=pendA; search(); } pendA=''; }
      else if(inp.value&&document.activeElement===inp) search();
    }).catch(function(){ clearTimeout(slow); loading=false; failNow(); });
  }
  function close(){list.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');act=-1}
  function mark(i){act=i;[].forEach.call(list.children,function(li,j){li.setAttribute('aria-selected',j===i?'true':'false')});
    if(i>=0){inp.setAttribute('aria-activedescendant','addrO-leg-'+i);list.children[i].scrollIntoView({block:'nearest'})}
    else inp.removeAttribute('aria-activedescendant')}
  function search(){
    var q=words(inp.value),html;hits=[];
    if(me.i!=null&&inp.value!==R.a[me.i]){ me.i=null; me.a=null; res.hidden=true; how.hidden=false; slotClear(); }     /* a new address: the old answer goes, all of it */
    if(!q.length||(q.length===1&&q[0].length<2)){close();return}
    if(!DT)load();
    if(!q.some(named))html='<li class="none" role="option" aria-disabled="true">'+hx(F.hint)+'</li>';
    else{
      if(!DT){close();return}                  /* the files are on their way: no stale hint meanwhile; load() re-runs this */
      var num=/^\d+$/.test(q[0])?+q[0]:null,rest=q.slice(1);
      if(num!==null&&rest.length&&rest.some(named)){
        /* PL-12 (UX audit 2026-10-31): a house number and a street list that street's addresses, the typed number first and then the NEAREST numbers - never 1000-1099 ahead of 98 and 102 because they start with the same digits */
        for(var i=0;i<T.length;i++){var t=T[i];if(rest.every(function(w){return starts(t,w)}))hits.push(i)}
        hits.sort(function(a,b){var na=parseFloat(R.a[a]),nb=parseFloat(R.a[b]);return (isNaN(na)?1e9:Math.abs(na-num))-(isNaN(nb)?1e9:Math.abs(nb-num))||a-b});
      }else{
        for(var i=0;i<T.length&&hits.length<60;i++){
          var t=T[i];
          if(q.every(function(w){return starts(t,w)}))hits.push(i);
        }
        if(/^\d/.test(q[0]))hits.sort(function(a,b){return (T[a][0]===q[0]?0:1)-(T[b][0]===q[0]?0:1)||a-b});
        else hits.sort(function(a,b){return (/^\d/.test(R.a[a])?0:1)-(/^\d/.test(R.a[b])?0:1)||a-b});   /* homes before lots (PL-20) */
      }
      hits=hits.slice(0,8);
      html=hits.length?hits.map(function(i,j){return '<li role="option" id="addrO-leg-'+j+'" aria-selected="false"><b>'+
        hx(R.a[i])+'</b><span>'+[R.c&&clsOf(R.c[i])||'',/^\d/.test(R.a[i])?'':'no house number',
          PLHC.rowLabel(R,i)?'city taxable value '+fmt(R.v[i])+PLHC.rowLabel(R,i):''].filter(Boolean).join(' \u00b7 ')+'</span></li>'}).join('')
        :'<li class="none" role="option" aria-disabled="true">No address on the '+R.year+' roll matches. Try the house number and street name only; an apartment may be listed under its building&rsquo;s number.</li>';
    }
    var exact=!PLHC.prompt(q,hits,T);
    list.innerHTML=html;list.hidden=false;inp.setAttribute('aria-expanded','true');mark(exact?0:-1);moved=false;
  }
  function show(i,picked){
    me.i=i; me.a=R.a[i]; inp.value=R.a[i]; homeSet(R.a[i]); PLHC.rememberRow(R,i);
    var c=DT.r.substr(2*i,2), h='<p class="fr-k">'+hx(R.a[i])+'</p>';
    if(c==='--'){
      h+='<p class="fr-d">No district shown</p><p class="fr-how">'+(DT.why.sub.indexOf(i)>=0?F.sub:F['new'])+'</p>';
      homeNote('leg',null);
    }else{
      var b=DT.blocks[B36.indexOf(c.charAt(0))*36+B36.indexOf(c.charAt(1))], m=F.m[b[2]], o=DT.near[i];
      homeNote('leg',{d:b[2],n:m.n,s:m.s});      /* r6 W-01: the front shows it */
      h+='<p class="fr-d">District '+b[2]+'</p><p class="fr-n"><b>'+hx(m.n)+'</b><span>'+hx(m.p)+'</span></p>'+
        '<p class="fr-a"><a class="pl-btn pri frec" href="#m-'+m.s+'" data-slug="'+m.s+'">Open their record</a></p>'+
        (o!=null?'<p class="fr-w">'+F.near.replace('{m}',F.near_m).replace('{o}',o?'District '+o:'another district')+'</p>':'')+
        '<p class="fr-how">'+F.how.replace('{t}',b[0]).replace('{b}',b[1]).replace('{p}',b[3]).replace('{d}',b[2])+'</p>';
    }
    h+='<p class="fr-also">For this address: <a href="index.html#taxes">your tax estimate</a>'+
      ' &middot; <button type="button" class="also-x">Forget this address</button></p>';
    res.innerHTML=h; res.hidden=false; how.hidden=true;      /* the answer carries its own 'how this is known', block by block */
    slotShow(i);
    /* on a phone the keyboard covers the answer: put it away and bring the answer into view */
    /* r3 PL-14: focus moves TO the answer (it also puts the keyboard away) - never back to the page's top, as a blur did */
    if(picked&&phoneMQ.matches){ res.setAttribute('tabindex','-1'); try{ res.focus({preventScroll:true}); }catch(e){ res.focus(); }
      res.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); }
  }
  function pick(j){ var i=hits[j]; if(i==null) return; close(); show(i,true); }
  /* r10 W-03: the 'Your home' card (src/home-card.js) for the address just answered: the estimate and the person's recent split votes; the answer
     above already names them. Its small file comes with the first answer; every figure leaves with the address */
  var slot=$('legHome'), CTX={findHref:'#find', taxHref:'taxes.html', boe:F.boe, nearM:F.near_m, cardUrl:F.card, hl:4, few:1, compact:1, recordCls:'frec', recordHref:function(s){ return '#m-'+s; },
    who:function(d){ var m=F.m[d]; return m ? {n:m.n, p:m.p, s:m.s, k:m.k, no:m.no, y0:m.y0} : null; }};
  function slotClear(){ slot.hidden=true; slot.innerHTML=''; }
  function slotShow(i){
    var a=R.a[i]; slotClear();
    PLHC.file(F.card).then(function(V){ if(me.i!==i) return;
      CTX.tax=V.tax; CTX.pct=V.pct; CTX.key=''; var o=PLHC.answer(i,R,DT,CTX);
      slot.innerHTML='<h3 class="hc-slot-h">For '+hx(a)+'</h3><div class="hc-ans">'+PLHC.html(o,CTX,{tax:1,leg:1,who:false})+'</div>';
      slot.hidden=false; PLHC.mount(slot,o,CTX);
    }).catch(function(){ if(me.i!==i) return; slot.hidden=false; failIn(slot,function(){ slotShow(i); }); });
  }
  res.addEventListener('click',function(e){ var x=e.target.closest('.also-x'); if(!x) return; homeForget(); me.i=null; me.a=null; slotClear(); x.parentNode.textContent='Forgotten on this device.'; });
  (function(){ var hs=homeGet(); if(hs&&!inp.value){ pendA=hs; load(); } })();      /* r5 W-01: a home kept on this device is answered on arrival */
  inp.addEventListener('focus',load);
  inp.addEventListener('input',function(){ pendA=''; pend=null; if(res.querySelector('.findq')){ res.hidden=true; how.hidden=false; } search(); });
  inp.addEventListener('keydown',function(e){
    if(list.hidden&&e.key==='ArrowDown'){search();e.preventDefault();return}
    if(list.hidden)return;
    if(e.key==='ArrowDown'){if(moved||act!==0)mark(Math.min(act+1,hits.length-1));moved=true;e.preventDefault()}
    else if(e.key==='ArrowUp'){if(hits.length)mark(Math.max(act-1,0));e.preventDefault()}
    else if(e.key==='Enter'){if(act>=0){pick(act);e.preventDefault()}
      else if(R&&!list.hidden&&hits.length){e.preventDefault();
        slotClear();res.innerHTML='<p class="findq">'+hx(PLHC.prompt(words(inp.value),hits,T))+'</p>';res.hidden=false;how.hidden=true}}
    else if(e.key==='Escape'){close();e.preventDefault()}
  });
  list.addEventListener('mousedown',function(e){e.preventDefault()});
  list.addEventListener('click',function(e){var li=e.target.closest('li[id]');if(li)pick(+li.id.split('-').pop())});
  inp.addEventListener('blur',function(){setTimeout(close,120)});
  return me;
})();
/* exit and return (10-07): a Back or a reload re-opens what the reader had open - the member's sheet on a phone (re-using its
   history entry, so one Back still closes it), the open rows on a desk, the address they looked up; the runtime then puts the
   scroll back */
if(window.PL&&PL.ret){
  PL.ret.keep(function(){
    var s={open:[].map.call(document.querySelectorAll('.lbtn[aria-expanded="true"]'),function(b){ var c=b.closest('.lm'); return c&&c.id; }).filter(Boolean)};
    if(!SHEET.el.hidden&&SHEET.opener){ var c=SHEET.opener.closest('.lm'); s.m=c&&c.id; }
    if(FIND.i!=null) s.a=[FIND.i,FIND.a];
    return s;
  });
  (function(R){
    if(!R) return;
    if(R.a) FIND.restore(R.a[0],R.a[1]);
    if(R.m&&phoneMQ.matches){ var mc=$(R.m), mb=mc&&mc.querySelector('.lbtn'); if(mb) openSheet(mb); }
    else if(!phoneMQ.matches&&R.open) R.open.forEach(function(id){ var c=$(id), b=c&&c.querySelector('.lbtn'); if(b&&b.getAttribute('aria-expanded')!=='true') b.click(); });
  })(PL.ret.saved&&PL.ret.saved.s);
}
/* the earlier members are an ink-row fold: open on a desk, closed on a phone (until the reader touches it) */
(function(){
  var ds=[].slice.call(document.querySelectorAll('details[data-open-wide]'));
  function apply(){ ds.forEach(function(d){ if(!phoneMQ.matches) d.open=true; else if(!d.touched_) d.open=false; }); }
  ds.forEach(function(d){ d.addEventListener('toggle',function(){ if(phoneMQ.matches) d.touched_=true; }); });
  if(phoneMQ.addEventListener) phoneMQ.addEventListener('change',apply);
  apply();
})();
/* order within each roster; the default is the surname (the page is rendered that way, so no re-sort on load); any other
   choice has a URL (?sort=). The value at the right of every row is the thing the order is about. */
(function(){
  var row=$('sortRow'), sub=$('sortsub');
  var LABEL={no:'Ordered by no votes cast, most first',
             rate:'Ordered by no votes per 100 votes, highest first',
             att:'Ordered by attendance, lowest first',
             sp:'Ordered by resolutions sponsored, most first',
             dist:'In district order, 1 to 15',
             name:'In alphabetical order. The buttons re-order the list; tap a member for their record.'};
  var SHORT={name:'in alphabetical order', dist:'in district order'};
  var NOV=function(li){ var n=+li.getAttribute('data-no'); return '<b class="num">'+n+'</b><small>no vote'+(n===1?'':'s')+'</small>'; };
  var VAL={name:NOV, dist:NOV, no:NOV,
    att:function(li){ return '<b class="num">'+li.getAttribute('data-atts')+'%</b><small>attendance</small>'; },
    rate:function(li){ return '<b class="num">'+li.getAttribute('data-rates')+'</b><small>per 100 votes</small>'; },
    sp:function(li){ return '<b class="num">'+li.getAttribute('data-sp')+'</b><small>sponsored</small>'; }};
  function key(c,s){
    if(s==='name') return c.getAttribute('data-name').toLowerCase();
    if(s==='att') return +c.getAttribute('data-att');
    if(s==='dist') return (+c.getAttribute('data-dist'))*10000+(3000-(+c.getAttribute('data-y1')));     /* an earlier member of the same district: the more recent first */
    return -(+c.getAttribute('data-'+s));
  }
  function apply(s,write){
    [].forEach.call(document.querySelectorAll('.roster'),function(r){
      var cards=[].slice.call(r.querySelectorAll(':scope>.lm'));
      cards.sort(function(a,b){var ka=key(a,s),kb=key(b,s); if(ka<kb) return -1; if(ka>kb) return 1;
        return a.getAttribute('data-name')<b.getAttribute('data-name')?-1:1;});
      cards.forEach(function(c){ r.appendChild(c); var v=c.querySelector('.pl-row-v'); if(v) v.innerHTML=VAL[s](c); });
    });
    [].forEach.call(row.querySelectorAll('[data-sort]'),function(b){ var on=b.getAttribute('data-sort')===s; b.setAttribute('aria-pressed',String(on)); b.classList.toggle('on',on); });
    /* both rosters re-sort, so both subtitles say so (the first is aria-live) */
    sub.textContent=LABEL[s];
    [].forEach.call(document.querySelectorAll('[data-sortsub]'),function(e){e.textContent=SHORT[s]||(LABEL[s].charAt(0).toLowerCase()+LABEL[s].slice(1));});
    if(write){ try{var u=new URL(location.href); if(s==='name') u.searchParams.delete('sort'); else u.searchParams.set('sort',s); history.replaceState(history.state,'',u);}catch(e){} }
  }
  row.addEventListener('click',function(e){var b=e.target.closest('[data-sort]'); if(!b) return; apply(b.getAttribute('data-sort'),true);});
  var s0=''; try{s0=new URL(location.href).searchParams.get('sort')||'';}catch(e){}
  if(s0==='act') s0='sp';
  if(LABEL[s0]&&s0!=='name') apply(s0,false);
})();
/* find your legislator: a district number (or the address answer's 'Open their record') opens that member's record - the sheet on a
   phone; on a desk the row comes to the top and opens in place, lit for a moment - and focus goes back to it when the sheet closes */
document.addEventListener('click',function(e){
  var c=e.target.closest('.dchip,.frec'); if(!c) return;
  var li=$('m-'+c.getAttribute('data-slug')), b=li&&li.querySelector('.lbtn'); if(!b) return;
  e.preventDefault();     /* the link is the no-script path: it jumps to the row; with a script the row opens its record too */
  if(phoneMQ.matches){ openSheet(b,c); return; }
  if(b.getAttribute('aria-expanded')!=='true') b.click();
  li.scrollIntoView({behavior:(window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'),block:'start'});
  li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash'); setTimeout(function(){li.classList.remove('flash');},1700);
  b.focus({preventScroll:true});
});
/* the sources fold opens when a link (the footer's, a shared URL) points at it */
(function(){
  var d=$('sources'); if(!d) return;
  function show(){ d.open=true; }
  if(location.hash==='#sources') show();
  window.addEventListener('hashchange',function(){ if(location.hash==='#sources') show(); });
  document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[href="#sources"]'); if(a) show(); });
})();
/* a #m-<name> landing (a shared link, the search, a roll-call tile) lights that member's row and opens the record */
(function(){
  var h=location.hash; if(h.indexOf('#m-')!==0) return;
  var c=$(h.slice(1)); if(!c||!c.classList.contains('lm')) return;
  c.classList.add('flash'); setTimeout(function(){c.classList.remove('flash');},1700);
  /* r4 F-03: a shared record's address opens the record - the sheet on a phone, the row on a desk - its title in focus */
  var b=c.querySelector('.lbtn'); if(!b) return;
  /* (Back onto a sheet's own entry is the exit runtime's to re-open - it re-uses that entry - so only a fresh arrival opens it here) */
  if(phoneMQ.matches){ if(SHEET.el.hidden && !(history.state&&history.state.plLayer)) openSheet(b,null,true); }
  else if(b.getAttribute('aria-expanded')!=='true'){ b.click(); c.scrollIntoView({block:'start'}); b.focus({preventScroll:true}); }
})();
/* r7 W-06: Share shares the member's own page (its card names them): the phone's share sheet, else the link copied - a toast either way */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-mshare]'); if(!b) return;
  plShare(new URL('legislators/'+b.getAttribute('data-mshare')+'.html',location.href).href,b.getAttribute('data-mname')+' \u2014 county legislator');
});
