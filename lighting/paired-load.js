(function () {
  'use strict'

  const empty = () => ({ lights: 0, heat: 0, cool: 0, total: 0 })

  // One well-mixed room. Hold each local hour's inputs for 60 one-minute
  // steps. Both policies start at 22 °C at the first supplied hour.
  function pairedLoad({ area, hours }) {
    if (!Number.isFinite(area) || area <= 0) throw new RangeError('Expected positive area in m²')
    if (!Array.isArray(hours) || hours.length !== 24) throw new RangeError('Expected 24 local hours')
    const result = { base: empty(), active: empty(), hours: [] }
    let baseTemp = 22, activeTemp = 22
    for (let i = 0; i < 24; i++) {
      const row = hours[i]
      if (!row || !Number.isInteger(row.h) || row.h < 0 || row.h > 23 ||
          (i && row.h !== (hours[i - 1].h + 1) % 24)) {
        throw new RangeError('Expected consecutive local hours at index ' + i)
      }
      const { h, temp, solar, people, on, base, active } = row
      if (!Number.isFinite(temp) || temp < -273.15 ||
          !Number.isFinite(solar) || solar < 0 || solar > 0.7 ||
          !Number.isSafeInteger(people) || people < 0 || typeof on !== 'boolean' ||
          !Number.isFinite(base) || base < 0 || !Number.isFinite(active) || active < 0) {
        throw new RangeError('Invalid or missing room input at hour ' + h)
      }

      // Same heat balance as operations/model.js heatStep. Work hours use
      // 3 ACH and enable HVAC. Off hours use 0.5 ACH with passive drift.
      const ach = on ? 3 : 0.5
      const loss = area * (0.65 + 1.2 * 1005 * 3 * ach / 3600)
      const response = -Math.expm1(-60 * loss / (area * 110000))
      function advance(indoor, watts, ledger, daily) {
        const gains = people * 75 + watts + area * solar * 34
        let heating = 0, cooling = 0
        for (let minute = 0; minute < 60; minute++) {
          const hvac = on ? Math.max(-90, Math.min(90, (22 - indoor) * 28)) * area : 0
          const net = gains + hvac - loss * (indoor - temp)
          indoor += net * response / loss
          if (hvac > 0) heating += hvac
          else cooling -= hvac
        }
        ledger.lights = watts / 1000
        ledger.heat = heating / (60000 * 3)
        ledger.cool = cooling / (60000 * 3.5)
        ledger.total = ledger.lights + ledger.heat + ledger.cool
        daily.lights += ledger.lights
        daily.heat += ledger.heat
        daily.cool += ledger.cool
        daily.total += ledger.total
        if (!Number.isFinite(indoor) || !Number.isFinite(daily.total)) {
          throw new RangeError('Non-finite heat balance at hour ' + h)
        }
        return indoor
      }
      const step = { h, base: empty(), active: empty() }
      baseTemp = advance(baseTemp, base, step.base, result.base)
      activeTemp = advance(activeTemp, active, step.active, result.active)
      result.hours.push(step)
    }
    return result
  }

  if (typeof window !== 'undefined') window.pairedLoad = pairedLoad
  if (typeof module !== 'undefined' && module.exports) module.exports = pairedLoad
})()
