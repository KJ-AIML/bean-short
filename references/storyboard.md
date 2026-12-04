# Storyboards

A UTF-8 JSON file contains `version: 1`, a `title`, and a nonempty `shots` array. Optional `cast` and `art` arrays share definitions across shots. `pace` ranges from 0.75 to 1.35 and defaults to 1.06. `music` defaults to `true`. The renderer accepts up to 60 shots. It calculates the duration from the synthesized voice.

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
| `camera` | `wide`, `push`, `pull`, `left`, `right`, `detail`. `focusX` and `focusY` set the camera's point of interest. |
| `actors` | Placements with a cast `id`, optional `pose`, `facing`, and movement. |
| `props` | Placements with an artwork `kind`, optional `color`, short `label`, `facing`, and movement. Props paint over the actors in array order. |
| `cue` | A word or phrase spoken in that same shot. The first case- and punctuation-insensitive match starts the action. If omitted, timing starts with the first word. |
| `toX`, `toY`, `toSize` | Animate from the initial placement toward this position or size after the cue. `enter: true` keeps it hidden until the cue. Use a later shot to show a replacement or remove an item. |
| `effect`, `sounds` | Give the shot one visual effect and any timed sound entries such as `{"type":"tap","cue":"knocks"}`. `shot.cue` starts the effect. |
| `label` | A shot-level diagram heading, or a short prop-level label when an object needs identification. |

**Settings** include `harbor`, `workshop`, `forest`, `night`, `space`, `village`, `desert`, `snow`, `lab`, `ocean`, `kitchen`, and `diagram`.

**Cast styles** include `kid`, `maker`, `scholar`, `explorer`, `robot`, `duck`, or a custom art ID. `color` sets the main palette and `accent` sets the secondary color. Poses include `idle`, `point`, `wave`, `think`, `reach`, `cheer`, `surprise`, and `sad`. Use `left` or `right` for facing.

**Props** include `jar`, `cup`, `jug`, `bowl`, `key`, `lantern`, `gear`, `book`, `letter`, `leaf`, `seed`, `tree`, `star`, `moon`, `cloud`, `drop`, `umbrella`, `kite`, `balloon`, `coin`, `clock`, `bell`, `mirror`, `prism`, `crystal`, `box`, `rocket`, `planet`, `boat`, `bridge`, `flower`, `magnet`, `wheel`, `feather`, `light`, `snowflake`, and `rope`.

**Motions** include `still`, `bob`, `float`, `bounce`, `slide`, `spin`, `pulse`, `shake`, `rise`, `fall`, `swing`, and `roll`. **Effects** include `none`, `sparkle`, `rain`, `snow`, `splash`, `streak`, and `dust`. **Sounds** include `chime`, `tap`, `splash`, `whoosh`, `thump`, `rustle`, `quack`, `click`, and `whistle`.

## Original artwork and cutaways

An art definition has a unique `id` and a list of SVG path geometries painted in order inside a 100 by 100 square. Use a silhouette, two or three color regions, and the same dark ink as the cast. Use hex `fill`, `stroke`, and optional stroke `width`. Use `"none"` for an open line or an unoutlined region. Pass the art ID as a cast `style` or a prop `kind`. Each component can have its own cue, movement and size if defined as a separate prop.

```json
{"id":"paper-plane","paths":[
  {"d":"M5 35 L94 12 L57 87 L43 56 Z","fill":"#f7dfaf","stroke":"#342c39","width":3},
  {"d":"M43 56 L94 12 L50 67 Z","fill":"#d2a77e","stroke":"#342c39","width":2}
]}
```

For a mechanism, draw the shell and the moving part separately. In a `diagram` shot, reveal or move the part exactly when it is named. Keep the inside geometry and outer silhouette consistent across the reveal. Check the resulting frame for label overlap. The [pocket-moon example](../examples/pocket-moon.json) uses the same technique with a reflection and ripples.
