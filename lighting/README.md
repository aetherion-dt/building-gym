# Wireless lighting simulation

## Compare a work surface and a daylight model

Open [Workplane](https://labs.atrn.ai/demo/building-gym/lighting/workplane/?lang=en). Pick an actual measurement point in the 3D view, then switch to the plan. The point stays selected. Move the desk through five measured heights. The daylight comparison uses a separate dataset.

![Measured illuminance on a 45-point desk grid](../docs/record-desk.jpg)

The desk has 45 points on a 20 cm grid. Change the height from 80 to 120 cm and compare a corner with the centre. Only the points are readings. The surface between them interpolates colour. The second study has 237 measured and modelled pairs and uses room and point identifiers because the source does not supply point coordinates.

![Measured and modelled daylight by room and point](../docs/record-daylight.jpg)

In [the lighting twin](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en), select a luminaire in the room, adjust blind position and compare both sides of the divider. The fixture percentage and room power come from that simulation. The desk and classroom measurements do not calibrate the twin.

[Data and reproduction](NOTICE.md) · [Numerical checks](workplane/measure.test.cjs)

## Follow daylight through a room

In the R52 sun path, **Archive** opens the [24-hour blind comparison](../operations/?role=desk&day=1&compare=1&weather=0&bearing=180&shade=12&hour=17&lamp=4#meeting). The link carries the fixture, local hour, bearing and blind transmission. The comparison uses the indicated historical weather day (July 1 by default) and simulated occupancy. It does not transfer live forecasts, manual lamp settings or the twin’s lux estimates. The meeting model uses a normalized daylight credit. Compare alternatives within that model only.

[Open R52](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en&space=52&sun=1#inside) · [한국어](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=ko&space=52&sun=1#inside) · [日本語](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=ja&space=52&sun=1#inside)

[Try south-facing R52 with 45% blind transmission](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?space=52&sun=1&bearing=180&shade=45#inside). The sun path shows modeled daylight at one fixture (lx), its output (%) and simulated lighting power across the room (W). At 15:00, L1 receives 1,286 lx and runs at 10%, with 103.2 W across R52. The blind percentage scales daylight before the glazing factor. Use `bearing=ifc|0|90|180|270` and `shade=100|45|12`. Unrecognized values use the original window orientation and open blinds.

In R52, select a fixture on the model or in the sun path. The amber arrow at its projected floor point follows the incoming horizontal direction. Its length scales with the square root of the modeled direct contribution, capped at 2,000 lx and limited by the viewport. This is a direction indicator, not a traced ray or a shadow measurement. The point reading includes diffuse daylight. Direct light is the same calculation with the diffuse term removed. The arrow disappears when direct light rounds to zero. The panel distinguishes night, the sun behind the wall, cloud attenuation and blind attenuation. Forecast inputs still produce simulated indoor values.

At 15:00 in the south-facing example above, direct light falls from 877 lx at L1 to 21 lx at L7. Turn the window north to retain diffuse daylight without direct sun. Move the time to midnight to see both terms drop to zero.

For R52 the renderer rotates the sun by 275° minus the selected bearing to keep the window fixed in the drawing. The daylight calculation retains geographic azimuth. No other room inherits this orientation.

Move the marker along the solar curve. Bars represent cloud cover. Change the blinds, then select lights near and far from the windows. **Compare lights** uses the same camera on both sides. The divider reveals the change in lamp output under the same daylight and occupancy conditions.

![R52 window geometry, solar elevation, hourly cloud cover and dimming levels](../docs/room-light.png)

The link starts at 15:00 with a clear summer example and simulated occupancy. **Forecast** requests 24 hourly samples for Tallinn from [MET Norway](https://api.met.no/weatherapi/locationforecast/2.0/documentation). The display identifies the forecast time and source. If the response is missing, incomplete or stale, the current settings remain in place. External weather drives estimates of indoor daylight and lighting demand. Indoor lux and power in this view are model outputs.

The cutaway maps wall segments to nearby window footprints and merges overlapping openings. Lamp points use the same order as the dimming calculation for all 115 spaces and 399 virtual lights. Furniture and light pools provide visual context. R52 also appears in [the meeting simulation](../operations/README.md), which uses a recorded day and a separate minute-scale controller.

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

## Room 3D

[Open the twin](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en). Select **Room 3D** and use **Window** and **Inner** to move between the shortest and longest nearest-window distances in the room's ray samples. An empty ray list has no modeled window contribution and ranks last. Window focus is unavailable if no point has a window ray. Identical distances disable the second preset. These positions stay fixed as the sky changes.

Tap a virtual fixture or its floor point. Keyboard users can focus the reading and use arrow keys, Home or End. The reading shows room, hour, solar azimuth clockwise from north, fixture number, modeled daylight in lx and lamp output in percent. **+1 h** pauses playback and advances one hour, wrapping at midnight. The gold arrow follows incoming sunlight in plan as the camera rotates. **Fit** resets the camera. Use the floor plan to choose another room.

The floor and rear walls use the room footprint. Window panels approximate nearby plan outlines. Wall height (2.95 m), lamp height (2.6 m), perimeter shade, light pools and beam shapes are visual assumptions. Outside R52, direct floor streaks are shown only with the original window orientation and are shortened to at most 8 m. The colors are illustrative. Only the point readings come from the daylight and lamp control model. They do not measure indoor light or predict optical performance.

Run `node --test lighting/twin.test.cjs lighting/daylight-study.test.cjs` from the project root. With the initial afternoon cloud profile at 14:00 in occupied room 45, the window sample shows 127 lx and 62% output. The inner sample shows 8 lx and 82%.

**실내 3D**에서 창가와 안쪽을 선택하면 같은 시각의 자연광 추정치와 조명 출력을 비교할 수 있습니다. 화살표는 빛의 진행 방향입니다. 색과 그림자는 이해를 돕는 모의 표현입니다.

**室内3D**で窓側と奥を切り替えると、同じ時刻の推定昼光照度と照明出力を比較できます。矢印は光の進行方向です。色と影は説明用の模式表現です。

### Peak daylight at one light

[Open R52 at 09:00](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en&space=52&sun=1&lamp=1&hour=9&bearing=180&shade=45#inside). Choose a light in the 3D room or the list. The solid curve shows sun elevation. The dashed curve scales the modeled daylight at that light to its own daily maximum. Select **Peak daylight** to pause at the earliest hour with the highest illuminance. Change the blinds, sky or window direction and compare the lux readings. The two curves have different scales. A daylight peak may occur outside working hours and does not measure energy savings.

### When heating offsets dimming savings

[Open the 24-hour energy comparison](https://labs.atrn.ai/demo/building-gym/lighting/twin.html?lang=en#energy) and select **Cold day**. Orange marks identify hours where lighting and HVAC move in opposite directions. The arrow button pauses playback and cycles through these hours. Changes that reverse the lighting trend take priority, then the largest absolute HVAC changes. The dimming model cannot raise lighting use above its reference. For the opposite case, try [automatic blinds in R52](../operations/?role=desk&day=1&weather=0&bearing=ifc&shade=100&lang=en#meeting). The button names the next destination. The chart, room and signed values follow the selected hour. Negative changes mean less electricity after dimming. The hourly split in Wh follows the selected scope, while the 3D view shows one room. Both changes must reach 0.05 Wh before rounding. If no hour qualifies, **No offset** jumps to the largest absolute total change. With no visible change the button is disabled. These are modeled effects, including thermal carry-over.
