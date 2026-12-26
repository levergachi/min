// 무쌍 러시 화면 틀(그림자 돔 안에 들어가 본편과 id·class 가 섞이지 않는다)
export const CSS = `
:host{
  --cream:#FCF5E3;--cream2:#F9F1DE;--card:#FFFCF4;--ink:#321B15;--navy:#1E2A4A;--orange:#F28537;--gold:#F4C553;
  --teal:#28766A;--red:#A4372B;--sub:#756052;--line:#E4D3B7;
  --st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);color-scheme:light
}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
:host{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden;color:var(--ink);font:500 16px/1.4 Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif;
  font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;word-break:keep-all}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation}
button:focus-visible{outline:3px solid var(--teal);outline-offset:2px}
[hidden]{display:none!important}
#app{position:absolute;inset:0;overflow:hidden}
#game{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.edge{position:absolute;inset:0;pointer-events:none;opacity:0}
#vWarm{opacity:1;background:radial-gradient(ellipse at 50% 50%,rgba(217,181,136,0) 58%,rgba(217,181,136,.5) 100%)}
#vHot{background:radial-gradient(ellipse at 50% 50%,rgba(244,197,83,0) 44%,rgba(244,197,83,.5) 72%,rgba(242,133,55,.95) 104%)}
#vRed{background:radial-gradient(ellipse at 50% 50%,rgba(164,55,43,0) 42%,rgba(164,55,43,.8) 108%)}
#flash{background:#FFFCF4}

/* 상단 HUD */
#hud{position:absolute;inset:0;max-width:520px;margin:0 auto;pointer-events:none}
.top{position:absolute;left:10px;right:10px;top:calc(8px + var(--st));height:44px;display:flex;gap:6px;align-items:center}
.chip{pointer-events:auto;height:44px;min-width:44px;padding:0;border-radius:12px;border:2px solid var(--ink);background:var(--card);box-shadow:0 3px 0 var(--ink);font-weight:800;font-size:14px;white-space:nowrap}
.chip:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ink)}
.chip[aria-pressed=true]{background:#FFE79B}
#autoToggle{width:74px}
#autoToggle[aria-pressed=false]{background:#E4E0D6;color:var(--sub)}
#spdBtn{font-size:16px;font-weight:900}#muteBtn{font-size:18px;line-height:1}#pauseBtn{font-size:15px}
#clock{flex:1;height:44px;text-align:center;font-size:30px;line-height:44px;font-weight:900;letter-spacing:-.5px;-webkit-text-stroke:5px var(--card);paint-order:stroke fill;white-space:nowrap}
#clock.hot{color:var(--red);font-size:24px}
.stat{position:absolute;left:12px;right:12px;top:calc(59px + var(--st));display:flex;align-items:center;gap:8px;height:18px;font-weight:800;font-size:14px;white-space:nowrap}
.stat span{-webkit-text-stroke:4px var(--cream);paint-order:stroke fill}
.stat b{font-weight:900;font-size:14px}
#lv{flex:none;color:var(--teal)}
.xp{flex:1;height:12px;border-radius:7px;border:2px solid var(--ink);background:var(--card);overflow:hidden}
.xp i,#prog i{display:block;height:100%;width:100%;background:var(--teal);transform-origin:0 50%;transform:scaleX(0)}
.stat2{top:calc(79px + var(--st));justify-content:space-between}
#prog{position:absolute;left:12px;right:12px;top:calc(99px + var(--st));height:6px;border-radius:3px;background:rgba(50,27,21,.28)}
#prog i{background:var(--orange);border-radius:3px}
#prog s{position:absolute;top:-4px;width:12px;height:14px;margin-left:-7px;border-radius:5px 5px 4px 4px;background:var(--red);border:2px solid var(--ink)}
#combo{position:absolute;right:12px;top:calc(152px + var(--st));text-align:right;font-weight:900;line-height:1;transform-origin:100% 0;opacity:0;-webkit-text-stroke:6px var(--card);paint-order:stroke fill}
#combo b{font-size:34px;font-weight:900;letter-spacing:-1px}
#combo em{display:block;font-style:normal;font-size:14px;margin-top:2px}
#combo.c2{color:#C4581A}#combo.c3{color:var(--red)}#combo.c3 b{font-size:40px}#combo.c3 em{font-size:17px}
#ev{position:absolute;left:12px;top:calc(152px + var(--st));padding:3px 12px;border-radius:12px;border:2px solid var(--ink);background:#FFE79B;font-weight:900;font-size:14px}
#ev.crash{background:#4F7FD0;color:#fff}#ev.expiry,#ev.rush{background:#E8523F;color:#fff}
#ultBtn{--u:0%;pointer-events:auto;position:absolute;right:12px;bottom:calc(70px + var(--sb));width:66px;height:66px;border-radius:50%;border:3px solid var(--ink);background:conic-gradient(#E8523F var(--u),#F3E7CF 0);box-shadow:0 4px 0 var(--ink)}
#ultBtn span{position:absolute;inset:6px;border-radius:50%;background:var(--card);border:2px solid var(--ink);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;line-height:1.05}
#ultBtn.full span{background:#FFE79B;color:var(--red)}
#ultBtn.full{animation:ult .5s infinite alternate}
@keyframes ult{to{transform:scale(1.13)}}
#rollBtn{--c:0%;pointer-events:auto;position:absolute;right:88px;bottom:calc(66px + var(--sb));width:58px;height:58px;border-radius:50%;border:3px solid var(--ink);background:conic-gradient(rgba(50,27,21,.45) var(--c),#8FD3F5 0);box-shadow:0 3px 0 var(--ink)}#rollBtn[hidden]{display:none}#rollBtn span{position:absolute;inset:5px;border-radius:50%;background:var(--card);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;opacity:.6}#rollBtn.rdy span{opacity:1}

/* 보스 */
#bossBar{position:absolute;left:12px;right:12px;top:calc(112px + var(--st));height:32px;border:2.5px solid var(--ink);border-radius:12px;background:#5A2018;box-shadow:0 3px 0 var(--ink);overflow:hidden}
#bossBar i,#bossBar u{position:absolute;inset:0;transform-origin:0 50%}
#bossBar u{background:#FFE79B}
#bossBar i{background:linear-gradient(#F0694F,#C8432F)}
#bossBar span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;color:#FFFCF4;-webkit-text-stroke:4px var(--ink);paint-order:stroke fill;white-space:nowrap}
#bossBanner{position:absolute;left:0;right:0;top:32%;padding:14px 12px 16px;text-align:center;background:var(--red);border-block:3px solid var(--ink);color:#FFFCF4;pointer-events:none;animation:ban 1.7s both}
#bossBanner b{display:block;font-size:26px;font-weight:900;line-height:1.15}
#bossBanner span{display:block;font-size:18px;font-weight:800;margin-top:4px;color:#FFE79B}
@keyframes ban{0%{transform:translateX(-100%) skewY(-3deg)}14%,82%{transform:none skewY(-3deg);transform:skewY(-3deg)}100%{transform:translateX(100%) skewY(-3deg)}}
#toast{position:absolute;left:12px;right:12px;top:34%;text-align:center;pointer-events:none;font-weight:900;font-size:24px;line-height:1.25;color:#C4581A;-webkit-text-stroke:7px var(--card);paint-order:stroke fill;opacity:0}
#toast small{display:block;font-size:16px;font-weight:900;color:var(--ink)}

/* 하단 */
#slots{position:absolute;left:12px;right:12px;bottom:calc(26px + var(--sb));display:flex;justify-content:center;gap:5px;flex-wrap:wrap;pointer-events:none}
.slot{position:relative;width:36px;height:36px;border-radius:10px;border:2px solid var(--ink);background:var(--card)}
.slot canvas{width:32px;height:32px;display:block}
.slot s{position:absolute;right:-5px;bottom:-5px;min-width:17px;height:17px;border-radius:9px;border:1.5px solid var(--ink);background:#FFE79B;text-decoration:none;font-size:14px;font-weight:900;line-height:14px;text-align:center}
.slot.m{background:#FFE79B}
#foot{position:absolute;left:0;right:0;bottom:calc(6px + var(--sb));text-align:center;font-size:14px;line-height:14px;font-weight:600;color:#5A4338;pointer-events:none;white-space:nowrap;-webkit-text-stroke:3px var(--cream);paint-order:stroke fill}
#app:has(#levelup:not([hidden])) #combo,.res #hud,#app:has(#result:not([hidden])) #hud{visibility:hidden}

/* 오버레이 공통 */
.btn{height:52px;border-radius:14px;border:2.5px solid var(--ink);box-shadow:0 4px 0 var(--ink);background:var(--card);font-weight:900;font-size:17px;width:100%}
.btn:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}
.btn.go{background:var(--orange);color:#2B2118;font-size:18px}
.panel{background:var(--card);border:3px solid var(--ink);border-radius:18px;box-shadow:0 5px 0 var(--ink)}

#levelup{position:absolute;inset:0;background:rgba(50,27,21,.52);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 8px}
#levelup h2{font-size:26px;font-weight:900;color:#FFE79B;-webkit-text-stroke:7px var(--ink);paint-order:stroke fill;margin-bottom:14px;animation:pop .22s both}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;max-width:440px}
.levelup-card{--g:#78869D;position:relative;display:flex;flex-direction:column;align-items:center;min-height:262px;padding:0 6px 12px;border:3px solid var(--ink);border-radius:16px;background:var(--card);box-shadow:0 0 0 4px var(--g),0 7px 0 4px var(--ink);text-align:center;animation:deal .26s cubic-bezier(.2,1.5,.5,1) both}
.levelup-card:nth-child(2){animation-delay:.04s}.levelup-card:nth-child(3){animation-delay:.08s}
.levelup-card:active{transform:scale(.95)}
.levelup-card .gr{align-self:stretch;margin:0 -6px;padding:4px 0;background:var(--g);color:#fff;font-size:14px;font-weight:900;border-radius:12px 12px 0 0;border-bottom:2px solid var(--ink)}
.levelup-card canvas{width:92px;height:92px;margin:4px 0 0}
.levelup-card strong{font-size:18px;font-weight:900;line-height:1.1}
.levelup-card .nm{font-size:15px;font-weight:900;line-height:1.2;margin-top:2px}
.levelup-card span{text-wrap:balance}
.levelup-card .fx{font-size:14px;font-weight:700;line-height:1.35;color:#4F342A;margin-top:7px}
.levelup-card .ch{font-size:14px;font-weight:600;line-height:1.25;color:var(--sub);margin-top:auto;padding-top:7px}
.levelup-card .lvb{position:absolute;top:29px;right:4px;padding:1px 6px;border-radius:9px;border:2px solid var(--ink);background:var(--gold);font-size:14px;font-weight:900;line-height:16px}
.levelup-card.evo{background:#FFF3C9;box-shadow:0 0 0 4px var(--gold),0 7px 0 4px var(--ink)}
.levelup-card .ev{font-size:14px;font-weight:900;line-height:1.3;color:var(--red);margin-top:5px}
@keyframes deal{0%{transform:translateY(60px) scale(.7);opacity:0}100%{transform:none;opacity:1}}
@keyframes pop{0%{transform:scale(1.7);opacity:0}100%{transform:none;opacity:1}}

#result{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(50,27,21,.3)}
#result .panel{width:min(336px,100%);padding:16px 16px 20px;text-align:center;animation:deal .3s cubic-bezier(.2,1.3,.5,1) both}
#rTitle{font-size:24px;font-weight:900;line-height:1.2}
#rSub{font-size:14px;font-weight:700;color:var(--sub);margin-top:2px}
#rScore{font-size:42px;font-weight:900;line-height:1.1;letter-spacing:-1px;margin-top:8px;color:#C4581A}
#rBest{font-size:14px;font-weight:800;color:var(--sub)}
#rBest.new{color:var(--red)}
#rBonus{display:inline-block;margin-top:6px;padding:3px 12px;border-radius:12px;border:2px solid var(--ink);background:#FFE79B;font-weight:900;font-size:14px}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);margin:10px 0 8px;border-block:2px solid var(--line);padding:8px 0}
.grid4 div{font-size:14px;font-weight:700;color:var(--sub)}
.grid4 div+div{border-left:2px solid var(--line)}
.grid4 b{display:block;font-size:19px;font-weight:900;color:var(--ink);line-height:1.2}
#rFoes{display:flex;justify-content:center;gap:6px;margin-bottom:12px}
#rFoes div{flex:1;min-width:0;font-size:14px;font-weight:700;line-height:1.25;color:var(--sub)}
#rFoes canvas{display:block;width:46px;height:46px;margin:0 auto}
#rFoes b{color:var(--ink);font-size:14px;font-weight:900;display:block}
#result .btn+.btn{margin-top:10px;height:46px;font-size:15px}
#rRw{display:flex;justify-content:center;gap:10px;margin:8px 0 2px}
#rRw div{flex:0 1 86px;padding:5px 2px 4px;border:2px solid var(--ink);border-radius:12px;background:#FFF3C9;font-size:14px}
#rRw canvas{display:block;width:40px;height:40px;margin:0 auto}#rRw b{font-weight:900}
#loopT{width:100%;min-height:32px;font-weight:800;font-size:14px;color:var(--teal);margin-top:6px}
.bt2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#result .bt2 .btn{margin:0;height:46px;font-size:15px}
#autoPick,.tg{height:44px;padding:0 16px;border-radius:12px;border:2px solid var(--ink);background:var(--card);box-shadow:0 3px 0 var(--ink);font-weight:800;font-size:14px}
#autoPick{margin-top:20px}#autoPick[aria-pressed=true],.tg[aria-pressed=true]{background:#FFE79B}
.levelup-card .st{font-size:14px;font-weight:800;line-height:1.25;color:var(--teal);margin-top:5px}
.levelup-card .st.on{padding:2px 5px;border-radius:7px;background:var(--teal);color:#fff}
#roul,#pause,#pull{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(50,27,21,.62);padding:0 12px;z-index:5}
#roulT,#pullT{font-size:26px;font-weight:900;color:#FFE79B;-webkit-text-stroke:7px var(--ink);paint-order:stroke fill;margin-bottom:16px}
#reels{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:340px;padding:14px;border:3px solid var(--ink);border-radius:18px;background:#C0392B;box-shadow:0 6px 0 var(--ink)}
.reel{width:88px;padding:6px 0 5px;border:3px solid var(--ink);border-radius:12px;background:var(--card);text-align:center}
.reel canvas{width:62px;height:62px;display:block;margin:0 auto}.reel b{display:block;height:17px;font-size:14px;font-weight:900}
.reel.hit{background:#FFE79B;animation:pop .2s both}
#roul .btn,#pullB{width:220px;margin-top:18px}
#pause .panel{width:min(300px,100%);padding:18px;display:grid;gap:10px;text-align:center}
#pause h2{font-size:22px;font-weight:900}
@media(max-height:560px){#rFoes{display:none}.levelup-card{min-height:230px}}
/* 광장 */
#me canvas{width:36px;height:36px;flex:none}#me div{min-width:0;line-height:1.2}
#dock{position:absolute;left:10px;right:10px;bottom:calc(22px + var(--sb));display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.gorow{display:flex;gap:6px;align-items:stretch;height:62px}
.gorow>.ar{width:34px;border-radius:12px;border:2px solid var(--ink);background:var(--card);font-size:18px;font-weight:900}
.ar:disabled{opacity:.35}
#goBtn{flex:1;min-width:0;border-radius:16px;border:3px solid var(--ink);background:var(--orange);box-shadow:0 4px 0 var(--ink);display:grid;grid-template-columns:1fr auto;align-items:center;padding:0 14px;text-align:left}
#goBtn:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}
#goBtn div{min-width:0;line-height:1.25}#goN{font-size:17px;font-weight:900;display:block}#goT,#goP{font-size:14px;font-weight:700;display:block;white-space:nowrap}#goP.low{color:#7A1710;font-weight:900}
#goBtn strong{font-size:23px;font-weight:900}
.tgs{display:grid;gap:4px;width:66px}.tgs button{border-radius:10px;border:2px solid var(--ink);background:#E4E0D6;font-size:14px;font-weight:800;color:var(--sub)}.tgs button[aria-pressed=true]{background:#FFE79B;color:var(--ink)}
#tabs{display:grid;grid-template-columns:repeat(6,1fr);border:3px solid var(--ink);border-radius:16px;background:var(--card);box-shadow:0 4px 0 var(--ink);height:62px;position:relative}
#tabs button{position:relative;display:grid;justify-items:center;align-content:center;font-size:14px;font-weight:800;border-radius:12px}
#tabs canvas{width:32px;height:32px}#tabs button[aria-current=true]{background:#FFE79B}
#tabs .dot::after{content:"";position:absolute;top:4px;right:12px;width:12px;height:12px;border-radius:50%;background:#E8523F;border:2px solid var(--ink)}
#sheet{position:absolute;left:10px;right:10px;top:calc(62px + var(--st));bottom:calc(94px + var(--sb));display:flex;flex-direction:column;z-index:3;overflow:hidden;animation:deal .2s both}
#sheet header{display:flex;align-items:center;justify-content:space-between;padding:8px 8px 8px 16px;border-bottom:2px solid var(--line)}
#sheet h2{font-size:20px;font-weight:900}#shX{width:44px;height:40px;font-size:20px;font-weight:900}
#shB{flex:1;overflow-y:auto;padding:12px 14px 18px;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
#shB h3{font-size:16px;font-weight:900;margin:14px 0 6px}#shB h3:first-child{margin-top:0}
.hint{font-size:14px;font-weight:600;color:var(--sub);margin-bottom:8px}
.row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:2px solid var(--line);min-height:58px}
.row .g,.info .g{flex:1;min-width:0}.row b{font-size:15px;font-weight:800;display:block}.row em{font-style:normal;font-size:14px;color:var(--teal)}.row span,.info span{font-size:14px;font-weight:600;color:var(--sub);display:block}.row u{text-decoration:none;color:#C4581A;font-weight:900}
.buy{flex:none;min-width:78px;height:44px;padding:0 10px;border-radius:12px;border:2px solid var(--ink);background:var(--gold);box-shadow:0 3px 0 var(--ink);font-weight:900;font-size:14px;display:inline-flex;align-items:center;justify-content:center;gap:4px}
.buy:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ink)}.buy:disabled,.btn:disabled{background:#E4E0D6;color:#8A7A6C;box-shadow:0 2px 0 #8A7A6C;border-color:#8A7A6C}
#shB .btn{margin-top:12px;height:48px;font-size:16px;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.free{color:var(--red)}
.eq{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:10px}.eq.three{grid-template-columns:repeat(3,84px);justify-content:center}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}.cols4{grid-template-columns:repeat(4,1fr);margin-top:12px}
.cell{position:relative;aspect-ratio:1;border-radius:12px;border:2.5px solid var(--g,#C9B89A);background:color-mix(in srgb,var(--g,#C9B89A) 18%,#FFFCF4);display:grid;place-items:center;overflow:hidden;min-width:0}
.cell canvas{width:78%!important;height:78%!important;margin-bottom:10px}.cell i{position:absolute;left:0;right:0;bottom:0;background:var(--g,#C9B89A);color:#fff;font-style:normal;font-size:14px;font-weight:800;line-height:15px;text-align:center}
.cell.no{border-style:dashed}.cell.sel{outline:3px solid var(--ink)}.cell.lock canvas{filter:brightness(0) opacity(.28)}
.info{display:flex;align-items:center;gap:8px;padding:8px;border-radius:14px;border:2.5px solid var(--g);background:color-mix(in srgb,var(--g) 12%,#FFFCF4);margin-bottom:4px}.info b{font-size:15px;font-weight:900}.info .gr{color:var(--g);font-weight:900}
.seg{display:grid;grid-template-columns:1fr 1fr;border:2px solid var(--ink);border-radius:12px;overflow:hidden}.seg button{height:44px;font-weight:800;font-size:15px}.seg button[aria-pressed=true]{background:#FFE79B}
.hero{text-align:center;height:auto}.pity{position:relative;height:24px;border:2px solid var(--ink);border-radius:12px;background:var(--cream2);overflow:hidden}.pity i{position:absolute;inset:0 auto 0 0;background:#F4B6C2}.pity span{position:relative;display:block;text-align:center;font-size:14px;font-weight:800;line-height:20px}
details{margin-top:8px}summary{font-weight:800;font-size:14px;min-height:32px;cursor:pointer}table{width:100%;border-collapse:collapse;margin:4px 0 8px}td{padding:4px 0;border-bottom:1px solid var(--line);font-weight:800;font-size:14px}td+td{text-align:right}
.bar{position:relative;height:18px;border-radius:9px;border:2px solid var(--ink);background:var(--cream2);overflow:hidden;margin-top:3px}.bar i{position:absolute;inset:0 auto 0 0;background:#8CCB8C}.bar span{position:relative;text-align:center;font-size:14px;font-weight:800;line-height:14px;color:var(--ink)}
#pull{background:color-mix(in srgb,var(--g) 38%,rgba(50,27,21,.86))}
#pullG{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;width:100%;max-width:360px}
.pc{position:relative;width:calc(20% - 6px);min-width:60px;padding:5px 2px;border:3px solid var(--g);border-radius:12px;background:var(--card);text-align:center;animation:deal .25s cubic-bezier(.2,1.6,.5,1) both}
#pullG.n1 .pc,#pullG.n2 .pc,#pullG.n3 .pc{width:104px;padding:10px 4px}
.pc b{display:block;font-size:14px;font-weight:900;color:var(--g)}.pc span{display:block;font-size:14px;font-weight:700;line-height:1.2}.pc i{position:absolute;top:-8px;left:50%;transform:translateX(-50%);padding:0 6px;border-radius:8px;border:2px solid var(--ink);background:#E8523F;color:#fff;font-style:normal;font-size:14px;font-weight:900;line-height:14px;white-space:nowrap}
.g4.pc,.g5,.g6{box-shadow:0 0 0 3px #FFE79B,0 0 26px 4px var(--g)}
#pullB{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:min(320px,100%)}
#capsule{width:120px;height:120px;border-radius:50%;border:5px solid var(--ink);background:linear-gradient(var(--g) 0 46%,var(--ink) 46% 54%,#FFFCF4 54%)}
#capsule.go{animation:drop .42s cubic-bezier(.5,0,.9,.6) both,rock .16s .45s 4 alternate}
@keyframes drop{0%{transform:translateY(-420px)}80%{transform:translateY(0) scale(1.18,.8)}100%{transform:none}}@keyframes rock{0%{transform:rotate(-16deg)}100%{transform:rotate(16deg) scale(1.1)}}
@media(prefers-reduced-motion:reduce){.levelup-card,#levelup h2,#result .panel{animation:none}#bossBanner{animation:none}}

#goBtn{overflow:hidden}#goBtn div{line-height:1.2;overflow:hidden}#goN{font-size:16px;white-space:nowrap}@media(max-width:350px){.gorow>.ar{width:32px}.tgs{width:58px}.tgs button{font-size:14px}#goBtn{padding:0 9px}#goBtn strong{font-size:19px}#goT,#goP{font-size:14px}}
/* 합친 판: 그림(#stage)만 자리를 옮기고, 카드·시트·뽑기는 화면 전체를 쓴다 */
#stage{position:absolute;overflow:hidden;pointer-events:auto}#app[data-m=plaza] .edge,#app:is([data-m=plaza],[data-m=prep]) #foot{display:none}
#dock{position:absolute;left:10px;right:10px;bottom:calc(var(--nav,60px) + 12px);display:grid;gap:8px;pointer-events:auto;z-index:2}
.pow{justify-self:center;display:flex;gap:10px;padding:4px 14px;border-radius:12px;border:2px solid var(--ink);background:var(--card);font-weight:900;font-size:14px}#hPow{color:#C4581A}#hBest{color:var(--sub);font-weight:800}
#sheet{top:calc(var(--top,60px) + 6px);bottom:calc(var(--nav,60px) + 82px);pointer-events:auto;z-index:4}#app[data-m=plaza] #sheet{bottom:calc(var(--nav,60px) + 8px)}
#dim{position:absolute;inset:0 0 var(--nav,60px);background:rgba(43,33,24,.45);pointer-events:auto;z-index:3;width:100%;border-radius:0}
#levelup,#roul,#pause,#pull,#result{pointer-events:auto;z-index:6}#pull{z-index:7}#toast,#bossBanner{z-index:5}#foot{bottom:calc(6px + var(--sb))}
#pull button,#hud button{pointer-events:auto}.gorow{height:60px}
@media(max-height:600px){#tabs{height:54px}#tabs canvas{width:26px;height:26px}.gorow{height:54px}#sheet{bottom:calc(var(--nav,60px) + 72px)}}
@media(orientation:landscape) and (max-height:520px){#dock{left:auto;width:min(420px,60%)}#sheet,#app[data-m=plaza] #sheet{left:auto;width:min(440px,70%);top:4px;bottom:4px;z-index:8}}

.mood{justify-self:center;display:grid;justify-items:center;gap:1px;font-size:14px;font-weight:800;color:var(--ink);text-align:center;padding:4px 12px;border-radius:12px;background:rgba(255,252,244,.9)}.bar span,.row .bar span{display:block;text-align:center;font-size:14px;line-height:14px;font-weight:800;color:var(--ink)}#hGear{color:#1F5E54}
#tabs .lk{opacity:.45}#tabs .dot::after{right:calc(50% - 22px)}
.seg{margin-bottom:10px}.seg.n3{grid-template-columns:repeat(3,1fr)}.seg button{position:relative;font-size:14px}.rd{position:absolute;top:6px;right:8px;width:10px;height:10px;border-radius:50%;background:#E8523F;border:2px solid var(--ink)}
.purse{display:flex;gap:6px;justify-content:flex-end;margin-bottom:8px}.purse span{display:inline-flex;align-items:center;gap:3px;padding:2px 10px 2px 5px;border-radius:12px;background:var(--cream2);border:2px solid var(--line);font-size:14px}
.cell s{position:absolute;top:1px;left:4px;text-decoration:none;font-size:14px;font-weight:900;color:#C4581A;-webkit-text-stroke:3px #FFFCF4;paint-order:stroke fill}.cell u{position:absolute;top:5px;right:5px;width:9px;height:9px;border-radius:3px;border:1.5px solid var(--ink);transform:rotate(45deg)}.cell em{position:absolute;right:2px;bottom:15px;font-style:normal;font-size:14px;font-weight:900}
.glow1{box-shadow:0 0 0 2px #8FE3FF}.glow2{box-shadow:0 0 0 2px #C79BFF,0 0 10px #C79BFF}.glow3{box-shadow:0 0 0 2px #FFC845,0 0 12px #FFB02E}.glow4{box-shadow:0 0 0 2px #FF7DB0,0 0 14px #FF7DB0}
.doll{display:grid;grid-template-columns:56px 1fr 56px;gap:8px;align-items:center;padding:10px;border-radius:16px;border:2px solid var(--line);background:radial-gradient(circle at 50% 44%,#FFF3C9 0,#F9F1DE 62%)}.doll>div{display:grid;gap:6px}.doll figure{text-align:center;min-width:0}.doll canvas#dollC{width:min(168px,100%);height:auto;display:block;margin:0 auto}.doll figcaption{font-weight:800;font-size:14px}.doll figcaption b{font-size:18px;color:#C4581A;font-weight:900}
.tg2{min-height:36px;padding:0 10px;border-radius:10px;border:2px solid var(--ink);background:var(--card);font-weight:800;font-size:14px}.tg2[aria-pressed=true]{background:#FFE79B}
.setb{margin:8px 0;padding:6px 10px;border-radius:10px;background:#E3F0EA;color:#1F5E54;font-weight:800;font-size:14px;text-align:center}
.invh{display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px;font-size:15px;font-weight:900}
.forge{border-radius:16px;border:2.5px solid var(--g);padding:8px;margin-bottom:12px;background:var(--card)}.forge .info{border:0;margin:0}.forge .big{position:relative;display:block!important}.big s{position:absolute;right:-2px;bottom:0;text-decoration:none;font-size:16px;font-weight:900;color:#C4581A;-webkit-text-stroke:4px #FFFCF4;paint-order:stroke fill}.ops{display:grid;gap:5px}
.odds{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;margin:8px 4px 0;font-size:14px;font-weight:800}.odds b{font-size:20px;color:#1F5E54}.odds .bar{margin:0;height:22px}.odds .bar i{background:#F9A03F}.odds .bar span{line-height:18px}.forge .two{margin:8px 0 4px}#shB .forge .btn{margin:0}
.cost{display:flex;flex-wrap:wrap;gap:3px;align-items:center;justify-content:center;font-weight:900;font-size:14px}.cost small{font-weight:600;color:var(--sub);width:100%;text-align:center}
.pot{margin-top:8px;padding:8px 10px;border-radius:12px;border:2.5px solid var(--p);background:color-mix(in srgb,var(--p) 12%,#FFFCF4);display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-size:14px;font-weight:700}.pot b{color:var(--p);font-size:14px;font-weight:900}.pot span{grid-column:1}.pot .buy{grid-column:2;grid-row:1/4;align-self:center}.pot em{grid-column:1/3;font-style:normal;color:var(--sub);font-size:14px}
.forge.ok{animation:fok .5s}.forge.ng{animation:fng .32s}@keyframes fok{0%{box-shadow:0 0 0 0 #FFE79B;transform:scale(.96)}40%{box-shadow:0 0 34px 10px #FFC845;transform:scale(1.03)}100%{box-shadow:none;transform:none}}@keyframes fng{25%{transform:translateX(-7px)}50%{transform:translateX(6px)}75%{transform:translateX(-4px)}}
.show1{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:center;padding:10px;border-radius:16px;border:3px solid var(--g);background:linear-gradient(150deg,color-mix(in srgb,var(--g) 46%,#FFFCF4),#FFFCF4 70%);margin-bottom:8px}.show1 .g{min-width:0}.show1 .g span{display:block;font-size:14px;font-weight:700;color:var(--sub)}.show1 .g b{display:block;font-size:18px;font-weight:900;line-height:1.2}.show1 .g .gr{color:var(--g);font-weight:900}.show1 .g .st{color:#B8730A;font-weight:900}.show1 p{grid-column:1/3;font-size:14px;font-weight:700;line-height:1.45}.show1 .two{grid-column:1/3;margin:4px 0 0}#shB .show1 .btn{margin:0}mark{background:#E8523F;color:#fff;border-radius:6px;padding:0 5px}
.fils{display:flex;gap:6px;overflow-x:auto;padding:10px 0 4px;touch-action:pan-x;scrollbar-width:none}.fils button{flex:none;height:36px;padding:0 12px;border-radius:18px;border:2px solid var(--line);background:var(--card);font-weight:800;font-size:14px}.fils button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#FFFCF4}
.ants .cell{aspect-ratio:.86}.ants .cell i{white-space:nowrap;overflow:hidden;text-overflow:clip;padding:0 2px;font-size:14px}.ants em{top:2px;right:3px;bottom:auto;padding:0 4px;border-radius:6px;background:#E8523F;color:#fff}.shiny::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.75) 50%,transparent 62%);background-size:260% 100%;animation:shiny 3.2s linear infinite}@keyframes shiny{from{background-position:160% 0}to{background-position:-60% 0}}.wide{grid-column:1/-1}
.show{display:flex;justify-content:center;gap:2px}.lockv{display:grid;justify-items:center;gap:6px;padding:20px 8px;text-align:center;font-weight:700;color:var(--sub)}.lockv b{font-size:16px;color:var(--ink)}.jobr{min-height:84px}
.dg{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;padding:10px;margin-bottom:10px;border-radius:16px;border:2.5px solid var(--g);background:color-mix(in srgb,var(--g) 14%,#FFFCF4)}.dg.off{opacity:.5;filter:grayscale(.7)}.dg .art{display:block;border-radius:12px;background:color-mix(in srgb,var(--g) 60%,#1B1420)}.dg .g{min-width:0}.dg .g b{font-size:16px;font-weight:900;display:block}.dg .g>span{display:block;font-size:14px;font-weight:700;color:var(--sub)}.dg .low{color:#A4372B!important}.dg .two,.dg .btn.go:last-child{margin:0}.dg>.btn{grid-column:1/3}.rwl{display:flex!important;align-items:center;gap:3px;color:var(--ink)!important}#shB .dg .btn{margin:0;height:44px;font-size:15px}.lvp{display:grid;grid-template-columns:34px 1fr 34px;align-items:center;text-align:center;width:112px}.lvp b{font-size:14px;font-weight:900}.lvp .ar{height:40px;border-radius:10px;border:2px solid var(--ink);background:var(--card);font-weight:900;font-size:17px}.trio{display:flex}
.raid{display:grid;justify-items:center;text-align:center;gap:2px}.raid>b{font-size:19px;font-weight:900}.raid>span{font-size:14px;font-weight:700;color:var(--sub)}.rk{display:grid;grid-template-columns:34px 1fr auto;padding:7px 8px;border-bottom:2px solid var(--line);font-weight:700}.rk.me{background:#FFF3C9;border-radius:8px}
#rFoes.flip{gap:8px}#rFoes.flip button{flex:1;height:88px;border-radius:12px;border:3px solid var(--ink);background:repeating-linear-gradient(45deg,#8A5BC7 0 8px,#7A4DB4 8px 16px);color:#FFE79B;font-weight:900;font-size:14px;display:grid;place-items:center;align-content:center}#rFoes.flip i{font-style:normal;font-size:30px;-webkit-text-stroke:4px var(--ink);paint-order:stroke fill}#rFoes.flip .open{background:var(--card);color:var(--ink);animation:fl .3s both}#rFoes.flip .open canvas{width:34px;height:34px}#rFoes.flip .mine{background:#FFE79B;box-shadow:0 0 0 3px var(--orange)}@keyframes fl{0%{transform:scaleX(0)}100%{transform:none}}#app.side #rFoes{display:flex!important}
#rRw{flex-wrap:wrap}.bt2:has(#overtimeBtn[hidden]){grid-template-columns:1fr}#ev.dun{background:#3C2A5A;color:#FFE79B}.levelup-card .kn{font-size:14px;font-weight:800;line-height:1.15;color:#4F342A}.levelup-card strong{word-break:break-all}
.pc span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
@media(max-width:350px){.doll{grid-template-columns:48px 1fr 48px;padding:6px}#tabs button{font-size:14px}}
@media(prefers-reduced-motion:reduce){.shiny::before,.forge.ok,.forge.ng{animation:none}}
.mood[hidden]{display:none}.pow i{font-style:normal;color:var(--sub);font-weight:800}.pow{min-height:34px;align-items:center}#powB{position:relative}#powB::after{content:'';position:absolute;inset:-6px 0}#tabs .dot::after,.dot::after{width:8px;height:8px;border-width:1.5px;top:6px}
.levelup-card .bf{font-size:14px;font-weight:700;line-height:1.25;color:#6B5444;margin-top:1px}.show1 .g .bf{color:#4F342A}.fact{grid-column:1/3;background:#FFFCF4c0;border-radius:12px;padding:8px 10px;margin:2px 0}.fact b{font-size:14px}#shB .fact p{margin:3px 0 0;font-size:14px;font-weight:600;line-height:1.5}.fact small{display:block;margin-top:4px;font-size:14px;color:var(--sub)}#sheet header{padding:3px 6px 3px 16px}#sheet header h2{font-size:19px}#shB{padding-top:9px}#shB>.purse{position:absolute;top:12px;right:58px;margin:0}.invh{margin:9px 0 7px}.cqb{display:block;margin:0 0 8px}.tgs button{position:relative}.tgs button::after{content:'';position:absolute;inset:-4px -8px}@media(max-height:700px){#shB .hero canvas,#shB .hero img{max-height:104px;width:auto}#shB .hero .show canvas{max-height:78px}.eq.three .cell canvas{max-height:50px;width:auto}}#cq{width:100%;height:44px;padding:0 14px;border-radius:12px;border:2px solid var(--ink);background:var(--card);font-family:inherit;font-size:16px;font-weight:700;color:var(--ink)}.alist{display:grid;gap:6px}.arow{display:flex;align-items:center;gap:9px;min-height:58px;padding:4px 10px 4px 6px;border:2px solid var(--g);border-radius:13px;background:var(--card);text-align:left}.arow span{flex:1;min-width:0}.arow b{display:block;font-size:14.5px;font-weight:900;line-height:1.25}.arow small{display:block;font-size:14px;font-weight:600;line-height:1.35;color:var(--sub)}.arow>i:last-child{font-style:normal;font-size:14px;font-weight:900;color:var(--sub);flex:none}.arow.sel{background:#FFE79B}.invh .tg2+.tg2{margin-left:6px}
#autoPick{position:relative;overflow:hidden;height:auto;min-height:52px;padding:6px 18px;display:grid;justify-items:center;align-content:center;line-height:1.3}#autoPick.run{display:block;text-align:center}#autoPick b{display:inline-block;min-width:28px;color:#C4581A;font-size:17px;font-weight:900}#autoPick small{display:block;font-size:14px;font-weight:700;color:var(--sub)}#autoPick i{position:absolute;left:0;bottom:0;height:5px;background:#F28537}
#mtBtn{position:absolute;left:8px;bottom:calc(76px + var(--sb,0px));width:44px;height:44px;border-radius:13px;border:2px solid var(--ink);background:#FFFCF4d0;display:grid;place-items:center;pointer-events:auto;z-index:3}#mtBtn[aria-pressed=true]{background:#FFE79B}
#mt{position:absolute;left:8px;bottom:calc(126px + var(--sb,0px));width:146px;padding:4px 6px 6px;border-radius:12px;background:#321B15b8;color:#FFFCF4;pointer-events:none;z-index:3}#mt[hidden]{display:none}#mtH{pointer-events:auto;width:100%;min-height:32px;text-align:left;font-size:14px;font-weight:900;color:#FFE79B}#mtH::after{content:' ⇄';font-size:14px}#mtL{display:grid;gap:3px}#mtL div{position:relative;display:flex;align-items:center;gap:4px;height:22px;border-radius:6px;overflow:hidden;background:#ffffff1c}#mtL i{position:absolute;inset:0 auto 0 0;background:#F28537;opacity:.75;transition:width .4s}#mtL canvas{position:relative;width:20px;height:20px}#mtL b{position:relative;flex:1;min-width:0;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mtL u{position:relative;text-decoration:none;font-size:14px;font-weight:900;padding-right:4px}#mtE,#mtT{font-size:14px;margin:4px 0 0;display:block}#mtE[hidden]{display:none}
#rMore{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;margin:8px 0 10px;padding:3px 12px 3px 6px;border-radius:13px;border:2px solid var(--ink);background:#FFF3C9;text-align:left}#rMore[hidden]{display:none}#rMore b{flex:1;font-size:14px;font-weight:900}#rMore em{font-style:normal;color:#C4581A}#rMore span{font-size:14px;font-weight:800;color:var(--sub)}#app.rmore #rRw,#app.rmore .grid4,#app.rmore #rFoes,#app.rmore #rBest,#app.rmore #rSub{display:none}
.seg.n4{grid-template-columns:repeat(4,1fr)}#rTab{margin:8px 0 10px}#rtL{min-height:120px}#rTab[hidden]{display:none}#rtL{max-height:min(46vh,360px);overflow-y:auto;text-align:left;overscroll-behavior:contain}.rtr{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--line)}.rtr>span{flex:1;min-width:0}.rtr b{display:block;font-size:14px;font-weight:900;line-height:1.2}.rtr small{display:block;font-size:14px;font-weight:600;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rtr span>i{display:block;height:9px;margin-top:3px;border-radius:5px;background:var(--cream2);overflow:hidden}.rtr span>i u{display:block;height:100%;background:#F28537;border-radius:5px}.rtr em{flex:none;font-style:normal;font-size:14px;font-weight:900;text-align:right}.rtr em small{font-size:14px}
#synB{position:absolute;left:50%;bottom:calc(150px + var(--sb));transform:translateX(-50%);width:min(300px,86%);padding:8px 14px;border-radius:14px;border:2.5px solid var(--ink);background:#EBDDFF;text-align:center;z-index:4;pointer-events:none}#synB[hidden]{display:none}#synB b{display:block;font-size:15px;font-weight:900;color:#5B2FA0}#synB span{font-size:14px;font-weight:700}
.levelup-card .syn{margin:6px -2px 0;padding:4px 5px;border-radius:9px;font-size:14px;font-weight:900;line-height:1.25;background:#F1EAFB;color:#6A3FB0}.levelup-card .syn small{display:block;font-size:14px;font-weight:700;color:#4F342A}.levelup-card .syn.on{background:#7A45C9;color:#fff}.levelup-card .syn.on small{color:#fff}.levelup-card .syn.off{background:#EDE6DC;color:#8A4B2C}
#pSyn{text-align:left;max-height:150px;overflow-y:auto;padding:8px 10px;border-radius:12px;background:#F1EAFB}#pSyn b{font-size:14px;color:#5B2FA0}#pSyn p,.fact p u,.syl p{font-size:14px}#pSyn p{margin:3px 0 0;line-height:1.4}#pSyn u,.fact u,.syl u{text-decoration:none;font-weight:900;color:#5B2FA0}.fact .sy{display:block;margin-top:8px}.syl{margin:0 0 8px}.syl summary{min-height:40px;line-height:40px;font-size:14px;font-weight:900;color:#5B2FA0}.syl p{margin:0;padding:7px 0;border-bottom:1px solid var(--line);line-height:1.45}
.levelup-card.over{background:#EFE2FF;box-shadow:0 0 0 4px #8A5BC7,0 7px 0 4px var(--ink)}.levelup-card.over .ev{color:#6A3FB0}.eq.three.n4{grid-template-columns:repeat(4,1fr)}.eq.three.n5{grid-template-columns:repeat(5,1fr)}.eq.three.n6{grid-template-columns:repeat(6,1fr);gap:4px}.hint.nx{margin:4px 0 0;text-align:center}
.levelup-card.best{outline:4px solid #F28537;outline-offset:2px}.levelup-card.NOPE::after{content:'추천';position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);padding:2px 10px;border-radius:10px;border:2px solid var(--ink);background:#F28537;color:#fff;font-size:14px;font-weight:900}
/* ── m2-5: 준비 화면 · 카드 세 줄 · 전투 시야 · 결과 · 확인 판 */
.btn{height:auto;min-height:56px;padding:4px 12px;font-size:18px}.btn.s,#shB .btn,#result .bt2 .btn,.panel .tg{min-height:48px;height:auto;font-size:16px}.chip{height:48px;min-width:48px;font-size:15px}
.seg button{min-height:48px;height:auto;font-size:15px}.buy{min-height:48px;height:auto}.tg2{min-height:48px;font-size:14px;padding:0 12px}.fils button{height:44px;font-size:14px}.ar{min-width:48px;min-height:48px}#shX{width:48px;height:48px}#sheet header h2{font-size:20px}.hint{line-height:1.45}
/* 준비 */
#dock{left:16px;right:16px;bottom:calc(var(--nav,64px) + 12px);gap:8px}#dock .pow{justify-self:stretch;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;align-items:center;min-height:52px;padding:6px 14px;text-align:left}#hChg{font-size:16px;font-weight:800;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#hPow{font-size:15px;white-space:nowrap}
.stgr{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;align-items:center;min-height:56px}.stgr>div{text-align:center;background:var(--card);border:2px solid var(--ink);border-radius:14px;padding:5px 6px;min-width:0}.stgr b{display:block;font-size:17px;font-weight:900;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stgr span{display:block;font-size:14px;font-weight:700;color:var(--sub);line-height:1.25}.stgr .ar{height:52px;border-radius:14px;border:2px solid var(--ink);background:var(--card);font-size:18px;font-weight:900}#goP.low{color:#A4372B}
#dock #goBtn{display:block;width:100%;min-height:56px;padding:4px 12px;text-align:center;font-size:18px;font-weight:900;color:#2B2118}#quick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#quick button{min-height:56px;border-radius:14px;border:2px solid var(--ink);background:var(--card);box-shadow:0 3px 0 var(--ink);font-size:16px;font-weight:800;position:relative}#quick button:active{transform:translateY(1px)}#quick [aria-current=true],#quick [aria-expanded=true]{background:#FFE79B}
#dk2{display:grid;gap:8px;padding:8px;border:2px solid var(--ink);border-radius:16px;background:var(--cream2)}#dk2[hidden]{display:none}#tabs{grid-template-columns:repeat(3,minmax(0,1fr));height:auto;gap:8px;border:0;box-shadow:none;background:none}#tabs button{min-height:52px;height:auto;grid-template-columns:auto auto;justify-content:center;align-items:center;gap:4px;border:2px solid var(--line);background:var(--card);font-size:15px}#tabs canvas{width:26px;height:26px}#tabs .dot::after,#quick .dot::after{content:"";position:absolute;top:5px;right:7px;width:9px;height:9px;border-radius:50%;background:#E8523F;border:1.5px solid var(--ink)}
.swr{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;text-align:left;font-size:15px;font-weight:800}.swr span{flex:1;min-width:0;line-height:1.25}.swr small{display:block;font-size:14px;font-weight:600;color:var(--sub)}.swr i{flex:none;width:52px;height:30px;border-radius:15px;background:#CFC4B0;position:relative;border:2px solid var(--ink)}.swr i::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff}.swr[aria-pressed=true] i{background:#1F7A50}.swr[aria-pressed=true] i::after{left:25px}
#app.dk2 .hide2{display:none!important}#app.shon #dock>:not(#quick){display:none!important}#sheet{left:12px;right:12px;bottom:calc(var(--nav,64px) + 80px)}#dim{inset:0 0 calc(var(--nav,64px) + 74px)}#app[data-m=plaza] #dim{inset:0 0 var(--nav,64px)}#shB{padding-bottom:28px}
/* 기술 고르기: 세 줄 */
#levelup{justify-content:flex-start;padding:calc(12px + var(--st)) 16px calc(12px + var(--sb));gap:8px;overflow-y:auto;background:rgba(50,27,21,.72)}#levelup h2{font-size:20px;color:#FFFCF4;-webkit-text-stroke:0;margin:6px 0 2px;text-align:center}.cards{grid-template-columns:minmax(0,1fr);gap:8px;max-width:440px}
.levelup-card{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:2px 12px;align-items:center;align-content:center;min-height:104px;padding:8px 12px;text-align:left;border-radius:16px;box-shadow:inset 6px 0 0 var(--g),0 4px 0 var(--ink)}.levelup-card.evo,.levelup-card.over{box-shadow:inset 6px 0 0 var(--g),0 4px 0 var(--ink)}
.levelup-card canvas{grid-column:1;grid-row:1/4;width:52px;height:52px;margin:0}.levelup-card .nm{grid-column:2;grid-row:1;font-size:17px;font-weight:900;margin:0}.levelup-card .fx{grid-column:2/4;grid-row:2;font-size:15px;font-weight:700;margin:0;line-height:1.35}.levelup-card .gr{grid-column:3;grid-row:1;margin:0;padding:2px 9px;border:0;border-radius:9px;background:color-mix(in srgb,var(--g) 20%,#FFFCF4);color:var(--ink);font-size:14px;align-self:center}.levelup-card .syn{grid-column:2/4;grid-row:3;margin:2px 0 0;justify-self:start;padding:2px 9px;font-size:14px}.levelup-card.best{outline:3px solid #1F7A50;outline-offset:2px}
.lvb2{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;max-width:440px}#autoPick,#lvMore{margin:0;min-height:48px;height:auto;padding:4px 8px;border-radius:14px;border:2px solid var(--ink);background:var(--card);box-shadow:0 3px 0 var(--ink);font-size:15px;font-weight:800;display:block}#autoPick[aria-pressed=true]{background:var(--card)}#pickL{color:#FFFCF4;font-size:15px;font-weight:700;min-height:22px;text-align:center}#pickL b{font-size:18px}
#lvD{width:100%;max-width:440px;flex:1 0 auto;padding:12px 14px;border-radius:16px;background:var(--card);border:2px solid var(--ink)}#lvD section{padding:8px 0;border-bottom:1px solid var(--line)}#lvD section:last-child{border:0}#lvD b{font-size:16px;font-weight:900}#lvD p{font-size:15px;line-height:1.45;margin-top:2px}
#app:has(#levelup:not([hidden])) #hud{visibility:hidden}
/* 전투: 위에는 시간·체력·정지, 아래에는 기여·떡상·기술만 */
.top{left:12px;right:12px;top:calc(4px + var(--st));height:48px}#autoToggle{width:84px}#spdBtn{width:56px}#clock{height:48px;line-height:48px;font-size:26px}
.stat{left:12px;right:12px;top:calc(56px + var(--st));height:24px;gap:8px;font-size:14px}.hpb{position:relative;flex:1;height:22px;border-radius:11px;border:2px solid var(--ink);background:#5A2018;overflow:hidden}.hpb i{position:absolute;inset:0;background:#4CA66A;transform-origin:0 50%}.hpb.lo i{background:#D94C3A}.hpb b{position:relative;display:block;text-align:center;color:#fff;font-size:14px;line-height:18px;font-weight:900;text-shadow:0 1px 2px #0008}
.xpl{position:absolute;left:12px;right:12px;top:calc(82px + var(--st));height:5px;border-radius:3px;background:rgba(50,27,21,.28);overflow:hidden}.xpl i{display:block;height:100%;background:var(--teal);transform-origin:0 50%;transform:scaleX(0)}#prog{top:calc(91px + var(--st))}#bossBar{top:calc(104px + var(--st));height:28px}#bossBar span{font-size:14px}
#ev{top:calc(138px + var(--st))}#combo{top:calc(140px + var(--st));-webkit-text-stroke:4px var(--card);display:flex;gap:4px;align-items:baseline}#combo b,#combo.c3 b{font-size:16px;letter-spacing:0}#combo em,#combo.c3 em{font-size:14px;margin:0}
#slots{left:12px;right:12px;bottom:calc(24px + var(--sb));flex-wrap:nowrap;gap:6px}.slot s{font-size:13px}#foot{font-size:13px}#mtBtn{left:12px;bottom:calc(72px + var(--sb,0px));width:56px;height:56px;border-radius:16px}#mt{left:12px;bottom:calc(134px + var(--sb,0px))}#mt,#mtL b,#mtL u,#mtE,#mtT{font-size:13px}#ultBtn{width:72px;height:72px;bottom:calc(72px + var(--sb));right:12px}#ultBtn span{font-size:15px}
@media(max-width:350px){.slot,.slot canvas{width:32px;height:32px}.slot canvas{width:28px;height:28px}}
#tip{position:absolute;left:12px;right:12px;bottom:calc(150px + var(--sb));display:flex;align-items:center;gap:8px;padding:6px 6px 6px 14px;border-radius:14px;border:2px solid var(--ink);background:var(--card);pointer-events:none;z-index:4}#tip[hidden]{display:none}#tip b{flex:1;font-size:16px;font-weight:800;line-height:1.35}#tip button{pointer-events:auto;min-height:48px;padding:0 10px;font-size:14px;font-weight:700;color:var(--sub);text-decoration:underline}
#roul,#pause,#pull,#gp,#ask{padding:12px 16px}#pause .panel{width:min(358px,100%);max-height:100%;overflow-y:auto}#pInfo{font-size:15px;font-weight:700;color:var(--sub)}
#gp,#ask{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(50,27,21,.62);pointer-events:auto;z-index:8}#gp[hidden],#ask[hidden]{display:none}#gp .panel,#ask .panel{width:min(358px,100%);max-height:100%;display:flex;flex-direction:column;gap:10px;padding:14px}#gp h2,#ask h2{font-size:20px;font-weight:900}.gph{display:flex;align-items:center;justify-content:space-between;gap:8px}.gph button{min-width:72px;min-height:48px;font-size:16px;font-weight:800;color:var(--teal)}#gpL{overflow-y:auto;min-height:120px;flex:1 1 auto;text-align:left}
#askB{overflow-y:auto;min-height:0;font-size:16px;line-height:1.5;text-align:left}#askB .kv{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)}#askB .kv b{font-weight:900;text-align:right}#askB ul{list-style:none}#askB li{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--line);font-size:15px}
/* 결과 */
#result{padding:calc(8px + var(--st)) 16px calc(8px + var(--sb))}#result .panel{width:min(398px,100%);max-height:100%;display:flex;flex-direction:column;padding:14px 14px 16px;gap:8px}#rScroll{overflow-y:auto;min-height:0;flex:0 1 auto;display:grid;gap:8px;grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content}#rTitle{font-size:22px}#rSub{font-size:15px}#rSave{display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:700;color:#1F5E54}#rSave.bad{color:#A4372B}#rSave button{min-height:48px;padding:0 14px;border-radius:12px;border:2px solid var(--ink);background:var(--gold);font-weight:900;font-size:15px}
#rTop{display:grid;grid-template-columns:1fr 1fr;gap:8px}#rTop div{display:flex;align-items:center;justify-content:center;gap:6px;min-height:52px;border-radius:14px;background:#FFF3C9;font-size:20px;font-weight:900}#rTop canvas{width:28px;height:28px}#rTop:empty{display:none}#rEtc,#rMore,#rNext{width:100%;min-height:48px;margin:0;padding:6px 12px;border-radius:14px;border:2px solid var(--line);background:var(--card);text-align:left;font-size:16px;font-weight:800}#rEtc{text-align:center}#rMore{min-height:56px;border-color:var(--ink)}#rMore b{font-size:16px}#rMore span{font-size:14px}#rNext{background:#EAF5EE;border-color:#1F7A50}#rNext small{display:block;font-size:15px;font-weight:600;color:var(--sub);margin-top:1px}#rNext b{font-size:17px;font-weight:900}
#rRw{margin:0}#rRw div{font-size:14px}.grid4{margin:0}.grid4 div{font-size:14px}.grid4 b{font-size:18px}#rFoes{margin:0}#app:not(.side):not(.xtra) :is(.grid4,#rFoes,#rBest,.bt2.x),#app.rmore :is(#rTop,#rEtc,#rRw,#rNext,.grid4,#rFoes,#rBest,.bt2.x,#rSub){display:none!important}#rTab{margin:0}#rtL,#gpL{font-size:15px}#rtL{max-height:none;overflow:visible}.rtr{min-height:64px}.rtr b{font-size:15px}.rtr small,.rtr em small{font-size:14px}.rtr em{font-size:16px}.how{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;color:var(--sub);text-align:left}.how button{flex:none;min-height:48px;padding:0 12px;font-weight:800;text-decoration:underline}
#loopT{min-height:48px;font-size:15px;margin:0;border-radius:14px;border:2px solid var(--line);background:var(--cream2)}#result .btn+.btn,.bt2{margin:0}#result .bt2 .btn{height:auto;min-height:48px}
/* 뽑기·정리 */
.pity{height:30px}.pity span{font-size:15px;line-height:26px}.pbtn{display:grid;gap:8px;margin-top:10px}.pinfo{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center}.pinfo button{min-height:48px;padding:0 12px;font-size:15px;font-weight:800;text-decoration:underline}#shB .pbtn .btn{margin:0;min-height:52px;font-size:15px;padding:4px 6px}#shB .hero>canvas,#shB .hero .show canvas{max-height:84px;width:auto}
.cell i{font-size:14px;line-height:18px}.cell canvas{margin-bottom:14px}.cell em{bottom:18px}.ants .cell i{font-size:14px}.grid{grid-template-columns:repeat(4,1fr);gap:8px}
#pull .pc b,#pull .pc span{font-size:14px}#pull .pc{min-width:66px}
@media(max-width:350px){#dock{left:12px;right:12px}.stgr b{font-size:16px}#dock .pow{padding:6px 10px}#hChg{font-size:15px}#sheet{left:8px;right:8px}.doll{grid-template-columns:52px 1fr 52px}}
@media(max-height:600px){#dock{gap:6px}#dock .pow{min-height:46px}.levelup-card{min-height:96px}#rTitle{font-size:20px}}
.dg .lvp{grid-column:1/3;width:100%;grid-template-columns:56px 1fr 56px}.lvp .ar{height:48px}.lvp b{font-size:16px}.dg>.two{grid-column:1/3}.stgr span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-width:359px){#shB>.purse:has(span:nth-child(3)){position:static;margin-bottom:8px}}
.cmp{display:grid;gap:2px;margin:8px 0;padding:10px 12px;border-radius:12px;background:#F4ECDD;border:2px solid #D9C6A5;text-align:left}.cmp small{font-size:14px;color:#6B5444;font-weight:700}.cmp b{font-size:16px;font-weight:900}.cmp u{text-decoration:none}.cmp span{font-size:14px;line-height:1.4;color:#5A4632}.cmp.up{background:#E6F4EA;border-color:#8CC7A0}.cmp.up u{color:#1F7A4D}.cmp.dn{background:#FBE9E5;border-color:#E2A79B}.cmp.dn u{color:#A4372B}.show1 .cmps{grid-column:1/3}.show1>.btn{grid-column:1/3}.alt{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px;margin:6px 0}
.jobr.jobr{display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:start}.jobr .pcs{grid-column:1/4}#sweepAll,#missAll,#shB>.btn[data-a=tbackall]{margin:0 0 12px}.jobr .pc2{display:block;font-size:14px;line-height:1.45;color:#1F5C46}.jobr .pc2.no{color:#8A3A2C}.jobr .pc2 i{font-style:normal;font-weight:800;margin-right:4px}.jobr .jb{display:grid;gap:8px;flex:none}.jobr .jb button{min-height:48px}
/* 글자를 크게 쓰는 기기 */
.bigtx .two,.bigtx #quick,.bigtx #tabs,.bigtx .bt2,.bigtx .lvb2,.bigtx #rTop{grid-template-columns:minmax(0,1fr)}.bigtx .row,.bigtx .info,.bigtx .show1,.bigtx .dg{flex-wrap:wrap}.bigtx .levelup-card{grid-template-columns:minmax(0,1fr)}.bigtx .levelup-card>*{grid-column:1!important;grid-row:auto!important}.bigtx .levelup-card canvas{display:none}.bigtx .stgr b{white-space:normal}.bigtx #dock{max-height:calc(100% - var(--nav,64px) - var(--top,56px) - 20px);overflow-y:auto}.bigtx #hPow{white-space:normal}.bigtx #dock .pow{grid-template-columns:minmax(0,1fr)}.bigtx .seg{grid-template-columns:repeat(2,minmax(0,1fr))}.bigtx #rtS,.bigtx #gpS{grid-template-columns:repeat(2,minmax(0,1fr))}.bigtx .buy{flex:1 1 100%}.bigtx .stat #lv,.bigtx .stat #stg{display:none}.bigtx #foot{display:none}.bigtx .grid{grid-template-columns:repeat(3,1fr)}.bigtx #shB>.purse{position:static}.bigtx .cell i{font-size:11px}
/* ── m2-8: 누르는 칸은 작게, 보는 화면은 크게. 보이는 크기는 줄여도 손가락이 닿는 자리는 44px 이상을 지킨다(::before) */
#rev{position:absolute;inset:0;display:grid;place-items:center;padding:16px;background:rgba(43,27,33,.66);z-index:7;pointer-events:auto}#rev[hidden]{display:none}#rev .panel{width:min(330px,100%);max-height:100%;overflow-y:auto;padding:14px 18px 16px;display:grid;gap:9px;justify-items:center;text-align:center}#rev canvas{width:88px;height:88px;animation:revb 1.1s ease-in-out infinite}#rev h2{font-size:21px;font-weight:900}#rev p{font-size:15px;font-weight:700}#rev .btn{width:100%;min-height:52px;font-size:17px;font-weight:900}#rev .btn[hidden]{display:none}#rev .btn:disabled{opacity:.45}#rev small{font-size:14px;font-weight:700;color:var(--sub)}#rev .tg{min-height:44px;width:100%}@keyframes revb{50%{transform:translateY(-5px)}}@media(prefers-reduced-motion:reduce){#rev canvas{animation:none}}
#enB{position:absolute;right:0;bottom:calc(100% + 8px);display:flex;align-items:center;gap:5px;min-height:44px;padding:0 6px 0 8px;border:2px solid var(--ink);border-radius:22px;background:var(--card);box-shadow:0 2px 0 var(--ink);font-size:15px;font-weight:900}#enB canvas{width:22px;height:22px}#enB i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#28766A;color:#fff;font-style:normal;font-size:17px;line-height:1}#enB.low b{color:#C22B3C}#app.shon #enB,#app.dk2 #enB{display:none}
#app #mt{left:12px;right:12px;bottom:auto;top:var(--mtY,104px);width:auto;height:22px;padding:0;display:flex;align-items:center;gap:6px;background:none;overflow:visible}#app #mt[hidden]{display:none}#app #bossBar:not([hidden])~#mt{right:96px}#app #bossBar[hidden]~#mt{top:80px}#app #mtH{position:relative;flex:none;width:auto;min-height:22px;height:22px;padding:0 8px;border-radius:11px;background:#321B15a8;font-size:14px;line-height:22px}#app #mtH::after{content:none}#app #mtH::before{content:"";position:absolute;inset:-6px -4px -16px}#app #mtL{flex:1;min-width:0;display:flex;gap:4px;height:22px;overflow:hidden;flex-wrap:wrap}#app #mtL div{flex:none;height:22px;gap:2px;padding:0 6px 0 3px;border-radius:11px;background:#321B1580}#app #mtL i{opacity:.55}#app #mtL b,#app #mtT{display:none}#app #mtL canvas{width:18px;height:18px}#app #mtL u{padding:0;font-size:14px}#app #mtE{margin:0;font-size:14px}
/* 폰에서 한눈에: 창과 단추를 작게(누르는 자리는 44px 유지) */
#app{touch-action:manipulation}select,input{font-size:16px!important}#app:not(.bigtx) #sheet header{padding:1px 4px 1px 14px}#app:not(.bigtx) #sheet header h2{font-size:17px}#app:not(.bigtx) #shX{width:44px;height:44px}#app:not(.bigtx) #shB{padding:8px 12px 18px}#app:not(.bigtx) #shB>.purse{top:8px;right:52px}#app:not(.bigtx) .seg{margin-bottom:8px;border-radius:11px}#app:not(.bigtx) .seg button{min-height:44px;font-size:14px}#app:not(.bigtx) .row{padding:5px 0;min-height:50px;gap:8px;border-bottom-width:1px}#app:not(.bigtx) .row .g b{font-size:15px}#app:not(.bigtx) .buy,#app:not(.bigtx) .tg2{min-height:44px;height:44px;min-width:60px;padding:0 9px;font-size:14px;border-radius:11px}#app:not(.bigtx) .buy{box-shadow:0 2px 0 var(--ink)}#app:not(.bigtx) #shB .btn{min-height:44px;margin-top:8px;font-size:15px;border-width:2px;border-radius:12px;box-shadow:0 3px 0 var(--ink)}#app:not(.bigtx) #shB h3{font-size:15px;margin:10px 0 4px}#app:not(.bigtx) .hint{margin-bottom:6px;line-height:1.4}#app:not(.bigtx) .btn{min-height:48px;font-size:16px}
#chipL{position:absolute;left:0;bottom:calc(100% + 8px);display:flex;gap:6px}#chipL button{display:flex;align-items:center;gap:4px;min-height:44px;padding:0 10px 0 7px;border:2px solid var(--ink);border-radius:22px;background:var(--card);box-shadow:0 2px 0 var(--ink);font-size:14px;font-weight:900;white-space:nowrap}#chipL button[hidden]{display:none}#chipL .on,#tlB{background:#FFE79B!important;animation:grb 1.4s ease-in-out infinite}#tlB{padding:0 11px!important}#app.shon #chipL,#app.dk2 #chipL{display:none}@keyframes grb{50%{box-shadow:0 2px 0 var(--ink),0 0 0 5px #F4C55399}}
#goRow{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}#goRow.sw{grid-template-columns:minmax(0,1fr) auto}#dock #swB{min-width:76px;padding:0 12px;font-size:16px;font-weight:900}#swB[hidden]{display:none}#swB.low{opacity:.6}
#gft,#lvc{position:absolute;inset:0;display:grid;place-items:center;padding:14px;background:rgba(43,27,33,.7);z-index:8;pointer-events:auto;overflow-y:auto}#gft[hidden],#lvc[hidden],#gfM[hidden]{display:none}#gft .panel,#lvc .panel{width:min(350px,100%);max-height:100%;overflow-y:auto;padding:16px;display:grid;gap:10px;justify-items:center;text-align:center}#gft h2,#lvc h2{font-size:20px;font-weight:900}#gft p,#lvc p{font-size:14px;font-weight:700;color:var(--sub);line-height:1.45}#gfI{animation:gfp .55s cubic-bezier(.3,1.6,.5,1)}#gfM{font-size:24px;font-weight:900;color:#A4372B;animation:gfp .5s .15s cubic-bezier(.3,1.8,.5,1) both}#gfM[data-m="5"],#gfM[data-m="10"],#gfM[data-m="20"]{font-size:30px;color:#8A5B00}#gfR{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%}#gfR>div{display:grid;justify-items:center;gap:2px;font-size:14px;overflow-wrap:anywhere}#gfR canvas{width:40px;height:40px}#gft .btn{width:100%;min-height:52px;font-size:17px;font-weight:900}@keyframes gfp{0%{transform:scale(.3) rotate(-8deg);opacity:0}100%{transform:none;opacity:1}}
#lcC{display:grid;gap:8px;width:100%}.tcard{display:grid;grid-template-columns:auto minmax(0,1fr);gap:1px 10px;align-items:center;min-height:66px;padding:8px 12px;border:3px solid var(--g);border-radius:14px;background:var(--card);text-align:left}.tcard i{grid-row:1/3;font-style:normal;font-size:14px;font-weight:900;color:#fff;background:var(--g);border-radius:9px;padding:5px 8px}.tcard b{font-size:16px;font-weight:900}.tcard strong{font-size:15px;font-weight:800;color:#A4372B}.tcard small{grid-column:2;font-size:14px;font-weight:700;color:var(--sub)}.tcard.t2{background:#FFF3CF;animation:grb 1.2s ease-in-out infinite}#lcG{color:var(--ink)!important}#lvc .lvb2{width:100%}#lvc .tg{min-height:46px}
.swb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}.eng .kv{display:flex;justify-content:space-between;gap:12px;padding:5px 2px;border-bottom:1px dashed #D8C9A8;font-size:15px}#app .swb .btn{display:grid;grid-template-columns:minmax(0,1fr);gap:1px;padding:4px;white-space:nowrap;justify-items:center;min-height:58px;font-size:16px;font-weight:900}.swb small{font-size:14px;font-weight:700}.bxl{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center}.bxl div{display:grid;justify-items:center;gap:2px}.bxl small{font-size:14px}
.road{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:10px 0}.road span{display:grid;justify-items:center;padding:6px 0;border:2px solid #D8C9A8;border-radius:10px;font-size:14px;font-weight:700;color:var(--sub);white-space:nowrap}.road b{font-size:16px}.road .ok{background:#DDF0E4;border-color:#28766A;color:#1F5A50}.road .now{background:#FFE79B;border-color:var(--ink);color:var(--ink)}.fork .jb{display:flex;gap:6px;align-items:center;flex:none}.road~.hint{margin-top:12px}
@media(prefers-reduced-motion:reduce){#chipL .on,#tlB,#gfI,#gfM,.tcard.t2{animation:none}}@media(max-width:350px){#chipL button{padding:0 7px 0 5px;font-size:14px}#dock #swB{min-width:64px;padding:0 8px}.road span{font-size:14px;letter-spacing:-.5px}}
.eng{display:grid;gap:10px;padding:6px 0}.engb{display:flex;align-items:center;gap:10px;font-size:26px;font-weight:900}.engb small{font-size:14px;font-weight:700;color:var(--sub)}.enbar{height:14px;border:2px solid var(--ink);border-radius:9px;background:#EFE5D0;overflow:hidden}.enbar i{display:block;height:100%;background:#F4C553}
#rollBtn,#ultBtn,#mtBtn,#autoToggle,#spdBtn,#pauseBtn{touch-action:none}#app:not(.bigtx) .top{height:44px;top:var(--st);left:8px;right:8px}#app:not(.bigtx) .top .chip{position:relative;height:34px;min-width:40px;border-radius:10px;font-size:14px;box-shadow:0 2px 0 var(--ink)}#app:not(.bigtx) .top .chip::before,#dock .pow::before,#ultBtn::before,#rollBtn::before,#mtBtn::before{content:"";position:absolute;inset:-7px -4px}#autoToggle{width:64px}#spdBtn{width:44px}#app:not(.bigtx) #clock{height:40px;line-height:40px;font-size:22px}
#app:not(.bigtx) .stat{top:calc(43px + var(--st));height:18px;left:10px;right:10px}#app:not(.bigtx) .hpb{height:16px;border-radius:8px}#app:not(.bigtx) .hpb b{line-height:12px;font-size:14px;transform:scale(.86)}.xpl{top:calc(63px + var(--st));left:10px;right:10px;height:4px}#prog{top:calc(70px + var(--st));left:10px;right:10px;height:4px}#prog s{top:-4px;height:12px;width:10px;margin-left:-6px}#bossBar{top:calc(80px + var(--st));height:22px;border-width:2px;border-radius:9px}#ev{top:calc(108px + var(--st))}#combo{top:calc(108px + var(--st))}
#slots{bottom:calc(18px + var(--sb));gap:4px}.slot{width:30px;height:30px;border-radius:8px}.slot canvas{width:26px;height:26px}#mtBtn{width:44px;height:44px;border-radius:12px;bottom:calc(56px + var(--sb,0px))}#mt{bottom:calc(106px + var(--sb,0px))}#ultBtn{width:64px;height:64px;bottom:calc(56px + var(--sb))}#rollBtn{right:86px;width:56px;height:56px;bottom:calc(56px + var(--sb))}#tip{bottom:calc(132px + var(--sb))}#tip b{font-size:15px}
#app:not(.bigtx) #dock{gap:6px;left:12px;right:12px;bottom:calc(var(--nav,56px) + 8px)}#app:not(.bigtx) #dock .pow{position:relative;min-height:36px;padding:3px 12px;border-radius:12px}#app:not(.bigtx) #hChg{font-size:14px;-webkit-line-clamp:1}#app:not(.bigtx) #hPow{font-size:14px}#app:not(.bigtx) .stgr{min-height:44px;grid-template-columns:44px minmax(0,1fr) 44px;gap:6px}#app:not(.bigtx) .stgr>div{padding:2px 6px;border-radius:12px}#app:not(.bigtx) .stgr b{font-size:15px}#app:not(.bigtx) .stgr .ar{height:44px;min-height:44px;min-width:44px;border-radius:12px}#app:not(.bigtx) #dock #goBtn{min-height:48px;font-size:17px;border-radius:14px}#app:not(.bigtx) #quick{gap:6px}#app:not(.bigtx) #quick button{min-height:44px;font-size:15px;border-radius:12px;box-shadow:0 2px 0 var(--ink)}
/* m2-15: 카드는 아래쪽 판으로, 위쪽 전투는 비쳐 보인다. 내용이 짧은 시트는 내용만큼만 */
#levelup{justify-content:flex-start;background:linear-gradient(rgba(50,27,21,.18),rgba(50,27,21,.78) 34%)}#levelup>:first-child{margin-top:auto}#sheet{top:auto!important;max-height:calc(100% - var(--top,60px) - var(--nav,60px) - 90px)}#app[data-m=plaza] #sheet{max-height:calc(100% - var(--top,60px) - var(--nav,60px) - 16px)}#shB{flex:0 1 auto;min-height:0}#shB .grid>.hint{grid-column:1/-1}@media(orientation:landscape) and (max-height:520px){#sheet{max-height:calc(100% - var(--nav,60px) - 86px)}#app[data-m=plaza] #sheet{max-height:calc(100% - 10px)}}
#app:not(.bigtx) .levelup-card{min-height:88px;padding:6px 10px;grid-template-columns:46px minmax(0,1fr) auto}#app:not(.bigtx) .levelup-card canvas{width:46px;height:46px}#app:not(.bigtx) .levelup-card .nm{font-size:16px}#app:not(.bigtx) .levelup-card .fx{font-size:14px}
/* 설정: 왼손 배치 · 단추 크기 · 글자 크기 · 점 끄기 */
.lh #ultBtn{right:auto;left:12px}.lh #rollBtn{right:auto;left:86px}.lh #mtBtn,.lh #mt{left:auto;right:12px}.bks #ultBtn{width:52px;height:52px}.bks #rollBtn{width:46px;height:46px;right:74px}.bks.lh #rollBtn{right:auto;left:74px}.bks :is(#ultBtn,#rollBtn) span{font-size:14px}.bkl #ultBtn{width:84px;height:84px}.bkl #ultBtn span{font-size:18px}.bkl #rollBtn{width:74px;height:74px;right:108px}.bkl #rollBtn span{font-size:16px}.bkl.lh #rollBtn{right:auto;left:108px}.bkl #mtBtn{width:52px;height:52px}
.tx1 :is(#shB,#rScroll,#askB,#gpL,#pSyn)>*,.tx1 .levelup-card>:not(canvas){zoom:1.12}.tx2 :is(#shB,#rScroll,#askB,#gpL,#pSyn)>*,.tx2 .levelup-card>:not(canvas){zoom:1.26}.nodot .dot::after{display:none!important}
/* 도감 고르기 · 내 모습 */
.cfs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:8px 0}.cfs select{min-width:0;width:100%;height:44px;padding:0 6px;border-radius:12px;border:2px solid var(--line);background:var(--card);font:inherit;font-size:14px;font-weight:700;color:var(--ink)}@media(max-width:430px){.cfs{grid-template-columns:repeat(2,minmax(0,1fr))}}
.cpg{display:flex;align-items:center;justify-content:center;gap:14px;margin:10px 0}.cpg b{font-size:15px}.cpg small{font-size:14px;font-weight:600;color:var(--sub)}.cpg .tg2{min-height:44px}.cpg .tg2:disabled{opacity:.4}
.me1{display:grid;grid-template-columns:132px minmax(0,1fr);gap:10px;align-items:center;margin-top:8px;padding:8px;border-radius:16px;border:2px solid var(--ink);background:radial-gradient(circle at 24% 45%,#FFF3C4,#F9F1DE 70%)}.me1 canvas{width:132px;height:132px}.me1 b{display:block;font-size:17px;font-weight:900}.me1 span{display:block;font-size:14px;font-weight:600;line-height:1.35;margin:2px 0 8px}.me1 .tg2,.me1 .buy{min-height:44px;margin:0 6px 4px 0}
.my.my .cell{aspect-ratio:auto;height:auto;min-width:0;min-height:92px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;padding:4px 2px 5px;background:var(--card);--g:#D9C6A5}.my.my .cell i,.my.my .cell em{position:static;width:100%;background:none;color:var(--ink);white-space:normal;line-height:1.15;font-size:14px;font-weight:700;padding:0;text-align:center}.my.my .cell em{font-size:14px;color:#A4372B;font-style:normal;transform:none;border:0}.my .lock2 canvas{opacity:.6}.bigtx .cfs,.bigtx .me1{grid-template-columns:minmax(0,1fr)}
`;
export const HTML = `
<div id="app"><div id="stage">
  <canvas id="game" aria-label="러시 화면"></canvas>
  <div class="edge" id="vWarm"></div><div class="edge" id="vHot"></div><div class="edge" id="vRed"></div>

  <div id="hud">
    <div class="top">
      <button id="autoToggle" class="chip" type="button" aria-pressed="true">자동 ON</button>
      <div id="clock" aria-label="최종보스까지 남은 시간">60</div>
      <button id="endBtn" class="chip" type="button" hidden>결산</button>
      <button id="spdBtn" class="chip" type="button" aria-label="배속">×1</button>
      <button id="pauseBtn" class="chip" type="button" aria-label="멈추기">❚❚</button>
    </div>
    <div class="stat"><span id="lv">Lv 1</span><div class="hpb" id="hpB" role="img" aria-label="내 체력"><i id="hpI"></i><b id="hpT">100%</b></div><span id="stg"></span></div>
    <div class="xpl"><i id="xpFill"></i></div>
    <div id="prog"><i id="progI"></i><s style="left:33.3%"></s><s style="left:66.6%"></s><s style="left:99%"></s></div>
    <div id="combo"><b id="comboN">0</b><em id="comboT">연속</em></div>
    <div id="ev" hidden></div>
    <div id="bossBar" hidden><u id="bossLag"></u><i id="bossFill"></i><span id="bossName"></span></div>
    <button id="rollBtn" type="button" aria-label="구르기. 잠깐 맞지 않아요"><span>구르기</span></button>
    <button id="ultBtn" type="button" aria-label="떡상 모드"><span>떡상</span></button>
    <div id="tip" hidden><b></b><button id="tipX" type="button">안내 그만 보기</button></div>
    <div id="slots"></div>
    <div id="synB" hidden></div>
    <button id="mtBtn" type="button" aria-label="멈추고 기여도 보기"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 20V11M12 20V4M19 20v-6" stroke="#321B15" stroke-width="4" stroke-linecap="round"/></svg></button><div id="mt" hidden><button id="mtH" type="button">피해</button><div id="mtL"></div><p id="mtE">싸움이 시작되면 보여요</p><small id="mtT"></small></div>
  </div>

  <div id="foot">모의 게임 · 투자 권유 아님</div>
  </div>
  <div id="dock" hidden>
    <div id="chipL"><button id="bxB" type="button" hidden></button><button id="tlB" type="button" hidden><b id="tlN"></b></button></div><button id="enB" type="button" aria-label="번개"><canvas data-ic="en" width="44" height="44"></canvas><b></b><i>+</i></button>
    <button type="button" class="pow hide2" id="powB" aria-expanded="false" aria-controls="moodB"><span id="hChg"></span><span id="hPow"></span></button><div class="mood hide2" id="moodB" hidden><span id="hMood"></span><span id="hGear"></span><span id="hBest"></span></div>
    <div class="stgr"><button id="goL" class="ar" type="button" aria-label="이전 단계">◀</button><div><b id="goN"></b><span id="goP"></span></div><button id="goR" class="ar" type="button" aria-label="다음 단계">▶</button></div>
    <div id="dk2" hidden><div id="tabs"><button type="button" data-p="up"><canvas data-ic="bld:forge" width="64" height="64"></canvas>성장</button><button type="button" data-p="gear"><canvas data-ic="gear:7" width="64" height="64"></canvas>장비</button><button type="button" data-p="pull"><canvas data-ic="bld:gacha" width="64" height="64"></canvas>뽑기</button><button type="button" data-p="pet"><canvas data-ic="ant:NVDA" width="64" height="64"></canvas>동료</button><button type="button" data-p="dun"><canvas data-ic="boss:3" width="64" height="64"></canvas>모험</button><button type="button" data-p="miss"><canvas data-ic="bld:board" width="64" height="64"></canvas>미션</button></div>
      <button id="hPick" class="swr" type="button"><span>기술 자동 선택<small>5초 뒤 추천 기술을 골라요</small></span><i></i></button><button id="hLoop" class="swr" type="button"><span>연속 출격<small>이기면 이어서, 최대 3판까지</small></span><i></i></button></div>
    <div id="goRow"><button id="goBtn" class="btn go" type="button"></button><button id="swB" class="btn" type="button" aria-label="깬 단계 재탕하기" hidden>재탕</button></div>
    <div id="quick"><button type="button" data-p="up">성장</button><button type="button" data-p="gear">장비</button><button type="button" id="moreB" aria-expanded="false" aria-controls="dk2">더 보기</button></div>
  </div>
  <button id="dim" type="button" aria-label="닫기" hidden></button>
  <div id="sheet" class="panel" hidden><header><h2 id="shT"></h2><button id="shX" type="button" aria-label="닫기">✕</button></header><div id="shB" class="scroll"></div></div>
  
  <div id="toast" aria-live="polite"></div>
  <div id="bossBanner" hidden><b id="bannerT">⚠️ BOSS WARNING</b><span id="bannerName"></span></div>

  <div id="levelup" hidden role="dialog" aria-modal="true" aria-labelledby="lvT"><h2 id="lvT">기술을 하나 골라 주세요.</h2><div class="cards" id="cards"></div><div id="lvD" hidden></div><div class="lvb2"><button id="autoPick" type="button"></button><button id="lvMore" type="button" aria-expanded="false" aria-controls="lvD">자세히</button></div><div id="pickL" role="status"></div></div>
  <div id="roul" hidden><div id="roulT">보물 룰렛</div><div id="reels"></div><button id="roulBtn" class="btn go" type="button">받기</button></div>
  <div id="pause" hidden><div class="panel"><h2>전투를 멈췄어요</h2><button id="pResume" class="btn go" type="button">계속</button><p id="pInfo"></p><div class="bt2"><button id="muteBtn" class="tg" type="button" aria-label="소리 끄기">소리 끄기</button><button id="setBtn" class="tg" type="button">설정</button></div><div id="pSyn"></div><button id="pPick" class="tg" type="button">기술 자동 선택</button><button id="pLoop" class="tg" type="button">연속 출격(최대 3판)</button><button id="pQuit" class="tg" type="button">그만하고 돌아가기</button></div></div>

  <div id="rev" hidden role="dialog" aria-modal="true" aria-labelledby="revH"><div class="panel"><canvas data-ic="me" width="176" height="176"></canvas><h2 id="revH">다시 일어설까요?</h2><p id="revD"></p><button id="revGo" class="btn go" type="button">무료로 부활하기</button><button id="revC" class="btn go" type="button"></button><button id="revG" class="btn" type="button"></button><small id="revT" role="status"></small><button id="revNo" class="tg" type="button">여기까지 할래요</button></div></div>
  <div id="gft" hidden role="dialog" aria-modal="true" aria-labelledby="gfT"><div class="panel"><h2 id="gfT"></h2><div id="gfI"></div><b id="gfM"></b><p id="gfS"></p><div id="gfR"></div><button id="gfOk" class="btn go" type="button">받기</button></div></div>
  <div id="lvc" hidden role="dialog" aria-modal="true" aria-labelledby="lcT"><div class="panel"><h2 id="lcT"></h2><p id="lcS"></p><div id="lcC"></div><p id="lcG"></p><div class="lvb2"><button id="lcR" class="tg" type="button"></button><button id="lcX" class="tg" type="button">나중에</button></div></div></div>
  <div id="result" hidden role="dialog" aria-modal="true" aria-labelledby="rTitle">
    <div class="panel">
      <div><div id="rTitle"></div><div id="rSub"></div><div id="rSave" role="status"><span></span><button id="rRetry" type="button" hidden>다시 저장</button></div></div>
      <div id="rScroll" class="scroll">
        <div id="rTop"></div><button id="rEtc" type="button" aria-expanded="false" hidden></button><div id="rRw" hidden></div>
        <button id="rMore" type="button" hidden></button><div id="rTab" hidden><div class="seg n4" id="rtS"></div><div id="rtL"></div></div>
        <button id="rNext" type="button" hidden></button>
        <div class="grid4"><div><b id="rKills">0</b>처치 수</div><div><b id="rCombo">0</b>최대 연속</div><div><b id="rDps">0</b>초당 피해</div><div><b id="rTime">0</b>시간</div></div>
        <div id="rFoes"></div><div id="rBest"></div>
        <div class="bt2 x"><button id="plzBtn" class="btn" type="button">광장으로</button><button id="overtimeBtn" class="btn" type="button">무한 연장</button></div>
      </div>
      <button id="loopT" type="button" hidden></button>
      <button id="retryBtn" class="btn go" type="button"></button>
      <div class="bt2"><button id="homeBtn" class="btn" type="button">내 굴</button><button id="moreBtn" class="btn" type="button" aria-expanded="false">더 보기</button></div>
    </div>
  </div>
  <div id="gp" hidden role="dialog" aria-modal="true" aria-label="기여도"><div class="panel"><div class="gph"><h2>기여도</h2><button id="gpX" type="button">접기</button></div><div class="seg n4" id="gpS"></div><div id="gpL" class="scroll"></div><button id="gpT" class="swr" type="button"><span>싸우는 동안 작은 표로 보기</span><i></i></button><button id="gpGo" class="btn go" type="button">계속</button></div></div>

  <div id="pull" hidden><div id="pullT"></div><div id="capsule"></div><div id="pullG"></div><div id="pullB" hidden><button id="pullOk" class="btn" type="button">확인</button><button id="pullAgain" class="btn go" type="button">10회 더</button></div></div>
  <div id="ask" hidden role="dialog" aria-modal="true" aria-labelledby="askT"><div class="panel"><h2 id="askT"></h2><div id="askB" class="scroll"></div><button id="askOk" class="btn go" type="button"></button><button id="askNo" class="btn s" type="button">그만두기</button></div></div>
  <div class="edge" id="flash" style="z-index:8"></div>
</div>
`;
