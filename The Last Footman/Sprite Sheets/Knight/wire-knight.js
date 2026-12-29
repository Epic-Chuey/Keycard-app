// Puts the cut art into the game: node wire-knight.js  (run from this folder, on a game file not yet wired)
const fs = require('fs');
const f = '../../The Last Footman.html';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not unique: ' + a); s = s.replace(a, () => b); };
const uri = (n, type) => `data:image/${type};base64,` + fs.readFileSync(n).toString('base64');

const i = s.indexOf('PACKS.knight='), eol = s.indexOf('\n', i);
const pack = {
  img: uri('knight-sheet-3.webp', 'webp'), w: 320, h: 210, cols: 7, ax: 150, ay: 182, hgt: 112, smooth: 1,
  anim: {
    idle: [0], walk: [1, 2, 3, 2], run: [4, 5], charge: 16, hit: 17, down: [18, 19, 20], win: 21,
    attack: [[23], [24, 25, 26]], attack2: [[27], [28, 30, 29]], attack3: [[31], [32, 33, 34]],
    skill: [[35, 36], [37, 38]], leap: [[36, 9], [37, 38]], dash: [[40, 41], [30]], spin: [[31], [32]],
    beam: [[31], [39]], claw: [[42], [42, 43]], ult: [[44, 45, 46], [47, 47, 48]],
  },
  bust: uri('knight-portrait.jpg', 'jpeg'),
};
const boxes = fs.readFileSync('knight-fx.json', 'utf8');
const icons = Object.fromEntries(['attack', 'strike', 'super', 'potion'].map(n => [n, uri(`icon-${n}.jpg`, 'jpeg')]));

const code = `
// the Knight's painted effects: one image on black, added onto the scene
const KFX={img:new Image(),box:${boxes}};KFX.img.src='${uri('knight-fx.jpg', 'jpeg')}';
{const I=${JSON.stringify(icons)},st=document.createElement('style');
 st.textContent='.knightacts button::before{content:"";display:inline-block;width:24px;height:24px;margin-right:6px;vertical-align:middle;border-radius:5px;background:center/cover}'+
  [['atk','attack'],['skill','strike'],['super','super'],['pot','potion']].map(([id,n])=>'.knightacts #'+id+'::before{background-image:url('+I[n]+')}').join('');
 document.head.appendChild(st)}
// draw one effect centred on x,y, w wide
function kfx(g,key,x,y,w,a,flip){if(a<=0||!KFX.img.complete||!KFX.img.naturalWidth)return;const[sx,sy,sw,sh]=KFX.box[key],h=w*sh/sw;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=Math.min(1,a);g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(KFX.img,sx,sy,sw,sh,-w/2,-h/2,w,h);g.restore()}
// effects are worked out from the battle clock, so nothing has to be spawned or cleared
function knightFx(g,c,hv,fx){const fy=GY-34,hx=hv.p.x,
  // t seconds into an effect lasting d: calls draw(0..1) and fades it out over the last third
  play=(t,d,draw)=>{if(t>=0&&t<d){const u=t/d;draw(u,Math.min(1,(1-u)*3))}},
  one=(key,t,d,x,y,w)=>play(t,d,(u,a)=>kfx(g,key,x,y,w*(.8+.3*u),a));
 if(!c){const ha=F.heroAnim;if(!ha||F.lost)return;
  if(ha.k==='heavy'){const t=ha.t-.36;one('crack',t,.45,fx,GY-8,130);one('burst',t,.2,fx,fy,90)}
  else{const n=(F.swings-1+3)%3;one(['arc','thrust','ring'][n],ha.t-.28,.26,fx-14,fy,[90,104,116][n])}
  return}
 for(const h of c.hits){const t=c.t-h.at,pre=c.t-h.s;
  if(h.mv==='dash'){play(pre,h.at-h.s,u=>kfx(g,'ghost',hx+(fx-hx)*u-20,fy,70,.8));one('arc',t,.2,fx-10,fy,95)}
  else if(h.mv==='spin')one('ring',t+.05,.24,fx-6,fy,120);
  else if(h.mv==='beam'){play(pre,h.at-h.s,u=>kfx(g,'beam',150+(fx-20-150)*u,fy,110,1));one('burst',t,.22,fx,fy,95)}
  else if(h.mv==='claw')one('claw',t+.04,.24,fx-4,fy-6,90);
  else if(h.mv==='leap')one('dome',t,.3,fx,fy+8,115);
  else if(h.mv==='ult'){play(pre,h.end-h.s,(u,a)=>kfx(g,'rune',hx,GY,120,a));
   play(t,.62,(u,a)=>kfx(g,'pillar',fx+28,GY-84,100,a*.45));
   play(t,.42,u=>kfx(g,'lion',150+(fx-150)*Math.min(1,u*1.5),fy-14,165,1));
   play(t-.42,.2,(u,a)=>kfx(g,'lionFade',fx,fy-14,155,a));one('dust',t-.5,.35,fx,fy,110)}
  else if(h.mv==='mega'&&pre>=0){
   if(c.t<h.at){play(pre,h.at-h.s,u=>{kfx(g,'rune',hx,hv.p.y,130,Math.min(1,u*5));if(u<.62)kfx(g,'flare',hx,hv.p.y-34,80,.45+.25*Math.sin(u*60))})}
   else{play(t,1.2,(u,a)=>{kfx(g,'rune',fx,GY+2,180,a*.55);kfx(g,'pillar',fx+40,GY-108,135,a*.4)});
    play(t,.85,u=>kfx(g,'lion',90+(fx-90)*Math.min(1,u*2),fy-30,250,1));
    play(t-.85,.35,(u,a)=>kfx(g,'lionFade',fx,fy-30,240,a));
    one('nova',t-.1,.4,fx,fy,200);one('embers',t-1,.5,fx,GY-20,120);one('dust',t-1.1,.5,fx,fy,160)}}}}
`;
s = s.slice(0, i) + 'PACKS.knight=' + JSON.stringify(pack) + ';' + s.slice(eol);
// the code goes just before the battle section's hero() so it sits with the drawing
rep('const WIND={w:4.05,', code + 'const WIND={w:4.05,');
rep('if(c)megaFx(g,c,t,hv,fx);', "if(c)megaFx(g,c,t,hv,fx);\n if(S.cls==='Knight')knightFx(g,c,hv,fx);");
// his painted effects replace the drawn blades and cross
rep("if(S.cls==='Warrior'){ // crossed axes", "if(S.cls==='Knight'&&KFX.img.naturalWidth){}\n else if(S.cls==='Warrior'){ // crossed axes");
rep("const KNIGHT_MOVES=[['dash','Blazing Rush'],['spin','Flame Wheel'],['leap','Holy Smite'],['blink','Phantom Cut'],['leap','Lion Leap']];",
  "const KNIGHT_MOVES=[['dash','Teleport Strike'],['spin','Heavenly Cleave'],['beam','Celestial Beam'],['claw','Lion Claw'],['leap','Earthshatter']];");
// basic, light and medium swings take turns
rep("flip=sw&&pimg[sw][1].anim.attack2&&F.swings%2===0;", "turn=sw&&pimg[sw][1].anim.attack2?(F.swings-1+3)%3:0;");
rep("ha.k==='heavy'?'skill':flip?'attack2':'attack',", "ha.k==='heavy'?'skill':turn?'attack'+(turn+1):'attack',");
// the beam is thrown from range, the claw rushes in, and the painted cleave does not tumble
rep("if(h.mv==='dash')p.x=130+(far-130)*k*k;", "if(h.mv==='dash')p.x=130+(far-130)*k*k;\n if(h.mv==='beam')p.x=132;\n if(h.mv==='claw')p.x=130+(far-130)*Math.min(1,k*1.6);");
rep("if(h.mv==='spin'){o.rot=k<1?k*6.283:0;", "if(h.mv==='spin'){o.rot=k<1&&own!=='kn'?k*6.283:0;");
rep("$('skill').textContent=F.cd>0?", "$('atk').parentElement.classList.toggle('knightacts',S.cls==='Knight');$('skill').textContent=F.cd>0?");
fs.writeFileSync(f, s);
for (const m of s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new Function(m[1]);
console.log('parses', s.length);
