"""One-day energy hindcast. Daily sequence uses None for missing or invalid values."""
from statistics import median


def candidates(values, i, weekday):
    # Available at the end of D-2. D-7 is required for paired evaluation.
    base = values[i-7]
    middle = median(values[i-j] for j in (7, 14, 21) if values[i-j] is not None)
    recent = [values[i-j] for j in range(2, 9)
              if values[i-j] is not None and ((weekday-j) % 7 < 5) == (weekday < 5)][:3]
    last = next(values[i-j] for j in range(2, 8) if values[i-j] is not None)
    # A two-week window offers more observations of the same day type,
    # particularly for weekends and the first days following a data gap.
    peers = [values[i-j] for j in range(2, 16)
             if values[i-j] is not None and ((weekday-j) % 7 < 5) == (weekday < 5)][:3]
    level = (base + middle + sum(recent)/len(recent) + sum(peers)/len(peers)
             + (last + peers[0])/2)/5
    return level, (base + middle)/2, median(peers), (median(peers)+peers[0])/2


def forecast(values, start, first, stop):
    """Map target index to (kWh, strategy code, prior paired weeks, adjustment).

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

        if len(past) < 3:
            # Too few comparisons for switching. Shrink toward both medians.
            estimate = (2*pair[0] + pair[1] + pair[2])/4
            strategy = 2
        else:
            strategy = int(loss(1) < 0.8*loss(0))
            estimate = pair[strategy]
        # Dampen an unusual same-weekday lag with recent days of the
        # same type. Restrict the newest day's influence after gaps.
        adjustment = 1 if len(past) < 4 else (2 if loss(3) < 1.1*loss(0) else 0)
        if adjustment:
            estimate = (estimate+pair[adjustment+1])/2
        predictions[i] = (round(estimate, 4), strategy, len(past), adjustment)
    return predictions
