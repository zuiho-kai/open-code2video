"""Render local Three.js scenes with Chrome. All page requests stay in memory."""
import argparse, base64, json, math, subprocess, time
from pathlib import Path
from tempfile import NamedTemporaryFile
from playwright.sync_api import sync_playwright
from imageio_ffmpeg import get_ffmpeg_exe

p = argparse.ArgumentParser()
p.add_argument('--three', type=Path, default=Path('node_modules/three/build'))
p.add_argument('--movie', action='store_true')
p.add_argument('--frame', type=int)
p.add_argument('--software', action='store_true')
p.add_argument('--scene', type=Path, default=Path('orbit.html'))
p.add_argument('--output', type=Path, default=Path('orbit.mp4'))
p.add_argument('--seconds', type=float, default=8)
p.add_argument('--fps', type=int, default=24)
p.add_argument('--width', type=int, default=1280)
p.add_argument('--height', type=int, default=720)
args = p.parse_args()
if min(args.width, args.height, args.fps) <= 0 or args.width % 2 or args.height % 2:
    p.error('Specify even positive dimensions and a positive frame rate.')
if not math.isfinite(args.seconds) or not math.isfinite(args.seconds * args.fps):
    p.error('Invalid duration.')
frames = round(args.seconds * args.fps)
if frames < 1 or abs(frames - args.seconds * args.fps) > 1e-6:
    p.error('Duration must equal a positive whole number of frames.')
if args.output.suffix.lower() != '.mp4':
    p.error('Use an .mp4 extension.')
if args.frame is None:
    args.frame = min(frames-1, round(138*frames/192))
if not 0 <= args.frame < frames:
    p.error('Frame number outside clip.')
spec = dict(width=args.width, height=args.height, frames=frames, fps=args.fps)
sources = {'scene': ('text/html', args.scene.read_bytes())}
for module in ('three.module.js', 'three.core.js'):
    sources[module] = ('application/javascript', (args.three/module).read_bytes())

def serve(route):
    name = route.request.url.removeprefix('https://studio.invalid/')
    if name in sources:
        mime, body = sources[name]
        return route.fulfill(content_type=mime, body=body)
    route.abort()

def movie(render):
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=args.output.parent, suffix='.mp4', delete=False) as tmp:
        output = Path(tmp.name)
    try:
        cmd = [get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-framerate', str(args.fps),
               '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-an', '-pix_fmt', 'yuv420p',
               '-c:v', 'libx264', '-crf', '15', '-preset', 'veryfast', '-movflags', '+faststart', str(output)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
            start = time.monotonic()
            for f in range(frames):
                data = render(f)
                proc.stdin.write(data)
                if f % args.fps == 0 or f == frames-1:
                    print(f, round(time.monotonic()-start, 2), flush=True)
                    args.output.with_name('check-%03d.png'%f).write_bytes(data)
            proc.stdin.close()
            if proc.wait() != 0:
                raise RuntimeError('FFmpeg failed')
        output.replace(args.output)
    finally:
        output.unlink(missing_ok=True)

with sync_playwright() as pw:
    chrome = pw.chromium.launch(headless=True, channel='chrome', chromium_sandbox=True,
                                 args=['--use-angle=swiftshader'] if args.software else [])
    page = chrome.new_page(viewport={'width':args.width, 'height':args.height}, service_workers='block')
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('pageerror', lambda m: errors.append(str(m)))
    page.add_init_script('window.film = '+json.dumps(spec))
    page.route('**/*', serve)
    page.goto('https://studio.invalid/scene')
    if errors:
        raise RuntimeError(errors[0])
    page.wait_for_function('typeof renderFrame==="function"', timeout=6000)
    def render(f):
        uri = page.evaluate('n=>renderFrame(n)', f)
        if errors:
            raise RuntimeError(errors[0])
        if not uri.startswith('data:image/png;base64,'):
            raise RuntimeError('Expected a PNG frame')
        data = base64.b64decode(uri.split(',')[1], validate=True)
        size = tuple(int.from_bytes(data[i:i+4], 'big') for i in (16,20))
        if size != (args.width, args.height):
            raise RuntimeError('Canvas dimensions do not match film dimensions')
        return data
    if args.movie:
        movie(render)
    else:
        Path('preview-%03d.png'%args.frame).write_bytes(render(args.frame))
    chrome.close()
