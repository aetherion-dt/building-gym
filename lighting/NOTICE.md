# Data attribution

Veliskaki, Angeliki · Koltsios, Stavros · Giannopoulos, Georgios · Klonis, Panagiotis · Bazakas, Charalampos · Papadopoulou, Georgia · Kuivjõgi, Helena · Võsa, Karl-Villem · Ferrantelli, Andrea · Kurnitski, Jarek · Ioannidis, Dimosthenis · Tzovaras, Dimitrios (2025). [SmartlivingEPC public building BIM model and measurements](https://doi.org/10.5281/zenodo.15782433), v1. Zenodo. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The embedded TalTech model and environmental series in twin.html are adaptations. Aetherion simplified IFC geometry, extracted window and room boundaries and aggregated selected measurements by hour. These data and the corresponding visual material in twin.png retain CC BY 4.0 attribution. The MIT license applies to the software. Virtual luminaires, occupancy, sky profiles and control policies are simulated. No endorsement is implied.


BIM4EEB Project, [BIM4EEB Demonstration building BIM Model](https://doi.org/10.5281/zenodo.6685810), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The FIN, ITA and POL IFC models were converted to simplified surfaces and window bounds. No private apartment plans were reconstructed. These adaptations and their visual representations retain CC BY 4.0 attribution. Three.js r180 is distributed under the MIT license reproduced in sites.html and the viewer source directory.

## Additional sites

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [coordinate and attribute extract](footprints.json) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separately from the MIT code. Each way ID resolves at https://www.openstreetmap.org/way/ followed by its number. Coordinates are longitude, latitude in degrees. The viewer projects rings to local metres, extrudes them and adds illustrative equal-height levels and perimeter panels. No surveyed windows, live occupancy, interior plans or operator endorsement are implied. Kyoto covers the hotel base only. The Marina Bay deck is unlit.

## Measured workplanes and daylight pairs

- Behnam Rosti, [Low-cost modular monitoring system for indoor lighting assessment](https://doi.org/10.5281/zenodo.18770001). Selected the conventional and diffused grids and five workplane heights. The common 80 cm plane is counted once in the six grids. Order runs along x, then from positive to negative y.
- Hande Apak and Ibrahim Erol, [Point level measured and simulated illuminance data for cellular classrooms and an open plan design studio](https://doi.org/10.17632/n8vyf75696.1). Matched measured and simulated values by floor, room, point and hour window. Signed error is simulated minus measured. The mean absolute error uses the individual point errors.

Both records use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The extracts, visualizations and screenshots select, reorder and round source fields. The studies use different buildings and conditions.

From the lighting directory run `python3 workplane/prepare.py ECODAQ_DIRECTORY DAYLIGHT_WORKBOOK.xlsx > /tmp/workplane-samples.js` and compare with [samples.js](workplane/samples.js). The first directory contains df_conv.csv, df_diff.csv and df_height.csv. The script verifies the published files before extraction.
