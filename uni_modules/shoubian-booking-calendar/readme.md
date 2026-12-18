# 酒店订房日历

![入住、满房日退房与跨晚拦截](preview.png)

这是一个 uni-app Vue 3 订房日历组件。选择同一房型的一间或多间房，逐晚核对余量和房费。跨月和跨年可以连续选择，满房日可以离店，不能住过当晚。

例如，12 月 30 日房价 199.90 元，31 日房价 265.59 元，元旦当天满房。12 月 30 日入住、1 月 1 日离店可以住两晚，合计 465.49 元。延长到 1 月 2 日离店就会碰上满房夜。

[试选入住和离店日期](https://www.shoubianjiudian.com/tool/booking-calendar/)

H5 示例已在 Chrome、Safari 的 375 像素宽度下验证。微信小程序已编译，尚未做手机端验收。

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
| `rooms` | 预订间数，默认 1，传正整数。日期格显示的是每间每晚的价格，合计金额包含所有房间。 |
| `maxNights` | 最大连住晚数，默认 0 表示不限。传正整数时，恰好住满上限仍可选择。 |
| `badges` | 日期与角标文字的对应表，例如 `{ '2027-01-01': '元旦' }`。建议每条不超过四个字。角标不参与定价或库存校验。 |
| `primaryColor` / `rangeColor` | 主色和选中区间底色，默认 `#096855` 和 `#e5f4eb`。建议主色深、区间底色浅。 |
| `scrollable` | 默认关闭，按月翻页。开启后可上下滚动查看多个月份。 |
| `popup` | 默认关闭，在页面内显示。开启后从底部展示，配合 `v-model:visible` 控制显隐。 |
| `v-model:visible` | 布尔值，默认 `false`。选好完整日期、点遮罩或点“关闭”时会收到 `update:visible`，值为 `false`。关闭时保留当前选期，包括只选了入住日的情况。 |
| `change` | 用户完成有效选期时触发，包含 `start`、`end` 和下文所列的报价结果。 |
| `reject` | 用户点到不能入住的日期或不能连住的区间时触发，返回尝试选择的日期与失败结果，原选择保持不变。 |

点“重选日期”可清空选择。选离店日时点击更早的可住日期，可以改选入住日。没有给出数据的夜晚不可预订，若前一晚可住，这一天仍可用作离店日。房价合计仅包含住宿夜。

## 试试订两间房

保留上面的 `days` 和 `stay`，在脚本中声明 `const open = ref(false)`，然后将模板中的日历换成下面两项。

```vue
<button @tap="open = true">选择日期</button>
<shoubian-booking-calendar
  v-model="stay" v-model:visible="open" popup scrollable
  :days="days" today="2026-12-30" :rooms="2" :max-nights="3"
  :badges="{ '2026-12-31': '仅剩1间', '2027-01-01': '元旦' }"
  primary-color="#335479" range-color="#e1edf9"
  @change="showBill" @reject="showProblem"
/>
```

12 月 30 日还有三间，31 日只剩一间。订两间房，30 日入住、31 日离店只用到 30 日那晚，合计 399.80 元。延长到元旦离店会收到 `insufficient_stock`，问题出在 31 日晚上。只想在页面内连续看几个月，去掉 `popup` 和 `v-model:visible` 即可。

## 只使用计价函数

```js
import { quote } from '@/uni_modules/shoubian-booking-calendar/lib/stay.js'

const result = quote(days, '2026-12-30', '2027-01-01')
// { ok: true, nights: 2, total: 46549, reason: '', date: '' }

const twoRooms = quote(days, '2026-12-30', '2027-01-01', { rooms: 2, maxNights: 3 })
// { ok: false, nights: 2, total: 0, reason: 'insufficient_stock', date: '2026-12-31' }
```

`quote(days, start, end)` 默认按一间房、无晚数上限计算。可选的第四个参数为 `{ rooms, maxNights }`。先检查日期和晚数限制，再从入住日起逐晚比较余量，算到离店前一晚。成功时 `total` 为总房费（分）。失败时 `total` 为零，`date` 指向最先发现问题的住宿夜，日期本身无效时为空。日期范围有效时 `nights` 为请求晚数，否则为零。

| reason | 含义 |
| --- | --- |
| `invalid_date` | 日期格式错误或日期不存在 |
| `invalid_range` | 离店日期不晚于入住日期 |
| `invalid_rooms` | 预订间数不是正的安全整数 |
| `invalid_max_nights` | 最大连住晚数不是非负安全整数 |
| `max_nights` | 超出晚数上限，`date` 表示按晚数上限计算的离店日，尚未检查库存 |
| `insufficient_stock` | 当晚有房，剩余间数小于要订的间数 |
| `missing` | 缺少房态 |
| `sold_out` | 这一晚已经满房 |
| `invalid_day` | 房价、库存或合计金额超出非负安全整数范围，或数据格式错误 |

该函数只处理提供的日期和每晚数据，不检查系统时间。组件不锁房，不处理钟点房、凌晨房、优惠券和跨房型组合预订。实际下单时需由服务端再次确认价格与可售库存。

## 许可

手边酒店，MIT。详见随组件提供的 LICENSE。
