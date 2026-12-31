"""Inspect a 3x3 contact sheet or audit every frame and the first audio track."""
import argparse
import hashlib
import json
import math
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageStat


def is_blank_gray(gray_img, allow_dark=False):
    """Check an 8-bit luma image without penalizing small, bright titles."""
    low, high = gray_img.getextrema()
    if high < 24 or sum(gray_img.histogram()[:24]) >= .999 * gray_img.width * gray_img.height:
        return not allow_dark
    return high - low < 6 and ImageStat.Stat(gray_img).stddev[0] < 2


def contact_sheet(path, out, indices, allow_dark=False):
    select = "+".join(f"eq(n\\,{i})" for i in indices)
    filters = (f"select='{select}',scale=416:234:force_original_aspect_ratio=decrease,"
               "pad=416:234:(ow-iw)/2:(oh-ih)/2,setsar=1,tile=3x3:padding=4:margin=4:color=0x10192e")
    binary = shutil.which("ffmpeg")
    if not binary:
        from imageio_ffmpeg import get_ffmpeg_exe
        binary = get_ffmpeg_exe()
    if out.suffix.lower() not in (".png",".jpg",".jpeg") or path.resolve()==out.resolve():
        raise ValueError("Provide a separate .png or .jpg output")
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([binary, "-v","error","-xerror","-nostdin","-y","-i",str(path),"-vf",filters,
                    "-frames:v","1","-q:v","2","-update","1",str(out)], check=True,timeout=300)
    warnings = []
    with Image.open(out) as image:
        for i,n in enumerate(indices):
            x,y = 4+420*(i%3),4+238*(i//3)
            gray = image.crop((x,y,x+416,y+234)).convert("L")
            if is_blank_gray(gray, allow_dark):
                warnings.append(f"Check blank frame {n}")
    return warnings


def timeline(shots, fps, count, warnings):
    """Target a settled chart title, then a title/quote, then the middle frame."""
    cursor, target = 0, (3, count//2)
    for i, shot in enumerate(shots, 1):
        length = math.floor(shot["seconds"]*fps + .5)  # Match positive Math.round in Remotion.
        if len(shot.get("caption", "")) > 32 or max(map(len, shot["title"].split("\n"))) > 15:
            warnings.append(f"Review text fit in shot {i}")
        for key in ("look", "cue"):
            if any(type(n) is not int or not 0 <= n < length for n in shot.get(key, [])):
                warnings.append(f"Review {key} frames in shot {i}")
        rank = {"chart": 0, "title": 1, "quote": 2}.get(shot.get("kind"), 3)
        if rank < target[0]:
            target = rank, min(count-1, cursor + int(length * .75))
        cursor += length
    if shots and cursor != count:
        warnings.append("Timeline length differs from rendered video")
    return target


def video_scan(path, crop, target, fps, count, spec, warnings, allow_dark=False):
    import av
    black, pts_errors, first, previous = [], [], None, None
    with av.open(str(path)) as movie:
        # A dropped frame lowers average_rate. Use the nominal cadence to locate the actual gap.
        period = 1 / float(movie.streams.video[0].guessed_rate or fps)
        for n, frame in enumerate(movie.decode(video=0)):
            if n == 0:
                width, height = frame.width, frame.height
            if (frame.width, frame.height) != (width, height):
                raise ValueError(f"Resolution changed at frame {n}")
            timestamp = frame.time
            if timestamp is None:
                pts_errors.append(n)
                timestamp = (first or 0) + n*period
            if previous is not None:
                dt = timestamp - previous
                if dt <= 0 or abs(dt-period) > float(frame.time_base) + 1e-6:
                    pts_errors.append(n)
            else:
                first = timestamp
            previous = timestamp
            # A 192x108 luma proxy bounds work per frame. Respect FFmpeg row padding.
            plane = frame.reformat(192, 108, format="gray").planes[0]
            gray = Image.frombytes("L", (192,108), bytes(plane), "raw", "L", plane.line_size, 1)
            if is_blank_gray(gray, allow_dark):
                black.append(n)
            if n == target[1]:
                box = (0, 0, width, height//3) if target[0] == 0 else (0, height//5, width, height*4//5)
                frame.to_image().crop(box).save(crop)
        if first is None or n+1 != count:
            raise ValueError("Decoded frame count differs from the container")
        last_duration = (getattr(frame, "duration", 0) or 0) * frame.time_base
        seconds = previous - first + (float(last_duration) or period)
    if black:
        warnings.append(f"Check {len(black)} black frame(s), first at {black[0]}")
    if pts_errors:
        warnings.append(f"Missing or irregular video PTS at frame {pts_errors[0]}")
    for key, actual, tol in (("fps", fps, .0001), ("width", width, 0), ("height", height, 0),
                             ("seconds", seconds, period/2)):
        if key in spec and abs(actual-spec[key]) > tol:
            warnings.append(f"Expected {key} {spec[key]}, got {actual:g}")
    return dict(width=width, height=height, seconds=round(seconds,6), start=first, frames=n+1,
                black_frames=black, pts_errors=pts_errors, crop_frame=target[1], crop_box=box)


def audio_scan(path, video, fps, required, warnings):
    import av
    with av.open(str(path)) as movie:
        if not movie.streams.audio:
            if required:
                warnings.append("Missing audio track")
            return dict(present=False, required=required)
        # Interleave channels without mixing or clipping. Ignore padded bytes after samples.
        convert = av.AudioResampler(format="flt")
        samples, energy, peak, start = 0, 0., 0., None
        for frame in movie.decode(audio=0):
            if start is None:
                start = frame.time or 0.
            for pcm in convert.resample(frame):
                channels = len(pcm.layout.channels)
                data = memoryview(pcm.planes[0]).cast("f")[:pcm.samples*channels]
                energy += sum(v*v for v in data)
                peak = max(peak, max(data), -min(data))
                samples += pcm.samples
        if not samples or not math.isfinite(energy):
            warnings.append("Audio track empty or non-finite")
            return dict(present=True, required=required, samples=samples)
        rate = frame.sample_rate
        duration = (frame.time-start + frame.samples/rate) if frame.time is not None else samples/rate
    rms = math.sqrt(energy/(samples*channels))
    if peak < 1e-4 or rms < 1e-5:
        warnings.append("Audio is silent or nearly silent")
    if peak >= .9999:
        warnings.append("Check possible audio clipping")
    tolerance = max(1/fps, 1024/rate)  # Allow one video frame or one AAC block.
    delta, offset = duration-video["seconds"], start-video["start"]
    if max(abs(delta), abs(offset), abs(delta+offset)) > tolerance:
        warnings.append("Audio/video timing mismatch")
    if abs(samples/rate-duration) > tolerance:
        warnings.append("Audio sample count differs from PTS span")
    return dict(present=True, required=required, channels=channels, sample_rate=rate, samples=samples,
                start=start, seconds=round(duration,6), av_delta_seconds=round(delta,6),
                av_start_offset=round(offset,6), av_end_offset=round(delta+offset,6), peak=peak, rms=rms,
                peak_dbfs=round(20*math.log10(peak),2) if peak else None,
                rms_dbfs=round(20*math.log10(rms),2) if rms else None)


def check(path, out, story, deep=False, allow_dark=False):
    import av
    plan = json.loads(story.read_text("utf-8-sig")) if story else {}
    spec = plan.get("spec", {})
    with av.open(str(path)) as movie:
        stream = movie.streams.video[0]
        fps = float(stream.average_rate)
        count = stream.frames or sum(1 for _ in movie.decode(stream))
    if count < 9:
        raise ValueError("Need at least 9 frames")
    indices = [round(i*(count-1)/8) for i in range(9)]
    warnings = contact_sheet(path, out, indices, allow_dark)
    target = timeline(plan.get("shots", []), spec.get("fps", fps), count, warnings)
    result = dict(sheet=str(out), frames=count, fps=fps, indices=indices, warnings=warnings)
    if deep:
        crop = out.with_name("title.png")
        video = video_scan(path, crop, target, fps, count, spec, warnings, allow_dark)
        audio = audio_scan(path, video, fps, bool(plan.get("audio")), warnings)
        with path.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        result.update(ok=not warnings, deep=True, video=video, audio=audio, title=crop.name, file=path.name, sha256=digest,
                      spec={k: spec[k] for k in ("width","height","fps","seconds") if k in spec})
    return result


if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("video",type=Path)
    p.add_argument("-o","--out",type=Path)
    p.add_argument("--story",type=Path)
    p.add_argument("--round",type=int,choices=[0,1,2],default=0)
    p.add_argument("--deep", action="store_true", help="Audit all frames and audio, save a 1:1 title crop")
    p.add_argument("--allow-dark", action="store_true", help="Allow intentional black frames and dark fades")
    p.add_argument("--report", type=Path, help="Write portable JSON with file names only")
    a=p.parse_args()
    out = a.out or a.video.with_name("contact.jpg")
    paths = [a.video, a.story, a.report, out, out.with_name("title.png") if a.deep else None]
    used = [path.resolve() for path in paths if path]
    if len(set(used)) != len(used) or (a.report and a.report.suffix.lower() != ".json"):
        p.error("Use separate paths for inputs and outputs, with a .json report")
    report=check(a.video, out, a.story, a.deep, a.allow_dark)
    report.update(round=a.round,repairs_left=2-a.round)
    if a.report:
        a.report.parent.mkdir(parents=True, exist_ok=True)
        portable = dict(report, sheet=out.name, ok=not report["warnings"], deep=a.deep)
        a.report.write_text(json.dumps(portable, indent=2, allow_nan=False), encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False))
    sys.exit(2 if report["warnings"] else 0)
