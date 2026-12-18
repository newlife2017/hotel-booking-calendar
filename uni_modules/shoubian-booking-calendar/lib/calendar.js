import { dateKey, dayNumber, nightStatus, quote } from './stay.js'

export function localDate() {
  const now = new Date()
  return [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
}

function pad(value) {
  return String(value).padStart(2, '0')
}

export function shortDate(key) {
  return key ? Number(key.slice(5, 7)) + '月' + Number(key.slice(8)) + '日' : '请选择'
}

export function yuan(cents) {
  const raw = String(cents).padStart(3, '0')
  return '¥' + raw.slice(0, -2) + (raw.endsWith('00') ? '' : '.' + raw.slice(-2))
}

export function monthOf(date) {
  return Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1
}

export function lastMonth(days, today) {
  const keys = Object.keys(days || {}).filter(key => key >= today && Number.isFinite(dayNumber(key)))
  if (!keys.length) return monthOf(today)
  const last = keys.sort().pop()
  // 月末的最后一个可售夜还需要次月一日作为离店日。
  return monthOf(last === '9999-12-31' ? last : dateKey(dayNumber(last) + 1))
}

export function monthGrid(month, days, today, start, end, options = {}) {
  const { rooms = 1, badges = {} } = options
  const year = Math.floor(month / 12)
  const number = (month % 12) + 1
  const first = dayNumber(String(year).padStart(4, '0') + '-' + pad(number) + '-01')
  const offset = (first % 7 + 11) % 7
  const cells = []
  for (let i = 0; i < offset; i++) cells.push({ key: 'pad-' + i, styleName: 'space' })
  for (let n = 0; n < 31; n++) {
    const key = dateKey(first + n)
    if (monthOf(key) !== month) break
    const reason = nightStatus(days, key, rooms)
    const past = key < today
    const label = key === start ? '入住' : key === end ? '离店' : ''
    const style = ['cell']
    if (past) style.push('past')
    else if (label) style.push('picked')
    else if (start && end && key > start && key < end) style.push('between')
    else if (reason) style.push('unavailable')
    else if ((offset + n) % 7 === 0 || (offset + n) % 7 === 6) style.push('weekend')
    const onlyOut = reason === 'missing' && key > today && !nightStatus(days, dateKey(first + n - 1), rooms)
    const price = reason === 'sold_out' ? '满房' : reason === 'insufficient_stock' ? '余' + days[key].stock + '间'
      : onlyOut ? '仅离店' : reason ? '—' : yuan(days[key].price)
    const badge = !past && badges && typeof badges[key] === 'string' ? badges[key].trim() : ''
    if (badge) style.push('marked')
    cells.push({
      key, past, badge, styleName: style.join(' '),
      label: [key, badge, label, past ? '已过' : price].filter(Boolean).join(' '),
      number: key === today ? '今天' : String(n + 1),
      caption: label || (past ? '' : price)
    })
  }
  return { id: 'sb-month-' + month, title: year + '年' + number + '月', cells }
}

// 选择更早的日期视为重选入住日。无效操作保留原选择，交由界面提示。
export function pickDate(days, start, end, key, options = {}) {
  if (!start || end || key < start) {
    const reason = nightStatus(days, key, options.rooms)
    if (reason) return { start: key, end: '', ok: false, reason, date: key, total: 0, nights: 0 }
    return { start: key, end: '' }
  }
  return { start, end: key, ...quote(days, start, key, options) }
}

export function explain(result) {
  const date = shortDate(result.date)
  if (result.reason === 'invalid_rooms') return '预订间数需要填写大于零的整数。'
  if (result.reason === 'invalid_max_nights') return '最大连住晚数需要填写非负整数。'
  if (result.reason === 'insufficient_stock') return date + '当晚剩余房间不够，请减少间数或调整日期。'
  if (result.reason === 'max_nights') return '超过最大连住晚数，请选' + date + '或更早的日期离店。'
  if (result.reason === 'sold_out') return date + '已满房，当天可以离店，不能住这一晚。'
  if (result.reason === 'missing') return date + '还没有房态，请换个日期。'
  if (result.reason === 'invalid_day') return date + '房价或库存有误，请核实。'
  if (result.reason === 'invalid_range') return '至少住一晚，请选择入住日之后的日期。'
  return '请检查日期格式。'
}
