import numpy as np,onnxruntime as o,ev
s=o.InferenceSession('sl_t_fp16.onnx');r=[]
for i in range(0,len(ev.ps),16): r.append(s.run(['pooler_output'],{'input_ids':np.array([(ev.T.encode(p.lower()).ids[:64]+[0]*64)[:64] for p in ev.ps[i:i+16]],np.int64)})[0].astype(np.float32))
r=np.concatenate(r);r/=np.linalg.norm(r,axis=1,keepdims=True);np.savez('text16.npz',E=r,ids=np.array(ev.ids));print(r.shape,(r*ev.E).sum(1).mean())
