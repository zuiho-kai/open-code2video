English | [简体中文](README_ZH.md)

# Code2Video Skill

**Turn a prompt into a short film with Codex or Claude Code. Keep the source. Change any shot.**

Create deterministic, local code-driven animation, assemble shots in Remotion, and deliver an MP4 with an editable shot list and Excalidraw storyboard — zero gacha, frame-exact edits, source included. Start from reusable director kits ([clay stop-motion](templates/clay-stopmotion/README.md), [product 3D](templates/product-3d/README.md), [Remotion starter](templates/remotion-starter/story.json)), and optionally plug in external video clips where needed.

[Install](#install) · [Quick start](#quick-start) · [Built-in sample](#run-the-built-in-sample) · [Customize](#customize) · [Skill instructions](SKILL.md)

## Dough Escape — one prompt, 30 seconds

[![Dough Escape — full silent preview. A dough character escapes a bakery. Click for the MP4 with sound.](docs/demo/bun-escape.webp)](https://github.com/zuiho-kai/open-code2video/raw/refs/heads/master/docs/demo/bun-escape.mp4)

**[Watch or download the MP4 with sound](https://github.com/zuiho-kai/open-code2video/raw/refs/heads/master/docs/demo/bun-escape.mp4)** · 30 seconds · 1280 × 720 · 24 fps · 17.7 MB

A fresh Codex session started in an empty directory with this single prompt, translated from Chinese. The film was completed locally and published after the author's review.

> Use `$code2video-skill` to make a 30-second clay stop-motion comedy from scratch, with original sound effects, about a lump of dough escaping a bakery because it does not want to enter the oven. Do not reuse any sample assets or publish anything externally.

<details>
<summary>What did Codex decide and verify?</summary>

The prompt supplied the character, motivation, length, and style. Codex, using v0.3.0, designed the escape, ending, camera positions, and pacing across eight shots. No follow-up creative prompts or old film assets were supplied.

- **Pictures** — Python built the bakery and character in Blender, rendering 360 poses held for two frames each.
- **Sound** — Python and NumPy synthesized stereo foley, including an oven bell, footsteps, and a sneeze. The film has no dialogue or music.
- **Review** — Frame inspection found enlarged sweat drops and facial features. The session re-rendered 17 poses and assembled the film in Remotion. All 720 frames decoded. Audio and video both measured 30.000 seconds.

The repository includes the [finished film](docs/demo/bun-escape.mp4) and [animated preview](docs/demo/bun-escape.webp). The same prompt can produce a different story. To edit and render a complete project, try the [built-in sample](#run-the-built-in-sample).

</details>

## Install

Run the command for your assistant in Windows PowerShell, macOS, or Linux. Then open a new assistant session in the project where you want to make your video.

### Codex

```sh
git clone --depth 1 https://github.com/zuiho-kai/open-code2video.git "$HOME/.agents/skills/code2video-skill"
```

Select the skill with `$code2video-skill`. An existing working installation at `~/.codex/skills/code2video-skill` can stay there. [Codex skill directories](https://developers.openai.com/codex/skills/)

### Claude Code

```sh
git clone --depth 1 https://github.com/zuiho-kai/open-code2video.git "$HOME/.claude/skills/code2video-skill"
```

Enter `/code2video-skill` followed by your request. [Claude Code skills](https://code.claude.com/docs/en/skills)

<details>
<summary>ZIP install, project-only install, and updates</summary>

- Download the [source ZIP](https://github.com/zuiho-kai/open-code2video/archive/refs/heads/master.zip), rename `open-code2video-master` to `code2video-skill`, and put it in the corresponding skill directory above. This also works when your Git client cannot read this repository's SHA-256 object format. Maintainers can use the [SHA-1 migration and slimming guide](docs/MIGRATE_SHA1_SLIM.md).
- For one project, put the complete folder in `.agents/skills/code2video-skill/` or `.claude/skills/code2video-skill/`. It must contain `SKILL.md`, `scripts/`, `templates/`, and `references/`.
- For a Git installation, run `git pull --ff-only` in the installation directory. For ZIP updates, back up your changes before replacing files. Start a new assistant session after updating.

</details>

## Quick start

Open your assistant in an empty project and paste one of these prompts. A seven-second film is a useful first run.

**Codex — a running report**

```text
$code2video-skill Use local code only to make a 7-second running report. Animate three bars for Monday 3 km, Wednesday 5 km, and Saturday 8 km. End with “Next stop, ten kilometers.” Export an MP4 and an editable storyboard.
```

**Claude Code — a cinema countdown**

```text
/code2video-skill Use local code to make a 7-second film-club intro. Show white text on black. Count down from 5 to 1, one number each second. In the last two seconds, reveal “Screening tonight” like a projector lamp turning on. Export an MP4.
```

Either prompt works with either assistant when you change the skill invocation. To review first, add “Show me a keyframe contact sheet and wait for my approval before export.” To revise the report, ask “Change Saturday to 10 km. Keep the colors, camera, and duration. Save a new version.”

```mermaid
flowchart LR
    A[Prompt] --> B[Shot list]
    B --> C[Local code and authorized media]
    C --> D[Keyframe review]
    D --> E[Render MP4]
    E --> F[Frame and audio checks]
    F --> G[MP4 and editable source]
```

### Prepare only the tools you need

| Goal | Local requirements |
| --- | --- |
| Write a shot list and make a sketch storyboard | Python 3.11+. The sketch script uses the standard library |
| Make charts, preview, and export multi-shot films | Node.js 22 or 24, npm, Chrome or Chromium, and fonts for your text. Contact sheets and frame checks also need the [Python dependencies](requirements.txt) |
| Make a 3D stop-motion film like Dough Escape | Blender (4.5.9 for the demo). Use NumPy with [assets/foley.py](assets/foley.py) to synthesize stereo sound effects |
| Use your own pictures, video, or music | Put authorized files in the project and name them in your request. See [media import](references/media.md) |

The local workflow needs no video-generation API key. Initial dependency installation needs package access or a local cache. Your assistant uses your own model and account.

## Run the built-in sample

**A Sea of Stars Outside the Window** is a reproducible 30-second project in [templates/remotion-starter](templates/remotion-starter). It combines two hand-drawn-style animation clips, an animated chart, and an orbital sunrise. The three clips and soundtrack are included. Running it does not require Blender.

### 1. Open a working copy

If you are already at the source root containing `SKILL.md`, continue to step 2. Otherwise, make a separate editable copy.

```sh
git clone --depth 1 https://github.com/zuiho-kai/open-code2video.git code2video-demo
cd code2video-demo
```

### 2. Install dependencies and build the storyboard

You can create a virtual environment at the source root with `python -m venv .venv`. Activate it with `.\.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS and Linux. The commands below leave you in `templates/remotion-starter`.

```sh
python -m pip install -r requirements.txt
cd templates/remotion-starter
npm ci
npm run typecheck
python ../../scripts/gen_board.py story.json --preview -o out/story.excalidraw
```

Open `out/proof.jpg` to review eight keyframes, including the characters, chart, and end title. Drag `out/story.excalidraw` into Excalidraw to edit it. Save manual changes under a separate name because regeneration overwrites the output.

### 3. Export and check

```sh
npm run render
python ../../scripts/check_frames.py out/final.mp4 --story story.json --deep --report out/qa.json
```

| Output in the template directory | Purpose |
| --- | --- |
| `out/final.mp4` | Finished film |
| `out/contact.jpg` and `out/title.png` | Nine-frame contact sheet and full-size title crop |
| `out/qa.json` | Frame count, timestamps, audio, and black-frame checks. `ok` set to `true` means the checks passed |

<details>
<summary>Shorter test runs and troubleshooting</summary>

- For a sketch without npm or a browser, run `python scripts/gen_board.py templates/remotion-starter/story.json -o out/story.excalidraw` from the source root.
- For a video-only run, use `npm ci` and `npm run render` in `templates/remotion-starter`. These use the bundled assets.
- On macOS and Linux, use `python3` if needed. If PowerShell blocks `npm.ps1`, use `npm.cmd`.
- Set `CHROME_PATH` to your Chrome or Chromium executable if discovery fails. Preview requires local processes to communicate through `127.0.0.1`.
- If frame checking exits with code 2, inspect `warnings` in `out/qa.json` and review the shot. For intentional black frames or fades, rerun with `--allow-dark`.

</details>

## Customize

Run `npm run studio` in `templates/remotion-starter` and select `Film`. Edit [story.json](templates/remotion-starter/story.json) and save to preview changes. Press `Ctrl+C` to stop Studio.

| Change | Edit and verify |
| --- | --- |
| Title color and assumed unit price | Set `titleColor` to `"#ff655f"` and `pricePerSecond` to `1.2`. The example amounts become 36, 24, and 12 yuan |
| Format and pacing | Set `spec.width` and `spec.height` to even sizes such as 1080 × 1920 and `spec.fps` to 1–120. Each shot's `seconds` must round to at least one frame. Match the total to `spec.seconds`. Count action (`cue`) and preview (`look`) frames from each shot's start |
| Subject | Replace `audio` and each `clip`'s `src`, or remove unused shots. Set `theme` to `plain` to remove the starfield |
| Characters, fireworks, and handwriting | The [Canvas two-shot generator](assets/anime/README.md) uses a fixed seed and shared character curves, with per-frame previews |
| Orbit, sun, and meteors | The [Three.js and GLSL generator](assets/orbit/README.md) exports PNG and MP4 independently |
| Analyze existing music | [Audio synchronization](references/audio.md) finds candidate accents within shots. Listen before writing them into `cue` |
| New compositions | Read the [shot fields](references/remotion.md) and edit the [assembly code](templates/remotion-starter/Video.tsx) |
| Compare two versions in sync | Run `python ../../assets/compare.py old.mp4 out/final.mp4 story.json -o out/compare.mp4`. Supply two 16:9 videos with the same frame count and frame rate. Only the right-hand audio is retained |

The sample chart assumes one yuan per second to illustrate duration and cost. Its soundtrack is original music generated for this project with Sound.

## Public methods and local implementations

| Public source | Method used | Local implementation |
| --- | --- | --- |
| [NVlabs Nano Code2Video](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md) | Fixed frame specification, shared geometry, selective reading, preview before full export | The [preview driver](templates/remotion-starter/preview.cjs) bundles once and shares a browser. [Full-frame checks](scripts/check_frames.py) inspect video, audio, hashes, and titles |
| [Remotion Skills](https://github.com/remotion-dev/skills) | Shot-local frames, component separation, monotonic interpolation, layered media | [Titles, Chart, and Sequence](templates/remotion-starter/Video.tsx) and [motion rules](references/motion-design.md) |
| [Anime Pilot](https://github.com/andrewtdiz/anime-pilot/blob/mainline/.claude/skills/anime-character-in-code/SKILL.md) | Character proportions, eyelid highlights, warm shadows, delayed clothing and hair | [Two original 2D animation shots](assets/anime/render.cjs) |
| [Excalidraw Skill](https://github.com/alexanderop/excalidraw-skill) | Element layering and grouping | The [storyboard script](scripts/gen_board.py) embeds inspection frames and keeps titles and notes separate |
| [Three.js Skills](https://github.com/CloudAI-X/threejs-skills) | Camera, frame-based time, shader parameters | [Orbit guidance](references/threejs.md), [shaders](references/shader.md), and a [complete sunrise scene](assets/orbit/orbit.html) |
| [Blender Scene Builder](https://github.com/promptbyprompt/claude-blender-skill) and [Manim Skill](https://github.com/adithya-s-k/manim_skill) | Camera projection checks and shared coordinates for mathematical objects | Standalone [orbiting camera](references/blender.md) and [secant-to-tangent](references/manim.md) examples |
| [OpenMontage](https://github.com/OpenMontageInc/OpenMontage) and [FFmpeg Skill](https://github.com/cecil-ia-labs/ffmpeg-dev) | Local decoding, edit timing, audio track selection | [Frame-synchronized A/B](assets/compare.py) and [acceptance rules](references/quality.md) |

The original implementations use these public methods. The sample runs without the NVlabs cluster framework or additional third-party skills. The [registry](skills-registry.json) records external source Git blobs and local reference pages for review. New entries should include a reproducible action or acceptance example, source, and license.

### Related research and optional integrations

These are method alignments and optional provider or host settings. No research agents, routers, or model weights are bundled.

| Project or provider | How it complements this repository |
| --- | --- |
| Coda-DaVinci | Task-adaptive routing between local code/3D and video generation complements the hybrid shot workflow. This is a conceptual alignment. Its router is not integrated |
| VibeVideoAgent | Both workflows review multiple frames on a contact sheet. [SKILL.md](SKILL.md) limits automatic repairs to two rounds. |
| VideoRSI | Skill-level verification and reusable rule capture align with checking real outputs and recording reproducible lessons in `references/` |
| MiniMax / Hailuo | An optional video-generation API provider alongside Kling, through an available compatible fal endpoint configured with `VIDEO_MODEL` or `--model`. API access and credentials are supplied by the user |
| SenseNova-6.8-Code2Video | An optional open-source code model already listed in [skills-registry.json](skills-registry.json). Selection is host configuration only, with no bundled inference or weights |

## Optional online generation

[gen_clip.py](scripts/gen_clip.py) imports five-second MP4 clips offline and supports fal reference-image generation and image-to-video requests. Choose the video endpoint with `--model` or `VIDEO_MODEL`. The default remains Kling 2.6 Pro. Alternative endpoints must accept the script's request format and return a compatible five-second MP4. See [media configuration](references/media.md).

Paid requests require authorization for cost and uploading media. Keep keys, caches, and job receipts outside public assets and delivery bundles. Real paid inference has not been verified locally. The coding model comes from your assistant host.

Original repository code is licensed under [Apache-2.0](LICENSE). Third-party engines, packages, and services have their own terms.
