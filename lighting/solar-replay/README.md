# Solar replay

Open [index.html](index.html) in a browser from a local checkout. The Korean demo runs offline. It sends no commands to lighting equipment.

Choose **일사량 누락** (missing) or **60분 지연** (late). Play the record or drag the UTC slider. With reduced motion enabled, use the slider. The peak buttons jump to 12:00 or 14:00 UTC. Both samples show 84.6 W of extra modeled power compared with timely data. These are sample maxima, not billing demand.

## Compare fleet dimming policies

The Korean fleet panel models 100, 500 or 1,000 zones of 48 lights. The irradiance fault selector also controls the single-zone replay below. The occupancy loss checkbox affects only the fleet. Policy estimates cover the entire day regardless of the replay cursor.

At 48,000 fixtures with complete inputs, the timer uses 14,820 kWh. Applying the window correction everywhere uses 7,954.71 kWh versus 8,095.71 kWh with zone-specific correction. The extra 141 kWh reduction comes with 3,760 more occupied zone-hours below the modeled target. With the gap scenario and occupancy loss enabled, 3,500 of 6,650 occupied zone-hours are unassessable. Compare coverage before interpreting fewer shortfalls.

- Each UTC hourly sample represents one hour. The timer enables 47 controlled 30 W fixtures per zone at 100% from 08:00 to 18:00 exclusive. One additional 30 W fixture stays on all day.
- Synthetic occupancy covers 70% of zones in scheduled hours except 35% at noon. Automatic modes use 80% when occupied and zero when empty. Missing occupancy affects every tenth zone during scheduled hours and forces 80% without dimming.
- Window credit is the nearest integer to 75 times irradiance divided by 800. Four equally sized groups receive 100%, 60%, 25% or 0% of this credit, rounded to whole points. Dimming subtracts either the window or local credit with a 10% output floor. Rejected irradiance disables the correction.
- The score adds controlled output and modeled local credit. Below 80 counts as a shortfall. The same local coefficient drives both local control and scoring, so zero shortfalls in that policy follow from the assumptions. This is neither measured illuminance nor evidence of compliance.
- Missing occupancy or unusable irradiance excludes the occupied zone-hour from scoring once. Energy still includes fallback power. Occupancy truth is known only because the experiment generates it. Electricity, occupancy and communication failures are synthetic.

## Review zone opportunities and anomalies

Select a policy under **무선 장애 대응과 투자 검토**. The first list ranks up to five virtual zones by daily kWh saved against the timer under normal communications. **이상 징후 점검** shows the top five zones needing review instead. Select a zone to inspect its UTC hours.

A zone leaves the savings ranking if it has a modeled occupied shortfall under normal or held output, missing presence, unusable irradiance during occupancy, or controlled lights left on in a known empty zone under held output. Inspection order uses the larger of the two shortfall counts, then uncertain hours, then empty lighting hours. Ties use ascending zone ID. The fixed fixture does not count as empty lighting.

With complete inputs, 48,000 fixtures and local daylight correction, 900 zones qualify and 100 need review. Z0013 saves a modeled 8.63 kWh per day. Z0034 has four shortfall samples from 11:00 through 14:00 under held output. These are scenario flags, not detected equipment faults. The separate office meter data never enters either list.

### Compare a simulated repair

Select **이상 징후 점검** and a zone. The detail compares two runs of the same day with identical occupancy, weather, missing inputs and policy. The first holds the last output during the outage. The second assumes the link works throughout. Savings here equal held minus restored daily kWh, while the ranking uses the timer baseline. Zones outside the outage show no change.

For Z0034 above, restoring control raises consumption from 2.962 to 7.305 kWh (+4.343 kWh) and removes four occupied shortfall hours. With the irradiance gap those four hours become unassessed in both runs. Fallback energy remains in totals. Expand the hourly evidence to check unknown inputs before interpreting zero shortfalls. These are simulated alternatives, independent of measured whole-building electricity.

### One-year repair budget per simulated zone

Select **복구 절감 후보** to rank positive restored kWh savings with no unknown hours or remaining occupied shortfalls. Change the electricity price and operating days below the comparison. The daily electricity saving is held minus restored kWh times the flat rate. If the identical outage recurs every operating day, the positive daily saving times operating days is the maximum one-time repair cost recoverable in one year under that scenario. Fewer affected days reduce this ceiling proportionally. It excludes maintenance, financing and the value of improved lighting. This is independent of fleet investment and measured electricity bills.

At 150 KRW/kWh and 250 days, Z0024 saves 507.60 KRW per affected day (126,900 KRW ceiling). Z0034 costs 651.42 KRW more per day despite improved brightness. Unknown hours or residual shortfalls suppress the budget even when energy use falls.

## Wireless outage, service hours and simple payback

Select a fleet policy under **무선 장애 대응과 투자 검토**. The table compares normal communications with two simulated responses to a four-hour link loss. In every tenth zone (zero-based index ending in 3), 47 controlled fixtures hold their 10:00 output or use an assumed local 80% setting from 11:00 through 14:59 UTC. They resume the policy at 15:00. The fixed fixture stays on. This assumes local fallback capability and does not model radio propagation or command delivery.

At 48,000 fixtures with complete inputs and local daylight correction, 4,700 lights lose the link. Holding output uses 8,142.522 kWh and yields 100 occupied zone-hours below the modeled target. The 80% fallback uses 8,281.266 kWh with zero modeled shortfalls. These are synthetic comparisons, not field results.

The service and cost panel uses **normal communications** with the selected occupancy and irradiance inputs. It excludes the injected radio outage from projected savings. All financial and lifetime inputs are editable examples. Only the archived irradiance is observed.

- Each positive output counts as one lit hour regardless of dimming. Remaining hours equal the assumed service target minus prior burn hours, floored at zero. Divide by mean daily lit hours per controlled fixture times operating days per year. This fleet average cannot predict individual failures.
- Multiply daily timer energy minus policy energy by annual operating days and a flat electricity price. Divide total incremental investment by positive annual savings for simple payback. Zero savings gives no estimate. The investment input is a fleet total and stays fixed when size changes.
- The example repeats one day and excludes other days, seasonality, financing, maintenance, replacements and demand charges. At 150 KRW/kWh, 250 days, 500 million KRW invested and 12,000 of 50,000 hours used, the default simulation gives 1.98 years of simple payback and 38,000 remaining lit hours.

## Reading the sample counts

The first count checks the bundled source. Replay requires 24 integer values in the demo range 0–1600 W/m². A missing or invalid value stops the comparison. This checks structure and range only. It cannot verify instrument accuracy or timestamp order.

The second count shows inputs accepted by the simulated controller over the whole day. The missing and late scenarios each exclude five samples (19 of 24 accepted). The original record remains available for the baseline comparison. A measured zero is valid.

### Check for a second interruption

Select **재수신 후 재단절** to replay a gap from 10:00 through 14:00 UTC, a valid 15:00 sample and another missing sample at 16:00. The controller accepts 18 of 24 samples. Modeled output returns to 77% at 15:00 and rises to 80% at 16:00 when daylight correction stops again.

The retrospective 15:00 ramp comparison requires usable samples at both 15:00 and 16:00. It stays hidden in this scenario even after reception resumes at 17:00. Hourly samples cannot establish continuous reception between observations.

## Pick a transition to review first

The **우선 확인** shortcut pauses replay at the first loss immediately following a single resumed sample. In the interrupted scenario this points to 16:00 UTC, when simulated power rises from 1,115.7 to 1,158.0 W. This helps spot a fragile recovery even when the same-hour penalty is zero.

Otherwise the shortcut selects the largest absolute change in modeled power between adjacent samples at a signal transition, breaking ties by earliest hour. This differs from ranking the penalty against timely data at one hour. The shortcut is hidden when there are no transitions. This is a review order for the simulation, not a severity rating.

## Inspect signal transitions

**수신 상태 전환** lists changes in input availability between consecutive hourly samples. Each row compares modeled output before and after the transition under timely readings and the selected scenario. Select a row to pause at that UTC hour.

The interrupted scenario has four transitions at 10:00, 15:00, 16:00 and 17:00. At 17:00 reception resumes but output stays at 80% because the daylight correction rounds to zero. This is why the list tracks signal availability independently of changes in brightness. The exact transition time between samples is unknown.

## Explain an hourly change

Open **직전 시각과 달라진 이유** to compare the selected hour with the previous UTC sample. The change in simulated power equals the change under timely readings plus the change in the outage penalty. Midnight has no prior sample.

At 15:00 after a gap, weaker sunlight would raise power by 42.3 W under timely readings. Recovery removes the previous 84.6 W penalty. Together they produce a 42.3 W drop. This comparison uses immediate recovery and fixed occupancy. It describes the model, not measured building demand.

## Find new power limit crossings

Choose a fault scenario and expand **전력 한도 초과 · 신규와 악화 비교**. Enter a threshold in watts for the simulated zone. The panel separates samples already above the threshold under timely readings from those pushed above it by the fault. Equality stays within the limit. Select a new crossing to pause playback and inspect its UTC sample.

At the illustrative 1,110 W threshold, the missing and late scenarios each add five crossings (10:00–14:00). At 1,100 W only 12:00 and 14:00 are new crossings. At 10:00, 11:00 and 13:00 the zone was already 1.6 W over the limit. The fault raises that excess to 58 W (+56.4 W). The second group lists only such worsened samples. Select one to inspect the underlying readings. Values on these buttons show watts above the threshold, distinct from total zone demand. These sample counts cannot establish duration or a site demand limit.

## Compare time above the limit during recovery

Choose the missing or late scenario and enter 1,120 W in either zone limit field. Both fields share the same threshold. Select 1, 2 or 3 percentage points per minute. The modeled zone exceeds the limit for 2, 1 or 0 minutes respectively. At 1,110 W even immediate recovery stays above the limit for all ten minutes.

Each minute uses the power after its opening adjustment. Equality is within the limit. This duration comes from the fixed 15:00 recovery simulation only. The hourly record cannot establish actual time above a limit.

### Choose a ramp within a time budget

Set **허용 초과 시간** to the maximum number of minutes above the zone limit during the ten-minute recovery. The simulator lists the slowest of its three ramps that stays within that budget. A duration equal to the budget qualifies. Use **이 방식으로 모의 비교** to select the candidate. The selection only affects this simulation.

At 1,120 W, budgets of zero, one and two minutes yield decreases of 3, 2 and 1 percentage points per minute respectively. At 1,110 W no ramp meets a budget below ten minutes. The criterion minimizes the first output change among eligible options. It does not predict visual comfort.

### Diagnose an infeasible time budget

When none of the three ramps qualifies, the panel shows the minimum modeled threshold for each ramp and its gap above the current input. With a 1,110 W limit and one minute allowed, the thresholds are 1,129.8 W for the slowest ramp and 1,115.7 W for the other two. The gaps are 19.8 W and 5.7 W respectively.

The simulator sorts the ten one-minute power values from highest to lowest, skips the allowed number of exceedances and uses the next value. Equality counts as within the limit. This diagnostic leaves the entered limit unchanged and gives no guidance on changing physical equipment ratings.

## Check sensitivity to irradiance

The 15:00 panel varies the stored 32 W/m² reading by a user-selected amount, with a floor of zero. These are hypothetical inputs, not sensor accuracy estimates or confidence intervals. Each row shows minutes above the limit for the currently selected ramp and the gentlest qualifying option. The original selection stays unchanged. Immediate recovery reaches the target in the first adjustment even if it takes more than three percentage points.

Try 1,120 W, one minute allowed and ±10 W/m². At 22 W/m² even immediate recovery exceeds the limit for ten minutes. At 32 and 42 W/m² the two-point ramp qualifies. Results assume constant irradiance for the ten-minute window.

## Reproduce the comparison

Run `node lighting/solar-replay/test.js` from the repository root. No packages are needed.

Occupancy stays fixed. One fixture draws 30 W. Each of the other 47 draws 30 W times its fractional output. Output starts at 80% and drops by the rounded value of 75 times irradiance divided by 800 W/m², subject to a 75-point correction cap and 10% output floor.

From 10:00 through 14:00 UTC the fault scenario either removes the sample or supplies the previous hour's sample. Data older than 30 minutes are rejected. Both cases suspend daylight correction. At 15:00 UTC the 32 W/m² sample restores a 77% target.

The separate recovery comparison holds this observation constant for ten minutes. Each step occurs at the start of a minute. Immediate recovery uses 185.950 Wh. Limiting the decrease to one percentage point per minute adds 0.705 Wh. Two points add 0.235 Wh. These are simulated energy differences for one zone. They do not predict comfort or building-wide savings.

## Source and terms

Source: MeteoSwiss, SwissMetNet station KLO, [collection metadata and CC BY terms](https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-smn). The 24 observations in `solar.js` are attributed data, separate from the repository's MIT software license. We selected the whole-hour UTC rows for 2026-12-20 from the [rolling station file](https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/klo/ogd-smn_klo_t_recent.csv) and retained only [gre000z0](https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/ogd-smn_meta_parameters.csv), ten-minute mean global radiation in W/m². The rolling file changes over time. The bundled extract is fixed. Faults and lighting responses are synthetic.

## Whole-building electricity by month

Select a month in the separate office panel. The blue and orange bars share a scale across all 24 months. Switch between monthly kWh and kWh per calendar day. February 2017 used slightly less electricity than February 2016 in total but more per day because 2016 was a leap year.

These are historical whole-building electricity meter readings from another site, including non-lighting loads. They do not establish lighting consumption or savings. The panel never feeds the simulated fleet, irradiance, cost or payback calculations. Coverage checks cannot verify meter calibration or explain changes in use.

**Data credit and license.** Miller, C., Kathirgamanathan, A., Picchetti, B. et al., [The Building Data Genome Project 2](https://doi.org/10.1038/s41597-020-00712-x), Scientific Data 7, 368 (2020). The adapted figures in [monthly-data.js](monthly-data.js) are distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) following the [source license](https://github.com/buds-lab/building-data-genome-project-2/blob/master/LICENSE). This data file is separate from the MIT code and the Swiss radiation extract.

To reproduce the aggregation, use [raw electricity.csv](https://github.com/buds-lab/building-data-genome-project-2/blob/master/data/meters/raw/electricity.csv), SHA-256 `039d909d8981e2d69eaeb366144e6ab7e84fa5e7e216aee42bddd95384a66418`. Read the anonymized column `Robin_office_Dina`. We checked each timestamp against the consecutive local hourly grid from 2016-01-01 00:00 through 2017-12-31 23:00. All 17,544 values were present, finite and positive. We summed hourly kWh by local calendar month with decimal arithmetic, rounded once to 0.01 kWh and retained month, sample count and total. No interpolation was applied. The panel rejects missing, duplicate or out-of-order months, incomplete counts and invalid totals.
