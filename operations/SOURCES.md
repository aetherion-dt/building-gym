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

### R52 midnight-to-midnight samples

`meeting/day-records.js` uses the 2025 Tallinn-Harku file from the download instructions below. For 1 July, 5 July and 18 January in that order, let `d` be 00:00 in Europe/Tallinn. Each row contains the epoch seconds of `d`, TA at hours 0 through 24 and SDUR1H at hours 1 through 24. The latter gives sunshine minutes over the preceding hour. The last temperature is the next local midnight. None of these dates crosses a clock change. The daytime overlap is checked against `season-data.js`. The same station data are used for hypothetical orientations. No indoor measurements enter this comparison.

## Daily forecast check

Two cumulative SmartlivingEPC meter series from the archive cited above are evaluated separately. The source reports kWh. End use and meter boundaries are unverified. The source timestamps have no explicit offset. Weather is matched by calendar date assuming the meter dates follow local civil dates. The check does not establish billing accuracy, real-time data availability or the performance of the 3D room model.

For each clock hour, use the first reading in minute zero. Require all 25 hour boundaries, from midnight through the next midnight. Drop days with a counter reversal or no net change. Daily usage is the difference between endpoints. Forecasts are compared over 1 July 2024 through 30 June 2025. Score only dates with valid usage, a valid seven-day lag and at least seven similar prior dates. Coverage can bias the results.

For the weather comparison, take past days of the same weekday/weekend type 2–120 days earlier. Each day’s weather features use its own two-day lag. The temperature feature is the mean of 12 daytime samples. The sunshine feature is the sum of 11 hourly durations in hours. Rank by absolute temperature difference divided by 5, plus absolute sunshine difference divided by 6, plus age in days divided by 90. Use median consumption of the nearest seven. The baseline repeats the consumption seven days earlier. Observations from the target day and future days are excluded from prediction. This is a retrospective test using archived records.

### Model comparison

The weather match uses the median of seven similar days. It can retain a past demand level too long. On 27 and 29 November and 2 December 2024 the forecast for meter A was 1,397.072 kWh on all three days. Measurements were 967.408, 896.000 and 940.432 kWh. For 29 November, four of seven matches came from 11–15 November when usage was high. The new estimate was 973.680 kWh. The meter does not identify what caused demand to fall.

The adaptive forecast uses daily consumption only. All inputs for D end by D−2. The prior week value D−7 is required. W is the median of valid loads 7, 14 and 21 days earlier. Two windows end at D−2 and start at D−8 and D−15 respectively. For each window take the latest three available days of the same type as D (weekday or weekend), or fewer if necessary.

- Recent demand averages five inputs with equal weights. These are the previous week's value, W, the two window means and the average of the newest valid loads from D−2 through D−7 (any type) and the longer window (same type).
- Weekday demand averages D−7 and W. Reconstruct both estimates for the previous eight matching weekdays. Require at least three complete comparisons and at least a 20% margin (strictly lower than 0.8 times the recent-demand absolute error sum) to switch to weekday demand.
- With fewer than three comparisons, use 50% recent demand, 25% weekday demand and 25% of the longer window sample median. The comparison count is shown beside the chosen estimate. Missing dates retain their calendar positions. The forecast at D never uses the current day's usage.
- Apply a final 50% adjustment using the longer window. When fewer than four weekly comparisons are available, blend with its median. Otherwise average that median and the latest matching day. Use this adjustment only when its earlier absolute error sum is strictly below 1.1 times that of recent demand across the same weeks.
- In season-data.js each scored row contains the date, measured kWh, new forecast, prior week value, weather forecast, strategy (0 recent, 1 weekday, 2 limited history), comparison count and adjustment (0 unchanged, 1 median, 2 median and latest). All forecasts are historical simulations.

Average absolute error (MAE) is in kWh/day. WAPE divides total absolute error by total measured consumption for those same dates. Both metrics exclude invalid reads and dates without a comparison. These meter records do not establish savings in the 24 simulated rooms.

| Meter | Period | Days | Adaptive MAE | Weather MAE | Prior week MAE | Adaptive WAPE |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A · 33281c95-d69f-4611-a0c7-38790e115426 | Jul 2024–Jun 2025 | 265 | 103.8 | 131.8 | 124.6 | 10.6% |
| B · 065931eb-3930-492c-ac91-85a0936fcf82 | Jul 2024–Jun 2025 | 267 | 44.1 | 49.3 | 53.9 | 36.1% |
| A | Jan–Jun 2025 | 97 | 116.5 | 130.2 | 130.9 | 12.0% |
| B | Jan–Jun 2025 | 89 | 52.7 | 60.4 | 64.7 | 40.1% |
| A | Apr–Jun 2025 | 56 | 82.6 | 76.8 | 93.9 | 9.1% |
| B | Apr–Jun 2025 | 44 | 92.9 | 102.0 | 114.3 | 39.0% |

The shorter periods overlap. TalTech dates, a BDG2 sample and Portuguese customer errors informed model selection. The [previous model](https://github.com/aetherion-dt/building-gym/blob/cd41ef4/operations/forecast.py) scored 106.36 and 44.85 kWh/day over the full year. Its January–June MAE of 115.99 for A was slightly better. Weather matching still wins on A in April–June. These are retrospective comparisons with incomplete coverage.

### External electricity checks

Each series has equal weight in the mean WAPE. Compare the same valid dates against consumption seven calendar days earlier. Require at least 180 paired dates in the scoring year. The share of meters with lower error describes wins against this one baseline. It is not a prediction accuracy percentage. Differences between sites, time spans and sampling conventions limit transfer. No raw external meter files are bundled.

| Archive | Included | Paired days | Mean WAPE, prior week → adaptive | Lower / higher / tied |
| --- | ---: | ---: | ---: | ---: |
| BDG2 · 2017 | 1,467 of 1,578 buildings | 503,897 | 15.91% → 12.55% | 1,463 / 3 / 1 |
| UCI Portugal · 2014 | 368 of 370 clients | 133,497 | 8.01% → 6.59% | 366 / 2 / 0 |

Compared with the previous adaptive rule, mean WAPE on BDG2 fell from 13.18% to 12.55%. Among buildings, 1,103 improved, 362 worsened and two tied. A partial record (under 330 paired days) saw more regressions, 78 of 267 versus 284 of 1,200 for the remaining group. Coverage alone does not explain the errors. For Portugal the average fell from 6.68% to 6.59%, with 256 improvements and 112 regressions.

A separate period check used Portugal in 2011 after fixing the new adjustment. Retain all four years in the reader by removing the first 731-day skip. Use indices [77,365) from 1 January 2011 and the same minimum of 180 paired days. Among 159 customers and 45,766 days the previous and current mean WAPE were 4.664% and 4.624%. 84 customers improved and 75 worsened. Customers can overlap across periods.

**BDG2**. Miller, C., Kathirgamanathan, A., Picchetti, B. et al. [The Building Data Genome Project 2](https://doi.org/10.1038/s41597-020-00712-x), Scientific Data 7, 368 (2020). Use the [project's raw electricity and metadata](https://github.com/buds-lab/building-data-genome-project-2), including 2016 history. Sum 24 positive finite hourly kWh values per source calendar day. Treat zero hours as invalid, which can exclude genuine shutdowns. Group by primary use, across 18 sites. The BDG2 summary in validation-data.js is an aggregated adaptation under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

**Portugal**. Trindade, A. (2015). [ElectricityLoadDiagrams20112014](https://doi.org/10.24432/C58C86), UCI Machine Learning Repository. Portuguese customer points are not assumed to be individual buildings. Use 2013 history. Interpret each 15-minute value as ending at the listed time, sum the 96 samples and divide by four for kWh. Keep the provider's clock-change convention and individual zeros. Exclude all-zero days. The UCI summary in validation-data.js is an aggregated adaptation under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Run these separately to regenerate the aggregate file. The scripts verify the input file digests.

```sh
source_url=https://media.githubusercontent.com/media/buds-lab/building-data-genome-project-2/master/data
curl -fL "$source_url/meters/raw/electricity.csv" -o electricity.csv
curl -fL "$source_url/metadata/metadata.csv" -o metadata.csv
curl -fL https://archive.ics.uci.edu/static/public/321/electricityloaddiagrams20112014.zip -o portugal.zip
python3 check_buildings.py electricity.csv metadata.csv > validation-data.js
python3 check_clients.py portugal.zip >> validation-data.js
python3 test_forecast.py
```

## Meter check

[Model versus meter](https://labs.atrn.ai/demo/building-gym/operations/?role=year#meterCheck) uses the normal-operation hours of the two rooftop units described under [Field units](#field-units), in the same units.js file.

- Tuning and scored weeks never overlap. Colchester is tuned on 31 July – 30 September 2020 and scored on June–September 2021 (2,856 of 2,928 hours). Milford is tuned on 10–24 August 2021 and scored on 25 August – 29 September 2021 (845 of 864 hours).
- `simulateMeter` calls the one-minute `heatStep` of model.js. Inputs are the hourly outdoor temperature, interpolated within the hour, and whether the unit runs. The zone starts from the logged indoor temperature after every gap. Cooling only, COP 3.5, 0.5 air changes per hour while off. Sunlight, humidity and occupancy are not inputs.
- Six effective values are fitted by least squares on the tuning weeks with a coordinate search. They are area, heat gains while on and off, air changes, setpoint and fan power. `node fit_meter_check.cjs` prints them. They are not survey data and some sit at the edge of the allowed range, so read them as curve-fitting constants.
- The unit counts as running above a tenth of its 95th percentile power. The learned schedule marks each hour of a weekday, Saturday or Sunday that ran at least half the time in the tuning weeks. The run-log case takes the same on/off state from the scored meter itself. It is the best case for a separate log.
- Hourly error is the sum of absolute differences divided by the metered sum. Four-week totals use every 28-day window with at least 90% of its hours, 95 windows at Colchester and nine at Milford. The windows overlap. “Usual” is the median absolute error.
- Repeating the average of the same hour and day type, without a heat balance, gives an hourly error of 47.8% at Colchester and 88.3% at Milford. The heat balance adds little hour by hour.
- From September 2021 the Milford unit also ran at night (16% of the hours between 00:00 and 06:00 in the tuning weeks, 60% in the scored weeks). The dataset labels these weeks normal and gives no reason.
- For the winter comparison, weekdays from January to 26 June 2025 are grouped by daytime mean temperature at Tallinn-Harku. The model covers 37 days below 2 °C and 34 above 12 °C. TalTech meter A has 19 and 24 such days, meter B 20 and 19.

### Your own meter file

The third tab, also at [?role=year&meter=own#meterCheck](https://labs.atrn.ai/demo/building-gym/operations/?role=year&meter=own#meterCheck), reads a CSV that a visitor chooses. `own-meter.js` parses and scores it in the browser and makes no request.

- The file needs a time and a power column. Commas, semicolons and tabs, decimal commas, separate date and clock columns, AM/PM, UTF-8, EUC-KR, Shift_JIS and UTF-16 are recognized. A column in kWh becomes kW through the interval, and W, MW, Wh and MWh are converted. A column without a unit is read as kW, and the page says so. Title rows above the heading and lines starting with `#` are skipped.
- Limits, forecasts, peaks, reactive power and running totals are passed over when the file also has the load. In a semicolon file, 366 beside 1,905 means thousands. Times from 01:00 to 24:00 name the end of a reading and move back by one interval.
- A day or more of zeros counts as no use, and the page names it because a file cannot tell an idle building from a meter that was cut off.
- Readings become hourly means. Hours with under 75% of their readings, blank or unreadable lines and negative values are left out and counted on the page. Clock times are used as written, without a time zone.
- The file has no temperature, so the heat balance is not used. The average of the same hour on weekdays, Saturdays and Sundays in the first half of the recorded hours is repeated over the second half. The error measures are the ones above. At least 28 days are needed, 14 for each half.
- Workbooks, missing or ambiguous dates, hours side by side in columns, two possible power columns, a column with one constant value, a comma that could be a thousand or a decimal, readings more than an hour apart, running totals, several meters in one list and files over 40 MB are refused with the reason.
- The sample is the Colchester record for June–September 2021 from the Field RTU dataset (CC BY 4.0). It is a single cooling unit, so weather explains much of its error.

`node own-meter.test.cjs` checks the formats, the refusals in three languages and the arithmetic against a separate calculation.

`node meter-check.test.cjs` recomputes the published errors, checks that the scored meter does not leak into the model and confirms that the constants sit at a minimum of the tuning weeks.

## Office load review

[Compare buildings](https://labs.atrn.ai/demo/building-gym/operations/?role=portfolio) uses every office column in BDG2 (296), including incomplete records. The separate forecast evaluation above requires 180 paired days and retains 277 offices. Office IDs follow office column order. The [BDG2 attribution](https://doi.org/10.1038/s41597-020-00712-x) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) apply to the derived office tables, charts and exports. No customer or device relationship to the lighting simulation is implied.

The four review weeks begin 4 September 2017. Require 24 positive hourly readings per day. Aggregate hours 00–05 and 06–23 separately. For each date, use at least five valid days out of the previous eight matching weekdays. Store the two totals, their historical medians, the night median absolute deviation and sample count. Round loads to 0.01 kWh before classification. Omit incomplete comparisons.

A night is flagged when the difference from its median exceeds both the chosen percentage of that median and three median absolute deviations. At least five comparable dates and two flagged nights per week trigger a review. The day-and-night label means daytime consumption also exceeded the selected percentage on at least half of the flagged dates. The relative sort uses the sum of flagged differences divided by the sum of those reference values. No cooling, occupancy, holiday or operating-hours correction is assumed. A large difference can reflect legitimate demand or a change in metering. Estimated recoverable energy and actual faults are unknown.

Run `python3 prepare_offices.py electricity.csv metadata.csv > office-data.js` with the validated inputs above. Run `node portfolio.test.cjs` to check the comparisons and simulated lighting queue.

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

## Calendar

[Weekend and holiday checks](https://labs.atrn.ai/demo/building-gym/operations/?role=year#calendarReview) use the electricity sources and terms above. The original model remains available in the meter and cross-site panels. The calendar comparison starts with that model and uses data ending at D−2. No weather observation from the target date enters these predictions.

- Dates are frozen from python-holidays 0.69 for the US, England, Ontario, Ireland, Estonia and Portugal. BDG2 uses the site and timezone mapping in `calendar_check.py`. These dates approximate operating schedules. A public holiday has priority over a weekend. Actual closures are unknown.
- Look back 35 days, skipping holidays and missing readings. Require at least two weekend days and three weekdays. For a weekend, scale the recent same-weekday median by the square root of the weekday load ratio. Limit the candidate to ±20% and blend it equally with the baseline. For a holiday, average recent Sunday and weekend medians and cap the downward adjustment at 30%. Ordinary weekday forecasts stay unchanged.
- Retain series with at least 180 scored days and at least one observation in the selected group. Pooled WAPE divides the sum of absolute errors by the sum of actual demand. The other view gives each meter's WAPE equal weight. Reductions and increases count meters. A few holiday observations can produce unstable estimates.
- Every third series starting at index zero informed the adjustment. Validation groups contain the remaining columns in the original order. These are retrospective checks. Buildings may share sites, and the baseline has been tested on these archives before. The full cohorts include tuning meters. The earlier-year panels start after 180 days for BDG2 and 77 for Portugal. These periods overlap the history used in later tests.

| Cohort | Meter series | Weekend WAPE | Holiday WAPE |
| --- | ---: | ---: | ---: |
| BDG2 2017 validation | 977 | 8.69 → 8.46% | 12.07 → 10.36% |
| Portugal 2014 validation | 246 | 6.73 → 6.32% | 11.87 → 11.60% |
| Portugal 2013 | 339 | 7.62 → 7.37% | 10.84 → 11.77% |

Holiday errors increased for 195 of 339 Portuguese accounts in the 2013 check. Check the operating calendar and score locally before adopting the adjustment. TalTech meters A and B each have only eight scored holidays. The BDG2 adaptation in calendar-data.js is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The UCI and SmartlivingEPC adaptations retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Field units

[Field comparison](https://labs.atrn.ai/demo/building-gym/operations/?role=portfolio&review=hvac) uses the field portion of [Roof top unit](https://faultdetection.lbl.gov/dataset/rtu/) from Granderson, Lin, Chen and colleagues, LBNL Fault Detection and Diagnostics Datasets, [DOI 10.25984/1881324](https://doi.org/10.25984/1881324), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [field tables F1–F3](https://fdddata.lbl.gov/data/Simulated_LBNL_FDD_Data_Sets_RTU/LBNL_FDD_Data_Sets_RTU.pdf) for the variables and labels. The adaptation in units.js contains hourly means from two units. Simulated and laboratory cases are excluded.

- Milford, Connecticut restaurant. Stage two failed to engage during June 9 – August 8, 2021. Normal records cover August 10 – September 29, 2021.
- Colchester, Connecticut distribution center. Circuit B had a 40% refrigerant undercharge during June 1–29, 2020. Normal records come from July 31 – September 30, 2020 and June–September 2021. The calendar gap has no samples.
- Each hour requires 60 distinct valid minutes. Convert mean RTU_TOT_WATT to kW. Match within a unit on source clock hour and weekday or weekend, outdoor temperature tolerance of 1, 2 or 3 °C and relative humidity difference up to 10 percentage points. Rank all eligible pairs by absolute temperature difference plus humidity difference divided by ten. Accept closest pairs first, breaking ties in input order, without replacement. Pairing never uses equipment power or indoor temperature.
- With ±2 °C, Milford matches 922 of 1,411 fault hours and Colchester matches 619 of 676. Mean power changes from 4.32 to 3.74 kW and from 2.33 to 3.32 kW respectively. The chart averages pairs within each hour of day. The headline weights each matched hour equally. Check the indoor temperature change and matched coverage before interpreting power. The source does not establish a repair timestamp, setpoints, operating schedules or comparable loads. Differences cannot be attributed to a specific repair or turned into verified savings.

Reproduce both panels from the electricity inputs above, Taltech.zip and the RTU data archive saved as rtu.zip.

```sh
python3 calendar_check.py electricity.csv metadata.csv portugal.zip Taltech.zip > calendar-data.js
python3 prepare_units.py rtu.zip > units.js
python3 test_calendar.py
node evidence.test.cjs
```

## Three independent field replays

- Simon Pommerencke Melgaard et al., [six Danish offices](https://doi.org/10.5281/zenodo.10673763). The extract covers local time 07:00–18:55 on 13 March and 6 June 2023 with the original UTC offsets. Six rooms × two days × 144 five-minute samples gives 1,728 records. Office geometry is schematic. Ceiling illuminance does not directly measure desk illuminance or lighting consumption.
- Tallinn University of Technology, [School data](https://doi.org/10.5281/zenodo.23317530). Three classrooms with matching channels have 288 pairs of CO₂ and temperature readings each for 11 November 2020. Differences between 25 consecutive meter readings give 24 hourly intervals and 116.21 kWh for SV08. The register covers all 22 served rooms. No room-level electricity is allocated.
- Zeynep Duygu Tekler, Eikichi Ono, Yuzhen Peng, Sicheng Zhang, Bertrand Lasternas and Adrian Chong, [ROBOD v7](https://doi.org/10.6084/m9.figshare.19234530.v7). Room 2 has 288 five-minute rows for 14 December 2021. A second illuminance series reads the sample eight hours earlier as a sensitivity test. The primary series retains the recorded time. An empty-room interval is not a measured saving.

These data use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site selects fields and dates, groups channels, converts units and draws charts. Source files are checked by the extractors.

From this directory run the following with the credited source downloads, then compare the output against [office/readings.js](office/readings.js), [school/data.js](school/data.js) and [metered-day.js](metered-day.js).

```sh
python3 office/prepare.py dataset__2023_02_27__2023_12_31.csv > /tmp/office-readings.js
python3 school/extract.py school_open_data_EST.zip > /tmp/school-data.js
python3 build-metered.py ROBOD_ROOM_ARCHIVE.zip --day > /tmp/room-day.js
```
