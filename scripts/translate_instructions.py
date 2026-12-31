"""Hareket anlatımlarını cümle cümle çevirir (yalnızca geliştirme sırasında, bir kez).

Modeller (ctranslate2 biçimine çevrilmiş, int8): Helsinki-NLP OPUS-MT, CC BY 4.0 / Apache-2.0.
Kullanım: python3 translate_instructions.py <model klasörü> <dil> <çıktı klasörü>
  model klasörü/<dil>/ içinde model.bin, source.spm, target.spm bulunur.
"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
from simplify_en import simplify

def pre(s):
    s = re.sub(r'(\d+)\s*(?:-|to|–)\s*(\d+)\s*(?:inches|inch|")', lambda m: f"{round(int(m[1])*2.54)}-{round(int(m[2])*2.54)} cm", s)
    s = re.sub(r'(\d+)\s*(?:inches|inch)\b', lambda m: f"{round(int(m[1])*2.54)} cm", s)
    s = re.sub(r'(?<![\w])(\d+)-(\d+) feet', lambda m: f"{int(m[1])*30}-{int(m[2])*30} cm", s)
    return re.sub(r'\s+', ' ', s).strip()
split = lambda s: [x for x in re.split(r'(?<=[.!?])\s+(?=[A-Z(])', pre(s)) if x]

if __name__ == '__main__':
    import ctranslate2, sentencepiece as spm
    models, lang, out = sys.argv[1:4]
    base = os.path.join(models, lang)
    tr = ctranslate2.Translator(base, device='cpu', intra_threads=2, compute_type='int8')
    a, b = (spm.SentencePieceProcessor(os.path.join(base, f)) for f in ('source.spm', 'target.spm'))
    head = ['>>pob<<'] if lang == 'pt' else []  # Brezilya Portekizcesi
    manual = set(json.load(open(os.path.join(H, 'instructions_manual.tr.json'))))
    ex = json.load(open(os.path.join(H, '../assets/data/exercises.json')))
    S = sorted({x for e in ex if e['id'] not in manual for i in e['instructions'] for x in split(i)}, key=len)
    M = {}
    for i in range(0, len(S), 240):
        part = S[i:i + 240]
        r = tr.translate_batch([head + a.encode(simplify(x), out_type=str) + ['</s>'] for x in part], beam_size=4, max_batch_size=24, max_decoding_length=200)
        for p, h in zip(part, r): M[p] = b.decode([t for t in h.hypotheses[0] if not t.startswith('>>')])
    json.dump(M, open(os.path.join(out, f'sent.{lang}.json'), 'w'), ensure_ascii=False, indent=0)
    print(lang, len(M))
