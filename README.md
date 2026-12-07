# Foldtown

**Pop-up paper films, made entirely in code.** No image AI, no GPU, no 3D software.

Foldtown is an agent skill (for Claude, Claude Code, Codex, Cursor and other agents) that turns a short story into a pop-up book film. Printed cardstock pieces lie flat on a paper page, then fold up on hinges with a springy bounce. A low golden sun casts long amber shadows, a macro lens keeps a narrow band in focus, and at dusk the windows and lamps glow. A warm British narrator and paper-sticker captions can explain each part, which makes it great for lesson intros.

![Foldtown preview](media/preview.gif)

**Example film:** [How a computer works (square, 31 s, with narrator)](media/how-a-computer-works-square.mp4)

| | |
|---|---|
| ![A gable-roof library with Bit the robot](media/still-storage.jpg) | ![The town at dusk with glowing windows](media/still-dusk.jpg) |

## Install

**Any agent (skills CLI):**

```sh
npx skills add sukrudurak/foldtown
```

**Claude Code (plugin):**

```
/plugin marketplace add sukrudurak/foldtown
/plugin install foldtown@foldtown
```

**Claude app:** download `foldtown.skill` from the [latest release](https://github.com/sukrudurak/foldtown/releases/latest) and add it as a skill.

## Use it

Ask your agent something like:

> Make a Foldtown film about how a web page loads, square for LinkedIn, with narrator and captions.

The skill plans the story beats, builds the paper town, checks stills, renders the film and adds the sound. A 30-second film takes about 10 to 13 minutes to render on a normal CPU.

**Needs:** Python 3 with Playwright (Chromium), numpy and Pillow; ffmpeg with libass; Node/npm (only for the one-time narrator setup, about 95 MB).

## What is inside

```
skills/foldtown/
  SKILL.md              the instructions the agent follows (12 paper rules, workflow, lessons learned)
  kit/popup-kit.js      stage, light moods, bloom, macro lens, cards, hinges, pop-up buildings,
                        timeline, camera paths, walking characters, floating dust
  kit/parts.js          parts library: trees, hills, orchards, houses, domes, chimneys, smoke,
                        signs, banners, lamps, fences, people and Bit the robot
  scripts/capture.py    stills and videos in any shape (9:16, 1:1, 16:9)
  scripts/soundtrack.py paper sound effects, felt-piano music, narrator voice and captions
  scripts/setup_voice.sh  one-time offline narrator setup
  examples/how-a-computer-works/  the example film's scene
```

## The paper rules (short version)

Everything is cardstock with thin brown cut edges. Light is low and warm, and shadows are amber, never grey. Each piece uses 3 to 5 flat colours. Motion only rotates on hinges or axles. Every piece starts flat and folds up when the story reaches it. Check stills before rendering the film.

## Credits

Foldtown was made by **Sukru Durak** ([sukrubejan.com](https://sukrubejan.com)) with Claude.

The look was inspired by **ValueTheater**'s ([@valuetheater](https://x.com/valuetheater)) orange-grove pop-up film and the ideas in **xikhar**'s [papercraft](https://github.com/xikhar/papercraft) skill. No code from either is used here: go and see their work too.

- [three.js](https://threejs.org) (MIT)
- [Fredoka](https://github.com/hafontia/Fredoka-One) font (SIL OFL 1.1)
- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) narrator voice, `bf_emma` (Apache 2.0), run with kokoro-onnx

## Licence

MIT for Foldtown's own code. Third-party files keep their own licences (see [LICENSE](LICENSE)).
