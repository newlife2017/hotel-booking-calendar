# 酒店订房日历 · uni-app / Vue 3

![选一晚、满房那天退房、跨满房夜时的提示](docs/preview.png)

同一间房，19 日住一晚是 368 元，多住一晚合计 656 元。21 日晚上客满，选这天退房照样能订。改到 22 日退房，页面就会指出缺房的是 21 日晚上。[怎么试这三种情况](docs/README.md)

[在线试选日期和调房量](https://www.shoubianjiudian.com/tool/booking-calendar/) · [组件参数和用法](uni_modules/shoubian-booking-calendar/readme.md) · [测试用例](tests/stay.test.mjs)

把入住和离店分开判断，日历就好写多了。订一间普通客房，从入住日往后查，查到离店的前一晚。某晚余量为零就提示满房，某晚缺数据就提示待查。房价都用分。

## 跑一下

用 HBuilderX 导入本目录，打开 `pages/index/index.vue`，运行到浏览器。示例从今天开始模拟 90 天的房价，选中明天起的两晚。试着多住一晚，再把离店日改回来。运行到微信开发者工具时按自己的项目填写 AppID。

再点示例页底部的「试试订两间房」。这里换了一套配色，弹出连续几个月的日历。试着跨过「仅剩 1 间」的那一晚，或者多选到第 4 晚，看提示会不会说清哪天可以退房。

已有 uni-app Vue 3 项目，只需复制 `uni_modules/shoubian-booking-calendar`。默认开启 easycom 时可直接使用。

```vue
<template>
  <shoubian-booking-calendar v-model="stay" :days="days" today="2026-12-31" />
</template>

<script setup>
import { ref } from 'vue'
const stay = ref({ start: '2026-12-31', end: '2027-01-01' })
const days = {
  '2026-12-31': { price: 26800, stock: 1 },
  '2027-01-01': { price: 39800, stock: 0 },
  '2027-01-02': { price: 32800, stock: 2 }
}
</script>
```

这里把第一天固定在 12 月 31 日，便于复现跨年选期。接自己的数据时，按酒店当地日期设置 `today`。

## 只想看看怎么算

[计价函数](uni_modules/shoubian-booking-calendar/lib/stay.js)可以单独拿出来用。用 Node.js 22 在项目根目录执行 `node --test tests/*.test.mjs`，检查跨月、闰日、满房和缺数据等情况。

v1.1.0 可用 `rooms` 设间数、`maxNights` 限制连住天数、`badges` 标日期。默认仍选一间房，按月翻页。Chrome、Safari 的 H5 已在 375 像素宽度下试过。微信小程序已编译，尚未做手机端验收。

网页预览和示例工程共用选期计价逻辑。网页里调库存和分享算例的按钮是给演示用的。实际订单交给服务端核对房价与库存，前端选好日期不会锁房。

手边酒店 · [MIT 许可](LICENSE)
