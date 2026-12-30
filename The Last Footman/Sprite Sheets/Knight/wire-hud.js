// Puts the painted HUD into the game: node wire-hud.js  (run from this folder, on a game file not yet wired)
const fs = require('fs');
const f = '../../The Last Footman.html';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not unique: ' + a); s = s.replace(a, () => b); };
const dropRule = sel => { const i = s.indexOf(sel); if (i < 0) throw new Error('no rule: ' + sel); s = s.slice(0, i) + s.slice(s.indexOf('}', i) + 1); };

// ---- header: one painted frame instead of a portrait and two bars ----
const a = s.indexOf('<header id="hud">'), b = s.indexOf('</header>', a);
s = s.slice(0, a) + `<header id="hud"><canvas id="ava" width="636" height="248" role="img" aria-label="Hero"></canvas>
<div class="side"><div class="nm"><span id="hname"></span><em id="cls"></em></div><span id="gold"></span><button id="heroes" aria-label="Switch hero">⇄ Heroes</button></div>` + s.slice(b);
for (const start of ['body[data-v=battle] #hud{padding:5px', 'body[data-v=battle] .ava,', 'body[data-v=battle] #hud .who{', 'body[data-v=battle] #hud .xpm{', 'body[data-v=battle] #hud .xpm span{', 'body[data-v=battle] #hud .who:before',
  '#hud .ava{', '#lvl{', '#hud .meter{', '#hud .meter i{', '#hud .meter span{', '#hud .hp i{', '#hud .xpm{', '#hud .xpm span{', '#hud .xpm i{', 'body:not([data-v=battle]) #hud .ava,', 'body:not([data-v=battle]) #hud .meter{', 'body:not([data-v=battle]) #hud .meter span{']) dropRule(start);
dropRule('#ava{width:62px');
rep('#hud .who{flex:1;min-width:0}.nm{', '#ava{display:block;flex:1;min-width:0;max-width:320px;height:auto}.nm{max-width:150px;justify-content:center;');
rep('body:not([data-v=battle]) #hud .side{flex-direction:row;align-items:center}', 'body:not([data-v=battle]) #ava{max-width:170px}');

// ---- drawing ----
const art = `// ---------- the painted HUD (art/hud, cut by "Sprite Sheets/Knight/cut-hud.js") ----------
const HUDART={frame:new Image(),combo:new Image(),ribbon:new Image()};
for(const k in HUDART){HUDART[k].onload=()=>hudHead();HUDART[k].src='art/hud/'+k+'.png'}
const headFace=document.createElement('canvas');headFace.width=headFace.height=168;
const hudText=(g,t,x,y,size,col,align='center',max)=>{g.font='900 '+size+'px Figures,Cinzel,Alegreya,Georgia';g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.26;g.strokeStyle='#000d';g.strokeText(t,x,y,max);g.fillStyle=col;g.fillText(t,x,y,max);g.textBaseline='alphabetic'};
// drawn in the art's own 636x248 units; scale the context to size it
function heroFrame(g,face,o){g.save();g.beginPath();g.arc(135,130,90,0,7);g.fillStyle='#1b1428';g.fill();
 if(face){g.clip();g.drawImage(face.img,face.x,face.y,face.w,face.h,45,42,180,180)}g.restore();
 if(HUDART.frame.complete&&HUDART.frame.naturalWidth)g.drawImage(HUDART.frame,0,0);
 const bar=(y,h,x0,x1,k,top,low,glow)=>{const w=(x1-x0)*Math.max(0,Math.min(1,k));if(!w)return;g.save();g.beginPath();g.moveTo(x0,y+h/2);g.lineTo(x0+10,y);g.lineTo(x1-10,y);g.lineTo(x1,y+h/2);g.lineTo(x1-10,y+h);g.lineTo(x0+10,y+h);g.closePath();
  if(glow){g.shadowColor=glow;g.shadowBlur=18;g.fillStyle=low;g.fill();g.shadowBlur=0}g.clip();const v=g.createLinearGradient(0,y,0,y+h);v.addColorStop(0,top);v.addColorStop(1,low);g.fillStyle=v;g.fillRect(x0,y,w,h);g.fillStyle='#ffffff55';g.fillRect(x0,y+3,w,4);g.restore()};
 bar(75,26,260,540,o.hp/o.max,'#ff7a62','#b3121f');hudText(g,'❤ '+o.hp+' / '+o.max,392,89,27,'#fff','center',250);
 bar(123,26,260,526,o.xp/o.need,'#8fe6ff','#1c4fc0');hudText(g,'XP '+o.xp+' / '+o.need,390,137,23,'#eaf8ff','center',240);
 bar(173,26,272,500,o.meter/100,'#fff6c2','#d8901c',o.full&&'#ffb02a');
 g.fillStyle='#5a3a10aa';for(let i=1;i<6;i++)g.fillRect(272+i*38-1.5,175,3,22);
 hudText(g,o.full?o.superName+' READY':o.superName+' '+Math.floor(o.meter)+'%',386,187,23,o.full?'#fff':'#ffe9b0','center',220);
 hudText(g,o.lv,34,62,o.lv>999?20:29,'#ffe9b0','center',46)}
function hudState(){const full=bars()>0;return{hp:S.hp,max:stats().max,xp:S.xp,need:need(S.L),meter:full?100:S.meter,full,lv:S.L,superName:starter()?'SUPER BANG':'SUPER'}}
// the header outside a fight
function hudHead(){const c=$('ava'),g=c.getContext('2d'),o=hudState();g.clearRect(0,0,c.width,c.height);heroFrame(g,headFace.ok?{img:headFace,x:0,y:0,w:168,h:168}:null,o);
 c.setAttribute('aria-label',S.name+', level '+o.lv+', health '+o.hp+' of '+o.max+', experience '+o.xp+' of '+o.need+', '+o.superName+' '+Math.floor(o.meter)+'%')}
// the hit count, with the Overdrive ribbon while a Super is ready
function comboBadge(g,x,y,c,full){const n=c?c.done:0;if(!n&&!full)return;g.save();g.translate(x,y);g.scale(.36,.36);
 if(n&&HUDART.combo.naturalWidth){g.drawImage(HUDART.combo,0,0);hudText(g,n+(n>1?' COMBO':' HIT'),140,103,38,'#ffe08a','center',200)}
 if(full&&HUDART.ribbon.naturalWidth){g.drawImage(HUDART.ribbon,62,124);hudText(g,'OVERDRIVE',138,142,21,'#ffe9b0','center',122)}
 if(n)hudText(g,c.total,140,188,36,'#fff');g.restore()}
`;
rep('function header(){const s=stats();', art + 'function header(){const s=stats();');
rep("$('lvl').textContent=S.L;", '');
rep("document.querySelector('#hud .who').dataset.lv='Lv '+S.L;", '');
rep("portrait();\n $('xp').style.width=100*S.xp/need(S.L)+'%';$('xpt').textContent='✦ XP '+S.xp+' / '+need(S.L);$('hpb').style.width=100*S.hp/s.max+'%';$('hpt').textContent='❤ '+S.hp+' / '+s.max}", 'portrait();hudHead()}');
rep("const g=c.getContext('2d'),[x,y,z,w]=faceAt(S.cls,S.look),u=i.width/w,fine=i.width>=120;c.style.imageRendering=fine?'auto':'';g.clearRect(0,0,168,168);", "const g=headFace.getContext('2d'),[x,y,z,w]=faceAt(S.cls,S.look),u=i.width/w,fine=i.width>=120;g.clearRect(0,0,168,168);");
rep('g.drawImage(i,x*u,y*u,z*u,z*u,0,0,168,168)};', 'g.drawImage(i,x*u,y*u,z*u,z*u,0,0,168,168);headFace.ok=true;hudHead()};');
rep("$('hud').hidden=SEL;", "$('hud').hidden=SEL||!!F;");

// ---- the battle canvas ----
rep("bar(46,112,S.hp,s.max,'#4fc85a',S.flags.town?S.cls:'Wanderer');badge(g,23,23,heroFace(),HUE[S.cls]);",
  "g.save();g.translate(2,1);g.scale(172/636,172/636);g.imageSmoothingEnabled=true;heroFrame(g,heroFace(),hudState());g.restore();\n g.save();hudText(g,S.flags.town?S.cls:'Wanderer',74,65,10,'#fff','left',90);g.restore();");
rep("g.fillStyle='#000b';g.fillRect(46,39,80,4);g.fillStyle=q>=1?'#ffe27a':'#7fd0ff';g.fillRect(46,39,80*q,4)}", "g.fillStyle='#000b';g.fillRect(74,57,62,3);g.fillStyle=q>=1?'#ffe27a':'#7fd0ff';g.fillRect(74,57,62*q,3)}");
// gold trim on the foe's bar to match
rep("badge(g,W-23,23,monFace(F.k),F.m.elite||F.m.hidden||F.m.boss||F.m.mini?'#ffd45a':'#ff5a4a');", "g.strokeStyle='#8a621c';g.lineWidth=3;g.strokeRect(200,7,116,17);g.strokeStyle='#ffe7a8';g.lineWidth=1;g.strokeRect(198.5,5.5,119,20);badge(g,W-23,23,monFace(F.k),F.m.elite||F.m.hidden||F.m.boss||F.m.mini?'#ffd45a':'#ff5a4a');");
// the wave count and the countdown move out from under the frame
rep("F.area.id==='endless'?'∞ '+F.num0:F.num0+'/'+RUN_LEN,180,19)", "F.area.id==='endless'?'∞ '+F.num0:F.num0+'/'+RUN_LEN,188,48)");
rep("g.fillText('★'+S.run.star,180,33)", "g.fillText('★'+S.run.star,188,61)");
rep("g.strokeText(txt,180,46);g.fillStyle=left<=3?'#ff8a6a':'#e8dcc0';g.fillText(txt,180,46)", "g.strokeText(txt,188,76);g.fillStyle=left<=3?'#ff8a6a':'#e8dcc0';g.fillText(txt,188,76)");
rep('superBar(g,y);\n', 'comboBadge(g,W-108,50,c&&c.t>=c.hits[0].s?c:null,bars()>0);\n');
const sb = s.indexOf("// the starting class's one Super bar"), se = s.indexOf('// a finisher leaves its own shape', sb);
s = s.slice(0, sb) + s.slice(se);
rep("g.translate(W/2,66);g.scale(pop,pop)", "g.translate(W/2,H-16);g.scale(pop,pop)");
rep("if(c.done){g.textAlign='right';g.font='italic 900 20px Figures,Cinzel,Alegreya,Georgia';const tx=c.done+(c.done>1?' HITS  ':' HIT  ')+c.total;g.strokeText(tx,W-10,92);g.fillStyle=col;g.fillText(tx,W-10,92);g.textAlign='center'}", '');

// ---- buttons ----
const st = s.indexOf("{const I={\"attack\":"), end = s.indexOf('document.head.appendChild(st)}', st);
if (st < 0 || end < 0) throw new Error('old icons not found');
s = s.slice(0, st) + s.slice(end + 'document.head.appendChild(st)}'.length + 1);
rep("$('atk').parentElement.classList.toggle('knightacts',S.cls==='Knight');", '');
rep("$('apot').textContent='🧪 Auto '+(S.pot?'On':'Off');", "$('apot').textContent='Auto potion '+(S.pot?'On':'Off');$('apot').classList.toggle('off',!S.pot);");
rep("b.classList.toggle('ready',full);", "b.style.setProperty('--m',full?100:Math.floor(S.meter));b.classList.toggle('ready',full);");
rep("S.flags.town?'🔥 End run':'🔥 Rest';", "S.flags.town?'End run':'Rest';");
rep('<button id="leave">🔥 End run</button>', '<button id="leave">End run</button>');
rep('<button id="rjump">⤴ Jump</button><button id="rdash">» Dash</button>', '<button id="rjump">Jump</button><button id="rdash">Dash</button>');

const icons = [['atk', 'attack'], ['skill', 'strike'], ['atk.fin', 'finisher'], ['skill.fin', 'finisher'], ['rjump', 'burst'], ['rdash', 'dash'], ['pot', 'potion'], ['apot', 'shield'], ['leave', 'run']];
const css = `/* painted buttons: the art sits over the label */
#battle{--ic:38px;--sw:150px}
${['atk', 'skill', 'pot', 'apot', 'leave', 'rjump', 'rdash'].map(n => '#battle #' + n).join(',')}{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;line-height:1.1;padding-top:3px;padding-bottom:3px}
${icons.map(([n]) => '#battle #' + n.replace('.', '.') + '::before').slice(0).join(',')}{content:"";flex:none;width:var(--ic);height:var(--ic);background:center/contain no-repeat}
${icons.map(([n, i]) => '#battle #' + n + "::before{background-image:url('art/hud/" + i + ".png')}").join('\n')}
#battle #apot.off::before{filter:grayscale(1) brightness(.6)}
#battle button:disabled::before{filter:grayscale(.7) brightness(.7)}
/* the Super button: the winged medallion, its ring filling with the meter */
#battle .aim span{display:none}
body[data-v] #battle .aim{grid-template-columns:1fr}
body[data-v] #battle .aim button[data-a=sup]{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:0;background:none;border:0;box-shadow:none;animation:none;padding:0;min-height:0;color:#e4c27a;text-shadow:0 1px 3px #000,0 0 3px #000}
#battle .aim button[data-a=sup]::before{content:"";width:var(--sw);max-width:100%;aspect-ratio:536/264;background:url('art/hud/super.png') center/contain no-repeat;filter:grayscale(.75) brightness(.65)}
#battle .aim button[data-a=sup]::after{content:"";position:absolute;left:50%;top:calc(var(--sw)*.246);width:calc(var(--sw)*.44);aspect-ratio:1;translate:-50% -50%;border-radius:50%;background:conic-gradient(#ffd45a calc(var(--m,0)*1%),#0009 0);mask:radial-gradient(closest-side,#0000 84%,#000 86%,#000 98%,#0000 100%);pointer-events:none}
#battle .aim button.ready::before{filter:none;animation:medalglow 1s ease-in-out infinite alternate}
body[data-v] #battle .aim button.ready,body[data-v] #battle .aim button.on{color:#fff3b0}
@keyframes medalglow{from{filter:drop-shadow(0 0 2px #ffb02a)}to{filter:drop-shadow(0 0 10px #ffd45a)}}
@media(prefers-reduced-motion:reduce){#battle .aim button.ready::before{animation:none}}
@media(max-height:559px){#battle{--ic:20px;--sw:96px}
 #battle #atk,#battle #skill,#battle #pot,#battle #apot,#battle #leave,#battle #rjump,#battle #rdash{flex-direction:row;gap:4px}}
/* the status chips sit under the hero frame */
body[data-v] #battle .arena #chips{top:30%}
body[data-v] #battle .arena #boonbtn{top:29%}
body[data-v] #battle #chiplist{top:41%}
/* room is short on wide screens: the art sits beside the label */
@media(min-width:700px) and (min-height:560px){#battle{--ic:30px;--sw:112px}
 #battle #atk,#battle #skill,#battle #pot,#battle #apot,#battle #leave,#battle #rjump,#battle #rdash{flex-direction:row;gap:6px}}
`;
rep('</style></head><body><h1 id="logo">', css + '</style></head><body><h1 id="logo">');

fs.writeFileSync(f, s);
for (const m of s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new Function(m[1]);
console.log('parses', s.length);
