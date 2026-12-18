# 给订房日历加一道回归测试，整段报价应该等于任意两段之和

手边酒店的订房日历有个很方便的测试条件。只要每晚按各自单价计费、间数固定、日期都可订，把一段住宿从中间切开，前后两张报价相加，结果应该一分不差。

这比只写一个期望总价多检查了一件事。若有人把分割日期同时算进前后两段，两段的合计会多出一晚。房价不一样时，差额还可以帮忙定位是哪一晚。

## 用闰日附近的四晚做测试

在本仓库根目录新建 `split-quote.test.mjs`。这里直接调用 v1.1.0 的纯函数，不加载 Vue。房价单位是分，特意把四晚末两位设成不一样的数字。

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { quote } from './uni_modules/shoubian-booking-calendar/lib/stay.js'

const keys = ['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02']
const prices = [12301, 17603, 19907, 21109]
const days = Object.fromEntries(prices.map((price, i) =>
  [keys[i], { price, stock: 3 }]))

for (const rooms of [1, 2, 3]) {
  test('split ' + rooms, () => {
    const bill = (a, b) => {
      const result = quote(days, keys[a], keys[b], { rooms })
      assert.equal(result.ok, true, result.date + ' ' + result.reason)
      assert.equal(result.nights, b - a)
      return result.total
    }
    const total = bill(0, 4)
    assert.equal(total, 70920 * rooms)
    for (let i = 1; i < 4; i++) {
      assert.equal(bill(0, i) + bill(i, 4), total, keys[i])
    }
  })
}
```

用 Node.js 22 执行 `node --test split-quote.test.mjs`。每种间数都要切三次。先断言 `ok` 很重要，因为失败时返回的总额是零。假如整段和两段刚好全都失败，单比金额也能通过。

## 做一次有意的破坏

把 2 月 29 日的库存改成 2。此时一间和两间的用例仍应通过，三间的用例应该报告 `2028-02-29 insufficient_stock`。如果只看到价格不等，检查测试是否把失败吞成了一张零元账单。

还有个容易忽略的前提。将来若接入“连住四晚享折扣”，把订单拆成两笔就可能失去优惠。这条断言应留在逐晚基础价这层，套餐和促销各自写测试。
