"""One-day energy hindcast. Daily sequence uses None for missing or invalid values."""
from statistics import median


def candidates(values, i, weekday):
    # Available at the end of D-2. D-7 is required for paired evaluation.
    base = values[i-7]
    middle = median(values[i-j] for j in (7, 14, 21) if values[i-j] is not None)
    recent = [values[i-j] for j in range(2, 9)
              if values[i-j] is not None and ((weekday-j) % 7 < 5) == (weekday < 5)][:3]
    last = next(values[i-j] for j in range(2, 8) if values[i-j] is not None)
    level = (base + middle + 2*sum(recent)/len(recent) + last)/5
    return level, (base + middle)/2


def forecast(values, start, first, stop):
    """Map target index to (kWh, weekday model flag, prior paired weeks).

    start is the date of index zero. No reading from D-1 onward is needed
    to issue a prediction at D. Gaps are preserved in the calendar.
    """
    if not 77 <= first <= stop <= len(values):
        raise ValueError("Provide 77 calendar days for warm-up and one slot per target.")
    history, predictions = {}, {}
    for i in range(first-56, stop):
        if values[i-7] is None:
            continue
        pair = candidates(values, i, (start.weekday()+i) % 7)
        history[i] = pair
        if i < first:
            continue
        past = [i-j for j in range(7, 57, 7)
                if i-j in history and values[i-j] is not None]

        def loss(k):
            return sum(abs(values[h]-history[h][k]) for h in past)

        weekly = len(past) >= 3 and loss(1) < loss(0)
        predictions[i] = (round(pair[int(weekly)], 4), int(weekly), len(past))
    return predictions
