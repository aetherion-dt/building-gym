# Building Gym

Open `index.html` locally to compare two thermostat policies over a synthetic week. The cards report electrical energy and occupied discomfort. The chart shows hourly end temperatures and marks occupancy under the plot.

## Reproduce

Run from the repository root with a JavaScript runtime supporting the node command. No package installation or network access is needed.

```sh
node gym.js
node gym.js 42 winter 2
node gym.js 42 summer 6 7 --trace
node test.js
```

Arguments in order are unsigned 32-bit seed, season (summer or winter), thermal capacity in kW (0–20), and days (1–365). Defaults are 42, summer, 6 and 7. The CLI emits JSON. Invalid inputs exit with status 1.

## Model

Both policies start at 22 °C on Monday at midnight and share one seeded hourly input sequence. Outdoor temperature follows a daily cosine around 31 or 1 °C with daily and hourly noise. Weekday arrivals occur at 08–10 and departures at 17–19. Weekends are empty.

Each one-hour step uses a single thermal mass of 3 kWh/K and conductance of 0.2 kW/K. Occupants add 0.8 kW when present.

```
passive = indoor + (0.2 × (outdoor − indoor) + internal gains) / 3
heat = clamp(3 × (nearest point in target band − passive), −capacity, capacity)
next indoor = passive + heat / 3
```

The baseline maintains 21–23 °C. The second policy allows 16–29 °C when empty and resumes the baseline band on arrival. Sum absolute hourly thermal delivery divided by a fixed efficiency coefficient of 3 for electrical kWh. Count occupied steps ending below 20 or above 24 °C.

## Failure cases

At default settings the baseline uses 106.27 kWh with zero discomfort hours. The occupancy policy uses 70.57 kWh with six discomfort hours because recovery begins only on arrival. At seed 42 in winter with 2 kW both policies miss all 44 occupied hours. Check comfort alongside energy before ranking policies.

## Module integration

Call `require('./gym')(seed, climate, capacity, days)` or consume CLI JSON with `--trace`. Align inputs and both policy traces by zero-based hour. Inputs carry outdoor °C and occupied status. Each trace carries end temperature in °C and signed thermal kW (positive heating). Retain seed, scenario and code revision with each experiment.

Long runs repeat a single seasonal regime. The model assumes current weather and presence are known and omits humidity, ventilation dynamics, equipment cycling and sensor errors. Results describe synthetic scenarios only. No live building control or external module is connected.
