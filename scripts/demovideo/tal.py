"""Gör röstklippen till demovideon med Piper, ett klipp per scen i ljud/<id>.wav.

Kör modellen direkt (onnxruntime) i stället för piper-programmet, så att uttalet
av "CV" kan rättas: Piper drar annars ut på båda bokstäverna ("see-vee").

  PIPER=/sökväg/till/piper-mappen ROST=/sökväg/sv-se-nst-medium.onnx python3 tal.py [scen-id ...]

Utan scen-id görs alla scener. manus.json får ny längd (sek) för varje klipp.
"""
import json, os, subprocess, sys, wave
import numpy as np
import onnxruntime as ort

PIPER = os.environ['PIPER']
ROST = os.environ['ROST']
TEMPO = float(os.environ.get('TEMPO', '1.0'))   # lägre = snabbare tal
RYTM = float(os.environ.get('RYTM', '0'))       # 0 = röstens eget värde; lägre = jämnare rytm
RATTA = os.environ.get('RATTA', '1') == '1'     # 0 = Pipers eget uttal av "CV"
PAUS = 0.35                                     # sekunder mellan meningar
conf = json.load(open(ROST + '.json'))
IDS = conf['phoneme_id_map']
R = conf['audio']['sample_rate']
sess = ort.InferenceSession(ROST, providers=['CPUExecutionProvider'])

# "CV" ska låta som i vanligt tal: kort första vokal, betoning på andra.
CV_FRAN = ['s', 'ˌ', 'e', 'ː', 'v', 'ˈ', 'e', 'ː']
CV_TILL = ['s', 'e', 'v', 'ˈ', 'e', 'ː']


def ratta(f):
    ut, i = [], 0
    while i < len(f):
        if f[i:i + len(CV_FRAN)] == CV_FRAN:
            ut += CV_TILL
            i += len(CV_FRAN)
            # "CV-matchen" är ett ord: bibetoning på "matchen", inte en ny huvudbetoning
            if f[i:i + 3] == ['m', 'ˈ', 'a']:
                ut += ['m', 'ˌ', 'a']
                i += 3
        else:
            ut.append(f[i])
            i += 1
    return ut


def fonem(text):
    env = dict(os.environ, LD_LIBRARY_PATH=PIPER)
    ut = subprocess.run([PIPER + '/piper_phonemize', '-l', 'sv', '--espeak-data', PIPER + '/espeak-ng-data'],
                        input=text.encode(), capture_output=True, env=env, check=True).stdout.decode()
    return [json.loads(rad)['phonemes'] for rad in ut.splitlines() if rad.strip()]


def tala(f):
    ids = [IDS['^'][0], 0]
    for x in f:
        if x in IDS:
            ids += [IDS[x][0], 0]
    ids.append(IDS['$'][0])
    a = sess.run(None, {
        'input': np.array([ids], dtype=np.int64),
        'input_lengths': np.array([len(ids)], dtype=np.int64),
        'scales': np.array([conf['inference']['noise_scale'], TEMPO * conf['inference']['length_scale'],
                            RYTM or conf['inference']['noise_w']], dtype=np.float32),
    })[0].squeeze()
    return (a * (32767 * 0.9 / max(0.01, float(np.abs(a).max())))).astype(np.int16)


def klipp(text):
    delar = []
    for f in fonem(text):
        if delar:
            delar.append(np.zeros(int(PAUS * R), dtype=np.int16))
        delar.append(tala(ratta(f) if RATTA else f))
    return np.concatenate(delar)


if __name__ == '__main__':
    manus = json.load(open('manus.json'))
    vilka = sys.argv[1:]
    os.makedirs('ljud', exist_ok=True)
    for s in manus:
        if vilka and s['id'] not in vilka:
            continue
        a = klipp(s['tal'])
        w = wave.open('ljud/%s.wav' % s['id'], 'w')
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes(a.tobytes()); w.close()
        s['sek'] = round(len(a) / R, 2)
        print(s['id'], s['sek'])
    json.dump(manus, open('manus.json', 'w'), ensure_ascii=False, indent=1)
