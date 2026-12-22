# Data attribution

Veliskaki, Angeliki · Koltsios, Stavros · Giannopoulos, Georgios · Klonis, Panagiotis · Bazakas, Charalampos · Papadopoulou, Georgia · Kuivjõgi, Helena · Võsa, Karl-Villem · Ferrantelli, Andrea · Kurnitski, Jarek · Ioannidis, Dimosthenis · Tzovaras, Dimitrios (2025). [SmartlivingEPC public building BIM model and measurements](https://doi.org/10.5281/zenodo.15782433), v1. Zenodo. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).


## Archived observations

The [Taltech.zip dataset](https://zenodo.org/api/records/15782433/files/Taltech.zip/content) was reduced to seven source calendar days, 17–23 March 2025. Timestamps are taken as recorded, with no inferred time zone. Each of 96 daily intervals includes observations from its start, excluding the next quarter-hour. Samples in the same interval are averaged per variable, rounded to two decimals. Missing intervals are null and interrupt the line. Data and derivative plots retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- d2948a1d-b2a0-435b-a9f6-abe67df61b70 · CO2SENSOR (ppm), TEMPERATURESENSOR (°C), HUMIDITYSENSOR (%).
- 08e2d921-2317-4642-b003-90bc1fce878a · PM25SENSOR (µg/m³), separate device.

Device placement relative to the floor plan is unverified. The replay does not establish room identity, occupancy, an emission event or actual ventilation operation. Any selected-room initialization is a hypothetical scenario.

## Tallinn weather replay

[Keskkonnaagentuur, Estonian Environment Agency](https://www.ilmateenistus.ee/kliima/ajaloolised-ilmaandmed/) · Tallinn-Harku station AJHARK01 · [data dictionary and time reference](https://keskkonnaportaal.ee/avaandmed/kliimaandmestik/kliimaandmestiku-kirjeldus) · [open data attribution](https://keskkonnaportaal.ee/avaandmed).

The hourly archive provides instantaneous temperature TA (°C) and hourly sunshine duration SDUR1H (minutes). The 2025 input contains 8,760 observations of each. UTC observations are aligned to Europe/Tallinn, including summer time. Temperature is interpolated between hourly values from 08:00 through 19:00. Each hourly sunshine sum is assigned to the preceding hour. The sunshine fraction drives an illustrative daylight factor of 0.35 plus 0.65 times that fraction. Sunshine duration is neither measured irradiance nor observed cloud cover. Derived energy is rounded to the nearest Wh per component and day. The day view computes with unrounded values.

## Daily forecast check

Two cumulative SmartlivingEPC meter series from the archive cited above are evaluated separately. The source reports kWh. End use and meter boundaries are unverified. The source timestamps have no explicit offset. Weather is matched by calendar date assuming the meter dates follow local civil dates. The check does not establish billing accuracy, real-time data availability or the performance of the 3D room model.

For each clock hour, use the first reading in minute zero. Require all 25 hour boundaries, from midnight through the next midnight. Drop days with a counter reversal or no net change. Daily usage is the difference between endpoints. Forecasts are compared over 1 July 2024 through 30 June 2025. Score only dates with valid usage, a valid seven-day lag and at least seven similar prior dates. Coverage can bias the results.

For each target, take past days of the same weekday/weekend type 2–120 days earlier. Each day’s weather features use its own two-day lag. The temperature feature is the mean of 12 daytime samples. The sunshine feature is the sum of 11 hourly durations in hours. Rank by absolute temperature difference divided by 5, plus absolute sunshine difference divided by 6, plus age in days divided by 90. Use median consumption of the nearest seven. The baseline repeats the consumption seven days earlier. Observations from the target day and future days are excluded from prediction. This is a retrospective test using archived records.

| Meter ID | Scored days | MAE, kWh/day | Prior-week MAE, kWh/day | WAPE |
| --- | ---: | ---: | ---: | ---: |
| 33281c95-d69f-4611-a0c7-38790e115426 | 265 | 131.8 | 124.6 | 13.4% |
| 065931eb-3930-492c-ac91-85a0936fcf82 | 267 | 49.3 | 53.9 | 40.4% |

Mean absolute error (MAE) averages absolute daily differences. Weighted absolute percentage error (WAPE) divides their sum by total measured consumption. The forecast has higher MAE on the first meter and lower MAE on the second.

### Reproduction

Using Python 3.9 or later with the Europe/Tallinn time zone available, Node.js and the original Taltech.zip, run these commands from this directory. A revised upstream observation may change the generated output.

```sh
for year in 2024 2025
do
  curl --fail --location "https://keskkonnaandmed.envir.ee/f_kliima_tund?jaam_kood=eq.AJHARK01&aasta=eq.$year&element_kood=in.(TA,SDUR1H)&select=kuu,paev,tund,element_kood,vaartus&order=kuu,paev,tund,element_kood&limit=18000" --output "$year.json"
done
python3 prepare_seasons.py 2024.json 2025.json Taltech.zip > prepared.json
node simulate-year.cjs prepared.json > season-data.js
node model.test.cjs
```
