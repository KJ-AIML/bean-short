<h1 align="center">Bean Short</h1>

<p align="center"><strong>Turn a story into a narrated bean-head cartoon.</strong><br>
Give Codex a premise, a lesson, or a finished script. Get a vertical MP4 with word-timed captions, music, and sound effects.</p>

<p align="center"><a href="#quick-start">Quick start</a> · <a href="#examples">Examples</a> · <a href="#render-a-script-on-windows">Windows launcher</a></p>

## Quick start

Run this in the project where you make your shorts. The installer requires Git and Node.js 22.20 or newer.

```sh
npx skills add KJ-AIML/bean-short --skill bean-short --agent codex --yes
```

<p align="center">
  <a href="examples/one-drop-too-many.mp4"><img src="assets/one-drop-too-many.webp" width="840" alt="Three frames from One Drop Too Many showing two cartoon characters with a cup, a cutaway of its siphon, and a duck sitting in the spilled water"></a><br>
  <sub><strong>One Drop Too Many</strong> · Watch the 27-second cup lesson.</sub>
</p>

Set up the local renderer, then open the project in Codex and try this prompt. [Rendering setup](#rendering-setup)

```text
$bean-short Make a 25-second cartoon about a fox who borrows the moon to read a letter. Render the MP4.
```

Codex saves the editable `.story.json` and the finished MP4 in your project. The default is 1080 × 1920 at 30 fps with stereo audio.

| Story | Storyboard | Render | Revise |
| :--- | :--- | :--- | :--- |
| Give Codex an idea or narration. | Plan shots, characters, and actions. | Time captions and motion to spoken cues. | Edit a shot or line, then render again. |

## Examples

| Short | What to look for | Files |
| :--- | :--- | :--- |
| **One Drop Too Many** | Milo fills a cup past the line. A cutaway shows how the siphon drains it. | [Watch the lesson](examples/one-drop-too-many.mp4) |
| **Pocket Moon** | A robot drops a coin into a puddle. The ripples start on a spoken cue. | [Watch the short](examples/pocket-moon-preview.mp4) · [Storyboard JSON](examples/pocket-moon.json) |
| **The Getaway Duck** | A duck steals a pie, and the cook chases it down the coast road. The short is directed like a film. It uses close-ups, an over-the-shoulder shot, a whip pan, a scrolling story setting, a fade and a pull-back reveal. | [Watch the short](examples/getaway-duck-preview.mp4) · [Storyboard JSON](examples/getaway-duck.json) |

Render *Pocket Moon* from the project where you ran the install command.

```sh
node .agents/skills/bean-short/scripts/render.cjs .agents/skills/bean-short/examples/pocket-moon.json --out-dir .
```

## Render a script on Windows

Open **Render a Short.cmd** in `.agents/skills/bean-short/` or in the extracted ZIP. Paste the words you want spoken and click **Render MP4**. You can also drop a `.txt` script or a `.json` storyboard on the launcher. Movies go to `Videos/Bean Shorts` by default. [Download the skill ZIP](https://github.com/KJ-AIML/bean-short/raw/refs/heads/main/assets/bean-short.zip)

The form uses Python with Tk. The launcher accepts terminal input when Tk is unavailable.

## Rendering setup

- Put `ffmpeg` and `ffprobe` on `PATH`. The FFmpeg build needs H.264 (`libx264`) and AAC encoders.
- Use an installed English Windows Speech voice or a local Kokoro model. [Voice and model setup](references/runtime.md)
- Bean Short can use the canvas bundled with Codex desktop. If it reports that canvas is missing, install `@napi-rs/canvas` from the same project folder as the skill.

  ```sh
  npm install --no-save --package-lock=false @napi-rs/canvas
  ```

<details>
<summary>Global install, ZIP, and renderer options</summary>

Add `--global` to the install command to use the skill across projects. If you install canvas in a different folder, set `BEAN_SHORT_NODE_MODULES` to that folder's `node_modules` path.

For a manual Codex install, extract the `bean-short` folder into `~/.codex/skills/` or the `skills` folder under your custom `CODEX_HOME`. The renderer works with Node.js 18 or newer when installed without the `skills` CLI. [Download ZIP](https://github.com/KJ-AIML/bean-short/raw/refs/heads/main/assets/bean-short.zip)

The renderer accepts `.txt` narration and `.json` storyboards. Use `--width 360 --fps 12` for a quick draft, `--check` to validate a storyboard, and `--contact-sheet` to inspect representative frames. [Runtime configuration](references/runtime.md) · [Storyboard format](references/storyboard.md)

</details>
