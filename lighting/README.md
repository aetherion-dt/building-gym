# Wireless lighting simulation

[Explore window-side lighting in 3D](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=sg). The view opens when the selected building and its first power estimate are ready. If initialization fails, check WebGL and retry without changing the selected site.

[Offline solar replay](solar-replay/) · Compare missing irradiance samples and three lighting recovery rates.

[Daylight twin](https://labs.atrn.ai/demo/building-gym/lighting/twin.html) · [Fleet simulator](https://labs.atrn.ai/demo/building-gym/lighting/) · [Data and attribution](NOTICE.md)

[Compare daylight dimming across 115 spaces](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#daylight). Rank rooms by kWh saved to find large loads or by percentage to compare rooms of different sizes. Select a floor, pick a room on the model and drag across the hourly bars to see electricity use before and after dimming.

![Floor view, room ranking and hourly lighting comparison](daylight-map.png)

Each virtual fixture represents 30 W at full output. The simulation compares the same occupied shift with and without daylight dimming, using the selected sky and blinds. It excludes manual overrides and sensor readings. Each hourly sample represents one hour. Percentages use the undimmed baseline, and totals use unrounded values. The floor geometry comes from TalTech. Savings are simulated.

![TalTech geometry with simulated lighting](twin.png)

Use 안내 따라 체험하기 for a guided walkthrough of either demo. The twin also plays four times of day on the same east-facing room. Save a setting as A under 절감 효과 보기 and change a condition to compare daily energy within the same room or fleet size. The comparison stays in memory until reload.

Select 동향 아침 in the Korean interface. Compare fixtures near the window with those deeper in the room, then change the sky, orientation or occupancy. The twin compares the selected space with daylight compensation disabled under the same occupancy. Manual settings apply to the selected hour in the daily estimate. The 115 spaces use 399 synthetic lights. Archived building observations are context only.

The separate fleet experiment compares a timer with occupancy control across up to 48,000 virtual fixtures. Change the hour, inspect a zone and export the hourly curve. Instantaneous power is sampled at the start of the interval. Hourly energy integrates timed overrides. One light per group stays on. The impact panel suppresses estimates during simulated disconnection.

Savings equal baseline minus modeled use. Negative values indicate extra consumption. Edit the illustrative flat electricity price, grid emissions factor, lamp hours and L70 rating. Hours count time lit, without a dimming multiplier. L70 is a lumen maintenance target. These estimates cannot establish actual savings, equipment failure, compliance or carbon credit issuance.

Open either HTML file locally with lighting.js alongside it. Run `node test.js` here for the fleet checks. No metering, emergency control or device connection is used.

[Replay one simulated day](https://labs.atrn.ai/demo/building-gym/lighting/). Choose a bar to inspect average power for that hour, or press Play to follow the lighting controls through the day.

## Weather input

Select 탈린 예보 불러오기 to request 24 hourly forecasts at a fixed point near the building. [MET Norway Locationforecast](https://api.met.no/weatherapi/locationforecast/2.0/documentation) data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) are filtered and converted to a local time series. Requests disclose the browser IP to the provider. No device location is needed. The timeline fixes the Tallinn UTC offset at retrieval. Temperature is informational. Cloud cover affects daylight. Outdoor horizontal irradiance and indoor illuminance are separate approximations without on-site calibration. Invalid or incomplete responses retain the previous scenario.
