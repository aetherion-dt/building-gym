# 3D building operations

## Follow the instrument readings

These replays use separate sites. Date, time and site belong to each recording. None of the measured series drives the R52 dispatch model.

1. [Aalborg](https://labs.atrn.ai/demo/building-gym/operations/office/?lang=en) shows six offices. Start with office A on 6 June at 12:40. Move to 13:00 and 13:05 to separate the on signal, the dimming command and the ceiling reading.
2. [The school replay](https://labs.atrn.ai/demo/building-gym/operations/school/?lang=en) compares three classrooms and the energy register of air handler SV08. Select 08:05 for temperature, 13:45 for CO₂, then 09:00 for the next hour of metered electricity.
3. [Singapore](https://labs.atrn.ai/demo/building-gym/operations/?role=owner&lang=en#meteredStudy) follows room 2 on 14 December 2021. The next hour after the 17:10 occupancy change contains 101.144 Wh of lighting consumption. A separate clock-shift comparison exposes a possible time mismatch.

![Three classroom histories and one shared energy register](../docs/record-school.jpg)

![Five-minute records in the Singapore room](../docs/record-singapore.jpg)

[Sources and replay limits](SOURCES.md)

## A meeting in R52

[Open the room](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#meeting) or [start the guided tour](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&tour=1#meeting). Drag to rotate, pinch or scroll to zoom, and reset the camera with the curved arrow. **Compare lights** uses one camera, one time and two lighting policies. Drag the divider or focus it and press the arrow keys. Use the plan view for a top-down comparison.

- **Operator** — compare the schedule and automatic response, then replay a no-show or missing presence signal.
- **Tenant** — change the lighting preset or extend a meeting by 15 minutes.
- **Owner** — read the energy breakdown and export the paired minute records as CSV.

![Paired electricity breakdown and scenario assumptions](../docs/report.png)

The default replay covers 14:45–16:35 local time on 1 July 2025. The input choices also include 5 July and 18 January from the Tallinn-Harku station archive. The [IFC source](https://doi.org/10.5281/zenodo.15782433) supplies the room boundary and window positions. The 55.33 m² room uses seven simulated 30 W fixtures. Seats, people, luminaire positions and airflow marks are illustrative. The window response is a bounded dimming signal. The [lighting twin](../lighting/README.md) uses a separate, hourly daylight estimate and sky controls.

An unclaimed booking is released after ten confirmed empty minutes from its start. After a meeting, the default empty-room delay is five minutes. An unknown reading resets the delay. Both policies use the same air exchange schedule, with increased ventilation during a missing signal. The automatic controller also holds the lights at full output for this interval.

Each run updates its own indoor temperature and HVAC demand. Electricity includes lighting and modelled heating and cooling at COP 3 and 3.5. Fan, pump and plug loads are excluded. The last 20 minutes include temperature recovery. Sum the first 110 minute samples per policy and divide watts by 60 to reproduce watt-hours. The final timestamp is the closing state. Run `node --test meeting.test.cjs` to check all 486 input combinations.

The interactive room uses a local [Three.js distribution and MIT license](meeting/three/LICENSE).

### Hourly blind planning

[Open the day](https://labs.atrn.ai/demo/building-gym/operations/?day=1&lang=en#meeting). Select **Fixed** or **Auto** to view the same minute. The upper strip gives hourly transmission. The darker the strip, the more light is blocked. Amber shading behind the power curves indicates a higher sunshine contribution. The schedule button lists changes and exports all 1,440 minutes, including separate heating and cooling input power. Summing the minute values in W and dividing by 60,000 yields kWh.

Five illustrative meetings start at 09:00, 11:00, 13:10, 15:00 and 16:30, including on the weekend weather samples. Both runs start at 22 °C and 470 ppm, share the attendance and ventilation sequence and control seven 30 W lights with the same daylight rule. Conditioning targets 22 °C between 08:00 and 19:00 and allows a 1 °C band outside those hours. The first and last samples start at 00:00 and 23:59 local time. The energy total includes the last interval.

The planner scores 1,123 candidates. Three are constant at 100%, 45% or 12%. The others start and end open and use one continuous shaded interval with one or two levels between 06:00 and 20:00, changing only at whole hours. It carries the room temperature between intervals. Relative to full opening, an eligible plan must keep the maximum occupied deviation from 22 °C from increasing and the midnight temperature within 0.05 °C. It minimizes combined lighting, heating and cooling electricity within that set. Ties favor fewer moves. Changing the fixed comparison level leaves the optimized plan intact. The selected fixed setting can violate those constraints.

The full station record is known during optimization. It is a retrospective study. The analysis omits glare, localized comfort, drive electricity, wear, tariffs and plug loads. The window shape comes from the IFC. Roller travel, people and device states are illustrative. No field devices are controlled.

Run `node --test operations/daily.test.cjs operations/meeting.test.cjs` from the project root.

### Graphics recovery

If a browser loses its 3D context, the meeting switches to a floor plan. The 3D button becomes available again after recovery. The lighting twin keeps its blind position and power reading while rendering in Canvas. The campus view keeps the assigned zone on a schematic for the rest of the session.

To reproduce this in a local browser, install the optional Python Playwright package and its Chromium browser. Run `python3 operations/check_graphics.py` from the repository root. The check uses a temporary loopback server and requires WebGL 2 with the `WEBGL_lose_context` extension.

### Paired vacancy trial

[Open the room trial](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#standby). Select any of the 24 rooms or jump to the highest modeled saving. Compare lighting alone, an HVAC setback alone or both. A continuous run of known zero counts starts the delay. A person or an unknown count immediately ends standby and resets the timer. Lighting control switches off fixtures during standby. The HVAC option widens the 22 °C target to 20–24 °C. These are controller setpoints, not guaranteed room temperatures.

Both runs use matching weather, ventilation, booking and occupancy inputs. Each thermostat responds to its own temperature and lighting heat gain. Read **Current** and **Trial** in W at a time, then check the full 08:00–19:00 electrical totals in Wh and the maximum temperature change during occupancy. Shaded intervals mark standby. A positive change means higher consumption. End-of-window temperature can differ. Later recovery, fan and pump electricity are excluded.

**Owner report** exports one room's summary and 660 one-minute records to a local CSV. The two COP values are for heating and cooling. The last two columns mark standby and missing counts. A one-day model cannot establish billing savings or comfort compliance.

Run `node --test operations/room-action.test.cjs` from the repository root to check the time window, controls, recovery, unknown counts and component sums.

![Selected room and minute traces](../docs/standby.png)

[Compare all 24 rooms](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#rooms). Change the metric to compare combined electrical input, lighting power, CO₂ or headcount. **Highest** follows the largest current value. Select a cell to stop playback and locate it on the model. Each sparkline uses the same zero baseline and maximum across the trailing 30 minutes, sampled once per minute. Gaps before 08:00 and unknown counts are left blank. Power includes lighting and electric heating and cooling input only.

![Room grid and selected room on the building model](../docs/room-grid.png)

[Inspect recorded lighting](https://labs.atrn.ai/demo/building-gym/operations/?role=owner&lang=en#fieldStudy) in six Aalborg offices. Adjust the vacancy delay and check which rooms still had active motion signals.

[Open the workday](https://labs.atrn.ai/demo/building-gym/operations/) · [Review the investment](https://labs.atrn.ai/demo/building-gym/operations/?role=owner) · [Data attribution](NOTICE.md)

[Compare the model with real meters](https://labs.atrn.ai/demo/building-gym/operations/?role=year#meterCheck) before using a saving from this page. See [the check below](#model-and-meter).

[Isolate the effect of daylight dimming](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#energy) in a separate 115-space model. It uses the same one-minute heat balance as the operations demo. Its areas, shift, occupancy and equipment assumptions belong to the [lighting twin](../lighting/README.md). Compare the two policies within each model and keep their totals separate.

[Check weekends and holidays](https://labs.atrn.ai/demo/building-gym/operations/?role=year#calendarReview) · Choose a group, compare pooled and per-meter errors and inspect TalTech readings by date. Portugal in 2013 is a counterexample where pooled holiday error increased.

![Weekend and holiday forecast checks](../docs/calendar.png)

[Compare field units](https://labs.atrn.ai/demo/building-gym/operations/?role=portfolio&review=hvac) · Select a site and an outdoor temperature band. Pick an hour in the chart to check individual dates. See [methods, data licenses and limitations](SOURCES.md#field-units).

Open `index.html` in a browser or serve the repository root with a static web server. English, Korean and Japanese are available. Run `node model.test.cjs`, `node energy.test.cjs`, `node annual.test.cjs`, `node meter-check.test.cjs` and `node own-meter.test.cjs` for deterministic checks.

## Which hour changed the most?

[Open the savings view](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner), go to **Hours that changed the most** and select the **Net** value under **Most saved**. With the default settings, the 24 simulated rooms use 2.664 kWh less electricity between 16:00 and 17:00 than the baseline. The floor view pauses at 16:10 in R109. This is the largest instantaneous reduction in the leading component during that hour. The room value is in watts and the hourly total covers all rooms.

![Hourly changes for lighting, heating and cooling compared with the baseline](../docs/hourly-changes.png)

At 10:00, lighting demand falls while heating demand rises. Select that hour in the chart to see the offsetting changes and their sum. Select a different baseline to recalculate both columns. The table evaluates eleven complete hours from 08:00 to 19:00. It excludes field meter data. Run `node energy.test.cjs` to check ties, component totals and room selection.

## Compare buildings

[Review night electricity](https://labs.atrn.ai/demo/building-gym/operations/?role=portfolio) in four recorded weeks. Pick a threshold, open an office and select a night to compare electricity against its historical weekday median. The filtered CSV includes the review reason, coverage and suggested next check. See [source and limits](SOURCES.md#office-load-review).

[Inspect wireless lighting](https://labs.atrn.ai/demo/building-gym/operations/?role=portfolio&review=faults) in a separate three-building simulation. The [campus model](../campus/fleet.js) supplies 24 hourly snapshots for 20,000 fixtures. Serve the repository root so the sibling campus folder is available. Each snapshot represents one hour. An offline light holds 60% output. A missing count keeps the 100% fallback target and excludes that zone from excess calculations. Priorities are occupied output shortfalls, unknown counts and other output mismatches. Within each class, affected hours, zone size, excess Wh and zone ID break ties. The full-day excess only adds positive differences. Output is electrical demand. Illuminance, field repairs and actual savings are unverified. Check marks are local to this page until reload.

**Same time on other days** locates the selected reading within the distribution of the other six dates at that quarter hour. At least three valid comparison dates are required. A week of observations cannot establish a fault.

## Explore a year

Open [Year & accuracy](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year), choose weekdays or all dates, and select a month. The default day for each month has the highest combined consumption in that selection. Choose any included date to replay it. Replay resets the operating rules and COP assumptions to the defaults. The measured inputs are outdoor temperature and sunshine duration. Indoor conditions, electric demand and interventions are modeled. **Savings** uses these 261 weekdays by default. Change a rule or the baseline and the page replays the whole year for that setting. **One day × days** multiplies the selected day instead. With the mild example day and 250 days it gives 4,410 kWh, against 2,682 kWh from the recorded year, because dimming saves less in the heating season.

| 2025 model, kWh | Lighting | Heating | Cooling | Total |
| --- | ---: | ---: | ---: | ---: |
| 261 weekdays, booking hours | 6,655.50 | 21,176.32 | 2,250.74 | 30,082.57 |
| 261 weekdays, adaptive | 3,565.74 | 21,815.82 | 2,018.66 | 27,400.23 |
| 365 days, booking hours | 9,307.50 | 29,609.72 | 3,056.03 | 41,973.26 |
| 365 days, adaptive | 4,980.38 | 30,512.59 | 2,737.27 | 38,230.24 |

The simulation covers 08:00–19:00, with a fresh 21 °C start each day. Weekdays include holidays. Night loads, standby use, equipment outside the model and overnight thermal carryover are excluded. The model cannot establish whole-building savings. See [sources, forecast method and reproduction steps](SOURCES.md).

## Model and meter

[Open the check](https://labs.atrn.ai/demo/building-gym/operations/?role=year#meterCheck). It feeds the outdoor temperature logged at two rooftop cooling units into the heat balance used on this page and compares the calculated electricity with each unit's meter. Six unknown building values are fitted on the first weeks. The errors below come from later weeks only. Choose **Your own file** to score the usual weekly pattern of your own meter with the same error measures. The CSV needs a time and a kW column and stays in the browser.

| Site and running hours | Total | Hour by hour | Four-week totals, usual / worst |
| --- | ---: | ---: | ---: |
| Colchester, weekdays 08–19 assumed | −29.0% | 53.9% | 35% / 42% |
| Colchester, learned from the first weeks | −4.0% | 46.4% | 14% / 24% |
| Colchester, on and off read from the meter | +3.6% | 33.3% | 5% / 15% |
| Milford, weekdays 08–19 assumed | −54.0% | 81.0% | 55% / 56% |
| Milford, learned from the first weeks | −21.3% | 68.4% | 21% / 27% |
| Milford, on and off read from the meter | −6.3% | 35.0% | 4% / 7% |

- The 8.9% yearly saving is smaller than the usual four-week error of 14–21%. A meter could not confirm it against this model as a baseline. Knowing when the unit runs helps more than any other input here.
- Select an hour, a weekday or weekend profile and a week to see where the model misses. Weeks with under 70% of their hours stay unjudged.
- Outdoor temperature and power follow the same clock at both sites. The Milford sensor reads 4.7 °C above Colchester at night and 12.4 °C above at 10:00, which suggests morning sun on the sensor. The dataset does not confirm this.
- Heating is unverified. It is 80% of the modeled year, and the rooftop records cover June to September. On weekdays below 2 °C the 24 modeled rooms use 3.5 times as much as on weekdays above 12 °C. Two TalTech meters show no such rise. They are not mapped to those rooms.
- Occupancy was not logged at either site and no meter covers lighting alone.

[Method and limits](SOURCES.md#meter-check).

## Find lighting left on in empty rooms

[Open the review](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#idlePanel). Choose 5, 10, 15 or 20 minutes. The list ranks continuous lit intervals with confirmed zero occupants by lighting consumption. The meter for each interval shows its position between 08:00 and 19:00. Click a row to inspect the original room, then compare delayed switch-off at the same minute. Return to the review to discard the trial.

A new timer starts on the first lit minute with zero occupants. A normal switch-off, missing count or arrival resets it. It continues across booking boundaries. For a 10-minute delay, only minutes after the first ten are removed. A ten-minute interval alone yields no reduction. The alternative reruns the full day in all rooms with unchanged weather, occupancy, ventilation and bookings. Net reduction subtracts the change in HVAC electricity from the lighting reduction. A late change can affect subsequent heating or cooling, up to the 19:00 cutoff.

With initial conditions, 75 qualifying intervals use 801.15 Wh. Of this, 664.50 Wh occurs during the wait and 136.65 Wh after it. HVAC demand decreases by about 12.01 Wh, producing a modeled net reduction of 148.66 Wh. The 133 Wh used during the R52 counter outage is excluded. This simulation sends no commands to equipment.

## Check daily forecasts

Select a meter in [Year & accuracy](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year#validation). Compare the adaptive estimate with weather matches and the previous week, then check January–June or April–June separately. Gray bands mark unscored dates. Select a day on the plot or use the arrow keys. A positive difference means the estimate exceeded measured use. The group panel below compares building and customer records against the previous week.

## Trace one room through a workday

Use **Play** or drag the timeline. The clock shows simulated local time. Change the advance to one, two or six minutes per step. Color bands show lighting and electrical inputs to heating and cooling. The ring shows the instantaneous mix. The occupancy bar uses the modeled capacity and separates confirmed occupants from rooms with missing readings. **Since 08:00** shows two cumulative lines. The reference follows the setting in **Savings**. The difference can become negative when the selected rules consume more energy. The CO₂ sparkline follows the largest room reading over the last 90 simulated minutes. A fixed status area shows counter health and repair actions.


Choose R52 or pick a colored space on the floor plan. The strip under the map reports the selected room’s simulated occupancy, CO₂ concentration in ppm and air changes per hour (ACH). A missing occupancy signal is shown as unknown.

The floor view uses an orthographic camera. Right-drag to pan and use the wheel or plus and minus controls to zoom. On touch screens, drag with one finger to rotate and use two fingers to pan or pinch. Press Home with the map focused to restore the camera. Furniture and occupants use illustrative geometry. A depth buffer resolves the table, chairs and seated occupants per sample during rotation.

![Meeting room seats and simulated room conditions](../docs/seat-view.png)

Choose a floor to see the rooms in context. Rotate by dragging, use the floor buttons to separate levels, then choose a metric to switch layers. Gray spaces provide architectural context. The building power trace sums lighting and conditioning input for all 24 modeled rooms.

| Time | Experiment | What to compare |
| --- | --- | --- |
| 09:30 | Meeting | Switch between occupancy and CO₂. Compare demand control with 0.5 air changes per hour (ACH). |
| 10:14 | No-show | Disable automatic release. With adaptive lights, an unused reservation holds output at 30%. Releasing it allows lights to turn off. |
| 13:28 | Daylight | Compare clear and cloudy conditions at the same time. |
| 14:09 | Counter outage | Assign a check, then simulate restoration. The two counter readings are missing until restoration or 14:40. Selecting Outage again restarts this case. |
| 18:16 | Closing | Compare adaptive lighting and full output in the investment view. |

## Compare electricity use

**The day, hour by hour** in [Savings](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner) shows 11 one-hour intervals. Each stacked bar adds the electricity used by lights, heating and cooling. The dark marker is the selected baseline. Select a bar to compare that hour, or choose **Peak** to find the day’s largest one-minute mean demand. The room link opens a cutaway of the largest contributor at that minute. Doors and glazing are matched to the nearest outline segments. Dashed lines indicate simulated equipment activity. The display does not model air velocity or infer real equipment positions.

The calculation repeats the thermal simulation with three lighting schedules. Each case applies the same outdoor conditions, initial temperature, ventilation, people and thermostat. Changing light output changes internal heat gain. Electric heating and cooling inputs are calculated separately in each room before summation. The illustrative coefficients of performance (COP) are 3.0 for heating and 3.5 for cooling. Change them in the cost panel to test sensitivity.

| Default simulated workday | Booking hours | Adaptive |
| --- | ---: | ---: |
| Lighting (kWh) | 25.50 | 9.89 |
| Heating input (kWh) | 17.73 | 18.75 |
| Cooling input (kWh) | 30.22 | 27.17 |
| Total electricity (kWh) | 73.46 | 55.81 |

Totals use unrounded one-minute values. The 17.64 kWh decrease includes an increase in heating demand when dimming reduces heat from the lights. Turning off conditioning removes heating and cooling from both sides. Field savings require measurements over comparable periods.

## Compare room temperatures

1. Select **Temp.** under the drawing, then **Room**. Drag the floor plan to inspect the furniture, glazing and sun direction. Scrub the comparison chart to move both traces to the same minute.
2. Switch off heating and cooling. The traces should coincide. Turn it back on and compare a sunny and a cloudy day. Select **Load Tallinn forecast** for a forecast-driven scenario.
3. Open **TalTech sensor replay**. Inspect the peak on 22 March or choose a different interval. Apply its temperature and CO₂ to the selected room at 08:00. Both traces start from the same sample. All other rooms retain the default initial conditions. Clear the example to reset.

**Largest 1 h change** jumps to the end of the largest absolute net change within the selected date and highlights the hour. All five consecutive quarter-hour means must exist. The earliest tie wins. No jump is offered for flat or incomplete series. This does not diagnose a fault.

The hourly change compares two quarter-hour averages exactly one hour apart, including across midnight when available. Daily range shows the observation between that day’s recorded minimum and maximum. Gaps stay missing. Humidity changes use percentage points.

In **A week at a glance**, select any two-hour cell to jump to the highest observed quarter-hour mean. Color intensity uses the selected variable’s weekly range. Stripes indicate incomplete sampling. A cell with no samples is unavailable.

Choose **Compare dates** in the sensor replay and set a reference day. The mean difference uses only 15-minute intervals where both dates have a reading. **Largest gap** jumps to the greatest absolute difference. A missing pair is excluded. The chart uses a dashed line or hollow points for the reference. Differences in relative humidity are in percentage points.

The [weekly archive](SOURCES.md) contains 672 quarter-hour averages each for temperature, relative humidity and CO₂. A separate particulate sensor covers 338 intervals. Missing observations leave gaps. Room assignments are unknown. Combining a historical starting point with a new forecast creates a hypothetical day. To reproduce the archive, run `python3 prepare_week.py Taltech.zip > measurements.js` with the original ZIP.

The optional [MET Norway forecast](NOTICE.md) uses a fixed point in Tallinn. Pressing the button sends a request directly from your browser, sharing your IP with the provider. No geolocation permission is needed. The model checks the issue time, units, ranges and 12 hourly records from 08:00 to 19:00 local time, then interpolates temperature and cloud cover. It uses the current day through the 08:00 hour and the following day thereafter. A failed or incomplete response leaves example weather in place. The original response can be reused until its HTTP expiry.

## Model boundaries

[SmartlivingEPC geometry](NOTICE.md) provides the outlines and openings of 115 spaces over four floors. The modeled rooms, capacity, fixture layout, default weather, people and control rules are synthetic. No requests are sent to devices, booking services or technicians. Changes apply to the replay, including earlier minutes when a policy changes. A repair only applies from the selected minute. Reloading resets the simulation.

- Occupancy is a simulated count with a missing-data state. A scheduled room with no arrivals is released after 10 minutes of confirmed vacancy. A missing count blocks release and automatic dimming.
- Lighting uses a 30 W maximum per fixture, linear dimming, distance to windows and either an illustrative solar path or an approximate solar position for the forecast date. Furniture, window light and shadows are schematic. It does not predict task illuminance.
- CO₂ is a well-mixed balance with a 3 m ceiling, 420 ppm outdoors and a 0.005 L/s source per occupant. Adaptive ventilation uses 0.5 ACH when empty, 3 ACH when occupied, and 6 ACH on data loss or from 920 ppm. These are example parameters. CO₂ is not a proxy for particulate exposure.
- Each room has one thermal mass of 110 kJ/(m²·K). A one-minute heat balance includes 75 W per person, light power, a daylight gain proxy up to 34 W/m² times the daylight fraction, envelope conductance of 0.65 W/(m²·K) and outdoor air exchange. Heating and cooling use proportional control at 28 W/(m²·K), limited to ±90 W/m². The dashed temperature trace uses the same loads and ventilation with no conditioning. There is no heat transfer between rooms.
- Daily energy sums 660 one-minute intervals starting at 08:00. The 19:00 endpoint is excluded. The schedule baseline uses full power only for original bookings, including no-shows. The all-day baseline uses full power for 11 hours.
- Annual net savings equal the combined electricity saved over the recorded weekdays, or one day times the operating days, times the assumed KRW/kWh rate, less annual upkeep. Simple payback divides upfront cost by positive annual net savings. Five-year net present value discounts five equal end-of-year net savings, then subtracts upfront cost. Fan and pump power, taxes, demand charges, financing and residual value are excluded. Changing the dimming setting also affects the workday view.

For field evaluation, replace assumptions with matched operating hours, metered lighting and HVAC electricity and actual costs. The results here are estimates for one synthetic schedule.

## Comparing the switch with recorded presence

S. P. Melgaard et al. (2024), [Aalborg University office measurements](https://doi.org/10.5281/zenodo.10673763), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This independent panel uses the same complete five-minute intervals as the Occupancy Engine field comparison. The six offices are separate from the building in the financial model. The measurements do not change that model.

Sum room time on weekdays from 08:00 to 18:00 in October–December 2023. Of 46,800 intervals, 21,014 had both the reference count and complete model inputs. A gap, a date change, a positive count or a switch-off resets the timer. Count only complete bins after the chosen delay. Of the 305 bins remaining after fifteen minutes with the light on and zero people recorded, 292 still had an active room signal. That leaves 13 bins or 65 room-minutes to review. Neither the switch nor a zero count measures power, and a control signal can outlast motion. No energy or cost savings are inferred.

Generate aggregates from the final interval export of [Occupancy Engine](https://github.com/aetherion-dt/occupancy-engine), keeping intermediate data outside the web root.

```sh
node --test observed.test.cjs
node observed-lights.cjs "$WORK/intervals.json" > "$WORK/observed-data.js"
cmp observed-data.js "$WORK/observed-data.js"
```

## Occupancy-aware dimming

[Compare timers](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#lightPolicy). Motion, a missing input or a rise of at least 25 ppm in CO₂ over 15 minutes cancels the combined timer. Requiring a current clear signal as well as the full preceding wait is conservative. The control rule has no access to reference counts, the lamp state or measured brightness. They cannot trigger an adjustment.

For each room, select the most vacant minutes among waits of 5, 10, 15, 20 and 30 minutes with zero occupied overlap in August and September. Require at least ten days of records and 100 occupied baseline intervals. Otherwise maintain the original setting. As in the recorded switch panel, use complete weekday intervals from the six offices in the [Aalborg dataset](https://doi.org/10.5281/zenodo.10673763) by S. P. Melgaard et al. under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

On the October–December replay with constant weekday lighting assumed, B and E qualified. They yielded 5,270 vacant room-minutes with zero overlap on the scored sample. With equal per-room loads and half power when dimmed, the modeled reduction is 2.5% of 21,014 scored five-minute bins. Using actual switch-on bins instead yields no additional opportunity under the selection rule. Missing coverage is substantial. These results are not measured electricity savings or a lighting design recommendation.

Generate the local input with Occupancy Engine's control-inputs.js and keep the interval export outside the served directory.

```sh
node --test dimming.test.cjs
node dimming.cjs "$WORK/lighting-input.json" > "$WORK/dimming-data.js"
cmp dimming-data.js "$WORK/dimming-data.js"
```
