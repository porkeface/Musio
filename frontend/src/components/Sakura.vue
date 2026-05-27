<template>
  <canvas id="sakura-canvas"></canvas>
</template>

<script>
export default {
  name: 'Sakura',
}
</script>

<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue';

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let width = 0;
let height = 0;
let petals: ReturnType<typeof createPetal>[] = [];
let rafId: number | null = null;
const petalCount = 50;

// 创建花瓣对象
function createPetal() {
  return {
    x: Math.random() * width, // 初始 X 坐标
    y: Math.random() * height, // 初始 Y 坐标
    r: Math.random() * 5 + 5, // 半径
    d: Math.random() * petalCount, // 飘落速度差异因子
    tilt: Math.floor(Math.random() * 5) - 5, // 初始倾斜角
    tiltAngleIncremental: Math.random() * 0.07 + 0.05, // 倾斜变化速度
    tiltAngle: 0, // 当前倾斜角度

    draw() {
      if (!ctx) return;
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,182,193,0.8)";
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2, true);
      ctx.fill();
    }
  };
}

// 初始化花瓣数组
function initPetals() {
  petals = Array.from({ length: petalCount }, createPetal);
}

// 绘制每一帧动画
function draw() {
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);

  petals.forEach((p, i) => {
    p.draw();

    // 垂直下落
    p.y += Math.cos(p.d) + 1 + p.r / 2;
    // 左右摇晃
    p.x += Math.sin(p.d);
    p.tiltAngle += p.tiltAngleIncremental;
    p.x += Math.sin(p.tiltAngle) * 2;

    // 如果超出边界，重置花瓣
    if (p.y > height || p.x > width || p.x < 0) {
      petals[i] = createPetal();
      petals[i].y = 0;
    }
  });

  rafId = requestAnimationFrame(draw);
}

// 调整画布大小
function resizeCanvas() {
  if (!canvas) return;
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}

// 挂载时初始化
onMounted(() => {
  canvas = document.getElementById("sakura-canvas") as HTMLCanvasElement;
  ctx = canvas?.getContext("2d") ?? null;
  resizeCanvas();
  initPetals();
  draw();
  window.addEventListener("resize", resizeCanvas);
});

// 卸载时清理
onBeforeUnmount(() => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  window.removeEventListener("resize", resizeCanvas);
});
</script>

<style scoped>
#sakura-canvas {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9999;
  pointer-events: none;
}
</style>
