"""Compare two complete exports on one clock. The right audio is used once."""
import argparse, json, subprocess, shutil, os
from pathlib import Path
import av
from PIL import Image,ImageDraw,ImageFont
from imageio_ffmpeg import get_ffmpeg_exe

cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument("before",type=Path)
cli.add_argument("after",type=Path)
cli.add_argument("story",type=Path)
cli.add_argument("-o","--output",type=Path,required=True)
cli.add_argument("--labels",nargs=2,default=["v0.2","v0.3"])
cli.add_argument("--font",type=Path)
a=cli.parse_args()
story=json.loads(a.story.read_text("utf-8-sig"))
fps=story.get("spec",{}).get("fps",24)
stops=[]
for s in story["shots"]:
    stops.append((stops[-1] if stops else 0)+int(s["seconds"]*fps+.5))
total=stops[-1]
if a.output.suffix.lower()!=".mp4" or a.output.resolve() in {a.before.resolve(),a.after.resolve()}:
    cli.error("Provide a distinct MP4 output")
font=next((s for s in [a.font,'C:/Windows/Fonts/msyhbd.ttc','/System/Library/Fonts/PingFang.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'] if s and Path(s).is_file()),None)
if not font:cli.error("Point --font at a local Chinese typeface")
title,body,small=[ImageFont.truetype(str(font),s) for s in (38,30,24)]
a.output.parent.mkdir(parents=True,exist_ok=True)
ff=shutil.which('ffmpeg') or get_ffmpeg_exe()
tmp=a.output.with_name(a.output.stem+'.part.mp4')
if tmp.exists() or tmp.resolve() in (a.before.resolve(),a.after.resolve()):cli.error("Temporary output already exists")
cmd=[ff,'-nostdin','-v','error','-n','-f','rawvideo','-pix_fmt','rgb24','-video_size','1920x720','-framerate',str(fps),
     '-i','-','-i',str(a.after),'-map','0:v','-map','1:a:0?','-c:v','libx264','-preset','fast','-threads','6',
     '-crf','16','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',str(tmp)]
with av.open(str(a.before)) as left, av.open(str(a.after)) as right:
    for m in (left,right):
        v=m.streams.video[0]
        if (v.codec_context.width*9!=v.codec_context.height*16 or float(v.average_rate)!=fps or v.frames not in [0,total]):
            cli.error("Both videos must be 16:9 with the specified frame rate and length")
    streams=[m.decode(video=0) for m in (left,right)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for i in range(total):
            j=next(idx for idx,n in enumerate(stops) if i<n)
            image=Image.new("RGB",(1920,720),"#091223")
            d=ImageDraw.Draw(image)
            for index,(stream,x,color) in enumerate(zip(streams,(24,968),('#ffc891','#89f5df'))):
                frame=next(stream)
                if abs(float(frame.pts*frame.time_base)*fps-i)>.1:raise ValueError(f"Timeline mismatch at frame {i}")
                image.paste(frame.reformat(width=928,height=522,format="rgb24").to_image(),(x,90))
                d.text((x+12,43),a.labels[index],font=title,fill=color,anchor="lm")
                d.text((x+913,44),story['title'],font=body,fill='#f6f4e9',anchor='rm')
                d.rectangle((x,84,x+927,87),fill=color)
            shot=story['shots'][j]
            d.text((37,660),f"{j+1:02}   /   "+shot.get('camera',shot['title']).replace('\n',''),font=body,anchor='lm',fill='#f6f4e9')
            d.text((1880,660),f"{i/fps:05.2f} s     ·     {i+1:03} / {total}  帧",font=small,fill='#c7d3e9',anchor='rm')
            d.rectangle((0,715,round(1920*(i+1)/total),719),fill='#89f5df')
            for n in stops[:-1]:
                x=round(1920*n/total)
                d.rectangle((x-2,714,x+2,719),fill='#091223')
            proc.stdin.write(image.tobytes())
        proc.stdin.close()
        if proc.wait() or any(next(s,None) is not None for s in streams):raise RuntimeError("Check comparison duration or encoding")
os.replace(tmp,a.output)
print(a.output)
