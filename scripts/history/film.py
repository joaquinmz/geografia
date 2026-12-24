"""Voz, música, tiempos e imágenes de una película de Historia.

  python scripts/history/film.py 13-alejandro <carpeta de la voz> <carpeta del reconocedor>

Se narra en inglés; cada texto del guion lleva también su traducción ({"en", "es"}) para los subtítulos en español.
Lee data/history/films/<id>.json (el guion) y escribe en public/history/films/ el <id>.mp3 y el <id>.json con
los tiempos de cada frase: el reproductor mueve la cámara y los subtítulos con el reloj del audio. Las imágenes
se bajan de Wikimedia Commons una sola vez, despacio, y se guardan reducidas en public/history/films/img/.
Todo se hace en el ordenador, sin servicios de pago. Voz: Kokoro (Apache 2.0), narrador británico bm_george,
modelo kokoro-multi-lang-v1_0 de las descargas de k2-fsa/sherpa-onnx; el reconocedor que elige la mejor
toma es sherpa-onnx-whisper-small, del mismo sitio. La música sale de data/history/music (un plano con
`music` cambia de pieza); si el guion no pide ninguna, se sintetiza aquí mismo.
Necesita: pip install "sherpa-onnx==1.13.8" numpy scipy num2words pillow, y ffmpeg.
"""
import difflib, hashlib, io, json, re, subprocess, sys, tempfile, time, unicodedata, urllib.request
from pathlib import Path
from urllib.parse import urlencode

import numpy as np
import sherpa_onnx
from num2words import num2words
from PIL import Image, ImageOps
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parents[2]
MUSIC = ROOT / 'data/history/music'  # grabaciones CC0 o de dominio público, con sus créditos
SR = 44100
VOICE, SPEAKER = 'bm_george', 26  # la voz que eligió Joaquín
SPEEDS = 1.0, 0.97, 1.03  # la voz es determinista: para tener otra toma hay que cambiar un poco el ritmo


def year(n):
    """334 → three thirty-four; 1934 → nineteen thirty-four."""
    if n < 100 or 1000 <= n: return num2words(n, to='year')
    head, tail = divmod(n, 100)
    return f'{num2words(head)} ' + ('hundred' if not tail else f'oh {num2words(tail)}' if tail < 10 else num2words(tail))


# Nombres que la voz lee mal, escritos como suenan. El subtítulo no cambia.
SOUNDS = {'Lascaux': 'Lasko', 'Zhang Qian': 'Jahng Chee-en', 'Qin': 'Chin'}


def spoken(text):
    """El texto como se lee en voz alta, en inglés."""
    text = re.sub(r'[“”"]', '', text).replace('’', "'")
    for name, sound in SOUNDS.items(): text = text.replace(name, sound)
    text = re.sub(r'(?<=\d),(?=\d{3}\b)', '', text)
    text = re.sub(r'\b(\d+)(?=(?: to \d+)? (?:BC|AD)\b)', lambda m: year(int(m[1])), text)
    text = re.sub(r'\b(1\d{3}|20\d\d)(?!\.?\d)(?! \w+s\b)', lambda m: year(int(m[1])), text)
    text = re.sub(r'(\d+)(st|nd|rd|th)\b', lambda m: num2words(int(m[1]), to='ordinal'), text)
    text = re.sub(r'\d+', lambda m: num2words(int(m[0])), text)
    return re.sub(r'\b(B)(C)\b\.?|\b(A)(D)\b\.?', lambda m: '.'.join(filter(None, m.groups())) + '.', text)


def narrator(model):
    f = lambda n: str(Path(model) / n)
    # lang vacío para que use el diccionario británico; con las pausas a 0.4 dura lo mismo que la muestra original.
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(silence_scale=0.4, model=sherpa_onnx.OfflineTtsModelConfig(
        kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
            model=f('model.onnx'), voices=f('voices.bin'), tokens=f('tokens.txt'),
            data_dir=f('espeak-ng-data'), lexicon=f('lexicon-gb-en.txt')),
        num_threads=4)))


def listener(model):
    f = lambda n: str(next(Path(model).glob(n)))
    return sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=f('*-encoder.int8.onnx'), decoder=f('*-decoder.int8.onnx'), tokens=f('*-tokens.txt'), language='en', num_threads=4)


def letters(text):
    text = re.sub(r'\bB\.C\.', 'BC', text)
    text = unicodedata.normalize('NFD', spoken(text).lower())
    return re.sub(r'[^a-z]', '', text)


def take(tts, text, speed):
    x = np.array(tts.generate(spoken(text), sid=SPEAKER, speed=speed).samples, dtype='float32')
    x = resample_poly(x, SR // 300, tts.sample_rate // 300).astype('float32')
    loud = np.flatnonzero(np.abs(x) > 0.004)
    x = np.concatenate([x[max(0, loud[0] - 900):loud[-1] + 4400], np.zeros(2000, 'float32')])
    x[-4000:] *= np.linspace(1, 0, 4000)
    return x


def heard(asr, x):
    st = asr.create_stream(); st.accept_waveform(SR, x); asr.decode_stream(st)
    return st.result.text


def cuts(x, lines):
    """Dónde empieza y acaba cada frase dentro de la toma: los silencios más largos cerca de donde tocan."""
    step = SR // 100
    env = np.array([np.abs(x[i:i + step]).max() for i in range(0, len(x), step)]) > 0.02
    gaps, start = [], None
    for i, on in enumerate(env):
        if not on and start is None: start = i
        if on and start is not None:
            if start > 0: gaps.append((start, i))
            start = None
    size = np.cumsum([len(spoken(l)) + 6 for l in lines]); out, prev = [], 0
    for k in range(len(lines) - 1):
        want = size[k] / size[-1] * len(env)
        g = max((g for g in gaps if g[0] > prev), key=lambda g: (g[1] - g[0]) - 0.35 * abs((g[0] + g[1]) / 2 - want), default=None)
        if g is None: raise ValueError(f'no encuentro la pausa tras: {lines[k]}')
        out.append((prev / 100, g[0] / 100)); prev = g[1]
    return out + [(prev / 100, len(x) / SR)]


def say(tts, asr, lines):
    """Graba el plano entero de una vez (la entonación sale mejor que frase a frase), en hasta tres tomas,
    y se queda con la que mejor entiende el reconocedor. Se guarda: al retocar el guion solo se graba lo que cambia."""
    text = ' '.join(lines)
    cache = Path(tempfile.gettempdir()) / 'film-voice' / f'{hashlib.md5(f"{VOICE}|{SPEEDS}|{spoken(text)}".encode()).hexdigest()}.npy'
    if not cache.exists():
        takes, said, score = [], [], []
        for speed in SPEEDS:
            if max(score, default=0) >= 0.985: break
            takes.append(take(tts, text, speed)); said.append(heard(asr, takes[-1]))
            score.append(difflib.SequenceMatcher(None, letters(text), letters(said[-1])).ratio())
        best = int(np.argmax(score))
        print(f'{score[best]:.2f} {text}' + (f'  =>  {said[best]}' if score[best] < 0.97 else ''), flush=True)
        cache.parent.mkdir(exist_ok=True); np.save(cache, takes[best])
    x = np.load(cache)
    return x, cuts(x, lines)


# ---------- Música ----------
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
CHORDS = [[38, 45, 53, 57, 62], [34, 46, 53, 58, 62], [36, 43, 55, 60, 64], [38, 45, 52, 57, 65],
          [31, 43, 50, 58, 62], [33, 45, 52, 57, 61]]  # re menor y vecinos


def pad(notes, secs, rng):
    n = int(secs * SR); t = np.arange(n) / SR; out = np.zeros((n, 2), 'float32')
    for note in notes:
        for side in (0, 1):
            for det in (-0.12, 0.09):
                f = hz(note + det * (1 if side else -1)); ph = rng.uniform(0, 6.28)
                for h, a in ((1, 1), (2, .35), (3, .16), (4, .06)):
                    out[:, side] += a * np.sin(2 * np.pi * f * h * t + ph * h, dtype='float32')
    env = np.minimum(1, t / 2.5) * np.minimum(1, (secs - t) / 2.5)
    return out * env[:, None] / (len(notes) * 4)


def pluck(note, rng, secs=3.2):
    """Cuerda pulsada (Karplus-Strong), como una lira."""
    n = int(SR / hz(note)); buf = rng.uniform(-1, 1, n); out = np.empty(int(secs * SR), 'float32')
    for i in range(0, len(out), n):
        m = min(n, len(out) - i); out[i:i + m] = buf[:m]
        buf = 0.497 * (buf + np.roll(buf, 1))
    return out


def drum(rng):
    t = np.arange(int(2.6 * SR)) / SR
    x = np.sin(2 * np.pi * (44 * t + 9 * (1 - np.exp(-t * 16)))) * np.exp(-t * 2.4)
    return (x + 0.25 * rng.normal(size=len(t)) * np.exp(-t * 38)).astype('float32')


def recorded(total, shots):
    """Música grabada: cada plano con `music` cambia de pieza, con fundido; si la pieza se acaba, vuelve a empezar."""
    n, fade = int(total * SR), 3 * SR
    mix = np.zeros((n, 2), 'float32'); starts = [s for s in shots if s.get('music')]
    for s, end in zip(starts, [s['t0'] for s in starts[1:]] + [total]):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(MUSIC / f"{s['music']}.mp3"), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                             check=True, capture_output=True).stdout
        x = np.frombuffer(raw, 'float32').reshape(-1, 2)
        a, b = int(s['t0'] * SR), min(n, int(end * SR) + fade)
        for at in range(a, b, len(x) - fade):  # los trozos ya traen fundido al principio y al final
            m = min(len(x), b - at); part = x[:m].copy()
            if at + m == b: part[-min(fade, m):] *= np.linspace(1, 0, min(fade, m))[:, None]
            mix[at:at + m] += part
    rng = np.random.default_rng(7)
    for s in shots:
        if s.get('cut') == 'hit' or s.get('title'):
            x = drum(rng); i = int(s['t0'] * SR); m = min(len(x), n - i); mix[i:i + m] += 0.22 * x[:m, None]
    return mix


def score(total, shots):
    rng = np.random.default_rng(7); n = int(total * SR); mix = np.zeros((n + 8 * SR, 2), 'float32')
    def add(x, at, gain, pan=0.0):
        i = int(at * SR)
        if x.ndim == 1: x = np.stack([x * (1 - pan) / 1.4, x * (1 + pan) / 1.4], 1)
        m = min(len(x), len(mix) - i)
        if m > 0: mix[i:i + m] += gain * x[:m]
    at, i = 0.0, 0
    while at < total:  # un acorde cada 9 s, encadenados
        add(pad(CHORDS[i % len(CHORDS)], 12, rng), at, 0.5); at += 9; i += 1
    for s in shots:
        chord = CHORDS[int(s['t0'] // 9) % len(CHORDS)]
        if s.get('chapter') or s.get('title') or s.get('quote'):
            for j, k in enumerate((1, 2, 3, 4, 3)):
                add(pluck(chord[k] + 12, rng), s['t0'] + 0.1 + j * 0.42, 0.13, (-1) ** j * 0.4)
        if s.get('cut') == 'hit' or s.get('title'): add(drum(rng), s['t0'], 0.6)
        if s.get('title'): add(drum(rng), s['t0'] + 1.6, 0.4)
    ir_t = np.arange(int(2.8 * SR)) / SR
    wet = np.stack([fftconvolve(mix[:, c], rng.normal(size=len(ir_t)) * np.exp(-ir_t * 2.2))[:n] for c in (0, 1)], 1)
    mix = mix[:n] + 0.012 * wet
    mix = sosfilt(butter(2, 5200, 'low', fs=SR, output='sos'), mix, axis=0)
    ends = np.minimum(1, np.arange(n) / SR / 2) * np.minimum(1, (total - np.arange(n) / SR) / 3.5)
    return mix * ends[:, None]


def picture(film_id, key, file, width):
    dest = ROOT / f'public/history/films/img/{film_id}-{key}.webp'
    if not dest.exists():
        # Commons limita las descargas seguidas: miniaturas de tamaño normal, de una en una y con pausa.
        url = 'https://commons.wikimedia.org/w/thumb.php?' + urlencode({'f': file.replace(' ', '_'), 'w': 1280 if width <= 1280 else 1920 if width <= 1920 else 3840})
        time.sleep(6)
        req = urllib.request.Request(url, headers={'User-Agent': 'geografia-historia-script/1.0'})
        im = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=60).read()))
        im = ImageOps.exif_transpose(im).convert('RGB')
        im.thumbnail((width, 10 * width))
        dest.parent.mkdir(parents=True, exist_ok=True); im.save(dest, quality=76)
    return f'/history/films/img/{dest.name}'


def main(film_id, voice_model, asr_model):
    film = json.loads((ROOT / f'data/history/films/{film_id}.json').read_text())
    tts, asr, t, parts = narrator(voice_model), listener(asr_model), 0.6, []
    for s in film['shots']:
        s['t0'], s['lines'] = round(t, 3), []
        said = s.pop('say'); lines = [l['en'] for l in said]
        if lines:
            x, times = say(tts, asr, lines)
            s['lines'] = [{'t0': round(t + a, 3), 't1': round(t + b, 3), **l} for l, (a, b) in zip(said, times)]
            parts.append((t, x)); t += len(x) / SR
        t += s.pop('after', 0.5)
        s['t1'] = round(t, 3)
    film['shots'][0]['t0'] = 0
    n = int(t * SR); voice = np.zeros(n, 'float32')
    for at, x in parts: voice[int(at * SR):int(at * SR) + len(x)] += x[:n - int(at * SR)]
    # La música baja mientras se habla.
    talk = (np.abs(voice) > 0.01).astype('float32')
    k = int(0.5 * SR); near = np.convolve(talk[::100], np.ones(k // 100) / (k // 100) * 3, 'same').clip(0, 1)
    duck = 1 - 0.68 * np.interp(np.arange(n), np.arange(len(near)) * 100, near)
    if any(s.get('music') for s in film['shots']):
        music = 0.5 * recorded(t, film['shots'])
        credits = json.loads((MUSIC / 'credits.json').read_text())
        film['music'] = [credits[k] for k in dict.fromkeys(s.pop('music')[:2] for s in film['shots'] if s.get('music'))]
    else:
        music = score(t, film['shots']); music *= 0.42 / np.abs(music).max()
    voice *= 0.72 / np.abs(voice).max()
    mix = voice[:, None] + music * duck[:, None]
    out = ROOT / 'public/history/films'; out.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.raw') as raw:
        raw.write(mix.astype('<f4').tobytes()); raw.flush()
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw.name, '-af',
                        'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-b:a', '64k', str(out / f'{film_id}.mp3')], check=True)
    for key, im in film['images'].items():
        im['url'] = picture(film_id, key, im['file'], im.pop('width', 1600))
    film['duration'], film['voice'] = round(t, 3), f'kokoro {VOICE}'
    (out / f'{film_id}.json').write_text(json.dumps(film, ensure_ascii=False, separators=(',', ':')))
    (out / 'index.json').write_text(json.dumps(sorted(f.stem for f in out.glob('*.json') if f.stem != 'index')))
    print(f'{film_id}: {t:.0f} s, {len(film["shots"])} planos, {(out / f"{film_id}.mp3").stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main(*sys.argv[1:4])
