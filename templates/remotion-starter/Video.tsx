import React from 'react';
import {AbsoluteFill, Composition, Easing, Sequence, interpolate, random, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio, Video} from '@remotion/media';
import story from './story.json';

type Bar = {label:string; value?:number; seconds?:number};
type Shot = {kind:string; title:string; seconds:number; caption?:string; bars?:Bar[]; src?:string;
  unit?:string; camera?:string; cue?:number[]; look?:number[]};
type Story = {title:string; titleColor:string; pricePerSecond?:number; shots:Shot[]; audio?:string; theme?:string;
  spec?:{width:number;height:number;fps:number;seconds?:number}; palette?:string[]};
const ink='#071125', paper='#fff4d9', blue='#9fe8fb', tones=['#ffbd78','#b1b4ff','#6af1df'];
const face='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const serif='"Songti SC","SimSun","Noto Serif CJK SC",serif';
const ease=Easing.bezier(.22,.75,.18,1);
const rise=(f:number,start=0,n=18)=>interpolate(f,[start,start+n],[0,1],
  {easing:ease,extrapolateLeft:'clamp',extrapolateRight:'clamp'});
// If the two 10-frame transitions would overlap, show the content immediately.
const reveal=(f:number,n:number,start:number,duration:number)=>n<20?1:rise(f,start,duration);
const fmt=(v:number)=>String(Math.round(v*100)/100);
const measure=(s:Shot,fps:number)=>Math.round(s.seconds*fps);
const frames=(p:Story)=>p.shots.reduce((v,s)=>v+measure(s,p.spec?.fps??24),0);
const spectrum=(p:Story)=>p.palette?.length?p.palette:tones;
const change=(s:Shot,n:number)=>s.cue?.[s.bars?.length??0]??Math.round(n*.54);
const points=Array.from({length:150},(_,i)=>[random('x'+i)*1280,random('y'+i)*720,random('r'+i)]);

// Fit the original design grid inside the frame. Footage stays full bleed.
function useLayout(){
  const {width,height}=useVideoConfig(), scale=Math.min(width/1280,height/720);
  return {width:1280,height:720,left:(width-1280)/2,top:(height-720)/2,
    transform:scale===1?undefined:'scale('+scale+')'};
}

function Stars(){
  const f=useCurrentFrame();
  return <AbsoluteFill style={{background:'radial-gradient(ellipse at 60% 106%, #3d4074, #192849 38%, #09132a 73%, #060e1b)'}}>
    <svg width="100%" height="100%" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMin meet">
      {points.map(([x,y,r],i)=><circle key={i} cx={(x+f*r*.05)%1280} cy={y} r={.42+r*1.1}
        fill={i%4?paper:blue} opacity={.28+.21*Math.sin(f*.041+i)}/>)}
      <g transform={'translate(950,34) rotate('+(-16+f*.012)+')'} fill="none" stroke={blue}>
        {[1,1.07,1.38].map((k,i)=><ellipse key={i} rx={k*378} ry={k*96} opacity=".16" strokeDasharray={i===1?'2 10':'none'}/>)}
        {Array.from({length:14},(_,i)=>{
          const angle=2.47-(f-i*2)*.004;
          return <circle key={i} cx={378*Math.cos(angle)} cy={96*Math.sin(angle)} r={6-i*.37}
            fill={i?blue:paper} opacity={i?.44-i*.03:1} stroke="none"/>;
        })}
      </g>
      <defs>
        <radialGradient id="limb" cx=".32" cy=".84" r=".86">
          <stop stopColor="#0a162c"/><stop offset=".72" stopColor="#303b64"/>
          <stop offset=".92" stopColor="#b897af"/><stop offset="1" stopColor="#ffd590"/>
        </radialGradient>
      </defs>
      <g transform={'translate('+(1112-f*.1)+' 82) rotate(-23)'}>
        <circle r="49" fill="url(#limb)" stroke="#ffe3b7" strokeWidth="1"/>
        {[76,83,102].map((r,i)=><path key={r} d={'M-'+r+' 0a'+r+' 14 0 0 0 '+(2*r)+' 0'}
          fill="none" stroke={paper} opacity={i===2?.34:.79} strokeWidth={i===1?4:1}/>)}
      </g>
    </svg>
  </AbsoluteFill>;
}

function Background({p}:{p:Story}){
  const f=useCurrentFrame(),colors=spectrum(p);
  if(p.theme==='orbit')return <Stars/>;
  if(p.theme==='plain')return <AbsoluteFill style={{background:ink}}/>;
  return <AbsoluteFill style={{background:'linear-gradient(116deg,#071423,#142d3e)'}}>
    <svg width="100%" height="100%" viewBox="0 0 1280 720" preserveAspectRatio="none" fill="none">
      {Array.from({length:9},(_,i)=><path key={i} stroke={colors[i%colors.length]} strokeOpacity=".17" strokeWidth={2}
        d={'M-65 '+(340+38*i)+' Q'+(990+f*.18)+' 820 '+(1090+i*25)+' -64'}/>)}
    </svg>
  </AbsoluteFill>;
}

function Caption({s,p,n}:{s:Shot;p:Story;n:number}){
  const layout=useLayout();
  const f=useCurrentFrame(), bars=s.bars, delta=(bars?.[0].seconds??0)-(bars?.[bars.length-1].seconds??0);
  const switchAt=change(s,n), compare=delta>0&&n>=144, after=compare&&f>=switchAt;
  const text=after?'少生成 '+fmt(delta)+' 秒，示例节省 ¥'+fmt(delta*(p.pricePerSecond??1))+'。':s.caption;
  const begin=after?switchAt:s.kind==='quote'?(s.cue?.[2]??6):s.kind==='clip'?(s.cue?.[0]??5):7;
  const end=s.kind==='clip'&&s.cue?.[1]!==undefined?Math.min(n,s.cue[1]+20):n;
  const a=n<20?1:rise(f,begin,11)*rise((compare&&!after?switchAt:end)-f-1,0,10);
  if(!text)return null;
  return <AbsoluteFill style={{...layout,top:'auto',height:164,transformOrigin:'center bottom',background:'linear-gradient(transparent,rgba(3,7,18,.84))',
    alignItems:'center',justifyContent:'center',paddingTop:20}}>
    <div style={{maxWidth:1130,opacity:a,color:'#fffefa',textShadow:'0 2px 4px #020511, 0 0 16px #040924',
      fontSize:40,lineHeight:1.23,letterSpacing:1,fontWeight:700,textAlign:'center',textWrap:'balance',
      transform:'translateY('+(1-a)*9+'px)'}}>{text}</div>
  </AbsoluteFill>;
}

function Chart({s,p,n}:{s:Shot;p:Story;n:number}){
  const f=useCurrentFrame(), rows=s.bars!, costs=rows[0].seconds!==undefined, colors=spectrum(p);
  const price=p.pricePerSecond??1, values=rows.map(b=>b.value??b.seconds!*price), max=Math.max(...values,1);
  const step=1080/rows.length, floor=480, width=Math.min(158,step*.5), last=rows.length-1;
  const delta=values[0]-values[last], hi=floor-228*values[0]/max, lo=floor-228*values[last]/max;
  const highlight=costs&&delta>0&&lo-hi>115&&n>=144?rise(f,change(s,n),16):0;
  const arrive=reveal(f,n,0,20), layout=useLayout();
  return <AbsoluteFill style={layout}>
    <div style={{position:'absolute',left:91,top:49,fontSize:24,color:blue,fontWeight:600,
      letterSpacing:3,opacity:arrive}}>{costs?'示例测算   /   假设每秒 ¥'+fmt(price):p.title}</div>
    <div style={{position:'absolute',left:87,top:88,fontSize:55,fontWeight:800,color:p.titleColor,
      opacity:arrive,transform:'translateY('+(1-arrive)*22+'px)'}}>{s.title}</div>
    <svg style={{position:'absolute',inset:0}} width="1280" height="720">
      {[0,1,2,3].map(j=><path key={j} d={'M90 '+(floor-76*j)+'H1190'} stroke="#bbd6ff"
        strokeOpacity={j?.21:.75} strokeDasharray={j?'3 8':'none'}/>)}
      {rows.map((b,i)=>{
        const t=reveal(f,n,s.cue?.[i]??Math.round(n*.06*i),Math.min(n*.38,31));
        const v=values[i], x=100+step*(i+.5), h=228*v*t/max, id='beam'+i;
        const color=colors[i%colors.length], amount=Number.isInteger(v)?Math.round(v*t):v*t;
        return <g key={i} transform={'translate('+x+' '+floor+')'} textAnchor="middle" opacity={1-(i>0&&i<last?.16*highlight:0)}>
          <defs><linearGradient id={id} x2="0" y2="1">
            <stop stopColor={color}/><stop offset=".45" stopColor={color} stopOpacity=".67"/>
            <stop offset="1" stopColor={color} stopOpacity=".12"/>
          </linearGradient></defs>
          <g opacity={Math.min(1,4*t)}>
            <path d={'M'+(-width/2)+' 0v-'+h+'h'+width+'v'+h} fill={'url(#'+id+')'} stroke={color} strokeOpacity=".7"/>
            {Array.from({length:Math.floor(h/12)},(_,j)=><path key={j} d={'M'+(-width/2)+' '+(-12*j)+'h'+width} stroke={ink} opacity=".24"/>)}
            <path d={'M'+(-width/2)+' '+(-h)+'h'+width} stroke="#fffce8" strokeWidth="3"/>
            <path d={'M'+(-width/2-8)+' '+(-h)+'h'+(width+16)} stroke={color} opacity=".22" strokeWidth="10"/>
            {Array.from({length:12},(_,j)=>{
              const z=((f/52+j*.618)%1);
              return <circle key={j} cx={width*(.55*[-1,1][j%2]+.09*Math.cos(j*4.4))} cy={-h*z}
                r={1.1+j%3*.6} fill={color} opacity={.7*Math.sin(z*Math.PI)}/>;
            })}
            <text y={-h-17} fill={paper} fontSize="52" fontWeight="bold" style={{fontVariantNumeric:'tabular-nums'}}>
              {(costs?'¥':'')+fmt(amount)+(s.unit??'')}</text>
          </g>
          <text y="50" fontSize="33" fontWeight="bold" fill="white">{b.label}</text>
          {costs&&<text y="89" fill={color} fontSize="25">生成 {b.seconds} 秒</text>}
        </g>;
      })}
      {highlight>0&&<g opacity={highlight} transform={'translate('+(100+step*(last+.5))+' '+hi+')'}>
        <path d={'M0 8v'+(lo-hi-105)+'m-6-6 6 6 6-6'} fill="none" stroke={blue} strokeWidth={2} strokeDasharray="6 4"/>
        <text y="-10" fontSize="30" textAnchor="middle" fontWeight="bold" fill={blue}>节省 ¥{fmt(delta)}</text>
      </g>}
    </svg>
  </AbsoluteFill>;
}

function Title({s,p,n}:{s:Shot;p:Story;n:number}){
  const f=useCurrentFrame(), enter=reveal(f,n,0,32), lines=s.title.split('\n');
  const layout=useLayout();
  return <AbsoluteFill style={{...layout,justifyContent:'center',padding:'0 0 65px 97px'}}>
    <div style={{opacity:enter,marginBottom:24,fontSize:25,letterSpacing:7,fontWeight:600,color:blue}}>{p.theme==='orbit'?'✦　':''}{p.title}</div>
    {lines.map((line,i)=>{
      const a=reveal(f,n,s.cue?.[i]??i*10,Math.min(28,n*.35));
      return <div key={i} style={{fontFamily:p.theme==='orbit'?serif:face,fontSize:Math.min(78,Math.floor(1030/line.length)),color:p.titleColor,
        lineHeight:1.4,fontWeight:700,letterSpacing:3,opacity:a,textShadow:'1px 3px 20px #0b133d',
        transform:'translateY('+(1-a)*21+'px)',filter:'blur('+(1-a)*5+'px)'}}>{line}</div>;
    })}
    <div style={{marginTop:27,width:258*enter,height:2,background:'linear-gradient(90deg,#ffd699,transparent)'}}/>
  </AbsoluteFill>;
}

function Join({i,count,n}:{i:number;count:number;n:number}){
  const f=useCurrentFrame(), d=i>0&&f<10?f:i<count-1?f-n:100;
  if(n<20||Math.abs(d)>9)return null;
  return <AbsoluteFill style={{opacity:.57*Math.pow(1-Math.abs(d)/10,2),mixBlendMode:'screen',
    background:'radial-gradient(ellipse at 78% 47%,#fffde6 1%, #ffbd89 13%, #b091fe 48%,#386ec5 86%)'}}/>;
}

function Film(p:Story){
  const {fps,durationInFrames:total}=useVideoConfig();
  let start=0;
  return <AbsoluteFill style={{fontFamily:face,background:ink}}>
    {p.shots.map((s,i)=>{
      const from=start,n=measure(s,fps);start+=n;
      return <Sequence key={i} name={(i+1)+'  '+s.title.replace(/\n/g,'')} from={from} durationInFrames={n}>
        {s.src&&s.kind!=='chart'?<Video src={staticFile(s.src)} muted objectFit="cover" style={{width:'100%',height:'100%'}}/>:
          <Background p={p}/>}
        {s.kind==='chart'?<Chart s={s} p={p} n={n}/>:s.kind!=='clip'&&
          <AbsoluteFill style={{background:'linear-gradient(90deg,#04091d80,transparent 74%)'}}>
            <Title s={s} p={p} n={n}/>
          </AbsoluteFill>}
        <Caption s={s} p={p} n={n}/>
        <Join i={i} count={p.shots.length} n={n}/>
      </Sequence>;
    })}
    {p.audio&&<Audio src={staticFile(p.audio)} volume={f=>Math.min(1,(total-f)/12)}/>}
  </AbsoluteFill>;
}

function metadata(p:Story){
  const {width=1280,height=720,fps=24,seconds}=p.spec??{}, durationInFrames=frames(p);
  if(![width,height].every(v=>Number.isInteger(v)&&v>=64&&v<=7680&&v%2===0)||!Number.isFinite(fps)||fps<1||fps>120)
    throw Error('Use even dimensions from 64 to 7680 and 1 to 120 fps');
  if(p.pricePerSecond!==undefined&&(!Number.isFinite(p.pricePerSecond)||p.pricePerSecond<0))
    throw Error('pricePerSecond must be finite and non-negative');
  if(!p.shots.length||(seconds!==undefined&&(!Number.isFinite(seconds)||Math.round(seconds*fps)!==durationInFrames)))
    throw Error('Check shots and declared duration');
  p.shots.forEach((s,i)=>{
    const n=measure(s,fps);
    if(!['clip','quote','chart','title'].includes(s.kind)||!Number.isFinite(s.seconds)||s.seconds<=0||!Number.isFinite(n)||n<1||!s.title||
      (s.kind==='clip'&&!s.src)||(s.src&&(/:|^\/|\\|\.\./.test(s.src)))||
      [...s.look??[],...s.cue??[]].some(t=>!Number.isInteger(t)||t<0||t>=n)||
      (s.kind==='chart'&&(!s.bars?.length||s.bars.length>5||s.bars.some(b=>
        !Number.isFinite(b.value??b.seconds)||(b.value??b.seconds??-1)<0||
        (b.seconds===undefined)!==(s.bars![0].seconds===undefined)||(b.seconds!==undefined&&b.value!==undefined)))))
      throw Error('Check shot '+(i+1)+' timing, source and bars');
  });
  return {width,height,fps,durationInFrames};
}

const Root=()=> <Composition id="Film" {...metadata(story)} component={Film}
  defaultProps={story as Story} calculateMetadata={({props})=>metadata(props)}/>;
registerRoot(Root);
