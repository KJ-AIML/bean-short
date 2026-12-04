# Rendering on this computer or another one

The renderer uses Node.js 18 or newer, `@napi-rs/canvas`, FFmpeg with libx264 and AAC, and `ffprobe`. It checks a normal Node installation and the Codex desktop bundled canvas runtime. On Windows the click-to-render form uses local Python with Tk. It falls back to a terminal input prompt if Tk is unavailable.

Voice generation runs locally. A Kokoro Python environment, the `hexgrad/Kokoro-82M` snapshot with `config.json` and `kokoro-v1_0.pth`, and `voices/af_heart.pt` enable the neural narrator. On Windows the renderer can also use an installed English Windows Speech voice. `BEAN_SHORT_PYTHON` selects the Kokoro Python executable, and `BEAN_SHORT_MODEL` selects a local model folder. The normal Hugging Face cache is recognized automatically. `BEAN_SHORT_NODE_MODULES`, `BEAN_SHORT_FFMPEG`, and `BEAN_SHORT_FFPROBE` select nonstandard dependency locations. Model weights are external to the skill.

Double-click **Render a Short.cmd** to paste narration or open a storyboard. Drop a `.txt` or `.json` file on it to skip the form. A text file can start with `# My Title` on its own line. The rest is spoken as written. A second launcher argument can specify the output folder. From Codex or a terminal, run the following command with the actual input and skill location.

```powershell
node "<skill-dir>/scripts/render.cjs" "my-story.json" --out-dir "."
```

The default output is a 1080 × 1920, 30 fps H.264 MP4 with stereo AAC. Use `--width 360 --fps 12` for a fast draft, `--check` for input validation, or `--contact-sheet` to also save representative frames. Renders with the same title get numbered filenames. Audio intermediates and encoded frames belong to each individual render job.
