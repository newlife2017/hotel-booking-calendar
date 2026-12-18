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

export function nightStatus(days, key, rooms = 1) {
  if (!Number.isSafeInteger(rooms) || rooms < 1) return 'invalid_rooms'
  if (!days || !Object.prototype.hasOwnProperty.call(days, key)) return 'missing'
  const night = days[key]
  if (!night || !Number.isSafeInteger(night.stock) || night.stock < 0 ||
      !Number.isSafeInteger(night.price) || night.price < 0) return 'invalid_day'
  if (night.stock === 0) return 'sold_out'
  return night.stock < rooms ? 'insufficient_stock' : ''
}

// 同一房型按晚比较剩余间数。离店日不占房，单价和总价均为分。
export function quote(days, start, end, options = {}) {
  const { rooms = 1, maxNights = 0 } = options || {}
  const from = dayNumber(start)
  const to = dayNumber(end)
  const fail = (reason, date = '', nights = 0) => ({ ok: false, nights, total: 0, reason, date })
  if (!Number.isFinite(from) || !Number.isFinite(to)) return fail('invalid_date')
  if (to <= from) return fail('invalid_range')

  const nights = to - from
  if (!Number.isSafeInteger(rooms) || rooms < 1) return fail('invalid_rooms', '', nights)
  if (!Number.isSafeInteger(maxNights) || maxNights < 0) return fail('invalid_max_nights', '', nights)
  if (maxNights && nights > maxNights) return fail('max_nights', dateKey(from + maxNights), nights)
  let total = 0
  for (let day = from; day < to; day++) {
    const key = dateKey(day)
    const reason = nightStatus(days, key, rooms)
    if (reason) return fail(reason, key, nights)
    total += days[key].price * rooms
    if (!Number.isSafeInteger(total)) return fail('invalid_day', key, nights)
  }
  return { ok: true, nights, total, reason: '', date: '' }
}
