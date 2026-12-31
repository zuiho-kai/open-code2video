"""Synthesize seeded stereo sound effects or mix a JSON event list into a PCM WAV."""
import argparse
import json
import math
from pathlib import Path
import wave


def _voice(seconds, sample_rate, seed):
    import numpy as np

    rng = np.random.default_rng(seed)
    t = np.arange(round(seconds * sample_rate)) / sample_rate
    # Small pitch variation and stereo placement keep repeated hits distinct.
    phase = 2 * np.pi * t * rng.uniform(0.96, 1.04)
    pan = rng.uniform(-0.25, 0.25)
    envelope = np.minimum(t / 0.002, 1) * np.minimum((t[-1] - t) / 0.01, 1)
    stereo = envelope[:, None] * np.sqrt([0.5 - pan, 0.5 + pan])
    return t, phase, stereo, rng


def pop(seed=0, sample_rate=48000):
    """Return a short rising bubble as a (frames, 2) float array."""
    import numpy as np

    t, phase, stereo, _ = _voice(0.16, sample_rate, seed)
    tone = np.sin(phase * (350 + 2800 * t)) * np.exp(-35 * t)
    return stereo * tone[:, None]


def footstep(seed=0, sample_rate=48000):
    """Combine a heel strike with a delayed, noisy scuff."""
    import numpy as np

    t, phase, stereo, rng = _voice(0.34, sample_rate, seed)
    heel = np.sin(115 * phase) * np.exp(-32 * t)
    grit = np.convolve(rng.standard_normal(t.size), np.ones(8) / 8, mode="same")
    scuff = grit * (np.exp(-45 * t) + 0.5 * np.exp(-((t - 0.10) / 0.05) ** 2))
    return stereo * (heel + scuff)[:, None]


def bell(seed=0, sample_rate=48000):
    """Ring three inharmonic partials with different decay times."""
    import numpy as np

    t, phase, stereo, _ = _voice(1.6, sample_rate, seed)
    tone = sum(gain * np.sin(freq * phase) * np.exp(-decay * t)
               for freq, gain, decay in [(780, 0.7, 3), (1670, 0.3, 6), (2910, 0.2, 10)])
    return stereo * tone[:, None]


def whoosh(seed=0, sample_rate=48000):
    """Sweep filtered wind noise from left to right."""
    import numpy as np

    t, _, stereo, rng = _voice(0.7, sample_rate, seed)
    wind = np.convolve(rng.standard_normal(t.size), np.hanning(48) / 16, mode="same")
    angle = t / t[-1] * np.pi / 2
    pan = np.column_stack((np.cos(angle), np.sin(angle)))
    return stereo * (wind * np.sin(2 * angle) ** 3)[:, None] * pan


def thud(seed=0, sample_rate=48000):
    """Return a low, pitch-dropping impact with a brief attack transient."""
    import numpy as np

    t, phase, stereo, rng = _voice(0.5, sample_rate, seed)
    body = np.sin(60 * phase + 15 * (1 - np.exp(-28 * t))) * np.exp(-14 * t)
    attack = rng.normal(0, 0.18, t.size) * np.exp(-130 * t)
    return stereo * (body + attack)[:, None]


EFFECTS = {fn.__name__: fn for fn in (pop, footstep, bell, whoosh, thud)}


def mix_events(events, duration, sample_rate=48000, out_path="foley.wav"):
    """Write stereo PCM16 and return its path. Events need type, with optional time (s), gain and seed."""
    import numpy as np

    frames = round(duration * sample_rate)
    if frames < 1:
        raise ValueError("Duration must cover at least one sample")
    mix = np.zeros((frames, 2))
    for i, event in enumerate(events):
        if not isinstance(event, dict):
            raise ValueError(f"Event {i} must be an object")
        name = event.get("type", event.get("kind"))
        if name not in EFFECTS:
            raise ValueError(f"Event {i} needs a type from {', '.join(EFFECTS)}")
        start = round(event.get("time", 0) * sample_rate)
        gain = event.get("gain", 1)
        pan = event.get("pan")
        if start < 0 or not math.isfinite(gain):
            raise ValueError(f"Event {i} needs nonnegative time and finite gain")
        if pan is not None and (not math.isfinite(pan) or not -1 <= pan <= 1):
            raise ValueError(f"Event {i} pan must be between -1 and 1")
        clip = EFFECTS[name](event.get("seed", i), sample_rate)
        if pan is not None:
            mono = clip.mean(axis=1, keepdims=True)
            clip = mono * np.sqrt([1 - pan, 1 + pan])
        target = mix[start:start + len(clip)]
        target += gain * clip[:len(target)]

    # Avoid a click on a cut-off tail and leave headroom for overlapping effects.
    tail = mix[-min(frames, round(0.005 * sample_rate)):]
    tail *= np.linspace(1, 0, len(tail))[:, None]
    mix /= max(1, np.abs(mix).max() / 0.95)
    path = Path(out_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wav:
        wav.setparams((2, 2, sample_rate, frames, "NONE", "not compressed"))
        wav.writeframes(np.rint(mix * 32767).astype("<i2").tobytes())
    return path


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    source = cli.add_mutually_exclusive_group(required=True)
    source.add_argument("--demo", choices=EFFECTS)
    source.add_argument("--events", type=Path, help='JSON array, e.g. [{"type":"pop","time":0.5}]')
    cli.add_argument("--duration", type=float, help="Output seconds (default 2 for demos)")
    cli.add_argument("-o", "--output", type=Path, required=True)
    args = cli.parse_args()
    if args.events and args.duration is None:
        cli.error("--events requires --duration")
    try:
        events = json.loads(args.events.read_text("utf-8-sig")) if args.events else [{"type": args.demo}]
        if not isinstance(events, list):
            cli.error("Expected a JSON array of events")
        print(mix_events(events, 2 if args.duration is None else args.duration, out_path=args.output))
    except ImportError:
        cli.error("Install NumPy with python -m pip install numpy")
    except (OSError, ValueError, TypeError, OverflowError) as exc:
        cli.error(str(exc))


if __name__ == "__main__":
    main()
