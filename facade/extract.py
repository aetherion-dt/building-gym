import ifcopenshell as o, ifcopenshell.geom as g,ifcopenshell.util.unit as unit, numpy as np, shapely as sh,json,collections,concurrent.futures
def model(k):
 m=o.open(k+'.ifc');cfg=g.settings();cfg.set('use-world-coords',True);cfg.set('disable-opening-subtractions',True)
 scale=unit.calculate_unit_scale(m)
 storeys=sorted((round(x.Elevation*scale,2),x.Name) for x in m.by_type('IfcBuildingStorey') if x.Name!='Outdoor Area')
 boxes=[];miss=collections.Counter()
 for i,typ in enumerate(['IfcWall','IfcWindow','IfcSlab','IfcRoof','IfcDoor']):
  for ob in m.by_type(typ):
   try:
    geo=g.create_shape(cfg,ob);v=np.array(geo.geometry.verts).reshape(-1,3)
    r=sh.minimum_rotated_rectangle(sh.MultiPoint(v[:,:2]))
    p=np.array(r.exterior.coords);l,b=np.diff(p,axis=0)[:2]
    if np.linalg.norm(l)<np.linalg.norm(b):l,b=b,l
    zmin,zmax=v[:,2].min(),v[:,2].max()
    x,y=p[:4].mean(axis=0);a=np.arctan2(l[1],l[0])
    if i in (2,3) and np.linalg.norm(l)>90:continue
    boxes.append([i,x,y,(zmax+zmin)/2,np.linalg.norm(l),np.linalg.norm(b),zmax-zmin,a])
   except Exception as e:miss[typ]+=1
 v=np.array(boxes);print(k,collections.Counter(v[:,0]),miss,np.round(np.percentile(v[:,1:7],[0,50,100],axis=0),1),storeys,flush=True)
 windows=v[v[:,0]==1]
 center=(windows[:,1:3].max(0)+windows[:,1:3].min(0))/2
 v[:,1:3]-=center
 print(k,'window heights',collections.Counter(np.round(windows[:,3],0)).most_common(18),'north',[(q.TrueNorth.DirectionRatios if q.TrueNorth else None) for q in m.by_type('IfcGeometricRepresentationContext',include_subtypes=False)],flush=True)
 return dict(boxes=v.round(4).tolist(),levels=storeys)
if __name__=='__main__':
 with concurrent.futures.ProcessPoolExecutor(3) as p:json.dump(list(p.map(model,['FIN','ITA','POL'])),open('sites.json','w'),separators=(',',':'))
