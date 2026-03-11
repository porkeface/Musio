<template>
  <div class="sparkle-container">
    <span
      v-for="sparkle in sparkles"
      :key="sparkle.id"
      class="sparkle"
      :style="sparkle.style"
    ></span>
  </div>
</template>

<script>
export default {
  name: 'Glimmer',
  props: {
    count: {
      type: Number,
      default: 50, // 初始微光点数量
    },
    color: {
      type: String,
      default: 'rgba(255, 255, 255, 0.9)', // 默认白色微光
    },
    size: {
      type: Number,
      default: 5, // 微光点大小（像素）
    },
    minSpeed: {
      type: Number,
      default: 3, // 最小动画时长（秒）
    },
    maxSpeed: {
      type: Number,
      default: 8, // 最大动画时长（秒）
    },
    glow: {
      type: Boolean,
      default: true, // 是否启用发光效果
    },
  },
  data() {
    return {
      sparkles: [],
    };
  },
  mounted() {
    this.generateSparkles(this.count);
    // 每秒添加新的微光点
    this.interval = setInterval(() => {
      this.generateSparkles(Math.floor(this.count / 5));
    }, 1000);
  },
  beforeUnmount() {
    // 清理定时器
    clearInterval(this.interval);
  },
  methods: {
    generateSparkles(count) {
      for (let i = 0; i < count; i++) {
        const style = {
          left: `${Math.random() * 100}vw`, // 随机水平位置
          animationDelay: `${Math.random() * 5}s`, // 随机延迟
          animationDuration: `${this.minSpeed + Math.random() * (this.maxSpeed - this.minSpeed)}s`, // 随机动画时长
          width: `${this.size}px`, // 动态大小
          height: `${this.size}px`, // 动态大小
          backgroundColor: this.color, // 动态颜色
          boxShadow: this.glow ? `0 0 ${this.size * 2}px ${this.color}` : 'none', // 动态发光
        };
        this.sparkles.push({
          id: Math.random().toString(36).substr(2, 9), // 唯一 ID
          style,
        });
      }
      // 限制微光点数量，防止内存泄漏
      if (this.sparkles.length > this.count * 2) {
        this.sparkles.splice(0, this.sparkles.length - this.count * 2);
      }
    },
  },
};
</script>

<style scoped>
.sparkle-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none; /* 防止微光点干扰交互 */
  overflow: hidden;
}

.sparkle {
  position: absolute;
  border-radius: 50%; /* 圆形微光 */
  animation: fall linear infinite; /* 动画名称 */
}

@keyframes fall {
  0% {
    transform: translateY(-10vh);
    opacity: 0.8;
  }
  100% {
    transform: translateY(100vh);
    opacity: 0; /* 淡出效果 */
  }
}
</style>
