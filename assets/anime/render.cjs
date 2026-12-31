'use strict'

// 两个场景共用一套绘图上下文。以下原始 JS 片段按作画顺序合并。

// draw.cjs · 绘图工具、面部、眼睛与发丝
const {createCanvas, Path2D}=require('@napi-rs/canvas')
const fs=require('node:fs')
const cp=require('node:child_process')
const {sin,cos,pow,abs,PI,exp,sqrt,floor,max,min,imul,round,atan2}=Math, TAU=PI*2
const clamp=(x,l=0,h=1)=>min(h,max(l,x)),mix=(a,b,t)=>a+(b-a)*t, smooth=x=>clamp(x)**2*(3-2*clamp(x))
const step=(a,b,x)=>smooth((x-a)/(b-a)),bell=(t,c,s)=>exp(-(((t-c)/s)**2))
const FILM={seed:32197, fps:24,frames:120}
const SHOTS={
  1:{cue:'铅笔划过练习册，拉出教室全景。最后一笔五角星呼应窗外的烟花。',keys:[0,36,72,111]},
  2:{cue:'同一颗星漂向窗外。她抬起头，看见流星越过行星环。',keys:[4,31,62,99]}
}
const rand=seed=>{seed^=FILM.seed;return()=>((seed=(imul(1664525,seed)+1013904223)>>>0)/4294967296)}
let ctx,t,scene,frame
function surface(w,h,f) {let old=ctx,can=createCanvas(w,h);ctx=can.getContext('2d'); style(); f(ctx);ctx=old;return can}
function style() {ctx.lineJoin='round';ctx.lineCap='round';ctx.imageSmoothingQuality='high'}
function save(){ctx.save()}
function end(){ctx.restore()}
function local(x=0,y=0,a=0,s=1,sy=s){save();ctx.translate(x,y);if(a)ctx.rotate(a);ctx.scale(s,sy)}
function alpha(k){save();ctx.globalAlpha*=clamp(k)}
function add(k=1){alpha(k);ctx.globalCompositeOperation='lighter'}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function grad(g,...args){for(let i=0;i<args.length;i++){let k=args[i];g.addColorStop(Array.isArray(k)?k[0]:i/(args.length-1),Array.isArray(k)?k[1]:k)}return g}
function lg(x,y,u,v,...args){return grad(ctx.createLinearGradient(x,y,u,v),...args)}
function rg(x,y,r,...args){return grad(ctx.createRadialGradient(x,y,0,x,y,r),...args)}
function shape(d,c,s,w=1.8){let p=typeof d==='string'?new Path2D(d):d;if(c){ctx.fillStyle=c;ctx.fill(p)}if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke(p)}return p}
function line(d,c,w=1.5){return shape(d,null,c,w)}
function seg(a,b,c,d,color,width=1){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function ellipse(x,y,w,h,c,a=0,s,sw){let p=new Path2D();p.ellipse(x,y,w,h,a,0,TAU);shape(p,c,s,sw)}
function circle(x,y,r,c){ellipse(x,y,r,r,c)}
function clip(p){save();ctx.clip(typeof p==='string'?new Path2D(p):p)}
function glow(x,y,r,c,v=1){local(x,y,0,1,v);rect(-r,-r,r*2,r*2,rg(0,0,r,c,[.36,c.slice(0,7)+round(parseInt(c.slice(7)||'ff',16)*.35).toString(16).padStart(2,'0')],c.slice(0,7)+'00'));end()}
function spark(x,y,a,c,s=1,rot=0){local(x,y,rot,a,a*s);shape('M0 -1 C.014 -.072 .04 -.02 1 0 C.04 .011 .014 .077 0 1 C-.014 .077 -.04 .011 -1 0 C-.04 -.02 -.014 -.072 0 -1',c);end()}
function wind(k=0){
  const gust=scene===1?bell(t,3.78,.45):bell(t,1.04,.62)
  return (.6+gust)*(sin(t*4+k)+.44*sin(t*6.5+k*.3)+.32*cos(t*8.3+k))
}
function five(x,y,r,c,rot=0){
  local(x,y,rot)
  let d=''
  for(let i=0;i<10;i++){let a=TAU*i/10-PI/2,l=i%2?.48*r:r;d+=(i?' L':'M')+l*cos(a)+' '+l*sin(a)}
  shape(d+'Z',c);end()
}
const hair='#18162f',ink='#271e3e',rose='#915269',edge='#ffcf96',aqua='#a0fbff'
function head(lift=0,light=.5,night=0){
  const gust=(.65+night*1.1)*wind(.4)
  const nod=night*(1-lift)
  // Bob behind the neck, separate windward tips.
  const base=lg(-126,-154,10,128,'#352649','#14142e','#09102c','#241d3b')
  let back=shape('M-77 -130 Q-168 -78 -148 21 Q-142 75 -175 87 Q-155 90 -139 73 Q-142 105 -173 112 Q-143 115 -131 103 L-139 117 Q-129 116 -115 108 Q-112 129 -119 136 Q-99 128 -81 105 L-83 129 Q-50 116 -36 90 Q-37 106 -30 109 Q-7 76 -11 54 Q-7 66 -5 73 Q-4 50 30 20 L102 -103Z',base,hair,2)
  local(-35,36,.074*gust)
  shape('M-24 14 Q-4 89 -40 109 Q-1 89 6 42 Q9 58 -1 89 Q19 65 20 3Z','#14142e')
  line('M10 -3 Q29 61 3 83 Q25 57 22 31 M-27 37Q-16 71 -43 108',hair,1.32)
  end()
  local(-87,4,.053*gust)
  shape('M-50 -46 Q-90 76 -41 121 Q-61 88 -51 58 Q-48 97 -15 122 Q-41 76 -19 23Z','#111532')
  line('M-69 -15 Q-91 58 -63 98M-80 20Q-85 109 -15 119','#7979a1',1)
  end()
  // Skin and planes of the profile.
  let face=shape('M-12 -90 Q22 -149 95 -129 Q132 -111 137 -75 L145 -42 Q146 -29 140 -16 C139 -4 149 10 162 21 Q165 24 160 27 L148 32 L147 42 Q146 46 141 48 Q145 51 142 55 L137 60 Q133 65 132 76 C130 96 126 101 108 99 Q62 92 21 61 Q-11 42 -27 17Z',lg(40,-101,109,97,'#dc8c88','#ffb997','#ffd1a7','#ffe8ba'),rose,1.9)
  clip(face)
  shape('M-3 -15 Q66 52 124 54 Q88 60 59 51 Q55 61 86 77 Q55 76 78 91 L42 85 L-22 30Z','#d6706a42')
  shape('M-4 -137 L163 -130 L165 -38 L133 -42 L127 -23 Q113 -49 109 -71 Q108 -49 78 -10 Q85 -25 83 -56 Q78 -27 43 -17 L45 12 L23 -3 Q33 26 48 42 Q39 43 29 37 L1 61 L-24 -12Z','#ab506d78')
  glow(93,32,57,'#f06e696e',.55)
  glow(119,6,35,'#ffd7ad44',1.3)
  shape('M120 19 Q134 17 140 5 L137 -1 L149 0 L163 14 L164 38 L140 41 L148 34 L140 33 L154 26Z','#fff0c6')
  shape('M133 49 Q136 59 133 61 Q142 58 145 53Z','#dc7e7b')
  const lip=night*lift
  const smile=night?step(2.9,4.65,t):step(3.73,4.65,t)
  shape('M113 '+(51-smile*10)+' Q126 '+(43+smile*7)+' 143 48 Q133 '+(48+lip*6)+' 113 '+(51-smile*10)+'Z','#944e5e')
  if(lip>.1) ellipse(138,49+lip*.8,5,max(.3,lip*2.2),'#923e55')
  line('M135 55L141 54','#ffefc5',1.1)
  line('M148 28Q145 27 143 29','#a85154',1.3)
  for(let j=0;j<7;j++)seg(77+j*4,30+saw(j),74+j*4,36+saw(j),'#d4696780',1.15)
  end()
  line('M146 -37 Q146 -25 141 -16 C140 -3 148 9 162 21 Q164 24 160 26L151 30','#fff1c8',2.8)
  line('M146 34L146 42M137 61Q133 65 132 77 Q130 99 119 99',edge,2.65)
  // Brow and eyelid are articulated independently of the iris.
  const blink=scene===1?max(bell(t,1.68,.079),bell(t,3.66,.076)):max(bell(t,.37,.097),bell(t,1.25,.086))
  const openness=1-blink, gaze=night?step(.28,1.73,t):0
  const down=1-.3*night
  local(108,3, .20*(1-gaze)-.03)
  local(-3,-33+4*blink-7*gaze,-.11*gaze)
  shape('M-33 2 Q-11 -14 21 1 Q17 4 10 1 Q-11 -8 -33 2','#63405b')
  line('M-36 4Q-23 -8 -8 -7','#542e47',1.1);end()
  let upper=mix(8,-13-4*gaze,openness), apex=mix(13,-31-7*gaze,openness), wing=mix(7,-8-4*gaze,openness)
  let d='M-27 4 Q-9 '+apex+' 21 '+upper+' Q26 '+(upper+2)+' 24 8 Q21 16 10 18 Q-15 14 -27 4Z'
  if(openness>.045){
    let eye=shape(d,lg(2,-14,2,18,'#ac8f9c','#fff8df','#fffce7'))
    clip(eye)
    const notice=(1-night)*step(3.51,4.08,t)
    local(9+3.3*gaze+notice*2+.95*sin(8*t)*(1-gaze),3+3*down-12*gaze-7*notice+6*step(2.1,4.63,t)*night,.012,1,1+.11*gaze)
    ellipse(0,0,14.8,21,lg(2,-12,2,23,'#161532','#153044','#19878e','#9affdb'),0,'#281e36',1.8)
    ellipse(2,-1,6.4,13,'#10172d')
    shape('M-11 6 Q-4 17 10 11 Q2 24 -7 17Z','#72ede5b8')
    for(let k=0;k<8;k++){let a=.78+k*.215;seg(9*cos(a),15*sin(a),11.2*cos(a),18*sin(a),'#a1fdebb2',.85)}
    ellipse(-5,-10,4.5,5.6,'#fffff0',.43)
    ellipse(10,4,2.1,3.5,'#f8ffff')
    circle(-8,11,1.7,'#fff9db')
    add(.4+light*.34)
    for(let i=0;i<12;i++)circle(9*cos(i*2.38),6+6*sin(i*2.38),.42+.28*cos(t*7+i),'#98ecff')
    five(-6,-6,3.7,'#ffcf6f',t*.28)
    end()
    if(gaze>.03){add(gaze);spark(-.4,4,6,'#fffbcd',1.3,.18);glow(0,7,13,'#9deada75');end()}
    if(night && t>1.9) {
      let p=step(1.96,4.3,t)
      add(sin(p*PI))
      local(12-22*p,-6+13*p,-.49)
      seg(0,0,16,0,lg(0,0,16,0,'#fffcca','#a1f5ff00'),1.1)
      glow(0,0,8,'#8cfff4')
      spark(0,0,8,'#ffdd99',1.4,.4)
      end();end()
    }
    end()
    end()
  }
  const eyelid='M-32 0 Q-15 '+(apex-3)+' 18 '+(upper-4)+' Q24 '+(upper-4)+' 25 '+(upper+3)+' Q-4 '+(apex+3)+' -27 6 L-37 -1 L-24 1Z'
  shape(eyelid,'#281628','#291a31',1.1)
  shape('M-27 3 Q-35 1 -38 -6 Q-32 0 -25 -2 L-22 '+(wing*.56)+' Q-28 '+(wing-1)+' -30 '+(wing-6)+' L-20 '+(wing*.5)+' Q-24 '+(wing-1)+' -23 '+(wing-7)+' L-15 '+(wing*.64)+' L-23 3Z','#281628')
  if(openness>.35){line('M5 18 Q21 21 24 9','#974a52',1.22);line('M12 17 Q16 17 19 15','#fffee9',1.7);line('M-13 '+(upper-7)+' Q2 '+(upper-16)+' 18 '+(upper-9),'#b36264',1.11)}
  end()
  // Backlit indigo hair. Color breaks are painted per strand.
  let cap=shape('M-147 65 Q-165 -5 -151 -70 C-144 -116 -116 -153 -70 -171 Q-13 -202 54 -176 C104 -162 141 -134 152 -80 Q168 -49 163 -10 L155 -19 Q158 -7 174 9 Q140 -7 130 -47 L117 -83 Q102 -45 52 -13 Q73 -41 68 -58 Q56 -28 29 -9 L-4 14 Q-15 44 -57 75 Q-36 70 -25 58 Q-54 108 -101 117 Q-85 109 -79 94 Q-114 119 -139 117 Q-118 94 -119 67Z',lg(-63,-179,8,121,'#564472','#23204c','#111532','#17132d'),hair,2)
  clip(cap)
  shape('M-181 -111 Q-101 -146 -31 -112 Q34 -148 102 -120 L79 -92 Q138 -109 174 -78 L163 -33 Q123 -68 83 -68 L93 -79 Q51 -62 30 -69 Q-29 -45 -88 -49 L-76 -57 Q-124 -45 -164 -39Z',lg(-7,-140,4,-34,'#8674b4bd','#5961987d','#443b6800'))
  shape('M-144 -66 Q-89 -97 -46 -89 L-56 -84 L-22 -87 L-38 -78 L-6 -82 Q-61 -61 -92 -68 L-78 -72Z','#99a4df45')
  shape('M-142 -98 Q-68 -218 77 -158 Q55 -163 41 -155 Q-42 -180 -142 -98','#9584cc74')
  shape('M-27 -134 Q27 -151 84 -119 L54 -126 L55 -121 L14 -129 L20 -133Z','#d2baf45c')
  shape('M-157 14 Q-94 -49 -60 -39 L-101 -19 Q-32 -49 33 -50 Q-58 -14 -87 34 L-37 14 L-87 89 L-77 39 Q-104 55 -124 88 L-117 61 L-161 127Z','#0a122b99')
  shape('M-144 -69 Q-158 47 -106 107 Q-120 98 -125 85 L-139 146 L-166 58Z','#ffac9846')
  for(let j=0;j<9;j++)line('M'+(-146+j*15)+' '+(-46-j*9)+'q23 -26 67 -31',j%3?'#28254771':'#b9abdc67',.9)
  end()
  line('M-137 -99Q-111 -159 -39 -179Q39 -196 92 -152M97 -150Q135 -127 149 -91L157 -67','#ffb999',2.9)
  line('M-142 -65Q-124 -139 -64 -157M-37 -164Q10 -186 71 -148','#e3bce7ac',1.2)
  local(42,-137,.037*gust)
  line('M-10 4 C4 -65 78 -76 110 -38 Q90 -72 40 -60 Q11 -55 -8 -2','#171431',2)
  line('M2 -5 Q39 -79 112 -36','#ffc2ab',1.2)
  end()
  local(-110,-60,.043*gust)
  line('M8 -45 Q-85 -6 -59 105 M-8 -32 Q-86 20 -63 117','#1e1c42',1.8)
  line('M-45 -13 Q-81 49 -54 78','#948fc6',1.18)
  end()
  local(-96,20,.077*gust)
  shape('M-47 -28 Q-55 34 -36 66 Q-32 78 -58 105 Q-26 99 -11 67 Q-16 94 -33 116 Q-2 96 2 64 L-11 10Z',lg(-48,0,2,84,'#1b1b3b00','#1c1a3c','#141335'))
  line('M-48 -19 Q-62 11 -40 69 Q-45 90 -62 101 M-26 70Q-30 112 -61 116 M-10 66Q-5 94 -19 108','#111128',1.28)
  line('M-46 -22 Q-53 21 -38 55 M-42 69 Q-46 87 -60 100','#8e7ab676',1.33)
  end()
  // Ear sits over hair and contains three planes of reflected skin tone.
  shape('M10 -9 Q-8 -32 -22 -15 Q-32 6 -7 35 Q7 47 19 31 L23 23',lg(-17,0,19,25,'#fcae90','#fcd0a3','#e88772'),rose,1.4)
  shape('M0 20 Q-19 11 -16 -6 Q-12 -20 -3 -5 L5 2 Q-8 -4 -7 3 Q4 9 0 20','#c87273')
  line('M-16 -3 Q-11 -13 -7 -6 M-8 11 Q-13 19 -3 24 M-13 30 Q-5 41 6 39','#ffe3b1',1.55)
  // Side strands and bangs rotate in the wind about the root.
  local(23,-94,.044*gust)
  shape('M-7 -18 Q-67 13 -82 91 Q-71 68 -44 40 Q-71 82 -42 119 Q-53 85 -21 70 Q-33 106 -1 132 Q-15 96 1 79 Q-2 124 37 151 Q14 119 26 81 Q45 45 39 29Z',lg(-5,-35,2,145,'#39305ce6','#22204b','#161635'),null)
  line('M15 39 Q-18 91 21 141M-15 49Q-65 106 -16 135M30 76 Q23 128 58 163',hair,1.7)
  shape('M2 16 Q-41 38 -57 73 L-29 47 L-35 57 Q3 42 2 16','#60558772')
  end()
  local(64,-147,.038*gust)
  shape('M-26 18 C20 -2 72 44 75 96 Q55 73 53 60 Q69 105 49 127 Q53 99 37 77 Q39 111 11 133 Q18 116 15 91 Q1 140 -28 144 Q-8 119 -11 82 Q-5 40 -26 18',lg(3,12,40,135,'#45355c','#282044','#18152f'))
  line('M-25 134 Q14 110 5 56 M21 80 Q17 132 -21 149 M26 120 Q52 80 24 43 M49 125 Q73 87 35 42','#16132f',1.55)
  line('M-6 135 Q7 123 12 109 M57 115 Q62 97 55 77 M74 100 Q69 45 31 31','#df8b88',1.35)
  shape('M-3 49 L27 46 L22 50 L51 54 L48 60 L25 55 L32 60 L5 58Z','#9574a679')
  end()
  local(90,-145,.025*gust)
  line('M28 22Q101 70 75 153 M37 44 Q98 89 76 114','#251837',1.6)
  line('M50 44 Q95 87 83 136','#ffc097',1.33)
  end()
  // Twin hairpins are the continuity anchor.
  for(let j=0;j<2;j++){
    local(-13-j*5,-47+j*12,-.56+.16*j)
    seg(-25,2,23,2,'#161329',8)
    seg(-24,0,23,0,'#e28466',6)
    seg(-23,-1,22,-1,'#ffd688',3)
    seg(-22,-2,-13,-2,'#fff9df',1.7)
    end()
  }
  five(7,-58,9.8,'#763352',.33)
  five(7,-59,8.7,'#ffad54',.33)
  five(6,-60,5,'#ffefaf',.33)
  const glint=bell(t,scene===1?2.61:3.39,.15)
  if(glint>.002){add(glint);glow(3,-58,18,'#ffe691ad');spark(3,-58,15,'#fff6c4',1.7,.2);end()}
  add(.3+.45*light)
  glow(121,-88,123,night?'#73b8ff70':'#ffc0808a')
  glow(-42,-127,115,night?'#6f88de64':'#714aca45')
  end()
}
function saw(i){return (i%3)-1}

// student.cjs · 校服、手臂、笔尖轨迹与肩颈运动
const shadeBlue='#324270',pure='#f6e5dc'
function shirt(rise,light,cosmic,x,y){
  const boom=cosmic?1:.3
  const sway=wind(3)*boom
  const cotton=lg(-60,-31,62,184,'#c4bfd7','#a59bc2','#524e80')
  const bright=lg(-40,-8,143,153,'#ffd9c9','#e5dbdf','#7f81b2')
  const shadow=lg(105,113,-104,44,'#5c5280','#28264d','#22204a')
  const trim=lg(86,42,-124,-66,'#57578a','#242453','#141932')
  const rim=cosmic?'#a8f4ff':'#ffd8bc'
  // Far sleeve at the other shoulder.
  shape('M41 -30 Q93 -41 118 6 L158 77 Q158 120 97 136 L15 110Z',cotton,ink,2)
  shape('M58 -23 Q106 -13 117 7 L151 66 L126 43 L119 53 L94 41Z',bright)
  line('M69 -27Q108 -24 118 6L154 70',rim,2.25)
  // Torso.
  shape('M-70 -47 Q-153 -61 -170 17 L-199 133 Q-223 228 -201 311 L-208 438 L147 426 L111 310 Q94 261 114 225 Q141 169 132 136 Q142 121 125 75 Q105 31 76 -17Z',shadow,ink,2)
  shape('M-65 -38 Q-138 -66 -165 12 L-164 50 L-142 20 Q-154 102 -185 173 Q-140 139 -114 94 L-132 178 Q-104 159 -88 127 L-93 198 L-60 143 L-10 84 L91 79 L66 -24Z',cotton)
  shape('M23 -5 Q105 12 129 94 Q116 84 99 78 Q135 132 99 160 Q94 202 51 208 L17 150Z',bright)
  shape('M105 132 L77 195 Q105 169 110 141 L104 195 Q77 228 68 227 L14 182Z','#7776a2')
  line('M116 211 L82 247 M120 170 Q117 192 104 199 M-136 19 Q-155 90 -168 104 M-95 21Q-134 77 -128 104','#483a68',1.5)
  // Warm neck with cast shadows under the ear.
  let dx=x,dy=y
  x=106-70*rise;y=-153-13*rise
  let nx=x+45+25*rise
  shape('M'+(x-45)+' '+(y-17)+' Q34 -66 -33 -38 L29 31 L87 54 Q61 -8 '+nx+' '+(y+29)+' L'+(x+39)+' '+y+'Z',lg(55,-92,98,1,'#944363','#df8076','#ffc89d'),rose,2)
  shape('M'+(x-19)+' '+(y+19)+' L'+(x+43)+' '+(y+38)+' Q86 -56 54 -8 Q45 -35 24 -13 Q49 -69 '+(x-19)+' '+(y+19)+'Z','#ad506469')
  line('M87 54 Q61 -8 '+nx+' '+(y+29),rim,2.5)
  // Sailor collar, piping wrapping over the rear shoulder.
  local(-25,-39,-.046*sway)
  shape('M52 -13 Q-71 -81 -147 25 Q-175 53 -205 43 Q-161 78 -113 49 Q-66 39 -14 91 L69 127 Q39 95 33 56Z',trim,ink,2)
  shape('M30 -9 Q-54 -68 -138 28 Q-154 49 -192 49 Q-145 62 -105 34 Q-58 24 -17 62Z','#41497a')
  line('M40 0 Q-66 -62 -137 31 Q-158 53 -182 51',pure,3)
  line('M37 6 Q-48 -48 -125 30 Q-137 43 -156 47',pure,1.55)
  end()
  shape('M11 -61 Q-28 -62 -77 -23 Q-26 -25 -1 12 L69 89 L92 69 Q61 26 46 -10 Q36 -37 59 -66 L36 -78Z',trim,ink,2)
  line('M-57 -33 Q-13 -29 21 8 L76 73 M-49 -41 Q-4 -34 24 -1 L75 59',pure,2)
  line('M41 -13Q18 -41 35 -73','#9b96bd',1.6)
  shape('M78 24 L86 58 L103 53 L93 31 L81 -18 Q72 -27 78 -63 Q63 -20 78 24','#252850',ink,1.55)
  line('M78 -33Q72 -4 96 42',pure,2.2)
  // Orange neckerchief.
  local(96,71,.13*sway)
  shape('M0 3 Q15 27 56 16 Q41 32 69 64 L26 54 L-1 16 L-19 75 Q-37 90 -66 94 Q-23 38 -18 3Z','#bd5062',ink,1.75)
  shape('M4 15 L27 46 L55 56 L39 37 L49 42 L40 26 L35 13Z','#fc8c64')
  shape('M-12 4 Q-16 20 -44 33 L-33 -13 Q-26 -32 -11 -22 L4 -6 L21 -25 Q38 -32 41 -11 L50 20 Q23 5 7 15Z',lg(-7,-27,5,28,'#ffca86','#ec705f','#932d58'),ink,1.5)
  shape('M-33 -15 L-6 -8 L-7 4 L-24 15 L-14 1 L-32 -7Z M9 -5 Q27 -17 32 -12 L23 -4 L35 2 L11 4Z','#af4253')
  shape('M-12 -9 L4 -12 L14 6 L2 17 L-10 14Z','#f7825a','#883756',1.55)
  line('M-8 -7L4 -9 L10 1 M31 -25 Q42 -18 44 -4','#ffe8b6',2.35)
  end()
  // Near sleeve, with articulated folds at the elbow.
  if(!cosmic){local(-dx,-dy);writing();end()}
  else {
    // Her hand opens underneath the rising star before the camera tilts away.
    local(35,157,.16*rise)
    shape('M-42 7 Q-37 62 -11 128 Q6 154 62 141 L242 56 L223 15 Q142 55 75 52 L31 -37Z',lg(105,38,128,113,'#ffcfaa','#e28a85','#8a506e'),rose,1.6)
    shape('M-21 48 Q18 116 56 113 L208 63 L49 144 Q4 153 -7 129Z','#89577b6f')
    line('M72 54Q157 52 221 16','#a7f4fe',2)
    local(223,24,-.15*rise)
    shape('M-33 2 Q-2 -8 6 -24 L32 -61 Q42 -65 40 -52 L29 -27 Q47 -22 63 -29 L109 -56 Q121 -58 116 -49 L86 -23 L126 -43 Q135 -43 134 -36 Q114 -16 98 -8 L119 -14 Q130 -13 124 -6 L96 10 L107 9 Q112 12 108 16 L70 32 Q35 29 16 35 L-21 52',lg(20,-40,38,34,'#fff1c0','#ffc69c','#d8757e'),rose,1.75)
    line('M7 -24L33 -60 Q37 -63 39 -59 M35 -26Q55 -25 64 -30L108 -55 M89 -24L126 -43','#c5fcff',2.22)
    line('M37 -8 Q54 2 49 19 M50 -17L69 -12L86 -23 M65 -1Q79 3 98 -8 M73 13L96 10','#ae5661',1.45)
    line('M-15 0 Q-20 24 -2 41 M-22 2 Q-26 24 -9 44','#ab4252',4)
    circle(-18,19,6,'#ffc760');circle(-18,19,4,'#227b8e')
    end();end()
  }
  let sleeve=shape('M-73 -9 Q-33 -46 8 -4 Q41 28 55 64 L83 89 L86 110 Q105 122 108 133 Q75 202 -13 210 Q-30 211 -32 192 Q-42 190 -46 174 L-91 99 Q-126 38 -73 -9Z',lg(54,33,-54,126,'#ffe9d8','#bebaD3','#7872a1','#323061'),ink,2)
  clip(sleeve)
  shape('M-120 26 Q-67 123 25 116 L9 104 Q41 117 80 91 Q36 152 -55 155 L-29 169 L17 147 L104 215 L-85 235Z','#403967c8')
  shape('M-80 -7 Q-21 16 11 66 L2 38 Q19 42 54 90 L58 95 L80 110 L88 62 L41 -30Z',bright)
  shape('M-56 19 Q-31 66 -17 79 L-16 58 Q-5 77 5 78 L-3 80 L13 99Z','#777caaba')
  line('M-43 162 Q-18 139 31 127 M-48 141Q29 128 44 118 M-48 -17Q-1 -25 32 35','#454475',1.46)
  end()
  shape('M-29 185 Q36 175 91 115 L111 139 Q79 204 -9 215Z',trim,ink,2.15)
  line('M-21 192 Q43 180 97 125 M-17 199 Q46 188 100 132',pure,2.25)
  line('M-48 -22Q-12 -30 11 -3Q50 35 55 64L82 89',rim,2.35)
  add(.15+light*.38);glow(118,74,146,cosmic?'#98dcff74':'#ffc18c7a');end()
}
function farArm(){
  // Resting hand at the far edge of the spread.
  shape('M401 426 Q435 425 473 427 Q504 441 563 473 Q672 470 747 485 Q781 481 807 490 L834 499 Q845 503 840 506 L822 504 L849 510 Q858 514 854 519 Q850 522 840 519 L816 514 L834 523 Q846 529 841 533 Q836 536 824 530 L794 518 L806 529 Q816 541 809 543 Q800 542 788 532 L771 521 Q760 516 751 519 L730 528 Q717 532 716 525 L722 518 L703 513 L577 530 Q529 542 471 516 L423 510Z',lg(688,477,680,531,'#ffe5b9','#f3ac87','#a9576c'),rose,1.65)
  shape('M716 506 Q741 508 770 512 Q795 502 817 513 Q801 513 796 518 L804 531 L784 517 Q754 507 728 518 L719 525Z','#c2616d65')
  line('M765 495 Q791 495 822 504 M768 500 L797 505 L817 514 M754 505 Q775 504 794 518 M718 512 Q744 500 755 503 M808 533L799 531 M835 526L827 523 M848 513 L839 511','#b36266',1.16)
  line('M486 433Q517 453 563 473 Q665 471 747 485Q780 481 807 490L829 497','#ffdab7',2.65)
}
// Coordinates shared by the graphite stroke and the thumb-index grip.
function nib(time){
  if(time<2.7){
    const n=time/1.35,j=floor(n),u=n-j,d=u<.82?u/.82:step(1,.82,u)
    const lift=step(.815,.924,u)*step(1,.924,u)
    const stroke=d*TAU*13+1.23*j
    const x=581+124*d+2.05*cos(stroke)+1.36*sin(stroke*2.17)
    const y=543+18*j-d*9+(2.7+1.53*sin(stroke*.26))*sin(stroke)+1.64*sin(stroke*2.37)
    return [x,y+18*step(.82,1,u)-lift*25,lift]
  }
  let p=clamp((time-2.9)/.95)*5,i=min(4,floor(p)),u=p-i
  let a=i*TAU*.4-PI/2,b=a+TAU*.4
  const s=step(2.7,2.9,time),raise=step(3.87,4.62,time)
  return [mix(583,686+19*mix(cos(a),cos(b),u),s)+18*raise,
    mix(579,590+17*mix(sin(a),sin(b),u),s)-sin(s*PI)*21-37*raise,raise+sin(s*PI)]
}
function writing(){
  const [px,py,up]=nib(t)
  const angle=.03*sin(41*t)+.049*cos(11*t)+.038*wind(2)+up*.172
  // Moving contact shadow and forearm.
  glow(px-96,py+4+up*21,146,'#48254ec4',.16)
  glow(px-8,py+3+up*26,24,'#45224d9f',.14)
  glow(430,604,218,'#322149bb',.15)
  shape('M289 542 Q276 596 312 613 Q348 639 406 622 Q'+(px-142)+' '+(py+6)+' '+(px-87)+' '+(py+4)+' q47 4 55 -9 l-11 -43 l-21 -28 q-15 12 -29 19 Q'+(px-129)+' '+(py-47)+' 428 545 Q400 540 387 475Z',lg(391,513,412,627,'#ffcd99','#f59779','#c66a68','#704063'),rose,2)
  shape('M291 551 Q334 606 415 595 L'+(px-182)+' '+(py+10)+' Q385 651 333 622 Q286 608 291 551','#9848647e')
  line('M430 545Q'+(px-147)+' '+(py-39)+' '+(px-85)+' '+(py-53),'#ffdfbd',2.7)
  // Pen contacts the paper and rolls subtly as the fingers flex.
  local(px,py,angle*.38)
  shape('M-105 -23 Q-69 -35 -60 -46 L-41 -63 L-19 -61 L-15 -34 L-39 -32 L-36 -13 L-38 -2 L-52 6 Q-66 10 -88 6 Q-103 1 -105 -23','#cf6b69')
  shape('M-63 -26 Q-54 -41 -31 -39 L-21 -34 Q-14 -24 -20 -18 Q-33 -12 -38 -26 L-48 -12Z','#ed8a71',rose,1.3)
  shape('M-62 -9 Q-45 -23 -39 -17 L-32 -11 Q-30 1 -42 3 L-71 1','#ef8a76',rose,1.3)
  line('M-89 -46 Q-83 -51 -81 -59 M-70 -71 L-63 -74 M-72 -66 L-68 -68 M-52 -8Q-43 -6 -43 -3','#be665e',1.1)
  end()
  local(px,py,-.48+angle)
  shape('M-5 -20 L0 0 L5 -20Z','#f1cd89','#282642',1)
  shape('M-1 -6 L0 1 L2 -6Z','#151837')
  rect(-5,-160,10,141,lg(-6,0,6,0,'#152343','#298791','#164a73','#122344'))
  seg(4,-160,4,-22,'#b6ebe8',1)
  rect(-5,-154,10,13,'#ffb675')
  rect(-5,-146,10,3,'#aa5b4a')
  rect(-5,-166,10,12,'#2c3053')
  seg(-3,-165,4,-165,'#c7e2ff',1.3)
  rect(-5,-37,10,16,'#f39464')
  rect(-5,-24,10,3,'#feda98')
  seg(-4,-132,-4,-73,'#b2eeea',1.25)
  for(let j=0;j<6;j++)seg(-4,-42-j*2.8,4,-42-j*2.8,'#7cbdc3',.8)
  five(0,-125,4.7,'#ffecae')
  end()
  local(px,py,angle*.38)
  shape('M-78 -66 Q-56 -89 -43 -83 L-18 -70 Q-6 -63 -6 -48 Q-5 -41 -11 -39 Q-16 -36 -22 -47 L-29 -58 L-50 -62 L-63 -54',lg(-35,-85,-48,-40,'#ffe0ae','#fdac82','#dc6e68'),rose,1.6)
  line('M-69 -75Q-58 -86 -45 -82L-19 -68L-13 -63','#ffe7bd',2)
  shape('M-113 -33Q-83 -39 -60 -52 L-38 -63 Q-26 -68 -23 -57 Q-27 -44 -40 -40 L-56 -24 Q-73 -7 -95 -15','#ffa17e',rose,1.6)
  shape('M-40 -49Q-43 -55 -42 -58 Q-30 -65 -26 -59 L-27 -54 Q-35 -46 -40 -49','#ffd4aa','#dc8070',.9)
  line('M-78 -28 Q-63 -30 -57 -40 M-100 -21Q-82 -10 -65 -23 M-53 -52L-46 -48','#b96766',1.3)
  line('M-91 -39Q-79 -39 -67 -48 L-44 -58','#ffddae',1.5)
  line('M-47 -81 Q-60 -86 -70 -76 M-17 -62 Q-14 -56 -15 -52 M-48 -55 Q-44 -52 -45 -49','#ffdfb8',1.32)
  line('M-50 -12Q-44 -17 -37 -10 M-82 -8 Q-79 -5 -67 -4 M-84 -47L-76 -56 M-41 -65 L-38 -74','#b867648f',1)
  shape('M-50 -72 Q-55 -77 -62 -74 L-58 -79 Q-47 -82 -41 -74Z','#ffe3bb')
  ellipse(-34,-56,3.3,1.17,'#fff3d5',-.47)
  ellipse(-76,-28,8.6,2.6,'#fcc99c95',-.45)
  // A woven cord on the wrist moves with the pen.
  line('M-131 -36 Q-136 -8 -113 6 M-137 -35 Q-141 -8 -120 8','#623349',4.6)
  line('M-131 -36 Q-136 -8 -113 6 M-137 -35 Q-141 -8 -120 8','#ed7b51',2.35)
  circle(-133,-17,7,'#71344b');circle(-133,-17,5.8,'#f9bb6e')
  circle(-133,-17,3.8,'#156b80');circle(-134,-18,1.7,'#fff6e8')
  end()
}
function drawStudent(lift,light,sky=false){
  const breath=sin(3.4*t)+.3*sin(8*t)
  const x=317+(sky?-6:0)+4*breath, y=372+2.7*breath
  if(!sky){farArm()}
  local(x,y)
  if(sky){
    shape('M-20 176L-7 409L95 418L90 115Z','#ac5b71',rose,2)
  }
  shirt(lift,light,sky,x,y)
  const angle=sky?.257-.86*lift+.024*wind(2):.44+.022*wind(2)+.028*sin(3*t)-.19*step(3.74,4.83,t)
  local(106-70*lift,-153-13*lift+(sky?4:1)*sin(3*t),angle)
  head(lift,light,sky?1:0)
  end();end()
}

// class.cjs · 烟花夜、夜景、教室和练习册
// The city is layered behind glass. All coordinates use an overscan margin.
const festival=[
  [852,151,-.77,175,'#ff9367','#ffe8a2'],
  [1137,226,-.38,95,'#70e7fc','#befff6'],
  [697,253,.67,116,'#e281ef','#ffcced'],
  [1002,138,1.15,198,'#ff9f6b','#ffefb2'],
  [1238,199,1.98,100,'#ff71a4','#ffdec9'],
  [838,173,2.43,189,'#44dfe5','#b6fff4'],
  [724,245,3.28,83,'#ffc57e','#fff9bc'],
  [1070,209,3.74,120,'#e379da','#fff3db'],
  [921,170,3.94,205,'#ff8e3b','#ffdf7b']]
function fireworks(){
  let light=0
  for(let [x,y,start,r,c,bright] of festival){
    let dt=t-start
    if(dt<-.66||dt>2.37)continue
    light+=bell(dt,.22,.28)
    let random=rand(round(x*10))
    if(dt<0){
      let h=-dt*430
      add(.63);glow(x,y+h,18,bright);end()
      for(let i=0;i<27;i++){
        alpha((1-i/27)**2)
        circle(x+random()*3,y+h+i*3.2,random()*1.9,bright);end()
      }
      continue
    }
    let power=1-exp(-3.1*dt),fade=step(2.16,.81,dt)
    add(fade*.39)
    glow(x,y+7,65+power*r*1.07,c+'80')
    glow(x,y,62*exp(-dt*8)+1,bright)
    end()
    add(fade*.95)
    let count=r>130?177:96
    for(let i=0;i<count;i++){
      let a=TAU*(i+.4*random())/count,depth=random()*2-1
      let length=r*(.90+.1*random())*sqrt(1-depth*depth)
      if(start===3.94&&i%4!==0)length=r*(.63+.19*cos(5*a+PI/2)+.18*random())
      if(i%5===0)length*=.68
      let dx=cos(a)*length,dy=sin(a)*length,fall=16*(1+random())
      let col=i%6===0?'#ffffff':(i%5===0?bright:c)
      let age=max(0,dt-.09*random()),t0=max(0,age-.2-random()*.25)
      let px=x+dx*(1-exp(-age*2.81)),py=y+dy*(1-exp(-age*2.81))+age*age*fall
      let ff=step(2.14-random()*.7,.63,age)*(.79+.21*cos(t*22+5*i))
      alpha(ff)
      circle(px,py,.95+1.325*random(),bright)
      circle(px,py,3.4,col+'49')
      let l0=1-exp(-2.81*t0),x0=x+dx*l0,y0=y+dy*l0+t0*t0*fall
      let tm=(age+t0)/2,fm=1-exp(-2.81*tm),xm=x+dx*fm,ym=y+dy*fm+tm*tm*fall
      seg(x0,y0,xm,ym,col+'7c',.69)
      seg(xm,ym,px,py,col,1.13)
      for(let k=1;k<=6;k++){
        let tt=max(0,t0-random()*.38),f=1-exp(-tt*2.81)
        circle(x+f*dx+random()*3, y+f*dy+tt*tt*fall+random()*3,.25+random()*.85,col+'a0')
      }
      end()
    }
    end()
    if(dt<.32){
      add(step(.31,0,dt))
      spark(x,y,r*2,c,.05)
      glow(x,y,r*1.4,c+'98')
      glow(x,y,r*.33,bright)
      end()
    }
  }
  return clamp(light)
}
function town(){
  const random=rand(7281)
  rect(0,0,1500,580,lg(0,0,0,459,'#080f33','#12466c','#397e93','#ec8d85'))
  for(let i=0;i<830;i++)circle(random()*1480,random()*370,.25+random()*.77,i%2?'#f2deffa3':'#b6dbff8e')
  // Distant hill silhouettes and streaks of evening cloud.
  for(let i=0;i<53;i++){
    let y=99+random()*296
    local(random()*1520,y,-.085)
    shape('M-150 0 Q-79 1 -67 -6 Q-54 -5 -40 -5 Q-30 -11 -6 -9 L42 -3 L102 -3 L145 0 Q-4 4 -150 0',i%4?'#f6a1b016':'#c3d3ff18')
    end()
  }
  shape('M0 379 L305 338 L396 360 L594 289 L847 357 L957 341 L1165 300 L1311 335 L1520 340 V551 H0Z','#2a2664a8')
  for(let j=0;j<3;j++){
    let x=-16
    while(x<1510){
      let w=15+random()*58,h=random()*(113-16*j)
      let y=405+j*17-h,sh=w*.24,k=['#564883','#333575','#212856'][j]
      rect(x,y,w,212,k)
      rect(x+w-sh,y,sh,212,'#13184668')
      if(random()<.51)rect(x+6,y-7,w*.3,7,k)
      if(random()<.22){
        seg(x+w*.42,y,x+w*.42,y-25,'#514572',1.28)
        circle(x+w*.42,y-25,1.36,'#ff9667')
      }
      for(let row=0;row<16;row++){
        for(let u=x+2;u<x+w-6;u+=7.7) {
          let col=['#ffcb85','#ffe7a1','#88f0eb','#9184cb','#5361a8'][floor(random()*5)]
          if(random()<.43)rect(u,y+row*7+5,4.6,2.3,col)
        }
      }
      x+=w+random()*3
    }
  }
  // Ferris wheel.
  local(986,348,0,.83)
  for(let k=0;k<36;k++){
    let a=k*TAU/36, x=104*cos(a),y=104*sin(a)
    seg(0,0,x,y,'#ffb5af86',.92)
    circle(x,y,3.32,'#ffa16f')
    circle(x,y,1.43,'#fff7b9')
    if(k%2===0)glow(x,y,11,'#ff9db286')
  }
  ellipse(0,0,99,99,null,0,'#ffdda6b0',2.48)
  ellipse(0,0,87,87,null,0,'#ffb699b9',1.2)
  seg(-48,112,0,0,'#693967',5);seg(48,112,0,0,'#753a66',5)
  circle(0,0,6,'#ffe49d')
  end()
  for(let j=0;j<93;j++) {
    let x=random()*1480,y=350+random()*96
    glow(x,y,9+random()*21,j%3?'#ffac6698':'#7affff94')
    circle(x,y,1.4,'#fff8b7')
  }
  glow(908,425,750,'#ee8d6a49',.23)
}
function interior(light){
  // Windows, reflected fluorescent lights, curtain, timber sill.
  rect(-20,-90,1470,565,lg(290,0,1340,300,'#0c1938a4','#26367540','#95ceff17'))
  for(let x of [70,361,641,1168,1390]){
    rect(x,-130,23,678,'#101937')
    rect(x+16,-143,6,692,'#343358')
    rect(x+22,-140,2,655,'#755976')
    rect(x-5,-140,5,653,'#1a2041')
    rect(x-4,313,7,99,'#232647')
    rect(x-8,338,12,38,'#363654')
    rect(x+6,324,4,96,'#141a38')
    add(.25+.58*light)
    rect(x+22,-91,1,505,'#ffc891')
    end()
  }
  rect(-40,412,1470,84,'#22264a')
  rect(-40,417,1470,4,'#5c5884')
  rect(-40,425,1470,12,'#151c40')
  rect(-40,426,1470,3,'#af7892')
  rect(-40,443,1470,5,'#675378')
  rect(-40,450,1470,2,'#c18183')
  rect(-40,459,1470,84,lg(0,450,0,531,'#211f43','#37305c'))
  shape('M734 -4 L819 -4 L716 321 L678 336Z M842 -5 L866 -1 L730 346 L710 365Z','#b8e7ff0e')
  seg(749,45,992,26,'#d6e0ff17',7);seg(751,50,996,31,'#afbefb13',6)
  for(let j=0;j<2;j++){
    local(j?1376:10,-50,0,j?-1:1,1)
    const sway=wind(2)*10
    shape('M-80 -39 H174 Q106 187 116 318 Q119 378 '+(162+sway)+' 461 Q104 496 -43 516Z',lg(0,20,175,51,'#202344','#394171','#615989','#2b2b58','#726388'),hair,2)
    shape('M135 -12 Q69 185 96 365 L76 338 Q79 395 106 473 Q66 428 51 312 Q36 96 135 -12','#1b2448af')
    line('M168 0 Q70 298 '+(157+sway)+' 457 M124 410 Q115 387 110 367','#c2918e',1.8)
    line('M89 37 Q4 291 81 469 M123 24 Q41 207 87 399','#776694',2.4)
    end()
  }
  // Empty classroom furniture recedes in perspective.
  for(let [x,y,s] of [[-52,462,.9],[183,454,.86],[708,459,.81],[946,455,.8],[1228,467,.95]]){
    local(x,y,0,s)
    seg(-69,-22,-68,121,'#202442',8);seg(39,-26,43,121,'#161935',9)
    shape('M-90 -64 Q-89 -74 -75 -73 L49 -77 Q61 -77 62 -69 L63 -12 L-90 -6Z',lg(-9,-74,6,-15,'#5d4362','#302441'),'#20203b',3)
    line('M-87 -70L50 -75L59 -73','#ce8386',2.5)
    for(let v of [-72,40])circle(v,-57,2.5,'#e2978e')
    shape('M-84 -17 L128 -25 L169 1 L-58 9Z',lg(0,-29,0,10,'#b17e88','#5c445e'))
    shape('M-58 9 L169 1 L168 12 L-60 23Z','#242341','#141934',2)
    seg(-55,8,165,-1,'#f8a288',1.25)
    seg(124,19,127,110,'#171837',9)
    end()
  }
}
function notebook(){
  // Front desk and paper.
  let rng=rand(77)
  rect(-20,498,1450,260,lg(0,484,0,728,'#ba7480','#97505f','#623659','#261f42'))
  rect(-20,498,1450,3,'#f1a574')
  for(let i=0;i<197;i++){
    let u=rng()*1380,v=499+rng()*260
    seg(u,v,u+32+rng()*224,v+2,'#29193721',rng()*2.9)
  }
  shape('M363 545 Q498 496 733 511 Q836 481 996 507 L1172 635 Q846 651 778 687 Q608 667 397 708Z','#2a1c47aa')
  shape('M407 535 Q552 499 725 510 Q849 471 974 502 L1151 636 Q913 610 778 674 Q634 666 427 691Z','#806b85','#211c40',2.3)
  for(let n=0;n<4;n++)line('M437 '+(676+n*3)+' Q629 '+(651+n*3)+' 777 '+(660+n*3)+' Q897 '+(604+n*3)+' 1141 '+(618+n*3),'#bcb0bf',1.1)
  let right=shape('M726 510 Q831 468 973 493 L1147 620 Q932 591 777 660Z',lg(738,560,1082,498,'#a087a6','#ffe8bd','#ffe6c3','#ecab9b'),'#a96f7f',1.5)
  let left=shape('M414 527 Q550 493 726 510 L777 660 Q599 644 423 680Z',lg(540,549,779,544,'#eda686','#ffd2ac','#ffebc9','#b08291'),'#a96f7f',1.4)
  clip(left)
  for(let i=0;i<14;i++){
    let y=518+i*12
    line('M440 '+(y+10)+' Q562 '+(y-5)+' 780 '+y,'#bd858786',.9)
  }
  line('M715 507L764 664','#db707986',1.1)
  // Graphite marks advance with the nib.
  for(let i=1;i<=min(3.85,t)*240;i++){
    let [x,y,h]=nib(i/240), [x0,y0,h0]=nib((i-1)/240)
    if(h+h0<.05&&(i>650||i%87>13))seg(x0,y0,x,y,'#4a3955e3',1.55)
  }
  for(let j=0;j<2;j++){
    let x=547,y=546+j*18
    ellipse(x,y-7,8,6,null,-.18,'#525584',1)
    seg(x-2,y-9,x+1,y-4,'#525584')
    if(j)seg(x+1,y-4,x+5,y-11,'#525584')
  }
  end()
  clip(right)
  rng=rand(7031)
  local(809,512,-.063)
  ctx.transform(1,-.05,.79,.9,0,0)
  for(let j=0;j<13;j++){
    seg(-93,j*9,243,j*9,'#6c749545',.78)
    if(j===3||j===10)continue
    for(let k=-46;k<138;k+=5+rng()*8){
      if(k>9 && j>=2 && j<=10)continue
      const y=j*9-2
      rect(k,y,1+9*rng(),1.5,'#53395a8c')
      seg(k+5,y+1,k+9*rng(),y-7*rng(),'#6335498d',1.12)
      seg(k+4*rng(),y+2,k+5*rng(),y-4*rng(),'#63354987',.9)
    }
  }
  line('M24 77 H128 M77 91V19 M73 23L77 18L81 23 M121 74L128 77L121 80','#42395bba',1.26)
  line('M31 29 Q91 144 119 22 M31 29L119 22L66 82Z','#444579af',1.55)
  for(let i=0;i<11;i++){seg(31,29+i*4.7,31,31+i*4.7,'#79477a',.9);seg(119,22+i*5.2,119,24+i*5.2,'#79477a',.9)}
  for(let [x,y] of [[31,29],[119,22],[66,82]])circle(x,y,2,'#654368')
  end()
  end()
  line('M728 516 Q745 562 777 658','#a3626d',2)
  line('M735 511 Q754 566 780 653','#fff3cd',2)
  glow(804,528,114,'#952c4f91',.17)
}
function foreground(){
  // Stack of exercise books and a pencil case in the shallow foreground.
  for(let j=0;j<3;j++){
    local(1203-j*6,617-j*24,.076*(j-1))
    let hue=['#773759','#325167','#203259'][j]
    shape('M-122 -18 L103 -37 L165 4 L-69 30 L-122 4Z',hue,ink,1.65)
    shape('M-67 7 L165 -16 L165 3 L-67 26Z','#9b7983')
    for(let b=0;b<3;b++)seg(-67,12+b*4,165,-12+b*4,'#5c4863',.9)
    shape('M-122 -20 L93 -48 L164 -14 L-68 11Z',hue,ink,1.5)
    line('M-118 -21L93 -48L164 -14','#f0957a',1.7)
    end()
  }
  local(1048,656,-.07)
  shape('M-154 3 Q-149 -22 -119 -28 L42 -32 Q89 -38 113 -23 L140 5 Q136 33 106 38 L-115 43 Q-150 41 -154 3',lg(0,-26,0,40,'#494269','#192246','#101530'),ink,1.5)
  line('M-149 -6 Q-134 -23 -106 -19 L95 -21 L123 -10','#d3897d',2.4)
  line('M-137 -3Q-130 -14 -101 -11L102 -14','#9280a5',1.5)
  shape('M-124 -16L-162 -5L-163 4L-115 -10Z','#d5b58e')
  end()
  // Chair in the extreme foreground.
  shape('M-40 442 Q65 414 157 459 Q174 484 159 532 Q144 566 96 562 L-40 539Z',lg(0,454,0,547,'#754967','#33244a','#141533'),ink,4)
  line('M-11 439Q94 423 155 461','#da8f82',2.8)
  seg(103,536,83,764,'#111830',19)
  circle(121,494,7,'#19152f');circle(120,490,3.5,'#81556b')
}
function chime(x,y,s){
  local(x,y,0,s)
  const a=.13*wind(.8)
  seg(0,-230,0,-39,'#efbfa4',1.3)
  local(0,-39,.027*wind(0))
  shape('M-42 63 C-62 12 -11 -24 22 2 Q57 25 40 62 Q0 79 -42 63Z',lg(-47,8,49,62,'#98ffff73','#fff0ff0b','#61fbff6b'),'#defefeaf',1.6)
  ellipse(0,62,41,6.6,null,0,'#d9feffb6',2)
  line('M-36 40Q-34 10 -13 8 M38 27Q50 42 39 51','#d9fffaee',3.1)
  for(let i=0;i<7;i++)five(37*cos(i*2.2),34+sin(i*2.25)*15,4+i%3,'#ffde8d',i)
  local(0,6,a)
  seg(0,2,0,102,'#f9c98d',1.22)
  circle(0,52,6,'#ffa568');circle(-2,51,2.3,'#ffefae')
  local(0,102,.22*wind(-1))
  shape('M-15 0L15 0 Q8 59 24 111L-7 112 Q-21 63 -15 0',lg(-16,0,27,110,'#fff2ce','#ffaf78','#dd5167'),'#a35565',1.25)
  line('M-11 5Q-14 67 -3 105 M10 7Q5 51 18 104','#fff4cb',1.14)
  five(0,64,9,'#ffecd4',.13)
  end();end();end();end()
}
function classroom(){
  let p=step(0,5,t), pull=step(.12,2.37,t),finish=step(3.48,5,t)
  local(-9*p,-4*p,0,1+.028*p)
  ctx.drawImage(city,0,0)
  let lum=fireworks()
  end()
  local(-42*p,-26*p,0,1+.069*p)
  interior(lum)
  add(.34+.25*lum)
  glow(885,317,445,'#ffa6ca47',.7)
  glow(270,116,245,'#8bbdfe4b')
  end()
  end()
  chime(1194-51*p,-13+98*pull,.78+.2*pull)
  const zoom=2.04-1.10*pull+.102*finish
  local(640,301,.059-.095*pull+.041*finish,zoom)
  ctx.translate(-668+19*pull+17*finish,-487+145*pull+11*finish)
  notebook()
  drawStudent(0,lum)
  add(.19+.56*lum)
  glow(640,231,295,'#ffbb7d4f')
  glow(792,502,300,'#ffc78462',.43)
  end()
  end()
  local(-113*p,-59*p+92*(1-pull),0,1+.131*p)
  foreground()
  end()
  add(.33+.49*lum)
  glow(960,193,328,'#5cb3d64e')
  for(let i=0;i<10;i++)glow(1130-93*i,24+68*i,12+i*1.4,i%3?'#ffbd865e':'#b8fcfe50')
  end()
  let dust=rand(7331)
  add(.6)
  for(let i=0;i<131;i++){
    let u=dust()*1420,v=dust()*800
    alpha(.35+.4*sin(i+2*t))
    circle(u+38*sin(i+t*.9),v-12*t,dust()*2+.48,'#ffdeba')
    end()
  }
  for(let [x,y,start,r,c] of festival){
    let e=t-start
    if(e<0||e>1.7)continue
    alpha(step(1.65,0,e))
    glow(x,y,468,c+'37')
    glow(x,y,486,c+'24',.075)
    end()
  }
  end()
}

// cosmos.cjs · 星云、地球、流星和镜头推进
const tab=Float32Array.from({length:262144},rand(447))
function noise(x,y){
  let i=floor(x),j=floor(y),u=x-i,v=y-j
  i&=511;j&=511
  let a=(i+1)&511,b=((j+1)&511)*512
  j*=512
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  return mix(mix(tab[j+i],tab[j+a],u),mix(tab[b+i],tab[b+a],u),v)
}
function fBm(x,y,n=6){
  let value=0,amp=.53
  for(let j=0;j<n;j++){
    value+=amp*noise(x,y)
    let q=x
    x=.88*x+1.8*y+37
    y=.88*y-1.8*q+25
    amp*=.51
  }
  return value
}
function nebula(){
  // Warped octave noise with differently lit hot cores and cold dust lanes.
  const img=ctx.createImageData(1600,960),pix=img.data,r=rand(341)
  let k=0
  for(let y=0;y<960;y++) for(let x=0;x<1600;x++){
    const u=x/360,v=y/315
    let w=fBm(u,v,5),h=fBm(v+16,u-32,5)
    let xx=x+160*(w-.5),yy=y+226*(h-.5)
    let b=fBm(xx/220+92,yy/179+41,8)
    let l=fBm(xx/119-90,yy/108+209,6)
    let q=fBm(xx/340+20,yy/340+137,5)
    let distance=yy+.465*xx-812+62*cos(xx*.0062)-71*sin(xx*.0094+3*yy*.0009)
    let purple=exp(-(distance**2)/139000)*(.34+q*.6)
    let band=exp(-((distance+142*(b-.5))**2)/29000)
    let haze=exp(-((distance+32)**2)/12500)
    let fire=exp(-((distance+88*(l-.5)-12)**2)/2400)
    let blue=exp(-((distance+82*(q-.5)-78)**2)/11800)
    let clay=exp(-((distance+60*(q-.5)+7)**2)/1108)
    let density=pow(clamp((b-.16)*1.7),2)*(.49+l*.6)
    let grit=3*(r()-.5)
    let hot=pow(clamp((l-.22)*1.48),1.2)*(fire+clay*.33)*density
    let scale=(1-.28*Math.abs(x-886)/943)
    let dr=5+purple*44+q*8+band*97*density+hot*191+(haze*53+b*8)*l+grit
    let dg=9+purple*24+h*14+blue*93*b*(.5+q)+haze*21*density+hot*141+grit
    let db=28+purple*71+q*35+band*87*density+blue*96*b+haze*66*l+hot*58+grit
    let hole=exp(-((distance+60*(b-.5)+36*(l-.5)-34)**2)/1266)*pow(1-clamp(l+.08),1.25)
    dr*=1-hole*.95;dg*=1-hole*.75;db*=1-hole*.64
    pix[k++]=dr*scale;pix[k++]=dg*scale;pix[k++]=db*scale;pix[k++]=255
  }
  ctx.putImageData(img,0,0)
  add(.75)
  for(let j=0;j<13700;j++){
    let x=r()*1600,y=r()*960
    if(j>9120)y=828-x*.465+(r()+r()+r()-1.5)*179
    const radius=.12+pow(r(),5)*1.02
    let col=j%3?(j%5?'#c3edff':'#ffdfc4'):'#998eff'
    alpha(.09+r()*.87)
    circle(x,y,radius,col)
    if(radius>.94&&j%3===0)glow(x,y,radius*5,col+'83')
    end()
  }
  for(let j=0;j<83;j++){
    let x=r()*1600,y=r()*900
    glow(x,y,16*r()+6,j%3?'#b1ddff92':'#ffcc9898')
    spark(x,y,3+r()*9,'#fff8e6',1.25,.1)
    circle(x,y,.85+r(),'#fffaff')
  }
  glow(995,290,334,'#ac89f251')
  glow(1212,285,188,'#97edff3b')
  end()
}
function meteor(x,y,d,ang,size,c,opacity){
  if(opacity<=.003)return
  add(opacity)
  local(x,y,ang,size)
  let g=lg(0,0,d,0,'#fff9cd',c,c+'c0',c+'00')
  shape('M-3 0Q-1 -3 14 -2.5 L'+d+' -.4 L'+d+' .6 L14 2.5Q-1 3 -3 0',g)
  seg(0,0,d,0,lg(0,0,d,0,'#ffffff',c+'00'),2.6)
  seg(2,4,d*.58,8,lg(0,0,d*.58,0,'#fffceb81',c+'00'),1.18)
  seg(8,-7,d*.6,-15,lg(0,0,d*.6,0,c+'bd',c+'00'),1.37)
  glow(24,0,139,c+'db',.22)
  glow(0,0,85,c+'64')
  glow(0,0,21,'#fffcd5')
  spark(0,0,38,'#fffbee',1.5,-ang)
  seg(-134,0,134,0,lg(-134,0,134,0,'#ffffff00','#fffef9','#ffffff00'),1.07)
  spark(0,0,128,'#d6fcffcc',.07,-ang+.037)
  circle(0,0,4,'#ffffed')
  let rng=rand(223)
  for(let k=0;k<149;k++){
    let u=(rng()+t*.4)%1,z=(rng()-.5)*u*136+9*sin(34*u)
    alpha((1-u)**1.8);circle(d*u,z,rng()*2+.14,k%4?c:'#ffffff');end()
  }
  end()
  end()
}
function stars(p){
  local(-64-144*p,-156+38*p,0,1+.23*p)
  ctx.drawImage(space,0,0)
  end()
  let rng=rand(373)
  add()
  for(let i=0;i<664;i++){
    let x=747+(rng()*1560-730)*(1+p*.51),y=210+(rng()*930-300)*(1+p*.51),r=.2+pow(rng(),5)*1.64
    let twinkle=max(.05,.44+.55*sin((1+.5*rng())*3*t+i))
    alpha(twinkle)
    circle(x,y,r,'#e5feff')
    if(r>1.3){
      let c=i%4?'#96e8fe':'#ffbf81'
      glow(x,y,r*10,c+'a9')
      spark(x,y,3+4*r,'#ffeddb',1.5,.11)
    }
    end()
  }
  end()
}
function starTrails(){
  let rng=rand(121)
  for(let i=0;i<22;i++){
    let t0=(i*.232)-.3, u=clamp((t-t0)/(1.05+rng()*.9))
    let alpha=step(0,.23,u)*step(1,.48,u)
    let x=774+rng()*917-u*744,y=-120+rng()*359+u*437
    meteor(x,y,190+160*rng(),-.53,.13+.24*rng(),i%3?'#97eafe':'#ff9378',alpha*.96)
  }
}
let clouds
function makeClouds(){
  clouds=surface(1860,380,()=>{
    let c=ctx.createImageData(1860,380),p=c.data,i=0
    for(let y=0;y<380;y++)for(let x=0;x<1860;x++){
      let d=y+673-2570+sqrt(1836**2-(x-510)**2)
      if(d<5){i+=4;continue}
      let u=x/200,v=d/100+.104
      let a=fBm(u*2,v+67,4),b=fBm(u+a-.2,2*sqrt(v)-a*1.5,6)
      let h=fBm(4*u+3*b,7*sqrt(v)+a,5)
      let height=clamp(3.74*(h-.38))*clamp(2*(b-.16))
      p[i++]=148+61*h;p[i++]=171+64*h;p[i++]=226+29*h;p[i++]=255*height*exp(-d/99)*.76
    }
    ctx.putImageData(c,0,0)
    add(.72)
    let light=rand(613)
    for(let k=0;k<142;k++){
      let ax=light()*1690,dy=light()*light()*212+6
      let bright=light()
      let y0=2570-sqrt(1836**2-(ax-510)**2)+dy-673
      alpha(.45+bright*.45)
      glow(ax,y0,18+bright*21,'#df805883',.27)
      for(let j=0;j<36;j++){
        let x=ax+(light()-.5)*light()*128
        let z=dy+(light()-.5)*light()*dy*.53
        let y=2570-sqrt(1836**2-(x-510)**2)+z-673
        ellipse(x,y,.58+light()*1.23,.31+light()*.72,j%3?'#ffc086':'#ff8557')
      }
      end()
    }
    end()
  })
}
function distantLimb(p){
  // Thin arc of atmosphere, lit from below the horizon.
  local(40-176*p,100-136*p,-.24+.081*p)
  const atmosphere=rg(510,2570,1904,'#0a1532',[.923,'#142c5f'],[.952,'#224f95'],[.964,'#73d9ec'],[.965,'#fffde2'],[.967,'#92fcff'],[.97,'#519de7b1'],[.987,'#394bea1b'],'#3059ce00')
  rect(-300,645,2300,1200,atmosphere)
  if(!clouds)makeClouds()
  ctx.drawImage(clouds,0,673)
  add(.58)
  glow(554,732,312,'#dda6ff86',.27)
  glow(550,730,102,'#ffe1b9c5',.3)
  end()
  end()
}
let giant
function saturn(){
  const img=ctx.createImageData(600,600),data=img.data
  for(let i=0;i<360000;i++){
    const x=(i%600-300)/298,y=(floor(i/600)-300)/298,rad=x*x+y*y
    if(rad>=1) continue
    const z=sqrt(1-rad),a=x*.73-y*.74-z*.29
    const depth=clamp(a+.11),band=asinSafe(y)+.095*z+.19*fBm(1+x*3,2+y*3,4)
    const haze=noise(2+x*2,band*46)*.42+noise(13+x,band*16)*.31+noise(35,band*7)*.27
    const color=.25+.64*haze+.18*sin(band*26)
    const light=pow(depth,.64)*color
    const fringe=pow(1-z,2)*(.36+.64*step(-.45,.8,a))
    const ringShadow=bell(y+.127*z,.13,.043)*step(-.75,-.25,a)
    data[4*i]=23+light*350+fringe*269-ringShadow*9
    data[4*i+1]=22+light*183+fringe*255-ringShadow*8
    data[4*i+2]=63+light*120+fringe*184+color*19-ringShadow*15
    data[4*i+3]=255
  }
  ctx.putImageData(img,0,0)
}
function asinSafe(y){return Math.asin(clamp(y,-1,1))}
function rings(front){
  const rng=rand(168)
  for(let j=0;j<87;j++){
    const r=218+138*rng()
    if(r>272&&r<287)continue
    const a=front?0:PI
    const p=new Path2D()
    p.ellipse(0,0,r,r*.218,0,a,a+PI)
    alpha((front?.53:.31)*rng()*(r>349?.3:1))
    line(p,r>290?'#8bfcf7':'#ffb580',.69+1.31*rng())
    end()
  }
  const dust=rand(93)
  add(.7)
  for(let k=0;k<222;k++){
    const r=208+162*dust(),a=(dust()*TAU+.18*t)%TAU
    if((a<PI)!==front)continue
    circle(cos(a)*r,.218*sin(a)*r+2*sin(k),.25+1.07*dust(),k%3?'#ffe4be':'#9feeff')
  }
  end()
}
function ringWorld(p){
  if(!giant)giant=surface(600,600,saturn)
  local(965+140*p,209+89*p,-.30-p*.18,.82+p*.4)
  add(.43);glow(86,-68,263,'#ff9b98');end()
  rings(false)
  ctx.drawImage(giant,-160,-160,320,320)
  rings(true)
  add(.79)
  glow(148,-61,71,'#ffa66c')
  spark(148,-61,90,'#fff1cb',.32,.55)
  end();end()
}
function starPath(k){
  let q=step(.04,2.55,k)
  return [696+199*q-93*sin(PI*q),571-520*q-37*sin(PI*q)]
}
function wish(){
  const [x,y]=starPath(t), power=step(2.97,2.26,t)
  if(power<=0)return
  add(power)
  for(let i=0;i<76;i++){
    const [u,v]=starPath(t-.005*i)
    alpha(.73*(1-i/76))
    circle(u,v,3*(1-i/76),'#ffe5a4')
    circle(u+12*cos(24*i+t)*i/76,v+19*sin(i+t)*i/76,1.3,'#ffb470')
    end()
  }
  glow(x,y,96,'#ff9a4389')
  glow(x,y,22,'#fff5bc91')
  spark(x,y,61,'#fffaba',.24,.12)
  end()
  alpha(power)
  five(x,y,19,'#ffde81',t*2.83)
  five(x,y,12,'#fff9e7',t*2.83)
  end()
}
function cosmos(){
  let lift=step(.15,1.82,t)+.057*bell(t,1.66,.36)-.022*bell(t,2.14,.37)
  let p=step(.21,5.15,t)
  let boost=bell(t,3.34,.68)
  stars(p)
  distantLimb(p)
  ringWorld(p)
  starTrails()
  let phase=clamp((t-1.41)/3.56),x=1130-505*phase,y=-190+519*phase
  let pulse=step(0,.28,phase)*step(.98,.60,phase)
  meteor(x,y,671,-.793,.86+.24*p,'#6de7ff',pulse)
  meteor(x+196,y-30,353,-.505,.44,'#ff8d83',pulse*.96)
  meteor(x+307,y+108,620,-.494,.53,'#f6bd75',pulse*.64)
  // Track from waist-up into a close-up, keeping the eye on the left third.
  wish()
  let zoom=1.032-.21*step(0,1.55,t)+1.28*step(1.63,5.58,t)
  let anchorX=418-73*lift-p*34,anchorY=224+149*lift+71*p
  local(anchorX,anchorY,0,zoom)
  ctx.translate(-417+70*lift,-221+14*lift)
  drawStudent(lift,.37+.6*boost,true)
  end()
  add(step(.95,0,t))
  glow(708,533,372,'#ffd19278')
  end()
  let rng=rand(4001)
  add(.91)
  for(let i=0;i<186;i++){
    let z=.18+rng(), a=TAU*rng()
    let rad=((rng()+t*.065)%1)*901
    let x=750+rad*cos(a)-139*p,y=244+rad*sin(a)+66*p
    let vx=cos(a),vy=sin(a)
    alpha((.53+.43*sin(3*t+i))*step(0,100,rad))
    if(i%5===0){
      glow(x,y,z*11,'#ffd18875')
      circle(x,y,z*2.55,'#ffcc95')
    }else{
      seg(x,y,x+vx*z*5,y+vy*z*5,'#ffe3ba',1.55)
      circle(x,y,z*1.5,'#d7eeff')
    }
    end()
  }
  glow(x,y,485,'#8edcff'+round(pulse*95).toString(16).padStart(2,'0'),.83)
  glow(x,y,345,'#ffc985'+round(pulse*67).toString(16).padStart(2,'0'),.066)
  glow(524,538,310,'#ba84ec31',1.2)
  end()
}

// movie.cjs · 画面合成和逐帧渲染
let city,space,grit
const mode = process.argv[3]
scene = Number(process.argv[2])
const still = Number(process.argv[4])
if (![1, 2].includes(scene) || !['frame', 'check', 'video','preview'].includes(mode)
    || (mode === 'frame' && !(Number.isInteger(still) && still >= 0 && still < 120))) {
  console.error('Usage: node render.cjs <1|2> <check|frame 0..119|preview|video>')
  process.exit(2)
}
let W=1280,H=720
if(scene==1)city=surface(1500,580,town)
else space=surface(1600,960,nebula)
const scale=mode==='video'?1.5:1
let can=createCanvas(W*scale,H*scale)
ctx=can.getContext('2d')
style()
grit=surface(1280,720,()=>{
  const rng=rand(1071)
  let dat=ctx.createImageData(1280,720)
  for(let i=0;i<dat.data.length;i+=4){
    let n=90+rng()*130
    dat.data[i]=dat.data[i+1]=dat.data[i+2]=n;dat.data[i+3]=255
  }
  ctx.putImageData(dat,0,0)
})
function frameAt(k){
  t=k/FILM.fps;frame=k
  local(0,0,0,scale)
  rect(0,0,1280,720,'#121833')
  if(scene==1)classroom()
  else cosmos()
  rect(0,0,1280,720,rg(646,318,769,'#0a102500',[.55,'#0a102500'],'#060a267c'))
  rect(0,432,1280,288,lg(0,432,0,729,'#090d2300',[.64,'#10113229'],'#04091faa'))
  alpha(.075)
  ctx.globalCompositeOperation='overlay'
  ctx.drawImage(grit,0,0)
  end()
  end()
}

// CLI · 输出目录固定在本源码包内，避免覆盖上一级的成片。
const path = require('node:path')
const output = path.join(__dirname, 'output')
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const filename = 'shot_0' + scene + '.mp4'

async function encode() {
  const {pipeline} = require('node:stream/promises')
  const {once} = require('node:events')
  async function* frames() {
    for (let k = 0; k < FILM.frames; k++) {
      frameAt(k)
      yield Buffer.from(ctx.getImageData(0, 0, can.width, can.height).data.buffer)
      if ((k + 1) % FILM.fps === 0) console.log(filename, k + 1, '/', FILM.frames)
    }
  }
  const child = cp.spawn(ffmpeg, [
    '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s', can.width + 'x' + can.height, '-r', String(FILM.fps), '-i', 'pipe:0',
    '-vf', 'scale=1280:720:flags=lanczos,format=yuv420p', '-an',
    '-c:v', 'libx264', '-threads', '6', '-preset', 'fast', '-crf', '14',
    '-movflags', '+faststart', filename
  ], {cwd: output, stdio: ['pipe', 'inherit', 'inherit']})
  const [[code]] = await Promise.all([once(child, 'close'), pipeline(frames(), child.stdin)])
  if (code !== 0) throw Error('FFmpeg exited with code ' + code)
  if (scene === 1) {
    cp.execFileSync(ffmpeg, [
      '-loglevel', 'error', '-y', '-ss', '2.78', '-i', filename,
      '-frames:v', '1', 'reference.png'
    ], {cwd: output, stdio: 'inherit'})
  }
}

async function main() {
  console.log(SHOTS[scene].cue)
  if (mode !== 'check') fs.mkdirSync(output, {recursive: true})
  if (mode === 'video') return encode()
  if (mode === 'preview'){
    const board=createCanvas(1280,720),c=board.getContext('2d')
    c.imageSmoothingQuality='high'
    SHOTS[scene].keys.forEach((key,i)=>{
      frameAt(key)
      c.drawImage(can,i%2*640,floor(i/2)*360,640,360)
    })
    fs.writeFileSync(path.join(output,'preview_0'+scene+'.png'),board.toBuffer('image/png'))
    return
  }
  const k = mode === 'check' ? (scene === 1 ? 44 : 78) : still
  frameAt(k)
  const png = can.toBuffer('image/png')
  if (png.readUInt32BE(16) !== 1280 || png.readUInt32BE(20) !== 720)
    throw Error('Unexpected frame size')
  if (mode === 'frame')
    fs.writeFileSync(path.join(output, 'shot_0' + scene + '_frame_' + k + '.png'), png)
  console.log('Shot', scene, 'frame', k, '1280 x 720', png.length, 'bytes')
}
main().catch(err => {
  console.error(err.code === 'ENOENT' ? 'FFmpeg not found. Set FFMPEG or add ffmpeg to PATH.' : err.message)
  process.exitCode = 1
})
