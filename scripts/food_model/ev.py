import sys,json,io,time,numpy as np,pandas as pd,pyarrow.parquet as pq,onnxruntime as o
sys.path.insert(0,'..')
from food_labels import LABELS,REJECT
from tokenizers import Tokenizer
from PIL import Image
T=Tokenizer.from_file('sl_tok.json')
def temb(ps):
    s=o.InferenceSession('sl_t_int8.onnx'); r=[]
    for i in range(0,len(ps),16): r.append(s.run(['pooler_output'],{'input_ids':np.array([(T.encode(p.lower()).ids[:64]+[0]*64)[:64] for p in ps[i:i+16]],np.int64)})[0])
    r=np.concatenate(r); return r/np.linalg.norm(r,axis=1,keepdims=True)
ids=[];ps=[];TP=['a photo of {}.','{}, a type of food.','a plate of {}.']
for k,v in LABELS.items():
    for p in v:
        for t in TP: ids.append(k);ps.append(t.format(p))
for r in REJECT:
    for t in TP[:1]: ids.append('_no');ps.append(t.format(r))
import os
E=np.load('text.npz')['E'] if os.path.exists('text.npz') and len(np.load('text.npz')['ids'])==len(ids) else temb(ps)
def img(b):
    im=Image.open(io.BytesIO(b)).convert('RGB').resize((224,224),Image.BILINEAR); return (np.asarray(im,np.float32)/127.5-1).transpose(2,0,1)
tf={'asure':'asure','baklava':'baklava','biber_dolmasi':'etli_dolma','borek':'borek','cig_kofte':'cig_kofte','et_sote':'tavuk_sote','gozleme':'gozleme','hamsi':'hamsi_tava','hunkar_begendi':'hunkar_begendi','icli_kofte':'icli_kofte','ispanak':'ispanak_yemegi','izmir_kofte':'kofte','karniyarik':'karniyarik','kebap':'adana_kebap','kisir':'kisir','kuru_fasulye':'kuru_fasulye','lahmacun':'lahmacun','manti':'manti','pirinc_pilavi':'pirinc_pilavi','simit':'simit','taze_fasulye':'taze_fasulye','yaprak_sarma':'yaprak_sarma'}
f1={'baklava':'baklava','caesar_salad':'sezar_salata','cheesecake':'cheesecake','chicken_curry':'chicken_curry','chicken_wings':'chicken_wing','chocolate_cake':'choc_cake','donuts':'doughnut','falafel':'falafel','filet_mignon':'beef_steak','fish_and_chips':'fish_chips','french_fries':'fries','fried_rice':'fried_rice','greek_salad':'greek_salad','grilled_cheese_sandwich':'tost_kasarli','grilled_salmon':'salmon','hamburger':'hamburger','hot_dog':'hotdog','hummus':'hummus','ice_cream':'ice_cream','lasagna':'lasagna','macaroni_and_cheese':'mac_cheese','mussels':'midye_dolma','omelette':'omelette','pancakes':'pancake','pizza':'pizza','ramen':'ramen','spaghetti_bolognese':'spaghetti_meat','spaghetti_carbonara':'pasta_creamy','steak':'beef_steak','sushi':'sushi','tacos':'taco','waffles':'waffle'}
def load(path,mp,n):
    f=pq.ParquetFile(path);nm=json.loads(f.schema_arrow.metadata[b'huggingface'])['info']['features']['label']['names'];cnt={};X=[];Y=[]
    for g in range(f.metadata.num_row_groups):
        d=f.read_row_group(g).to_pylist()
        for r in d:
            l=mp.get(nm[r['label']])
            if l and cnt.get(r['label'],0)<n: cnt[r['label']]=cnt.get(r['label'],0)+1; X.append(img(r['image']['bytes']));Y.append(l)
    return np.stack(X),Y
if __name__=='__main__':
    data={'türk':load('../food/tf25.parquet',tf,8),'food101':load('../food/f101.parquet',f1,6)}
    np.savez('data.npz',**{k+'x':v[0] for k,v in data.items()},**{k+'y':np.array(v[1]) for k,v in data.items()})
    u=list(dict.fromkeys(ids)); 
    for m in ['sl_v_int8.onnx','sl_v_q4f16.onnx']:
        so=o.SessionOptions();so.intra_op_num_threads=3;s=o.InferenceSession(m,so)
        for k,(X,Y) in data.items():
            t=time.time();V=np.concatenate([s.run(['pooler_output'],{'pixel_values':X[i:i+8]})[0] for i in range(0,len(X),8)]);dt=(time.time()-t)/len(X);V/=np.linalg.norm(V,axis=1,keepdims=True)
            np.save(f'V_{m[:-5]}_{k}.npy',V)
            sim=V@E.T; S=np.stack([sim[:,[j for j,i in enumerate(ids) if i==c]].reshape(len(X),-1).max(1) for c in u],1); R=np.argsort(-S,1)
            print(m,k,len(X),'top1 %.3f top3 %.3f top5 %.3f'%tuple(np.mean([y in [u[j] for j in r[:n]] for r,y in zip(R,Y)]) for n in (1,3,5)),'%.0f ms'%(dt*1e3),flush=True)
            if m=='sl_v_int8.onnx':
                import collections
                bad=collections.Counter((y,u[r[0]]) for r,y in zip(R,Y) if u[r[0]]!=y);print(bad.most_common(14))
