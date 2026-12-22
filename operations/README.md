# 3D building operations

[Open the workday](https://labs.atrn.ai/demo/building-gym/operations/) · [Review the investment](https://labs.atrn.ai/demo/building-gym/operations/?role=owner) · [Data attribution](NOTICE.md)

Open `index.html` in a browser or serve this folder with a static web server. English, Korean and Japanese are available. Run `node model.test.cjs` for deterministic checks.

## Trace one room through a workday

Choose R52 or pick a colored space on the floor plan. Rotate by dragging, use the floor buttons to separate levels, then choose a metric to switch layers. Gray spaces provide architectural context. The building power trace always includes all 24 modeled rooms.

| Time | Experiment | What to compare |
| --- | --- | --- |
| 09:30 | Meeting | Switch between occupancy and CO₂. Compare demand control with 0.5 air changes per hour (ACH). |
| 10:14 | No-show | Disable automatic release. With adaptive lights, an unused reservation holds output at 30%. Releasing it allows lights to turn off. |
| 13:28 | Daylight | Compare clear and cloudy conditions at the same time. |
| 14:09 | Counter outage | Assign a check, then simulate restoration. The two counter readings are missing until restoration or 14:40. Selecting Outage again restarts this case. |
| 18:16 | Closing | Compare adaptive lighting and full output in the investment view. |

## Model boundaries

[SmartlivingEPC geometry](NOTICE.md) provides the outlines and openings of 115 spaces over four floors. The modeled rooms, capacity, fixture layout, weather, people and control rules are synthetic. No requests are sent to devices, booking services or technicians. Changes apply to the replay, including earlier minutes when a policy changes. A repair only applies from the selected minute. Reloading resets the simulation.

- Occupancy is a simulated count with a missing-data state. A scheduled room with no arrivals is released after 10 minutes of confirmed vacancy. A missing count blocks release and automatic dimming.
- Lighting uses a 30 W maximum per fixture, linear dimming, distance to windows and a synthetic solar path. It does not predict task illuminance.
- CO₂ is a well-mixed balance with a 3 m ceiling, 420 ppm outdoors and a 0.005 L/s source per occupant. Adaptive ventilation uses 0.5 ACH when empty, 3 ACH when occupied, and 6 ACH on data loss or from 920 ppm. These are example parameters. CO₂ is not a proxy for particulate exposure.
- Daily energy sums 660 one-minute intervals starting at 08:00. The 19:00 endpoint is excluded. The schedule baseline uses full power only for original bookings, including no-shows. The all-day baseline uses full power for 11 hours.
- Annual net savings equal daily lighting energy saved times operating days times the assumed KRW/kWh rate, less annual upkeep. Simple payback divides upfront cost by positive annual net savings. Five-year net present value discounts five equal end-of-year net savings, then subtracts upfront cost. No HVAC, taxes, demand charges, financing or residual value are included. Changing the dimming setting also affects the operations tab.

For field evaluation, replace assumptions with matched operating hours, measured lighting energy and actual costs. The results here are estimates for one synthetic schedule.
