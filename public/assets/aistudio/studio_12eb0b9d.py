"""Render new songs from Music/Ramayan and Music/60s."""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from uuid import uuid4

import audio
import visuals

FORMATS = {'.mp3', '.m4a', '.aac', '.flac', '.wav', '.ogg', '.opus', '.mp4', '.webm'}
FPS = 30


def number(value, low, high):
    if type(value) not in (int, float) or not low <= value <= high:
        raise ValueError(f'Expected {low} to {high}, got {value!r}')
    return value


def check_keys(data, allowed):
    if not isinstance(data, dict) or data.keys() - set(allowed.split()):
        raise ValueError(f'Expected an object with fields from {allowed}, got {data!r}')


def timeline(mode, title, settings, duration, peaks):
    scenes = visuals.SCENES[mode]
    raw = settings.get('shots')
    if raw is None:
        raw = [{'at': 0}]
        # Snap cuts to a nearby onset and avoid leaving a very short final shot.
        target = 7
        while target + 3 < duration:
            at = min(peaks, key=lambda p: abs(p-target), default=target)
            raw.append({'at': float(at) if abs(at-target) <= .6 else target})
            target += 7
    if not isinstance(raw, list) or not raw:
        raise ValueError('shots must be a nonempty list')
    shots = []
    for i, item in enumerate(raw):
        check_keys(item, 'at scene title caption')
        shot = dict(scene=scenes[i % len(scenes)], title=title,
                    caption=settings.get('caption', ''))
        shot.update(item)
        at = number(shot.get('at'), 0, duration)
        if (i == 0 and at != 0) or (i and at <= shots[-1]['at']) or at >= duration:
            raise ValueError('Shot times must start at zero and increase within the clip')
        if shot['scene'] not in scenes:
            raise ValueError(f'Choose a scene from {scenes}')
        for field, limit in [('title', 2), ('caption', 1)]:
            text = shot[field]
            if not isinstance(text, str) or len(text.split('|')) > limit or '\n' in text:
                raise ValueError(f'Invalid {field} at {at} seconds')
            if any(len(line) > 60 for line in text.split('|')):
                raise ValueError(f'Shorten the {field} at {at} seconds')
        shots.append(shot)

    effects = settings.get('effects')
    if effects is None:
        if mode == 'Ramayan':
            effects = [[0, 'bell', -17]]
            accents = [('shimmer', -21), ('wind', -23), ('drum', -20), ('bell', -20)]
        else:
            effects = [[0, 'vinyl', -18], [0, 'click', -21]]
            accents = [('whoosh', -24), ('click', -22)]
        for i, shot in enumerate(shots[1:]):
            name, db = accents[i % len(accents)]
            at = shot['at'] - (.36 if name == 'whoosh' else 0)
            effects.append([max(0, at), name, db, .25 if i % 2 else -.25])
    if not isinstance(effects, list):
        raise ValueError('effects must be a list')
    for event in effects:
        if not isinstance(event, list) or len(event) not in (3, 4):
            raise ValueError('Each effect needs [seconds, name, dB, optional pan]')
        if number(event[0], 0, duration) >= duration or event[1] not in audio.LENGTH:
            raise ValueError(f'Invalid effect {event!r}')
        number(event[2], -60, 0)
        if len(event) == 4:
            number(event[3], -1, 1)
    return shots, effects


def encode(dest, source, start, duration, energy, mode, shots, fx, preview):
    width, height = (540, 960) if preview else (1080, 1920)
    visuals.L.S = width / 720
    frames = math.ceil(duration * FPS - 1e-8)
    # Use the same source range as analysis. Reset timestamps and compensate for
    # limiter lookahead so the original music stays on the video clock.
    mix = ('[1:a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=N/SR/TB[m];'
           '[m][2:a]amix=inputs=2:duration=first:normalize=0,'
           'alimiter=limit=0.90:level=false:latency=true[out]')
    cmd = audio.BASE + [
        '-f', 'rawvideo', '-pixel_format', 'bgra', '-video_size', f'{width}x{height}',
        '-framerate', str(FPS), '-i', 'pipe:0', '-ss', str(start), '-t', str(duration),
        '-i', str(source), '-i', str(fx), '-filter_complex', mix,
        '-map', '0:v', '-map', '[out]', '-c:v', 'libx264', '-preset', 'veryfast',
        '-crf', '20' if preview else '17', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', str(dest)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
        index = 0
        with encoder.stdin as pipe:
            for i in range(frames):
                t = i / FPS
                while index + 1 < len(shots) and shots[index+1]['at'] <= t:
                    index += 1
                img = visuals.frame(t, mode, shots[index], energy)
                pixels = img.constBits()
                pixels.setsize(img.sizeInBytes())
                pipe.write(pixels)
                if i % (FPS * 5) == 0:
                    print(f'  {i}/{frames} frames', flush=True)
        if encoder.wait():
            raise RuntimeError('FFmpeg could not encode the clip')


def render(source, mode, dest, preview=False):
    config = source.with_suffix('.json')
    settings = json.loads(config.read_text(encoding='utf-8-sig')) if config.exists() else {}
    check_keys(settings, 'start duration title caption shots effects')
    start = number(settings.get('start', 0), 0, math.inf)
    length = settings.get('duration')
    if length is not None:
        number(length, .1, math.inf)
    default = source.stem.replace('_', ' ').strip()
    if len(default) > 60:
        default = default[:57] + '...'
    duration, energy, peaks, level = audio.analyse(source, start, length)
    shots, effects = timeline(mode, settings.get('title', default), settings, duration, peaks)
    if preview:
        duration = min(duration, 12)
        effects = [e for e in effects if e[0] < duration]
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Keep scratch files beside the result for atomic publishing on Windows.
    token = uuid4().hex
    fx = dest.parent / f'{token}.wav'
    movie = dest.parent / f'{token}.partial.mp4'
    try:
        audio.track(fx, duration, effects, level)
        encode(movie, source, start, duration, energy, mode, shots, fx, preview)
        movie.replace(dest)
    finally:
        fx.unlink(missing_ok=True)
        movie.unlink(missing_ok=True)
    print(f'Saved {dest} ({duration:.2f} s)', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=list(visuals.SCENES), nargs='?')
    parser.add_argument('--preview', action='store_true', help='First 12 seconds at 540x960')
    parser.add_argument('--replace', action='store_true', help='Rebuild existing outputs')
    args = parser.parse_args()
    found = failed = 0
    for mode in [args.mode] if args.mode else visuals.SCENES:
        folder = audio.ROOT/'Music'/mode
        folder.mkdir(parents=True, exist_ok=True)
        out = audio.ROOT/'output'/mode
        if args.preview:
            out /= 'previews'
        for song in sorted(folder.iterdir()):
            if not song.is_file() or song.suffix.lower() not in FORMATS:
                continue
            found += 1
            dest = out/(song.stem + '.mp4')
            if dest.exists() and not args.replace:
                print(f'Already exists, skipping {dest}')
                continue
            print(f'Rendering {mode} / {song.name}', flush=True)
            try:
                render(song, mode, dest, args.preview)
            except (ValueError, RuntimeError, OSError, subprocess.SubprocessError) as exc:
                print(f'Failed {song.name} - {exc}', file=sys.stderr)
                failed += 1
    if not found:
        print('Add a song to Music/Ramayan or Music/60s and run again.')
    return int(failed > 0)


if __name__ == '__main__':
    sys.exit(main())
