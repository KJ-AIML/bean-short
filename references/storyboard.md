# Storyboards

A UTF-8 JSON file contains `version: 1`, a `title`, and a nonempty `shots` array. Optional `cast`, `art` and `sets` arrays share definitions across shots. `pace` ranges from 0.75 to 1.35 and defaults to 1.06. `music` defaults to `true`. The renderer accepts up to 60 shots. It calculates the duration from the synthesized voice.

```json
{
  "version": 1,
  "title": "The Spare Key",
  "cast": [{"id":"nia","name":"Nia","style":"explorer","color":"#4b9191","accent":"#efb762"}],
  "shots": [{
    "say":"Nia turns the key. The lantern lights up.",
    "set":"workshop", "camera":"push",
    "actors":[{"id":"nia","x":0.24,"y":0.54,"pose":"reach","cue":"turns"}],
    "props":[{"kind":"key","x":0.44,"y":0.55,"size":0.17,"motion":"spin","cue":"turns"},
             {"kind":"lantern","x":0.71,"y":0.51,"size":0.38}],
    "effect":"sparkle","cue":"lights up",
    "sounds":[{"type":"click","cue":"key"},{"type":"chime","cue":"lights up"}]
  }]
}
```

## Frames and movement

The portrait frame is 720 by 1280 design units. Positions `x` and `y` run from 0 to 1, left to right and top to bottom. The anchor is the center of the illustration. A `size` of 0.5 gives a design span of 360 pixels. Start human actors around `y: 0.54`, `size: 0.7`. The opening title uses the top of the picture. Captions appear near the bottom. Position important work between them. A second actor can face inward from the other side.

| Field | Meaning |
| --- | --- |
| `say`, `set` | Required shot narration and setting. |
| `camera` | A preset (`wide`, `push`, `pull`, `left`, `right`, `detail`) or a cinematic camera object (see *Cinematic direction*). `focusX` and `focusY` set a preset's point of interest. |
| `transition` | `dissolve` (default), `cut`, `whip`, or `fade`. |
| `actors` | Placements with a cast `id`, optional `pose`, `facing`, and movement. |
| `props` | Placements with an artwork `kind`, optional `color`, short `label`, `facing`, and movement. Props paint over the actors in array order. |
| `cue` | A word or phrase spoken in that same shot. The first case- and punctuation-insensitive match starts the action. If omitted, timing starts with the first word. |
| `toX`, `toY`, `toSize` | Animate from the initial placement toward this position or size after the cue. `enter: true` keeps it hidden until the cue. Use a later shot to show a replacement or remove an item. |
| `effect`, `sounds` | Give the shot one visual effect and any timed sound entries such as `{"type":"tap","cue":"knocks"}`. `shot.cue` starts the effect. |
| `label` | A shot-level diagram heading, or a short prop-level label when an object needs identification. |

**Settings** include `harbor`, `workshop`, `forest`, `night`, `space`, `village`, `desert`, `snow`, `lab`, `ocean`, `kitchen`, and `diagram`.

**Cast styles** include `kid`, `maker`, `scholar`, `explorer`, `robot`, `duck`, or a custom art ID. `color` sets the main palette and `accent` sets the secondary color. Poses include `idle`, `point`, `wave`, `think`, `reach`, `cheer`, `surprise`, and `sad`. Use `left` or `right` for facing, or `away` to show a human's or robot's back.

**Props** include `jar`, `cup`, `jug`, `bowl`, `key`, `lantern`, `gear`, `book`, `letter`, `leaf`, `seed`, `tree`, `star`, `moon`, `cloud`, `drop`, `umbrella`, `kite`, `balloon`, `coin`, `clock`, `bell`, `mirror`, `prism`, `crystal`, `box`, `rocket`, `planet`, `boat`, `bridge`, `flower`, `magnet`, `wheel`, `feather`, `light`, `snowflake`, and `rope`.

**Motions** include `still`, `bob`, `float`, `bounce`, `slide`, `spin`, `pulse`, `shake`, `rise`, `fall`, `swing`, and `roll`. **Effects** include `none`, `sparkle`, `rain`, `snow`, `splash`, `streak`, and `dust`. **Sounds** include `chime`, `tap`, `splash`, `whoosh`, `thump`, `rustle`, `quack`, `click`, and `whistle`.

## Cinematic direction

The stage above is composed first. A cinematic camera then frames part of it like a film lens. It can crop to a face, travel across the set, or cut on a word. The camera string presets still work. Use an object for direction.

```json
"camera": {
  "start": {"on":"theo","part":"face","zoom":1.7,"at":[0.32,0.5]},
  "end":   {"x":0.7,"y":0.54,"zoom":2.0},
  "moves": [{"cue":"gone","on":"duck","zoom":1.9,"duration":0.45,"ease":"snap"},
            {"cue":"ducklings","cut":true,"zoom":1}],
  "shake": 0.35
}
```

| Field | Meaning |
| --- | --- |
| `start`, `end` | Framings at the beginning and end of the shot. `end` glides across the whole shot, as in a dolly or slow push. Omit both for the full stage. |
| `moves` | Up to 12 reframings, each starting on a spoken `cue`. `cut: true` jumps instantly, for an edit inside a line. Otherwise the camera moves over `duration` seconds with `ease` `smooth`, `snap` (a fast crash-zoom that settles) or `linear`. |
| `shake` | 0–1 handheld energy for chases, panic and impacts. |
| `base` | The underlying stock camera move, default `wide`. |

A framing contains `x`, `y` (stage point, 0–1), `zoom` (1–6), `roll` (degrees, ±25, a dutch angle), and `at` (`[screenX, screenY]` where that point lands, default centered). `on` follows an actor `id` or prop `kind` in this shot, even while it moves. `part` is `face`, `body` or `feet`. With `on`, the zoom is chosen automatically unless you set it. A `face` framing gives a close-up. Fields a move omits carry over from the framing before it. The frame never leaves the stage, so a deep zoom near an edge slides inward.

Typical shots: **establishing** `{"start":{"zoom":1},"end":{"zoom":1.15}}` · **close-up reaction** `{"start":{"on":"nika","part":"face"}}` · **over the shoulder** actor `facing:"away"` large in the foreground, `{"start":{"on":"nika","part":"face","at":[0.3,0.5]},"end":{"x":0.75,"zoom":2}}` · **reveal** `{"start":{"on":"duck","zoom":2.4},"moves":[{"cue":"ducklings","zoom":1,"x":0.5,"y":0.5}]}` · **insert** `{"start":{"on":"key","zoom":3}}`.

`transition` controls how a shot begins: `dissolve` (default), `cut`, `whip` (a fast sideways pan from the previous shot), or `fade` (dip through black). Prefer `cut` between angles in the same scene. Use `whip` for sudden action and `fade` for a passage of time.

An actor's `facing` also accepts `away`. Humans and robots then show their backs, which suits over-the-shoulder shots, a character watching something in the distance, or walking away (`toY`, `toSize`). Ducks and custom art keep their side view.

A shot `label` is drawn as a large serif heading across the top, as in a diagram title.

### Story settings

When no stock setting fits, add a story `sets` entry and use its `id` as a shot's `set`. A setting is a sky gradient plus layers of your own `art`, painted back to front.

```json
"sets": [{"id":"coast-road","sky":["#f2c98d","#f8e6c2"],"layers":[
  {"art":"hills","x":0.5,"y":0.43,"w":1.4,"h":0.2,"depth":0.1,"scroll":-0.05,"repeat":true},
  {"art":"road","x":0.5,"y":0.76,"w":1.0,"h":0.34,"depth":0.9,"scroll":-1.3,"repeat":true},
  {"art":"posts","x":0.5,"y":0.9,"w":0.9,"h":0.22,"depth":1,"scroll":-2.2,"repeat":true,"front":true}]}]
```

| Layer field | Meaning |
| --- | --- |
| `art` | An art ID. Its 100 × 100 drawing is stretched to `w` × `h`, given as fractions of the frame width and height. `h` defaults to a square. |
| `x`, `y` | The layer center. |
| `depth` | From 0 (far away, barely moves when the camera moves) to 1 (moves with the actors). |
| `scroll`, `repeat` | `scroll` slides the layer sideways in frame widths per second. Negative values slide it left, as when the vehicle moves right. `repeat` tiles it seamlessly. Draw tiles whose left and right edges match. |
| `front` | Paint over the actors. Use it for a dashboard, a window frame, a cart side, or roadside posts. |
| `bob` | A bounce in design pixels, for a rattling vehicle. |
| `dark` | Set it on the setting for light labels and headings. |

For an interior, such as a car, a train or a cockpit, paint the outside view as scrolling layers. Paint the cabin as a still layer with its windows left open. Put the seats or dashboard in `front` layers, so the passengers sit inside the vehicle.

## Original artwork and cutaways

An art definition has a unique `id` and a list of SVG path geometries painted in order inside a 100 by 100 square. Use a silhouette, two or three color regions, and the same dark ink as the cast. Use hex `fill`, `stroke`, and optional stroke `width`. Use `"none"` for an open line or an unoutlined region. Pass the art ID as a cast `style` or a prop `kind`. Each component can have its own cue, movement and size if defined as a separate prop.

```json
{"id":"paper-plane","paths":[
  {"d":"M5 35 L94 12 L57 87 L43 56 Z","fill":"#f7dfaf","stroke":"#342c39","width":3},
  {"d":"M43 56 L94 12 L50 67 Z","fill":"#d2a77e","stroke":"#342c39","width":2}
]}
```

For a mechanism, draw the shell and the moving part separately. In a `diagram` shot, reveal or move the part exactly when it is named. Keep the inside geometry and outer silhouette consistent across the reveal. Check the resulting frame for label overlap. The [pocket-moon example](../examples/pocket-moon.json) uses the same technique with a reflection and ripples.
