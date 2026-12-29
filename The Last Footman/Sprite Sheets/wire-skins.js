// Battle looks belong to a class: Greencloak, Roadblade and Blue Footman are Footman skins; the Warrior has Red Warrior.
// Run once, after wire-heroes.js.
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(file, 'utf8');
if (s.includes('function lookOf(')) throw new Error('already wired');

const swap = (from, to) => {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`expected 1 match, found ${n}: ${from.slice(0, 70)}`);
  s = s.replace(from, () => to);
};

swap(`const LOOKS=['Your own face','Footman - Greencloak','Footman - Roadblade','Emberford colours'];`,
`const LOOKS=['Your own face','Footman - Greencloak','Footman - Roadblade','Blue Footman'];
// which battle looks each class can wear; any other class has only its own face
const CLASS_LOOKS={Footman:[0,1,2,3],Warrior:[0,3]};
function lookOf(cls,look){return(CLASS_LOOKS[cls]||[0]).includes(look)?look:0}
const lookName=(cls,look)=>look===3&&cls==='Warrior'?'Red Warrior':LOOKS[look];
const lookBio=(cls,look)=>look===3&&cls==='Warrior'?"The garrison's war red, for a Footman who passed the Warrior's trial.":ROLL[look];
const draftCls=()=>draft.old?draft.old.cls:'Footman';`);

swap(`"The garrison's own colours: blue while you are a Footman, war red once you are a Warrior."];`,
`"The garrison's full blue kit: your own Footman, better armed."];`);

swap(`const packOf=name=>{if(name==='Knight')return'kn';const l=lookNow();return l&&(draft?name==='Footman'||l===3&&name==='Warrior':name===S.cls)?packKey(name,l):0};`,
`const packOf=name=>{if(name==='Knight')return'kn';const l=lookOf(name,lookNow());return l&&name===(draft?draftCls():S.cls)?packKey(name,l):0};`);

swap(`bust=function(cls,f,look){return cls==='Knight'?`,
`bust=function(cls,f,look){look=lookOf(cls,look);return cls==='Knight'?`);

// Hero tab
swap("(S.face||S.look?'':btn('look','🎨 Choose your face (one time)',false,'gold'))", "(S.face||lookOf(S.cls,S.look)?'':btn('look','🎨 Choose your face (one time)',false,'gold'))");
swap('${S.look?`<p class="bio">${ROLL[S.look]}</p>`:\'\'}', '${lookOf(S.cls,S.look)?`<p class="bio">${lookBio(S.cls,S.look)}</p>`:\'\'}');

// look picker: open on what this hero is wearing, step only through the class's own looks
swap('look:old&&old.look||0,fixed', 'look:old?lookOf(old.cls,old.look):0,fixed');
swap("draft.look=(draft.look+Number(x)+4)%4;", "const a=CLASS_LOOKS[draftCls()]||[0];draft.look=a[(a.indexOf(draft.look)+Number(x)+a.length)%a.length];");
swap("${bust('Footman',f,draft.look)}", '${bust(draftCls(),f,draft.look)}');
swap("draft.look===3?['Footman','Warrior'].map(n=>`<div>${showHero(n,130,96,0,n)}<small>${n}</small></div>`).join(''):draft.look?`<div>${showHero('Footman',170,96,0,LOOKS[draft.look])}<small>${LOOKS[draft.look]}</small></div>`",
  'draft.look?`<div>${showHero(draftCls(),170,96,0,lookName(draftCls(),draft.look))}<small>${lookName(draftCls(),draft.look)}</small></div>`');
swap('<b>${LOOKS[draft.look]}</b>', '<b>${lookName(draftCls(),draft.look)}</b>');
swap('<p class="bio">${ROLL[draft.look]}</p>', '<p class="bio">${lookBio(draftCls(),draft.look)}</p>');

fs.writeFileSync(file, s);
console.log('wired', Math.round(s.length / 1024), 'KB');
