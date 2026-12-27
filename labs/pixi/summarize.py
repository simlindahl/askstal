import numpy as np,json
for f in ['split','opt']:
 r=json.load(open(f+'.json'))
 for k in ['canvas','gpu']:
  a=[e for e in r if e['kind']==k]
  print(f,k,len(a),np.round(np.percentile([e['times'] for e in a],[50,95]),1),np.unique([e['count'] for e in a]),np.sum([e['up'] for e in a]))
