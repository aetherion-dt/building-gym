# Dimming after a sunlight data gap

Open [index.html](index.html) from a local checkout. The page runs offline in Korean, English and Japanese and sends nothing to lighting equipment.

**Question.** A lighting controller loses its sunlight record and goes back to full target output. When the record returns, how fast should the lights dim again?

| Sunlight when the record returns | Output | Slow, 1 point a minute | Medium, 2 points a minute | At once |
| --- | --- | --- | --- | --- |
| 32 W/m², measured | 80% → 77% | 2 min, +0.7 Wh | 1 min, +0.2 Wh | one step of 3 points |
| 200 W/m², assumed | 80% → 61% | 18 min, +40 Wh | 9 min, +19 Wh | one step of 19 points |
| 400 W/m², assumed | 80% → 42% | 37 min, +165 Wh | 18 min, +80 Wh | one step of 38 points |
| 800 W/m², assumed | 80% → 10% | 69 min, +568 Wh | 34 min, +280 Wh | one step of 70 points |

On the recorded December day the pace hardly matters. In strong sunlight a slow pace costs electricity, and an immediate change is a large step.

## What is measured and what is simulated

- **Measured:** 24 hourly sunlight readings, MeteoSwiss station KLO, 20 December 2026 (UTC).
- **Simulated:** the gap, the zone with 48 lights and its power. The three brighter returns are assumptions, not readings.
- **Not tested:** glare, comfort, visible brightness and the response of real drivers. Results describe one zone and cannot be scaled to a day or a building.

## The calculation

- One 30 W light is always on. The other 47 draw 30 W times their output.
- The target is 80% with people present all the time. Sunlight replaces the nearest whole number to 75 × irradiance ÷ 800 points, at most 75. The output never falls below 10%.
- Without a record, or with one older than 30 minutes, the sunlight correction stops and the output is 80%.
- After the record returns, the sunlight is held constant and each step happens at the start of a minute. The extra electricity is the difference from dimming at once.

## The closed section

**The day.** Choose what happens to the record: missing from 10:00 to 14:00, 60 minutes late, back at 15:00 and lost again at 16:00, or no gap. Play the day, drag the UTC slider or press the hour at which the record changed. Hollow bars are readings that never reached the controller. The dashed line is the output with every record. At 14:00 the zone draws 1,158 W instead of 1,073 W. The last line splits the change since the previous hour into sunlight and gap.

**A power limit.** Enter a limit for the zone and the minutes that may exceed it. The table lists the minutes above the limit for each pace and the limit that would fit. At 1,120 W the measured day gives 2, 1 and 0 minutes. A value equal to the limit counts as within it. The note below counts the hourly readings above the limit with and without the gap. Hourly readings cannot show how long a limit was exceeded.

The page stops with a message if the stored record does not hold 24 whole numbers from 0 to 1600 W/m². This checks count and range, not instrument accuracy.

## Reproduce

Run `node lighting/solar-replay/test.js` from the repository root. No packages are needed.

## Source and terms

MeteoSwiss, SwissMetNet station KLO, [collection metadata and CC BY terms](https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-smn). The 24 observations in `solar.js` are attributed data, separate from the repository's MIT software license. We selected the whole-hour UTC rows for 2026-12-20 from the [rolling station file](https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/klo/ogd-smn_klo_t_recent.csv) and kept only [gre000z0](https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/ogd-smn_meta_parameters.csv), the ten-minute mean of global radiation in W/m². The rolling file changes over time. The bundled extract is fixed.
