---
name: bean-short
description: Turn a story idea, lesson, or finished narration into a rendered vertical bean-head cartoon MP4 with illustrated scenes, local English voiceover, word-timed captions, music, and sound effects. Use when the user wants to make or revise a short in this style.
---

# Bean-Head Cartoon Shorts

Deliver a watchable MP4 in the user's workspace. A premise is enough to begin. For a premise, write a concrete opening action, a turn that changes what the audience expects, and a visible payoff. Follow the requested length. Around 60–90 spoken words works well for a quick short. For finished narration, preserve the user's words and divide them at action or reaction beats.

1. Read [the storyboard format](references/storyboard.md). Create a fresh `<title>.story.json` in the working project. Pick settings and a consistent cast for *this* story. Put its important objects and actions on screen. Draw a new character, animal, or mechanism with `art.paths` when the stock artwork would change the story. The [pocket-moon example](examples/pocket-moon.json) shows a custom reflection and a timed reveal.
2. Stage each shot around the visible action. Use the exact spoken word for a reveal, movement, or sound cue. Give a mechanism its own `diagram` shot when the inside matters. Keep one visual focus as the camera moves. Reuse character and art IDs across the film.
3. Resolve the skill directory from this `SKILL.md`. Run `node "<skill-dir>/scripts/render.cjs" "<story>.story.json" --out-dir "<working-project>"`. This one command records speech, times the words, animates the shots, mixes the soundtrack, and verifies the MP4. Continue through the completed render. Output names are collision-safe. For a revision, edit the storyboard and rerender.
4. To inspect a complicated sequence, add `--contact-sheet` and check the poses and reveals. `--check` validates a storyboard without rendering. Link the completed movie in the reply. The JSON is an editable source for later changes.

The Windows launcher **Render a Short.cmd** accepts pasted narration, a dropped `.txt` file, or an authored `.json` storyboard. Its offline text mode speaks the supplied words and stages recognized characters, objects and settings. Use authored JSON in the Codex workflow for original artwork or when developing a one-line idea into a full story. The launcher saves to **Videos/Bean Shorts** by default. See [runtime setup](references/runtime.md) when moving to another computer or when a dependency is missing.
