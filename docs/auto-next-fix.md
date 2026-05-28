# 自动切歌问题排查与修复记录

## 问题描述

歌曲播放完毕后不会自动切换到下一首。具体症状：

1. 歌曲播放到末尾后暂停，不会自动切歌
2. 点击播放按钮后 UI 显示播放状态，但实际没有声音
3. 拖动进度条到前面后，进度条自动跳回末尾，仍然无法播放

三种播放模式（列表循环、单曲循环、随机播放）均受影响。

## 根本原因

浏览器的 `<audio>` 元素在播放 FLAC 格式音频文件时，**在接近末尾处会卡住**：

- 音乐播放到距末尾约 0.3 秒处自动暂停
- 浏览器**不触发 `ended` 事件**
- `paused` 变为 `true`，但 `ended` 仍为 `false`
- 原有的 `@ended="onPlaybackEnded"` 处理器永远不会执行

这导致 `playNext()` 永远不会被调用，歌曲无法自动切换。

### 为什么之前能正常工作

之前的版本没有引入 AudioContext 解锁和复杂的自动播放阻止处理逻辑。播放逻辑简单直接：

```js
// 原始版本的 watcher — 简洁可靠
watch(() => songsStore.currentSong, (newSong) => {
  if (newSong && audioPlayer.value) {
    audioPlayer.value.load();
    setTimeout(() => {
      audioPlayer.value?.play().catch(() => {});
    }, 100);
  }
});

watch(() => songsStore.isPlaying, (playing) => {
  if (!audioPlayer.value) return;
  if (playing) {
    audioPlayer.value.play().catch(() => {});
  } else {
    audioPlayer.value.pause();
  }
});
```

后续添加的 AudioContext 解锁逻辑和 `isPlaying` watcher 中的自动播放阻止处理（toast 提示 + 用户交互恢复）反而干扰了正常播放流程。

## 修复方案

### 1. 恢复原始播放逻辑

移除所有 AudioContext 解锁代码和复杂的自动播放阻止处理，恢复为简洁的 watcher 模式：

- `currentSong` watcher：`load()` + 100ms 延迟 + `play()`
- `isPlaying` watcher：直接 `play()` 或 `pause()`，catch 静默处理
- 移除 `useToast` 依赖（仅播放器部分）

### 2. 添加卡死检测看门狗（Watchdog）

由于浏览器不触发 `ended` 事件是根本问题，新增一个定时检测机制：

```js
// 每 500ms 检测音频是否卡在末尾
let lastWatchdogTime = -1;
let stuckCount = 0;
stuckWatchdogId = setInterval(() => {
  const audio = audioPlayer.value;
  if (!audio || endedHandled) return;
  if (audio.duration > 0 && audio.currentTime >= audio.duration - 1 && !audio.ended) {
    if (audio.paused) {
      // 情况 A：音频已暂停但 ended 未触发
      onPlaybackEnded();
    } else if (audio.currentTime === lastWatchdogTime) {
      // 情况 B：音频显示"播放中"但进度停滞（缓冲卡死）
      stuckCount++;
      if (stuckCount >= 4) onPlaybackEnded(); // 2 秒无进展
    } else {
      stuckCount = 0;
    }
    lastWatchdogTime = audio.currentTime;
  }
}, 500);
```

检测两种卡死场景：
- **暂停卡死**：`paused=true` 但 `ended=false`（浏览器暂停但不触发 ended）
- **缓冲卡死**：`paused=false` 但 `currentTime` 停滞 2 秒以上（缓冲区耗尽）

### 3. 防重复触发机制

添加 `endedHandled` 标志位，防止 watchdog 和 `@ended` 事件重复触发 `onPlaybackEnded()`：

```js
let endedHandled = false;

const onPlaybackEnded = () => {
  if (endedHandled) return;
  endedHandled = true;
  // ... 处理切歌逻辑
};

// 切歌时重置
watch(() => songsStore.currentSong, () => {
  endedHandled = false;
  // ...
});
```

### 4. 单曲循环模式适配

单曲循环模式下，`onPlaybackEnded` 将 `currentTime` 重置为 0 并重新播放，同时重启看门狗：

```js
if (songsStore.playMode === 'loop') {
  audioPlayer.value.currentTime = 0;
  audioPlayer.value.play().catch(() => {});
  endedHandled = false;
  // 重启 watchdog ...
}
```

## 测试结果

通过 MCP Chrome DevTools 自动化测试，三种模式均验证通过：

| 模式 | 测试方法 | 结果 |
|------|----------|------|
| 列表循环 | 快进到末尾，检测 src 变化 | 自动切换到下一首，`isPlaying: true` |
| 单曲循环 | 快进到末尾，检测 currentTime 归零 | 同一首歌重新播放，`isPlaying: true` |
| 随机播放 | 快进到末尾，检测 src 变化 | 随机切换到新歌，`isPlaying: true` |

## 修改文件

- `frontend/src/components/AudioControlsComponent.vue`
  - 移除 AudioContext 解锁逻辑（`audioUnlocked`、`unlockCtx`、`unlockAudio()`）
  - 移除 `useToast` 导入和自动播放阻止处理
  - 恢复简洁的 `currentSong` / `isPlaying` watcher
  - 新增 watchdog 定时器检测卡死播放
  - 新增 `endedHandled` 防重复触发机制
  - 保留所有 UI 增强功能（睡眠定时、进度条拖拽、无障碍标签、封面提取）
