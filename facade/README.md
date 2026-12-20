# Façade viewer

Download the three IFC files from [BIM4EEB Project](https://doi.org/10.5281/zenodo.6685810) and save them as FIN.ifc, ITA.ifc and POL.ifc. Run the two geometry steps in this directory with Python 3.12, NumPy, Shapely 2 and IfcOpenShell. The web demo does not send IFC files or control devices.

```sh
python3 extract.py
python3 shells.py
npm install --no-save three@0.180.0 esbuild@0.25.10
npx esbuild run.js --bundle --minify --outfile=../lighting/viewer.js
```

The JSON data in the models script element in lighting/sites.html is the content of models.json. Wall, slab, roof and door meshes use centimetre coordinates. Window bounds use metres. The WebGL 2 view uses the meshes. A reduced canvas view uses oriented boxes. See [attribution](../lighting/NOTICE.md).
