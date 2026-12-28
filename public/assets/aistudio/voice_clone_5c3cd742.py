"""Local HindiStory narration. Uses the user-approved narrator profile."""
import argparse
import json
import re
import subprocess
import unicodedata
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from tokenizers import Tokenizer
from voice_prepare import models, speaker, loadmodel

RATE = 24000
OUT = Path(__file__).resolve().parents[1] / "output" / "Story"
START, STOP = 6561, 6562
EXPRESSION, TEMPERATURE, SEED = .68, .64, 53


def sentences(text):
    for line in text.splitlines():
        line = " ".join(line.split())
        for phrase in re.findall(r"""[^।.!?]+[।.!?]*[”’"']*""", line):
            phrase = phrase.strip()
            while len(phrase) > 120:
                pos = max(phrase.rfind(mark, 42, 117) for mark in [",", ";", "।"])
                if pos < 0:
                    pos = phrase.rfind(" ", 1, 117)
                if pos < 0:
                    raise ValueError("Please separate the words of your script with spaces.")
                yield phrase[:pos+1].strip()
                phrase = phrase[pos+1:].strip()
            if re.search(r"[\w]", phrase):
                yield phrase


def normalize(phrase):
    s = unicodedata.normalize("NFC", phrase.lower())
    s = re.sub(r'[“”"‘’\u200c\u200d]', '', s)
    s = re.sub(r'[…–—|]+', ', ', s).replace("।", ".")
    s = " ".join(s.split()).strip(" ,")
    if not s.endswith((".", "!", "?")):
        s += "."
    return "[hi]" + s


class HindiStory:
    def __init__(self, expression=EXPRESSION, temperature=TEMPERATURE, seed=SEED):
        self.tokenizer = Tokenizer.from_file(str(models / 'tokenizer.json'))
        if not hasattr(self.tokenizer, "encode"):
            self.tokenizer = self.tokenizer.compile()
        with np.load(speaker/'profile.npz', allow_pickle=False) as data:
            self.profile = dict(data)
        self.expression = np.array([expression], np.float32)
        self.temperature = temperature
        self.rng = np.random.default_rng(seed)
        self.embed = loadmodel('embed_tokens.onnx')
        self.lm = loadmodel('language_model.onnx')
        self.decoder = None

    def speech(self, phrase):
        enc = self.tokenizer.encode(normalize(phrase))
        if enc.ids[:3] != [6563, 255, 722] or enc.ids[-2:] != [START, START]:
            raise ValueError("Unexpected tokenizer settings for Hindi.")
        ids = np.array([enc.ids], dtype=np.int64)
        pos = np.where(ids >= START, 0, np.arange(ids.shape[1])[None, :] - 1)
        cache = {f"past_key_values.{i}.{k}": np.empty((1,16,0,64), np.float32)
                 for i in range(30) for k in ("key","value")}
        n = 0
        generated = []
        for step in range(min(430, 80 + 14*len(phrase.split()) + len(phrase))):
            x = self.embed.run(None, {'input_ids': ids, 'position_ids': pos.astype(np.int64),
                                      'exaggeration': self.expression})[0]
            if step == 0:
                x = np.concatenate([self.profile["cond"], x], axis=1)
            n += x.shape[1]
            logits, *present = self.lm.run(None, {"inputs_embeds": x,
                    "attention_mask": np.ones((1,n),np.int64), **cache})
            cache.update(zip(cache, present, strict=True))
            scores = logits[0,-1].astype(np.float32)
            if generated:
                selected = scores[generated]
                scores[generated] = np.where(selected < 0, selected*1.2, selected/1.2)
            scores[START] = -np.inf
            scores[STOP+1:] = -np.inf
            if self.temperature > 0:
                top = np.argpartition(scores, -40)[-40:]
                p = np.exp((scores[top].astype(np.float64)-scores.max())/self.temperature)
                token = int(self.rng.choice(top, p=p/p.sum()))
            else:
                token = int(scores.argmax())
            if token == STOP:
                break
            generated.append(token)
            ids = np.array([[token]], np.int64)
            pos = np.array([[step+1]], np.int64)
        else:
            raise RuntimeError("Speech did not finish. Split this line into shorter sentences.")
        if len(generated) < 5:
            raise ValueError("Too little speech. Please use a full sentence.")
        if self.decoder is None:
            self.decoder = loadmodel('conditional_decoder.onnx')
        prompts = self.profile['tokens']
        audio = self.decoder.run(None, {
            'speech_tokens': np.concatenate((prompts, np.array([generated], dtype=prompts.dtype)), axis=1),
            'speaker_embeddings': self.profile['vector'],
            'speaker_features': self.profile['features']
        })[0].reshape(-1).astype(np.float32)
        if not np.isfinite(audio).all() or np.max(np.abs(audio)) < 0.002:
            raise ValueError("Invalid audio from the voice model.")
        idx = np.flatnonzero(abs(audio) > np.max(abs(audio))*.009)
        audio = audio[max(0,idx[0]-1440):idx[-1]+2640].copy()
        ramp = np.linspace(0, 1, min(168,len(audio)//2))
        audio[:len(ramp)] *= ramp
        audio[-len(ramp):] *= ramp[::-1]
        return audio


def timestamp(seconds):
    h, ms = divmod(round(seconds*1000), 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'


def render(source, output=OUT, classic=False, **options):
    if source.suffix.lower() != ".txt":
        raise ValueError("Choose a Hindi UTF-8 text file ending in .txt")
    rows = list(sentences(source.read_text(encoding="utf-8-sig")))
    if not rows:
        raise ValueError("Your script is empty.")
    if any(re.search(r"\d", row) for row in rows):
        raise ValueError("Write numbers in Hindi words for correct pronunciation.")
    print("Loading HindiStory on this PC...", flush=True)
    voice = HindiStory(**options)
    timeline, samples, subs = [], [], []
    cursor = 0
    for i, row in enumerate(rows, 1):
        print(f"{i}/{len(rows)}  {row}", flush=True)
        audio = voice.speech(row)
        start, end = cursor/RATE, (cursor+len(audio))/RATE
        words = row.split()
        # Word positions are approximate. Each full sentence uses rendered sample counts.
        weights = np.array([max(2,sum(not unicodedata.combining(c) for c in w)) for w in words])
        bounds = np.r_[start, start + (end-start)*np.cumsum(weights)/weights.sum()]
        for j, word in enumerate(words):
            timeline.append([round(float(bounds[j]),4),round(float(bounds[j+1]-bounds[j]),4),word])
        subs.append(f"{i}\n{timestamp(start)} --> {timestamp(end)}\n{row}\n")
        gap = np.zeros(round(RATE*(.22 if row.endswith(('?', '!')) else .14)),np.float32)
        samples.extend([audio,gap])
        cursor += len(audio) + len(gap)
    sound = np.concatenate(samples)
    sound *= .89 / np.max(np.abs(sound))
    if not classic:
        from voice_tone import match_voice
        print("Matching HindiStory tone...", flush=True)
        sound = match_voice(sound)
        if len(sound) != cursor or not np.isfinite(sound).all() or np.max(np.abs(sound)) < .001:
            raise RuntimeError("Unable to adjust tone. Use --classic for the original voice.")
        sound *= .89 / np.max(np.abs(sound))
    output.mkdir(exist_ok=True, parents=True)
    extensions = ['.wav','.mp3','.hi.srt','.words.json']
    i = 1
    while True:
        stem = source.stem + ('-HindiStory' if classic else '-HindiStory-Plus') + (f'-{i}' if i > 1 else '')
        names = [output/(stem+e) for e in extensions]
        if not any(p.exists() for p in names):
            break
        i += 1
    wav, mp3, srt, marks = names
    wavfile.write(wav, RATE, np.round(sound*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-n','-i',str(wav),'-c:a','libmp3lame','-b:a','128k',
                    '-metadata','comment=AI-generated HindiStory narration using an authorized voice profile',str(mp3)],check=True)
    srt.write_text('\n'.join(subs),encoding='utf-8-sig')
    marks.write_text(json.dumps(timeline,ensure_ascii=False),encoding='utf8')
    print(*names, sep="\n")
    return names


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('--output',type=Path,default=OUT)
    parser.add_argument('--classic',action='store_true',help='Use the previous HindiStory sound without pitch or tone adjustment.')
    parser.add_argument('--expression',type=float,default=EXPRESSION)
    parser.add_argument('--temperature',type=float,default=TEMPERATURE)
    parser.add_argument('--seed',type=int,default=SEED)
    render(**vars(parser.parse_args()))
