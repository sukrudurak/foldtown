---
name: foldtown
description: Use when the user wants a pop-up paper book film, scene, lesson intro or game world (cardstock pieces folding up on hinges, amber shadows, macro-lens blur, optional narrator and captions) made with our own kit, or names Foldtown.
---

# Foldtown

Foldtown is our own kit for **pop-up paper diorama films and scenes**, written from scratch in three.js. Printed cardstock pieces lie flat on a printed page, then fold up on hinges with a springy bounce. A low golden sun gives long amber shadows, a macro lens keeps only a narrow band in focus, and windows and lamps glow at dusk. A warm British narrator and paper-sticker captions can explain each part. It renders on the CPU (no GPU): about 0.8 to 1 second per frame at 720x1280.

Credit: Foldtown was made by Sukru Durak with Claude. The look was inspired by ValueTheater's (@valuetheater) orange-grove pop-up film and the ideas in xikhar's papercraft skill. No code from either is used here. Narrator: Kokoro-82M (Apache-2.0), voice bf_emma. Font: Fredoka (OFL). Put a credit line like this in the post or description when sharing a film.

Other skills: `papercraft-popup` wraps xikhar's own kit (download needed). Use Foldtown when the user asks for our own kit, wants it quick and offline, or names Foldtown.

## Folder

```
SKILL.md
kit/popup-kit.js     stage + light moods + bloom + macro lens, paper textures with glow maps,
                     card, hinge, popBox, popHouse (gable), timeline (pop/build/cue/say),
                     cameraPath (sway, fov), pullIn, walker, dust, expose
kit/parts.js         parts library (below)
kit/three.module.min.js   three.js r170 (MIT)    kit/fonts/  Fredoka woff2 (page) + ttf (captions)
scripts/capture.py   stills and video (headless Chrome, software WebGL); writes NAME.cues.json
scripts/soundtrack.py  paper sounds, felt-piano tune, --voice narrator, --captions
scripts/setup_voice.sh one-time narrator setup (about 95 MB, from npm)
examples/how-a-computer-works/  31 s film with every feature; copy it as a starting point
```

**Parts library** (`parts.js`): nature `tree`, `pine`, `bush`, `flowers`, `cloud`, `hillRow` (backdrop hills with printed orchards), `orchardRow`; furniture `signpost`, `banner` (bulbs glow at dusk), `lamp` (bulb glows + `userData.light`), `fence`, `stoneWall`, `arrowSign`; characters `person`, `robot` (legs, arms and antenna swing on hinges; `userData.pose(t, moving)`; `userData.hand` holds things); roof toppers `chimney`, `smokeSwirl` (spin it), `archDome` (ribs fold up in turn); faces `facade`, `gableFacade`, `plain` (all with windows that glow), `roofTex`, `tileRoof`.

## The twelve paper rules

1. **Everything is cardstock.** Pieces have thickness and a thin brown line along the cut edge.
2. **Matte paper, low warm side light.** Shadows are **amber, never grey**. Use the `golden` mood by default; long shadows sell the scale.
3. **3 to 5 flat colours per piece**, like layered printing (use `INK`). Grain is added for you.
4. **Macro lens.** A narrow band of focus that follows the camera's look-at point. `aperture` 0.8 (wide) to 1.6 (close-ups).
5. **Motion only rotates on hinges or axles**: pieces fold up, roofs swing in, domes rise rib by rib, smoke swirls and gears spin, robot legs swing. Allow **one** story exception: a character or token travelling the roads.
6. **Every piece starts flat** on the page and folds up when the story reaches it.
7. **Build in a ripple**: nearest first, then outward (sort by distance); a building wall by wall, roof last.
8. **The ground is a printed page**; roads and grass are drawn in its texture. Put `hillRow`/`orchardRow` strips far behind for depth.
9. **Text is printed on boards** in the rounded font, big enough for a phone.
10. **One subject at a time.** The camera eases between planned stops with a gentle sway.
11. **Every pop has a soft paper sound**; music is gentle felt piano; the narrator speaks short sentences.
12. **Check stills before the film.**

## Workflow

1. **Plan the story** in 5 to 7 beats (one idea each, 4 to 5 s apart for a narrated film). Write the narrator line for each beat: one or two short sentences, British English, about 2.5 words per second. Sketch the layout in (x, z) units: a building about 2 wide, the town within about x -4.5..4.5, z -5..7, backdrop strips at z -6 to -12.
2. **Project folder** with the kit beside the scene:
   ```sh
   SK=<this skill's folder>; P=/home/claude/myfilm
   mkdir -p $P/scene && cp -r $SK/kit $P/kit && cp $SK/examples/how-a-computer-works/* $P/scene/
   sed -i "s#'../../kit/#'../kit/#g" $P/scene/scene.js
   ```
   Then rewrite `scene/scene.js` for the new topic (keep the structure: ground, stage, parts, timeline, camera, renderAt, expose).
3. **Stills first**: `python3 $SK/scripts/capture.py $P/scene/index.html stills 1 5 9 14 19 24 30` (add `--size square` to check that shape). Make a contact sheet, check the list below, fix, repeat. Send the user 2 to 3 stills if they are around.
4. **Voice (once per session, if narrated):** `bash $SK/scripts/setup_voice.sh`.
5. **Film**: `python3 $SK/scripts/capture.py $P/scene/index.html video [--size square]` in the background. A 31 s film: about 10 min vertical (720x1280), about 13 min square (1080x1080). `--size reel-hd` (1080x1920) only when asked.
6. **Sound, voice and captions**: `python3 $SK/scripts/soundtrack.py $P/scene/renders/scene.cues.json $P/scene/renders/scene_silent.mp4 --voice --captions --out "Title - Foldtown.mp4"`. It prints each line's start and end and warns if a line runs into the next: move the `tl.say` time or shorten the line, then run soundtrack.py again (no re-render needed if only `t` in the cues file changes: edit the json).
7. **Check the film**: frames every 2 to 3 s, loudness about -16 LUFS, captions readable. Deliver with SendUserFile and offer the project as a zip.

## Formats

- **Vertical 9:16** (`reel`, 720x1280): Reels, TikTok, Shorts. Narrow: keep subjects central, move back for banners.
- **Square 1:1** (`square`, 1080x1080): best for LinkedIn and good on X. Use `pullIn()` on the wide opening and ending shots (see the example's `WIDE` block).
- **Landscape 16:9** (`wide`, 1280x720): YouTube, slides. Also use `pullIn()`.
- Always burn in captions for social posts: most people watch without sound.

## Kit API (short)

- `stage({canvas, width, height, ground, fov, mood})` → `S`: `scene, camera, key, hemi`, `S.mood(a, b, p)` blends `MOODS.day | golden | dusk` (or your own objects: sun, colours, glow, bloom, exposure), `S.render({focus, aperture, time})`.
- `paperArt(wPx, hPx, draw, {edge, cut, grain, glow})`: `glow(g, W, H)` paints the parts that light up at night. `setGlow(v)` lights them all (moods do this).
- `card(tex, w, h, {thick, anchor})`, `hinge(piece, {fold})` with `userData.set(p)`.
- `popBox(w, h, d, faces)` (flat roof; `userData.top` holds domes and chimneys, shown once the roof closes), `popHouse(w, h, d, ridge, faces)` (gable roof panels swing in to the ridge).
- `timeline()`: `tl.pop(t, hinge, dur, sound)`, `tl.build(t, building, dur)`, `tl.at(t, dur, p => …)`, `tl.cue(t, name)`, `tl.say(t, text)`.
- `cameraPath(keys, {sway})` with keys `{t, pos, look, aperture, fov}` → `(t, cam) => view`; `pullIn(cam, view, k)`.
- `walker(points).place(obj, p)` moves a character along a road; `dust(scene, opts).userData.update(t)` floats glowing paper dust.
- `expose({duration, tl, renderAt})` at the end of the scene.

## Lessons already learned (do not repeat)

- **Colour**: the lens pass ends with three's tone-mapping and colour-space includes, or everything looks muddy brown. Keep them if you edit the shader.
- **Light leaks**: side walls are longer than the depth by 2 x thickness, or sun leaks through the corners as a bright line.
- **Toppers**: things on a roof go in `building.userData.top`, or they float flat in the air before the walls rise.
- **Flat pieces show** in wide shots. Two pieces lying in one spot overlap: give each its own spot, or show each only in its part of the film (`visible` in a `tl.at` track, like the title and finale).
- **Track order**: a later `tl.at` track overrides an earlier one in the same frame.
- **Foreground blockers**: check close-up stills for a roof or sign between camera and subject; move the camera sideways.
- **Covered text**: an icon drawn over a label hides it, and cream on cream disappears. Put a dark plate behind keys and icons; keep labels clear of icons and windows.
- **Too yellow**: golden light plus the warm grade can get syrupy. Keep the sun colour pale (`#ffd8a6`) and exposure about 1.0.
- **Narrator**: lines longer than about 12 words run into the next beat; split them. No comma before "and" or "but".
- **Captions font**: libass knows the font as "Fredoka Light" (Bold) from `kit/fonts/*.ttf`; the style is dark ink with a cream cut-paper outline.

## Teaching ideas

15 to 35 s lesson intros: how a computer works, client and server, a database as a library, the game loop, packets travelling between towns, the water cycle, a story setting. Keep each label to one or two words plus a short line.
