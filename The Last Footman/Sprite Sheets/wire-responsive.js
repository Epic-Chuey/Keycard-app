// Phone, tablet and desktop/Mac tuning: layouts, touch behaviour, notch insets, Mac keyboard shortcuts.
// Run once, after wire-skins.js.
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(file, 'utf8');
if (s.includes('/* devices: ')) throw new Error('already wired');

const swap = (from, to) => {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`expected 1 match, found ${n}: ${from.slice(0, 70)}`);
  s = s.replace(from, () => to);
};

swap('content="width=device-width,initial-scale=1,viewport-fit=cover">',
  'content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#09070c"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="apple-mobile-web-app-title" content="Footman">');

const CSS = `/* devices: touch behaviour, notch insets, and layouts for tall and sideways screens */
button,summary,canvas,nav,#hud{-webkit-tap-highlight-color:transparent}
button{touch-action:manipulation}
button,nav,#hud,#battle,#camp,#win{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
button:active:not(:disabled){filter:brightness(1.3)}
@media(hover:hover) and (pointer:fine){button:hover:not(:disabled){filter:brightness(1.18)}}
@media(pointer:coarse){textarea{font-size:16px}}
body{padding-top:max(10px,env(safe-area-inset-top));padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}
body[data-v=battle]{padding-top:max(6px,env(safe-area-inset-top));padding-left:max(10px,env(safe-area-inset-left));padding-right:max(10px,env(safe-area-inset-right))}
nav{padding-left:max(6px,env(safe-area-inset-left));padding-right:max(6px,env(safe-area-inset-right))}
#toast{bottom:calc(84px + env(safe-area-inset-bottom))}
/* held upright on a phone or tablet: finger-sized battle buttons */
@media(orientation:portrait) and (min-height:640px) and (pointer:coarse){
#battle #actions button,#battle .foot button,#battle .aim button,#battle .pick button{min-height:44px;font-size:13px}
#battle .acts4 button{min-height:48px;font-size:13px}
}
@media(orientation:portrait) and (min-width:700px) and (min-height:900px) and (pointer:coarse){
#battle #actions button,#battle .foot button,#battle .aim button,#battle .pick button{min-height:54px;font-size:16px}
#battle .acts4 button{min-height:60px;font-size:17px}
}
/* sideways phones and tablets (and very short windows): battle on the left, controls on the right */
@media(orientation:landscape) and (min-width:600px) and (pointer:coarse),(orientation:landscape) and (min-width:600px) and (max-height:559px){
body[data-v=battle]{--side:clamp(220px,32vw,340px);--aw:min(calc((100vh - 62px)/.9),calc(100vw - var(--side) - 34px - env(safe-area-inset-left) - env(safe-area-inset-right)));--aw:min(calc((100dvh - 62px)/.9),calc(100vw - var(--side) - 34px - env(safe-area-inset-left) - env(safe-area-inset-right)));max-width:calc(var(--aw) + var(--side) + 34px)}
body[data-v=battle] #battle:not([hidden]){display:grid;grid-template-columns:var(--aw) var(--side);grid-template-rows:auto auto 1fr auto;column-gap:10px;justify-content:center;align-items:start}
body[data-v=battle] #battle .arena{grid-column:1;grid-row:1/span 3;max-width:none;width:100%;margin:0}
body[data-v=battle] #battle #stage{max-width:none;margin:0}
body[data-v=battle] #battle #trail{grid-column:1;grid-row:4;max-width:none;margin:5px 0 0}
body[data-v=battle] #battle #actions{grid-column:2;grid-row:1}
body[data-v=battle] #battle .foot{grid-column:2;grid-row:2;margin-top:8px}
body[data-v=battle] #battle .acts4{grid-template-columns:1fr 1fr}
body[data-v=battle] #battle .aim{flex-wrap:wrap}
body[data-v=battle] #battle .aim span{width:100%}
body[data-v=battle] #battle .aim button{min-width:0;padding:3px 2px}
body[data-v=battle] #battle #actions button,body[data-v=battle] #battle .foot button,body[data-v=battle] #battle .aim button{min-height:40px;font-size:12px}
body[data-v=battle] #battle .acts4 button{min-height:46px}
}
@media(orientation:landscape) and (min-width:600px) and (max-height:559px){
body[data-v=battle]{--aw:min(calc((100vh - 56px)*4/3),calc(100vw - var(--side) - 34px - env(safe-area-inset-left) - env(safe-area-inset-right)));--aw:min(calc((100dvh - 56px)*4/3),calc(100vw - var(--side) - 34px - env(safe-area-inset-left) - env(safe-area-inset-right)))}
body[data-v=battle] #battle #trail{display:none}
}
@media(orientation:landscape) and (min-width:900px) and (min-height:700px) and (pointer:coarse){
body[data-v=battle] #battle #actions button,body[data-v=battle] #battle .foot button,body[data-v=battle] #battle .aim button{min-height:52px;font-size:15px}
body[data-v=battle] #battle .acts4 button{min-height:60px}
}
/* tablets: larger menus between battles */
@media(min-width:700px) and (min-height:700px) and (pointer:coarse){
#view,nav,body:not([data-v=battle]) #hud{zoom:1.2}
body:not([data-v=battle]),nav{max-width:720px}
}
/* sideways phones: less chrome, and the face and look picker side by side so its arrows stay on screen */
@media(orientation:landscape) and (max-height:500px){
body:not([data-v=battle]){padding-bottom:64px}
h1#logo,body[data-v=map] #logo,body[data-v=sel] #logo{display:none}
nav{padding-top:4px;padding-bottom:calc(4px + env(safe-area-inset-bottom))}
nav button{min-height:36px;padding:3px 2px}
#view .hcard .bust{width:120px}
#toast{bottom:calc(58px + env(safe-area-inset-bottom))}
#maker .box{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr) auto auto auto;column-gap:10px;max-width:660px}
#maker .preview{grid-column:1;grid-row:1/-1;min-height:0;overflow:auto;align-self:center;max-height:100%}
#maker .preview .bust{height:clamp(90px,34vh,150px)}
#maker .page{grid-column:2;grid-row:1;margin:0}
#maker .box>p,#maker .box>.row,#maker .box>button{grid-column:2}
#maker .box>.lock{font-size:11px;margin-top:2px}
}
`;
swap('</style></head><body>', CSS + '</style></head><body>');

// keyboard play for Mac and desktop: 1 Attack, 2 Strike, 3 Super, 4 Potion, Space or Enter for the story
const click = "document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act(b.dataset.a)});";
swap(click, click + `
 document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName))return;
  const open=i=>!$(i).hidden;
  if(open('scene')){if(e.key===' '||e.key==='Enter'){e.preventDefault();$('next').click()}return}
  if(open('guide')||open('maker')||open('win')||open('camp')||!open('battle'))return;
  const id={1:'atk',2:'skill',3:'super',4:'pot'}[e.key];if(id){e.preventDefault();$(id).click()}});
 for(const[id,tip]of[['atk','Attack (key 1)'],['skill','Skill (key 2)'],['super','Super (key 3)'],['pot','Potion (key 4)']])$(id).title=tip;`);

fs.writeFileSync(file, s);
console.log('wired', Math.round(s.length / 1024), 'KB');
