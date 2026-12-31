import numpy as np,onnxruntime as o,sys
from ev import *
so=o.SessionOptions();so.intra_op_num_threads=4
X,Y=load('../food/tf25ev.parquet',tf,14);s=o.InferenceSession('sl_v_q4f16.onnx',so);V=np.concatenate([s.run(['pooler_output'],{'pixel_values':X[i:i+8]})[0] for i in range(0,len(X),8)]);V/=np.linalg.norm(V,axis=1,keepdims=True);np.savez('proto.npz',V=V,Y=np.array(Y));print(V.shape)
