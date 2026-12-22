# 3D building operations

[Open the workday](https://labs.atrn.ai/demo/building-gym/operations/) · [Review the investment](https://labs.atrn.ai/demo/building-gym/operations/?role=owner) · [Data attribution](NOTICE.md)

Open `index.html` in a browser or serve this folder with a static web server. English, Korean and Japanese are available. Run `node model.test.cjs` for deterministic checks.

## Trace one room through a workday

Choose R52 or pick a colored space on the floor plan. Rotate by dragging, use the floor buttons to separate levels, then choose a metric to switch layers. Gray spaces provide architectural context. The building power trace sums lighting and conditioning input for all 24 modeled rooms.

| Time | Experiment | What to compare |
| --- | --- | --- |
| 09:30 | Meeting | Switch between occupancy and CO₂. Compare demand control with 0.5 air changes per hour (ACH). |
| 10:14 | No-show | Disable automatic release. With adaptive lights, an unused reservation holds output at 30%. Releasing it allows lights to turn off. |
| 13:28 | Daylight | Compare clear and cloudy conditions at the same time. |
| 14:09 | Counter outage | Assign a check, then simulate restoration. The two counter readings are missing until restoration or 14:40. Selecting Outage again restarts this case. |
| 18:16 | Closing | Compare adaptive lighting and full output in the investment view. |

## Compare electricity use

[Energy & investment](https://labs.atrn.ai/demo/building-gym/operations/?lang=en&role=owner) shows 11 one-hour intervals. Each stacked bar adds the electricity used by lights, heating and cooling. The dark marker is the selected baseline. Select a bar to compare that hour, or choose **Peak** to find the day’s largest one-minute mean demand. The room link opens a cutaway of the largest contributor at that minute. Doors and glazing are matched to the nearest outline segments. Dashed lines indicate simulated equipment activity. The display does not model air velocity or infer real equipment positions.

The calculation repeats the thermal simulation with three lighting schedules. Each case applies the same outdoor conditions, initial temperature, ventilation, people and thermostat. Changing light output changes internal heat gain. Electric heating and cooling inputs are calculated separately in each room before summation. The illustrative coefficients of performance (COP) are 3.0 for heating and 3.5 for cooling. Change them in the cost panel to test sensitivity.

| Default simulated workday | Booking hours | Adaptive |
| --- | ---: | ---: |
| Lighting (kWh) | 25.50 | 9.89 |
| Heating input (kWh) | 17.73 | 18.75 |
| Cooling input (kWh) | 30.22 | 27.17 |
| Total electricity (kWh) | 73.46 | 55.81 |

Totals use unrounded one-minute values. The 17.64 kWh decrease includes an increase in heating demand when dimming reduces heat from the lights. Turning off conditioning removes heating and cooling from both sides. Field savings require measurements over comparable periods.

## Compare room temperatures

1. Select **Room temperature**, then zoom in. Drag the floor plan to inspect the furniture, glazing and sun direction. Scrub the comparison chart to move both traces to the same minute.
2. Switch off heating and cooling. The traces should coincide. Turn it back on and compare a sunny and a cloudy day. Select **Load Tallinn forecast** for a forecast-driven scenario.
3. Open **TalTech sensor replay**. Inspect the peak on 22 March or choose a different interval. Apply its temperature and CO₂ to the selected room at 08:00. Both traces start from the same sample. All other rooms retain the default initial conditions. Clear the example to reset.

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
- Annual net savings equal daily combined electricity saved times operating days times the assumed KRW/kWh rate, less annual upkeep. Simple payback divides upfront cost by positive annual net savings. Five-year net present value discounts five equal end-of-year net savings, then subtracts upfront cost. The same weather day repeats for all operating days. Fan and pump power, taxes, demand charges, financing and residual value are excluded. Changing the dimming setting also affects the operations tab.

For field evaluation, replace assumptions with matched operating hours, metered lighting and HVAC electricity and actual costs. The results here are estimates for one synthetic schedule.
