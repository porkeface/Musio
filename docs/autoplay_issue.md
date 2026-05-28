# 自动播放问题记录

## 问题描述

访问 `http://localhost:8080/play?song=xxx` 时，歌曲无法自动播放。

播放器 UI 显示播放状态（暂停按钮），但实际没有声音。

## 根本原因

浏览器的自动播放策略（Autoplay Policy）阻止了 `audio.play()` 调用。

- 桌面浏览器：输入 URL 访问页面 **不算用户交互**，浏览器阻止自动播放
- Android NFC 扫码：**算用户交互**，应该能自动播放
- 移动端浏览器：通常比桌面端更严格

## 当前处理

- `play()` 被阻止时，显示 toast「点击任意处开始播放」
- 用户点击页面任意位置后自动恢复播放
- `isSongLoading` 标志位防止 `currentSong` 和 `isPlaying` watcher 的竞争条件

## 可能的改进方向

1. **静默音频解锁**：在用户第一次与页面交互时播放一段静默音频，解锁 AudioContext，后续 `play()` 调用不再被阻止
2. **Web Audio API**：使用 `AudioContext` 替代 `<audio>` 元素，某些场景下 autoplay 限制更宽松
3. **PWA 模式**：将应用安装为 PWA，PWA 内的 autoplay 限制可能更宽松
4. **检测 NFC 来源**：通过 referrer 或特定参数识别 NFC 扫码来源，针对性处理

## 相关文件

- `frontend/src/components/AudioControlsComponent.vue` — `tryPlay()` 函数
- `frontend/src/App.vue` — `route.query.song` watch
- `frontend/src/store/songs.ts` — `setCurrentSong()` 中的 `replaceState`
