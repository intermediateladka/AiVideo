import JSZip from 'jszip';
import { CartoonEpisode } from './types';

export interface SetupFile {
  path: string;
  title: string;
  description: string;
  language: 'python' | 'markdown' | 'text' | 'json';
  content: string;
}

export function buildPythonSetupFiles(episode: CartoonEpisode): SetupFile[] {
  const episodeJson = JSON.stringify(episode, null, 2);

  return [
    {
      path: 'requirements.txt',
      title: 'Python Dependencies',
      description: 'Clean minimal requirements (with optional HindiStory Plus voice cloning extras commented).',
      language: 'text',
      content: `# Core Chintu Cartoon Studio pipeline (cross-platform)
numpy>=1.26.0
scipy>=1.12.0
Pillow>=10.3.0
edge-tts>=6.1.12

# Optional: offline HindiStory Plus voice cloning
# onnxruntime>=1.18.0
# tokenizers>=0.19.0
# praat-parselmouth>=0.4.7
# requests>=2.31.0
`,
    },
    {
      path: 'config.py',
      title: 'Cross-Platform Config',
      description: 'Fixes Windows-only paths, auto-detects FFmpeg, picks OS Devanagari fonts, and falls back to libx264.',
      language: 'python',
      content: `"""Cross-platform environment detection for Chintu Cartoon Studio.
Replaces hardcoded Sunderkand_01/bin/ffmpeg.exe, C:/Windows/Fonts, and h264_amf.
"""
from __future__ import annotations

import platform
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT_DIR = ROOT / "output"
EPISODES_DIR = ROOT / "episodes"
WORK_DIR = ROOT / "work"

OUTPUT_DIR.mkdir(exist_ok=True)
EPISODES_DIR.mkdir(exist_ok=True)
WORK_DIR.mkdir(exist_ok=True)

WIDTH = 1080
HEIGHT = 1920
FPS = 30
AUDIO_RATE = 48000


def find_ffmpeg() -> str:
    local_bin = ROOT / "bin" / ("ffmpeg.exe" if platform.system() == "Windows" else "ffmpeg")
    if local_bin.is_file():
        return str(local_bin)
    found = shutil.which("ffmpeg")
    if found:
        return found
    raise RuntimeError(
        "FFmpeg not found. Install FFmpeg (Windows: winget install Gyan.FFmpeg, "
        "macOS: brew install ffmpeg, Linux: sudo apt install ffmpeg)."
    )


def find_font(bold: bool = True) -> str | None:
    """Return first available Devanagari/Sans font path across Windows, macOS, and Linux."""
    candidates = [
        ROOT / "assets" / "NotoSansDevanagari-Bold.ttf",
        ROOT / "assets" / "NotoSerifDevanagari.ttf",
        Path("C:/Windows/Fonts/NirmalaB.ttf") if bold else Path("C:/Windows/Fonts/Nirmala.ttf"),
        Path("C:/Windows/Fonts/seguibl.ttf"),
        Path("/System/Library/Fonts/Kohinoor.ttc"),
        Path("/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ]
    for path in candidates:
        if path.is_file():
            return str(path)
    return None


def detect_video_encoder(ffmpeg_bin: str) -> list[str]:
    """Use hardware H.264 if supported; otherwise safely fall back to libx264."""
    try:
        encoders = subprocess.check_output(
            [ffmpeg_bin, "-hide_banner", "-encoders"],
            stderr=subprocess.DEVNULL,
            text=True,
        )
    except Exception:
        encoders = ""

    if platform.system() == "Windows" and "h264_amf" in encoders:
        return ["-c:v", "h264_amf", "-quality", "balanced", "-rc", "cqp", "-qp_i", "18", "-qp_p", "20"]
    if "h264_videotoolbox" in encoders and platform.system() == "Darwin":
        return ["-c:v", "h264_videotoolbox", "-q:v", "65"]
    return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18"]
`,
    },
    {
      path: 'engine/audio.py',
      title: 'Dynamic Music & Foley Synth',
      description: 'Original stereo underscore & SFX triggered automatically from each scene — zero hardcoded timestamps.',
      language: 'python',
      content: `"""Dynamic cartoon music underscore and Foley synthesizer (no hardcoded timestamps)."""
from __future__ import annotations

import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

RATE = 48000


def _tone(hz: float, dur: float, amp: float = 1.0, decay: float = 4.0) -> np.ndarray:
    t = np.arange(max(1, round(dur * RATE))) / RATE
    y = np.sin(2 * np.pi * hz * t) * np.exp(-decay * t)
    y *= np.minimum(t / 0.005, 1.0) * np.minimum((t[-1] - t) / 0.03, 1.0)
    return (y * amp).astype(np.float32)


def _noise(dur: float, lo: float, hi: float, seed: int = 1) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, round(dur * RATE))
    sos = butter(3, (lo, hi), btype="bandpass", fs=RATE, output="sos")
    y = sosfilt(sos, rng.normal(size=n)).astype(np.float32)
    peak = max(1e-6, float(np.max(np.abs(y))))
    return y / peak


def synth_sfx(name: str, seed: int = 7) -> np.ndarray:
    if name == "boing":
        t = np.arange(round(0.14 * RATE)) / RATE
        return (np.sin(2 * np.pi * (340 * t + 1600 * t * t)) * np.sin(np.pi * t / t[-1]) ** 1.2).astype(np.float32)
    if name == "whoosh":
        u = np.arange(round(0.32 * RATE)) / round(0.32 * RATE)
        return (_noise(0.32, 260, 3200, seed) * (np.sin(np.pi * u) ** 3)).astype(np.float32)
    if name == "shimmer":
        out = np.zeros(round(0.95 * RATE), np.float32)
        for i, hz in enumerate([1318, 1568, 1976, 2637]):
            seg = _tone(hz, 0.55, 0.25, 4.2)
            a = round(i * 0.065 * RATE)
            out[a : a + len(seg)] += seg[: max(0, len(out) - a)]
        return out
    if name == "click":
        return (_noise(0.08, 600, 4200, seed) * 0.5 + _tone(750, 0.08, 0.4, 55)).astype(np.float32)
    if name == "drum":
        t = np.arange(round(0.32 * RATE)) / RATE
        return (np.sin(2 * np.pi * (95 * t + 2.8 * (1 - np.exp(-22 * t)))) * np.exp(-8 * t)).astype(np.float32)
    if name == "bell":
        return sum(_tone(f, 1.2, a, d) for f, a, d in [(523, 0.45, 2.2), (1046, 0.25, 2.8), (1393, 0.2, 3.6)])
    if name == "ring":
        a = _tone(1174, 0.22, 0.35, 8)
        b = _tone(1568, 0.26, 0.3, 8)
        out = np.zeros(round(0.5 * RATE), np.float32)
        out[: len(a)] += a
        out[round(0.14 * RATE) : round(0.14 * RATE) + len(b)] += b
        return out
    if name == "knock":
        out = np.zeros(round(0.45 * RATE), np.float32)
        hit = _tone(172, 0.1, 0.7, 25) + _noise(0.1, 1200, 5000, seed) * 0.3
        for off in (0, 0.15):
            idx = round(off * RATE)
            out[idx : idx + len(hit)] += hit[: max(0, len(out) - idx)]
        return out
    return np.zeros(1, np.float32)


def render_soundtrack(dest_wav: Path, scenes: list[dict], bpm: int = 114, music_vol: float = 0.24, sfx_vol: float = 0.42) -> float:
    total_sec = sum(max(0.5, float(s.get("duration", 3.0))) for s in scenes)
    total = round(total_sec * RATE)
    mix = np.zeros((total, 2), np.float32)

    def put(at_sec: float, mono: np.ndarray, gain: float, pan: float = 0.0):
        idx = max(0, round(at_sec * RATE))
        n = min(len(mono), total - idx)
        if n <= 0:
            return
        left = gain * float(np.sqrt(max(0.0, 1.0 - pan)))
        right = gain * float(np.sqrt(max(0.0, 1.0 + pan)))
        mix[idx : idx + n, 0] += mono[:n] * left
        mix[idx : idx + n, 1] += mono[:n] * right

    # Cheerful background underscore (D major progression from chintu_mix.py)
    if music_vol > 0:
        chords = [[50, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 62], [45, 52, 57, 61]]
        step = 60.0 / max(60, bpm)
        beat = 0
        while beat * step < total_sec:
            t = beat * step
            chord = chords[(beat // 4) % 4]
            if beat % 2 == 0:
                put(t, _tone(440 * 2 ** ((chord[0] - 12 - 69) / 12), 0.45, 0.3, 4.0), music_vol)
                put(t, synth_sfx("drum", beat), music_vol * 0.35)
            else:
                for j, note in enumerate(chord[1:]):
                    put(t + j * 0.01, _tone(440 * 2 ** ((note - 69) / 12), 0.32, 0.14, 6.0), music_vol, -0.25 if j % 2 else 0.25)
            beat += 1

    # Scene-synced SFX
    cursor = 0.0
    for i, scene in enumerate(scenes):
        sfx_name = scene.get("sfx", "none")
        if sfx_name and sfx_name != "none":
            put(cursor, synth_sfx(sfx_name, seed=i + 17), sfx_vol, 0.12 if i % 2 else -0.12)
        cursor += max(0.5, float(scene.get("duration", 3.0)))

    # Smooth tail fade and normalize safely
    fade = min(round(0.4 * RATE), total)
    if fade > 0:
        mix[-fade:] *= np.linspace(1.0, 0.0, fade)[:, None]
    peak = max(1e-6, float(np.max(np.abs(mix))))
    if peak > 0.92:
        mix *= 0.92 / peak

    pcm = np.rint(np.clip(mix, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(str(dest_wav), "wb") as wf:
        wf.setparams((2, 2, RATE, 0, "NONE", "NONE"))
        wf.writeframes(pcm.tobytes())
    return total_sec
`,
    },
    {
      path: 'engine/narrator.py',
      title: 'Hindi TTS & SRT Exporter',
      description: 'Clean Edge TTS wrapper (hi-IN-MadhurNeural) with retry logic and automatic .hi.srt + .words.json export.',
      language: 'python',
      content: `"""Generate Hindi voiceover (MP3), SRT subtitles, and word timings using Edge TTS."""
from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path
import edge_tts


def format_srt_time(seconds: float) -> str:
    ms_total = max(0, round(seconds * 1000))
    h, ms_total = divmod(ms_total, 3600000)
    m, ms_total = divmod(ms_total, 60000)
    s, ms = divmod(ms_total, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


async def synthesize(text: str, out_mp3: Path, out_words: Path, voice: str = "hi-IN-MadhurNeural", rate: str = "+9%") -> list:
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
            audio = bytearray()
            words = []
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    audio.extend(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    words.append([chunk["offset"] / 1e7, chunk["duration"] / 1e7, chunk["text"]])
            if not audio:
                raise RuntimeError("Empty audio returned from Edge TTS")
            out_mp3.write_bytes(audio)
            out_words.write_text(json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8")
            return words
        except Exception:
            if attempt == 2:
                raise
            await asyncio.sleep(1.5 * (attempt + 1))
    return []


def write_srt_from_episode(episode: dict, dest_srt: Path) -> None:
    cursor = 0.0
    blocks = []
    for i, scene in enumerate(episode.get("scenes", []), 1):
        dur = max(0.5, float(scene.get("duration", 3.0)))
        text = (scene.get("narration") or scene.get("caption") or "").replace("|", " ").strip()
        if text:
            blocks.append(f"{i}\\n{format_srt_time(cursor)} --> {format_srt_time(cursor + dur)}\\n{text}\\n")
        cursor += dur
    dest_srt.write_text("\\n".join(blocks), encoding="utf-8-sig")


if __name__ == "__main__":
    project_path = Path(sys.argv[1])
    episode = json.loads(project_path.read_text(encoding="utf-8"))
    script = " ".join((s.get("narration") or s.get("caption") or "") for s in episode["scenes"])
    out_dir = project_path.parent
    mp3 = out_dir / f"{episode['slug']}.mp3"
    words_json = out_dir / f"{episode['slug']}.words.json"
    srt = out_dir / f"{episode['slug']}.hi.srt"
    asyncio.run(synthesize(script, mp3, words_json))
    write_srt_from_episode(episode, srt)
    print(f"Saved: {mp3}\\nSaved: {srt}\\nSaved: {words_json}")
`,
    },
    {
      path: 'make_video.py',
      title: 'Unified Cartoon CLI Renderer',
      description: 'Standalone Pillow + FFmpeg renderer (no missing Sunderkand_01/lib.py, no cross-episode imports).',
      language: 'python',
      content: `"""Unified Chintu Cartoon Studio CLI Renderer.
Usage:
  python make_video.py episodes/${episode.slug}.json --grid
  python make_video.py episodes/${episode.slug}.json --preview
  python make_video.py episodes/${episode.slug}.json --render
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess as sp
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

import config
from engine.audio import render_soundtrack
from engine.narrator import write_srt_from_episode

BG_COLORS = {
    "door": ((229, 204, 166), (250, 230, 196)),
    "room": ((229, 204, 166), (212, 173, 128)),
    "blackboard": ((229, 204, 166), (181, 138, 102)),
    "field": ((134, 194, 214), (78, 147, 66)),
    "road": ((134, 194, 214), (129, 123, 113)),
    "gate": ((122, 145, 189), (187, 150, 115)),
    "kitchen": ((241, 212, 152), (174, 109, 75)),
    "office": ((226, 226, 211), (181, 138, 102)),
    "night": ((25, 38, 76), (38, 46, 92)),
    "match": ((134, 194, 214), (201, 151, 104)),
    "building": ((70, 177, 215), (235, 178, 116)),
    "burst": ((236, 82, 46), (251, 181, 49)),
}

ROLE_COLORS = {
    "chintu": "#437ac0", "meena": "#dc365c", "golu": "#198668", "didi": "#192442",
    "dad": "#68b6bc", "mom": "#913982", "teacher": "#a12747", "guard": "#b78952",
    "boss": "#414b74", "uncle": "#d98235",
}


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    path = config.find_font(bold=True)
    if path:
        return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def draw_frame(episode: dict, scene: dict, local_t: float, global_t: float, size: tuple[int, int]) -> Image.Image:
    w, h = size
    scale = w / 360.0
    img = Image.new("RGB", (w, h), BG_COLORS.get(scene["background"], BG_COLORS["room"])[0])
    d = ImageDraw.Draw(img)

    top_col, bot_col = BG_COLORS.get(scene["background"], BG_COLORS["room"])
    d.rectangle([0, int(h * 0.62), w, h], fill=bot_col)
    if scene["background"] == "blackboard":
        d.rectangle([int(28 * scale), int(90 * scale), int(332 * scale), int(264 * scale)], fill="#254e42", outline="#99633a", width=max(2, int(6 * scale)))

    # Actors
    for actor in scene.get("actors", []):
        ax = int(actor["x"] * scale)
        ay = int((actor["y"] - 2 * math.sin(global_t * 3.5)) * scale)
        asc = actor.get("scale", 1.0) * scale
        col = ROLE_COLORS.get(actor["role"], "#437ac0")
        # Torso
        d.polygon([
            (ax - 22 * asc, ay - 110 * asc), (ax + 22 * asc, ay - 110 * asc),
            (ax + 30 * asc, ay - 42 * asc), (ax - 30 * asc, ay - 42 * asc),
        ], fill=col, outline="#321c18")
        # Legs
        d.line([(ax - 9 * asc, ay - 42 * asc), (ax - 9 * asc, ay - 6 * asc)], fill="#bc7854", width=max(2, int(6 * asc)))
        d.line([(ax + 9 * asc, ay - 42 * asc), (ax + 9 * asc, ay - 6 * asc)], fill="#bc7854", width=max(2, int(6 * asc)))
        # Head
        r = 30 * asc
        d.ellipse([ax - r, ay - 150 * asc - r, ax + r, ay - 150 * asc + r], fill="#bc7854", outline="#321c18", width=max(2, int(2 * asc)))
        # Eyes
        for side in (-1, 1):
            ex = ax + side * 11 * asc
            ey = ay - 150 * asc
            d.ellipse([ex - 6 * asc, ey - 7 * asc, ex + 6 * asc, ey + 7 * asc], fill="#fff9ee", outline="#321c18")
            d.ellipse([ex - 3 * asc, ey - 3 * asc, ex + 3 * asc, ey + 3 * asc], fill="#251716")
        # Lip-sync mouth
        open_h = (6 if actor.get("speaking") else 2) * (0.5 + 0.5 * abs(math.sin(global_t * 16))) * asc
        d.ellipse([ax - 7 * asc, ay - 134 * asc - open_h, ax + 7 * asc, ay - 134 * asc + open_h], fill="#321c18")

    # Headline
    head_font = load_font(int(26 * scale))
    headline = scene.get("headline", "")
    if headline:
        d.text((w // 2, int(68 * scale)), headline, font=head_font, fill=scene.get("headlineColor", "#ffd449"), anchor="mm", stroke_width=max(1, int(2 * scale)), stroke_fill="#321c18")

    # Paper caption box
    cap = scene.get("caption", "")
    if cap:
        cap_font = load_font(int(16 * scale))
        box = [int(22 * scale), int(478 * scale), int(338 * scale), int(532 * scale)]
        d.rounded_rectangle(box, radius=int(10 * scale), fill="#fffaeb", outline="#321c18", width=max(1, int(2 * scale)))
        d.text((w // 2, int(505 * scale)), cap[:48], font=cap_font, fill="#201614", anchor="mm")

    return img


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, help="Path to exported episode JSON")
    parser.add_argument("--preview", action="store_true", help="540x960 preview (first 12s)")
    parser.add_argument("--grid", action="store_true", help="Save contact sheet JPG")
    parser.add_argument("--render", action="store_true", help="Render full 1080x1920 MP4")
    parser.add_argument("--voice", type=Path, default=None, help="Optional voiceover MP3/WAV to mix")
    args = parser.parse_args()

    episode = json.loads(args.project.read_text(encoding="utf-8"))
    scenes = episode["scenes"]
    slug = episode.get("slug", "chintu-story")

    if args.grid:
        cols = min(5, max(1, len(scenes)))
        rows = math.ceil(len(scenes) / cols)
        sheet = Image.new("RGB", (cols * 216, rows * 384), "#192442")
        for i, sc in enumerate(scenes):
            tile = draw_frame(episode, sc, 0.5, 1.0, (216, 384))
            sheet.paste(tile, ((i % cols) * 216, (i // cols) * 384))
        grid_path = config.OUTPUT_DIR / f"{slug}-grid.jpg"
        sheet.save(grid_path, "JPEG", quality=92)
        print(f"Saved contact sheet: {grid_path}")
        if not (args.render or args.preview):
            return

    ffmpeg = config.find_ffmpeg()
    size = (540, 960) if args.preview else (config.WIDTH, config.HEIGHT)
    max_sec = 12.0 if args.preview else 9999.0
    wav_path = config.WORK_DIR / f"{slug}-sound.wav"
    total_sec = min(max_sec, render_soundtrack(wav_path, scenes, bpm=episode.get("bpm", 114)))
    out_mp4 = config.OUTPUT_DIR / (f"{slug}-preview.mp4" if args.preview else f"{slug}.mp4")

    write_srt_from_episode(episode, config.OUTPUT_DIR / f"{slug}.hi.srt")

    cmd = [
        ffmpeg, "-y", "-nostdin", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{size[0]}x{size[1]}",
        "-r", str(config.FPS), "-i", "pipe:0",
        "-i", str(wav_path),
    ]
    if args.voice and args.voice.is_file():
        cmd += ["-i", str(args.voice), "-filter_complex", "[1:a][2:a]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.8[a]", "-map", "0:v", "-map", "[a]"]
    else:
        cmd += ["-map", "0:v", "-map", "1:a"]

    cmd += [*config.detect_video_encoder(ffmpeg), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", str(total_sec), "-movflags", "+faststart", str(out_mp4)]

    print(f"Rendering {out_mp4.name} ({total_sec:.1f}s @ {size[0]}x{size[1]})...")
    with sp.Popen(cmd, stdin=sp.PIPE) as proc:
        assert proc.stdin is not None
        frames = round(total_sec * config.FPS)
        cursor = 0.0
        sc_idx = 0
        for f in range(frames):
            t = f / config.FPS
            while sc_idx + 1 < len(scenes) and t >= cursor + scenes[sc_idx]["duration"]:
                cursor += scenes[sc_idx]["duration"]
                sc_idx += 1
            frame_img = draw_frame(episode, scenes[sc_idx], t - cursor, t, size)
            proc.stdin.write(frame_img.tobytes())
        proc.stdin.close()
        if proc.wait() != 0:
            raise RuntimeError("FFmpeg render failed")

    print(f"Done! Video saved to: {out_mp4}")


if __name__ == "__main__":
    main()
`,
    },
    {
      path: `episodes/${episode.slug}.json`,
      title: 'Current Episode Project JSON',
      description: 'Exact JSON for your currently active episode — ready to pass into make_video.py.',
      language: 'json',
      content: episodeJson,
    },
    {
      path: 'SETUP_GUIDE.md',
      title: 'Step-by-Step Setup Guide',
      description: 'Clear setup commands for Windows, macOS, and Linux — plus how to upgrade with HindiStory Plus voice cloning.',
      language: 'markdown',
      content: `# Chintu Cartoon Video Studio — Clean Setup Guide

This clean setup fixes every issue found in the uploaded scripts:
- Auto-detects FFmpeg from PATH (no hardcoded \`Sunderkand_01/bin/ffmpeg.exe\`)
- Auto-detects Devanagari fonts across Windows, macOS, and Linux
- Automatically uses hardware H.264 or falls back to \`libx264\` (no AMD-only crash)
- Removes brittle cross-episode import chains and missing \`lib.py\` dependencies
- Attaches SFX to each scene instead of hardcoded timestamps

## 1. Install FFmpeg
- **Windows:** \`winget install Gyan.FFmpeg\`
- **macOS:** \`brew install ffmpeg\`
- **Linux (Ubuntu/Debian):** \`sudo apt update && sudo apt install -y ffmpeg\`

## 2. Create a clean Python environment
\`\`\`bash
python -m venv .venv
# Windows PowerShell:
.venv\\Scripts\\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
\`\`\`

## 3. Generate Hindi voiceover (optional)
\`\`\`bash
python engine/narrator.py episodes/${episode.slug}.json
\`\`\`
This outputs \`.mp3\`, \`.hi.srt\`, and \`.words.json\` beside your episode JSON.

## 4. Build contact sheet, preview, or full 1080×1920 MP4
\`\`\`bash
# Quick contact sheet grid
python make_video.py episodes/${episode.slug}.json --grid

# 12-second fast preview (540x960)
python make_video.py episodes/${episode.slug}.json --preview

# Full HD 9:16 vertical cartoon video (with optional Hindi voiceover)
python make_video.py episodes/${episode.slug}.json --render --voice episodes/${episode.slug}.mp3
\`\`\`

## 5. Browser Export (No Install Required)
You can also skip Python completely and click **Export Video** right in the web studio to download a playable \`.webm\` cartoon video with music & SFX directly from the browser.
`,
    },
  ];
}

export async function downloadSetupZip(episode: CartoonEpisode): Promise<void> {
  const zip = new JSZip();
  const files = buildPythonSetupFiles(episode);
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${episode.slug}-python-setup.zip`);
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
