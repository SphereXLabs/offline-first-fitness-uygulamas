"""assets/data/instructions.tr.json üretir.

Kaynak: free-exercise-db İngilizce metni (The Unlicense).
Sık kullanılan hareketler elle yazılmıştır (instructions_manual.tr.json); geri kalanı
Helsinki-NLP/opus-mt-tc-big-en-tr (CC BY 4.0) ile çevrilip terim düzeltmesinden geçer ve
uygulamada "otomatik çeviri" olarak işaretlenir.

Kullanım: python3 build_instructions.py sent.json   (sent.json: {İngilizce cümle: Türkçe})
"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '../assets/data')
M = json.load(open(sys.argv[1])); EX = json.load(open(os.path.join(D, 'exercises.json'))); MAN = json.load(open(os.path.join(H, 'instructions_manual.tr.json')))

def pre(s):
    s = re.sub(r'(\d+)\s*(?:-|to|–)\s*(\d+)\s*(?:inches|inch|")', lambda m: f"{round(int(m[1])*2.54)}-{round(int(m[2])*2.54)} cm", s)
    s = re.sub(r'(\d+)\s*(?:inches|inch)\b', lambda m: f"{round(int(m[1])*2.54)} cm", s)
    s = re.sub(r'(?<![\w])(\d+)-(\d+) feet', lambda m: f"{int(m[1])*30}-{int(m[2])*30} cm", s)
    s = s.replace('Crunch over', 'Curl').replace('crunch over', 'curl')
    return re.sub(r'\s+', ' ', s).strip()
split = lambda s: [x for x in re.split(r'(?<=[.!?])\s+(?=[A-Z(])', pre(s)) if x]

# (kalıp, karşılık): modelin salon terimlerinde düzenli olarak yaptığı hatalar
FIX = [
 (r'[Oo]muz bıçakları', 'kürek kemikleri'), (r'[Oo]muz bıçağı', 'kürek kemiği'), (r'[Dd]umbbell', 'dambıl'), (r'\b[Ss]özleşmeli\b', 'kasılı'), (r'\b[Ss]özleşme', 'kasılma'),
 (r'tutuştururken', 'sıkarken'), (r'\b[Rr]eps\b', 'tekrar'), (r'\b[Rr]ep\b', 'tekrar'), (r'\btemsilci', 'tekrar'), (r'\b[Bb]uzağılar', 'baldırlar'), (r'\b[Bb]uzağı', 'baldır'),
 (r'\bkasnak\b', 'makara'), (r'\bKasnak\b', 'Makara'), (r'\bkasnağ', 'makaray'), (r'\bdörtlü(?=y|n|s|l)', 'ön baca'), (r'gevrek pozisyon', 'mekik pozisyonu'), (r'\bçıtayı\b', 'barı'), (r'\bçıta\b', 'bar'),
 (r'\bçubuğu\b', 'barı'), (r'\bÇubuğu\b', 'Barı'), (r'\bçubuğun\b', 'barın'), (r'\bÇubuğun\b', 'Barın'), (r'\bçubuk\b', 'bar'), (r'\bÇubuk\b', 'Bar'), (r'\bçubuğa\b', 'bara'),
 (r'\bkavrama kullanarak', 'tutuşla'), (r'\bkavrama ile\b', 'tutuşla'), (r'\bkavrama\b', 'tutuş'), (r'\bkavramayı\b', 'tutuşu'), (r'\bpronated\b', 'üstten'), (r'\bsupinated\b', 'alttan'), (r'\(palms forward\)', '(avuç içleri ileri bakar)'),
 (r'\b[Oo]verhand\b', 'üstten'), (r'\b[Uu]nderhand\b', 'alttan'), (r'omuz genişliği ayrı', 'omuz genişliğinde'), (r'omuz genişliğinde ayrı', 'omuz genişliğinde'), (r'yudumlarken|yudum alırken', 'nefes alırken'),
 (r'\blatlar', 'kanat kasları'), (r'\bdüz bir bankta', 'düz bir sehpada'), (r'\bbanka\b', 'sehpaya'), (r'\bbankta\b', 'sehpada'), (r'\bbankın\b', 'sehpanın'), (r'\bbank\b', 'sehpa'), (r'\btezgahta\b', 'sehpada'), (r'\btezgaha\b', 'sehpaya'), (r'\btezgah\b', 'sehpa'),
 (r'\braftan\b', "rack'ten"), (r'\brafta\b', "rack'te"), (r'\brafa\b', "rack'e"), (r'\bdaralma\b', 'kasılma'), (r'üst gövdenizi çatlatırken', 'üst gövdenizi bükerken'), (r'[Ee]lektrik rafı', 'power rack'), (r'reçete edilen', 'planlanan'), (r'supinlenmiş bir kavramaya', 'alttan tutuşa'), (r'\(aşağıya bakan palms\) kavramasına', '(avuç içleri aşağı) tutuşa'), (r'\bpalms\b', 'avuç içleri'), (r'\bpalmlar\b', 'avuç içleri'), (r"[Dd]ambıl'ler", 'dambıllar'), (r'\bkavramaya\b', 'tutuşa'), (r'pazıları büzürken', 'pazıları sıkarken'),
]
FIX = [(re.compile(a), b) for a, b in FIX]
def post(s):
    for a, b in FIX: s = a.sub(b, s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s[:1].replace('i', 'İ').upper() + s[1:]
out, miss, bad = {}, 0, 0
for e in EX:
    if e['id'] in MAN: out[e['id']] = [0, MAN[e['id']]]; continue
    lines = []
    for i in e['instructions']:
        t = []
        for x in split(i):
            if x not in M: miss += 1; continue
            y = post(M[x])
            # model bazen tekrara düşer veya boş döner → o cümlede İngilizcesi kalır
            if not y or len(y) > 3 * len(x) + 40 or re.search(r'(\b\w+\b)( \1){3,}', y): y = x; bad += 1
            t.append(y)
        if t: lines.append(' '.join(t))
    if lines: out[e['id']] = [1, lines]
assert not set(MAN) - {e['id'] for e in EX}, set(MAN) - {e['id'] for e in EX}
json.dump(out, open(os.path.join(D, 'instructions.tr.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'hareket,', len(MAN), 'elle;', miss, 'eksik cümle,', bad, 'atlanan')
