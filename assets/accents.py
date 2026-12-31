"""Suggest local cue frames from positive spectral changes in a project's soundtrack."""
import argparse, json, math, subprocess, shutil
from pathlib import Path
import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("story",type=Path)
cli.add_argument("--gap",type=float,default=.4,help="Minimum seconds between candidates")
a = cli.parse_args()
plan = json.loads(a.story.read_text("utf-8-sig"))
public = (a.story.resolve().parent/"public").resolve()
path = (public/plan["audio"]).resolve()
if not path.is_relative_to(public) or not path.is_file() or not 0<a.gap<=10:
    cli.error("Use a local soundtrack in public/ and a positive gap up to 10 seconds")
fps = plan.get("spec", {}).get("fps",24)
lengths = [math.floor(s["seconds"]*fps+.5) for s in plan["shots"]]
binary = shutil.which("ffmpeg") or get_ffmpeg_exe()
raw = subprocess.check_output([binary,"-nostdin","-v","error","-i",str(path),"-t",str(sum(lengths)/fps),
    "-vn","-f","f32le","-ac","1","-ar","24000","-"],timeout=180)
pcm = np.frombuffer(raw,np.float32)
if len(pcm)+24000/fps < sum(lengths)*24000/fps: cli.error("Audio ends before the last shot")
window = np.hanning(2000)
previous,changes = None,[0.0]*5
for i in range(0,len(pcm)-2000,250):
    bands = np.log1p(np.abs(np.fft.rfft(pcm[i:i+2000]*window)))
    if previous is not None: changes.append(float(np.maximum(bands-previous,0).sum()))
    previous = bands
start, report = 0,[]
for i,frames in enumerate(lengths,1):
    lo,hi = round(start*96/fps),round((start+frames)*96/fps)
    selected = []
    for j in sorted(range(lo,min(hi,len(changes))), key=changes.__getitem__,reverse=True):
        f = round((j-lo)*fps/96)
        if f<frames and changes[j]>0 and all(abs(f-k[0])>=a.gap*fps for k in selected):
            selected.append([f,round(changes[j],1)])
            if len(selected)==9: break
    report.append(dict(shot=i,start=start,frame_strength=sorted(selected)))
    start+=frames
print(json.dumps(report,indent=2))
