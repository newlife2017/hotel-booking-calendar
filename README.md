# 酒店订房日历 · uni-app / Vue 3

元旦当晚满房，客人能不能订 12 月 31 日这一晚？能。如果干脆禁用元旦那一格，客人连退房的日子都选不了。

[在线试选日期和调房量](https://www.shoubianjiudian.com/tool/booking-calendar/) · [组件参数和用法](uni_modules/shoubian-booking-calendar/readme.md) · [测试用例](tests/stay.test.mjs)

把入住和离店分开判断，日历就好写多了。订一间普通客房，从入住日往后查，查到离店的前一晚。某晚余量为零就提示满房，某晚缺数据就提示待查。房价都用分。

## 跑一下

用 HBuilderX 导入本目录，打开 `pages/index/index.vue`，运行到浏览器。示例从今天开始模拟 90 天的房价，选中明天起的两晚。试着多住一晚，再把离店日改回来。运行到微信开发者工具时按自己的项目填写 AppID。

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

网页预览和示例工程共用选期计价逻辑。网页里调库存和分享算例的按钮是给演示用的。实际订单交给服务端核对房价与库存，前端选好日期不会锁房。

手边酒店 · [MIT 许可](LICENSE)
