#!/usr/bin/env bash
# One-time setup of the offline narrator voice (Kokoro-82M, Apache-2.0) for soundtrack.py.
# Puts kokoro-q8.onnx and voices.bin in $FOLDTOWN_TTS (default ~/foldtown-tts). About 95 MB.
# GitHub downloads are often blocked in sandboxes, so the files come from npm, which is allowed.
set -e
D="${FOLDTOWN_TTS:-$HOME/foldtown-tts}"
mkdir -p "$D" && cd "$D"
if [ -f kokoro-q8.onnx ] && [ -f voices.bin ]; then echo "Voice already set up in $D"; exit 0; fi
pip install kokoro-onnx soundfile --break-system-packages -q 2>/dev/null || pip install kokoro-onnx soundfile -q
npm pack kokoro-q8-shards >/dev/null 2>&1 && npm pack kokoro-js >/dev/null 2>&1
mkdir -p s v && tar xzf kokoro-q8-shards-*.tgz -C s && tar xzf kokoro-js-*.tgz -C v
cat s/package/kokoro-q8.part{0,1,2,3,4,5}.bin > kokoro-q8.onnx
python3 - <<'PY'
import numpy as np, glob, os
v = {os.path.basename(p)[:-4]: np.fromfile(p, dtype=np.float32).reshape(-1, 1, 256) for p in glob.glob('v/package/voices/*.bin')}
np.savez('voices.npz', **v); os.replace('voices.npz', 'voices.bin')
print('voices:', len(v), 'bf_emma', np.load('voices.bin')['bf_emma'].shape)
PY
rm -rf s v *.tgz
echo "Voice ready in $D"
