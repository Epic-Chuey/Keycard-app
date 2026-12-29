// Puts the blue Footman / red Warrior look, the fight stances and the basic motions into the game.
// Usage, from this folder, on a game file not yet wired: node wire-heroes.js   (run cut-hero.js first)
const fs = require('fs');
const f = '../The Last Footman.html';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not found once: ' + a); s = s.replace(a, () => b); };
const uri = (n, type) => `data:image/${type};base64,` + fs.readFileSync(n).toString('base64');

// ---- the two new packs ----
// frames 0-23 are sheet 001, 24-47 are sheet 002
const common = { idle: [0], walk: [2, 3, 4, 5], run: [6, 7, 8, 9], charge: 36, hit: 42, down: [43, 44, 45, 46], win: 31 };
const ANIMS = {
  blue: { ...common, stance: [0, 1, 2, 3, 4],
    attack: [[12], [15, 16, 17]], attack2: [[14], [22, 23]], attack3: [[20, 21], [16, 17]],
    skill: [[36], [37, 38]], leap: [[20, 21], [39, 40]], dash: [[18, 19], [17]], spin: [[37], [38]], ult: [[30, 36, 39], [40, 41]] },
  red: { ...common, stance: [15],
    attack: [[12], [16, 17, 13]], attack2: [[10], [22, 23]], attack3: [[20], [21]],
    skill: [[36], [37, 38]], leap: [[10, 39], [40]], dash: [[18, 19], [21]], spin: [[37], [38]], ult: [[30, 36, 39], [40, 41]] },
};
const FILE = { blue: 'Footman/footman-blue', red: 'Warrior/warrior-red' };
const packs = Object.entries(ANIMS).map(([k, anim]) => `PACKS.${k}=` + JSON.stringify({
  img: uri(FILE[k] + '-sheet.webp', 'webp'), w: 300, h: 220, cols: 8, ax: 130, ay: 190, hgt: 130, smooth: 1,
  anim, bust: uri(FILE[k] + '-bust.jpg', 'jpeg') }) + ';').join('\n');
const k = s.indexOf('\nPACKS.knight='), eol = s.indexOf('\n', k + 1);
if (k < 0) throw new Error('PACKS.knight not found');
s = s.slice(0, eol) + '\n' + packs + `
// stances for the older looks, and Roadblade's kneel and fall frames
PACKS.fm1.anim.stance=PACKS.fm1.anim.idle;Object.assign(PACKS.fm2.anim,{stance:[10],hit:18,down:[19,20,21,22],win:27});PACKS.knight.anim.stance=[23];` + s.slice(eol);

// ---- the look ----
rep("const LOOKS=['Your own face','Footman - Greencloak','Footman - Roadblade'];", "const LOOKS=['Your own face','Footman - Greencloak','Footman - Roadblade','Emberford colours'];");
rep(`Signed for one meal and stayed for the war."];`, `Signed for one meal and stayed for the war.",
 "The garrison's own colours: blue while you are a Footman, war red once you are a Warrior."];`);
rep('{const p=PACKS.knight,i=new Image();i.src=p.img;pimg.kn=[i,p]}', `{const p=PACKS.knight,i=new Image();i.src=p.img;pimg.kn=[i,p]}
for(const k of['blue','red']){const p=PACKS[k],i=new Image();i.src=p.img;pimg[k]=[i,p]}`);
rep("const packOf=name=>name==='Knight'?'kn':name===(draft?'Footman':S.cls)&&lookNow()||0;", `// look 3 is blue or red by class
const packKey=(cls,look)=>look===3?(cls==='Warrior'?'red':'blue'):look;
const packOf=name=>{if(name==='Knight')return'kn';const l=lookNow();return l&&(draft?name==='Footman'||l===3&&name==='Warrior':name===S.cls)?packKey(name,l):0};`);
rep("look?PACKS['fm'+look].bust:faceBust(cls,f)", "look?PACKS[look===3?packKey(cls,3):'fm'+look].bust:faceBust(cls,f)");
rep('const REST_FRAME={1:50,2:21,kn:22};', 'const REST_FRAME={1:50,2:21,blue:44,red:44,kn:22};');
rep('s.look=o.look===1||o.look===2?o.look:0;', 's.look=o.look===1||o.look===2||o.look===3?o.look:0;');
rep('draft.look=(draft.look+Number(x)+3)%3;', 'draft.look=(draft.look+Number(x)+4)%4;');
rep("${draft.look?`<div>${showHero('Footman',170,96,0,LOOKS[draft.look])}<small>${LOOKS[draft.look]}</small></div>`:",
  "${draft.look===3?['Footman','Warrior'].map(n=>`<div>${showHero(n,130,96,0,n)}<small>${n}</small></div>`).join(''):draft.look?`<div>${showHero('Footman',170,96,0,LOOKS[draft.look])}<small>${LOOKS[draft.look]}</small></div>`:");

// ---- painted looks: stance frames, and a livelier breath when a pose is a single picture ----
rep(" if(sf[0]==='pose')return sf[1];", ` if(sf[0]==='pose')return sf[1];
 if(sf[0]==='stance')return A.stance[Math.floor(sf[1]*(A.stance.length>9?10:5))%A.stance.length];`);
rep('if(!P.sf)g.scale(1,1+.012*Math.sin(now*2.6));', `if(!P.sf||P.sf[0]==='stance'){const one=p.anim[P.sf?'stance':'idle'].length===1,b=Math.sin(now*2.6);g.scale(one?1-.008*b:1,1+(one?.028:.012)*b);if(one)g.rotate(.012*Math.sin(now*1.3))}`);

// ---- your own face: the code-moved hero ----
rep(`function pose(t,an){const br=Math.sin(t*2.6);let P={w:2.55+.06*Math.sin(t*2.6+1),kf:.22+.06*br,a:.35+.07*br};
 if(an){const u=an.t,heavy=an.k==='heavy',at=heavy?.36:.28;P=u<at?{w:heavy?4.05:3.9,lean:-.16,lf:.45,kf:.5,lb:-.5}:{w:.75,lean:.36,lf:.95,kf:.95,lb:-.75}}
 return Object.assign({},R_BASE,P)}`, `const clamp01=v=>Math.max(0,Math.min(1,v));
const mixPose=(a,b,k)=>{const P={...a},e=k*k*(3-2*k);for(const n in b)if(typeof b[n]==='number')P[n]=a[n]+(b[n]-a[n])*e;return P};
// braced and waiting: low, feet apart, weapon a little forward
const stancePose=t=>{const br=Math.sin(t*3.2);return{...R_BASE,lean:.17+.02*br,w:2.2+.09*br,lf:.68,lb:-.68,kf:.75+.12*br,kb:.55+.1*br}};
const HURT_POSE={lean:-.4,w:3.1,lf:.6,kf:.3,lb:-.6,kb:.85},KNEEL_POSE={lean:.34,w:1.2,lf:.75,kf:1.6,lb:-.15,kb:1.7},WIN_POSE={lean:-.1,w:4.05,lf:.55,kf:.3,lb:-.55,kb:.25};
function pose(t,an){const br=Math.sin(t*2.6);let P={w:2.55+.06*Math.sin(t*2.6+1),kf:.22+.06*br,a:.35+.07*br};
 if(an){const u=an.t,heavy=an.k==='heavy',at=heavy?.36:.28,rest=stancePose(t),
   wind={...R_BASE,w:heavy?4.05:3.9,lean:-.18,lf:.5,kf:.6,lb:-.55,kb:.3},cut={...R_BASE,w:heavy?.6:.8,lean:heavy?.46:.34,lf:.95,kf:.95,lb:-.75};
  // draw back, strike fast, hold the blow, come back to the stance
  return u<at-.08?mixPose(rest,wind,clamp01(u/(at-.08))):u<at?mixPose(wind,cut,clamp01((u-at+.08)/.08)):mixPose(cut,rest,clamp01((u-at-.14)/(.6-at-.14)))}
 return Object.assign({},R_BASE,P)}`);
// while running in and out, the legs run and the weapon keeps swinging
rep('if(u<at-.08||u>.46){const sf=P.sf;P=R_gait(mode,u*24);P.sf=sf}', 'if(u<at-.08||u>.46){const sf=P.sf,w=P.w;P=R_gait(mode,u*24);P.sf=sf;if(!packOf(S.cls))P.w=w}');

// ---- battle: stance while waiting, and hit, fall and win for looks that have no art for them ----
rep(" if(fa&&fa.k==='lunge')fx-=", ` const won=F.state==='over'&&F.hp<=0&&!F.escaped,waiting=!c&&!ha&&!F.opener&&!F.walk&&!F.lost;
 if(!own2){if(F.lost&&!c){hv.P=mixPose(stancePose(t),{...R_BASE,...KNEEL_POSE},clamp01(F.deadT/.35));hv.o={dead:clamp01((F.deadT-.4)*2.2)}}
  else if(waiting){const hurt=clamp01((F.heroHurt||0)/.3);
   if(won){hv.P={...R_BASE,...WIN_POSE};hv.p={...hv.p,y:hv.p.y-Math.abs(Math.sin(t*5))*7}}
   else hv.P=mixPose(stancePose(t),{...R_BASE,...HURT_POSE},hurt)}}
 else if(waiting){const hurt=(F.heroHurt||0)>.15;
  if(!won&&!hurt&&PA.stance)hv.P.sf=['stance',t];
  if(PA.hit===undefined){if(won)hv.p={...hv.p,y:hv.p.y-Math.abs(Math.sin(t*5))*7};else if(hurt)hv.o={...hv.o,rot:-.2}}}
 if(fa&&fa.k==='lunge')fx-=`);

fs.writeFileSync(f, s);
console.log('wired;', (s.length / 1024 | 0), 'KB');
