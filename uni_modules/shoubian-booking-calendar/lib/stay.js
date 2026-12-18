// 使用 UTC 日序号计算日历天数。无需读取设备时区或把时间戳当作入住时间。
const DAY = 86400000

export function dayNumber(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key) || key.startsWith('0000')) return NaN
  const time = Date.parse(key + 'T00:00:00Z')
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== key) return NaN
  return time / DAY
}

export function dateKey(day) {
  return new Date(day * DAY).toISOString().slice(0, 10)
}

export function nightStatus(days, key) {
  if (!days || !Object.prototype.hasOwnProperty.call(days, key)) return 'missing'
  const night = days[key]
  if (!night || !Number.isSafeInteger(night.stock) || night.stock < 0 ||
      !Number.isSafeInteger(night.price) || night.price < 0) return 'invalid_day'
  return night.stock === 0 ? 'sold_out' : ''
}

// 一个房型、一间房。仅计入住日起到离店前一晚的房费，金额统一为分。
export function quote(days, start, end) {
  const from = dayNumber(start)
  const to = dayNumber(end)
  const fail = (reason, date = '', nights = 0) => ({ ok: false, nights, total: 0, reason, date })
  if (!Number.isFinite(from) || !Number.isFinite(to)) return fail('invalid_date')
  if (to <= from) return fail('invalid_range')

  let total = 0
  for (let day = from; day < to; day++) {
    const key = dateKey(day)
    const reason = nightStatus(days, key)
    if (reason) return fail(reason, key, to - from)
    total += days[key].price
    if (!Number.isSafeInteger(total)) return fail('invalid_day', key, to - from)
  }
  return { ok: true, nights: to - from, total, reason: '', date: '' }
}
