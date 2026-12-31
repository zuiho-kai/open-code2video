"""Generate one character still or a five-second shot via fal. Local imports never call fal."""
import argparse, base64, hashlib, io, json, os, sys, time
from pathlib import Path
from tempfile import mkstemp
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from PIL import Image

STILL = "fal-ai/flux/schnell"
VIDEO = "fal-ai/kling-video/v2.6/pro/image-to-video"


def dotenv(name, default=""):
    env = Path(".env")
    if env.is_file():
        for line in env.read_text("utf-8-sig").splitlines():
            if line.startswith(name + "="):
                return line.partition("=")[2].strip().strip("\"'")
    return default


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(data)
        os.replace(tmp, path)
    finally:
        Path(tmp).unlink(missing_ok=True)


def fetch(url, token=None, payload=None):
    parsed = urlsplit(url)
    trusted = parsed.netloc == "queue.fal.run" if token else (parsed.netloc == "fal.media" or parsed.netloc.endswith(".fal.media"))
    if parsed.scheme != "https" or not trusted:
        raise ValueError("Unexpected fal host")
    headers = {"Authorization": "Key " + token, "Content-Type": "application/json"} if token else {}
    limit = 2**20 if token else 128 * 2**20
    with build_opener(NoRedirect).open(Request(url, payload, headers), timeout=90) as response:
        data = response.read(limit + 1)
    if not data or len(data) > limit:
        raise ValueError("Empty or oversized fal response")
    return json.loads(data) if token else data


def generate(model, payload, receipt):
    token = os.getenv("VIDEO_API_KEY", "").strip() or dotenv("VIDEO_API_KEY")
    if not token or not token.isascii() or not token.isprintable():
        raise ValueError("Set VIDEO_API_KEY in the environment or .env, or use --import-clip")
    if not receipt.exists():
        receipt.touch(exist_ok=False)  # Reserve before the only billable POST, even across crashes.
        job = fetch("https://queue.fal.run/" + model, token, json.dumps(payload).encode())
        write(receipt, json.dumps(job).encode())
    if not receipt.stat().st_size:
        raise RuntimeError(f"Submission uncertain. Check fal history before removing {receipt}")
    job = json.loads(receipt.read_bytes())
    print("fal request", job["request_id"], file=sys.stderr)
    deadline = time.monotonic() + 1800
    while time.monotonic() < deadline:
        status = fetch(job["status_url"], token)["status"]
        if status == "COMPLETED":
            result = fetch(job["response_url"], token)
            if any(result.get("has_nsfw_concepts", [])):
                raise ValueError("Image flagged by fal")
            return fetch((result["images"][0] if model == STILL else result["video"])["url"])
        if status not in ("IN_QUEUE", "IN_PROGRESS"):
            raise RuntimeError("Unexpected fal status. Check the request in your dashboard")
        time.sleep(3)
    raise TimeoutError("Run the same command to resume polling")


def picture(blob):
    with Image.open(io.BytesIO(blob), formats=["PNG", "JPEG", "WEBP"]) as img:
        if min(img.size) < 300 or not .4 <= img.width / img.height <= 2.5:
            raise ValueError("Reference needs 300+ px per side and aspect ratio 0.4–2.5")
        img.load()
        return img.format.lower()


def produce(args, prompt, output, still):
    if args.prompt:
        import av  # Check the decoder before submitting either part of a video job.

    source = "local" if args.import_clip else "fal"
    model = "import" if args.import_clip else STILL if still else args.model
    payload = dict(prompt=prompt, image_size="landscape_16_9", output_format="png", num_images=1)
    if not still:
        if args.ref.stat().st_size > 10 * 2**20:
            raise ValueError("Reference exceeds 10 MiB")
        ref = args.ref.read_bytes()
        uri = f"data:image/{picture(ref)};base64," + base64.b64encode(ref).decode()
        payload = dict(prompt=prompt, duration="5", generate_audio=False, start_image_url=uri)
    local = args.import_clip.read_bytes() if args.import_clip else b""
    key = hashlib.sha256(json.dumps([model, payload], sort_keys=True).encode() + local).hexdigest()
    cache = args.cache_dir / source / (key + output.suffix.lower())
    cache.parent.mkdir(parents=True, exist_ok=True)
    hit = cache.exists()
    if not hit:
        blob = local if args.import_clip else generate(model, payload, cache.with_suffix(".job.json"))
        if still:
            if picture(blob) != "png":
                raise ValueError("Expected a PNG response")
        else:
            with av.open(io.BytesIO(blob), format="mov") as movie:
                stream = movie.streams.video[0]
                frames = sum(1 for _ in movie.decode(stream))
                length = float(stream.duration * stream.time_base) if stream.duration else 0
                if (blob[4:8] != b"ftyp" or abs(length - 5) > .1 or not stream.average_rate
                        or abs(frames / float(stream.average_rate) - 5) > .1):
                    raise ValueError("Expected a complete five-second MP4")
        write(cache.with_suffix(".sha256"), hashlib.sha256(blob).hexdigest().encode())
        write(cache, blob)
    blob = cache.read_bytes()
    if hashlib.sha256(blob).hexdigest() != cache.with_suffix(".sha256").read_text():
        raise RuntimeError(f"Corrupt cache entry: {cache}")
    write(output, blob)
    print(json.dumps(dict(path=str(output), source=source, model=model, key=key, cached=hit)))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--portrait", help="Character description for the shared 16:9 PNG")
    p.add_argument("--prompt", help="Action for the five-second clip")
    p.add_argument("--ref", type=Path)
    p.add_argument("--import-clip", type=Path, help="Use an existing five-second MP4 offline")
    p.add_argument("--model", help="fal video model endpoint (overrides VIDEO_MODEL)")
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--cache-dir", type=Path, default=Path(".cache/clips"))
    a = p.parse_args()
    if bool(a.prompt) != bool(a.ref) or (not a.prompt and not a.portrait) or (a.import_clip and a.portrait):
        p.error("Use --portrait, --prompt with --ref, or both. --import-clip excludes --portrait")
    if any(not s.strip() or len(s) > 2500 for s in (a.prompt, a.portrait) if s is not None):
        p.error("Use 1–2500 characters per prompt")
    if a.out.is_dir() or a.out.suffix.lower() != (".mp4" if a.prompt else ".png"):
        p.error("Expected .png output for a portrait or .mp4 for a clip")
    if a.portrait and a.ref and a.ref.suffix.lower() != ".png":
        p.error("A generated --ref must be a PNG")
    if a.import_clip and a.import_clip.stat().st_size > 128 * 2**20:
        p.error("Import exceeds 128 MiB")
    if a.model is None and a.prompt and not a.import_clip:
        a.model = os.getenv("VIDEO_MODEL")
        if a.model is None:
            a.model = dotenv("VIDEO_MODEL", VIDEO)
    if a.model is not None and (not a.model.isascii() or ".." in a.model
            or any(part in ("", ".") for part in a.model.split("/"))
            or any(not (c.isalnum() or c in "-_/.") for c in a.model)):
        p.error("--model / VIDEO_MODEL must be a relative fal model path without '..' or control characters")
    if a.portrait:
        produce(a, a.portrait, a.ref or a.out, True)
    if a.prompt:
        produce(a, a.prompt, a.out, False)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        sys.exit(f"gen_clip: {error}")
