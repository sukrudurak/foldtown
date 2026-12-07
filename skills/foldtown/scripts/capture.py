#!/usr/bin/env python3
"""Render a Foldtown scene to stills or a video, with headless Chrome.

  python3 capture.py PAGE.html stills 2 6.5 12        -> PNG frames at those seconds
  python3 capture.py PAGE.html video [--from 0 --to 22] [--fps 24]
  options: --size reel|square|wide|WxH (default reel = 720x1280), --out DIR

The page must call expose() from kit/popup-kit.js (window.__scene.setTime).
WebGL runs in software here (SwiftShader); no GPU is needed.
A file NAME.cues.json is written next to videos: use it with soundtrack.py.
"""
import argparse, base64, functools, http.server, json, os, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

SIZES = {"reel": (720, 1280), "reel-hd": (1080, 1920), "square": (1080, 1080), "wide": (1280, 720)}


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory="/")
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("page"); ap.add_argument("mode", choices=["stills", "video"])
    ap.add_argument("times", nargs="*", type=float)
    ap.add_argument("--size", default="reel"); ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--from", dest="t0", type=float, default=0); ap.add_argument("--to", dest="t1", type=float)
    ap.add_argument("--out", default=None); ap.add_argument("--name", default=None)
    a = ap.parse_args()
    w, h = SIZES.get(a.size) or tuple(int(x) for x in a.size.lower().split("x"))
    page_path = os.path.abspath(a.page)
    out = a.out or os.path.join(os.path.dirname(page_path), "renders"); os.makedirs(out, exist_ok=True)
    name = a.name or os.path.splitext(os.path.basename(os.path.dirname(page_path)))[0]
    port = serve()
    url = f"http://127.0.0.1:{port}{page_path}?w={w}&h={h}"

    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader",
                                    "--ignore-gpu-blocklist", "--disable-gpu-driver-bug-workarounds"])
        pg = b.new_page(viewport={"width": w, "height": h})
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(url)
        try:
            pg.wait_for_function("window.__ready === true", timeout=120000)
        except Exception:
            print("Scene did not start. Errors:", *errs, sep="\n  "); sys.exit(1)
        info = pg.evaluate("({d: __scene.duration, cues: __scene.cues, lines: __scene.lines || []})")
        grab = "t => { __scene.setTime(t); return document.querySelector('canvas').toDataURL('image/%s', 0.94); }"

        if a.mode == "stills":
            for t in a.times or [0, info["d"] / 2, info["d"] - 0.05]:
                st = time.time()
                data = pg.evaluate(grab % "png", t)
                f = os.path.join(out, f"{name}_t{t:05.2f}.png")
                open(f, "wb").write(base64.b64decode(data.split(",")[1]))
                print(f"{f}  ({time.time() - st:.1f}s)")
        else:
            t1 = a.t1 if a.t1 is not None else info["d"]
            n = int(round((t1 - a.t0) * a.fps))
            f = os.path.join(out, f"{name}_silent.mp4")
            ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(a.fps),
                                   "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                                   "-pix_fmt", "yuv420p", "-movflags", "+faststart", f], stdin=subprocess.PIPE)
            st = time.time()
            for i in range(n):
                data = pg.evaluate(grab % "jpeg", a.t0 + i / a.fps)
                ff.stdin.write(base64.b64decode(data.split(",")[1]))
                if i % 48 == 0:
                    el = time.time() - st
                    print(f"frame {i}/{n}  {el:.0f}s elapsed, ~{el / (i + 1) * (n - i):.0f}s left", flush=True)
            ff.stdin.close(); ff.wait()
            json.dump({"duration": t1 - a.t0, "start": a.t0, "cues": info["cues"], "lines": info["lines"]},
                      open(os.path.join(out, f"{name}.cues.json"), "w"), indent=1)
            print(f"{f}  ({n} frames in {time.time() - st:.0f}s)")
        if errs:
            print("Page errors:", *errs[:10], sep="\n  ")
        b.close()


if __name__ == "__main__":
    main()
