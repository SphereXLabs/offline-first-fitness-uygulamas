"""Metin + görüntü prototiplerini tek etiket matrisine indirir (assets/data/food-labels.json)."""
import numpy as np,json,base64
T=np.load('text16.npz');P=np.load('proto.npz');ids=T['ids'];E=T['E'];nm=lambda x:x/np.linalg.norm(x,axis=-1,keepdims=True)
G=[];gi=[];i=0
while i<len(ids):
    n=1 if ids[i]=='_no' else 3; G.append(nm(E[i:i+n].mean(0)));gi.append(str(ids[i]));i+=n
mu=P['V'].mean(0);a=.15;b=[]
for k,c in enumerate(gi):
    if c in set(P['Y']): p=P['V'][P['Y']==c].mean(0)-mu; G[k]=G[k]+a*p; b.append(-float(a*p@mu))
    else: b.append(0.)
G=np.stack(G);s=np.abs(G).max(1)/127;Q=np.round(G/s[:,None]).astype(np.int8)
json.dump({'dim':768,'ids':gi,'bias':[round(x,5) for x in b],'scale':[float('%.6g'%x) for x in s],'data':base64.b64encode(Q.tobytes()).decode()},open('../../assets/data/food-labels.json','w'),separators=(',',':'))
# ölçüm
D=np.load('data.npz');u=list(dict.fromkeys(gi));H=Q*s[:,None]
for k in('türk','food101'):
    V=np.load(f'V_sl_v_q4f16_{k}.npy');sc=V@H.T+np.array(b);S=np.stack([sc[:,[j for j,i in enumerate(gi) if i==c]].max(1) for c in u],1);R=np.argsort(-S,1);Y=D[k+'y'];top=np.sort(S,1)
    print(k,[round(float(np.mean([y in [u[j] for j in r[:n]] for r,y in zip(R,Y)])),3) for n in(1,3,5)],'skor p5/p50 %.3f %.3f'%tuple(np.percentile(top[:,-1],[5,50])),'fark p10 p50 %.3f %.3f'%tuple(np.percentile(top[:,-1]-top[:,-2],[10,50])),'ret',int(sum(u[r[0]]=='_no' for r in R)))
