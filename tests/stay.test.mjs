import test from 'node:test'
import assert from 'node:assert/strict'
import { dateKey, dayNumber, quote } from '../uni_modules/shoubian-booking-calendar/lib/stay.js'
import { lastMonth, monthGrid, monthOf, pickDate, yuan } from '../uni_modules/shoubian-booking-calendar/lib/calendar.js'

const days = {
  '2026-12-30': { price: 19990, stock: 3 },
  '2026-12-31': { price: 26559, stock: 1 },
  '2027-01-01': { price: 36500, stock: 0 },
  '2027-01-02': { price: 28800, stock: 1 }
}

test('跨年两晚逐晚加总，离店当天满房不影响房费', () => {
  assert.deepEqual(quote(days, '2026-12-30', '2027-01-01'), {
    ok: true, nights: 2, total: 46549, reason: '', date: ''
  })
  assert.equal(yuan(46549), '¥465.49')
  assert.equal(yuan(5), '¥0.05')
  assert.equal(yuan(5900), '¥59')
})

test('入住日、中间一晚满房均拦截，首次出错不返回部分金额', () => {
  assert.equal(quote(days, '2027-01-01', '2027-01-02').reason, 'sold_out')
  assert.deepEqual(quote(days, '2026-12-31', '2027-01-02'), {
    ok: false, nights: 2, total: 0, reason: 'sold_out', date: '2027-01-01'
  })
})

test('缺失房态不能连住，离店当晚无房态不影响此前的住宿', () => {
  assert.equal(quote(days, '2027-01-02', '2027-01-03').ok, true)
  assert.deepEqual(quote(days, '2027-01-02', '2027-01-04'), {
    ok: false, nights: 2, total: 0, reason: 'missing', date: '2027-01-03'
  })
  assert.equal(quote({}, '2027-01-01', '2027-01-02').reason, 'missing')
})

test('严格校验日期、同日与倒序', () => {
  for (const key of ['2027-02-29', '2026-13-01', '2026-2-01', '2026-01-32', '', null]) {
    assert.equal(quote(days, key, '2027-01-02').reason, 'invalid_date')
  }
  for (const key of ['2026-12-31', '2026-12-30']) {
    assert.equal(quote(days, '2026-12-31', key).reason, 'invalid_range')
  }
})

test('闰日、跨月和夏令时不改变日历晚数', () => {
  assert.equal(dayNumber('2028-03-01') - dayNumber('2028-02-28'), 2)
  assert.equal(dateKey(dayNumber('2028-03-01') - 1), '2028-02-29')
  assert.equal(dayNumber('2027-03-15') - dayNumber('2027-03-13'), 2)
})

test('允许零房价，拒绝非整数分、负数库存、字符串与金额溢出', () => {
  const check = data => quote({ ...days, '2026-12-30': data }, '2026-12-30', '2027-01-01')
  assert.equal(check({ price: 0, stock: 1 }).total, 26559)
  for (const data of [
    { price: 30.5, stock: 1 }, { price: 30, stock: -1 }, { price: 30, stock: 1.5 },
    { price: '30', stock: 2 }, { price: -1, stock: 1 }, { price: 1, stock: '1' },
    { price: Number.MAX_SAFE_INTEGER, stock: 1 }, null
  ]) assert.equal(check(data).reason, 'invalid_day')
})

test('点击更早日期重选入住，满房不能选作入住，可以选作离店', () => {
  assert.deepEqual(pickDate(days, '2026-12-31', '', '2026-12-30'), { start: '2026-12-30', end: '' })
  assert.equal(pickDate(days, '', '', '2027-01-01').reason, 'sold_out')
  assert.equal(pickDate(days, '2026-12-30', '', '2027-01-01').ok, true)
  assert.equal(pickDate(days, '2026-12-31', '', '2027-01-02').reason, 'sold_out')
})

test('最后可住夜在月末时保留次月离店日，禁止多翻空月', () => {
  const data = { '2026-12-31': days['2026-12-31'] }
  const month = lastMonth(data, '2026-12-01')
  assert.equal(month, monthOf('2027-01-01'))
  const grid = monthGrid(month, data, '2026-12-01', '2026-12-31', '')
  assert.equal(grid.cells.length, 5 + 31)
  assert.equal(grid.cells[5].caption, '仅离店')
  assert.equal(grid.cells[6].caption, '—')
  assert.equal(lastMonth({}, '2026-12-01'), monthOf('2026-12-01'))
})

test('按周日开头排格，标出今天、过去日期和选定区间', () => {
  const grid = monthGrid(monthOf('2026-12-30'), days, '2026-12-30', '2026-12-30', '2027-01-01')
  assert.equal(grid.cells[2].key, '2026-12-01')
  assert.equal(grid.cells[2].past, true)
  assert.equal(grid.cells[31].caption, '入住')
  assert.equal(grid.cells[31].number, '今天')
  assert.match(grid.cells[32].styleName, /between/)
  assert.equal(grid.cells[32].caption, '¥265.59')
})

test('同一房型订两间逐晚比较余量，离店日即使剩一间也能退房', () => {
  const interval = {
    '2026-12-30': { price: 19990, stock: 2 },
    '2026-12-31': { price: 26559, stock: 4 },
    '2027-01-01': { price: 40000, stock: 1 }
  }
  assert.deepEqual(quote(interval, '2026-12-30', '2027-01-01', { rooms: 2 }), {
    ok: true, nights: 2, total: 93098, reason: '', date: ''
  })
  assert.deepEqual(quote(interval, '2026-12-30', '2027-01-02', { rooms: 2 }), {
    ok: false, nights: 3, total: 0, reason: 'insufficient_stock', date: '2027-01-01'
  })
  assert.equal(quote(days, '2027-01-01', '2027-01-02', { rooms: 2 }).reason, 'sold_out')
})

test('单间默认值保留三参数行为，最大晚数含上限，0 表示不限', () => {
  const a = '2026-12-30', b = '2027-01-01'
  const original = quote(days, a, b)
  assert.deepEqual(quote(days, a, b, { rooms: 1, maxNights: 0 }), original)
  assert.deepEqual(quote(days, a, b, { maxNights: 2 }), original)
  assert.deepEqual(quote(days, a, b, { maxNights: 1 }), {
    ok: false, nights: 2, total: 0, reason: 'max_nights', date: '2026-12-31'
  })
})

test('拒绝零间、非法晚数和多间房费溢出', () => {
  const check = options => quote(days, '2026-12-30', '2026-12-31', options)
  for (const rooms of [0, -1, 1.5, null, '2', Infinity]) assert.equal(check({ rooms }).reason, 'invalid_rooms')
  for (const maxNights of [-1, 1.1, null, '3', NaN]) assert.equal(check({ maxNights }).reason, 'invalid_max_nights')
  const overflow = { '2026-12-30': { price: Number.MAX_SAFE_INTEGER, stock: 2 } }
  assert.equal(quote(overflow, '2026-12-30', '2026-12-31', { rooms: 2 }).reason, 'invalid_day')
})

test('选期校验和网格提示一致，日期角标不改变房态', () => {
  const a = '2026-12-30', b = '2026-12-31', c = '2027-01-01'
  const options = { rooms: 2, badges: { [b]: '仅剩1间' } }
  const grid = monthGrid(monthOf(a), days, a, '', '', options)
  const cell = grid.cells.find(item => item.key === b)
  assert.equal(cell.badge, '仅剩1间')
  assert.equal(cell.caption, '余1间')
  assert.equal(pickDate(days, '', '', b, options).reason, 'insufficient_stock')
  assert.equal(pickDate(days, a, '', b, options).total, 39980)
  assert.equal(pickDate(days, a, '', c, options).reason, 'insufficient_stock')
  assert.equal(pickDate(days, a, '', c, { maxNights: 1 }).reason, 'max_nights')
})
