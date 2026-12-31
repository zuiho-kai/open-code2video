"""Render the local product showcase with Three.js, Playwright and FFmpeg."""
import argparse
import base64
import json
import math
import subprocess
import time
from pathlib import Path
from tempfile import NamedTemporaryFile


HERE = Path(__file__).resolve().parent


def parse_args():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--config', type=Path, default=HERE / 'config.json')
    cli.add_argument('--out', type=Path, default=HERE / 'out' / 'product.mp4')
    cli.add_argument('--preview-frames', type=int, nargs='+', metavar='N',
                     help='Write these zero-based PNG frames instead of an MP4')
    cli.add_argument('--fps', type=int, help='Override the configured frame rate')
    cli.add_argument('--seconds', type=float, help='Override the configured duration')
    cli.add_argument('--three', type=Path, help='Existing node_modules/three/build directory')
    cli.add_argument('--software', action='store_true', help='Use Chrome SwiftShader')
    cli.add_argument('--serve', action='store_true', help='Serve an interactive preview on localhost')
    args = cli.parse_args()
    try:
        config = json.loads(args.config.read_text(encoding='utf-8-sig'))
        if args.fps is not None:
            config['fps'] = args.fps
        if args.seconds is not None:
            config['seconds'] = args.seconds
        width, height, fps = (config[k] for k in ('width', 'height', 'fps'))
        if any(type(v) is not int or v <= 0 for v in (width, height, fps)) or width % 2 or height % 2:
            raise ValueError('Use even positive dimensions and a positive integer fps')
        seconds = config['seconds']
        if not isinstance(seconds, (float, int)) or not math.isfinite(seconds) or seconds <= 0:
            raise ValueError('Use a finite positive duration')
        count = seconds * fps
        if not math.isfinite(count) or abs(count - round(count)) > 1e-6 or round(count) < 1:
            raise ValueError('Duration must equal a positive whole number of frames')
        frames = round(count)
        if args.preview_frames and any(f < 0 or f >= frames for f in args.preview_frames):
            raise ValueError(f'Preview frames must be between 0 and {frames - 1}')
        if args.out.suffix.lower() != '.mp4':
            raise ValueError('--out needs an .mp4 extension, also when selecting preview frames')
        for callout in config.get('callouts', []):
            if not 0 <= callout['start'] < callout['end'] <= 1:
                raise ValueError('Callout ranges need 0 <= start < end <= 1')
    except (OSError, ValueError, TypeError, KeyError, OverflowError) as exc:
        cli.error(str(exc))
    return args, config, frames


def load_sources(args):
    candidates = [args.three] if args.three else [
        HERE / 'node_modules' / 'three' / 'build',
        HERE.parents[1] / 'assets' / 'orbit' / 'node_modules' / 'three' / 'build',
        HERE.parents[1] / 'node_modules' / 'three' / 'build',
    ]
    three = next((p for p in candidates if p and (p / 'three.module.js').is_file()), None)
    if three is None:
        raise FileNotFoundError('Three.js is missing. Install three@0.188.0 locally or use --three PATH')
    # Keep the orbit kit dependency pattern. Every page request is fulfilled locally.
    sources = {'scene': ('text/html', (HERE / 'scene.html').read_bytes())}
    for module in ('three.module.js', 'three.core.js'):
        sources[module] = ('application/javascript', (three / module).read_bytes())
    return sources


def serve_preview(sources, config):
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    # Escape '<' so configuration text cannot close the inline script element.
    payload = json.dumps(config, ensure_ascii=True).replace('<', '\u003c')
    sources = dict(sources)
    mime, html = sources['scene']
    html = html.replace(b'<script type="module">',
                        ('<script>window.__PRODUCT_CONFIG__=' + payload + '</script>'
                         '<script type="module">').encode(), 1)
    sources['scene'] = mime, html

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            source = sources.get('scene' if self.path == '/' else self.path.lstrip('/'))
            if source is None:
                self.send_error(404)
                return
            mime, body = source
            self.send_response(200)
            self.send_header('Content-Type', mime + '; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        print(f'Preview at http://127.0.0.1:{server.server_port}/ — Ctrl+C to stop', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


def encode_movie(render, args, config, frames):
    from imageio_ffmpeg import get_ffmpeg_exe

    with NamedTemporaryFile(dir=args.out.parent, suffix='.mp4', delete=False) as temp:
        temporary = Path(temp.name)
    try:
        command = [get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-framerate', str(config['fps']),
                   '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-an', '-pix_fmt', 'yuv420p',
                   '-c:v', 'libx264', '-crf', '15', '-preset', 'veryfast',
                   '-movflags', '+faststart', str(temporary)]
        with subprocess.Popen(command, stdin=subprocess.PIPE) as process:
            start = time.monotonic()
            try:
                for frame in range(frames):
                    process.stdin.write(render(frame))
                    if frame % config['fps'] == 0 or frame == frames - 1:
                        print(f'{frame + 1}/{frames} frames, {time.monotonic() - start:.1f}s', flush=True)
            finally:
                process.stdin.close()
            if process.wait() != 0:
                raise RuntimeError('FFmpeg failed')
        temporary.replace(args.out)
    finally:
        temporary.unlink(missing_ok=True)


def capture(args, config, frames, sources):
    from playwright.sync_api import sync_playwright

    def serve(route):
        name = route.request.url.removeprefix('https://studio.invalid/')
        if name == 'favicon.ico':
            return route.fulfill(status=204)
        if name in sources:
            mime, body = sources[name]
            return route.fulfill(content_type=mime, body=body)
        route.abort()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        chrome = playwright.chromium.launch(
            headless=True, channel='chrome', chromium_sandbox=True,
            args=['--use-angle=swiftshader'] if args.software else [])
        try:
            page = chrome.new_page(viewport={k: config[k] for k in ('width', 'height')},
                                   device_scale_factor=1, service_workers='block')
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
            page.add_init_script('window.__PRODUCT_CAPTURE__=true;window.__PRODUCT_CONFIG__=' +
                                 json.dumps(config))
            page.route('**/*', serve)
            page.goto('https://studio.invalid/scene')
            page.wait_for_function('typeof renderAtFrame === "function"', timeout=15000)

            def render(frame):
                uri = page.evaluate('([f,n]) => renderAtFrame(f,n)', [frame, frames])
                if errors:
                    raise RuntimeError(errors[0])
                if not uri.startswith('data:image/png;base64,'):
                    raise RuntimeError('Expected a PNG frame')
                data = base64.b64decode(uri.split(',', 1)[1], validate=True)
                size = tuple(int.from_bytes(data[i:i + 4], 'big') for i in (16, 20))
                if size != (config['width'], config['height']):
                    raise RuntimeError('Canvas dimensions do not match configuration')
                return data

            if args.preview_frames is not None:
                for frame in args.preview_frames:
                    target = args.out.with_name(f'{args.out.stem}-frame-{frame:04d}.png')
                    target.write_bytes(render(frame))
                    print(target)
            else:
                encode_movie(render, args, config, frames)
                print(args.out)
        finally:
            chrome.close()


def main():
    args, config, frames = parse_args()
    try:
        sources = load_sources(args)
        if args.serve:
            serve_preview(sources, config)
        else:
            capture(args, config, frames, sources)
    except ImportError as exc:
        raise SystemExit('Missing render dependency. Install playwright and imageio-ffmpeg. ' + str(exc)) from exc
    except (OSError, ValueError, RuntimeError) as exc:
        raise SystemExit(str(exc)) from exc


if __name__ == '__main__':
    main()
