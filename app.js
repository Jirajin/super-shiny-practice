(()=>{const {MIX,shares,plan,createSets}=(()=>{/** What a student gets when they choose a level: mostly that level, never only that level. */
                                                         
const LEVELS = ["easy", "medium", "hard"]         ;
                                                 
                                               
/** Shares of easy, medium and hard, in percent. Change them here only. */
const MIX                                          = { easy: [60, 30, 10], medium: [20, 60, 20], hard: [20, 30, 50], mixed: [40, 40, 20] };

/** How many of each go into a set. Adds up to count, and from 5 questions up every level appears. */
function shares(level       , count        )        {
  const exact = MIX[level].map((p) => (p * count) / 100), n = exact.map(Math.floor);
  for (let left = count - n[0] - n[1] - n[2]; left > 0; left--) {
    const want = (i        ) => (n[i] === 0 && count >= 5 ? 10 : 0) + exact[i] - n[i] + MIX[level][i] / 1000;
    n[[0, 1, 2].sort((a, b) => want(b) - want(a))[0]]++;
  }
  return { easy: n[0], medium: n[1], hard: n[2] };
}

const NEXT                                   = { easy: ["medium", "hard"], medium: ["easy", "hard"], hard: ["medium", "easy"] };
/** The real numbers, given how many each level can supply. If one runs out, the closest level fills the gap. */
function plan(level       , count        , supply       )        {
  const want = shares(level, count), got = { easy: 0, medium: 0, hard: 0 };
  for (const d of LEVELS) got[d] = Math.min(want[d], supply[d]);
  for (const d of LEVELS) {
    let gap = want[d] - Math.min(want[d], supply[d]);
    for (const other of NEXT[d]) { const add = Math.min(gap, supply[other] - got[other]); if (add > 0) { got[other] += add; gap -= add; } }
  }
  return got;
}

const randomFrom=null;// Builds the set a student asks for: which paper, any topics, any level, any number of questions.


                                                                 

                                  
/** maths and english: leave out for none, "all", or a list. FBS uses BUP-style questions, BBA (BBA General) uses IBA-style ones. */
                                                                                                                                                  
                                                                                          
const MOST = 999;

                                                                                                                                                      
                                                                                                                         
                                                                                                                

function createSets(maths       , english         ) {
  function groups({ paper, maths: m, english: e, level, count }     ) {
    const source = paper === "FBS" ? "BUP" : "IBA", split = (f                           )        => ({ easy: f("easy"), medium: f("medium"), hard: f("hard") });
    const make = (subject                  , topic         )        => {
      const has = split((d) => (subject === "maths" ? maths.types.filter((t) => t.source === source && t.difficulty === d && (!topic || t.topic === topic)).length : english.size({ part: topic                     , difficulty: d })));
      return { subject, topic, has, room: has, n: split(() => 0), total: 0 };
    };
    // Chosen topics share a set evenly. With "all", maths topics come up as often as they did in past papers.
    const all = [...(m === "all" ? [make("maths")] : (m ?? []).map((t) => make("maths", t))), ...(e === "all" ? [make("english")] : (e ?? []).map((t) => make("english", t)))];
    const sum = (g       ) => g.has.easy + g.has.medium + g.has.hard, have = all.reduce((x, g) => x + sum(g), 0);
    if (!have || count < 1) return [];
    // A maths type may come back with new numbers, about once in ten questions. Nothing else repeats until everything has been used.
    const round = Math.ceil(count / have);
    for (const g of all) g.room = split((d) => g.has[d] * (g.subject === "maths" ? Math.max(2, Math.ceil(count / 10), round) : round));
    const n = plan(level, count, split((d) => all.reduce((x, g) => x + g.room[d], 0)));
    for (const d of ["hard", "easy", "medium"]         ) for (let i = 0; i < n[d]; i++) {
      const g = all.filter((g) => g.n[d] < g.room[d]).sort((a, b) => a.total - b.total)[0]; g.n[d]++; g.total++;
    }
    return all;
  }
  const clean = (o     )      => ({ ...o, count: Math.min(MOST, Math.max(1, Math.floor(o.count) || 1)) });
  /** What the set will hold, to show before the student starts. */
  function counts(ask     )        { const out = { easy: 0, medium: 0, hard: 0 }; for (const g of groups(clean(ask))) for (const d of LEVELS) out[d] += g.n[d]; return out; }
  function set(ask     )                {
    const o = clean(ask), rnd = randomFrom(o.seed ?? Math.floor(Math.random() * 2 ** 31)), source = o.paper === "FBS" ? "BUP" : "IBA", out                = [], asked = new Set        ();
    for (const g of groups(o)) for (const d of LEVELS) if (g.n[d]) {
      const seed = Math.floor(rnd() * 2 ** 31), got = g.subject === "maths" ? maths.set({ count: g.n[d], topics: g.topic ? [g.topic] : undefined, difficulty: d, source, seed }) : english.set({ count: g.n[d], part: g.topic, difficulty: d, prefer: source, seed });
      for (let q of got) {
        // Some types have few versions, so a repeat gets new numbers where there are any left.
        if (g.subject === "maths") for (let i = 0; i < 12 && asked.has(q.question); i++) q = maths.make(q.id.split("~")[0], Math.floor(rnd() * 2 ** 31));
        asked.add(q.question); out.push({ ...q, subject: g.subject });
      }
    }
    return arrange(out, rnd);
  }
  return { counts, set };
}

/** Starts with one of the easiest. After that any order, but the same type stays as far apart as it can. */
function arrange(set               , rnd              )                {
  const type = (q             ) => q.id.split("~")[0], seen = new Map                (), many = new Map                (), rank = (q             ) => LEVELS.indexOf(q.difficulty              );
  for (const q of set) many.set(type(q), (many.get(type(q)) ?? 0) + 1);
  const start = new Map([...many].map(([k, n]) => [k, rnd() / n])), a = set.map((q) => { const k = type(q), n = many.get(k) , i = seen.get(k) ?? 0; seen.set(k, i + 1); return { q, at: start.get(k)  + (i + (n > 1 ? rnd() * 0.3 : 0)) / n }; }).sort((x, y) => x.at - y.at).map((x) => x.q);
  const low = Math.min(...a.map(rank)), at = a.findIndex((q) => rank(q) === low);
  const b = at > 0 ? [a[at], ...a.slice(0, at), ...a.slice(at + 1)] : a, fine = (i        ) => i < 1 || i >= b.length || type(b[i]) !== type(b[i - 1]);
  for (let i = 1; i < b.length; i++) if (!fine(i)) for (let j = b.length - 1; j > 0; j--) {
    [b[i], b[j]] = [b[j], b[i]]; if (fine(i) && fine(i + 1) && fine(j) && fine(j + 1)) break; [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

return{MIX,shares,plan,createSets}})();const {MT,ET,toAsk,isMaths}=(()=>{// The topics a student can pick: short key, name on screen, name in the question engine.
const MT = [["percent", "percent", "Percent, Profit & Interest"], ["ratio", "ratio", "Ratio, Average & Mixtures"], ["speed", "speed and work", "Speed, Time, Distance & Work"], ["algebra", "algebra", "Algebra & Equations"], ["geometry", "geometry", "Geometry & Mensuration"], ["numbers", "numbers", "Number Properties & Operations"], ["logic", "logic", "Logical Reasoning"], ["series", "series", "Series, Patterns & Puzzles"], ["chance", "probability", "Permutation, Combination & Probability"], ["data", "data", "Statistics & Data Interpretation"]];
const ET = ["vocabulary", "grammar", "prepositions", "idioms"].map((x) => [x, x, x]);
const KEYS = [...ET, ...MT].map((t) => t[0]);
const isMaths = (k        ) => MT.some((t) => t[0] === k);

/** subj: e, m or b for both. topics: keys, or empty for all of them. */
                                                                                                                                               
/** Turns a student's choice into what the engine is asked for. */
function toAsk(c        , seed         )      {
  const pick = (T            ) => (c.topics.length ? T.filter((t) => c.topics.includes(t[0])).map((t) => t[2]) : "all");
  return { paper: c.paper, level: c.level, count: c.n, seed, ...(c.subj !== "e" ? { maths: pick(MT) } : {}), ...(c.subj !== "m" ? { english: pick(ET) } : {}) };
}

return{MT,ET,toAsk,isMaths}})();const SUPPLY={"m":[["BUP|easy|Ratio, Average & Mixtures",11],["BUP|medium|Ratio, Average & Mixtures",8],["BUP|easy|Number Properties & Operations",21],["BUP|easy|Algebra & Equations",26],["BUP|easy|Geometry & Mensuration",18],["BUP|medium|Geometry & Mensuration",25],["BUP|easy|Logical Reasoning",5],["BUP|medium|Percent, Profit & Interest",21],["BUP|easy|Percent, Profit & Interest",24],["BUP|medium|Algebra & Equations",20],["BUP|hard|Algebra & Equations",2],["BUP|easy|Series, Patterns & Puzzles",3],["BUP|medium|Series, Patterns & Puzzles",8],["BUP|medium|Speed, Time, Distance & Work",12],["BUP|easy|Speed, Time, Distance & Work",7],["BUP|easy|Statistics & Data Interpretation",2],["BUP|hard|Geometry & Mensuration",5],["BUP|medium|Logical Reasoning",3],["BUP|hard|Logical Reasoning",1],["BUP|medium|Number Properties & Operations",12],["BUP|hard|Number Properties & Operations",1],["BUP|hard|Percent, Profit & Interest",2],["BUP|medium|Permutation, Combination & Probability",3],["BUP|easy|Permutation, Combination & Probability",1],["BUP|hard|Ratio, Average & Mixtures",1],["BUP|hard|Speed, Time, Distance & Work",4],["IBA|easy|Permutation, Combination & Probability",4],["IBA|medium|Geometry & Mensuration",19],["IBA|medium|Speed, Time, Distance & Work",32],["IBA|easy|Algebra & Equations",20],["IBA|medium|Number Properties & Operations",12],["IBA|easy|Percent, Profit & Interest",24],["IBA|medium|Percent, Profit & Interest",36],["IBA|easy|Ratio, Average & Mixtures",24],["IBA|hard|Ratio, Average & Mixtures",4],["IBA|medium|Ratio, Average & Mixtures",25],["IBA|medium|Algebra & Equations",17],["IBA|hard|Algebra & Equations",2],["IBA|hard|Geometry & Mensuration",2],["IBA|easy|Geometry & Mensuration",12],["IBA|easy|Series, Patterns & Puzzles",2],["IBA|medium|Permutation, Combination & Probability",4],["IBA|medium|Series, Patterns & Puzzles",5],["IBA|medium|Statistics & Data Interpretation",3],["IBA|medium|Logical Reasoning",3],["IBA|easy|Statistics & Data Interpretation",1],["IBA|hard|Permutation, Combination & Probability",1],["IBA|hard|Series, Patterns & Puzzles",1],["IBA|easy|Logical Reasoning",2],["IBA|hard|Logical Reasoning",1],["IBA|hard|Number Properties & Operations",3],["IBA|easy|Number Properties & Operations",11],["IBA|hard|Percent, Profit & Interest",4],["IBA|easy|Speed, Time, Distance & Work",9],["IBA|hard|Speed, Time, Distance & Work",5]],"e":[["vocabulary|medium",233],["vocabulary|easy",149],["vocabulary|hard",80],["prepositions|easy",47],["prepositions|medium",60],["prepositions|hard",25],["idioms|medium",61],["idioms|easy",44],["idioms|hard",26],["grammar|medium",138],["grammar|hard",40],["grammar|easy",99]]};
/* Building blocks, the morph between screens, sound and effects. Taken over from the approved demo. Rules: DESIGN.md */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],fmt=n=>n.toLocaleString("en-US"),calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
const esc=t=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"),rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(""),cap=t=>t[0].toUpperCase()+t.slice(1);
/* Titles. Each badge is one flat shape that gains points on the way up. [petals, depth, sharpness] */
const G="#2BDD66",U="#4A8CFF",R="#FF4B3E",W="#fff";
const L=[["Rookie",0,W,1,0,1],["Regular",150,W,4,.2,.8],["Contender",600,U,5,.22,.8],["Trap Spotter",1500,U,8,.17,.8],["Sharp Mind",3000,G,4,.46,1.8],["Mock Breaker",5000,G,8,.36,1.7],["Paper Boss",8000,R,12,.26,1.3],["Super Shiny",12000,R,16,.34,1.4]].map(([n,at,c,k,d,p])=>({n,at,c,k,d,p}));
const lv=p=>L.filter(l=>p>=l.at).length-1,NP=240;
const radii=l=>{const{k,d,p}=L[l];return Array.from({length:NP},(_,i)=>50*(1-d*(1-Math.abs(Math.cos(k*i/NP*Math.PI))**p)))};
const path=r=>"M"+r.map((x,i)=>{const t=i/NP*2*Math.PI-Math.PI/2;return(x*Math.cos(t)).toFixed(1)+" "+(x*Math.sin(t)).toFixed(1)}).join("L")+"Z";
const SHP=L.map((_,i)=>path(radii(i)));
const badge=(l,c)=>`<svg class="bd" viewBox="-51 -51 102 102" aria-hidden="true"><path d="${SHP[l]}" fill="${c??L[l].c}"/>${l==7&&!c?`<path d="${SHP[7]}" transform="scale(.68)" fill="#fff"/>`:""}<text y="12" font-size="34">${l+1}</text></svg>`;
const ICO={today:"M4 11 12 4l8 7v9h-5v-6H9v6H4z",practice:"M4 20l1-5L16 4l4 4L9 19z",mocks:"M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",ranks:"M5 20v-7M12 20V5M19 20V10",me:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6",x:"M6 6l12 12M18 6 6 18",b:"M15 5l-7 7 7 7",play:"M8 5v14l11-7z",plus:"M12 5v14M5 12h14",minus:"M5 12h14",clock:"M12 8v5l3 2M9 2h6M12 5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z",redo:"M4 5v5h5M4.6 10a8 8 0 1 1 .8 7",save:"M6 4h12v16l-6-4-6 4z",weak:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",build:"M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6"};
const ic=k=>`<svg class="ic ${k=="play"?"f":""}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
/* a flat block. data-m is what lets it turn into a block on the next screen */
const bl=(m,c,h,a="",t="div")=>`<${t} class="b ${c}" data-m="${m}" ${a}>${h}</${t}>`,bt=(m,c,h,a)=>bl(m,c,h,a,"button");
const NAV=["today","practice","mocks","ranks","me"],nav=(k,c="")=>`<nav class="nav ${c}"><b class="brand">Super Shiny<br>Practice</b>${NAV.map(n=>n==k?`<button class="on" data-n="${n}" data-go="${n}" aria-current="page"><i></i>${ic(n)}<span>${cap(n)}</span></button>`:`<button data-n="${n}" data-go="${n}" aria-label="${cap(n)}">${ic(n)}<span aria-hidden="true">${cap(n)}</span></button>`).join("")}</nav>`;
const pill=s=>`<div class="pts" data-t="pts" aria-label="points"><svg viewBox="-51 -51 102 102" aria-hidden="true"><path d="${SHP[4]}" fill="currentColor"/></svg><span>${fmt(s.pts)}</span></div>`;
const hud=s=>`<div class="hud"><button class="who" data-go="titles" data-t="who">${badge(lv(s.pts))}<span>${L[lv(s.pts)].n}</span></button>${pill(s)}</div>`,rnd=(to,k="b")=>`<button class="rnd" data-t="back" data-go="${to}" aria-label="${k=="x"?"Close":"Back"}">${ic(k)}</button>`;
const track=(v,c)=>`<div class="track" ${c?`style="--c:${c}"`:""}><b style="transform:scaleX(${Math.min(1,v)})"></b></div>`;
const seg=(name,items,cur,c="")=>{const i=items.findIndex(x=>x[0]==cur),n=items.length;return`<div class="seg ${c}" data-seg="${name}" role="group"><i data-f="${name}" style="left:calc(${i*100/n}% + 4px);width:calc(${100/n}% - 8px)"></i>${items.map(([k,t])=>`<button class="${k==cur?"on":""}" data-set="${name}:${k}" aria-pressed="${k==cur}">${t}</button>`).join("")}</div>`};
const LVC={easy:"var(--g)",medium:"var(--u)",hard:"var(--r)"},LVN=["easy","medium","hard"];
const short=q=>q.o.every(t=>String(t).length<=13),word=a=>Math.max(...a.map(t=>Math.max(...String(t).split(/\s+/).map(w=>w.length))));
/* makes a screen fit its phone: first smaller text and rows, then the whole screen a little smaller */
function fit(h){const v=$(".v",h);if(!v)return;const play=$(".qc",v),good=()=>{if(v.scrollHeight>v.clientHeight+1||v.scrollWidth>v.clientWidth+1)return false;if(!play)return $$(".hud,.tl,.b",v).every(e=>e.scrollWidth<=e.clientWidth+1);const x=$(".ex",v);return play.scrollHeight<=play.clientHeight+1&&(!x||x.scrollHeight<=x.clientHeight+1)};
for(const z of[1,.94,.88,.83]){v.style.zoom=z;v.style.setProperty("--z",z);for(let c=0;c<(play?4:1);c++){v.dataset.c=c;if(good())return}}if(play){v.style.zoom=.88;v.style.setProperty("--z",.88)}}
const EASE="cubic-bezier(.22,1,.36,1)",MOVE="cubic-bezier(.5,0,.1,1)",an=(el,k,d,x={})=>el&&!calm?el.animate(k,{duration:d,easing:EASE,...x}):null,buzz=p=>{try{on&&navigator.vibrate?.(p)}catch{}};
function thump(f,to=f*.6,d=.16,v=.16,at=0){if(!on)return;try{snd??=new AudioContext();if(snd.state=="suspended")snd.resume();const t=snd.currentTime+at,a=snd.createOscillator(),g=snd.createGain();a.type="triangle";a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);a.connect(g).connect(snd.destination);a.start(t);a.stop(t+d)}catch{}}
/* ---- morph ----
   Every block on the old screen becomes a block on the new one. Same key: it travels.
   No partner: the closest block splits into it, or it merges into the closest block. */
const box=(el)=>{const z=live.getBoundingClientRect(),sc=z.width/live.offsetWidth,r=el.getBoundingClientRect();return{x:(r.left-z.left)/sc-live.clientLeft,y:(r.top-z.top)/sc-live.clientTop,w:r.width/sc,h:r.height/sc}};
const snap=root=>$$("[data-m]",root).map(e=>{const g=mo?.map.get(e)??e,c=getComputedStyle(g),b=box(g);return{e,k:e.dataset.m,...b,bg:c.backgroundColor,br:Math.min((parseFloat(c.borderTopLeftRadius)||0)*(g.currentCSSZoom??1),b.w/2,b.h/2)}}).filter(b=>b.w>1&&b.h>1);
const texts=root=>new Map($$("[data-t]",root).map(e=>[e.dataset.t,{e,...box(e),f:parseFloat(getComputedStyle(e).fontSize)*(e.currentCSSZoom??1)}]));
const far=(a,b)=>Math.hypot(a.x+a.w/2-b.x-b.w/2,a.y+a.h/2-b.y-b.h/2)+(a.bg==b.bg?0:140),near=(b,S)=>[...S].reduce((m,a)=>!m||far(a,b)<far(m,b)?a:m,null);
const css=b=>({left:b.x+"px",top:b.y+"px",width:b.w+"px",height:b.h+"px",borderRadius:b.br+"px",backgroundColor:b.bg});
function atoms(el,out=[]){for(const c of el.children){if(c._keep||c.dataset.t&&c._go)continue;if(c.querySelector("[data-m],[data-t]"))atoms(c,out);else out.push(c)}return out}
/* The bottom bar stays put between screens. Only its white pill, icons and words move, from wherever they are right now. */
const bar=root=>{const n=root&&$(".nav",root);return n&&n.offsetWidth&&{pill:box($(".on i",n)),on:$(".on",n).dataset.n,ic:new Map($$("button",n).map(b=>[b.dataset.n,{x:box($(".ic",b)).x,c:getComputedStyle(b).color}]))}};
function slide(h,a){const n=$(".nav",h);if(!a||!n||!n.offsetWidth)return;n._keep=1;const x={duration:440,easing:"cubic-bezier(.4,0,.1,1)"},p=$(".on i",n),b=box(p),now=$(".on",n).dataset.n;
an(p,[{left:a.pill.x-b.x+"px",right:b.x+b.w-a.pill.x-a.pill.w+"px",top:a.pill.y-b.y+"px",bottom:b.y+b.h-a.pill.y-a.pill.h+"px"},{left:"0px",right:"0px",top:"0px",bottom:"0px"}],440,x);
if(n.offsetHeight>n.offsetWidth)return $$("button",n).forEach(e=>an(e,[{color:a.ic.get(e.dataset.n).c},{color:getComputedStyle(e).color}],440,x));
$$("button",n).forEach(e=>{const k=e.dataset.n,o=a.ic.get(k),t=$("span",e),d=o.x-box($(".ic",e)).x,from=`${d}px 0`;an($(".ic",e),[{translate:from,color:o.c},{translate:"0 0",color:getComputedStyle(e).color}],440,x);
if(k==now&&k!=a.on)an(t,[{translate:from,opacity:0},{opacity:0,offset:.35},{translate:"0 0",opacity:1}],440,x);else if(k==now)an(t,[{translate:from},{translate:"0 0"}],440,x);else if(k==a.on)an(t,[{translate:from,opacity:1,color:"#000"},{translate:from,opacity:0,color:"#000"}],110)})}
function morph(o,h,A,T,ms){const B=snap(h),N=texts(h),lay=document.createElement("div"),map=new Map(),free=new Set(A),runs=[];lay.className="gh";
const P=B.map(b=>{const a=A.find(x=>x.k==b.k&&free.has(x));if(a)free.delete(a);return[a,b]});P.forEach(p=>{if(!p[0]){p[0]=near(p[1],free);if(p[0])free.delete(p[0]);else p[0]=near(p[1],A)}});
const put=(a,b)=>{const g=document.createElement("b");Object.assign(g.style,css(b));lay.append(g);runs.push(g.animate([css(a),css(b)],{duration:ms,easing:MOVE,fill:"backwards"}));return g};
free.forEach(a=>{const b=near(a,B);if(b)put(a,b)});P.forEach(([a,b])=>{if(a)map.set(b.e,put(a,b))});
o.style.pointerEvents="none";o.classList.add("mor");h.classList.add("mor");live.insertBefore(lay,h);
N.forEach((n,k)=>{const a=T.get(k);if(!a||a.f!=n.f&&n.h>n.f*1.8)return;n.e._go=1;a.e.style.visibility="hidden";runs.push(n.e.animate([{transform:`translate(${a.x-n.x}px,${a.y-n.y}px) scale(${a.f/n.f})`,transformOrigin:"0 0"},{transform:"none",transformOrigin:"0 0"}],{duration:ms,easing:MOVE}))});
o.animate([{opacity:1},{opacity:0}],{duration:130,fill:"forwards"});
const at=atoms(h),step=Math.min(26,220/at.length);at.forEach((x,i)=>runs.push(x.animate([{opacity:0,translate:"0 14px"},{opacity:1,translate:"0 0"}],{duration:360,delay:ms*.42+i*step,easing:EASE,fill:"backwards"})));
const me=mo={map,stop(){if(mo!=me)return;mo=null;runs.forEach(r=>r.cancel());h.classList.remove("mor");lay.remove();o.remove()}};Promise.all(runs.map(r=>r.finished)).then(()=>me.stop(),()=>{})}
/* text that must not sit in the page itself, by data-seal. Used by the mock room */
let sealed={};
function show(k,ms=520){const o=live.lastElementChild,A=o&&ms&&!calm?snap(o):null,T=A&&texts(o),N=A&&bar(o);mo?.stop();const again=scr==k&&k!="play";scr=k;const h=document.createElement("div");h.className="scr";h.innerHTML=V[k](st);$$("[data-seal]",h).forEach(e=>e.attachShadow({mode:"closed"}).append(String(sealed[e.dataset.seal]??"")));live.append(h);fit(h);if(A){slide(h,N);morph(o,h,A,T,ms)}else o?.remove();if(!again||A)after(k,h);trail();return h}
function count(el,from,to,d=700){if(!el)return;if(calm){el.textContent=fmt(to);return}const t0=performance.now();(function f(t){const p=Math.min(1,Math.max(0,(t-t0)/d)),e=1-(1-p)**3;el.textContent=fmt(Math.round(from+(to-from)*e));if(p<1)requestAnimationFrame(f)})(t0)}
const grow=(b,d,ms=800)=>b&&an(b,[{transform:"scaleX(.02)"},{transform:b.style.transform}],ms,{delay:d,fill:"backwards"}),rise=(x,d,ms=700)=>an(x,[{transform:"scaleY(.03)"},{transform:"none"}],ms,{delay:d,fill:"backwards"});
/* one badge shape turns into the next */
function reshape(svg,a,b,d,ms=1100){const p=svg&&$("path",svg);if(!p||calm)return;const x=radii(a),y=radii(b),t0=performance.now()+d;p.setAttribute("d",path(x));(function f(t){const q=Math.min(1,Math.max(0,(t-t0)/ms)),e=q<1?1-Math.exp(-7*q)*Math.cos(9*q):1;p.setAttribute("d",path(x.map((v,i)=>v+(y[i]-v)*e)));p.setAttribute("transform",`rotate(${(1-e)*-90})`);if(q<1&&svg.isConnected)requestAnimationFrame(f)})(performance.now())}
function after(k,h){if(k=="done"){const n=$$(".res b",h),gap=Math.min(60,800/n.length);n.forEach((x,i)=>{an(x,[{transform:"scaleY(.05)",opacity:0},{transform:"none",opacity:1}],320,{delay:480+i*gap,fill:"backwards"});if(i%Math.ceil(n.length/10)==0)thump(120+i/n.length*150,80,.1,.12,(480+i*gap)/1000)});const u=$("[data-up]",h);count(u,0,+u.dataset.up,1500);grow($(".track b",h),900,900);thump(150,50,.4,.22,1.4)}
if(k=="level"){const l=lv(st.pts);reshape($(".bd",h),Math.max(0,l-1),l,420);an($(".bd",h),[{scale:".7"},{scale:"1"}],700,{delay:300,fill:"backwards"});setTimeout(()=>{thump(170,38,.7,.34);buzz([30,60,90])},420)}
if(/^(today|me)$/.test(k))$$(".track b",h).forEach((b,i)=>grow(b,300+i*70));if(k=="me")$$(".wk b",h).forEach((x,i)=>rise(x,300+i*45))}
function fly(h,a,t,land){const e=document.createElement("div");e.className="fly";e.textContent=t;live.append(e);live.append(h);const b=box($(".pts",h)),x=a.x+a.w/2-30,y=a.y+a.h/2-20;e.style.left=x+"px";e.style.top=y+"px";h.style.zIndex=1;e.style.zIndex=2;const end=()=>{e.remove();land()},g=an(e,[{transform:"scale(.8)",opacity:0},{transform:"translateY(-26px) scale(1.2)",opacity:1,offset:.32},{transform:`translate(${b.x+b.w/2-x-30}px,${b.y-y}px) scale(.55)`,opacity:1}],760,{easing:MOVE,fill:"forwards"});g?g.finished.then(end,end):end()}
/* on a run bonus the whole background fills with green, then pulls into the run bar */
function flood(btn){if(calm)return;const a=box(btn),r=box($(".runs",live.lastElementChild)),e=document.createElement("i"),x=a.x+a.w/2-50,y=a.y+a.h/2-50;e.className="flood";e.style.cssText=`left:${x}px;top:${y}px`;live.prepend(e);e.animate([{transform:"scale(.4)",easing:"cubic-bezier(.3,0,.2,1)"},{transform:"scale(18)",offset:.45,easing:"cubic-bezier(.6,0,.2,1)"},{transform:`translate(${r.x+60-x-50}px,${r.y+18-y-50}px) scale(.2)`}],{duration:1050,fill:"forwards"}).finished.then(()=>e.remove(),()=>e.remove())}
/* switches, chips and the mix bar move in place */
function same(){const y=$(".tops",live)?.scrollTop??0,o=new Map($$("[data-f]",live.lastElementChild).map(e=>[e.dataset.f,{...box(e),bg:getComputedStyle(e).backgroundColor,g:getComputedStyle(e).flexGrow}])),h=show(scr,0),t=$(".tops",h);if(t)t.scrollTop=y;
$$("[data-f]",h).forEach(e=>{const a=o.get(e.dataset.f),c=getComputedStyle(e);if(!a)return an(e,[{opacity:0,scale:".9"},{opacity:1,scale:"1"}],240);if(e.closest(".seg")){const b=box(e);if(a.x!=b.x)an(e,[{translate:a.x-b.x+"px 0"},{translate:"0 0"}],380)}else if(e.closest(".mix")){if(a.g!=c.flexGrow)an(e,[{flexGrow:a.g},{flexGrow:c.flexGrow}],420)}else if(a.bg!=c.backgroundColor)an(e,[{backgroundColor:a.bg},{backgroundColor:c.backgroundColor}],200)})}

const API = "https://waxvtvontkilcscnhtaw.supabase.co/functions/v1/practice", EXAM = "2027-01-23", MAIN = "https://supershinymocks.com/";
const live = $("#live"), keep = { get(k) { try { return JSON.parse(localStorage.getItem("ssp-" + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem("ssp-" + k) : localStorage.setItem("ssp-" + k, JSON.stringify(v)); } catch {} } };
let token = keep.get("token"), me = null, st = { pts: 0 }, scr = "boot", snd = null, on = keep.get("sound") !== false, mo = null, busy = false;

/* ---- the server ---- */
const WORDS = { offline: "No internet right now. Try again in a moment.", wrong: "That number and code don't match. Check both.", locked: "Too many wrong codes. Wait 15 minutes, then try again.", closed: "Nothing is open for this number yet. We message you once your payment is checked.", bad_phone: "Type the 11-digit WhatsApp number you enrolled with.", taken: "Someone already has that name. Try another.", bad_nick: "Use 2 to 16 letters or numbers.", empty: "Nothing here right now.", slow_down: "That was a lot of sets in one hour. Take a short break.", not_open: "Your program does not include this section.", signed_out: "You are signed out. Sign in again.", no_set: "This set is not open any more.", time_up: "The time for this set is over.", far: "Answer some of the questions you skipped first." };
async function call(a, b = {}, again = 0) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000); let r;
  // Sent as plain text on purpose: the browser then skips its extra check request, which saves time on slow internet.
  try { r = await (await fetch(API, { method: "POST", body: JSON.stringify({ a, t: token, ...b }), signal: stop.signal })).json(); }
  catch { if (again) return call(a, b, again - 1); throw { code: "offline" }; } finally { clearTimeout(timer); }
  if (r.error) { if (r.error == "signed_out" && a != "in") leave(); throw { code: r.error }; }
  return r;
}
let hush; function say(t) { const e = $("#say"); e.textContent = t; e.classList.add("on"); clearTimeout(hush); hush = setTimeout(() => e.classList.remove("on"), 4200); }
const fail = (e) => { if (!e?.code) console.error(e); say(WORDS[e?.code] ?? "Something went wrong on our side. Try again."); };
/** Runs one thing at a time, and shows that the tapped button is working. */
async function wait(btn, f) { if (busy) return; busy = true; btn?.classList.add("wait"); try { await f(); } catch (e) { fail(e); } finally { busy = false; btn?.classList.remove("wait"); } }
function take(h) { me = h; if (h.mocks?.now) { h.skew = Date.parse(h.mocks.now) - Date.now(); delete h.mocks.now; } st.pts = h.pts; st.paper ??= h.paper; keep.set("me", h); }
function leave() { token = null; me = null; keep.set("token", null); keep.set("me", null); st = { pts: 0 }; if (scr != "sign") show("sign"); }
/** Quietly gets the newest numbers, and redraws only if a main screen is still open. */
async function refresh() { try { const h = await call("home"); take(h); if (NAV.includes(scr) && !busy && !mo) same(); } catch {} }

/* ---- what the screens need ---- */
const SUP = createSets({ types: SUPPLY.m.flatMap(([k, n]) => { const [source, difficulty, topic] = k.split("|"); return Array.from({ length: n }, () => ({ source, difficulty, topic })); }) }, { size: ({ part, difficulty }) => SUPPLY.e.reduce((s, [k, n]) => { const [p, d] = k.split("|"); return s + ((!part || p == part) && (!difficulty || d == difficulty) ? n : 0); }, 0) });
const PAPERS = [["FBS", "BUP FBS"], ["BBA", "BBA Gen"]], QUICK = [10, 20, 50], NAME = Object.fromEntries([...ET, ...MT].map(([k, t]) => [k, t]));
const tops = (s) => (s.subj == "m" ? MT : s.subj == "e" ? ET : [...ET, ...MT]), choice = (s) => ({ paper: s.paper, subj: s.subj, topics: s.topics, level: s.level, n: s.n });
const few = (n, w) => `${fmt(n)} ${w}${n == 1 ? "" : "s"}`, list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1)), pct = (t) => Math.round(t.r / t.n * 100);
const today = () => new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 10), left = () => Math.round((Date.parse(EXAM) - Date.parse(today())) / 864e5);
const goals = () => [["20 questions", me.day.n, 20], ["5 right in a row", me.day.best, 5], [`10 from ${me.focus.kind == "new" ? "new" : "weak"} topics`, me.day.focus_n, 10]];
const GOAL = { n: "20 questions today, plus 50.", best: "5 in a row today, plus 20.", focus: "10 from your topics, plus 20." };
function mixText(s) { if (!(s.n > 0)) return { ok: 0 }; const c = SUP.counts(toAsk(choice(s))), w = shares(s.level, s.n); return { ok: 1, c, less: c.hard < w.hard ? "hard" : c.medium < w.medium ? "medium" : c.easy < w.easy ? "easy" : "" }; }
function mixBar(s) { const m = mixText(s); if (!m.ok) return `<p class="mu">Type a number from 1 to 999.</p>`; return `<div class="mix">${LVN.map((d) => `<b data-f="mix-${d}" style="--f:${m.c[d]};background:${LVC[d]}"></b>`).join("")}</div><div class="mixt" style="margin-top:8px">${LVN.map((d) => `<span style="--c:${LVC[d]}">${m.c[d]} ${d}</span>`).join("")}</div>`; }
const lessText = (s) => { const m = mixText(s); return m.less ? `This choice has few ${m.less} questions, so other levels fill in.` : ""; };
const GRID = 'd="M5 5h4v4H5zM15 5h4v4h-4zM5 15h4v4H5zM15 15h4v4h-4z"';
const why = (q) => (q.w && !/^Close to/.test(q.w) ? `<b>What happened:</b> ${esc(cap(q.w)).replace(/\.?$/, ". ")}` : "") + esc(cap(q.x));
/** How many questions of a set have an answer. A skipped one has none yet. */
const answered = (s) => s.log.filter((x) => x != null).length;
/** The next question without an answer, going round to the first one after the last. */
const nextOpen = (s) => { for (let d = 1; d < s.total; d++) { const j = (s.i + d) % s.total; if (s.log[j] == null) return j; } return null; };
/** Where the button on the right goes. After an answer it finds the next open question. While reading old ones it goes one by one. */
const onward = (s) => (s.picked == null || s.fresh ? nextOpen(s) : s.i + 1 < s.total ? s.i + 1 : nextOpen(s));
/** The one thing to do now. */
function todo() {
  const m = me.can.mocks && (me.mocks?.list ?? []).find((x) => ["back", "open"].includes(stage(x))); if (m) return [stage(m) == "back" ? `Go back to ${m.title}` : `${m.title} is open`, stage(m) == "back" ? "Your clock is running." : `Doors close ${at(m.late)}`, "mock"];
  if (me.can.mocks && !me.mocks?.demo) return ["Do the demo mock", "Learn the mock room in 4 minutes. You need it before your first mock.", "demo"];
  if (me.open) return ["Carry on with your set", `${me.open.done} of ${me.open.n} done.`, "open"];
  if (me.redo) return [`${few(me.redo, "mistake")} to redo`, "They come back until they stick.", "redo"];
  if (me.focus.kind == "weak") return [`Work on ${list(me.focus.topics.slice(0, 2).map((k) => NAME[k]))}`, "15 questions on your weakest topics.", "weak"];
  return ["Start with 5 questions", "Random ones, to warm up.", "random"];
}
/** 754000 becomes 12:34, and 1:12:34 from one hour. */
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), p = (x) => String(x).padStart(2, "0"); return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };
/* The set's time limit. The clock runs only while a question is open. */
const BUP = 48, PACES = [["Relaxed", 72], ["BUP pace", 48], ["Fast", 36]];
const clock = {
  left: 0, all: 1, from: null, beat: null, set: null,
  now() { return Math.max(0, this.left - (this.from == null ? 0 : Date.now() - this.from)); },
  load(set, left, secs) { this.halt(); const old = keep.get("clock"); Object.assign(this, { set, all: secs * 1000, left: old?.set == set ? Math.min(left, old.left) : left }); },
  go() { if (this.from != null) return; this.from = Date.now(); this.beat = setInterval(() => this.tick(), 200); this.tick(); },
  halt() { if (this.from == null) return; this.left = this.now(); this.from = null; clearInterval(this.beat); this.save(); this.draw(); },
  save() { keep.set("clock", { set: this.set, left: this.now() }); },
  get low() { return this.now() <= Math.max(10000, Math.min(60000, this.all * .15)); },
  draw() { const e = $(".clk", live.lastElementChild); if (!e) return; const t = mmss(this.now()), b = $("b", e); if (b.textContent != t) b.textContent = t; e.classList.toggle("low", this.low); e.classList.toggle("off", this.from == null); },
  tick() {
    if (scr != "play") return this.halt();
    const s = Math.ceil(this.now() / 1000); if (s != this.last) { this.last = s; if (s <= 5 && s > 0) thump(210, 150, .07, .12); if (s % 5 == 0) this.save(); }
    this.draw(); if (!this.now()) timeUp();
  },
};
addEventListener("pagehide", () => clock.from != null && clock.save());
const clk = () => `<div class="clk ${clock.low ? "low" : ""} ${clock.from == null ? "off" : ""}" data-t="clk" role="timer" aria-label="Time left">${ic("clock")}<b>${mmss(clock.now())}</b></div>`;
const start = (t = "Start") => `<span class="go">${ic("play")}${t}</span>`;

const V = {
  boot: () => `<div class="boot"><div>${badge(4)}</div></div>`,
  sign: (s) => { const a = (l, c, x, y, w) => `<svg viewBox="-51 -51 102 102" style="left:${x}%;top:${y}%;width:${w}%" aria-hidden="true"><path d="${SHP[l]}" fill="${c}"/></svg>`; return `<form class="v s-sign" data-form="sign"><div class="art">${a(5, U, -13, -14, 68)}${a(4, R, 44, 20, 72)}${a(3, G, 4, 55, 40)}</div><h1 style="font-size:50px;letter-spacing:-.05em;line-height:.95;margin:6px 4px">Super Shiny Practice</h1><input class="inp" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="WhatsApp number" aria-label="WhatsApp number" value="${esc(s.phone ?? "")}"><input class="inp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="9" placeholder="6-digit code" aria-label="6-digit code"><button class="btn" data-m="card">Sign in</button><p class="less">Use the number you enrolled with, and the code we send there once your payment is checked. <a href="/privacy/" style="color:inherit">Privacy</a></p></form>`; },
  setup: (s) => { const f = s.f, O = (k, v, t, x = "") => bt(k + v, `${f[k] == v ? "u" : "d"} pickb`, `${t}${x ? `<p style="font-size:15px;font-weight:500">${x}</p>` : ""}`, `data-f="${k}${v}" data-pickf="${k}:${v}" aria-pressed="${f[k] == v}"`); return `<form class="v s-setup" data-form="setup"><h2 style="font-size:28px;margin:0 4px">Which paper first?</h2><div class="two">${O("paper", "FBS", "BUP FBS")}${O("paper", "BBA", "BBA General")}</div><p class="mu" style="font-size:15px;padding:0 4px">You can switch papers at any time.</p><h2 style="font-size:28px;margin:10px 4px 0">Name on the ranking</h2><input class="inp" name="nick" maxlength="16" autocomplete="off" placeholder="A nickname" aria-label="Nickname" value="${esc(f.nick)}"><p class="mu" style="font-size:15px;padding:0 4px">Other students see this. Don't use your real name.</p><div class="grow"></div><button class="btn" data-m="card" ${f.nick.trim().length > 1 ? "" : "disabled"}>${me.nick ? "Save" : "Start practising"}</button>${me.nick ? `<div class="two"><button type="button" class="btn q" data-go="me">Back</button><button type="button" class="btn q" data-act="out">Sign out</button></div>` : ""}</form>`; },
  today: (s) => {
    const [a, b, c] = goals(), d = left(), [h, p, act] = todo();
    return `<div class="v n s-today">${hud(s)}${bt("exam", "r", `<span class="big" style="--f:70px">${d > 0 ? few(d, "day") : d ? "Done" : "Today"}</span><span class="s" style="margin-top:10px">${d > 0 ? "until BUP, Saturday 23 January" : d ? "BUP was on 23 January" : "BUP exam day. Good luck."}</span>`, `data-go="mocks"`)}${bt("card", "u", `<h2>${esc(cap(h))}</h2><p style="margin-top:8px">${p}</p>${start(act == "open" ? "Carry on" : "Start")}`, `data-act="${act}" style="flex:1"`)}<div class="two">${bl("day", "g", `<span class="big" style="--f:52px">${fmt(a[1])}</span><span class="s" style="margin:4px 0 14px">${a[1] >= 20 ? "questions today, goal done" : "of 20 questions today"}</span>${track(a[1] / 20)}`)}<div class="col">${[b, c].map(([t, v, n], i) => bl("goal" + i, "d", `<span style="font-weight:600;font-size:15px;line-height:1.2;margin-bottom:9px">${t}</span>${track(v / n, "var(--g)")}`, `style="padding:13px 16px;border-radius:22px;justify-content:center"`)).join("")}</div></div>${bl("days", "d", `<span style="font-weight:600">${me.streak ? `${few(me.streak, "day")} in a row` : "Practise to start a run"}</span><div class="dots" style="width:128px;margin:0">${me.week.map((x) => `<b class="${x.n ? "" : "o"}"></b>`).join("")}</div>`, `style="flex-direction:row;align-items:center;justify-content:space-between;gap:12px;padding:13px 18px;border-radius:22px"`)}</div>${nav("today")}`;
  },
  practice: (s) => {
    const row = `style="flex-direction:row;align-items:center;gap:12px;padding:16px 20px;border-radius:24px"`, l = me.last, w = me.focus.kind == "weak";
    return `<div class="v n s-practice">${hud(s)}<div class="hud" style="height:48px"><h1 class="title">Practice</h1>${seg("paper", PAPERS, s.paper, "sm")}</div>${bt("card", "u", `<h2 style="font-size:46px;letter-spacing:-.045em">Surprise me</h2><p style="margin-top:8px">5 random questions. You set the time.</p>${start()}`, `data-act="random" style="flex:1.25"`)}<div class="two" style="flex:1.2">${bt("build", "g", `${ic("build")}<h2 style="margin-top:auto">Build a set</h2><p>Any topic, any number</p>`, `data-go="build"`)}<div class="col">${me.redo ? bt("redo", "r", `<h3>Mistakes to redo</h3><p style="margin-top:auto">${me.redo} ready</p>`, `data-act="redo"`) : bl("redo", "d", `<h3>Mistakes to redo</h3><p style="margin-top:auto">${me.later ? `${me.later} on the way` : "None right now"}</p>`)}${bt("weak", "d", `<h3>${w ? "Weak" : "New"} topics</h3><p style="margin-top:auto">15 questions</p>`, `data-act="weak"`)}</div></div>${me.open ? bt("saved", "d", `<h3 style="flex:1">Carry on</h3><span class="s">${me.open.done} of ${me.open.n}</span>`, `data-act="open" ${row}`) : l?.n ? bt("saved", "d", `<h3 style="flex:1">Last set again</h3><span class="s">${l.n}${l.level == "mixed" ? "" : " " + l.level}, new questions</span>`, `data-act="again" ${row}`) : ""}</div>${nav("practice")}`;
  },
  time: (s) => {
    const { n, name } = s.plan, t = mmss(s.secs * 1000), each = Math.round(s.secs / n * 10) / 10;
    return `<div class="v k s-time"><div class="hud">${rnd(BACK.time)}</div><h1 class="title">Set your time</h1>${bl("card", "u nb tmb", `<p>${name}</p><div class="nr"><button class="rnd" data-tick="-1" aria-label="Less time">${ic("minus")}</button><b class="big" role="status" style="--f:${Math.min(84, Math.floor(390 / t.length))}px">${t}</b><button class="rnd" data-tick="1" aria-label="More time">${ic("plus")}</button></div><div class="qk">${PACES.map(([k, p]) => `<button class="${s.secs == n * p ? "on" : ""}" data-f="p${p}" data-pace="${p}" aria-pressed="${s.secs == n * p}">${k}</button>`).join("")}</div>`)}${bl("pace", "d", `<h3>${each} seconds a question</h3><p>${each == BUP ? "Just like the real exam" : "The real exam gives you 48"}: 75 questions in 60 minutes.</p>`)}${bl("rule", "d", `<h3>When the time ends, the set ends</h3><p>The clock stops while you read an explanation.</p>`)}<button class="btn" data-m="go" data-act="go">Start</button></div>${nav("practice", "dk")}`;
  },
  build: (s) => `<div class="v k s-build"><div class="hud">${rnd("practice")}${seg("paper", PAPERS, s.paper, "sm")}</div>${bl("build", "g nb", `<div class="nr"><button class="rnd" data-step="-1" aria-label="Fewer">${ic("minus")}</button><input class="num" inputmode="numeric" maxlength="3" placeholder="0" aria-label="Number of questions" value="${s.n || ""}"><button class="rnd" data-step="1" aria-label="More">${ic("plus")}</button></div><div class="qk">${QUICK.map((k) => `<button class="${s.n == k ? "on" : ""}" data-f="q${k}" data-set="n:${k}">${k}</button>`).join("")}</div>`)}${me.can.e && me.can.m ? seg("subj", [["e", "English"], ["m", "Maths"], ["b", "Both"]], s.subj) : ""}${seg("level", [["mixed", "Mixed"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], s.level)}${bl("mix", "d", `<div data-mix>${mixBar(s)}</div>`, `style="padding:14px 16px;border-radius:24px"`)}<div class="tops"><div class="chips"><button class="chip ${s.topics.length ? "" : "on"}" data-f="t-all" data-topic="all" aria-pressed="${!s.topics.length}">All topics</button>${tops(s).map(([k, t]) => `<button class="chip ${s.topics.includes(k) ? "on" : ""}" data-f="t-${k}" data-topic="${k}" aria-pressed="${s.topics.includes(k)}">${cap(t)}</button>`).join("")}</div></div><p class="less" data-less>${lessText(s)}</p><button class="btn" data-m="card" data-act="build" ${s.n > 0 ? "" : "disabled"}>Next, set the time</button></div>${nav("practice", "dk")}`,
  play: (s) => {
    const q = s.qs[s.i], p = s.picked, n = s.total, z = q.q.length, f = z < 70 ? 30 : z < 130 ? 25 : z < 220 ? 21 : z < 340 ? 18 : 16, sm = short(q), did = answered(s), to = onward(s), A = "ABCDE";
    const ten = s.fresh && n > 12 && did % 10 == 0 && did < n ? `${did} done, ${s.log.filter(Boolean).length} right. ` : "", note = ten + (s.won ?? ""), ex = p == null ? "" : `<div class="ex">${why(q)}<button class="flag" data-act="flag" ${q.told ? "disabled" : ""}>${q.told ? "Thank you. We will check it." : "Something is wrong here"}</button></div>`;
    return `<div class="v s-play s-mock s-prac"><div class="hud"><span>${rnd("practice", "x")}<button class="rnum" data-act="map" data-t="who" aria-label="All questions">${s.i + 1} of ${n}${ic("today").replace(/d="[^"]+"/, GRID)}</button></span>${clk()}</div><div class="rw mu"><span class="runs">${{ english: "English", maths: "Maths" }[q.s] ?? ""}${s.run > 1 ? `<b>${s.run} in a row</b>` : ""}</span>${pill(s)}</div>${bl("card", `d qc ${p == null ? "" : "sh"}`, `<p class="qt" data-t="q${s.i}" style="--f:${f}px">${esc(q.q)}</p>`)}${p == null ? `<div class="opts ${sm ? "og" : ""}" style="--o:${Math.max(16, Math.min(25, Math.floor(200 / word(q.o))))}px">${q.o.map((t, i) => bt("o" + i, "d opt", `<em>${A[i]}</em><span>${esc(t)}</span>`, `data-pick="${i}"`)).join("")}</div>` : p == q.a ? bl("o" + q.a, "g ans", `<h2>Right${s.base ? `, plus ${s.base}` : ""}</h2>${note ? `<p class="av">${note}</p>` : `<p class="av">${A[q.a]}, ${esc(q.o[q.a])}</p>`}${ex}`) : `<div class="two pr ${sm ? "" : "lg"}" style="--o:${word([q.o[p], q.o[q.a]]) > 9 ? 16 : 19}px">${bl("o" + p, "r", `<small>You chose ${A[p]}</small><span>${esc(q.o[p])}</span>`)}${bl("o" + q.a, "g", `<small>It is ${A[q.a]}</small><span>${esc(q.o[q.a])}</span>`)}</div>${bl("panel", "d ans", `<h2>Not yet</h2>${note ? `<p class="av">${note}</p>` : ""}${ex}`)}`}<div class="two ft"><button class="btn q" data-act="to" data-i="${s.i - 1}" ${s.i ? "" : "disabled"}>Back</button>${p == null ? `<button class="btn" data-act="to" data-i="${to}" ${to == null ? "disabled" : ""}>Skip</button>` : `<button class="btn" data-act="next">${to == null ? "Your result" : "Next"}</button>`}</div></div>`;
  },
  pmap: (s) => `<div class="v s-map"><div class="hud"><h1 class="title">${answered(s)} of ${s.total}</h1>${clk()}</div><div class="tops"><div class="cells">${rep(s.total, (i) => { const g = s.log[i]; return `<button class="${g == null ? "" : g ? "k-r" : "k-w"} ${i == s.i ? "me" : ""}" data-act="to" data-i="${i}" aria-label="Question ${i + 1}, ${g == null ? "open" : g ? "right" : "wrong"}" ${g == null && !s.qs[i] ? "disabled" : ""}>${i + 1}</button>`; })}</div></div><p class="less">Green is right, red is wrong, grey is open.</p><div class="two"><button class="btn q" data-go="practice">Leave</button><button class="btn" data-act="to" data-i="${s.i}">Carry on</button></div></div>`,

  done: (s) => {
    const n = s.total, log = s.log.filter((x) => x != null), a0 = log.length, r = s.log.filter(Boolean).length, bad = a0 - r, l = lv(s.pts), nx = L[l + 1], a = L[l].at, B = me.board, k = B.findIndex((x) => x.me), rank = B[k].r, past = rank < s.rank && B[k + 1], big = `${r} of ${n}`, more = 20 - me.day.n;
    return `<div class="v s-done">${hud(s)}${bl("panel", r / n >= .5 ? "g" : "u", `<span class="big" data-big style="--f:${Math.min(100, Math.floor(590 / big.length))}px">${big}</span><p style="margin-top:12px">${a0 < n ? `The time ended with ${n - a0} left.` : `You took ${mmss(clock.all - clock.left)} of ${mmss(clock.all)}.`} ${more > 0 ? `${more} more today for plus 50.` : "Today's 20 are done."}</p><div class="res ${n > 40 ? "lo" : n > 12 ? "sm" : ""}">${n <= 40 ? rep(n, (i) => `<b class="${log[i] ? "" : i < a0 ? "x" : "x o"}"></b>`) : `<b style="flex:${r}"></b><b class="x" style="flex:${n - r}"></b>`}</div>`, `style="flex:1.5"`)}<div class="two" style="flex:.8">${bl("gain", "w", `<span class="big" style="--f:${Math.min(50, Math.floor(210 / (fmt(s.got).length + 1)))}px">+<i data-up="${s.got}">${fmt(s.got)}</i></span><span class="s" style="margin-top:auto">${s.bonus ? `points, ${s.bonus} from runs and goals` : "points"}</span>`)}${bl("rank", "d", `<span class="big" style="--f:50px">#${rank}</span><span class="s" style="margin-top:auto">${past ? `up from ${s.rank}, past ${esc(past.n)}` : "this week"}</span>`)}</div>${bl("lvl", "d", `<div style="display:flex;align-items:center;gap:14px"><div style="width:44px">${badge(l)}</div><div style="flex:1"><span style="font-weight:600;display:block;margin-bottom:8px">${nx ? `${fmt(nx.at - s.pts)} more to ${nx.n}` : "You are Super Shiny"}</span>${track(nx ? (s.pts - a) / (nx.at - a) : 1, L[l].c)}</div></div>`, `style="padding:15px 18px"`)}<div class="two">${bl("best", "d", `<h3>${s.best} in a row</h3><p>best run</p>`, `style="padding:14px 18px;border-radius:24px"`)}${bl("redo", bad ? "r" : "d", bad ? `<h3>${bad} to redo</h3><p>back tomorrow</p>` : `<h3>${r ? "All right" : "No answers"}</h3><p>nothing to redo</p>`, `style="padding:14px 18px;border-radius:24px"`)}</div><div class="two"><button class="btn q" data-go="today">Done</button><button class="btn" data-m="card" data-act="repeat">Go again</button></div></div>`;
  },
  level: (s) => { const l = lv(s.pts); return `<div class="v lvl">${bl("panel", "fl", `<div class="hud" style="align-self:flex-end;color:#000"><b style="font-size:20px">${fmt(s.pts)}</b></div>${badge(l, "#000").replace("<text", "<text style='fill:#fff'")}<p style="font-size:19px;opacity:1;font-weight:600">You are now a</p><h2 style="margin-top:6px">${L[l].n}</h2><p style="margin:16px 0 auto">Everyone on the ranking sees your new badge.</p><button class="go" data-go="done">Keep going</button><button data-go="titles" style="min-height:52px;font-weight:600;margin-top:6px">See every title</button>`, `style="background-color:${L[l].c}"`)}</div>`; },
  ranks: (s) => {
    const B = me.board, i = B.findIndex((x) => x.me), my = B[i], up = B[i - 1], top = [2, 1, 3].map((r) => [r, B.find((x) => x.r == r && x.p > 0)]), rest = B.filter((x) => x.r > 3 || !x.p), j = Math.max(0, Math.min(rest.findIndex((x) => x.me) - 1, rest.length - 3)), near = rest.slice(j, j + 3), H = { 1: [180, "g", 76], 2: [146, "u", 46], 3: [120, "r", 46] };
    const who = (x) => (x.me ? "you" : esc(x.n)), line = !my.p ? "Answer one question to join the race" : !up ? "You are first this week" : `${few(up.p - my.p + 1, "point")} to pass ${esc(up.n)}`;
    return `<div class="v n s-ranks">${hud(s)}<div class="hud"><h1 class="title">This week</h1><span class="mu" style="font-size:15px">New race on Saturday</span></div><div class="pod">${top.map(([r, x]) => bl("pod" + r, x ? (x.me ? "w" : H[r][1]) : "d", `<span class="big" style="--f:${H[r][2]}px">${r}</span><small style="overflow-wrap:anywhere">${x ? `${who(x)}<br>${fmt(x.p)}` : "Still open"}</small>`, `style="--h:${H[r][0]}px"`)).join("")}</div>${near.map((x, k) => { const l = lv(x.pts); return bl("rk" + k, `rk ${x.me ? "w" : "d"}`, `<span>${x.p ? x.r : ""}</span>${badge(l, x.me ? "#000" : undefined).replace("<text", x.me ? "<text style='fill:#fff'" : "<text")}<span>${who(x)}<small>${L[l].n}</small></span><span class="p">${fmt(x.p)}</span>`); }).join("")}${bt("card", "u", `<h2>${line}</h2>${start("Practise now")}`, `data-act="random" style="flex:1;gap:10px"`)}</div>${nav("ranks")}`;
  },
  titles: (s) => { const now = lv(s.pts); return `<div class="v k s-titles"><div class="hud">${rnd("me")}${pill(s)}</div><h1 class="title" style="margin:2px 4px 4px">The way to Super Shiny</h1>${[7, 6, 5, 4, 3, 2, 1, 0].map((l) => bl("t" + l, `tl ${l == now ? "now" : l > now ? "d lk" : "d"}`, `${badge(l, l == now ? "#000" : l > now ? "#3A3A3A" : undefined).replace("<text", l >= now ? `<text style='fill:${l == now ? "#fff" : "#A6A6A6"}'` : "<text")}<span>${L[l].n}</span><small>${l == now ? "You are here" : l < now ? "Done" : fmt(L[l].at)}</small>`, l == now ? `style="background-color:${L[l].c}"` : "")).join("")}</div>${nav("me", "dk")}`; },
  me: (s) => {
    const l = lv(s.pts), nx = L[l + 1], days = me.week.filter((d) => d.n).length, top = Math.max(1, ...me.week.map((d) => d.n)), K = me.topics.filter((t) => t.n >= 8).sort((a, b) => pct(b) - pct(a)), low = K.at(-1), T = K.length > 6 ? [...K.slice(0, 3), ...K.slice(-3)] : K, wd = (d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(d).getUTCDay()];
    return `<div class="v n s-me">${bt("t" + l, "", `<div style="display:flex;gap:16px;align-items:center"><div style="width:96px">${badge(l, "#000").replace("<text", "<text style='fill:#fff'")}</div><div style="flex:1"><h2 style="font-size:31px;margin-bottom:12px">${L[l].n}</h2>${track(nx ? (s.pts - L[l].at) / (nx.at - L[l].at) : 1)}<p style="margin-top:8px;font-weight:600">${nx ? `${fmt(nx.at - s.pts)} to ${nx.n}` : `${fmt(s.pts)} points`}</p></div></div>`, `data-go="titles" style="background-color:${L[l].c}"`)}${bl("day", "d", `<h3>${days ? `You practised ${few(days, "day")} out of 7` : "Your week starts here"}</h3><div class="wk" role="img" aria-label="Questions each day: ${me.week.map((x) => `${wd(x.d)} ${x.n}`).join(", ")}">${me.week.map((x) => `<div>${x.n}<b style="--h:${x.n ? Math.max(6, Math.round(x.n / top * 63)) : 4}px${x.n ? "" : ";background:var(--d2)"}"></b>${wd(x.d)}</div>`).join("")}</div>`)}${bl("weak", "d", K.length ? `<h3 style="margin-bottom:6px">${pct(low) < 80 ? `${cap(NAME[low.k])} needs you most` : "Every topic so far is above 80%"}</h3>${T.map((t) => `<div class="tb"><span>${cap(NAME[t.k])}</span>${track(pct(t) / 100, pct(t) >= 70 ? G : pct(t) >= 46 ? U : R)}<span>${pct(t)}%</span></div>`).join("")}<p style="margin-top:auto;padding-top:8px;font-size:14px;color:var(--mu)">Right answers, from your last 20 in each topic.</p>` : `<h3>Your topics show up here</h3><p style="margin-top:8px">Answer 8 questions in a topic to see how you do in it.</p>`, `style="flex:1"`)}<div class="two"><button class="btn q" style="min-height:50px;font-size:16px" data-act="sound">${on ? "Sound is on" : "Sound is off"}</button><button class="btn q" style="min-height:50px;font-size:16px" data-act="details">My details</button></div></div>${nav("me")}`;
  },
  mocks: (s) => `<div class="v n s-mocks">${hud(s)}<h1 class="title" style="margin:2px 4px">Six mocks</h1>${bl("exam", "r", `<h2 style="font-size:44px;letter-spacing:-.045em">4 to 15 January</h2><p style="margin-top:auto;font-size:18px">${me.can.mocks ? "Yours are included. We tell you on WhatsApp before each one. Offline mocks are at RH Home Centre, Farmgate." : "The mocks are not in your program yet."}</p>`, `style="flex:1.6"`)}<div class="two" style="flex:1">${bl("m1", "w", `<span class="big" style="--f:60px">75</span><p style="margin-top:auto">questions</p>`)}${bl("m2", "g", `<span class="big" style="--f:60px">60</span><p style="margin-top:auto">minutes</p>`)}</div>${bl("m3", "d", `<h3>A wrong answer costs half a mark</h3><p style="margin-top:6px">Right is 1. Blank is 0.</p>`)}${bl("m4", "d", `<h3>English needs 10 of 25</h3><p style="margin-top:6px">BUP asks for at least 40% in English to qualify.</p>`)}${me.can.mocks ? "" : `<a class="btn" href="${MAIN}">See the mocks</a>`}</div>${nav("mocks")}`,
};

/* ---- a set ---- */
/** Every set starts here: the student sets the time first. */
function choose(kind) {
  const n = kind == "build" ? st.n : kind == "weak" || kind == "fix" ? 15 : kind == "redo" ? Math.min(20, me.redo) : 5;
  st.plan = { kind, n, name: kind == "fix" ? `Fix-it set for ${st.rep.title}` : kind == "weak" ? `15 questions on ${me.focus.kind == "new" ? "new" : "your weak"} topics` : kind == "redo" ? `${few(n, "mistake")} to redo` : kind == "random" ? "5 random questions" : few(n, "question") };
  st.secs = Math.round(n * (keep.get("pace") ?? BUP)); BACK.time = scr; show("time", 560);
}
/** A step the student can feel: half a minute on short sets, more on long ones. */
function nudge(way) { const s = st.secs, n = st.plan.n, step = n < 4 ? 5 : s + way < 300 ? 30 : s + way < 1800 ? 60 : s + way < 7200 ? 300 : 600; st.secs = Math.max(Math.ceil(n * 5), Math.min(n * 200, way > 0 ? (Math.floor(s / step) + 1) * step : (Math.ceil(s / step) - 1) * step)); }
async function begin(kind, btn) {
  await wait(btn, async () => {
    const ask = kind == "build" ? choice(st) : null, x = kind == "open" ? await call("open", { set: me.open.id }) : await call("start", { kind, pace: keep.get("pace") ?? BUP, ...(kind == "build" ? { ask } : { paper: st.paper }), ...(kind == "fix" ? { mock: st.rep.id } : {}) });
    const qs = []; x.qs.forEach((q, k) => (qs[x.done + k] = q));
    Object.assign(st, { set: x.id, total: x.n, qs, i: x.done, log: x.log ?? [], run: x.run ?? 0, best: x.best ?? 0, got: x.got ?? 0, bonus: x.bonus ?? 0, won: null, picked: null, fresh: false, known: x.done + x.qs.length, extra: 0, base: 0, from: st.pts, rank: me.board.find((b) => b.me).r, kind: kind == "open" ? "random" : kind, ask, end: null });
    clock.load(x.id, x.left, x.secs); st.mark = clock.left; show("play", 600); clock.go();
  });
}
let loading = null;
/** Keeps the next questions ready, so tapping next never waits on good internet. */
function ahead() {
  if (loading || st.known >= st.total || st.known > st.i + 8) return loading ?? Promise.resolve();
  const set = st.set; return (loading = call("more", { set, from: st.known }, 1).then((r) => { if (st.set != set) return; r.qs.forEach((q, j) => (st.qs[r.from + j] = q)); st.known = r.from + r.qs.length; }).finally(() => (loading = null)));
}
/** Opens any question of the set: the next one, one that was skipped, or an old one to read again. The clock runs only on open ones. */
async function open(j, btn) {
  if (busy) return; thump(110, 80, .08); const left_ = st.log[j] == null;
  if (left_ && !clock.now()) return timeUp();
  if (!st.qs[j]) { await wait(btn, async () => { if (!left_) st.qs[j] = await call("look", { set: st.set, i: j }, 1); else { await ahead(); if (!st.qs[j]) throw { code: "far" }; } }); if (!st.qs[j]) return; }
  if (!left_) clock.halt();
  Object.assign(st, { i: j, picked: left_ ? null : st.qs[j].p, fresh: false, won: null, extra: 0, base: 0 }); show("play", 380); if (left_) clock.go(); ahead().catch(() => {});
}
/** The time is over: the set ends here. What was not reached is not counted as wrong. */
async function timeUp() {
  if (busy) return; busy = true; clock.halt(); clock.left = 0; mo?.stop(); thump(160, 45, .6, .3); buzz([60, 60, 120]); live.lastElementChild.style.pointerEvents = "none";
  try { await call("finish", { set: st.set }, 2); take(await call("home", {}, 1)); } catch (e) { fail(e); } finally { busy = false; }
  if (scr == "play") show(lv(st.pts) > lv(st.from) ? "level" : "done", 620);
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function pick(i, btn) {
  if (st.picked != null || busy) return; busy = true; const q = st.qs[st.i], h = live.lastElementChild, was = st.pts, t0 = performance.now(), B = $$(".opt", h);
  const had = clock.now(); if (!had) { busy = false; return timeUp(); } clock.halt(); const spent = Math.max(0, Math.round((st.mark ?? had) - had));
  mo?.stop(); btn.classList.add("pk", "wait"); thump(120, 90, .07); buzz(8); let r;
  // If the first try got through but its reply was lost, the server gives the same result again.
  try { r = await call("answer", { set: st.set, k: q.k, pick: i, ms: spent }, 1); } catch (e) { busy = false; btn.classList.remove("pk", "wait"); fail(e); if (["no_set", "wrong_place", "time_up"].includes(e.code)) { show("practice"); refresh(); } else if (scr == "play") clock.go(); return; }
  btn.classList.remove("wait"); if (r.pick != i) { btn.classList.remove("pk"); i = r.pick; btn = B[i]; }
  Object.assign(q, { a: r.a, w: r.w, x: r.x, p: r.pick, i: r.i }); st.mark = clock.left; st.fresh = true; st.log[st.i] = r.ok; st.run = r.run; st.best = Math.max(st.best, r.run); st.got += r.add; st.bonus += r.add - r.base; st.pts = r.total; st.extra = r.extra; st.base = r.base; me.pts = r.total; me.day = { ...me.day, ...r.day };
  st.won = [r.fast ? "Too fast to count. Read it first." : "", r.extra ? `${r.run} in a row, plus ${r.extra}.` : "", ...r.goals.map((g) => GOAL[g])].filter(Boolean).join(" ") || null;
  if (answered(st) >= st.total) st.end = call("home", {}, 1).then(take); else ahead().catch(() => {});
  await nap(Math.max(0, 110 - (performance.now() - t0))); if (live.lastElementChild != h) { busy = false; return; }
  /* the verdict lands on the block, then the block opens into the explanation */
  [...new Set([i, r.a])].forEach((k) => { const e = B[k], from = getComputedStyle(e).backgroundColor; e.classList.remove("pk"); e.classList.add(k == r.a ? "ok" : "no"); an(e, [{ backgroundColor: from }, { backgroundColor: getComputedStyle(e).backgroundColor }], 180); });
  if (r.ok) { an(btn, [{ scale: "1" }, { scale: "1.05", offset: .4 }, { scale: "1" }], 300); thump(170 * 2 ** (Math.min(st.run, 12) / 12), 75, .26, .24); buzz(r.extra ? [20, 40, 40] : 16); if (r.extra) { thump(90, 36, .6, .32, .12); flood(btn); } }
  else { an(btn, [{ translate: "0" }, { translate: "-7px", offset: .25 }, { translate: "5px", offset: .6 }, { translate: "0" }], 300); thump(92, 60, .18, .14); }
  const s = box(btn); await nap(r.extra ? 460 : 300); busy = false; if (live.lastElementChild != h) return;
  st.picked = i; const n = show("play", 480), num = $(".pts span", n); if (!r.add) return; num.textContent = fmt(was);
  fly(n, s, "+" + r.add, () => { count(num, was, st.pts, 350); an($(".pts", n), [{ scale: "1" }, { scale: "1.16", offset: .35 }, { scale: "1" }], 320); });
}
async function next(btn) {
  if (busy) return; const j = onward(st); if (j != null) return open(j, btn); thump(110, 80, .08);
  return wait(btn, async () => { try { await st.end; } catch { await call("home", {}, 1).then(take); } show(lv(st.pts) > lv(st.from) ? "level" : "done", 620); });
}
/** Closing a set keeps it. It waits on the practice screen. */
function close() { clock.halt(); const done = answered(st); if (done && done < st.total) me.open = { id: st.set, n: st.total, done }; else if (done) me.open = null; show("practice"); refresh(); }

/* ---- moving around ---- */
const BACK = { play: "practice", pmap: "play", time: "practice", build: "practice", done: "today", level: "done", titles: "me", practice: "today", mocks: "today", ranks: "today", me: "today", setup: "me" };
/** The phone's back button goes one screen back instead of leaving the site. */
function trail() { $("#say").classList.remove("on"); if (BACK[scr] && !(scr == "setup" && !me.nick) && !history.state?.in) history.pushState({ in: 1 }, ""); }
addEventListener("popstate", () => { if (inRoom() && M.demo) { quit(); show("mocks", 560); } else if (inRoom()) { history.pushState({ in: 1 }, ""); if (scr != "mmap") show("mmap", 420); } else if (scr == "play") close(); else if (scr == "pmap") open(st.i); else if (BACK[scr] && !(scr == "setup" && !me.nick)) show(BACK[scr]); else if (scr == "today") history.back(); });
function go(to) {
  if (to == scr) return; if (scr == "play" || scr == "pmap") return close();
  if (to == "build" && scr == "practice") Object.assign(st, { subj: !me.can.m ? "e" : me.can.e ? "b" : "m", topics: [], level: "mixed", n: 10 });
  show(to); if (to == "today" || to == "ranks") refresh();
}
function details() { st.f = { paper: me.paper, nick: me.nick ?? "" }; show("setup"); }
const enter = () => (me.nick ? show("today", scr == "boot" ? 0 : 560) : (st.f = { paper: me.applying == "BUP BBA General" ? "BBA" : me.paper, nick: me.nick ?? "" }, show("setup")));

live.addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target, b = $(".btn", f), val = (n) => f.elements[n].value; document.activeElement?.blur();
  if (f.dataset.form == "sign") wait(b, async () => { st.phone = val("phone"); const r = await call("in", { phone: val("phone"), code: val("code") }); token = r.token; keep.set("token", token); take(r.me); st.paper = me.paper; thump(150, 60, .3, .2); enter(); });
  else wait(b, async () => { take(await call("setup", { paper: st.f.paper, nick: val("nick") })); st.paper = me.paper; thump(150, 60, .3, .2); show("today", 560); });
});
live.addEventListener("input", (e) => {
  if (e.target.name == "nick") { st.f.nick = e.target.value; $(".btn", live.lastElementChild).disabled = !(st.f.nick.trim().length > 1); return; }
  if (!e.target.matches(".num")) return; const v = e.target.value.replace(/[০-৯]/g, (d) => d.charCodeAt(0) - 0x9e6).replace(/\D/g, ""); e.target.value = v; st.n = v === "" ? 0 : Math.max(1, +v); const h = live.lastElementChild;
  $$(".qk button", h).forEach((b) => b.classList.toggle("on", b.dataset.set == "n:" + st.n)); $("[data-mix]", h).innerHTML = mixBar(st); $("[data-less]", h).textContent = lessText(st); const b = $('[data-act="build"]', h); b.disabled = !st.n;
});
live.addEventListener("keydown", (e) => { if (e.key == "Enter" && e.target.matches(".num")) e.target.blur(); });
/* On a computer: A to D or 1 to 4 answers, Enter moves on. */
addEventListener("keydown", (e) => { if (scr != "play" || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const h = live.lastElementChild, k = "abcde".indexOf(e.key.toLowerCase()), i = k >= 0 ? k : "12345".indexOf(e.key); if (st.picked == null && i >= 0 && e.key.length == 1) $(`[data-pick="${i}"]`, h)?.click(); else if (st.picked != null && e.key == "Enter" && document.activeElement?.tagName != "BUTTON") $('[data-act="next"]', h)?.click(); });
live.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
  if (d.pick != null) return pick(+d.pick, b);
  if (d.pickf) { const [k, v] = d.pickf.split(":"); st.f[k] = v; thump(125, 85, .07); return same(); }
  if (d.step) { st.n = Math.max(1, Math.min(999, (st.n || 0) + +d.step * (st.n >= 50 && !(st.n == 50 && d.step < 0) ? 10 : st.n >= 10 && !(st.n == 10 && d.step < 0) ? 5 : 1))); thump(d.step > 0 ? 130 : 100, 80, .07); return same(); }
  if (d.tick) { nudge(+d.tick); thump(d.tick > 0 ? 130 : 100, 80, .07); return same(); }
  if (d.pace) { st.secs = st.plan.n * +d.pace; thump(125, 85, .07); return same(); }
  if (d.topic) { const T = tops(st).map((t) => t[0]); st.topics = d.topic == "all" ? [] : st.topics.includes(d.topic) ? st.topics.filter((x) => x != d.topic) : [...st.topics, d.topic]; if (st.topics.length == T.length) st.topics = []; thump(st.topics.includes(d.topic) ? 130 : 95, 80, .07); return same(); }
  if (d.set) { const [k, v] = d.set.split(":"); st[k] = k == "n" ? +v : v; if (k == "subj") st.topics = []; if (k == "paper") { me.paper = v; call("setup", { paper: v, quiet: true }).catch(() => {}); } thump(125, 85, .07); return same(); }
  if (d.act) {
    if (d.act == "next") return next(b);
    if (d.act == "to") return open(+d.i, b);
    if (d.act == "map") { if (busy) return; thump(110, 80, .08); clock.halt(); return show("pmap", 420); }
    thump(110, 70, .1);
    if (d.act == "flag") { const q = st.qs[st.i]; return wait(b, async () => { await call("report", { set: st.set, i: q.i ?? st.i }, 1); q.told = 1; b.disabled = true; b.textContent = "Thank you. We will check it."; }); }
    if (d.act == "sound") { on = !on; keep.set("sound", on); if (on) thump(150, 70, .2); return same(); }
    if (d.act == "details") return details();
    if (d.act == "out") return wait(b, async () => { await call("out"); leave(); });
    if (d.act == "go") { keep.set("pace", st.secs / st.plan.n); return begin(st.plan.kind, b); }
    if (d.act == "again") { Object.assign(st, { subj: me.last.subj, topics: me.last.topics, level: me.last.level, n: me.last.n, paper: me.last.paper }); return choose("build"); }
    if (d.act == "repeat") return begin(st.kind == "redo" && !me.redo ? "random" : st.kind, b);
    if (d.act == "demo") return show("mdemo", 560);
    if (d.act == "mock") { st.mock = me.mocks.list.find((x) => ["back", "open"].includes(stage(x)))?.id; st.vow = false; return show(st.mock ? "mrules" : "mocks", 560); }
    return d.act == "open" ? begin("open", b) : choose(d.act);
  }
  if (d.go) { if (busy) return; thump(105, 80, .08); go(d.go); }
});
let wide = innerWidth; addEventListener("resize", () => { if (mo || document.activeElement?.matches("input") && innerWidth == wide) return; wide = innerWidth; fit(live.lastElementChild); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && token && me && NAV.includes(scr)) refresh(); });

/* ---- open ---- */
/* The mock room. Black, grey and white, no sound, no points. The rules are kept by the server: this file only shows them and reports what it sees. */
Object.assign(WORDS, { no_mock: "This mock is not here.", mock_early: "This mock is not open yet.", mock_demo: "Do the demo mock first.", mock_late: "The doors have closed for this mock.", mock_over: "This mock is over.", other_device: "This mock is open on your other phone. Go on there, or sign out there first.", no_results: "The results are not out yet." });
Object.assign(BACK, { mrules: "mocks", mdone: "mocks", mres: "mocks", mdemo: "mocks", mdemoend: "mocks", mrep: "mres", mall: "mres", mq: "mall" });
const ROOM = ["mock", "mmap", "mend"], SECS = { english: "English", gk: "General knowledge", maths: "Maths and analytical" };
let M = null, cover = null, away = null, fsAt = 0, link = Promise.resolve();
const inRoom = () => !!M && ROOM.includes(scr);
/* the server's clock, so a phone with the wrong time still opens the mock at the right moment */
const nowS = () => Date.now() + (me?.skew ?? 0), T_ = (t) => Date.parse(t);
const at = (t, long) => new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", ...(long ? { weekday: "short", day: "numeric", month: "short" } : {}), hour: "numeric", minute: "2-digit", hour12: true }).replace(/\b(am|pm)\b/, (x) => (x == "am" ? "a.m." : "p.m.")).replace(/ (?=[ap]\.m\.)/, "\u00a0");
const mocks = () => me?.mocks?.list ?? [], mockOf = (id) => mocks().find((m) => m.id == id), num1 = (n) => String(Math.round(n * 100) / 100);
function stage(m) {
  const n = nowS(); if (m.results && n >= T_(m.results) && n > T_(m.ends)) return "results"; if (m.mine == "done") return "done"; if (n >= T_(m.ends)) return "done";
  if (m.mine == "open") return "back"; if (n >= T_(m.late)) return "missed"; return n >= T_(m.opens) ? "open" : "soon";
}
/* What a card says. One line: the times are on the mock's own page. */
const day_ = (t) => { const d = (x) => new Date(x).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", day: "numeric", month: "short" }).replace(",", ""); return d(T_(t)) == d(nowS()) ? `Today, ${at(t)}` : d(T_(t)); };
const STAGE = { results: (m) => (m.mark == null ? "See the ranking" : `<b class="mark">${num1(m.mark)}</b>`), done: () => "Results soon", missed: () => "Doors closed", back: () => "Go back in", open: () => "Open now", soon: (m) => day_(m.opens) };
const WHEN = { back: (m) => `Ends ${at(m.ends)}`, open: (m) => `Doors close ${at(m.late)}`, soon: (m) => `Opens ${at(m.opens, 1)}` };
const soonV = V.mocks;
/* Four kinds of card: a result carries the mark, a wait is dimmed, the next mock is the only filled one, later ones are outlines. */
V.mocks = (s) => {
  if (!me.can.mocks) return soonV(s); const ready = me.mocks?.demo, demo = (c, t, p) => bt("demo", `mk ${c}`, `<span><h2>${t}</h2><p>${p}</p></span>${ic("play")}`, `data-mk="demo"`), again = `<button class="again" data-mk="demo">Do the demo mock again</button>`;
  if (!mocks().length) { const x = document.createElement("template"); x.innerHTML = soonV(s); x.content.querySelector("[data-m=m4]").outerHTML = ready ? again : demo("u", "Do the demo mock", "4 minutes. You need it before your first mock."); return x.innerHTML; }
  const L_ = mocks(), hot = L_.find((m) => ["back", "open"].includes(stage(m))) ?? L_.find((m) => stage(m) == "soon");
  return `<div class="v n s-hub">${hud(s)}<h1 class="title" style="margin:2px 4px">Mocks</h1>${ready ? "" : demo("w hi", "Demo mock first", "4 minutes. Do it once.")}${L_.map((m) => {
    const k = stage(m), next = m == hot, big = next && ready, off = ["done", "missed"].includes(k), look = next ? `${k == "soon" ? "u" : "r"} ${big ? "hi" : ""}` : k == "results" ? "d" : off ? "d wt" : "d lt";
    return bl("mk" + m.id, `mk one ${look}`, `<span><${big ? "h2" : "h3"}>${esc(m.title)}</${big ? "h2" : "h3"}><p>${STAGE[k](m)}</p></span>${off ? ic("clock") : ic("play")}`, off ? "" : `data-mk="${k == "results" ? "res" : "rules"}" data-id="${m.id}"`, off ? "div" : "button");
  }).join("")}${ready ? again : ""}</div>${nav("mocks")}`;
};
V.mrules = (s) => {
  const m = mockOf(s.mock), k = stage(m), R = [[`${m.mins == 60 ? "One hour" : `${m.mins} minutes`}, same for everyone`, `It ends at ${at(m.ends)}, even if you start late.`], ["Leave the page and that question locks", "A call or a message counts too, so turn on Do Not Disturb. Leave a 4th time and you get no rank."], ["One phone, one try", "Your name is on every question. We also check your timing and compare it with your practice."], ["Wrong costs half a mark", "Right is 1, blank is 0. You can go back and change answers."]];
  return `<div class="v k s-rules"><div class="hud">${rnd("mocks")}<b style="font-size:16px">${WHEN[k]?.(m) ?? ""}</b></div><h1 class="title">${esc(m.title)}</h1>${R.map(([h, p], i) => bl("ru" + i, "d", `<h3>${h}</h3><p>${p}</p>`)).join("")}${bt("vow", `${s.vow ? "w" : "d"} vow`, `<i class="tick">${s.vow ? `<svg class="ic" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>` : ""}</i><span>I will do this alone. No AI, no notes, no help.</span>`, `data-mk="vow" role="checkbox" aria-checked="${!!s.vow}"`)}${me.mocks.demo || k == "back" ? "" : `<button class="btn" data-m="card" data-mk="demo">Do the demo first</button>`}<button class="btn" ${me.mocks.demo || k == "back" ? "" : "hidden"} data-m="card" data-mk="go" ${s.vow && k != "soon" ? "" : "disabled"}>${k == "soon" ? `Opens in <span data-till style="margin-left:.3em">${mmss(T_(m.opens) - nowS())}</span>` : k == "back" ? "Go back in" : "Start the mock"}</button></div>`;
};
const tl = () => Math.max(0, M.end - Date.now()), mclk = () => `<div class="clk ${tl() < 3e5 ? "low" : ""}" data-t="clk" role="timer" aria-label="Time left">${ic("clock")}<b>${mmss(tl())}</b></div>`;
const saved = () => (M.wait.size ? (M.off ? "No internet. Still trying" : "Saving") : "Saved");
/* Questions are drawn inside a sealed box: copy tools and page readers that grab the page's text find nothing. */
V.mock = () => {
  const q = M.qs[M.i], x = M.map[M.i], n = M.map.length, z = q.q.length + (q.p?.length ?? 0), f = z < 70 ? 30 : z < 130 ? 25 : z < 220 ? 21 : z < 340 ? 18 : 16, sm = short(q);
  sealed = { p: q.p ?? "", q: q.q, ...Object.fromEntries(q.o.map((t, i) => ["o" + i, t])) };
  return `<div class="v s-play s-mock"><div class="hud"><button class="rnum" data-mk="map" data-t="who" aria-label="All questions">${M.i + 1} of ${n}${ic("today").replace(/d="[^"]+"/, GRID)}</button>${mclk()}</div><div class="rw mu"><span>${SECS[x.s]}</span><span data-saved>${saved()}</span></div>${bl("card", "d qc", `${q.p ? `<p class="qt psg" data-seal="p" style="--f:${Math.min(f, 17)}px"></p>` : ""}<p class="qt" data-seal="q" style="--f:${f}px"></p>`)}<div class="opts ${sm ? "og" : ""}" style="--o:${Math.max(16, Math.min(25, Math.floor(200 / word(q.o))))}px">${q.o.map((_, i) => bt("o" + i, `opt ${x.a == i ? "w" : "d"}`, `<em>${"ABCDE"[i]}</em><span data-seal="o${i}"></span>`, `data-mk="pick" data-i="${i}" data-f="o${i}" aria-pressed="${x.a == i}" ${x.l ? "disabled" : ""}`)).join("")}</div>${x.l ? `<p class="less">Locked, because you left the page here.</p>` : ""}<div class="two ft"><button class="btn q" data-mk="to" data-i="${M.i - 1}" ${M.i ? "" : "disabled"}>Back</button><button class="btn" data-mk="${M.i + 1 < n ? "to" : "map"}" data-i="${M.i + 1}">${M.i + 1 < n ? (x.a == null && !x.l ? "Skip" : "Next") : "All questions"}</button></div></div>`;
};
V.mmap = () => {
  const by = [...new Set(M.map.map((x) => x.s))], done = M.map.filter((x) => x.a != null).length;
  return `<div class="v s-map"><div class="hud"><h1 class="title">${done} of ${M.map.length}</h1>${mclk()}</div><div class="tops">${by.map((k) => `<h3>${SECS[k]}</h3><div class="cells">${M.map.map((x, i) => (x.s == k ? `<button class="${x.a != null ? "on" : ""} ${x.l ? "lk" : ""} ${i == M.i ? "me" : ""}" data-mk="to" data-i="${i}" aria-label="Question ${i + 1}, ${x.a != null ? "answered" : "blank"}${x.l ? ", locked" : ""}">${i + 1}</button>` : "")).join("")}</div>`).join("")}</div><p class="less">White is answered. Crossed out is locked.</p><div class="two"><button class="btn q" data-mk="end">Finish</button><button class="btn" data-mk="to" data-i="${M.i}">Carry on</button></div></div>`;
};
V.mend = () => { const b = M.map.filter((x) => x.a == null).length; return `<div class="v s-end"><div class="hud"><span></span>${mclk()}</div>${bl("card", "d", `<h2>Finish the mock?</h2><p style="margin-top:12px;font-size:19px">${b ? `${few(b, "question")} still blank.` : "Every question is answered."} You can't come back in after this.</p>`, `style="flex:1;justify-content:center"`)}<div class="two"><button class="btn q" data-mk="finish">Finish</button><button class="btn" data-mk="to" data-i="${M.i}">Carry on</button></div></div>`; };
V.mdone = (s) => { const m = mockOf(s.mock); return `<div class="v s-end">${bl("card", "u", `<h2 style="font-size:52px;letter-spacing:-.045em">Handed in</h2><p style="margin-top:12px;font-size:19px">${m?.results ? `Your result and the ranking open ${at(m.results, 1)}.` : "Your result and the ranking open here soon. We tell you on WhatsApp."}</p>`, `style="flex:1;justify-content:center"`)}<button class="btn" data-go="mocks">Done</button></div>`; };
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
V.mres = (s) => {
  const r = s.res, me_ = r.mine, B = r.board, S = me_ ? Object.keys(SECS).filter((k) => me_.sections?.[k]).map((k) => [k, me_.sections[k]]) : [], of = S.reduce((a, [, x]) => a + (x.of ?? 0), 0), en = me_?.sections?.english, row = (x, c, who, r_) => bl(c, `rk ${x ? "w" : "d"}`, `<span class="pl">${r_ ?? ""}</span><span>${who}</span>`, "");
  const line = (r_, n, t, mine, extra = "") => `<div class="b rk ${mine ? "w" : "d"}" ${mine ? "data-mine" : ""}><span class="pl">${r_ ?? ""}</span><span>${n}${extra ? `<small>${extra}</small>` : ""}</span><span class="p">${num1(t)}</span></div>`;
  const rows = B.map((x) => [x.t, line(x.r + (me_?.online && me_.r && x.t < me_.total ? 1 : 0), x.me ? "You" : esc(x.n), x.t, x.me)]); if (me_?.online) { const i = rows.findIndex(([t]) => t <= me_.total), k = i < 0 ? rows.length : i; rows.splice(k, 0, [me_.total, line(me_.r, "You", me_.total, true, me_.r ? "" : "No rank, you left more than 3 times")]); }
  return `<div class="v k s-res"><div class="hud">${rnd("mocks")}<b style="font-size:18px">${esc(r.title)}</b></div>${me_ ? bl("card", "u", `<div style="display:flex;align-items:baseline;gap:10px"><span class="big" style="--f:76px">${num1(me_.total)}</span>${of ? `<span style="font-weight:600;font-size:20px">of ${of}</span>` : ""}</div>${me_.online && me_.r ? `<p style="margin-top:6px;font-weight:600;opacity:1">${nth(me_.r)} place next to the offline students</p>` : ""}<div class="secs">${S.map(([k, x]) => `<div><b>${num1(x.m)}</b>${k == "gk" ? "GK" : k == "maths" ? "Maths" : SECS[k]}</div>`).join("")}</div>${en?.of ? `<p style="margin-top:12px">${en.m >= en.of * .4 ? "You passed the 40% English minimum." : "English is under the 40% minimum. Start there."}</p>` : ""}`) : bl("card", "d", `<h2>You did not sit this one</h2><p style="margin-top:8px">Here is how the others did.</p>`)}${me_ ? `<div class="two rb"><button class="btn" data-mk="rep">Your report</button>${me_.online || me_.answers ? `<button class="btn q" data-mk="all">Every answer</button>` : ""}</div>` : ""}<h3 style="margin:6px 4px 0">Ranking</h3><div class="tops list">${rows.map((x) => x[1]).join("") || `<p class="mu" style="padding:8px 4px">Nobody is on the ranking yet.</p>`}</div></div>${nav("mocks", "dk")}`;
};

/* ---- the report ----
   One screen, one finding, one picture. Every headline is written from this student's own numbers. */
const nameOf = (k) => NAME[k] ?? { ...SECS, gk: "GK", english: "English" }[k] ?? k, secName = { english: "English", gk: "GK", maths: "Maths" }, marks = (n) => `${num1(n)} mark${n == 1 ? "" : "s"}`, inMin = (ms) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m} min${s % 60 ? ` ${s % 60} s` : ""}` : `${s} s`; };
const many_ = (n, w) => `${n} ${w}${n == 1 ? "" : "s"}`;
const row_ = (name, v, right, c, note = "") => `<div class="hb"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${right}</b><div class="track"><b style="transform:scaleX(${Math.max(.015, Math.min(1, v))});background:${c}"></b></div></div>`;
function pages(R) {
  const P = [], S = R.mine.sections ?? {}, q = R.qs, had = R.all.filter((m) => m.total != null), at_ = had.findIndex((m) => m.id == R.id), old = had[at_ - 1], up = old && R.mine.total - old.total;
  if (old) { const top = Math.max(10, ...had.map((m) => m.total)); P.push(["up", up > 0 ? "g" : "d", up > 0 ? `You went up ${marks(up)}` : up < 0 ? `You went down ${marks(-up)}` : "The same mark as last time", `<div class="bars">${R.all.map((m) => `<div><strong style="--f:${m.id == R.id ? 44 : 26}px">${m.total == null ? "" : num1(m.total)}</strong><b class="${m.id == R.id ? "me" : ""} ${m.total == null ? "no" : ""}" style="--h:${m.total == null ? 3 : Math.max(5, m.total / top * 100)}%"></b><small>${esc(m.title.replace(/^Mock /, ""))}</small></div>`).join("")}</div>`, `${esc(old.title)} was ${num1(old.total)}. This one is ${num1(R.mine.total)}.`]); }
  const en = S.english, need = en?.of * .4; const enP = en?.of && ["en", en.m >= need ? "u" : "r", en.m >= need ? (en.m == need ? "English is just enough" : `English is safe, by ${marks(en.m - need)}`) : `English is ${marks(need - en.m)} short`, `<div class="gauge"><b style="left:${need / en.of * 100}%">BUP needs ${num1(need)}</b><div class="track"><b style="transform:scaleX(${Math.max(0, en.m) / en.of})"></b><i style="left:${need / en.of * 100}%"></i></div><strong>${num1(en.m)}<small>out of ${en.of}</small></strong></div>`, en.m >= need ? "BUP asks for at least 40% in English to qualify." : "Under 40% in English, BUP does not count the rest. Fix this first."];
  if (q.length) {
    const r = q.filter((x) => x.me === x.a).length, b = q.filter((x) => x.me == null).length, w = q.length - r - b, n = q.length;
    P.push(["w", w ? "r" : "g", w ? `Wrong answers took ${marks(w / 2)} from you` : "No marks lost to wrong answers", `<div class="stack"><i class="k" style="flex:${r}"></i><i class="h" style="flex:${w}"></i><i class="o" style="flex:${b}"></i></div><div class="tri"><div><strong>${r}</strong>right</div><div><strong>${w}</strong>wrong</div><div><strong>${b}</strong>blank</div></div>`, w ? `${r} minus ${num1(w / 2)} is ${num1(r - w / 2)}. If you can't rule out two options, leave it blank.` : b ? `${few(b, "blank")} left marks on the table. Guess when you can rule out two options.` : "Every question answered, every one right."]);
    const T = [...R.topics].sort((x, y) => y.r / y.n - x.r / x.n || y.n - x.n), best = T.filter((x) => x.n > 1 && x.r / x.n >= .5).slice(0, 2);
    P.push(["t", "d", best.length ? `Strongest in ${list(best.map((x) => nameOf(x.k)))}` : "No strong topic yet", `<div class="hbs tight">${T.map((x) => row_(cap(nameOf(x.k)), x.r / x.n, `${x.r} of ${x.n}`, x.r / x.n >= .7 ? "var(--g)" : x.r / x.n >= .4 ? "#fff" : "var(--r)")).join("")}</div>`, ""]);
    const secs = Object.keys(SECS).filter((s) => q.some((x) => x.s == s)).map((s) => { const z = q.filter((x) => x.s == s); return { s, n: z.length, ms: z.reduce((a, x) => a + x.ms, 0) }; }), all = secs.reduce((a, x) => a + x.ms, 0);
    if (all > 0) { const big = secs.reduce((a, x) => (x.ms > a.ms ? x : a)), slow = q.map((x, i) => [x, i]).filter(([x]) => x.me !== x.a).sort((x, y) => y[0].ms - x[0].ms)[0], pace = R.mins * 6e4 / n; P.push(["time", "w", `${secName[big.s]} took ${Math.round(big.ms / 6e4) || 1} of your ${Math.round(all / 6e4) || 1} minutes`, `<div class="hbs">${secs.map((x) => row_(secName[x.s], x.ms / all, inMin(Math.round(x.ms / 6e4) * 6e4 || x.ms), "#000", `${Math.round(x.ms / x.n / 1000)} s each`)).join("")}</div>`, `The paper gives you ${Math.round(pace / 1000)} seconds a question.${slow && slow[0].ms > pace * 1.5 ? ` Question ${slow[1] + 1} took ${inMin(slow[0].ms)} for no mark.` : ""}`, slow && slow[0].ms > pace * 1.5 ? `<button class="go" data-mk="q" data-i="${slow[1]}" data-show="all">See question ${slow[1] + 1}</button>` : ""]); }
    if (all > 0) {
      const S_ = secs.filter((x) => x.ms > 5000).map((x) => { const z = q.filter((y) => y.s == x.s), r_ = z.filter((y) => y.me === y.a).length, w_ = z.filter((y) => y.me != null && y.me !== y.a).length; return { ...x, p: r_ + w_ ? r_ / (r_ + w_) : 0, e: (r_ - w_ / 2) / (x.ms / 6e4) }; }).sort((x, y) => y.e - x.e), top = S_[0], low = S_.at(-1);
      if (S_.length > 1 && top.e > 0) P.push(["eff", "u", `${secName[top.s]} gave you the most for your time`, `<div class="hbs">${S_.map((x) => row_(secName[x.s], x.e / top.e, num1(Math.round(x.e * 10) / 10), "#000", `${Math.round(x.p * 100)}% right, ${Math.round(x.ms / x.n / 1000)} s each`)).join("")}</div>`, `Marks earned per minute. ${low.e <= 0 ? `${secName[low.s]} earned nothing for its time.` : top.e / low.e >= 1.5 ? `A minute on ${secName[top.s]} paid about ${num1(Math.round(top.e / low.e * 2) / 2)} times as much as one on ${secName[low.s]}.` : "All your sections paid about the same."}`]);
      // Only answered questions: how often each length of thinking ended in the right answer.
      const B_ = [["Under 30 s", 0, 3e4], ["30 s to 1 min", 3e4, 6e4], ["1 to 2 min", 6e4, 12e4], ["Over 2 min", 12e4, 1e12]].map(([t, a, z]) => { const y = q.filter((x) => x.me != null && x.ms >= a && x.ms < z); return { t, n: y.length, p: y.length ? y.filter((x) => x.me === x.a).length / y.length : 0 }; }).filter((x) => x.n), fair = B_.filter((x) => x.n >= 4), hi = fair.length > 1 && fair.reduce((a, x) => (x.p > a.p ? x : a)), lo = hi && fair.reduce((a, x) => (x.p < a.p ? x : a)), av = (f) => { const y = q.filter((x) => x.me != null && f(x)); return y.length ? Math.round(y.reduce((a, x) => a + x.ms, 0) / y.length / 1000) : null; }, ra = av((x) => x.me === x.a), wa = av((x) => x.me !== x.a);
      if (hi) P.push(["fast", "d", hi.p - lo.p < .1 ? "Speed did not change your accuracy" : lo == fair.at(-1) ? "Your slowest answers were your weakest" : lo == fair[0] ? "Your quickest answers were your weakest" : `Answers of ${lo.t} were your weakest`, `<div class="hbs">${B_.map((x) => row_(x.t, x.p, `${Math.round(x.p * 100)}% right`, hi.p - lo.p < .1 ? "#fff" : x == hi ? "var(--g)" : x == lo ? "var(--r)" : "#fff", many_(x.n, "answer"))).join("")}</div>`, ra != null && wa != null ? `A right answer took you ${ra} s, a wrong one ${wa} s.` : ""]);
      // The exam in four equal parts, by when each answer was given.
      const T_ = R.used ?? 0, F = T_ > 24e4 ? [0, 1, 2, 3].map((k) => { const y = q.filter((x) => x.me != null && x.at != null && Math.min(3, Math.max(0, Math.floor(x.at / T_ * 4))) == k); return { n: y.length, r: y.filter((x) => x.me === x.a).length, m: y.filter((x) => x.s == "maths").length }; }) : [], end = F[3], bef = F.slice(0, 3).reduce((a, x) => ({ n: a.n + x.n, r: a.r + x.r }), { n: 0, r: 0 }), most_ = Math.max(1, ...F.map((x) => x.n)), unseen = q.filter((x) => x.me == null && !x.ms).length;
      if (end?.n >= 3 && bef.n >= 6) { const d = end.r / end.n - bef.r / bef.n, last = Math.round(T_ / 24e4); P.push(["late", "w", d < -.12 ? `The last ${last} minutes were your weakest` : d > .12 ? `You finished strong` : "You held steady to the end", `<div class="qrt">${F.map((x, i) => `<div><strong>${x.r}<small> of ${x.n}</small></strong><b style="--h:${x.n / most_ * 100}%"><i style="height:${x.n ? x.r / x.n * 100 : 0}%"></i></b><span>${i ? `${Math.round(T_ / 24e4 * i)} to ${Math.round(T_ / 24e4 * (i + 1))} min` : `First ${last} min`}</span></div>`).join("")}</div>`, `Black is right. ${Math.round(end.r / end.n * 100)}% right at the end, ${Math.round(bef.r / bef.n * 100)}% before.${unseen ? ` You never opened ${many_(unseen, "question")}.` : end.m / end.n > .6 ? " Most of the last ones were maths." : ""}`]); }
      const C = q.filter((x) => x.f != null && x.me !== x.f), v_ = (p, x) => (p == null ? 0 : p === x.a ? 1 : -.5), net = C.reduce((a, x) => a + v_(x.me, x) - v_(x.f, x), 0), up_ = C.filter((x) => x.me === x.a).length, dn = C.filter((x) => x.f === x.a).length;
      if (C.length) P.push(["chg", net > 0 ? "g" : net < 0 ? "r" : "d", net > 0 ? `Changing answers won you ${marks(net)}` : net < 0 ? `Changing answers cost you ${marks(-net)}` : "Changing answers made no difference", `<div class="tri vast"><div><strong>${up_}</strong>became right</div><div><strong>${dn}</strong>were right at first</div><div><strong>${C.length - up_ - dn}</strong>never right</div></div>`, net < 0 ? "Your first choice was often better. Change it only when you find a real mistake." : net > 0 ? "Checking again worked for you. Keep some minutes for it." : `You changed ${many_(C.length, "answer")}.`]);
    }
    const L3 = R.topics.filter((x) => x.lost).slice(0, 3), W = ["", "One topic", "Two topics", "Three topics"]; if (L3.length) P.push(["weak", "d", `${W[L3.length]} cost you the most`, `<div class="hbs">${L3.map((x, i) => row_(cap(nameOf(x.k)), x.lost / L3[0].lost, marks(x.lost), ["var(--r)", "var(--u)", "#fff"][i], [x.w && `${x.w} wrong`, x.b && `${x.b} blank`].filter(Boolean).join(", "))).join("")}</div>`, R.fix.length ? `Your fix-it set has 15 questions on ${list(R.fix.map(nameOf))}.${L3.some((x) => x.k == "gk") ? " GK has no practice set yet." : ""}` : "", R.fix.length ? `<button class="go" data-mk="fix">${ic("play")}Start the fix-it set</button>` : ""]);
  }
  if (enP) P.splice(en.m < need ? 0 : Math.min(P.length, old ? 2 : 1), 0, enP); return P;
}
V.mrep = (s) => { const P = pages(s.rep), i = Math.min(s.pg, P.length - 1), [k, c, h, pic, foot, extra = ""] = P[i] ?? ["none", "d", "Nothing to report yet", "", ""], last = i >= P.length - 1; return `<div class="v s-rep"><div class="hud">${rnd("mres", "x")}<div class="stp">${P.map((_, j) => `<b class="${j <= i ? "on" : ""}"></b>`).join("")}</div></div>${bl("card", `${c} story p-${k}`, `<h2>${h}</h2><div class="pic">${pic}</div>${foot ? `<p class="ft_">${foot}</p>` : ""}${extra}`)}<div class="two ft"><button class="btn q" data-mk="pg" data-i="${i - 1}" ${i ? "" : "disabled"}>Back</button>${last ? (s.rep.qs.length ? `<button class="btn" data-mk="all">Every answer</button>` : `<button class="btn" data-go="mres">Done</button>`) : `<button class="btn" data-mk="pg" data-i="${i + 1}">Next</button>`}</div></div>`; };
const kindOf = (x) => (x.me == null ? "b" : x.me === x.a ? "r" : "w"), picked_ = () => st.rep.qs.map((x, i) => [x, i]).filter(([x]) => st.show == "all" || kindOf(x) == st.show);
V.mall = (s) => { const q = s.rep.qs, n = (k) => q.filter((x) => kindOf(x) == k).length, by = [...new Set(q.map((x) => x.s))], L_ = picked_(); return `<div class="v s-all"><div class="hud">${rnd("mres")}<b style="font-size:18px">${esc(s.rep.title)}</b></div><h1 class="title">Every answer</h1>${seg("show", [["w", `${n("w")} wrong`], ["b", `${n("b")} blank`], ["r", `${n("r")} right`], ["all", "All"]], s.show, "four")}<div class="tops">${by.map((k) => { const z = L_.filter(([x]) => x.s == k); return z.length ? `<h3>${SECS[k]}</h3><div class="cells">${z.map(([x, i]) => `<button class="k-${kindOf(x)}" data-mk="q" data-i="${i}" aria-label="Question ${i + 1}, ${{ r: "right", w: "wrong", b: "blank" }[kindOf(x)]}">${i + 1}</button>`).join("")}</div>` : ""; }).join("") || `<p class="mu" style="padding:12px 4px">Nothing here.</p>`}</div><p class="less">Tap a number to see the question, the right answer and why.</p></div>`; };
V.mq = (s) => {
  const i = s.qi, x = s.rep.qs[i], k = kindOf(x), L_ = picked_().map((y) => y[1]), j = L_.indexOf(i), z = x.q.length + (x.p?.length ?? 0), f = z < 70 ? 28 : z < 130 ? 24 : z < 220 ? 20 : z < 340 ? 17 : 16, A = "ABCDE", sm = short(x), go = (n, t, q) => `<button class="btn ${q}" data-mk="q" data-i="${n}" ${n == null ? "disabled" : ""}>${t}</button>`, right = bl("o" + x.a, "g", `<small>${k == "r" ? "You chose" : "It is"} ${A[x.a]}</small><span>${esc(x.o[x.a])}</span>`);
  return `<div class="v s-play s-mq"><div class="hud">${rnd(BACK.mq)}<b style="font-size:18px">Question ${i + 1}</b></div><div class="rw mu"><span>${cap(nameOf(x.k))}</span><span>${s.rep.mine.online ? inMin(x.ms) : ""}</span></div>${bl("card", "u qc sh", `${x.p ? `<p class="qt psg" style="--f:16px;color:#000!important">${esc(x.p)}</p>` : ""}<p class="qt" style="--f:${f}px">${esc(x.q)}</p>`)}<div class="two pr ${sm ? "" : "lg"}" style="--o:${word([x.o[x.me ?? x.a], x.o[x.a]]) > 9 ? 16 : 19}px">${k == "w" ? bl("o" + x.me, "r", `<small>You chose ${A[x.me]}</small><span>${esc(x.o[x.me])}</span>`) : k == "b" ? bl("ob", "d", `<small>${x.l ? "Locked" : "You left it"}</small><span>Blank</span>`) : ""}${right}</div>${bl("panel", "d ans", `<h2>${{ r: "Right, plus 1", w: "Wrong, minus half", b: "Blank, 0" }[k]}</h2><div class="ex">${esc(x.x || "No explanation for this one yet.").replace(/\n/g, "<br>")}</div>`)}<div class="two ft">${go(L_[j - 1], "Back", "q")}${go(L_[j + 1], "Next", "")}</div></div>`;
};

/* ---- talking to the server ---- */
const line_ = (f) => (link = link.catch(() => {}).then(f)), nap_ = (ms) => new Promise((r) => setTimeout(r, ms));
function note(off) { if (!M) return; M.off = off; const e = $("[data-saved]", live.lastElementChild); if (e) e.textContent = saved(); }
const tune = (left) => { if (M && left != null) M.end = Date.now() + left; };
/** Sends waiting answers one after another, and opens a question with the last one. Answers are tried again until they arrive. */
const save = (open) => M?.demo ? Promise.resolve({}) : line_(async () => {
  const m = M; for (;;) {
    if (!m || M != m) return; const [i, p] = m.wait.entries().next().value ?? [], last = m.wait.size <= 1;
    try {
      const r = await call("mock_save", { mock: m.id, ...(i != null ? { i, pick: p } : {}), ...(last && open != null ? { open } : {}) }); tune(r.left);
      if (i != null) { if (m.wait.get(i) === p) m.wait.delete(i); if (!r.ok) m.map[i].l = true; } note(false); if (last) return r;
    } catch (e) { if (e.code != "offline") throw e; note(true); if (open != null) throw e; await nap_(2500); }
  }
});
function trouble(e) { if (e?.code == "mock_over") return closeRoom(); if (["other_device", "no_mock", "signed_out"].includes(e?.code)) { quit(); if (token) show("mocks"); } fail(e); }
async function enterMock(btn) {
  const id = st.mock; full();
  await wait(btn, async () => {
    const r = await call("mock_go", { mock: id }); M = { id, i: r.i, map: r.map, qs: { [r.i]: r.q }, end: Date.now() + r.left, wait: new Map(), leaves: r.leaves, max: r.max, off: false };
    mark(r.mark); guard(true); show("mock", 560); if (navigator.webdriver) saw("robot"); if (screen.isExtended) saw("screens");
  });
  if (!M && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
async function openQ(i, btn) {
  if (!M || busy) return; if (M.qs[i]) { M.i = i; show("mock", 340); return save(i).catch(trouble); }
  busy = true; btn?.classList.add("wait"); try { const r = await save(i); if (!M) return; M.qs[i] = r.q; M.i = i; busy = false; if (inRoom()) show("mock", 340); } catch (e) { trouble(e); } finally { busy = false; btn?.classList.remove("wait"); }
}
function choosePick(i) { const x = M.map[M.i]; if (x.l) return; x.a = x.a == i ? null : i; if (M.demo) { M.picks++; return same(); } M.wait.set(M.i, x.a); same(); save().catch(trouble); }
/** Time over, or the student pressed finish. */
async function closeRoom() {
  if (!M || M.closing) return; if (M.demo) return endDemo(); M.closing = true; const id = M.id; st.mock = id; live.lastElementChild.style.pointerEvents = "none";
  for (let k = 0; k < 40; k++) try { await Promise.race([save().catch(() => {}), nap_(3000)]); take(await call("mock_end", { mock: id })); break; } catch (e) { if (e.code != "offline") { try { take(await call("home", {}, 2)); } catch {} break; } note(true); await nap_(3000); }
  quit(); if (token) show("mdone", 560);
}
function quit() { M = null; coachOff(); guard(false); mark(null); uncover(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }

/* ---- the watch ---- */
/** The student's own name over everything, so a photo that gets passed around says whose it is. */
function mark(t) { $("#wm")?.remove(); if (!t) return; const e = document.createElement("div"); e.id = "wm"; e.setAttribute("aria-hidden", "true"); e.innerHTML = rep(90, () => `<span>${esc(t)}</span>`); document.body.append(e); }
const saw = (kind, ref = Date.now(), ms = 0) => M?.demo ? Promise.resolve(demoSaw(kind)) : call("mock_saw", { mock: M.id, kind, ref, ms }, 2).then((r) => { if (M && ["hidden", "blur"].includes(kind)) { M.leaves = r.leaves; if (M.map[r.i]) M.map[r.i].l = true; } return r; }).catch((e) => { if (e.code == "mock_over") closeRoom(); });
function cover_(h, p, b, f) { uncover(); cover = document.createElement("div"); cover.id = "cov"; cover.innerHTML = h ? `<div><h2>${h}</h2><p>${p}</p>${b ? `<button class="btn">${b}</button>` : ""}</div>` : ""; document.body.append(cover); if (f) $("button", cover)?.addEventListener("click", f); }
function uncover() { cover?.remove(); cover = null; }
function full() { const d = document.documentElement; if (!document.fullscreenEnabled || document.fullscreenElement) return Promise.resolve(); fsAt = Date.now(); return d.requestFullscreen({ navigationUI: "hide" }).catch(() => { fsAt = -1; }); }
function gone(kind) {
  if (!inRoom() || M.closing) return; if (away) { if (kind == "hidden" && away.kind == "blur" && !away.sent) { away.kind = kind; tell(); } return; }
  if (kind == "blur" && Date.now() - fsAt < 2500) return; away = { at: Date.now(), kind, sent: false }; cover_();
  if (kind == "hidden") tell(); else away.timer = setTimeout(tell, 1200);
}
/** Sent at once, in a way that still arrives while the page is closing. */
function tell() { if (!away || away.sent || !M) return; away.sent = true; clearTimeout(away.timer); if (M.demo) return; try { navigator.sendBeacon(API, JSON.stringify({ a: "mock_saw", t: token, mock: M.id, kind: away.kind, ref: away.at, ms: 0 })); } catch {} }
async function back() {
  if (!away) return; const a = away; clearTimeout(a.timer); away = null; if (!inRoom()) return uncover(); if (!a.sent) return uncover(), check();
  cover_("Welcome back", "One moment.", "", null); const r = await saw(a.kind, a.at, Date.now() - a.at); if (!M || M.closing) return uncover(); if (r) M.leaves = r.leaves; const n = r?.i ?? M.i, over = M.leaves > M.max;
  cover_("You left the mock", `Question ${n + 1} is locked now. ${over ? "You left more than 3 times, so this mock gives you no rank. Your marks still count for you." : `You have left ${few(M.leaves, "time")}. Leave a 4th time and you get no rank.`} The clock kept running.`, "Carry on", () => { uncover(); full(); if (inRoom()) same(); check(); });
}
/** Split screen and leaving full screen: the question hides until it is put right. */
function check() {
  if (!inRoom() || away || M.closing) return; const touch = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900, tall = innerHeight >= innerWidth, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), sw = tall ? a : b, sh = tall ? b : a;
  if (touch && (innerWidth < sw * .8 || innerHeight < sh * .55)) { if (M.bad != "split") saw("split"); M.bad = "split"; return cover_("Use the whole screen", "Close the other app or the split screen. The clock is running."); }
  if (document.fullscreenEnabled && !document.fullscreenElement && fsAt > 0 && Date.now() - fsAt > 1500) { if (M.bad != "full") saw("full"); M.bad = "full"; return cover_("Back to full screen", "The mock stays in full screen. The clock is running.", "Full screen", () => full().then(() => { M && (M.bad = null); uncover(); if (fsAt < 0) return; })); }
  if (M.bad) { M.bad = null; uncover(); }
}
const no = (e) => { if (!inRoom()) return; e.preventDefault(); if (["copy", "cut"].includes(e.type)) saw("copy"); }, NOTE = (e) => { if (!inRoom()) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey; if (k == "printscreen" || (c && k == "p") || (e.metaKey && e.shiftKey && "345".includes(k))) saw("print"); if (k == "f12" || (c && "cxpsaufg".includes(k)) || k == "printscreen") { if (c && "cx".includes(k)) saw("copy"); e.preventDefault(); e.stopPropagation(); } };
let beat = null, wake = null;
const awake = () => navigator.wakeLock?.request("screen").then((w) => (wake = w)).catch(() => {});
function guard(on_) { document.body.classList.toggle("room", on_); clearInterval(beat); wake?.release?.().catch(() => {}); wake = null; away = null; if (!on_) return; awake(); let n = 0; beat = setInterval(() => { if (!M) return; n++; const e = $(".clk", live.lastElementChild), t = mmss(tl()); if (e) { const b = $("b", e); if (b.textContent != t) b.textContent = t; e.classList.toggle("low", tl() < 3e5); } if (!tl()) return closeRoom(); if (n % 80 == 0 && !M.demo && !M.wait.size) line_(() => call("mock_save", { mock: M.id })).then((r) => { tune(r?.left); note(false); }).catch((x) => (x?.code == "offline" ? note(true) : trouble(x))); }, 250); }
for (const t of ["copy", "cut", "contextmenu", "selectstart", "dragstart", "beforeprint"]) document.addEventListener(t, no, true);
addEventListener("keydown", NOTE, true); addEventListener("blur", () => gone("blur")); addEventListener("focus", () => { if (!document.hidden) back(); });
document.addEventListener("visibilitychange", () => (document.hidden ? gone("hidden") : (back(), M && awake()))); addEventListener("pagehide", () => gone("hidden")); addEventListener("resize", () => setTimeout(check, 300)); document.addEventListener("fullscreenchange", () => setTimeout(check, 1600));
addEventListener("beforeunload", (e) => { if (inRoom() && !M.demo && !M.closing) e.preventDefault(); });
/* waiting for the doors to open */
setInterval(() => { if (scr != "mrules" || busy || mo) return; const m = mockOf(st.mock), e = $("[data-till]", live.lastElementChild); if (!m || !e) return; if (stage(m) == "soon") e.textContent = mmss(T_(m.opens) - nowS()); else same(); }, 500);

live.addEventListener("click", (e) => {
  const b = e.target.closest("[data-mk]"); if (!b || b.disabled) return; const k = b.dataset.mk;
  if (k == "rules") { st.mock = +b.dataset.id; st.vow = false; return show("mrules", 560); }
  if (k == "res") return wait(b, async () => { st.res = await call("mock_result", { mock: +b.dataset.id }); st.res.id = +b.dataset.id; const h = show("mres", 560); $("[data-mine]", h)?.scrollIntoView({ block: "center" }); });
  if (k == "demo") return show("mdemo", 560); if (k == "demogo") return enterDemo(); if (k == "demodone") return leaveDemo(b);
  if (k == "rep" || k == "all") return wait(b, async () => { if (st.rep?.id != st.res.id) st.rep = await call("mock_report", { mock: st.res.id }); st.pg = 0; st.show ??= "w"; show(k == "rep" ? "mrep" : "mall", 560); });
  if (k == "pg") { st.pg = +b.dataset.i; return show("mrep", 460); }
  if (k == "q") { st.qi = +b.dataset.i; if (b.dataset.show) st.show = b.dataset.show; BACK.mq = scr == "mq" ? BACK.mq : scr; return show("mq", scr == "mq" ? 340 : 480); }
  if (k == "fix") return choose("fix");
  if (k == "vow") { st.vow = !st.vow; return same(); }
  if (k == "go") return enterMock(b);
  if (!M || M.closing) return;
  if (k == "pick") return choosePick(+b.dataset.i); if (k == "to") return openQ(+b.dataset.i, b); if (k == "map") return show("mmap", 420); if (k == "end") return show("mend", 420); if (k == "finish") return closeRoom();
});

/* ---- the demo mock ----
   The real room with 12 easy questions that live here, not on the server, and a coach that shows one thing at a time. Nothing in it is saved, only that it was finished. */
const DEMO = {
  english: [["What is the opposite of \"early\"?", ["soon", "late", "first", "quick"], 1], ["She has lived here ___ 2019.", ["for", "by", "since", "from"], 2], ["Which sentence is correct?", ["He does not like tea.", "He do not like tea.", "He does not likes tea.", "He not like tea."], 0], ["What does \"once in a blue moon\" mean?", ["every month", "at night", "very often", "very rarely"], 3]],
  gk: [["What is the capital of Bangladesh?", ["Khulna", "Sylhet", "Dhaka", "Rajshahi"], 2], ["How many players does a football team have on the field?", ["9", "11", "10", "12"], 1], ["Which planet is closest to the Sun?", ["Mercury", "Venus", "Mars", "Earth"], 0]],
  maths: [["What is 25% of 80?", ["15", "25", "40", "20"], 3], ["If x + 7 = 15, what is x?", ["8", "7", "22", "9"], 0], ["What comes next?\n3, 6, 12, 24, ...", ["36", "30", "48", "27"], 2], ["One pen costs 15 taka. How much do 6 pens cost?", ["75 taka", "90 taka", "80 taka", "96 taka"], 1], ["What is the average of 4, 8 and 12?", ["6", "12", "24", "8"], 3]],
};
const inQ = (i) => scr == "mock" && M.i == i, last_ = ".ft .btn:last-child";
/* t: what the ring is around. on: when the step may show. act: what the student may tap. ok: when it is done. Without act there is a button. */
const LESSON = [
  { on: () => inQ(0), t: ".clk", h: "Your time", p: "A real mock is 60 minutes. It ends at the same moment for everyone, and it never pauses." },
  { on: () => inQ(0), t: ".qc", h: "One question at a time", p: "Your name sits across it. If someone shares a photo, we know whose phone it came from." },
  { on: () => inQ(0), t: ".opts", h: "Tap an answer", p: "Any one you like.", act: "[data-mk=pick]", ok: () => M.map[0].a != null },
  { on: () => inQ(0), t: ".opts", h: "Right is 1, wrong costs half", p: "A blank is 0. Tap your answer again if you want to clear it." },
  { on: () => inQ(0), t: "[data-saved]", h: "Saved", p: "We have your answer. If the internet drops, stay on the page and keep answering. It sends them when you are back." },
  { on: () => inQ(0), t: last_, h: "Go to question 2", p: "Tap Next.", act: last_, ok: () => M.i == 1 },
  { on: () => inQ(1), t: last_, h: "Not sure? Skip it", p: "You can come back later. Tap Skip.", act: last_, ok: () => M.i == 2 },
  { on: () => inQ(2), t: ".rnum", h: "See every question", p: "Tap the number.", act: ".rnum", ok: () => scr == "mmap" },
  { on: () => scr == "mmap", t: ".tops", h: "The sections", p: "English, then general knowledge, then maths and analytical. White means answered. Do them in any order." },
  { on: () => scr == "mmap", t: "[data-mk=to][data-i='5']", h: "Jump to another section", p: "Tap 6.", act: "[data-mk=to][data-i='5']", ok: () => inQ(5) },
  { on: () => inQ(5), t: ".opts", h: "Change your mind", p: "Tap one answer, then a different one.", act: "[data-mk=pick]", ok: () => { M.from ??= M.picks; return M.picks - M.from > 1; } },
  { on: () => inQ(5), t: ".ft .btn:first-child", h: "Go back one", p: "Tap Back.", act: ".ft .btn:first-child", ok: () => inQ(4) },
  { on: () => inQ(4), t: ".opts", h: "Now the rules that keep it fair", p: "If you leave the page, the question you are on locks. Try it: go to another app and come back.", b: "Show me", f: () => { away = { at: Date.now() - 3000, kind: "hidden", sent: true }; back(); }, ok: () => M.map.some((x) => x.l) },
  { on: () => scr == "mock" && M.map[M.i].l, t: ".opts", h: "This one is locked", p: "Its answer can't change now. All the other questions still work." },
  { on: () => scr == "mock", h: "Leave a 4th time and you get no rank", p: "You still get your marks. A call or a message can count as leaving, so turn on Do Not Disturb before you start." },
  { on: () => scr == "mock", t: last_, h: "Carry on", p: "Answer the next ones yourself. We stop you when there is something to know.", act: last_, ok: () => M.i > 4 },
  { on: () => inQ(6), t: ".qc", h: "Your paper is your own", p: "Everyone gets the questions and options in a different order, and some maths has different numbers. A friend's letters won't help you." },
  { on: () => inQ(7), t: ".rw span", h: "Last section: maths and analytical", p: "Keep a pen and paper next to you. No calculator, same as at BUP." },
  { on: () => inQ(8), h: "Use the whole screen", p: "Split screen hides the question until you close it. Copy, print and right click are off, and we note each try." },
  { on: () => inQ(9), h: "One phone, one try", p: "A second phone can't get in. If your page closes, open the mock again on the same phone. Your answers are there, but the clock kept running." },
  { on: () => inQ(10), h: "What our team sees", p: "Time on each question, very fast right answers, and how your mock compares with your practice. These are clues. A person looks at them first." },
  { on: () => inQ(11), t: last_, h: "The last question", p: "Answer it if you like, then tap All questions.", act: last_ + ",[data-mk=pick]", ok: () => scr == "mmap" },
  { on: () => scr == "mmap", t: ".tops", h: "Check before you finish", p: "Dark ones are blank. Tap one to go back to it. Crossed out ones are locked." },
  { on: () => scr == "mmap", t: "[data-mk=end]", h: "Finish", p: "Done early? Tap Finish. If time runs out, we hand it in for you.", act: "[data-mk=end]", ok: () => scr == "mend" },
  { on: () => scr == "mend", t: "[data-mk=finish]", h: "The last step", p: "After this you can't go back in. Tap Finish.", act: "[data-mk=finish]", ok: () => false },
];
V.mdemo = () => `<div class="v k s-end s-demo"><div class="hud">${rnd("mocks")}</div>${bl("demo", "w", `<h2 style="font-size:52px;letter-spacing:-.045em">Demo mock</h2><p style="margin-top:12px;font-size:19px">12 easy questions in the real mock room. We show you every button and every rule while you use them.</p>`, `style="flex:1;justify-content:center"`)}${bl("ru0", "d", `<h3>About 4 minutes</h3><p>Do it once before your first mock. Nothing here counts.</p>`)}<button class="btn" data-m="card" data-mk="demogo">Start the demo</button></div>`;
V.mdemoend = (s) => { const d = s.demo; return `<div class="v s-end s-demo">${bl("card", "w", `<h2 style="font-size:52px;letter-spacing:-.045em">You are ready</h2><p style="margin-top:12px;font-size:19px">${d.r} right, ${d.w} wrong, ${d.b} blank. In a real mock that is ${d.r} minus ${num1(d.w / 2)}, so ${num1(d.r - d.w / 2)} marks.</p>`, `style="flex:1;justify-content:center"`)}${bl("ru0", "d", `<h3>Results come later</h3><p>They open for everyone at once, so nobody can pass answers on.</p>`)}${bl("ru1", "d", `<h3>Then you see where you stand</h3><p>Your mark, your sections, and your place on the ranking.</p>`)}<button class="btn" data-mk="demodone">Done</button></div>`; };
function enterDemo() {
  const secs = ["english", "gk", "maths"], all = secs.flatMap((s) => DEMO[s].map((q) => [s, q])); full();
  M = { demo: true, i: 0, map: all.map(([s]) => ({ s, a: null, l: false })), qs: Object.fromEntries(all.map(([, [q, o]], i) => [i, { q, p: null, o }])), key: all.map(([, q]) => q[2]), end: Date.now() + 9e5, wait: new Map(), leaves: 0, max: 3, off: false, picks: 0, step: 0 };
  mark(me.name); guard(true); show("mock", 560); coachOn();
}
const demoSaw = (kind) => { if (["hidden", "blur"].includes(kind)) { M.leaves++; M.map[M.i].l = true; } return { leaves: M.leaves, i: M.i }; };
function endDemo() { const r = M.map.filter((x, i) => x.a === M.key[i]).length, b = M.map.filter((x) => x.a == null).length; st.demo = { r, b, w: M.map.length - r - b }; quit(); show("mdemoend", 560); call("mock_demo").then(take).catch(() => {}); }
/** The demo counts once the server knows. If that failed at the end of the demo, Done tries again. */
const leaveDemo = (b) => wait(b, async () => { if (!me.mocks?.demo) take(await call("mock_demo")); show("mocks", 560); });

/* the coach: one ring that travels to the thing it talks about, and one card at the top or the bottom, away from it */
let co = null;
function coachOn() {
  coachOff(); co = document.createElement("div"); co.id = "coach"; co.innerHTML = `<i></i><div role="status"><button class="cx" aria-label="Leave the demo">${ic("x")}</button><h3></h3><p></p><button class="btn"></button></div>`; document.body.append(co);
  $(".btn", co).addEventListener("click", () => { const s = LESSON[M.step]; if (s.f) s.f(); else { M.step++; coach(); } }); $(".cx", co).addEventListener("click", () => { quit(); show("mocks", 560); }); co.timer = setInterval(coach, 90); coach();
}
function coachOff() { if (!co) return; clearInterval(co.timer); co.remove(); co = null; }
const teach = () => { const s = M && LESSON[M.step]; return s && s.on() ? s : null; };
function coach() {
  if (!M?.demo || !co || mo || busy) return; let s = LESSON[M.step]; if (!s) return; if (s.ok?.() && (co.now == s)) { M.step++; s = LESSON[M.step]; }
  const c = $("div", co), ring = $("i", co), on_ = !!s?.on() && !cover; co.classList.toggle("on", on_); if (!on_) return;
  const v = (x) => (typeof x == "function" ? x() : x);
  if (co.now != s) { co.now = s; $("h3", c).textContent = v(s.h); $("p", c).textContent = v(s.p); const b = $(".btn", c); b.hidden = !!s.act; b.textContent = s.b ?? "Got it"; an($("h3", c), [{ opacity: 0 }, { opacity: 1 }], 260); an($("p", c), [{ opacity: 0 }, { opacity: 1 }], 320); if (!s.act) b.focus({ preventScroll: true }); }
  const e = s.t && $(s.t, live.lastElementChild), r = e?.getBoundingClientRect(), H = innerHeight, h = c.offsetHeight, x = live.getBoundingClientRect(), pad = 5;
  ring.classList.toggle("no", !r); const g = r ?? { left: x.left + x.width / 2, top: H / 2, width: 0, height: 0, bottom: H / 2 };
  Object.assign(ring.style, { left: g.left - pad + "px", top: g.top - pad + "px", width: g.width + pad * 2 + "px", height: g.height + pad * 2 + "px", borderRadius: r ? Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 16, (g.height + 10) / 2) + pad + "px" : "0" });
  /* the side where the card hides less of what it talks about, and next to it if there is room */
  const over = (y) => Math.max(0, Math.min(y + h, g.bottom + 14) - Math.max(y, g.top - 14)), spots = r ? [g.bottom + 16, g.top - h - 16].filter((y) => y >= 10 && y + h <= H - 10).concat(10, H - h - 10) : [(H - h) / 2], y = spots.reduce((a, b) => (over(b) < over(a) ? b : a));
  c.style.transform = `translate(-50%, ${Math.round(y)}px)`; const w = c.offsetWidth / 2 + 14, mid = r && innerWidth >= 900 ? r.left + r.width / 2 : x.left + x.width / 2; c.style.left = Math.max(w, Math.min(innerWidth - w, mid)) + "px";
}
/* while a step is on, only what it asks for works. In between, answers and Next work, so no lesson is missed */
document.addEventListener("click", (e) => {
  if (!M?.demo || M.closing || e.target.closest?.("#cov, #coach > div")) return; const s = teach(), b = e.target.closest?.("button"); if (b && b.matches(s ? s.act ?? "#none" : "[data-mk=pick], .ft .btn")) return;
  if (!live.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); if (s) an($("div", co), [{ scale: "1" }, { scale: "1.03" }, { scale: "1" }], 260);
}, true);

show("boot", 0);
(async () => {
  await Promise.race([document.fonts.load('600 20px "Host Grotesk"'), nap(1500)]).catch(() => {});
  if (!token) return show("sign", 0);
  const old = keep.get("me"); if (old?.nick && old.today == today()) { take(old); enter(); return refresh(); }
  for (;;) try { take(await call("home")); return enter(); } catch (e) { if (e.code == "signed_out") return; fail(e); await nap(5000); }
})();
})();