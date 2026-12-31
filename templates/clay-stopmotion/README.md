# Clay stop-motion kit · 黏土定格套件

A local Blender 4.x kit for a warm tabletop shot. The demo runs at 1280 × 720,
24 fps, with 48 frames and a pose change every two frames. Materials, poses,
lights, and render seeds are deterministic. There are no API calls or downloads.
Pixel output can vary with Blender versions and rendering hardware.

## Render and inspect

Run from the repository root with Blender on PATH.

    blender --background --python templates/clay-stopmotion/demo_scene.py -- --out templates/clay-stopmotion/out/clay_demo --frames 48 --seed 7

The output folder contains frame_0000.png through frame_0047.png, a reusable
clay_demo.blend, and qa_geometry.json. The JSON is written before rendering.
Its ready_to_render field must be true. Each pose report includes eight
world-space bounding-box corners and their camera projections. It reports
floor clipping, floating, frame clipping, and the 5% camera margin. Ground
tolerance is 0.01 Blender units. The bun's jump is marked expected_airborne.
Its floating report is intentional. Other violations stop the demo before
full rendering.

The helper module imports without Blender. Call its functions inside Blender.
set_stepped_keyframe() snaps down to multiples of step from frame zero and
uses CONSTANT interpolation. setup_stage(shadow_catcher=True) enables a
Cycles shadow catcher on the floor. The demo uses an opaque visible floor.

中文说明：先检查 qa_geometry.json，再查看帧图。起跳时的 floating 是预期状态。
修改种子可改变黏土细纹。修改 --frames 会等比调整动作时长，音效时间需同步调整。

## Add local foley

foley_events.json uses seconds and a stereo pan from -1 (left) to +1 (right).
The first airborne poses occur at frames 8 and 32. Landings occur at frames 16 and 40.
The final bell tail ends at the 2-second clip boundary. The sample uses only
sound effects. No music is included.

Generate `foley.wav` directly with the shared procedural mixer (`../../assets/foley.py`, requires NumPy):

    python ../../assets/foley.py --events foley_events.json --duration 2 -o out/clay_demo/foley.wav

中文说明：`time` 是秒，`gain` 是音量，`pan` 是左右声像（`-1` 左到 `+1` 右）。相同种子可复现同一音效。

## Bring the shot into Remotion

Encode the numbered PNGs and optional foley with a local FFmpeg installation.

    ffmpeg -y -framerate 24 -start_number 0 -i templates/clay-stopmotion/out/clay_demo/frame_%04d.png -i templates/clay-stopmotion/out/clay_demo/foley.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -t 2 templates/clay-stopmotion/out/clay_demo/clay_demo.mp4

Copy the MP4 into templates/remotion-starter/public/ in your own project.
Use a shot with the following fields in its story.json, and set the story spec
to 1280 × 720 at 24 fps.

    {"kind":"clip","title":"Clay bun","seconds":2,"src":"clay_demo.mp4"}

The starter mutes source video audio. Copy foley.wav into public/ and set
the story's top-level audio to "foley.wav" for this single-shot demo.
For a longer edit, mix the foley at the shot's timeline offset first.

中文说明：渲染帧先编码为 MP4，再作为 Remotion 的 clip 使用。音效用顶层 audio 接入。
