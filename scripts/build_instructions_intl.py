"""assets/data/instructions.{de,fr,es,it,pt}.json üretir.

Kaynak: free-exercise-db İngilizce metni (The Unlicense).
76 temel hareket elle yazılmıştır (instructions_manual.<dil>.txt); geri kalanı Helsinki-NLP OPUS-MT
modelleriyle (translate_instructions.py) çevrilip terim düzeltmesinden geçer ve uygulamada
"otomatik çeviri" olarak işaretlenir. Şüpheli çıkan cümle İngilizce bırakılır.

Kullanım: python3 build_instructions_intl.py <sent.<dil>.json dosyalarının klasörü> [dil ...]
"""
import json, os, re, sys
from collections import Counter
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '../assets/data')
from instructions_fix import FIX
from translate_instructions import split
EX = json.load(open(os.path.join(D, 'exercises.json')))

def build(l):
    M = json.load(open(os.path.join(sys.argv[1], f'sent.{l}.json')))
    man = {a: b.split(' / ') for a, b in (x.rstrip('\n').split('|') for x in open(os.path.join(H, f'instructions_manual.{l}.txt')))}
    fix = [(re.compile(a), b) for a, b in FIX[l]]
    used = Counter()
    def post(s):
        for r, b in fix:
            s, n = r.subn(b, s)
            used[r.pattern] += n
        s = re.sub(r'\s+', ' ', s).strip()
        return s[:1].upper() + s[1:]
    out, miss, bad = {}, 0, []
    for e in EX:
        if e['id'] in man: out[e['id']] = [0, man[e['id']]]; continue
        lines = []
        for i in e['instructions']:
            t = []
            for x in split(i):
                if x not in M: miss += 1; t.append(x); continue
                y = post(M[x])
                if not y or len(y) > 3 * len(x) + 40 or len(y) * 4 < len(x) or re.search(r'(\b\w+\b)( \1){3,}', y): bad.append(x); y = x
                t.append(y)
            if t: lines.append(' '.join(t))
        if lines: out[e['id']] = [1, lines]
    assert not set(man) - {e['id'] for e in EX}
    json.dump(out, open(os.path.join(D, f'instructions.{l}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(l, len(out), 'hareket,', len(man), 'elle;', miss, 'eksik cümle,', len(bad), 'atlanan; hiç kullanılmayan düzeltme:', [a.pattern for a, _ in fix if not used[a.pattern]])

for l in sys.argv[2:] or list(FIX): build(l)
