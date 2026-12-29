# Wireless lighting simulation

[Open the daylight field](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#sunlight). Each colored cell corresponds to a virtual fixture position. The fixed color scale saturates at 500 lx. Select the point for the uncapped modeled daylight value. The white arc indicates lamp output, from zero off shift to a minimum of 10% during the occupied shift. **Min** and **Max** track the daylight extremes each hour. Tap a fixture or use the left and right arrow keys on **Lights** to pin a point through playback. The gaps outside the sampled grid carry no estimate.

![Daylight estimates and lamp output in R45](../docs/daylight-field.png)

[Explore window-side lighting in 3D](https://labs.atrn.ai/demo/building-gym/lighting/studio.html?site=sg). The view opens when the selected building and its first power estimate are ready. If initialization fails, check WebGL and retry without changing the selected site.

[Dimming after a sunlight data gap](solar-replay/) · Compare three paces on a measured day and in brighter sun.

[Daylight twin](https://labs.atrn.ai/demo/building-gym/lighting/twin.html) · [Fleet simulator](https://labs.atrn.ai/demo/building-gym/lighting/) · [Data and attribution](NOTICE.md)

[Compare daylight dimming across 115 spaces](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#daylight). Rank rooms by kWh saved to find large loads or by percentage to compare rooms of different sizes. Select a floor, pick a room on the model and drag across the hourly bars to see electricity use before and after dimming.

The 3D room shows simulated fixtures in gold, windows in cyan and projected light on the floor. Select a fixture to read its output, watts and modeled daylight in lux. Toggle the baseline, then play the day. Switch to the floor view for nearby rooms or to the savings map for a building-wide ranking. Light pools illustrate relative output. They do not give floor illuminance.

![Virtual fixtures, room ranking and hourly lighting comparison](daylight-map.png)

Each virtual fixture represents 30 W at full output. The simulation compares the same occupied shift with and without daylight dimming, using the selected sky and blinds. It excludes manual overrides and sensor readings. Each hourly sample represents one hour. Percentages use the undimmed baseline, and totals use unrounded values. The floor geometry comes from TalTech. Savings are simulated.

### How much electricity does dimming save after HVAC responds?

[Open the paired comparison](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#energy). Choose a room, a floor or the building. The 3D view shows the selected space. The table covers the chosen scope for 24 hours. Each bar compares one hour. Negative changes in the table mean lower consumption.

![Lighting, heating and cooling in the paired simulation](lighting-hvac.png)

The 115 spaces use TalTech geometry and 399 virtual luminaires at an assumed height of 2.6 m. Each occupied shift uses a modeled person per 12 m², rounded with a minimum of one per space. The reference drives each light at 83% for a 500 lx target. Daylight reduces output to a minimum of 10% while occupied. Both policies turn lights and conditioning off outside the shift.

The [heat balance](paired-load.js) starts both cases at 22 °C, uses a one-minute step and treats electrical lighting power as indoor heat. Heating and cooling use COPs of 3 and 3.5. Outdoor air exchange is 3 changes per hour on shift and 0.5 off shift. The solar gain term uses a daylight proxy. Cold and warm presets change outdoor temperature only. With a valid MET Norway forecast, the automatic setting uses the same forecast hours as the lighting twin.

In the default example the modeled daily lighting saving is 17.37 kWh. Heating demand rises and cooling demand falls. Net savings are 13.16 kWh in the cold preset and 21.32 kWh in the warm preset. Fixture locations, occupancy and savings are simulated. The model excludes equipment cycling losses and interactions between rooms.

Run `node --test daylight-study.test.cjs paired-load.test.cjs twin.test.cjs` from this directory to check hourly totals, shift boundaries, agreement with the operations heat model and agreement between the twin page and the savings map.

![TalTech geometry with simulated lighting](twin.png)

Use 안내 따라 체험하기 for a guided walkthrough of either demo. The twin also plays four times of day on the same east-facing room. Save a setting as A under 절감 효과 보기 and change a condition to compare daily energy within the same room or fleet size. The comparison stays in memory until reload.

Select 동향 아침 in the Korean interface. Compare fixtures near the window with those deeper in the room, then change the sky, orientation or occupancy. A wide screen shows all four floors beside an enlarged view of the chosen floor. On a phone the room and building totals stay in view above the controls that change them.

The twin compares the selected space with daylight compensation disabled under the same occupancy. The daily figure covers the working shift, as in the savings map, plus the hour on screen when a team stays late. Vacant rooms keep the minimum output during the shift and switch off after hours. An unknown sensor holds 80% all day. Manual settings apply to the selected hour in the daily estimate. The 115 spaces use 399 synthetic lights. Archived building observations are context only.

The separate [policy comparison](https://labs.atrn.ai/demo/building-gym/lighting/) covers up to 48,000 virtual fixtures. Each of the five policies shows its own daily energy next to its name, with every light online. Select a zone on the floor plan to read why it has its output, drag the day line to another hour, or export the hourly curve. Instantaneous power is sampled at the start of the interval. Hourly energy integrates timed overrides. One light per group stays on. The day total and the savings panel show no estimate during simulated disconnection.

[Running cost and brightness requests](https://labs.atrn.ai/demo/building-gym/campus/) uses the same floor model. It compares a timer, on/off fixtures and dimmable fixtures in KRW per day, then follows an occupant's request through operator review to a timed setting. Equipment prices are not included.

Savings equal baseline minus modeled use. Negative values indicate extra consumption. Edit the illustrative flat electricity price, grid emissions factor, lamp hours and L70 rating. Hours count time lit, without a dimming multiplier. L70 is a lumen maintenance target. These estimates cannot establish actual savings, equipment failure, compliance or carbon credit issuance.

Keep the folder layout when opening the HTML files locally, because the policy and request pages share `floor.js` and `floor.css` in the parent folder. Run `node test.js` here for the policy model checks. Run `node --test floor.test.cjs` in the parent folder to check that the reason beside each zone ends in the modelled output. No metering, emergency control or device connection is used.

[Replay one simulated day](https://labs.atrn.ai/demo/building-gym/lighting/). Choose a bar to inspect average power for that hour, or press Play to follow the lighting controls through the day.

## Weather input

Select 탈린 예보 불러오기 to request 24 hourly forecasts at a fixed point near the building. [MET Norway Locationforecast](https://api.met.no/weatherapi/locationforecast/2.0/documentation) data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) are filtered and converted to a local time series. Requests disclose the browser IP to the provider. No device location is needed. The timeline fixes the Tallinn UTC offset at retrieval. Temperature is informational. Cloud cover affects daylight. Outdoor horizontal irradiance and indoor illuminance are separate approximations without on-site calibration. Invalid or incomplete responses retain the previous scenario.
