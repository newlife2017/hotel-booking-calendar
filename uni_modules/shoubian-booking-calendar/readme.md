# 酒店订房日历

适用于 uni-app Vue 3 的微信小程序组件。选一个房型、订一间房，按每晚的价格计算房费。跨月和跨年可以连续选择，满房日可以离店，不能住过当晚。

例如，12 月 30 日房价 199.90 元，31 日房价 265.59 元，元旦当天满房。12 月 30 日入住、1 月 1 日离店可以住两晚，合计 465.49 元。延长到 1 月 2 日离店就会碰上满房夜。

[试选入住和离店日期](https://www.shoubianjiudian.com/tool/booking-calendar/) · [示例工程](https://gitee.com/wenchinaa/hotel-booking-calendar)

## 安装和试用

将整个 `shoubian-booking-calendar` 文件夹放入项目的 `uni_modules` 目录。默认开启 easycom 时可直接在页面使用。示例中的日期和房态都是模拟数据，不需要服务器。

```vue
<template>
  <shoubian-booking-calendar
    v-model="stay"
    :days="days"
    today="2026-12-30"
    @change="showBill"
    @reject="showProblem"
  />
</template>

<script setup>
import { ref } from 'vue'

const stay = ref({ start: '', end: '' })
const days = {
  '2026-12-30': { price: 19990, stock: 3 },
  '2026-12-31': { price: 26559, stock: 1 },
  '2027-01-01': { price: 36500, stock: 0 },
  '2027-01-02': { price: 28800, stock: 2 }
}

function showBill({ start, end, nights, total }) {
  console.log(start, end, nights, total)
}

function showProblem({ date, reason }) {
  console.log(date, reason)
}
</script>
```

## 参数与事件

| 名称 | 用途 |
| --- | --- |
| `days` | 必填。日期为键，每晚包含非负整数 `price`（单位分）和 `stock`（剩余间数）。 |
| `today` | 最早入住日期，格式为 `YYYY-MM-DD`。默认取设备本地日期。实际项目建议传酒店当地日期。 |
| `v-model` | `{ start, end }`。未选用空字符串。只选择入住日时，`end` 为空。 |
| `change` | 用户完成有效选期时触发，包含 `start`、`end` 和下文所列的报价结果。 |
| `reject` | 用户点到不能入住的日期或不能连住的区间时触发，返回尝试选择的日期与失败结果，原选择保持不变。 |

点“重选日期”可清空选择。选离店日时点击更早的可住日期，可以改选入住日。没有给出数据的夜晚不可预订，若前一晚可住，这一天仍可用作离店日。房价合计仅包含住宿夜。

## 只使用计价函数

```js
import { quote } from '@/uni_modules/shoubian-booking-calendar/lib/stay.js'

const result = quote(days, '2026-12-30', '2027-01-01')
// { ok: true, nights: 2, total: 46549, reason: '', date: '' }
```

`quote(days, start, end)` 检查从入住日起到离店日前一晚的每条数据。成功时 `total` 为总房费（分）。失败时 `total` 为零，`date` 指向最先发现问题的住宿夜，日期本身无效时为空。日期范围有效时 `nights` 为请求晚数，否则为零。

| reason | 含义 |
| --- | --- |
| `invalid_date` | 日期格式错误或日期不存在 |
| `invalid_range` | 离店日期不晚于入住日期 |
| `missing` | 缺少房态 |
| `sold_out` | 这一晚已经满房 |
| `invalid_day` | 房价、库存或合计金额超出非负安全整数范围，或数据格式错误 |

该函数只处理提供的日期和每晚数据，不检查系统时间。组件不锁房，不处理钟点房、凌晨房、优惠券和多间预订。实际下单时需由服务端再次确认价格与可售库存。

## 许可

手边酒店，MIT。详见随组件提供的 LICENSE。
