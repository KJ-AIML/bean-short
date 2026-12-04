# Bean Short

Give Codex a story and it will render a vertical bean-head cartoon with English narration, word-timed captions, music, and sound effects. The default movie is a 1080 × 1920 MP4 at 30 fps.

**[Download the skill ZIP](https://github.com/KJ-AIML/bean-short/raw/refs/heads/main/assets/bean-short.zip)** · **[Watch the 27-second cup lesson](examples/one-drop-too-many.mp4)**

## Make a short from a story idea

1. Extract the ZIP into `~/.codex/skills/`. The installed file should be `~/.codex/skills/bean-short/SKILL.md`. If you set `CODEX_HOME`, extract into its `skills` directory.
2. Open a new Codex chat in the folder where you want the movie. Send a prompt like this.

   > $bean-short Make a 25-second cartoon about a fox who borrows the moon to read a letter. Render the MP4.

Codex writes an editable storyboard and renders the movie. To revise it, ask for the change in the same chat and render again.

## Render a finished script on Windows

Double-click **Render a Short.cmd**, paste the words you want spoken, and click **Render MP4**. You can also drop a `.txt` narration or a `.json` storyboard onto the launcher. Finished movies go to `Videos/Bean Shorts` by default.

Rendering uses Node.js 18 or newer, `@napi-rs/canvas`, FFmpeg with `ffprobe`, and a local English voice. Windows Speech works on Windows. Kokoro is an option when its model is installed. [Runtime setup](references/runtime.md)

## Try the included storyboard

*Pocket Moon* is an 11-second example. Open its JSON to see how a drawing or sound cue can enter on a particular spoken word. [Watch Pocket Moon](examples/pocket-moon-preview.mp4) · [Read the storyboard](examples/pocket-moon.json) · [Storyboard format](references/storyboard.md)

From the repository root, render your own copy with this command.

```sh
node scripts/render.cjs examples/pocket-moon.json --out-dir .
```
