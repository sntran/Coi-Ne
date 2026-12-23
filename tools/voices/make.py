"""Make the clips of a voice from the list of texts. See "Voices of the app" in README.md.

Usage: python make.py <voice id> <texts.json> <out folder> <recognizer folder> [part/parts] [again]

It says each text some times with VieNeu-TTS, listens to each try with a speech recognition model, and keeps the
best try as <out folder>/<voice id>/<number>.wav (24 kHz, no silence at the ends, equal loudness). It writes one
line for each text in made-<part>.jsonl. When you start it again, it continues with the texts that are not done.
With "again", it makes the unclear clips again, with more tries. Of the tries that the recognizer hears best, it keeps
the one that is the most like the others. Many of the unclear clips are one short word, and the recognizer often cannot
tell short words apart. So the tool also listens to a short word after the clip "đây là", as in a sentence.

A voice sometimes makes a silence and a tick after the last word. The tool cuts them. It can also make a long pause in
the middle of a sentence. The tool does not take such a try when there is a better one, and "again" also makes these
clips again. If there is no try without the pause, it makes the pause short.
"""
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import sherpa_onnx
import soundfile
import soxr
from vieneu import Vieneu

NAMES = {"my-duyen": "Mỹ Duyên", "thuc-doan": "Thục Đoan"}
RATE = 24000
TRIES = 5
AGAIN_TRIES = 12
UNCLEAR = 0.9
GOOD = 0.99
LOUD = 0.11  # the loudness of the speech parts (RMS), about -19 dB
SILENT = LOUD * 0.1  # less than this is silence between two words
SOFT = LOUD * 0.03  # less than this is silence at the ends
STEP = RATE // 100
PAUSE = 0.2  # a longer pause (seconds) needs a mark in the text, for example a comma
FRONT = "đây là"  # a short word comes after this clip when the tool listens again
BREATH = 0.6  # the longest pause with no mark in a long text
SHORT_PAUSE = 0.1
THREADS = 1  # four parts with one thread each are faster than one part with four threads

TONES = {"\u0300": "2", "\u0301": "1", "\u0309": "3", "\u0303": "3", "\u0323": "5"}
# In the South these letters sound the same, so the recognizer can write one for the other.
STARTS = [("gi", "d"), ("v", "d"), ("r", "d"), ("s", "x"), ("tr", "ch"), ("qu", "w"), ("k", "c"), ("ngh", "ng"), ("gh", "g")]
ENDS = [("nh", "n"), ("ng", "n"), ("ch", "c"), ("t", "c"), ("y", "i")]


def sound(word):
    """The sound of a word in the South, as letters and a tone number."""
    tone, letters = "0", ""
    for c in unicodedata.normalize("NFD", word):
        if c in TONES:
            tone = TONES[c]
        else:
            letters += c
    letters = unicodedata.normalize("NFC", letters)
    for a, b in STARTS:
        if letters.startswith(a) and len(letters) > len(a):
            letters = b + letters[len(a):]
            break
    for a, b in ENDS:
        if letters.endswith(a) and len(letters) > len(a):
            letters = letters[:-len(a)] + b
            break
    return letters + tone


def sounds(text):
    words = re.sub(r"[^\w\s]", " ", unicodedata.normalize("NFC", text).lower()).split()
    return " ".join(sound(w) for w in words)


def likeness(text, heard):
    """1 when the recognizer hears the text, 0 when it hears a different text."""
    a, b = sounds(text), sounds(heard)
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (x != y))
    return 1 - row[-1] / max(len(a), len(b), 1)


def levels(x):
    """The loudness of each hundredth of a second."""
    return np.sqrt((x[: len(x) // STEP * STEP].reshape(-1, STEP) ** 2).mean(1))


def groups(level):
    """The parts with sound, as (first step, last step). Less than 0.15 seconds of silence does not divide a part."""
    on = np.flatnonzero(level > SILENT)
    return [(int(g[0]), int(g[-1]) + 1) for g in np.split(on, np.flatnonzero(np.diff(on) > 15) + 1) if len(g)]


def cut(x, first, last):
    """Keep the steps from first to last, with the soft start and the soft end of the voice."""
    level = levels(x)
    a, b = first, last
    while a > max(0, first - 12) and level[a - 1] > SOFT:
        a -= 1
    while b < min(len(level), last + 15) and level[b] > SOFT:
        b += 1
    x = x[max(0, a - 3) * STEP: (b + 7) * STEP].copy()
    a, b = RATE // 200, RATE // 40
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b)
    return x


def clean(x):
    """Cut the silence at the ends and set the loudness."""
    x = soxr.resample(np.asarray(x, np.float32).ravel(), 48000, RATE)
    if len(x) < STEP * 6:
        return None
    level = levels(x)
    if level.max() < 0.005:
        return None
    x = x * min(LOUD / np.sqrt((level[level > level.max() * 0.1] ** 2).mean()), 0.95 / np.abs(x).max())
    parts = groups(levels(x))
    return cut(x, parts[0][0], parts[-1][1]) if parts else None


def without_ticks(x):
    """The sound without a tick at the end or at the start, or None when there is no tick.

    A voice sometimes makes a silence after the last word, and then a very short sound."""
    parts = groups(levels(x))
    kept = list(parts)
    while len(kept) > 1 and kept[-1][1] - kept[-1][0] < 20 and kept[-1][0] - kept[-2][1] > 40:
        kept.pop()
    while len(kept) > 1 and kept[0][1] - kept[0][0] < 5 and kept[1][0] - kept[0][1] > 20:
        kept.pop(0)
    return None if kept == parts else cut(x, kept[0][0], kept[-1][1])


def wrong_pauses(x, text):
    """The pauses with no mark in the text, as (first sample, last sample). Each mark permits one long pause.

    In a rhyme or a long sentence, the voice can also breathe for a moment."""
    marks = len(re.findall(r"[,.:;!?…]\s", text))
    limit = PAUSE if len(text.split()) / (marks + 1) < 10 else BREATH
    parts = groups(levels(x))
    inner = sorted(((a[1], b[0]) for a, b in zip(parts, parts[1:])), key=lambda t: t[0] - t[1])
    return [(a * STEP, b * STEP) for a, b in inner[marks:] if (b - a) * STEP > limit * RATE]


def shorten(x, text):
    """Cut the middle of the wrong pauses."""
    keep, soft = int(SHORT_PAUSE / 2 * RATE), RATE // 200
    for a, b in sorted(wrong_pauses(x, text), reverse=True):
        left, right = x[: a + keep].copy(), x[b - keep:].copy()
        left[-soft:] *= np.linspace(1, 0, soft)
        right[:soft] *= np.linspace(0, 1, soft)
        x = np.concatenate([left, right])
    return x


def shape(x):
    """The sound as a list of short steps, each with the strength of 26 bands."""
    size, step = 600, 240
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x, size // 2), size)[::step] * np.hanning(size)
    power = np.abs(np.fft.rfft(frames, 1024)) ** 2
    mel = np.linspace(0, 2595 * np.log10(1 + 8000 / 700), 28)
    edges = (700 * (10 ** (mel / 2595) - 1) / RATE * 1024).astype(int)
    bands = np.stack([power[:, a:max(b, a + 1)].mean(1) for a, b in zip(edges[:-2], edges[2:])], 1)
    logs = np.log(bands + 1e-4)
    return logs - logs.mean()


def difference(a, b):
    """How different two sounds are, when one can be a little slower than the other."""
    cost = np.sqrt(((a[:, None] - b[None]) ** 2).mean(2))
    way = np.full((len(a) + 1, len(b) + 1), np.inf)
    way[0, 0] = 0
    for i in range(len(a)):
        for j in range(len(b)):
            way[i + 1, j + 1] = cost[i, j] + min(way[i, j], way[i, j + 1], way[i + 1, j])
    return way[-1, -1] / (len(a) + len(b))


def most_typical(tries):
    """The try that is the most like the others. Only the tries that the recognizer hears best count."""
    top = max(t[0] for t in tries)
    tries = [t for t in tries if t[0] >= top - 0.01]
    shapes = [shape(t[2]) for t in tries]
    far = [np.median([difference(a, b) for b in shapes if b is not a] or [0]) for a in shapes]
    return tries[int(np.argmin(far))]


def main():
    voice, texts, out, model = sys.argv[1], sys.argv[2], Path(sys.argv[3]) / sys.argv[1], Path(sys.argv[4])
    part, parts = map(int, (sys.argv[5] if len(sys.argv) > 5 else "0/1").split("/"))
    out.mkdir(parents=True, exist_ok=True)
    again = "again" in sys.argv[6:]
    made = {}
    for f in sorted(out.glob("made-*.jsonl")):
        made.update((c["name"], c) for c in map(json.loads, f.open()))

    def unclear(t):
        return made[t["name"]]["like"] < UNCLEAR

    def old_sound(t):
        return soundfile.read(out / made[t["name"]]["file"], dtype="float32")[0]

    todo = [t for t in json.load(open(texts)) if int(hashlib.sha1(t["name"].encode()).hexdigest(), 16) % parts == part]
    if again:
        todo = [t for t in todo if t["name"] in made and (unclear(t) or wrong_pauses(old_sound(t), t["say"]))]
    else:
        todo = [t for t in todo if t["name"] not in made]

    def file(kind):
        return str(next(model.glob(f"{kind}-*.onnx")))

    ears = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=file("encoder"), decoder=file("decoder"), joiner=file("joiner"),
        tokens=str(model / "tokens.txt"), num_threads=1, decoding_method="modified_beam_search")

    def hear(x):
        quiet = np.zeros(4800, np.float32)
        stream = ears.create_stream()
        stream.accept_waveform(16000, np.concatenate([quiet, soxr.resample(x, RATE, 16000), quiet]))
        ears.decode_stream(stream)
        return stream.result.text.lower()

    front = old_sound({"name": FRONT}) if FRONT in made else None

    def hear_in_sentence(x):
        """What the recognizer hears after the clip FRONT."""
        words = hear(np.concatenate([front, np.zeros(RATE // 12, np.float32), x])).split()
        return " ".join(words[len(FRONT.split()):])

    tts = Vieneu(backend="onnx", threads=THREADS)
    log = (out / f"{'made-x' if again else 'made-'}{part}.jsonl").open("a")
    for i, t in enumerate(todo):
        say = t["say"][0].upper() + t["say"][1:]
        # A piece of a sentence goes on, so it gets a comma and not a full stop.
        if not re.search(r"[.,:;!?…]$", say):
            say += "," if len(say.split()) > 1 else "."
        many = again and unclear(t)
        word = " " not in t["name"]
        best, before, tries = None, set(), []
        if again and not many:
            old = made[t["name"]]
            best = (old["like"] - 0.2, old["heard"], old_sound(t), old["tries"])
        for n in range(AGAIN_TRIES if many else TRIES):
            x = clean(tts.infer(say, voice=NAMES[voice], temperature=0.7))
            if x is None:
                continue
            heard = hear(x)
            short = without_ticks(x)
            if short is not None:
                heard_short = hear(short)
                # A short last word is not a tick: without it, the recognizer hears less of the text.
                if likeness(t["say"], heard_short) >= likeness(t["say"], heard):
                    x, heard = short, heard_short
            if many and word and front is not None:
                heard = max(heard, hear_in_sentence(x), key=lambda h: likeness(t["say"], h))
            pause = bool(wrong_pauses(x, t["say"]))
            like = likeness(t["say"], heard) - (0.2 if pause else 0)
            tries.append((like, heard, x, n + 1))
            if many:
                continue
            if best is None or like > best[0]:
                best = (like, heard, x, n + 1)
            # The same good answer two times: the voice says it well, and the recognizer writes it in another way.
            if like >= GOOD or (like >= 0.75 and not pause and sounds(heard) in before):
                break
            before.add(sounds(heard))
        if many and tries:
            best = most_typical(tries)
            # The old clip stays when the recognizer hears it better.
            if made[t["name"]]["like"] > best[0] and not wrong_pauses(old_sound(t), t["say"]):
                continue
        if best is None:
            print("no sound:", t["say"], flush=True)
            continue
        like, heard, x, n = best
        x = shorten(x, t["say"])
        name = hashlib.sha1(t["name"].encode()).hexdigest()[:16] + ".wav"
        soundfile.write(out / name, x, RATE, subtype="PCM_16")
        log.write(json.dumps({"name": t["name"], "group": t["group"], "file": name, "like": round(likeness(t["say"], heard), 3), "heard": heard,
                              "tries": n, "seconds": round(len(x) / RATE, 2)}, ensure_ascii=False) + "\n")
        log.flush()
        if i % 50 == 0:
            print(f"{voice} {part}: {i} of {len(todo)}", flush=True)


if __name__ == "__main__":
    main()
