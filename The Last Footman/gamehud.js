// The game screen: controls that float over the town and the arena, joystick on the left, round buttons on the right,
// item slots along the bottom, menu icons, clock and gold in the top corner.
const gamehud = (() => {
  const css = `
.gstick{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));width:var(--stick,120px);height:var(--stick,120px);border-radius:50%;background:radial-gradient(circle,#0b081244 55%,#0b0812aa);border:2px solid #ffffff33;touch-action:none;-webkit-user-select:none;user-select:none}
.gstick::before{content:'MOVE';position:absolute;left:50%;top:-16px;translate:-50% 0;font:800 9px Figures,system-ui,sans-serif;letter-spacing:.14em;color:#f3e7cf;text-shadow:0 1px 3px #000}
.gstick i{position:absolute;left:50%;top:50%;width:40%;height:40%;border-radius:50%;translate:-50% -50%;background:#d9d4c9cc;box-shadow:0 2px 8px #000a;pointer-events:none}
.ginfo{display:flex;gap:8px;justify-content:flex-end;align-items:center;font:800 11px Figures,system-ui,sans-serif;color:#f3e7cf;text-shadow:0 1px 3px #000,0 0 4px #000;white-space:nowrap}
.ginfo b{color:#ffd66b}
.ginfo s{text-decoration:none;color:#e4c27a}

/* ---------- town ---------- */
#yard{display:block}
#yard .yview{position:absolute;inset:0}
#yard .ytop{position:absolute;left:0;right:0;top:0;z-index:2;display:block;border:0;padding:0;pointer-events:none}
#yard .gcard{position:absolute;left:max(8px,env(safe-area-inset-left));top:max(6px,env(safe-area-inset-top));width:clamp(170px,34vw,300px);text-align:left}
#yard .gcard canvas{display:block;width:100%;height:auto;filter:drop-shadow(0 3px 5px #000)}
#yard .gname{display:block;font:900 12px Figures,Cinzel,Alegreya,serif;color:#ffe7a8;text-shadow:0 1px 3px #000,0 0 5px #000;padding-left:40%}
#yard .gquest{margin-top:4px;padding:4px 8px;max-width:210px;background:linear-gradient(90deg,#0b0812cc,#0b081200);font:600 11px/1.3 Figures,Alegreya,serif;color:#f3e7cf;text-shadow:0 1px 2px #000}
#yard .gquest small{display:block;color:#e4c27a;font-size:10px}
#yard .gplace{position:absolute;left:50%;translate:-50% 0;top:max(8px,env(safe-area-inset-top));text-align:center;white-space:nowrap;text-shadow:0 1px 3px #000,0 0 8px #000}
#yard .gplace b{display:block;font:900 16px Figures,Cinzel,Alegreya,serif;color:#f3e7cf}
#yard .gplace small{font-size:11px;color:#d9c9a8}
#yard .gcorner{position:absolute;right:max(8px,env(safe-area-inset-right));top:max(6px,env(safe-area-inset-top));display:flex;flex-direction:column;align-items:flex-end;gap:4px}
#yard .gicons{display:flex;gap:4px;pointer-events:auto}
#yard .gicons button{width:36px;min-height:36px;padding:0;font-size:15px;border-radius:9px;background:#0b0812cc;border:1px solid #e4c27a55}
#yard .gnorth{font:800 10px Figures,system-ui,sans-serif;color:#e4c27a;text-align:center;line-height:1.1;text-shadow:0 1px 3px #000}
#yard .yplaces{position:absolute;right:8px;top:96px;z-index:3;display:flex;flex-direction:column;gap:5px;padding:8px;border:1px solid #a8824a;border-radius:10px;background:#1c1210f2}
#yard .yprompt{top:auto;bottom:calc(var(--stick,120px) + 70px)}
#yard .gpad{position:absolute;right:max(8px,env(safe-area-inset-right));bottom:calc(8px + env(safe-area-inset-bottom));width:178px;height:158px;z-index:2;transform-origin:bottom right;scale:var(--pad,1)}
#yard .gpad button{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0;min-height:0;border-radius:50%;background:#0b0812b8;border:2px solid #e4c27a55;font:800 10px Figures,system-ui,sans-serif;text-transform:uppercase;color:#f3e7cf}
#yard .gpad button b{font-size:17px;line-height:1.05}
#yard .gpad [data-y=attack]{right:46px;bottom:30px;width:68px;height:68px;border-color:#ffd45a;box-shadow:0 0 14px #ffd45a66}
#yard .gpad [data-y=attack] b{font-size:24px}
#yard .gpad [data-y=dash]{right:118px;bottom:0;width:58px;height:58px;border-color:#ff7a62;box-shadow:0 0 12px #ff5a4466}
#yard .gpad [data-y=heavy]{right:120px;bottom:64px;width:50px;height:50px}
#yard .gpad [data-y=parry]{right:80px;bottom:106px;width:50px;height:50px}
#yard .gpad [data-y=jump]{right:24px;bottom:106px;width:50px;height:50px}
#yard .gpad [data-y=talk]{right:0;bottom:42px;width:44px;height:44px;border-radius:12px}
#yard .gslots{position:absolute;left:50%;translate:-50% 0;bottom:calc(8px + env(safe-area-inset-bottom));z-index:2;display:flex;gap:3px;padding:4px 6px;border-radius:999px;background:#0b0812cc;border:1px solid #e4c27a44}
#yard .gslots button{position:relative;width:40px;min-height:40px;padding:0;font-size:18px;border-radius:9px;background:#1d1628;border:1px solid #e4c27a44}
#yard .gslots button img{width:26px;height:26px;object-fit:contain;vertical-align:middle}
#yard .gslots button u{position:absolute;right:3px;bottom:1px;text-decoration:none;font:900 10px Figures,system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000}
#yard .gslots button.none{opacity:.45}
#yard .gsprint{position:absolute;left:calc(var(--stick,120px) + 16px + env(safe-area-inset-left));bottom:calc(58px + env(safe-area-inset-bottom));z-index:2;font-size:10px;line-height:1.2;padding:4px 9px;min-height:34px;background:#0b0812cc;border:1px solid #e4c27a44;touch-action:none}
#yard:has(.yshop:not([hidden])) :is(.gstick,.gpad,.gslots,.gsprint),#yard:has(.yhud:not([hidden])) :is(.gstick,.gpad,.gslots,.gsprint){display:none}
@media (orientation:portrait){
#yard .gcard{width:min(50vw,300px)}
#yard .gplace{top:calc(178px + env(safe-area-inset-top))}
#yard .gicons button{width:32px;min-height:32px}
#yard .yplaces{top:44px}
#yard .gstick,#yard .gpad{bottom:calc(72px + env(safe-area-inset-bottom))}
#yard .gsprint{left:12px;bottom:calc(var(--stick,120px) + 96px + env(safe-area-inset-bottom))}
}
@media (orientation:portrait){
#yard{--stick:124px;--pad:1.04}
#yard .yview::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(#0b0812e0,#0b081200 22%,#0b081200 64%,#0b0812ee)}
#yard .gslots{border-color:#e4c27a99;box-shadow:0 0 16px #000a}
#yard .gslots button{width:48px;min-height:46px;font-size:21px}
#yard .gstick{background:radial-gradient(circle,#2a1c3ccc 55%,#0b0812dd);border-color:#e4c27a77;box-shadow:0 0 18px #000a,inset 0 0 22px #e4c27a22}
#yard .gstick i{background:radial-gradient(circle at 35% 30%,#fff7d6,#d9b25a 55%,#7a5418)}
#yard .gplace b{font-size:20px;letter-spacing:.06em;color:#ffe7a8}
}
@media (max-width:360px){#yard{--stick:104px;--pad:.88}}
#yard .gpad button,#yard .gslots button,body[data-v=battle] #battle button{transition:scale .08s}
#yard .gpad button:active,#yard .gslots button:active,body[data-v=battle] #battle button:active{scale:.9}
@media (max-height:420px){#yard{--stick:96px;--pad:.86}#yard .gcard{width:184px}#yard .gicons button{width:30px;min-height:30px;font-size:13px}#yard .gquest{font-size:10px}#yard .gsprint{display:none}#yard .gslots button{width:32px;min-height:32px}}
@media (hover:none){#yard .gpad button small{display:none}}

/* ---------- arena ---------- */
body[data-v=battle]{overflow:hidden}
html body[data-v=battle] #battle:not([hidden]){display:block}
html body[data-v=battle] #battle{--ic:26px;--sw:112px;--stick:120px}
html body[data-v=battle] #battle .arena{position:fixed;inset:0;margin:auto;width:min(100vw,177.78dvh);height:min(100dvh,75vw);max-width:none}
html body[data-v=battle] #battle #stage{width:100%;height:100%;max-width:none;margin:0;border:0;border-radius:0}
html body[data-v=battle] #battle .acts4:not([hidden]),html body[data-v=battle] #battle .aim,html body[data-v=battle] #battle .foot,html body[data-v=battle] #battle #actions .row:not([hidden]),html body[data-v=battle] #battle #actions{display:contents}
/* the round buttons, bottom right */
html body[data-v=battle] #battle :is(#atk,#skill,#rjump,#rdash){position:fixed;flex:none;flex-direction:column;gap:0;margin:0;padding:2px;min-width:0;min-height:0;border-radius:50%;background:#0b0812c4;border:2px solid #e4c27a66;font-size:9px;line-height:1.05;overflow:hidden}
html body[data-v=battle] #battle #atk{right:calc(56px + env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));width:72px;height:72px;--ic:36px;border-color:#ffd45a;box-shadow:0 0 14px #ffd45a66}
html body[data-v=battle] #battle #rdash{right:calc(130px + env(safe-area-inset-right));bottom:calc(8px + env(safe-area-inset-bottom));width:58px;height:58px;border-color:#ff7a62}
html body[data-v=battle] #battle #skill{right:calc(132px + env(safe-area-inset-right));bottom:calc(72px + env(safe-area-inset-bottom));width:56px;height:56px}
html body[data-v=battle] #battle #rjump{right:calc(6px + env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));width:46px;height:46px;--ic:22px}
html body[data-v=battle] #battle .aim button[data-a=sup]{position:fixed;white-space:pre-line;right:calc(6px + env(safe-area-inset-right));bottom:calc(108px + env(safe-area-inset-bottom));width:var(--sw);flex:none;margin:0;font-size:9px}
/* quick slots along the bottom */
html body[data-v=battle] #battle :is(#pot,#apot,#auto,#spd){position:fixed;flex:none;flex-direction:column;bottom:calc(8px + env(safe-area-inset-bottom));left:calc(50% + var(--x));width:46px;height:46px;min-height:0;min-width:0;margin:0;padding:1px;gap:0;border-radius:11px;background:#0b0812d0;border:1px solid #e4c27a55;font-size:8px;line-height:1.05;overflow:hidden;--ic:22px}
html body[data-v=battle] #battle #pot{--x:-97px}
html body[data-v=battle] #battle #apot{--x:-48px}
html body[data-v=battle] #battle #auto{--x:1px}
html body[data-v=battle] #battle #spd{--x:50px}
/* menu icons, top right under the foe's bar */
html body[data-v=battle] #battle :is(#info,#leave,#autoopt){position:fixed;flex:none;top:calc(var(--gtop) + 0px);width:34px;height:34px;min-width:0;min-height:0;margin:0;padding:0;border-radius:9px;background:#0b0812cc;border:1px solid #e4c27a55;font-size:0;overflow:hidden;--ic:22px}
html body[data-v=battle] #battle #info{right:calc(8px + env(safe-area-inset-right));font-size:0}
html body[data-v=battle] #battle #info::after{content:'📖';font-size:15px}
html body[data-v=battle] #battle #autoopt{right:calc(46px + env(safe-area-inset-right));font-size:15px}
html body[data-v=battle] #battle #leave{right:calc(84px + env(safe-area-inset-right))}
html body[data-v=battle] #battle{--gtop:calc(max(0px, (100dvh - 75vw)/2) + min(100dvh, 75vw)*.17)}
html body[data-v=battle] #battle .arena :is(#musbtn,#histbtn){top:17%;bottom:auto;width:34px;height:34px;font-size:15px;border-radius:9px}
html body[data-v=battle] #battle .arena #musbtn{right:122px}
html body[data-v=battle] #battle .arena #histbtn{right:160px}
html body[data-v=battle] #battle .arena #hist{top:calc(17% + 40px);bottom:auto;right:8px}
html body[data-v=battle] #battle #optpanel:not([hidden]){position:fixed;right:8px;top:calc(var(--gtop) + 40px);margin:0;padding:8px 12px;border-radius:10px;border:1px solid #a8824a;background:#1c1210f2;display:flex;flex-direction:column;gap:6px;z-index:4}
/* when the fight is done the way out is the big button */
html body[data-v=battle] #battle:has(.acts4[hidden]) #leave{right:auto;left:50%;translate:-50% 0;top:auto;bottom:calc(64px + env(safe-area-inset-bottom));width:auto;height:44px;padding:4px 22px;font-size:14px;flex-direction:row;gap:6px}
html body[data-v=battle] #battle:has(.acts4[hidden]) :is(#rjump,#rdash,.aim button[data-a=sup],.gstick){display:none}
/* the log, the trail and the place */
html body[data-v=battle] #battle #log{position:fixed;left:50%;translate:-50% 0;bottom:calc(60px + env(safe-area-inset-bottom));width:max-content;max-width:min(44vw,460px);min-height:0;margin:0;padding:2px 10px;border:0;border-radius:999px;background:#0b0812b0;font-size:12px;pointer-events:none}
html body[data-v=battle] #battle #log:is(:empty){display:none}
html body[data-v=battle] #battle #trail{display:none}
#battle .aplace{position:fixed;left:50%;translate:-50% 0;top:calc(max(0px, (100dvh - 75vw)/2) + 4px + env(safe-area-inset-top));white-space:nowrap;font:900 11px Figures,Cinzel,Alegreya,serif;color:#f3e7cf;text-shadow:0 1px 3px #000,0 0 6px #000;pointer-events:none}
#battle .acorner{position:fixed;right:calc(8px + env(safe-area-inset-right));top:calc(var(--gtop) + 38px);pointer-events:none}
html body[data-v=battle] #battle:has(#roampad[hidden]) .gstick{display:none}
html body[data-v=battle] #battle .arena #picks{left:28%!important;right:28%!important;bottom:104px!important}
/* held upright: a tall battlefield on top, a command dock under your thumbs.
   --u is one dock unit (the dock is drawn 390 wide), so every screen keeps the same arrangement, only larger or smaller */
@media (orientation:portrait){
html body[data-v=battle] #battle{--u:min(.2564vw,.125dvh,1.6px);--top:calc(44px + env(safe-area-inset-top));--ah:min(127.8vw,calc(100dvh - var(--top) - var(--u)*316 - env(safe-area-inset-bottom)));--stick:calc(var(--u)*136);--sw:calc(var(--u)*78);--gtop:var(--top)}
html body[data-v=battle] #battle .arena{inset:var(--top) 0 auto;margin:0;width:100vw;height:var(--ah);max-width:none;max-height:none;box-shadow:0 2px 0 #e4c27a,0 8px 22px #000}
#battle::before{content:'';position:fixed;left:0;right:0;top:calc(var(--top) + var(--ah) + 2px);bottom:0;background:radial-gradient(120% 60% at 50% 0,#3a2150aa,transparent 70%),linear-gradient(#1b1226,#0b0812)}
#battle::after{content:'';position:fixed;left:0;right:0;top:0;height:var(--top);background:linear-gradient(#1b1226,#0b0812);border-bottom:2px solid #e4c27a}
/* the top bar: clock and gold, the place, the menu */
html body[data-v=battle] #battle .aplace{top:calc(14px + env(safe-area-inset-top));left:72px;right:122px;translate:none;transform:none;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(11px,3.4vw,17px);z-index:1;color:#ffe7a8}
html body[data-v=battle] #battle .acorner{top:calc(9px + env(safe-area-inset-top));left:8px;right:auto;font-size:10px;gap:4px;z-index:1;flex-direction:column;align-items:flex-start;line-height:1.1}
html body[data-v=battle] #battle .acorner s{display:none}
html body[data-v=battle] #battle :is(#info,#leave,#autoopt){top:calc(6px + env(safe-area-inset-top));z-index:1}
html body[data-v=battle] #battle #info{right:8px}
html body[data-v=battle] #battle #autoopt{right:45px}
html body[data-v=battle] #battle #leave{right:82px}
html body[data-v=battle] #battle .arena :is(#musbtn,#histbtn){top:auto;bottom:8px}
html body[data-v=battle] #battle .arena #musbtn{right:8px}
html body[data-v=battle] #battle .arena #histbtn{right:46px}
html body[data-v=battle] #battle .arena #hist{top:auto;bottom:46px}
html body[data-v=battle] #battle .arena #picks{left:8px!important;right:92px!important;bottom:8px!important}
html body[data-v=battle] #battle .arena #chips{left:8px;top:calc(25vw + 4px);width:40%;text-align:left;justify-content:flex-start}
html body[data-v=battle] #battle #trail{display:block;position:fixed;left:8px;width:calc(100vw - 16px);height:calc(var(--u)*56);aspect-ratio:auto;object-fit:fill;max-width:none;top:calc(var(--top) + var(--ah) + 7px);margin:0}
html body[data-v=battle] #battle #log{top:calc(var(--top) + var(--ah) - 32px);bottom:auto;max-width:62vw;left:8px;translate:none;text-align:left}
/* thumb-sized buttons */
html body[data-v=battle] #battle #atk{right:calc(var(--u)*62);bottom:calc(var(--u)*92 + env(safe-area-inset-bottom));width:calc(var(--u)*104);height:calc(var(--u)*104);min-height:0;--ic:calc(var(--u)*52);font-size:calc(var(--u)*13)!important;padding:0}
html body[data-v=battle] #battle #rdash{right:calc(var(--u)*162);bottom:calc(var(--u)*72 + env(safe-area-inset-bottom));width:calc(var(--u)*70);height:calc(var(--u)*70);min-height:0;--ic:calc(var(--u)*31);font-size:calc(var(--u)*10)!important;padding:0}
html body[data-v=battle] #battle #skill{right:calc(var(--u)*160);bottom:calc(var(--u)*150 + env(safe-area-inset-bottom));width:calc(var(--u)*70);height:calc(var(--u)*70);min-height:0;--ic:calc(var(--u)*33);font-size:calc(var(--u)*10)!important;padding:0}
html body[data-v=battle] #battle #rjump{right:calc(var(--u)*4);bottom:calc(var(--u)*66 + env(safe-area-inset-bottom));width:calc(var(--u)*60);height:calc(var(--u)*60);min-height:0;--ic:calc(var(--u)*27);font-size:calc(var(--u)*9.5)!important;padding:0}
html body[data-v=battle] #battle #atk{border-width:3px}
html body[data-v=battle] #battle .aim button[data-a=sup]{right:calc(var(--u)*2);bottom:calc(var(--u)*188 + env(safe-area-inset-bottom));width:calc(var(--u)*76);padding:0;letter-spacing:0;font-size:calc(var(--u)*7.6)!important;line-height:1.15}
html body[data-v=battle] #battle .gstick{left:calc(var(--u)*10);bottom:calc(var(--u)*70 + env(safe-area-inset-bottom));background:radial-gradient(circle,#2a1c3c 55%,#0b0812);border-color:#e4c27a77;box-shadow:0 0 18px #000a,inset 0 0 22px #e4c27a22}
html body[data-v=battle] #battle .gstick i{background:radial-gradient(circle at 35% 30%,#fff7d6,#d9b25a 55%,#7a5418)}
html body[data-v=battle] #battle :is(#pot,#apot,#auto,#spd){width:calc(var(--u)*86);height:calc(var(--u)*52);min-height:0;--ic:calc(var(--u)*25);font-size:calc(var(--u)*9.5)!important;line-height:1.1;padding:0 2px;bottom:calc(var(--u)*8 + env(safe-area-inset-bottom));background:linear-gradient(#251a36,#120c1c);border-color:#e4c27a77}
html body[data-v=battle] #battle #pot{--x:calc(var(--u)*-181)}
html body[data-v=battle] #battle #apot{--x:calc(var(--u)*-89)}
html body[data-v=battle] #battle #auto{--x:calc(var(--u)*3)}
html body[data-v=battle] #battle #spd{--x:calc(var(--u)*95)}
}
@media (max-height:420px){
html body[data-v=battle] #battle{--stick:96px;--sw:92px}
html body[data-v=battle] #battle #atk{width:64px;height:64px;--ic:30px;right:calc(50px + env(safe-area-inset-right))}
html body[data-v=battle] #battle #rdash{right:calc(116px + env(safe-area-inset-right));width:50px;height:50px;--ic:22px}
html body[data-v=battle] #battle #skill{right:calc(118px + env(safe-area-inset-right));bottom:calc(62px + env(safe-area-inset-bottom));width:50px;height:50px;--ic:22px}
html body[data-v=battle] #battle #rjump{width:40px;height:40px;--ic:18px}
html body[data-v=battle] #battle .aim button[data-a=sup]{bottom:calc(98px + env(safe-area-inset-bottom))}
html body[data-v=battle] #battle :is(#pot,#apot,#auto,#spd){width:38px;height:40px;--ic:18px}
html body[data-v=battle] #battle #pot{--x:-80px}
html body[data-v=battle] #battle #apot{--x:-40px}
html body[data-v=battle] #battle #auto{--x:0px}
html body[data-v=battle] #battle #spd{--x:40px}
html body[data-v=battle] #battle #log{bottom:calc(52px + env(safe-area-inset-bottom));font-size:11px;max-width:40vw}
}
/* room to spare: bigger controls */
@media (min-width:1000px) and (min-height:650px){
#yard{--stick:160px;--pad:1.35}
#yard .gicons button{width:44px;min-height:44px;font-size:19px}
#yard .gslots button{width:52px;min-height:52px;font-size:24px}
#yard .gcard{width:340px}
.ginfo{font-size:14px}
html body[data-v=battle] #battle .aplace{font-size:16px}
html body[data-v=battle] #battle{--stick:180px}
}
@media (min-width:1000px) and (min-height:650px) and (orientation:landscape){
html body[data-v=battle] #battle :is(#atk,#skill,#rjump,#rdash,.aim button[data-a=sup],#pot,#apot,#auto,#spd){zoom:1.7}
}
/* short and sideways: the field takes the whole screen, and the controls are small, clear and wordless */
@media (orientation:landscape) and (max-height:500px){
html body[data-v=battle] #battle{--u:clamp(.66px,min(.278dvh,.143vw),1.2px);--stick:calc(var(--u)*108);--sw:calc(var(--u)*62);--row:calc(17dvh + 4px)}
html body[data-v=battle] #battle .arena{inset:0;margin:0;width:100vw;height:100dvh;max-height:none}
html body[data-v=battle] #battle :is(#atk,#skill,#rjump,#rdash,#pot,#apot,#auto,#spd){font-size:0!important;gap:0;justify-content:center;min-height:0}
html body[data-v=battle] #battle #atk{right:calc(var(--u)*56 + env(safe-area-inset-right));bottom:calc(var(--u)*14);width:calc(var(--u)*92);height:calc(var(--u)*92);--ic:calc(var(--u)*48);padding:0;border:1.5px solid #ffd45acc;background:#0b081288;box-shadow:none}
html body[data-v=battle] #battle #rdash{right:calc(var(--u)*148 + env(safe-area-inset-right));bottom:calc(var(--u)*4);width:calc(var(--u)*60);height:calc(var(--u)*60);--ic:calc(var(--u)*28);padding:0;border:1.5px solid #ff7a62aa;background:#0b081288;box-shadow:none}
html body[data-v=battle] #battle #skill{right:calc(var(--u)*146 + env(safe-area-inset-right));bottom:calc(var(--u)*70);width:calc(var(--u)*60);height:calc(var(--u)*60);--ic:calc(var(--u)*30);padding:0;border:1.5px solid #e4c27a66;background:#0b081288;box-shadow:none}
html body[data-v=battle] #battle #rjump{right:calc(var(--u)*4 + env(safe-area-inset-right));bottom:calc(var(--u)*8);width:calc(var(--u)*50);height:calc(var(--u)*50);--ic:calc(var(--u)*23);padding:0;border:1.5px solid #e4c27a66;background:#0b081288;box-shadow:none}
html body[data-v=battle] #battle .aim button[data-a=sup]{right:calc(var(--u)*4 + env(safe-area-inset-right));bottom:calc(var(--u)*108);width:var(--sw);padding:0;font-size:8px!important;line-height:1.1;letter-spacing:0}
html body[data-v=battle] #battle :is(#pot,#apot,#auto,#spd){position:fixed;width:calc(var(--u)*48);height:calc(var(--u)*48);--ic:calc(var(--u)*27);padding:0;bottom:6px;border:1px solid #e4c27a55;border-radius:9px;background:#0b081288;box-shadow:none}
html body[data-v=battle] #battle #pot{--x:calc(var(--u)*-102)}
html body[data-v=battle] #battle #apot{--x:calc(var(--u)*-52)}
html body[data-v=battle] #battle #auto{--x:calc(var(--u)*-2)}
html body[data-v=battle] #battle #spd{--x:calc(var(--u)*48)}
html body[data-v=battle] #battle :is(#pot,#apot,#auto,#spd)::after{content:attr(data-n);font:900 10px/1 Figures,system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000}
html body[data-v=battle] #battle :is(#pot,#apot)::after{position:absolute;right:2px;bottom:1px}
html body[data-v=battle] #battle #auto::after{font-size:15px}
html body[data-v=battle] #battle #apot[data-n="✕"]{opacity:.5}
html body[data-v=battle] #battle .gstick{left:calc(8px + env(safe-area-inset-left));bottom:8px;background:#0b081255;border:1px solid #e4c27a55;box-shadow:none;opacity:.85}
html body[data-v=battle] #battle .gstick::before{display:none}
html body[data-v=battle] #battle :is(#info,#autoopt),html body[data-v=battle] #battle:not(:has(.acts4[hidden])) #leave,html body[data-v=battle] #battle .arena :is(#musbtn,#histbtn){top:var(--row);bottom:auto;width:26px;height:26px;padding:0;font-size:12px!important;border-radius:7px;background:#0b081288;border:1px solid #e4c27a44;--ic:15px}
html body[data-v=battle] #battle #info::after{font-size:12px}
html body[data-v=battle] #battle #info{right:calc(6px + env(safe-area-inset-right))}
html body[data-v=battle] #battle #autoopt{right:calc(36px + env(safe-area-inset-right))}
html body[data-v=battle] #battle .arena #histbtn{right:calc(66px + env(safe-area-inset-right))}
html body[data-v=battle] #battle .arena #musbtn{right:calc(96px + env(safe-area-inset-right))}
html body[data-v=battle] #battle:not(:has(.acts4[hidden])) #leave{right:calc(126px + env(safe-area-inset-right));font-size:0!important}
html body[data-v=battle] #battle .arena #hist{top:calc(var(--row) + 30px)}
html body[data-v=battle] #battle #optpanel:not([hidden]){top:calc(var(--row) + 30px);max-height:60dvh;overflow:auto}
html body[data-v=battle] #battle .aplace{top:2px;font-size:9px;z-index:1}
html body[data-v=battle] #battle .acorner{display:none}
html body[data-v=battle] #battle #log{bottom:calc(var(--u)*56);font-size:9px}
html body[data-v=battle] #battle .arena #picks{bottom:calc(var(--u)*58)!important}
}

/* small, see-through buttons everywhere: the picture and a thin ring, the field behind */
@media (orientation:landscape) and (min-height:501px) and (max-height:649px), (orientation:landscape) and (min-height:501px) and (max-width:999px){
html body[data-v=battle] #battle :is(#atk,#skill,#rjump,#rdash,.aim button[data-a=sup],#pot,#apot,#auto,#spd){zoom:1.25}
}
@media (orientation:landscape) and (min-height:501px){html body[data-v=battle] #battle{--stick:140px}}
html body[data-v=battle] #battle :is(#atk,#skill,#rjump,#rdash,#pot,#apot,#auto,#spd,#info,#autoopt,#musbtn,#histbtn),html body[data-v=battle] #battle:not(:has(.acts4[hidden])) #leave{background-color:#0b081233!important;background-image:none!important;box-shadow:none!important;border-width:1px!important;text-shadow:0 1px 2px #000,0 0 3px #000}
html body[data-v=battle] #battle .gstick{background:#0b081222;border:1px solid #e4c27a55;box-shadow:none}
html body[data-v=battle] #battle .gstick i{opacity:.55}
body #yard{--stick:92px;--pad:.78}
body #yard .gpad button,body #yard .gicons button,body #yard .gslots button,body #yard .gsprint{background:#0b081233;box-shadow:none!important;border-width:1px;text-shadow:0 1px 2px #000,0 0 3px #000}
body #yard .gslots{background:transparent;border:0;box-shadow:none;padding:2px;gap:6px}
body #yard .gslots button{width:36px;min-height:36px;font-size:16px;border:1px solid #e4c27a55}
body #yard .gslots button img{width:20px;height:20px}
body #yard .gicons button{width:30px;min-height:30px;font-size:13px;border-color:#e4c27a44}
body #yard .gstick{background:#0b081222;border:1px solid #e4c27a55;box-shadow:none}
body #yard .gstick i{opacity:.55}
body #yard .gsprint{font-size:9px;padding:3px 8px;min-height:0}
@media (orientation:portrait){
body #yard .gcard{width:min(44vw,250px)}
body #yard .gplace b{font-size:16px}
body #yard .gstick,body #yard .gpad{bottom:calc(58px + env(safe-area-inset-bottom))}
}
@media (orientation:landscape) and (max-height:500px){
body #yard{--stick:72px;--pad:.64}
body #yard .gstick::before{display:none}
body #yard .gcard{width:150px}
body #yard .gicons button{width:24px;min-height:24px;font-size:11px}
body #yard .gslots button{width:28px;min-height:28px;font-size:13px}
body #yard .gslots button img{width:16px;height:16px}
}
@media (min-width:1000px) and (min-height:650px){
body #yard{--stick:112px;--pad:.95}
body #yard .gcard{width:290px}
body #yard .gicons button{width:36px;min-height:36px;font-size:16px}
body #yard .gslots button{width:42px;min-height:42px;font-size:19px}
}
@media (max-height:260px){body #yard .gquest{display:none}}

/* one button size in every view; it only shrinks where the screen cannot hold it */
html body[data-v=battle] #battle{--b:1.1px;--base:14px;--stick:calc(var(--b)*130)}
@media (orientation:portrait){html body[data-v=battle] #battle{--b:min(1.1px,.268vw,.13dvh);--base:calc(var(--u)*72);--stick:calc(var(--b)*130)}}
@media (orientation:landscape) and (max-height:500px){html body[data-v=battle] #battle{--b:clamp(.6px,min(.23dvh,.17vw),1.1px);--base:4px;--stick:calc(var(--b)*130)}}
html body[data-v=battle] #battle #atk{zoom:1!important;right:calc(var(--b)*56 + env(safe-area-inset-right));bottom:calc(var(--base) + var(--b)*18 + env(safe-area-inset-bottom));width:calc(var(--b)*100);height:calc(var(--b)*100);--ic:calc(var(--b)*50)}
html body[data-v=battle] #battle #rdash{zoom:1!important;right:calc(var(--b)*152 + env(safe-area-inset-right));bottom:calc(var(--base) + var(--b)*0 + env(safe-area-inset-bottom));width:calc(var(--b)*66);height:calc(var(--b)*66);--ic:calc(var(--b)*30)}
html body[data-v=battle] #battle #skill{zoom:1!important;right:calc(var(--b)*150 + env(safe-area-inset-right));bottom:calc(var(--base) + var(--b)*76 + env(safe-area-inset-bottom));width:calc(var(--b)*66);height:calc(var(--b)*66);--ic:calc(var(--b)*31)}
html body[data-v=battle] #battle #rjump{zoom:1!important;right:calc(var(--b)*4 + env(safe-area-inset-right));bottom:calc(var(--base) + var(--b)*6 + env(safe-area-inset-bottom));width:calc(var(--b)*54);height:calc(var(--b)*54);--ic:calc(var(--b)*25)}
@media not all and (orientation:landscape) and (max-height:500px){
html body[data-v=battle] #battle #atk{font-size:calc(var(--b)*13)!important}
html body[data-v=battle] #battle :is(#rdash,#skill){font-size:calc(var(--b)*10)!important}
html body[data-v=battle] #battle #rjump{font-size:calc(var(--b)*9.5)!important}}
@media (orientation:landscape) and (min-height:501px) and (max-height:649px), (orientation:landscape) and (min-height:501px) and (max-width:999px){html body[data-v=battle] #battle .aim button[data-a=sup]{bottom:148px!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // a joystick that presses the walking keys for you; `keys` gives the set of held keys
  function stick(host, keys, onStart) {
    const el = document.createElement('div'); el.className = 'gstick'; el.innerHTML = '<i></i>'; el.setAttribute('aria-hidden', 'true'); host.appendChild(el);
    const nub = el.firstChild, CODES = ['KeyA', 'KeyD', 'KeyW', 'KeyS'];
    let id = null;
    const set = (x, y) => { const k = keys(), on = [x < -.35, x > .35, y < -.35, y > .35]; CODES.forEach((c, i) => on[i] ? k.add(c) : k.delete(c)); };
    const move = e => {
      const r = el.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
      const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
      nub.style.left = 50 + x * 32 + '%'; nub.style.top = 50 + y * 32 + '%'; set(x, y);
    };
    const up = e => { if (e.pointerId !== id) return; id = null; nub.style.left = nub.style.top = '50%'; set(0, 0); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; el.setPointerCapture(id); if (onStart) onStart(); move(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    return el;
  }
  const info = gold => `<span>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><s>|</s><b>🪙 ${gold.toLocaleString()}</b>`;

  // the arena's own extras, added once the page is there
  let place, corner;
  function arena(name, gold) {
    const b = document.getElementById('battle');
    if (!place) {
      place = document.createElement('div'); place.className = 'aplace';
      corner = document.createElement('div'); corner.className = 'acorner ginfo';
      b.append(place, corner); stick(b, () => HELD);
    }
    if (place.textContent !== name) place.textContent = name;
    corner.innerHTML = info(gold);
  }
  return { stick, info, arena };
})();
