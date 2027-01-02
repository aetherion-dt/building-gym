# Building Gym

[Inspect the Singapore lighting record](https://labs.atrn.ai/demo/building-gym/operations/?role=owner&lang=en#meteredStudy). Select the recorded day to compare continuous intervals with a zero occupant count and positive lighting energy. Each interval shows duration, metered energy and mean power. Missing counts or readings break the interval. A zero count alone cannot establish that switching off was appropriate.

## From one meeting room to 20,000 lights

[Take the 45-second tour](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&tour=1#meeting) · [한국어](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=ko&tour=1#meeting) · [日本語](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=ja&tour=1#meeting)

Eight people enter R52. At 15:28, seven scheduled lights draw **210 W**. The daylight controller uses **132 W** in the same minute. Move the divider to inspect both settings, select a fixture, then watch the room return to standby. The report separates lighting, heating and cooling for the full 110 minutes.

[![Meeting room R52, split lighting view with a shared timeline and occupancy, temperature and CO₂ traces](docs/meeting.png)](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#meeting)

**Watch in 30 seconds**

- [Which lights should dim first? A 3D daylight comparison](https://www.youtube.com/shorts/GXxzCYp-K5M) · [한국어](https://www.youtube.com/shorts/W8bj-zvoCn0) · [日本語](https://www.youtube.com/shorts/4EsEOA1xFfc)
- [Cooling only when occupied: what do you save, and what do you lose?](https://www.youtube.com/shorts/FuCN1m8wL2s) · [한국어](https://www.youtube.com/shorts/n1gEvkbzhCA) · [日本語](https://www.youtube.com/shorts/VrJtgO5gkac)
- [Why does dimming the lights by 90 W save only 55 W?](https://www.youtube.com/shorts/EdwuHjZSL1Y) · [한국어](https://www.youtube.com/shorts/qYmJVW8B70Y) · [日本語](https://www.youtube.com/shorts/VfahVmdN_u0)

| Question | Try it | Inputs |
| --- | --- | --- |
| Will shading the windows save energy overall? | [Compare the same meeting with 45% transmission](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&bearing=ifc&shade=45#meeting). Switch between the two July records, then try another orientation. | Two automatic runs with the same attendance, ventilation and weather. The reference uses the 275° IFC window with the blind open. |
| Can an hourly schedule reduce total electricity? | [Replay 24 hours in R52](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&day=1#meeting). Jump to a blind change, try a different fixed setting, then export the minute data. | Three archived weather days and five simulated meetings. |
| How does a blind change lighting demand? | [Move the sun through R52](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?space=52&lang=en&sun=1#inside) and change the blind position. | TalTech room boundaries, illustrative fixtures and optional hourly weather forecast |
| Which lights get the most daylight? | [Find light 42 of 84 in R45](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en&space=45&lamp=42&sun=1#inside). Choose another light beside the sun chart, then lower the blinds and compare its output. | TalTech room geometry with simulated illuminance and fixture output. |
| How does a missing occupancy signal affect the booking? | [Switch the meeting scenario](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#meeting) and compare the two controls. | Archived Tallinn-Harku weather and a simulated booking |
| Where should a facilities team start? | [Open the campus](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=en#estate), inspect a floor, then apply and undo a repair. | Separate synthetic campus with 100 floors, 1,800 zones and 20,000 lights |

**Why compare both loads?** With the July 1 record and 45% transmission, the simulated 110-minute lighting demand rises from 121.7 to 143.5 Wh, while heating and cooling together fall from 264.5 to 211.7 Wh. With the July 5 record, total demand rises from 492.0 to 560.7 Wh. Figures are rounded independently. Transmission scales daylight and solar heat gain together. These are illustrative estimates for one room.

The lighting twin link carries the room, fixture, window direction and blind setting. It opens a separate daylight model at 15:00 under a clear sky. Its lux estimates and clock are independent of the meeting replay. From the R52 sun path, **Meeting room** returns the selected fixture and window settings to the meeting model.

## When the light is on but the room is still dim

[Six offices in Aalborg](https://labs.atrn.ai/demo/building-gym/operations/office/?lang=en) · [Desk measurements](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en) · [School HVAC](https://labs.atrn.ai/demo/building-gym/operations/school/?lang=en)

[한국어 · 사무실 조도](https://labs.atrn.ai/demo/building-gym/operations/office/?lang=ko) · [日本語 · 机上照度](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=ja) · [Singapore · Recorded lighting](https://labs.atrn.ai/demo/building-gym/operations/?role=owner&lang=en#meteredStudy) · [Istanbul · Daylight](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en&study=day)

![Lighting command, occupancy and measured illuminance for office A](docs/record-office.jpg)

On 6 June 2023, office A reported **on** at 12:40 with the setpoint at zero. At 13:00 the setpoint was **99.5%** and the ceiling sensor read **104 lx**. The next five-minute sample read **488 lx**. Follow the same room through all three times before comparing another room. These records alone cannot establish switching latency or watts.

| Question | What to try | What to look for |
| --- | --- | --- |
| Is a brighter desk more evenly lit? | Compare the 80 and 120 cm planes in [the 45-point grid](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en). | Mean illuminance rises from 268 to 369 lx. The minimum divided by the mean falls from 0.67 to 0.53. |
| Does the daylight model fit every desk? | In the same viewer, choose the 12th floor at 15:00 and point Z4-5. | The instrument reads 694 lx. The simulation predicts 556 lx. |
| Does an empty room immediately stop using energy? | Open [the operations view](https://labs.atrn.ai/demo/building-gym/operations/?role=owner&lang=en#meteredStudy) and choose the Singapore sample at 17:10. | Compare the following twelve five-minute intervals with the recorded occupancy. |
| Can three classrooms share a single reading? | In [the school replay](https://labs.atrn.ai/demo/building-gym/operations/school/?lang=en), select 13:45. | The CO₂ readings span 518 ppm. One air-handling unit serves 22 rooms. |

| [Desk height](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en) | [Daylight prediction](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en&study=day) |
| --- | --- |
| [![Measured illuminance across a desk](docs/record-desk.jpg)](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en) | [![Floor average and pointwise error](docs/record-daylight.jpg)](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en&study=day) |
| [School · air handling](https://labs.atrn.ai/demo/building-gym/operations/school/?lang=en) | [Singapore · lighting](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#meteredStudy) |
| [![Three classrooms on a shared air handler](docs/record-school.jpg)](https://labs.atrn.ai/demo/building-gym/operations/school/?lang=en) | [![Occupancy and recorded lighting](docs/record-singapore.jpg)](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#meteredStudy) |

Run the local server described below. The recordings are independent of the R52 simulation. See [lighting credits](lighting/NOTICE.md) and [operations sources](operations/SOURCES.md) for extraction steps and limitations.

### A day with automatic blinds

[![R52 at a scheduled blind change with fixed and automatic electricity totals and a 24-hour power trace](docs/blind-day.png)](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&day=1#meeting)

[English](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&day=1#meeting) · [한국어](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=ko&day=1#meeting) · [日本語](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=ja&day=1#meeting)

The timeline compares **automatic minus fixed** in 60-minute bins. Each pair shows lighting on the left and HVAC on the right, in Wh. Above zero means more electricity. Drag or use the arrow keys to inspect the hour containing the current minute. **Peak saving** and **Peak rise** jump to the first hour with the largest net decrease or increase. A direction with no change visible at 0.1 Wh precision is disabled. **Power W** switches back to minute-level power and blind transitions.

[Inspect a lighting offset in R52](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en&day=1&weather=0&bearing=180&shade=12#meeting). The arrow button jumps through outlined hours where lighting and HVAC move in opposite directions. It prioritizes hours when the total changes in the opposite direction to lighting, then ranks by absolute HVAC change. Both components must change by at least 0.05 Wh. **No offset** jumps to the largest absolute total change. If no hourly difference is visible at 0.1 Wh precision, the button is disabled. Select **Compare** to inspect other blind settings at the same hour. The button shows the destination. The graph shows the selected hour. At 17:00–18:00, lighting falls 16.3 Wh but HVAC rises 215.6 Wh, so the automatic plan uses 199.3 Wh more overall. Blind changes affect solar gain as well as lighting. This comparison does not isolate a single cause.

[Open R52 at 17:00 with L4 selected](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&day=1&weather=0&bearing=180&shade=12&hour=17&lamp=4&lang=en#meeting). The day view accepts `hour` (0–23) and `lamp` (1–7) independently. Missing or invalid values retain their defaults. Only `compare=1` opens the comparison on entry. Daily kWh values display three decimals. Changes use unrounded totals before display.

**Compare** pauses the simulation at the current minute. Compare automatic control with fixed 100%, 45% and 12% transmission. Each row shows lighting and HVAC electricity in kWh, then the total change in Wh relative to the highlighted row for both the full day and the selected clock hour. Negative values mean lower consumption. Select a row to view it in 3D. The hourly graph always subtracts the fixed case from automatic control. Reopen **Compare** and choose **Restore original** to recover the original view and fixed setting at the current minute. Changing the date or bearing starts a new comparison.

At 17:00 on July 1 facing south, fixed 45% uses 98.4 Wh less than automatic control during that hour but 460.8 Wh more over the day. Fixed 12% uses 3.2 Wh less over the day yet fails the temperature screen. Both estimates include changing solar gain and accumulated room heat. No option is recommended on electricity alone.

**Met** counts occupied fixture-minutes where lamp output plus rounded daylight credit reaches the controller's 85-point target. The daylight figure is the mean credit across the same samples. The controller supplies the remaining output by design, so 100% does not demonstrate adequate lux, glare control or comfort. Missing or invalid occupied samples and empty denominators show a dash. Incomplete station records are rejected. A dagger flags a worse occupied peak temperature deviation or an end temperature more than 0.05 °C from the fully open reference.

On July 1 with the original window bearing and 100% fixed transmission, 17:00–18:00 saves 269.2 Wh net. Lighting uses 24.5 Wh more while HVAC uses 293.7 Wh less. The comparison includes the thermal history of each schedule.

At the original window bearing, using July 1 weather, the selected plan changes transmission to 45% at 10:00, 12% at 11:00 and 100% at 18:00. Lighting rises by 0.18 kWh and HVAC falls by 1.80 kWh in this simulation. On July 5 and January 18 the plan keeps the blind open all day. These are retrospective comparisons using the entire day's weather. See [operating assumptions and limits](operations/README.md#hourly-blind-planning).

[![Three virtual towers, the selected storey and paired repair demand](docs/estate.png)](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=en#estate)

The [room simulation](operations/README.md), [wireless lighting model](lighting/README.md) and [campus inspection](campus/README.md) document their assumptions separately. Indoor readings, bookings, power and repair outcomes are simulations. The browser sends no instructions to equipment.

### How much does the weather matter?

Open the [R52 meeting report](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=desk#meeting) and select **Compare dates**. Each pair of bars shows scheduled and automatic operation over the same 110 minutes. Select a date to see changes in lighting, heating and cooling, or download the minute records for that date. Closing the comparison preserves the original scenario.

For the default meeting, the model saves 162.3 Wh on 1 July, 96.4 Wh on 5 July and 196.0 Wh on 18 January. The three 2025 station records illustrate sensitivity to weather. They do not measure site savings or estimate a typical year.

## What changes when a room is empty?

[Try the 3D vacancy controls](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#standby) · [한국어](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=ko#standby) · [日本語](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=ja#standby)

Try **Empty · lit** in R52. Switch between current and proposed settings at the same minute, then jump to re-entry. The default five-minute delay reduces modeled electricity use from 3.275 to 2.530 kWh over 08:00–19:00. The maximum occupied temperature difference is 0.62 °C. Missing counts suspend the trial for 38 minutes. Open **Owner report** to download all 660 pairs of minute readings. [Model and limits](operations/README.md)

![Room model, paired watt traces, lighting and HVAC electricity breakdown](docs/standby.png)

## Does a lighting repair always lower power?

[Inspect 20,000 lights](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=en) · [한국어](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=ko) · [日本語](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=ja)

Search for **A-01-18**, assign the issue to facilities and simulate a repair. The recovered fixture needs 6.3 W more at 14:00. Over a full day the zone uses 0.359 kWh less. Compare **A-01-10** where restoring the occupancy signal reduces power by 255.6 W at the same hour. [Reproduce the repair scenarios](campus/README.md)

![Lighting inspection and hourly power changes after restoring the occupancy signal](docs/repair.png)

The room study uses public building geometry and simulated schedules. The three-building portfolio is a separate synthetic example. Neither page sends device commands or dispatches staff.

## Daylight and room histories

[Inspect point daylight in R45](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#sunlight) · [Compare four floors at one minute](https://labs.atrn.ai/demo/building-gym/operations/?role=desk&lang=en#rooms)

At 11:00, choose **Min** and **Max** in the daylight map. In this simulated shift, the darkest fixture position receives 16 lx of daylight and runs at 81% output. The brightest receives 1,258 lx and runs at the 10% minimum. Tap a sample to follow that position through the day.

![Modeled daylight and dimming at 84 points in one room](docs/daylight-field.png)

In the operations view, select **Total W** and follow the highest load to its floor. Each row represents one floor, with all 24 traces on the same rolling scale. At **14:09**, select **People** to inspect a gap in R52. The public TalTech geometry is shared. Fixture readings and schedules are simulated, and the operations view models a subset of rooms with a separate control policy.

![Simulated room power and synchronized 30-minute histories](docs/room-grid.png)

[Compare dimming in a 3D room](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#compare) · [Trace the effect on heating and cooling](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=desk#balance)

Choose **Peak gap** in R45. Drag the divider to compare the same fixtures under the same daylight, then select one to see estimated daylight in lux and its two output levels. In the default simulation the largest hourly difference is at 11:00. The room draws 2,092 W with daylight control off and 1,383 W with it on. These are modeled lighting loads.

![One room viewed with and without daylight dimming](docs/daylight-split.png)

In the operations view, R52 at 09:30 illustrates a different effect. Dimming removes 90 W of lighting load but heating draws 35 W more, leaving a net reduction of 55 W. The two thermal histories share occupancy, weather and ventilation. **Auto · all rooms** changes the policy across the 24 simulated rooms. Each bar shows the selected room only. Values are independently rounded to watts. They are instantaneous power, not daily energy or meter readings.

![Full and controlled lighting compared with electric heating and cooling input in R52](docs/room-power.png)

### Observed office lighting

[Inspect lighting, illuminance and occupancy](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#meteredStudy) in five spaces at NUS SDE4, Singapore. Move the clock to compare mean power, sensor illuminance and headcount. Change the vacancy delay to see how much lighting energy fell after that wait.

![Lighting power, sensor illuminance and occupancy on one Singapore time axis](docs/metered-lighting.png)

Play the daily profile or drag across any trace. The illustrated cutaway uses relative lighting power for fixture glow and relative sensor illuminance for ambient brightness. Room geometry and individual fixtures are illustrative. Sound is off by default.

### Metered lighting during vacancy

Across 181 recorded room-days in September–December 2021, the five meters recorded 1,621.8 kWh. Of this, 332.8 kWh fell in zero-count bins after at least 15 continuous minutes with nobody recorded. Counts may miss people and some lighting may need to remain on. These totals cannot establish achievable savings.

Each five-minute energy value in kWh is multiplied by 12,000 for mean watts. Gaps reset the vacancy timer. The energy totals use all 52,128 bins. The charts average complete samples by local quarter hour across all recorded days, with a separate vertical scale for each signal. Sensor lux may differ from desktop illuminance.

The indoor light peak occurs at night on the published clock. Compare that clock (52,043 matched bins) with the +8 h indoor sensor hypothesis described by [Lura et al.](https://doi.org/10.5281/zenodo.24363981) (47,435 matched bins). Only the light reading moves, by exact timestamp. A missing partner stays missing.

Rebuild the aggregates from [Z. D. Tekler et al., ROBOD v7](https://doi.org/10.6084/m9.figshare.19234530.v7) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) with `python3 operations/build-metered.py /path/to/SupplementaryData.zip > operations/metered-data.js`. The script verifies the archive checksum. See [the measurement study](https://doi.org/10.1007/s12273-022-0925-9).

[Compare occupancy-based dimming](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#lightPolicy) under scheduled lighting and recorded switch states. The comparison includes occupied minutes affected by each simulated policy. [Assumptions and replay](operations/README.md#occupancy-aware-dimming)

![Fixed timers and a room-specific dimming rule compared against observed office use](docs/motion-policy.png)

[Compare peak power before and after dimming](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#peak) in 115 spaces. Select either peak to see the lighting in 3D at that hour. The peaks are hourly averages in kW.

[Rank 24 rooms by net energy change](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#roomRank) in a separate operations scenario. Filter by floor and select a row to inspect the minute with the largest power difference. These are simulated lighting and HVAC loads. The daily totals in kWh and the peaks in kW answer different questions.

![Room ranking with lighting, HVAC and net changes beside the time of the largest difference](docs/room-energy.png)

[Weekend and holiday forecasts](https://labs.atrn.ai/demo/building-gym/operations/?role=year#calendarReview) · [Field HVAC comparison](https://labs.atrn.ai/demo/building-gym/operations/?role=portfolio&review=hvac)

Compare power and indoor temperatures across weather-matched hours at two rooftop units. The restaurant and distribution center show opposite changes. The measurements alone cannot establish savings from a repair.

![Paired hourly power and temperature at a restaurant](docs/field-hours.png)

[What happens to heating and cooling when the lights dim?](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#energy) Compare two simulated days in the same 115 spaces. Switch from cold to warm outdoor temperatures and watch how much of the lighting saving survives the change in heating demand.

![One TalTech room with virtual lights beside the daily electricity of lighting, heating and cooling before and after dimming](lighting/lighting-hvac.png)

[Compare daylight dimming across 115 spaces](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#daylight) · [Assumptions and controls](lighting/README.md)

[Dimming after a sunlight data gap](lighting/solar-replay/) · Compare three paces on a measured day and in brighter sun.

[**Try the demo ↗**](https://labs.atrn.ai/demo/building-gym/) · [English guide](https://labs.atrn.ai/building-gym/) · [한국어](https://labs.atrn.ai/ko/building-gym/) · [日本語](https://labs.atrn.ai/ja/building-gym/)

[Replay a week of HVAC control](https://labs.atrn.ai/demo/building-gym/). Two identical offices share one simulated week. Choose summer, winter, weak heat or a lost presence sensor, then play the 168 hours or select any hour to see what each office is doing. The totals cover the full week.

### Trace an energy change to a room

- In the [lighting twin](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#energy), select **Peak kW**. Choose the building, a floor or a room. Select either peak to see the light output at that hour. The comparison sums lighting, heating and cooling within each hour before finding each scenario’s maximum. These are simulated hourly means. A tariff may use a different interval.
- In [building operations](https://labs.atrn.ai/demo/building-gym/operations/?role=owner&lang=en), choose **Compare rooms for one day**. Sort the 24 modeled rooms by net savings or extra HVAC use. Open a row to inspect the largest absolute difference in combined power during the 08:00–19:00 workday. Return to the same floor and order with **Room comparison**.
- In [meter checks](https://labs.atrn.ai/demo/building-gym/operations/?role=year&lang=en#meterCheck), select a time-stamped CSV and choose one meter by column number. The browser processes the file locally. Label power in kW or interval energy in kWh. The comparison uses the meter’s own history. It does not attribute changes in measured demand to a lighting policy.

### Multi-building operations

[Review 296 office meters](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=portfolio) · Find recurring nighttime spikes, check missing records and export a review list. The data covers four historical weeks. Differences from prior weekdays can have legitimate causes.

[![Nighttime electricity and weekday medians from the BDG2 office archive](docs/offices.png)](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=portfolio)

[Prioritize lighting faults](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=portfolio&review=faults) · Inspect occupied zones below target before investigating excess output. This separate 20,000-light simulation sends no commands. [Office archive, methods and CC BY-SA 4.0 attribution](operations/SOURCES.md#office-load-review).

### 3D building operations

[Review unoccupied lighting](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#idlePanel) · Choose a delay, inspect a room in 3D and switch between current and simulated controls. The estimated reduction recalculates heating and cooling. Intervals without reliable occupancy counts are excluded.

[![Vacancy intervals and the simulated impact of delayed switch-off](docs/idle-lighting.png)](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner#idlePanel)


[Seasonal electricity and forecast validation](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year) · [Weather and meter sources](operations/SOURCES.md)

Select a month and date to replay measured 2025 weather in a 24-room simulation. The clock, demand mix, occupancy and CO₂ trace advance together. Play through 14:02 to see how the controller handles a missing occupancy signal. The counters and controls are simulated.

[![Monthly electricity and a separate meter forecast comparison](docs/seasonal.png)](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year)

On 261 weekdays the model uses 27,400 kWh for lighting and conditioning against a booking-hours reference of 30,083 kWh. Full-precision totals give an 8.9% reduction under those assumptions. Neither meter has a verified mapping to the 24 rooms.

[Compare the model with two real meters](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year#meterCheck) by hour, day type and week. With running hours learned from earlier weeks, four-week totals are usually 14–21% off and up to 27%. That is more than the 8.9% above, so treat the saving as an estimate to verify on site. [Method and limits](operations/SOURCES.md#meter-check).

[Explore forecast errors](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year#validation) by date and meter. Select the largest error or the day with the biggest improvement or regression. Daily mean absolute error falls from 131.8 to 103.8 kWh on meter A and from 49.3 to 44.1 kWh on B compared with the weather match over the full period. The weather estimate remains more accurate on meter A for April–June 2025. Separate 2017 building and 2014 customer comparisons use a prior-week baseline. See [coverage, attribution and limitations](operations/SOURCES.md).

[![Predicted demand, measured consumption and missing days](docs/forecast.png)](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=year#validation)

[Explore 24 simulated rooms](https://labs.atrn.ai/demo/building-gym/operations/) · [Energy and investment](https://labs.atrn.ai/demo/building-gym/operations/?role=owner) · [Model, tests and limits](operations/README.md)

Select **Temp.** under the drawing to compare a 22 °C controller with heating and cooling switched off. **Load Tallinn forecast** brings hourly outdoor temperature and cloud cover into the lighting and room models. Open [TalTech sensor replay](https://labs.atrn.ai/demo/building-gym/operations/#week) to test a recorded temperature and CO₂ pair as a starting condition in one room. [Measurement sources and coverage](operations/SOURCES.md).

Switch between occupancy, room bookings, lighting and CO₂ on one TalTech IFC model. Follow a missed booking or a sensor outage, then compare hourly lighting, heating and cooling electricity and five-year net present value against two baselines. The control scenarios and costs are simulated.

In **Savings**, select an hourly bar. Follow the room link to inspect the largest contributor at the peak minute. In the cutaway, change the metric and rotate to see the windows, seats and lighting. The cost model uses illustrative heat pump efficiencies and a flat electricity price.

[![Hourly demand and daily lighting, heating and cooling electricity](docs/energy.png)](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner)

[![TalTech floor with a playback clock, occupancy and power breakdown](docs/operations.png)](https://labs.atrn.ai/demo/building-gym/operations/)

[SmartlivingEPC geometry and image credit · CC BY 4.0](operations/NOTICE.md)

### Wireless lighting

[3D daylight twin](https://labs.atrn.ai/demo/building-gym/lighting/twin.html) · [Policy comparison up to 48,000 lights](https://labs.atrn.ai/demo/building-gym/lighting/) · [Running cost and brightness requests](https://labs.atrn.ai/demo/building-gym/campus/) · [Model and data credits](lighting/)

[![Daylight simulation](lighting/twin.png)](https://labs.atrn.ai/demo/building-gym/lighting/twin.html)

### Cooling policies

**How does occupancy-based HVAC control affect electricity use and occupied hours outside the comfort range?**

Building controls engineers and researchers can compare two thermostat policies in a local, single-zone building energy simulation. Both policies face the same synthetic weather and occupancy schedule. Switch off either sensor and the simulator still scores comfort against the underlying room temperature and occupancy.

![Two simulated offices on a summer evening: Always on uses 106.3 kWh a week with no uncomfortable hours, Only when occupied uses 70.6 kWh with six](docs/comfort-energy.png)

**Reading the chart.** The teal line rises while the room is empty. The shaded box is the 20–24 °C range during working hours, and each red dot is an occupied hour outside it. With seed 42, waiting until arrival to cool saves 35.7 kWh over the week but leaves 6 of 44 occupied hours outside the range.

## [BLE lighting receivers](https://labs.atrn.ai/demo/building-gym/lighting/studio.html#ble)

Move a virtual device between ceiling receivers. Select a light, inspect its signal strength, interrupt its reports and compare an empty room with a device left behind. The gateway panel can export a snapshot and replay an aggregate JSON file locally. The six room outlines are adapted from TalTech. Receiver positions, radio paths, signal strength and outputs are simulated. [Geometry credits](lighting/NOTICE.md).

The [shared adapter](https://github.com/aetherion-dt/building-gym/blob/main/lighting/ble.js) runs offline. This demo does not scan phones, connect to live equipment or send commands. Receiver observations are independent of person counts. Run `node lighting/ble-test.js` to check reporting gaps, duplicate records and conflicting observations.

![Simulated lighting receivers and gateway](docs/ble.jpg)

### Snapshot format

Use `FixtureBLE.snapshot(zone, ids, now, reports, people)` with a fixed receiver inventory and integer seconds on one clock. The viewer accepts exactly these four JSON fields. Use the selected room's ID and receiver labels. Export a complete example in the viewer.

```json
{"zone":"R45","now":60,"people":0,"reports":[{"zone":"R45","receiver":"L1","at":59,"devices":1,"dbm":-58}]}
```

This partial example leaves 83 receivers unreported. Supply a report for every receiver, including zero-device heartbeats with `dbm: null`. Missing, conflicting or older-than-30-second observations cannot establish vacancy. Set `people` to null when the independent count is unavailable. Do not include raw device identifiers. Use an installation-specific gateway to convert radio observations into these per-receiver aggregates.

### Offline distribution

This repository owns the adapter. Run `node lighting/sync-ble.cjs ../occupancy-engine ../room-intelligence --check` to check offline copies. Omit the final flag to synchronize the two files in each checkout. The test file is shared as well.

## [3D lighting at nine sites](https://labs.atrn.ai/demo/building-gym/lighting/studio.html)

Switch between the policy comparison, the TalTech building, nine façade studies and the wireless receivers. Change time and occupancy to compare simulated output. Only TalTech includes room geometry. See [model and image credits](lighting/NOTICE.md). [Check 20,000 simulated fixtures](https://labs.atrn.ai/demo/building-gym/campus/fleet.html) in order of effect: people in too little light first, then zones without an occupancy signal, then lights that burn for nobody.

Compare [Tokyo](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=tokyo), [Kyoto](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=kyoto), [New York](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=ny), [Chicago](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=chi), [Marina Bay](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=sg) and [Raffles City](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=sg2). These six models extrude mapped footprints using reported heights and level counts. Window bands are synthetic. [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL data](lighting/footprints.json).

![Three towers and roof deck at Marina Bay, with simulated perimeter lighting](docs/marina.jpg)

This interactive example uses simulated operations. It sends no commands to building equipment.

[![New York, one of the nine sites, at 09:00 with the direction of the sun and simulated window lights](docs/campus.jpg)](https://labs.atrn.ai/demo/building-gym/lighting/studio.html)

## Quick start

**Dashboard.** Open `index.html` from a local copy of this repository. Under **Change the conditions**, set **Temperature signal** to **Lost 05–11 daily** and watch the uncomfortable hours change. The chart shows end-of-hour temperatures for one day. The buttons below it select the other days.

**Command line.** Install Node.js if needed and verify that `node --version` works. Run the following from the repository root. The CLI and tests use only built-in modules and local files. The dashboard runs offline in a browser without Node.js.

```sh
node gym.js
node gym.js 42 winter 2
node gym.js 42 summer 6 7 --trace
```

The CLI emits JSON. Append `--trace` for hourly inputs and policy traces. Invalid arguments exit with status 1.

| Positional argument | Default | Accepted values |
| --- | --- | --- |
| 1. Seed | `42` | Unsigned 32-bit integer |
| 2. Season | `summer` | `summer`, `winter` |
| 3. Thermal capacity | `6` | 0–20 kW |
| 4. Days | `7` | 1–365 whole days |
| 5. Presence signal | `online` | `online`, `early`, `morning`, `offline` |
| 6. Temperature signal | `online` | Same options as presence |

Daily gaps start at 05:00. The first valid reading returns at 07:00 for `early` and 11:00 for `morning`. The dashboard offers the same signal options except `early`.

## Tests and reproduction

```sh
node test.js
```

The suite checks seeded repeatability, energy and discomfort totals, capacity limits, sensor outages and recovery. It exercises dashboard calculations with a simulated document. No browser driver or package installation is required. A successful run exits with status 0 and prints both recovery orders.

For a manual browser check, open `index.html` at the defaults and compare the two totals with the screenshot. Set only **Temperature signal** to **Lost 05–11 daily**. Expect 101.9 kWh and 14 uncomfortable hours for Always on, and 67.1 kWh and 22 hours for Only when occupied. Return the signal to **Online** to restore the original values.

The tables below use seed 42, summer, 6 kW and seven days. Round CLI totals to two decimal places. For a capacity failure case, run `node gym.js 42 winter 2`. Both policies miss the comfort band for all 44 occupied hours.

## Model

Both policies start at 22 °C on Monday at midnight and share one seeded hourly input sequence. Outdoor temperature follows a daily cosine around 31 °C in summer or 1 °C in winter with daily and hourly noise. Weekday arrivals occur at 08–10 and departures at 17–19. Weekends are empty.

Each one-hour step uses a single thermal mass of 3 kWh/K and conductance of 0.2 kW/K. Occupants add 0.8 kW when present.

```
passive = indoor + (0.2 × (outdoor − indoor) + internal gains) / 3
heat = clamp(3 × (nearest point in target band − passive), −capacity, capacity)
next indoor = passive + heat / 3
```

The baseline targets 21–23 °C. The second policy allows 16–29 °C when empty and resumes the baseline band on arrival. Sum absolute hourly thermal delivery divided by a fixed efficiency coefficient of 3 for electrical kWh. Count occupied steps ending below 20 or above 24 °C.

## Presence signal loss

Change Presence signal in the dashboard or run:

```sh
node gym.js 42 summer 6 7 morning --trace
node gym.js 42 summer 6 7 offline
```

The same seed preserves weather, actual occupancy and internal gains. Only the reported presence changes. Pink marks indicate missing readings. Always on ignores the signal. Only when occupied relaxes the target only on an explicit empty reading. A null reading immediately restores 21–23 °C until valid data returns. Actual presence still determines discomfort.

| Signal | Missing hours | Always on (kWh / discomfort h) | Only when occupied (kWh / discomfort h) |
| --- | ---: | ---: | ---: |
| online | 0 | 106.27 / 0 | 70.57 / 6 |
| morning (05:00 to before 11:00 daily) | 42 | 106.27 / 0 | 81.19 / 0 |
| offline | 168 | 106.27 / 0 | 106.27 / 0 |

In this summer example the fallback starts cooling before arrival. Capacity can still prevent recovery. With the same seed at 6 kW in winter, morning loss leaves one discomfort hour. These examples vary presence alone. Temperature feedback and the thermal model remain available. This fallback provides no equipment safety guarantee.

## Temperature loss and recovery

The synthetic room evolves even without feedback. Each hour the simulator computes passive temperature after outdoor exchange and internal gains. The controller receives that value or null. A null observation overrides both target bands and commands zero heating and cooling. The next valid sample immediately restores control from the current passive temperature. No earlier reading is reused. Discomfort uses simulated end temperature and true occupancy even during outages.

Blue marks show unknown temperature. Lines show simulated room state throughout. Each row compares its policy with the same policy under both signals online.

```sh
node gym.js 42 summer 6 7 online morning --trace
node gym.js 42 summer 6 7 morning morning
node gym.js 42 summer 6 7 offline morning
node gym.js 42 summer 6 7 offline offline
```

| Presence | Temperature | Always on (kWh / discomfort h) | Only when occupied (kWh / discomfort h) |
| --- | --- | ---: | ---: |
| online | morning | 101.93 / 14 | 67.11 / 22 |
| morning | morning | 101.93 / 14 | 67.11 / 22 |
| offline | morning | 101.93 / 14 | 101.93 / 14 |
| offline | offline | 0 / 44 | 0 / 44 |

Matching morning gaps have identical effects because temperature loss takes priority. At 11:00 on Monday both policies resume with 6 kW cooling, yet the room ends that hour above 24 °C. If presence remains unknown, both use the narrow band after recovery. Zero energy under total loss signals unavailable control. Suspending HVAC is an experimental failure mode and may be unsafe in real buildings.

### Staggered sensor recovery

Both sensors drop out daily at 05:00. The CLI and module support a shorter gap (`early`) to test both recovery orders. Run `node test.js` to check hourly transitions and the weekly totals below.

```sh
node gym.js 42 summer 6 7 early morning
node gym.js 42 summer 6 7 morning early
```

| First signal back at 07:00 | Second at 11:00 | Always on (kWh / discomfort h) | Only when occupied (kWh / discomfort h) |
| --- | --- | ---: | ---: |
| Presence | Temperature | 101.93 / 14 | 67.11 / 22 |
| Temperature | Presence | 105.94 / 0 | 78.31 / 0 |

When presence returns first, both policies wait for temperature feedback. When temperature returns first, the occupancy policy uses 21–23 °C while presence remains unknown. At 11:00 on Sunday, the empty reading restores the wider band and cooling stays off despite a temperature above 23 °C.

These synthetic runs share weather and occupancy. Swapping recovery order also changes the duration of temperature loss, so the totals reflect both effects.

## Module integration

Call `require('./gym')(seed, climate, capacity, days, sensor, temperature)` or consume CLI JSON with `--trace`. Align inputs and both policy traces by zero-based hour. Inputs carry outdoor °C, true occupied status, nullable boolean `reading` and flag `tempMissing`. Each trace carries nullable pre-control `observed`, end temperature `temp` in °C and signed thermal kW (positive heating). Retain seed, scenario and code revision with each experiment.

## Limits of the simulation

Long runs repeat a single seasonal regime. The simulator knows the weather and true occupancy. Available sensors report exact values. The outage scenarios model missing readings only. Discomfort counts hour-end samples outside the band and cannot capture shorter excursions or their severity. The model omits sensor drift, measurement noise, humidity, ventilation dynamics and equipment cycling. Results describe synthetic scenarios only. No live building control or external module is connected.

## License

[MIT License](LICENSE) · Copyright 2026 Aetherion.
