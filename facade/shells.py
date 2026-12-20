import json,numpy as np, ifcopenshell as o, ifcopenshell.geom as g
data=json.load(open('sites.json'))
for index,k in enumerate(['FIN','ITA','POL']):
 m=o.open(k+'.ifc');config=g.settings();config.set('use-world-coords',True)
 first=g.create_shape(config,m.by_type('IfcWindow')[0]);v=np.array(first.geometry.verts).reshape(-1,3)
 ref=next(b for b in data[index]['boxes'] if b[0]==1);center=(v[:,:2].min(0)+v[:,:2].max(0))/2-ref[1:3]
 print(k,center,flush=True);ls=[]
 for ti,tp in enumerate(['IfcWall','IfcSlab','IfcRoof','IfcDoor']):
  vv=[];ff=[]
  for ob in m.by_type(tp):
   if not ob.Representation:continue
   try:geo=g.create_shape(config,ob)
   except:continue
   verts=np.array(geo.geometry.verts).reshape(-1,3);verts[:,:2]-=center
   if not np.isfinite(verts).all() or np.max(abs(verts))>95:continue
   ff.extend((np.array(geo.geometry.faces)+len(vv)//3).tolist());vv.extend((verts*100).round().astype(int).flatten().tolist())
  ls.append([vv,ff])
 data[index]['meshes']=ls
 print([(len(a)//3,len(b)//3) for a,b in ls],flush=True)
json.dump(data,open('models.json','w'),separators=(',',':'),allow_nan=False)
