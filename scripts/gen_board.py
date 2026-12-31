"""Generate a native, editable Excalidraw storyboard from a story JSON."""
import argparse, base64, io, json, math, subprocess
from pathlib import Path

def proofs(story_path, story, dest):
    """Review actual composition frames before a full encode. All indices are zero based."""
    from PIL import Image, ImageDraw, ImageFont, ImageOps
    import av
    story_path, dest = story_path.resolve(), dest.resolve()
    story_dir = story_path.parent
    public = (story_dir / "public").resolve()
    spec, rows, start = story.get("spec", {}), [], 0
    fps = spec.get("fps", 24)
    for i, shot in enumerate(story["shots"], 1):
        n = math.floor(shot["seconds"]*fps+.5)
        if "src" in shot:
            p = (public / shot["src"]).resolve()
            if not p.is_relative_to(public): raise ValueError("Use relative media paths in public/")
            with av.open(str(p)) as source:
                stream = source.streams.video[0]
                if stream.duration and float(stream.duration*stream.time_base)+.001 < n/fps:
                    raise ValueError(f"Shot {i} is longer than {p.name}")
        look = shot.get("look", [n//2])
        if not look or any(type(f)!=int or not 0<=f<n for f in look+shot.get("cue", [])):
            raise ValueError(f"Shot {i} has an invalid local frame")
        rows.extend((i,start+f) for f in look)
        start += n
    if "seconds" in spec and math.floor(spec["seconds"]*fps+.5)!=start: raise ValueError("Shot table duration mismatch")
    dest.mkdir(parents=True, exist_ok=True)
    subprocess.run(["node", "preview.cjs", story_path, dest, *[str(f) for _,f in rows]],
                   cwd=story_dir, check=True, timeout=300)
    grid = Image.new("RGB",(4*400,252*math.ceil(len(rows)/4)),"#091426")
    thumbs, pen = {}, ImageDraw.Draw(grid)
    for k,(i,f) in enumerate(rows):
        x,y=k%4*400,k//4*252
        with Image.open(dest/f"{f}.png") as picture:
            tile = ImageOps.pad(picture.convert("RGB"), (768,432), Image.Resampling.LANCZOS, color="#091426")
            grid.paste(tile.resize((392,221), Image.Resampling.LANCZOS),(x+4,y+3))
            pen.text((x+12,y+226),f"SHOT {i:02}     F {f:04}     {f/fps:.2f} s",font=ImageFont.load_default(16),fill="#beecf1")
            data = io.BytesIO()
            tile.save(data,format="JPEG",quality=90)
            thumbs[i-1] = "data:image/jpeg;base64,"+base64.b64encode(data.getvalue()).decode()
    grid.save(dest.parent/"proof.jpg", quality=94)
    return thumbs

def storyboard(story, thumbs=None):
    shapes, shots = [], story["shots"]
    if not shots or any(not math.isfinite(s["seconds"]) or s["seconds"] <= 0 for s in shots):
        raise ValueError("Expected shots with positive durations")
    mint, ivory, orange, pale, dark = "#85ead5", "#ffedce", "#ff965a", "#b8cee0", "#101d33"
    total, width, clock = sum(s["seconds"] for s in shots), min(len(shots), 4) * 405 - 30, 0
    group, images = [], {}
    def draw(x, y, w, h, color, kind="rectangle", angle=0, **extra):
        n = len(shapes) + 1
        shapes.append(dict(type=kind, id=f"item{n}", x=x, y=y, width=w, height=h, angle=angle,
                           strokeColor=color if kind == "text" else "transparent", backgroundColor=color,
                           strokeWidth=1, roughness=0, fillStyle="solid", opacity=100, seed=n, version=1,
                           isDeleted=False, groupIds=group, versionNonce=n, **extra))
    def label(x, y, value, size=22, color=ivory, limit=16):
        if not value.strip(): return
        lines = [s[i:i+limit] for s in value.splitlines() for i in range(0, len(s), limit)]
        draw(x, y, size * max(map(len, lines)), size * 1.35 * len(lines), color, "text",
             text="\n".join(lines), originalText="\n".join(lines), fontFamily=2, fontSize=size,
             textAlign="left", verticalAlign="top", lineHeight=1.35, autoResize=True)

    label(0, 0, f"分 镜 稿     /     {len(shots):02} 镜     ·     {total:g} 秒", 21, mint, 48)
    label(0, 42, story["title"], 48, ivory, max(7, width // 49))
    top = 143 + 65 * shapes[-1]["text"].count("\n")
    for i, shot in enumerate(shots):
        group = [f"shot-{i+1}"]
        x, y = i % 4 * 405, top + i // 4 * 595
        span, kind, title = shot["seconds"], shot["kind"], shot["title"]
        accent = mint if kind == "clip" else orange
        draw(x, y, 375, 4, accent)
        label(x, y+18, f"{i+1:02}    /    {clock:g} – {clock+span:g} s", 24, accent, 36)
        label(x+286, y+18, {"clip":"视频", "chart":"图表", "quote":"金句", "title":"片名"}[kind], 21, pale)
        y += 79
        draw(x, y, 375, 211, "#1c3253")
        if thumbs:
            key=f"preview{i}"
            images[key]=dict(id=key,dataURL=thumbs[i],mimeType="image/jpeg",created=1)
            draw(x,y,375,211,"transparent","image",fileId=key,status="saved",scale=[1,1],crop=None)
        elif kind == "clip":
            for j in range(26): draw(x+10+(j*91)%350, y+11+(j*j*31+j*39)%181, 4, 4, pale, "ellipse")
            if "烟花" in title or "教室" in title:
                for a, b, r, color in [(108, 74, 45, orange), (255, 101, 60, mint)]:
                    for j in range(16):
                        t = j * math.pi / 8
                        draw(x+a+r*math.cos(t)-14, y+b+r*math.sin(t), 28, 4, color, angle=t)
                for j in range(17): draw(x+22*j, y+150+j*13%45, 23, 61-j*13%45, dark)
                for j in (0, 175, 361): draw(x+j, y, 14, 211, dark)
                draw(x, y+181, 375, 8, ivory)
            elif any(word in title for word in ("星", "宇宙", "太空")):
                draw(x+125, y+42, 126, 126, mint, "ellipse")
                draw(x+145, y+47, 113, 110, "#2f7896", "ellipse")
                draw(x+49, y+101, 278, 9, ivory, angle=-.38)
                draw(x+297, y+28, 21, 21, orange, "ellipse")
            else:
                label(x+35, y+58, "▶  " + Path(shot.get("src") or title).name, 22, mint, 14)
        elif kind == "chart":
            bars = shot["bars"]
            values = [b["seconds"] * story.get("pricePerSecond", 1) if "seconds" in b else b["value"] for b in bars]
            unit = 350 / len(bars)
            for j, (bar, number) in enumerate(zip(bars, values)):
                h, left = 102 * number / (max(values) or 1), x+21+j*unit
                draw(left, y+156-h, unit*.67, h, orange if j == 0 else mint)
                label(left, y+124-h, f'{number:g}' + (" 元" if "seconds" in bar else shot.get("unit", "")), 19)
                label(left, y+161, bar["label"], 17, pale, max(1, int(unit/17)))
        else:
            label(x+25, y+27, "“", 64, orange)
            label(x+31, y+73, title.replace("\n", ""), 29 if len(title)<=24 else 22, ivory, 8 if len(title)<=24 else 14)
            title = "片尾寄语" if kind == "quote" else "开场标题"
        label(x, y+236, title, 24, ivory, 15)
        label(x, y+326, shot.get("caption", "").replace("，", "，\n", 1), 22, pale, 16)
        label(x, y+414, shot.get("camera",""), 17, accent, 21)
        group = []
        draw(width * clock / total, top+595*math.ceil(len(shots)/4)-51, max(1, width*span/total-4), 14, accent)
        clock += span
    return dict(type="excalidraw", version=2, source="https://excalidraw.com", elements=shapes,
                appState={"viewBackgroundColor": dark, "gridSize": None}, files=images)

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("story", type=Path)
    p.add_argument("-o", "--output", type=Path, required=True)
    p.add_argument("--preview", action="store_true", help="Render the look frames locally and embed them in the board")
    args = p.parse_args()
    args.output = args.output.resolve()
    story = json.loads(args.story.read_text(encoding="utf-8-sig"))
    result = storyboard(story, proofs(args.story, story, args.output.parent/"look") if args.preview else None)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
