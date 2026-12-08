<script setup lang="ts">
/**
 * 404 彩蛋: 随机显示 Windows 蓝屏 (80%) 或 Windows 11 新版黑屏 (20%).
 * 进度一点点涨到 100% 后回到首页
 */
import { onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { t } from "@/i18n";

const router = useRouter();
const black = Math.random() < 0.2;
const progress = ref(0);

const random = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
let timer = 0;
let stopped = false;
function step() {
  if (stopped) return;
  if (progress.value >= 100) {
    timer = window.setTimeout(home, random(1000, 4000));
    return;
  }
  timer = window.setTimeout(
    () => {
      progress.value = Math.min(100, progress.value + random(1, 3) * 10);
      step();
    },
    random(1500, 6000),
  );
}
step();

function home() {
  void router.replace("/");
}
onUnmounted(() => {
  stopped = true;
  window.clearTimeout(timer);
});
</script>

<template>
  <!-- Windows 11 黑屏: 没有哭脸和二维码, 文字全部居中; 标题和进度在屏幕中间, 终止代码两行小字在底部 -->
  <div v-if="black" class="screen black">
    <div class="main">
      <p class="headline">{{ t("notFound.black.title") }}</p>
      <p class="line">{{ t("notFound.complete", progress) }}</p>
    </div>
    <div class="info">
      <p>{{ t("notFound.stopCode") }}: NOT_FOUND_EXCEPTION (0x194)</p>
      <p>{{ t("notFound.black.failed") }}: <a href="/" @click.prevent="home">dstserverlist.sys</a></p>
    </div>
  </div>

  <!-- Windows 10 蓝屏 -->
  <div v-else class="screen blue">
    <div class="content">
      <p class="face">:(</p>
      <p class="line">{{ t("notFound.blue.p1") }}</p>
      <p class="line">{{ t("notFound.blue.p2") }}</p>
      <p class="line progress">{{ t("notFound.complete", progress) }}</p>
      <div class="detail">
        <img src="/www.svg" width="100" height="100" alt="" />
        <div class="info">
          <p class="access">
            {{ t("notFound.blue.access") }}
            <a href="/" @click.prevent="home">https://dstserverlist.top</a>
          </p>
          <p>{{ t("notFound.blue.call") }}:</p>
          <p>{{ t("notFound.stopCode") }}: NOT_FOUND_EXCEPTION</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.screen {
  position: fixed;
  z-index: 1000;
  inset: 0;
  overflow: auto;
  color: #fff;
  font-family: "Segoe UI", "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif;
}
.screen a {
  color: inherit;
  text-decoration: none;
  cursor: pointer;
}
p {
  margin: 0;
}
.content {
  max-width: 880px;
  padding: clamp(32px, 10vh, 120px) clamp(20px, 8vw, 140px);
}

.blue {
  background: #017be0;
}
.face {
  margin-bottom: 24px;
  font-size: clamp(80px, 12vw, 140px);
  line-height: 1;
}
.blue .line {
  font-size: clamp(18px, 2.2vw, 26px);
  line-height: 1.4;
}
.blue .progress {
  margin-top: 28px;
}
.detail {
  display: flex;
  gap: 16px;
  margin-top: 36px;
  font-size: 14px;
  line-height: 1.5;
}
.detail img {
  flex: none;
  background: #fff;
}
.access {
  margin-bottom: 16px;
}

.black {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 24px;
  background: #000;
  text-align: center;
}
.black .main {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.9em;
  padding-top: 6vh;
  font-size: clamp(18px, 2.2vw, 30px);
  font-weight: 300;
  line-height: 1.3;
}
.black .headline,
.black .line {
  font-size: 1em;
}
.black .info {
  padding-bottom: clamp(16px, 3.5vh, 40px);
  font-size: clamp(11px, 0.95vw, 14px);
  line-height: 1.6;
  opacity: 0.9;
}
</style>
