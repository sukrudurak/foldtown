#!/usr/bin/env python3
"""Foldtown soundtrack: paper sound effects, a soft felt-piano tune, an optional British
narrator and burned-in captions, joined to a silent render from capture.py.

  python3 soundtrack.py renders/NAME.cues.json renders/NAME_silent.mp4 [--out film.mp4]
         [--voice] [--captions] [--speaker bf_emma] [--speed 0.92]
         [--bpm 92] [--key C] [--music 0.5] [--sfx 1.0]

--voice     speaks every tl.say() line (needs setup_voice.sh once; model in $FOLDTOWN_TTS
            or ~/foldtown-tts). The music dips under the voice.
--captions  burns the same lines into the picture (for silent autoplay on X and LinkedIn).
Sound cue names: pop, fold, roof, tick, whoosh, flip, chime. Unknown names play 'pop'.
Loudness ends at about -16 LUFS for phones and social media.
"""
import argparse, hashlib, json, os, subprocess, sys, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(os.path.dirname(HERE), 'kit', 'fonts')
rnd = np.random.default_rng(3)


def lp(x, cut):
    a = np.exp(-2 * np.pi * cut / SR)
    try:
        from scipy.signal import lfilter
        return lfilter([1 - a], [1, -a], x)
    except ImportError:
        y = np.empty_like(x); s = 0.0
        for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
        return y


def hp(x, cut): return x - lp(x, cut)


def env(n, att, dec):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(att, 1e-4)) * np.exp(-t / dec)


def paper_flap(length=0.16, bright=2600, thump=95, amt=1.0):
    n = int(length * SR); noise = rnd.standard_normal(n)
    flap = hp(lp(noise, bright), 300) * env(n, 0.004, length / 4)
    t = np.arange(n) / SR
    low = np.sin(2 * np.pi * thump * t * (1 - 0.3 * t / length)) * env(n, 0.002, 0.035)
    return (flap * 0.6 + low * 0.5) * amt


def whoosh(length=0.55):
    n = int(length * SR); noise = rnd.standard_normal(n)
    t = np.arange(n) / n
    return hp(lp(noise, 1400), 200) * np.sin(np.pi * t) ** 2 * 0.25


def bell(freqs, length=1.6):
    n = int(length * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for k, f in enumerate(freqs):
        d = int(k * 0.11 * SR)
        tone = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3)) * env(n, 0.002, 0.45)
        out[d:] += tone[:n - d] * 0.22
    return out


SFX = {
    'pop': lambda: paper_flap(0.18, 2600, 95, 0.9), 'fold': lambda: paper_flap(0.12, 2000, 120, 0.45),
    'roof': lambda: paper_flap(0.16, 3200, 80, 0.7), 'tick': lambda: paper_flap(0.06, 4200, 180, 0.22),
    'whoosh': lambda: whoosh(), 'flip': lambda: paper_flap(0.2, 2400, 90, 0.8),
    'chime': lambda: bell([1046.5, 1318.5, 1568.0]),
}
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def felt_piano(freq, length, vel=0.5):
    n = int(length * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for h, a in enumerate([1, 0.45, 0.18, 0.08], 1):
        x += a * np.sin(2 * np.pi * freq * h * t * (1 + 0.0004 * h * h)) * np.exp(-t * (1.6 + h * 0.9))
    x *= np.minimum(1, t / 0.012)
    return lp(x, 2200) * vel


def music(duration, bpm=92, key='C'):
    root = 261.63 * 2 ** (NOTE[key.upper()] / 12)
    hz = lambda semi: root * 2 ** (semi / 12)
    beat = 60 / bpm; n = int((duration + 3) * SR); out = np.zeros(n)
    chords = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]
    melody = [12, None, 11, 7, 9, None, 7, 4, 5, None, 4, 0, 2, None, 4, 7]
    step, i = beat / 2, 0
    while i * step < duration + 0.5:
        ch = chords[int(i * step / (beat * 4)) % 4]
        semi = ch[[0, 1, 2, 1][i % 4]] - 12 + (12 if i % 8 >= 4 else 0)
        s = int(i * step * SR); tone = felt_piano(hz(semi), 1.6, 0.28); out[s:s + len(tone)] += tone[:n - s]
        if i % 2 == 0:
            m = melody[(i // 2) % len(melody)]
            if m is not None and i * step > 1.0:
                tone = felt_piano(hz(m), 1.8, 0.33); out[s:s + len(tone)] += tone[:n - s]
        if i % 8 == 0:
            tone = felt_piano(hz(ch[0] - 24), 2.4, 0.3); out[s:s + len(tone)] += tone[:n - s]
        i += 1
    out = out[:int(duration * SR)]
    fade = int(1.5 * SR); out[-fade:] *= np.linspace(1, 0, fade); out[:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    return out


# ------------------------------------------------------------------ narrator
def tts_dir():
    return os.environ.get('FOLDTOWN_TTS', os.path.expanduser('~/foldtown-tts'))


def narrate(lines, speaker, speed, cache):
    """Returns [(t, samples)] at SR, one clip per line (cached by text)."""
    d = tts_dir()
    model, voices = os.path.join(d, 'kokoro-q8.onnx'), os.path.join(d, 'voices.bin')
    if not (os.path.exists(model) and os.path.exists(voices)):
        sys.exit(f'Narrator voice not set up. Run: bash {HERE}/setup_voice.sh  (or set FOLDTOWN_TTS)')
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = None; os.makedirs(cache, exist_ok=True); out = []
    for ln in lines:
        key = hashlib.md5(f"{speaker}|{speed}|{ln['text']}".encode()).hexdigest()[:12]
        f = os.path.join(cache, key + '.wav')
        if not os.path.exists(f):
            k = k or Kokoro(model, voices)
            s, sr = k.create(ln['text'].replace('’', "'"), voice=speaker, speed=speed, lang='en-gb')
            raw = f + '.raw.wav'; sf.write(raw, s, sr)
            # warm, close narrator: a little body, no rumble, a hint of room
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af',
                            'highpass=f=70,equalizer=f=220:t=q:w=1:g=1.5,aecho=0.8:0.5:35:0.06,loudnorm=I=-16:TP=-1.5',
                            '-ar', str(SR), '-ac', '1', f], check=True)
            os.remove(raw)
        with wave.open(f) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float64) / 32768
        out.append((ln['t'], x, ln['text']))
    return out


def ass_time(t):
    t = max(0, t); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def write_captions(clips, w, h, path, dur):
    size = round(min(w, h) * (0.052 if h > w else 0.046))
    margin = round(h * (0.075 if h > w else 0.06))
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Fredoka Light,{size},&H001E2A3A,&H001E2A3A,&H00E2F4FB,&H8028446B,1,0,0,0,100,100,0.5,0,1,{max(5, size // 6)},{max(2, size // 14)},2,{round(w * 0.08)},{round(w * 0.08)},{margin},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    for i, (t, x, text) in enumerate(clips):
        end = t + len(x) / SR + 0.25
        if i + 1 < len(clips): end = min(end, clips[i + 1][0] - 0.05)
        ev.append(f"Dialogue: 0,{ass_time(t)},{ass_time(min(end, dur))},Cap,,0,0,0,,{{\\fad(120,120)}}{text}")
    open(path, 'w').write(head + '\n'.join(ev) + '\n')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cues'); ap.add_argument('video'); ap.add_argument('--out')
    ap.add_argument('--voice', action='store_true'); ap.add_argument('--captions', action='store_true')
    ap.add_argument('--speaker', default='bf_emma'); ap.add_argument('--speed', type=float, default=0.92)
    ap.add_argument('--bpm', type=float, default=92); ap.add_argument('--key', default='C')
    ap.add_argument('--music', type=float, default=0.5); ap.add_argument('--sfx', type=float, default=1.0)
    a = ap.parse_args()
    info = json.load(open(a.cues)); dur = info['duration']; start = info.get('start', 0)
    lines = [dict(l, t=l['t'] - start) for l in info.get('lines', []) if 0 <= l['t'] - start < dur]
    n = int(dur * SR)
    mus = music(dur, a.bpm, a.key) * a.music
    fx = np.zeros(n)
    for c in info['cues']:
        t = c['t'] - start
        if 0 <= t < dur:
            snd = SFX.get(c['name'], SFX['pop'])() * a.sfx
            s = int(t * SR); e = min(n, s + len(snd)); fx[s:e] += snd[:e - s]
    voice = np.zeros(n); clips = []
    if (a.voice or a.captions) and lines:
        clips = narrate(lines, a.speaker, a.speed, os.path.join(os.path.dirname(os.path.abspath(a.cues)), 'voice-cache'))
        for i, (t, x, text) in enumerate(clips):
            end = t + len(x) / SR
            nxt = clips[i + 1][0] if i + 1 < len(clips) else dur
            print(f"  {t:5.1f}s - {end:5.1f}s  {text}" + ("   <-- runs into the next line or the end: move it or shorten it" if end > nxt else ""))
            if a.voice:
                s = int(t * SR); e = min(n, s + len(x)); voice[s:e] += x[:e - s]
        if a.voice:   # music dips to 35% under the voice, with soft edges
            gate = (np.abs(voice) > 0.01).astype(float)
            k = int(0.35 * SR); gate = np.convolve(gate, np.ones(k) / k, mode='same'); gate = np.clip(gate * 3, 0, 1)
            mus *= 1 - 0.65 * gate
            fx *= 1 - 0.3 * gate
    mix = mus + fx + voice * 1.15
    d = int(0.012 * SR)
    right = np.concatenate([np.zeros(d), (mus + fx)[:-d]]) + voice * 1.15
    st = np.stack([mix, right * 0.97 + mix * 0.03], 1)
    st /= max(1e-6, np.abs(st).max()) / 0.85
    base = os.path.splitext(a.video)[0]
    wav = base + '_audio.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
    out = a.out or a.video.replace('_silent', '')
    if out == a.video: out = base + '_sound.mp4'
    vf = []
    if a.captions and clips:
        pr = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', a.video], capture_output=True, text=True)
        vw, vh = (int(x) for x in pr.stdout.strip().split(','))
        ass = base + '_captions.ass'; write_captions(clips, vw, vh, ass, dur)
        vf = ['-vf', f"subtitles={ass}:fontsdir={FONTS}", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p']
    else:
        vf = ['-c:v', 'copy']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.video, '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', *vf,
                    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    print(out)


if __name__ == '__main__':
    main()
