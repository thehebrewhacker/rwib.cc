/* Biology Study Lab: offline study app. No internet, no accounts, no AI needed.
   Content lives in data/chNN.js (window.BIO.ch) and data/test1.js (window.T).
   Progress is saved in this browser's localStorage. */
(function(){
"use strict";
var CH=((window.BIO&&window.BIO.ch)||[]).filter(Boolean).sort(function(a,b){return a.n-b.n});
var OLDT=window.T||[];
var app=document.getElementById("app");

/* ---------- helpers ---------- */
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]})}
function strip(t){return String(t||"").replace(/<[^>]+>/g,"")}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function pct(a,b){return b?Math.round(a/b*100):0}
function toTop(){try{window.scrollTo(0,0)}catch(e){}}
function toast(msg){var d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=msg;document.body.appendChild(d);setTimeout(function(){d.remove()},2200)}
function chap(i){return CH[i]}
function chLabel(i){return "Ch "+CH[i].n}

/* ---------- saved progress ---------- */
var KEY="bsl-v2";
var P=load();
function blank(){return {read:{},known:{},quiz:{},missed:{},sa:{},tests:{}}}
function load(){var p=null;try{p=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}var b=blank();if(!p||typeof p!=="object")return b;for(var k in b)if(!p[k]||typeof p[k]!=="object")p[k]=b[k];return p}
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}}

/* ---------- question banks ---------- */
// MC ref: {c:chapterIndex,i:index}; data in CH[c].mc[i] = [q,[opts],ans,why]
function mcRef(c,i){var m=CH[c].mc[i];return {c:c,i:i,id:c+":"+i,q:m[0],o:m[1],a:m[2],why:m[3]}}
function allMC(cs){var out=[];cs.forEach(function(c){CH[c].mc.forEach(function(_,i){out.push(mcRef(c,i))})});return out}
function totals(){var t={terms:0,mc:0,sa:0,cl:0,sec:0};CH.forEach(function(c){t.terms+=c.terms.length;t.mc+=c.mc.length;t.sa+=c.sa.length;t.cl+=c.clusters.reduce(function(n,g){return n+g.q.length},0);t.sec+=c.sections.length});t.old=OLDT.reduce(function(n,g){return n+g.q.length},0);t.q=t.mc+t.sa+t.cl+t.old;return t}

function chProgress(c){
  var x=CH[c],known=x.terms.filter(function(_,i){return P.known[c+":"+i]}).length,
      sa=x.sa.filter(function(_,i){return P.sa[c+":"+i]===1}).length,qb=P.quiz[c]||0;
  var parts=[P.read[c]?100:0,pct(known,x.terms.length),qb,pct(sa,x.sa.length)];
  return {known:known,sa:sa,quiz:qb,read:!!P.read[c],all:Math.round(parts.reduce(function(a,b){return a+b},0)/4)};
}

/* ---------- router ---------- */
function route(){
  var h=(location.hash||"#/").replace(/^#\/?/,"");var parts=h.split("?");var seg=parts[0].split("/").filter(Boolean);
  var qs={};(parts[1]||"").split("&").forEach(function(kv){if(kv){var p=kv.split("=");qs[p[0]]=decodeURIComponent(p[1]||"")}});
  var nav=seg[0]==="ch"||!seg[0]?"home":seg[0]==="test"?"tests":seg[0];
  $$(".nav a").forEach(function(a){if(a.dataset.nav===nav)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(!CH.length){app.innerHTML='<div class="card"><p>The chapter files did not load. Keep the <b>data</b> folder next to index.html and open index.html again.</p></div>';return}
  if(seg[0]==="ch"){var c=Math.max(0,Math.min(CH.length-1,(+seg[1]||1)-1));return chapterView(c,seg[2]||"lesson",qs)}
  if(seg[0]==="tests")return testsList();
  if(seg[0]==="test")return testView(seg[1]||"1");
  if(seg[0]==="review")return reviewView(seg[1]);
  if(seg[0]==="search")return searchView(qs.q||"");
  if(seg[0]==="settings")return settingsView();
  return homeView();
}
window.addEventListener("hashchange",function(){quiz=null;route();toTop()});

/* ---------- home ---------- */
function homeView(){
  var t=totals(),known=Object.keys(P.known).length,read=Object.keys(P.read).length,miss=Object.keys(P.missed).length;
  var qb=CH.map(function(_,i){return P.quiz[i]||0}),avg=Math.round(qb.reduce(function(a,b){return a+b},0)/CH.length);
  app.innerHTML='<h1 class="ptitle">Life Science: Biology</h1><p class="sub">All 11 chapters: full lessons, '+t.terms+' flashcards, '+t.q+' practice questions and 4 full practice tests. Works offline. Page 70 is in Chapter 3.</p>'
   +'<div class="stats"><div class="stat"><b>'+read+'/'+CH.length+'</b><span>lessons read</span></div><div class="stat"><b>'+known+'/'+t.terms+'</b><span>flashcards known</span></div><div class="stat"><b>'+avg+'%</b><span>average best quiz</span></div><div class="stat"><b>'+miss+'</b><span>missed questions to review</span></div></div>'
   +'<div class="grid">'+CH.map(function(c,i){var p=chProgress(i);return '<a class="chcard" href="#/ch/'+c.n+'/lesson"><span class="num">Chapter '+c.n+' · p. '+c.page+'</span><h3>'+esc(c.title)+'</h3><span class="meta">'+(p.read?"Read ✓":"Not read yet")+' · cards '+p.known+'/'+c.terms.length+' · quiz best '+p.quiz+'%</span><span class="meter" aria-label="'+p.all+'% done"><i style="width:'+p.all+'%"></i></span></a>'}).join("")+'</div>'
   +'<div class="card" style="margin-top:18px"><div class="row"><a class="btn main" href="#/tests">Take a practice test</a><a class="btn" href="#/review">Mixed review</a>'+(miss?'<a class="btn" href="#/review/missed">Redo '+miss+' missed</a>':'')+'<a class="btn" href="#/search">Search everything</a></div><p class="note">The practice questions were written for this app in Regents style. They are not real past Regents questions. Lessons are written fresh for the topics in each chapter, not copied from the book.</p></div>';
}

/* ---------- chapter ---------- */
var TABS=[["lesson","Lesson"],["cards","Flashcards"],["quiz","Quiz"],["written","Written answers"],["terms","Terms"]];
function chapterView(c,tab,qs){
  var x=chap(c);
  var head='<div class="crumbs"><a href="#/">Chapters</a> › Chapter '+x.n+'</div><h1 class="ptitle">Chapter '+x.n+': '+esc(x.title)+'</h1><p class="sub">Starts on page '+x.page+(x.n===3?" (page 70 is in this chapter)":"")+'</p>'
   +'<nav class="tabs" aria-label="Chapter sections">'+TABS.map(function(t){return '<a href="#/ch/'+x.n+'/'+t[0]+'"'+(t[0]===tab?' aria-current="page"':'')+'>'+t[1]+'</a>'}).join("")+'</nav><section class="card" id="view"></section>';
  app.innerHTML=head;var v=$("#view");
  if(tab==="cards")return cardsView(c,v);
  if(tab==="quiz")return quizSetup(c,v);
  if(tab==="written")return writtenView(c,v,0);
  if(tab==="terms")return termsView(c,v);
  lessonView(c,v,qs);
}
function lessonView(c,v,qs){
  var x=chap(c),nx=c+1<CH.length?CH[c+1]:null;
  v.innerHTML='<div class="gist"><b>The big picture</b>'+x.big.map(function(p){return '<p>'+p+'</p>'}).join("")+'</div>'
   +'<h2 style="font-size:20px">By the end you should be able to</h2><ul class="goals">'+x.goals.map(function(g){return '<li>'+g+'</li>'}).join("")+'</ul>'
   +'<div style="margin-top:20px">'+x.sections.map(function(s,i){return '<div class="sec" id="s'+i+'"><h3>'+s.h+'</h3>'+s.p.map(function(p){return '<p>'+p+'</p>'}).join("")
      +(s.fig?'<div class="fig">'+(/^<b>/.test(s.fig)?s.fig:'<b>Picture it.</b> '+String(s.fig).replace(/^Picture it[:.]\s*/i,""))+'</div>':"")
      +(s.ex?'<details class="ex"><summary>Worked example: '+s.ex.q+'</summary><p style="margin:8px 0 0">'+s.ex.a+'</p></details>':"")
      +(s.tip?'<div class="tip"><b>Remember:</b> '+s.tip+'</div>':"")+'</div>'}).join("")+'</div>'
   +'<h2 style="font-size:20px;margin:22px 0 10px">Common mistakes</h2><div class="mist">'+x.mistakes.map(function(m){return '<div><s>'+m[0]+'</s><br>'+m[1]+'</div>'}).join("")+'</div>'
   +'<div class="row" style="margin-top:22px"><button class="btn'+(P.read[c]?' on':'')+'" id="markread">'+(P.read[c]?'Read ✓':'Mark lesson as read')+'</button><a class="btn main" href="#/ch/'+x.n+'/cards">Flashcards</a><a class="btn" href="#/ch/'+x.n+'/quiz">Quiz</a>'+(nx?'<a class="btn" href="#/ch/'+nx.n+'/lesson">Next: Chapter '+nx.n+'</a>':'')+'</div>';
  $("#markread").onclick=function(){if(P.read[c])delete P.read[c];else P.read[c]=1;save();lessonView(c,v,{})};
  if(qs&&qs.s!=null){var el=document.getElementById("s"+qs.s);if(el)setTimeout(function(){el.scrollIntoView({block:"start"});el.style.outline="3px solid var(--coral)";el.style.borderRadius="10px";setTimeout(function(){el.style.outline=""},2500)},30)}
}

/* flashcards */
var fc=null;
function cardsView(c,v,keep){
  var x=chap(c);
  if(!keep||!fc||fc.c!==c){fc={c:c,only:false,order:x.terms.map(function(_,i){return i}),pos:0}}
  var deck=fc.order.filter(function(i){return !fc.only||!P.known[c+":"+i]});
  var known=x.terms.filter(function(_,i){return P.known[c+":"+i]}).length;
  if(!deck.length){v.innerHTML='<p class="score">'+known+'/'+x.terms.length+'</p><p>You know every card in this chapter. Nice work.</p><div class="row"><button class="btn main" id="fall">Study all cards again</button><a class="btn" href="#/ch/'+x.n+'/quiz">Take the quiz</a></div>';$("#fall").onclick=function(){fc.only=false;fc.pos=0;cardsView(c,v,1)};return}
  if(fc.pos>=deck.length)fc.pos=0;var i=deck[fc.pos],k=x.terms[i],isK=!!P.known[c+":"+i];
  v.innerHTML='<div class="pbar"><i style="width:'+pct(known,x.terms.length)+'%"></i></div>'
   +'<div class="flash" id="fl" role="button" tabindex="0" aria-label="Flashcard. Press to flip."><div class="inner"><div class="face front">'+k[0]+'</div><div class="face back">'+k[1]+'</div></div></div>'
   +'<div class="row"><button class="btn" id="fprev" aria-label="Previous card">‹ Back</button><button class="btn bad" id="flearn">Still learning</button><button class="btn good main" id="fknow">Got it ✓</button><button class="btn" id="fnext" aria-label="Next card">Next ›</button></div>'
   +'<div class="row" style="margin-top:10px"><button class="btn" id="fshuf">Shuffle</button><button class="btn'+(fc.only?' on':'')+'" id="fonly">Only cards I\'m still learning</button><span class="count">Card '+(fc.pos+1)+' of '+deck.length+(isK?' · known':'')+' · '+known+'/'+x.terms.length+' known</span></div>'
   +'<p class="note">Tap the card or press Space to flip. Arrow keys move between cards.</p>';
  var fl=$("#fl");fl.onclick=function(){fl.classList.toggle("on")};
  fl.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();fl.classList.toggle("on")}};
  function mv(d){fc.pos=(fc.pos+d+deck.length)%deck.length;cardsView(c,v,1)}
  $("#fprev").onclick=function(){mv(-1)};$("#fnext").onclick=function(){mv(1)};
  $("#fknow").onclick=function(){P.known[c+":"+i]=1;save();if(fc.only){cardsView(c,v,1)}else mv(1)};
  $("#flearn").onclick=function(){delete P.known[c+":"+i];save();mv(1)};
  $("#fshuf").onclick=function(){fc.order=shuffle(fc.order);fc.pos=0;cardsView(c,v,1)};
  $("#fonly").onclick=function(){fc.only=!fc.only;fc.pos=0;cardsView(c,v,1)};
}
document.addEventListener("keydown",function(e){var fl=$("#fl");if(!fl||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key===" "){if(/BUTTON|^A$/.test(e.target.tagName))return;e.preventDefault();fl.classList.toggle("on")}else if(e.key==="ArrowRight"){var b=$("#fnext");if(b)b.click()}else if(e.key==="ArrowLeft"){var p=$("#fprev");if(p)p.click()}});

/* quiz (shared by chapter quiz, mixed review and missed review) */
var quiz=null;
function quizSetup(c,v){
  var x=chap(c);
  v.innerHTML='<h2 style="font-size:20px">Chapter '+x.n+' quiz</h2><p>'+x.mc.length+' multiple-choice questions in this chapter, each with an explanation. Best score so far: <b>'+(P.quiz[c]||0)+'%</b>.</p>'
   +'<div class="row"><button class="btn main" data-n="10">10 questions</button><button class="btn" data-n="20">20 questions</button><button class="btn" data-n="999">All '+x.mc.length+'</button></div>';
  $$("button[data-n]",v).forEach(function(b){b.onclick=function(){startQuiz(shuffle(allMC([c])).slice(0,+b.dataset.n),{chapter:c,title:"Chapter "+x.n+" quiz"},v)}});
}
function startQuiz(list,opt,v){
  quiz={list:list.map(function(r){var o=shuffle(r.o.map(function(t,k){return {t:t,ok:k===r.a}}));return {r:r,o:o}}),i:0,right:0,opt:opt||{},v:v,done:false,wrong:[]};
  showQ();
}
function showQ(){
  var Q=quiz,v=Q.v;
  if(Q.i>=Q.list.length)return quizEnd();
  var it=Q.list[Q.i],r=it.r;Q.done=false;
  v.innerHTML='<div class="pbar"><i style="width:'+pct(Q.i,Q.list.length)+'%"></i></div>'
   +(Q.opt.mixed?'<div class="crumbs">From Chapter '+CH[r.c].n+': '+esc(CH[r.c].title)+'</div>':'')
   +'<div class="q">'+r.q+'</div><div class="opts">'+it.o.map(function(o,k){return '<button class="opt" data-k="'+k+'">'+String.fromCharCode(65+k)+'. '+o.t+'</button>'}).join("")+'</div><div id="fb"></div>'
   +'<div class="row"><span class="count">Question '+(Q.i+1)+' of '+Q.list.length+' · '+Q.right+' right</span></div>';
  $$(".opt",v).forEach(function(b){b.onclick=function(){answer(+b.dataset.k)}});
}
function answer(k){
  var Q=quiz;if(!Q||Q.done)return;Q.done=true;var it=Q.list[Q.i],ok=it.o[k].ok,v=Q.v;
  if(ok){Q.right++;if(Q.opt.missed)delete P.missed[it.r.id]}else{P.missed[it.r.id]=1;Q.wrong.push(it.r)}save();
  $$(".opt",v).forEach(function(b,j){b.disabled=true;if(it.o[j].ok)b.classList.add("right");if(j===k&&!ok)b.classList.add("wrong")});
  $("#fb").innerHTML='<div class="why"><b>'+(ok?"Right.":"Not quite.")+'</b> '+it.r.why+'</div><div class="row"><button class="btn main" id="nq">'+(Q.i+1<Q.list.length?"Next question":"See my score")+'</button></div>';
  $("#nq").focus();$("#nq").onclick=function(){Q.i++;showQ()};
}
document.addEventListener("keydown",function(e){if(!quiz||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;var n="1234abcd".indexOf(e.key.toLowerCase());if(n>=0&&!quiz.done&&$(".opt")){answer(n%4)}});
function quizEnd(){
  var Q=quiz,v=Q.v,n=Q.list.length,p=pct(Q.right,n);
  if(Q.opt.chapter!=null&&n>=10&&p>(P.quiz[Q.opt.chapter]||0)){P.quiz[Q.opt.chapter]=p;save()}
  v.innerHTML='<div class="score">'+Q.right+'/'+n+'</div><p><b>'+p+'%</b>. '+(p===100?"Perfect score.":p>=85?"Great work.":p>=65?"Good. Look over the ones you missed below.":"Go back over the lesson and flashcards, then try again.")+'</p>'
   +(Q.wrong.length?'<h3 style="margin:16px 0 6px">Questions to look at again</h3>'+Q.wrong.map(function(r){return '<div class="res"><div class="q" style="font-size:17px">'+r.q+'</div><p><b>Answer:</b> '+r.o[r.a]+'</p><p>'+r.why+'</p><a class="link" href="#/ch/'+CH[r.c].n+'/lesson">Chapter '+CH[r.c].n+' lesson</a></div>'}).join(""):"")
   +'<div class="row" style="margin-top:16px"><button class="btn main" id="again">Try another set</button></div><p class="note">Missed questions are saved under Review › Redo missed questions.</p>';
  $("#again").onclick=function(){if(Q.opt.chapter!=null)quizSetup(Q.opt.chapter,v);else route()};
}

/* written answers */
function writtenView(c,v,i){
  var x=chap(c),s=x.sa[i],st=P.sa[c+":"+i],got=x.sa.filter(function(_,j){return P.sa[c+":"+j]===1}).length;
  v.innerHTML='<div class="pbar"><i style="width:'+pct(got,x.sa.length)+'%"></i></div><p class="note" style="margin-top:0">Write your answer, then compare it with the model answer and check off the key ideas you included.</p>'
   +'<div class="q"><span class="qn">'+(i+1)+'</span>'+s[0]+'</div><textarea id="wa" placeholder="Write your answer in full sentences" aria-label="Your answer"></textarea>'
   +'<div class="row" style="margin-top:10px"><button class="btn main" id="show">Show the model answer</button>'+(st===1?'<span class="tag ok">You got this one</span>':st===0?'<span class="tag no">Still practicing</span>':'')+'</div><div id="mod"></div>'
   +'<div class="row" style="margin-top:16px"><button class="btn" id="wprev"'+(i?"":" disabled")+'>‹ Back</button><button class="btn" id="wnext"'+(i+1<x.sa.length?"":" disabled")+'>Next ›</button><span class="count">Question '+(i+1)+' of '+x.sa.length+' · '+got+' got it</span></div>';
  $("#show").onclick=function(){$("#show").disabled=true;
    $("#mod").innerHTML='<div class="model"><b>Model answer:</b> '+s[1]+'</div><b>Key ideas a grader looks for</b><ul class="keys">'+s[2].map(function(k,j){return '<li><label><input type="checkbox" data-j="'+j+'"> <span>'+k+'</span></label></li>'}).join("")+'</ul>'
     +'<div class="row"><button class="btn good" id="wgot">I got it</button><button class="btn bad" id="wnot">Not yet</button></div>';
    $("#wgot").onclick=function(){P.sa[c+":"+i]=1;save();toast("Saved");writtenView(c,v,Math.min(i+1,x.sa.length-1))};
    $("#wnot").onclick=function(){P.sa[c+":"+i]=0;save();toast("Saved. Try it again later.");writtenView(c,v,Math.min(i+1,x.sa.length-1))}};
  $("#wprev").onclick=function(){writtenView(c,v,i-1)};$("#wnext").onclick=function(){writtenView(c,v,i+1)};
}

/* terms */
function termsView(c,v){
  var x=chap(c);
  v.innerHTML='<input type="search" id="tf" placeholder="Filter the '+x.terms.length+' terms in this chapter" aria-label="Filter terms"><div id="tl"></div>';
  function draw(f){f=f.toLowerCase();var r=x.terms.filter(function(t){return !f||strip(t[0]+" "+t[1]).toLowerCase().indexOf(f)>=0});
    $("#tl").innerHTML=r.length?'<dl>'+r.map(function(t){return '<dt>'+t[0]+'</dt><dd>'+t[1]+'</dd>'}).join("")+'</dl>':'<p class="empty">No terms match that.</p>'}
  $("#tf").oninput=function(e){draw(e.target.value)};draw("");
}

/* ---------- review ---------- */
function reviewView(sub){
  var miss=Object.keys(P.missed).filter(function(id){var p=id.split(":");return CH[+p[0]]&&CH[+p[0]].mc[+p[1]]});
  app.innerHTML='<h1 class="ptitle">Review</h1><p class="sub">Mix questions from any chapters, or redo the ones you got wrong.</p><section class="card" id="view"></section>';
  var v=$("#view");
  if(sub==="missed"){if(!miss.length){v.innerHTML='<p>No missed questions right now. Questions you get wrong in any quiz show up here.</p><a class="btn main" href="#/review">Mixed review</a>';return}
    return startQuiz(shuffle(miss.map(function(id){var p=id.split(":");return mcRef(+p[0],+p[1])})).slice(0,25),{mixed:true,missed:true,title:"Missed questions"},v)}
  v.innerHTML='<h2 style="font-size:20px;margin-bottom:8px">Mixed review</h2><p>Pick chapters:</p><div class="row" id="chs">'+CH.map(function(c,i){return '<label class="pill" style="cursor:pointer;padding:8px 12px"><input type="checkbox" value="'+i+'" checked> Ch '+c.n+'</label>'}).join("")+'</div>'
   +'<div class="row" style="margin-top:12px"><button class="link" id="none">Clear all</button><button class="link" id="allc">Select all</button></div>'
   +'<div class="row" style="margin-top:12px"><label>Questions: <select id="nq2"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></label><button class="btn main" id="go">Start review</button></div>'
   +'<hr style="border:0;border-top:1px solid var(--line);margin:22px 0"><h2 style="font-size:20px;margin-bottom:8px">Redo missed questions</h2><p>'+(miss.length?'You have <b>'+miss.length+'</b> missed questions saved. Get one right here and it leaves the list.':'No missed questions right now.')+'</p>'+(miss.length?'<div class="row"><a class="btn" href="#/review/missed">Redo missed questions</a><button class="link" id="clrm">Clear the list</button></div>':'');
  $("#none").onclick=function(){$$("#chs input").forEach(function(b){b.checked=false})};
  $("#allc").onclick=function(){$$("#chs input").forEach(function(b){b.checked=true})};
  $("#go").onclick=function(){var cs=$$("#chs input").filter(function(b){return b.checked}).map(function(b){return +b.value});if(!cs.length)return toast("Pick at least one chapter");
    startQuiz(shuffle(allMC(cs)).slice(0,+$("#nq2").value),{mixed:true,title:"Mixed review"},v)};
  var cl=$("#clrm");if(cl)cl.onclick=function(){if(!cl.dataset.sure){cl.dataset.sure=1;cl.textContent="Tap again to clear";return}P.missed={};save();reviewView()};
}

/* ---------- practice tests ---------- */
function testDefs(){
  return [
    {id:"1",name:"Practice test 1",desc:"The original 11-cluster test, one cluster per chapter.",clusters:OLDT.map(function(g){return {t:g.t,s:g.s,ch:g.ch,q:g.q}})},
    {id:"2",name:"Practice test 2",desc:"11 new clusters, one per chapter.",clusters:CH.map(function(c,i){var g=c.clusters[0];return {t:g.t,s:g.s,ch:[i],q:g.q}})},
    {id:"3",name:"Practice test 3",desc:"11 more new clusters, one per chapter.",clusters:CH.map(function(c,i){var g=c.clusters[1];return {t:g.t,s:g.s,ch:[i],q:g.q}})},
    {id:"r",name:"Random exam",desc:"A fresh mix every time you start: 4 multiple choice and 1 written answer from each chapter.",random:true}
  ];
}
function randomClusters(pick){
  return pick.map(function(g){var c=g.c,x=CH[c];return {t:"Chapter "+x.n+": "+x.title,s:"",ch:[c],q:g.mc.map(function(i){var m=x.mc[i];return ["mc",m[0],m[1],m[2],m[3]]}).concat(g.sa.map(function(i){var s=x.sa[i];return ["cr",s[0],s[1],s[2]]}))}});
}
function newPick(){return CH.map(function(x,c){return {c:c,mc:shuffle(x.mc.map(function(_,i){return i})).slice(0,4),sa:shuffle(x.sa.map(function(_,i){return i})).slice(0,1)}})}
function getTest(id){
  var d=testDefs().filter(function(t){return t.id===id})[0];if(!d)return null;
  var st=P.tests[id];if(!st||typeof st.ans!=="object")st=P.tests[id]={ans:{},ci:-1,done:false,gr:{}};
  if(d.random){if(!st.pick)st.pick=newPick();d.clusters=randomClusters(st.pick)}
  var items=[];d.clusters.forEach(function(g,ci){g.q.forEach(function(q,j){items.push({ci:ci,j:j,q:q,id:ci+"-"+j})})});items.forEach(function(x,i){x.n=i+1});
  d.items=items;d.st=st;return d;
}
function tScore(d){var mc=0,cr=0,ungr=0,nmc=0;d.items.forEach(function(x){var a=d.st.ans[x.id];if(x.q[0]==="mc"){nmc++;if(a===x.q[3])mc++}else{var g=d.st.gr[x.id];if(g!=null)cr+=g;else if(a&&String(a).trim())ungr++}});return {mc:mc,cr:cr,ungr:ungr,tot:mc+cr,nmc:nmc,ncr:d.items.length-nmc}}
function testsList(){
  var ds=testDefs().map(function(t){return getTest(t.id)});save();
  app.innerHTML='<h1 class="ptitle">Practice tests</h1><p class="sub">Regents-style tests. Each cluster starts with a short story, experiment or data table, then asks questions about it, mostly multiple choice plus written answers. Every question is worth 1 credit.</p>'
   +'<div class="tlist">'+ds.map(function(d){var s=tScore(d),st=d.st,status=st.done?'Finished: <b>'+s.tot+'/'+d.items.length+'</b> ('+pct(s.tot,d.items.length)+'%)'+(s.ungr?', '+s.ungr+' written to grade':''):st.ci>=0?'In progress: cluster '+(st.ci+1)+' of '+d.clusters.length:'Not started';
     return '<div class="titem"><div><h3>'+d.name+'</h3><p>'+d.desc+' '+d.items.length+' questions ('+s.nmc+' multiple choice, '+s.ncr+' written).</p><p>'+status+'</p></div><a class="btn '+(st.ci<0&&!st.done?'main':'')+'" href="#/test/'+d.id+'">'+(st.done?'See results':st.ci>=0?'Keep going':'Start')+'</a></div>'}).join("")+'</div>'
   +'<p class="note">These questions were written for practice in the style of the exam. They are not real past Regents questions, and your score here is an estimate, not a scaled Regents score. The real exam gives you 3 hours.</p>';
}
function testView(id){
  var d=getTest(id);if(!d){location.hash="#/tests";return}save();
  app.innerHTML='<div class="crumbs"><a href="#/tests">Practice tests</a> › '+d.name+'</div><h1 class="ptitle">'+d.name+'</h1><p class="sub" id="tsub"></p><section class="card" id="view"></section>';
  var v=$("#view"),st=d.st;
  function rr(){testView(id);toTop()}
  if(st.done)return testResults(d,v,rr);
  if(st.ci<0){$("#tsub").textContent=d.clusters.length+" clusters · "+d.items.length+" questions · 1 credit each";
    v.innerHTML='<div class="gist"><b>How it works</b><p>Read each cluster\'s story or data first, then answer its questions. Your answers save as you go, so you can stop and come back. No hints during the test. When you finish you\'ll see your score, every right answer with an explanation, and you grade your written answers against a model answer.</p></div><div class="row"><button class="btn main" id="tstart">Start the test</button></div>';
    $("#tstart").onclick=function(){st.ci=0;save();rr()};return}
  var g=d.clusters[st.ci],items=d.items.filter(function(x){return x.ci===st.ci});
  function answered(){return d.items.filter(function(x){var a=st.ans[x.id];return x.q[0]==="mc"?a!=null:!!(a&&String(a).trim())}).length}
  $("#tsub").textContent="Cluster "+(st.ci+1)+" of "+d.clusters.length+": "+strip(g.t);
  v.innerHTML='<div class="pbar"><i style="width:'+pct(st.ci,d.clusters.length)+'%"></i></div>'+(g.s?'<div class="scen">'+g.s+'</div>':'<h2 style="font-size:19px;margin-bottom:14px">'+g.t+'</h2>')
   +items.map(function(x){var a=st.ans[x.id];return '<div class="tq" data-id="'+x.id+'"><div class="q"><span class="qn">'+x.n+'</span>'+x.q[1]+'</div>'+(x.q[0]==="mc"
     ?'<div class="opts">'+x.q[2].map(function(o,k){return '<button class="opt'+(a===k?' sel':'')+'" data-k="'+k+'" aria-pressed="'+(a===k)+'">('+(k+1)+') '+o+'</button>'}).join("")+'</div>'
     :'<textarea class="tcr" data-id="'+x.id+'" placeholder="Write your answer in full sentences" aria-label="Your answer to question '+x.n+'">'+esc(a||"")+'</textarea>')+'</div>'}).join("")
   +'<div class="row"><button class="btn" id="tprev"'+(st.ci?'':' disabled')+'>‹ Back</button><button class="btn main" id="tnext">'+(st.ci+1<d.clusters.length?'Next cluster ›':'Finish test')+'</button><span class="count" id="tcount">'+answered()+' of '+d.items.length+' answered</span></div>'
   +'<p class="note"><button class="link" id="treset">Start this test over</button></p>';
  $$(".opt",v).forEach(function(b){b.onclick=function(){var box=b.closest(".tq"),k=+b.dataset.k;st.ans[box.dataset.id]=k;save();$$(".opt",box).forEach(function(o){var on=+o.dataset.k===k;o.classList.toggle("sel",on);o.setAttribute("aria-pressed",on)});$("#tcount").textContent=answered()+" of "+d.items.length+" answered"}});
  $$(".tcr",v).forEach(function(t){t.oninput=function(){st.ans[t.dataset.id]=t.value;save();$("#tcount").textContent=answered()+" of "+d.items.length+" answered"}});
  $("#tprev").onclick=function(){st.ci--;save();rr()};
  $("#tnext").onclick=function(e){var b=e.currentTarget;if(st.ci+1<d.clusters.length){st.ci++;save();return rr()}
    var left=d.items.length-answered();if(left&&!b.dataset.sure){b.dataset.sure=1;b.textContent=left+" unanswered. Tap again to finish";return}
    st.done=true;save();rr()};
  $("#treset").onclick=function(e){var b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to erase your answers";return}delete P.tests[id];save();rr()};
}
function testResults(d,v,rr){
  var st=d.st,s=tScore(d),n=d.items.length;
  $("#tsub").textContent="Your results";
  function gotIt(x){var a=st.ans[x.id];return x.q[0]==="mc"?(a===x.q[3]?1:0):(st.gr[x.id]||0)}
  function detail(x){var a=st.ans[x.id],q=x.q;
    if(q[0]==="mc"){var ok=a===q[3];return '<div class="res"><div class="q"><span class="qn">'+x.n+'</span>'+q[1]+'<span class="tag '+(ok?'ok':'no')+'">'+(ok?'1 credit':'0 credit')+'</span></div><p>Your answer: '+(a!=null?'('+(a+1)+') '+q[2][a]:'<i>none</i>')+'</p>'+(ok?'':'<p><b>Correct answer:</b> ('+(q[3]+1)+') '+q[2][q[3]]+'</p>')+'<p>'+q[4]+'</p></div>'}
    var g=st.gr[x.id],has=!!(a&&String(a).trim());
    return '<div class="res" data-id="'+x.id+'"><div class="q"><span class="qn">'+x.n+'</span>'+q[1]+(!has?'<span class="tag no">0 credit</span>':g!=null?'<span class="tag '+(g?'ok':'no')+'">'+g+' credit</span>':'')+'</div><p><b>Your answer:</b> '+(has?esc(a):'<i>No answer</i>')+'</p><div class="model"><b>A full-credit answer:</b> '+q[2]+(q[3]&&q[3].length?'<br><b>Key ideas:</b> '+q[3].join("; "):'')+'</div>'
     +(has?'<div class="row"><button class="btn tcred'+(g===1?' on':'')+'" data-c="1">Give credit</button><button class="btn tcred'+(g===0?' on':'')+'" data-c="0">No credit</button>'+(g==null?'<span class="count">Not graded yet</span>':'')+'</div>':'')+'</div>'}
  v.innerHTML='<div class="score">'+s.tot+'/'+n+'</div><p><b>'+pct(s.tot,n)+'%</b>'+(s.ungr?' so far':'')+'. Multiple choice: '+s.mc+' of '+s.nmc+'. Written: '+s.cr+' of '+s.ncr+(s.ungr?', with <b>'+s.ungr+'</b> still to grade':'')+'.</p>'
   +(s.ungr?'<p>Grade your written answers below: compare each with the full-credit answer and key ideas, then tap Give credit or No credit.</p>':'')
   +'<p class="note">This is a practice estimate, not a scaled Regents score.</p>'
   +'<h3 style="margin:18px 0 6px">By cluster</h3><ul class="clist">'+d.clusters.map(function(g,ci){var xs=d.items.filter(function(x){return x.ci===ci}),got=xs.reduce(function(a,x){return a+gotIt(x)},0);return '<li><span>'+(ci+1)+'. '+strip(g.t)+'</span><b>'+got+'/'+xs.length+'</b><a class="link" href="#/ch/'+CH[g.ch[0]].n+'/lesson">Review Ch '+g.ch.map(function(c){return CH[c].n}).join(" and ")+'</a></li>'}).join("")+'</ul>'
   +'<h3 style="margin:18px 0 6px">Every question</h3>'+d.clusters.map(function(g,ci){return '<details class="box" data-ci="'+ci+'"'+(ci===0?' open':'')+'><summary>Cluster '+(ci+1)+': '+strip(g.t)+'</summary>'+(g.s?'<div class="scen" style="margin-top:10px">'+g.s+'</div>':'')+d.items.filter(function(x){return x.ci===ci}).map(detail).join("")+'</details>'}).join("")
   +'<div class="row" style="margin-top:20px"><button class="btn main" id="tretake">'+(d.random?'New random exam':'Retake this test')+'</button><a class="btn" href="#/tests">All tests</a></div>';
  $$(".tcred",v).forEach(function(b){b.onclick=function(){var id=b.closest(".res").dataset.id,open=$$("details.box",v).filter(function(x){return x.open}).map(function(x){return x.dataset.ci}),y=window.scrollY;st.gr[id]=+b.dataset.c;save();testResults(d,v,rr);$$("details.box",v).forEach(function(x){x.open=open.indexOf(x.dataset.ci)>=0});try{window.scrollTo(0,y)}catch(e){}}});
  $("#tretake").onclick=function(e){var b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to clear this attempt";return}delete P.tests[d.id];save();rr()};
}

/* ---------- search (works offline; replaces the old Ask Claude helper) ---------- */
var IDX=null;
function buildIndex(){IDX=[];CH.forEach(function(c,ci){
  c.terms.forEach(function(t){IDX.push({k:"Term",ci:ci,h:strip(t[0]),b:strip(t[1]),href:"#/ch/"+c.n+"/terms",w:3})});
  c.sections.forEach(function(s,si){IDX.push({k:"Lesson",ci:ci,h:strip(s.h),b:strip(s.p.join(" ")+" "+(s.fig||"")+" "+(s.tip||"")+(s.ex?" "+s.ex.q+" "+s.ex.a:"")),href:"#/ch/"+c.n+"/lesson?s="+si,w:2})});
  c.mistakes.forEach(function(m){IDX.push({k:"Common mistake",ci:ci,h:strip(m[0]),b:strip(m[1]),href:"#/ch/"+c.n+"/lesson",w:1})});
  c.mc.forEach(function(m){IDX.push({k:"Question",ci:ci,h:strip(m[0]),b:"Answer: "+strip(m[1][m[2]])+". "+strip(m[3]),href:"#/ch/"+c.n+"/quiz",w:1})});
})}
function searchView(q){
  if(!IDX)buildIndex();
  app.innerHTML='<h1 class="ptitle">Search everything</h1><p class="sub">Look up any word or idea across all 11 chapters: terms, lessons, common mistakes and question explanations.</p><section class="card"><input type="search" id="sq" placeholder="Try osmosis, ATP, carrying capacity, Punnett" aria-label="Search" value="'+esc(q)+'"><div id="sr" aria-live="polite"></div></section>';
  var inp=$("#sq");inp.focus();
  function run(){var f=inp.value.trim().toLowerCase(),words=f.split(/\s+/).filter(Boolean);
    try{history.replaceState(null,"","#/search"+(f?"?q="+encodeURIComponent(inp.value.trim()):""))}catch(e){}
    if(f.length<2){$("#sr").innerHTML='<p class="empty">Type at least 2 letters.</p>';return}
    var hits=IDX.map(function(x){var hl=x.h.toLowerCase(),bl=x.b.toLowerCase(),sc=0;for(var i=0;i<words.length;i++){var w=words[i],inH=hl.indexOf(w)>=0,inB=bl.indexOf(w)>=0;if(!inH&&!inB)return null;sc+=(inH?4:0)+(inB?1:0)}if(hl===f)sc+=20;return {x:x,s:sc*x.w}}).filter(Boolean).sort(function(a,b){return b.s-a.s}).slice(0,60);
    var re=new RegExp("("+words.map(function(w){return w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}).join("|")+")","gi");
    function mark(t){return esc(t).replace(re,"<mark>$1</mark>")}
    function snip(t){var lo=t.toLowerCase(),i=lo.indexOf(words[0]);if(t.length<=220)return t;var s=Math.max(0,i-80);return (s?"…":"")+t.slice(s,s+220)+"…"}
    $("#sr").innerHTML=hits.length?'<p class="note" style="margin-top:0">'+hits.length+(hits.length===60?"+":"")+' results</p>'+hits.map(function(h){var x=h.x;return '<div class="hit"><h4><span class="pill">'+x.k+' · Ch '+CH[x.ci].n+'</span> <a href="'+x.href+'">'+mark(x.h)+'</a></h4><p>'+mark(snip(x.b))+'</p></div>'}).join(""):'<p class="empty">Nothing matches that. Try a shorter word or a different spelling.</p>'}
  var tm;inp.oninput=function(){clearTimeout(tm);tm=setTimeout(run,120)};run();
}

/* ---------- settings ---------- */
function settingsView(){
  var th="auto";try{th=localStorage.getItem("bsl-theme")||"auto"}catch(e){}
  var t=totals();
  app.innerHTML='<h1 class="ptitle">Settings</h1><p class="sub">Your progress is saved only in this browser on this device.</p>'
   +'<section class="card"><h2 style="font-size:20px;margin-bottom:10px">Theme</h2><div class="row">'+["auto","light","dark"].map(function(m){return '<button class="btn'+(th===m?' on':'')+'" data-th="'+m+'">'+(m==="auto"?"Match my device":m[0].toUpperCase()+m.slice(1))+'</button>'}).join("")+'</div></section>'
   +'<section class="card"><h2 style="font-size:20px;margin-bottom:10px">Move your progress</h2><p>Save a progress file, then open it on another device or browser to keep going there.</p><div class="row"><button class="btn" id="exp">Save progress file</button><label class="btn" style="cursor:pointer">Load progress file<input type="file" id="imp" accept=".json,application/json" hidden></label></div></section>'
   +'<section class="card"><h2 style="font-size:20px;margin-bottom:10px">Start over</h2><p>Erase all lessons read, flashcards known, quiz scores, missed questions and tests.</p><button class="btn bad" id="wipe">Erase my progress</button></section>'
   +'<section class="card"><h2 style="font-size:20px;margin-bottom:10px">About</h2><p>Biology Study Lab covers the 11 chapters of <i>Life Science: Biology</i> (2nd edition): '+t.sec+' lesson sections, '+t.terms+' flashcards, '+t.mc+' quiz questions, '+t.sa+' written-answer questions and 4 practice tests ('+(t.cl+t.old)+' test questions plus a random exam). It runs completely offline. Nothing is sent anywhere.</p><p>The practice questions were written for this app in Regents style. They are not real past Regents questions. Lessons are written fresh for each chapter\'s topics, not copied from the book.</p></section>';
  $$("[data-th]").forEach(function(b){b.onclick=function(){var m=b.dataset.th;try{if(m==="auto")localStorage.removeItem("bsl-theme");else localStorage.setItem("bsl-theme",m)}catch(e){}if(m==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",m);settingsView()}});
  $("#exp").onclick=function(){try{var blob=new Blob([JSON.stringify({app:"biology-study-lab",v:2,saved:new Date().toISOString(),progress:P},null,1)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="biology-study-lab-progress.json";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}catch(e){toast("Couldn't save the file here")}};
  $("#imp").onchange=function(e){var f=e.target.files&&e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d||d.app!=="biology-study-lab"||!d.progress)throw 0;P=d.progress;var b=blank();for(var k in b)if(!P[k]||typeof P[k]!=="object")P[k]=b[k];save();toast("Progress loaded")}catch(x){toast("That isn't a Biology Study Lab progress file")}};r.readAsText(f)};
  $("#wipe").onclick=function(e){var b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to erase everything";return}P=blank();save();toast("Progress erased");settingsView()};
}

/* ---------- install as an app (only when served over http/https; ignored when opened as a file) ---------- */
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){try{navigator.serviceWorker.register("sw.js").catch(function(){})}catch(e){}}

route();
})();
