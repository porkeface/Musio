# NFC 音乐碰一碰 — 可行性分析与实现方案

> 调研日期：2026-05-28
> 目标：将歌曲信息写入 NFC 卡片，手机碰一碰即可播放音乐

---

## 核心原理

NFC 卡片存储一个 URL，手机碰一下自动打开浏览器播放歌曲。

```
NFC 卡片内容: https://域名/play?song=fingerprint
手机碰一碰 → 浏览器打开 → 自动播放
```

读取端零代码 — 任何 NFC 手机都能读取 URL，不需要 Web NFC API。

---

## 平台兼容性

| 平台 | 读取 NFC URL | 体验 |
|------|-------------|------|
| **Android** | 原生支持，碰了自动打开浏览器 | 极好 |
| **iOS 13+** | 原生支持，底部弹通知需点一下确认 | 良好 |
| **桌面浏览器** | 无 NFC 硬件 | 不适用 |

### Web NFC API 浏览器支持（用于写入）

| 浏览器 | 支持状态 |
|--------|---------|
| Chrome for Android (89+) | 支持 |
| Edge for Android | 支持 |
| Safari / iOS | 不支持（Apple 反对） |
| Firefox | 不支持（Mozilla 认为有害） |
| Chrome Desktop | 不适用（无 NFC 硬件） |

---

## 写入 NFC 卡片方案

| 方式 | 平台 | 说明 |
|------|------|------|
| **Web NFC API** | 仅 Android Chrome | 可在网页内直接写入，体验最好 |
| **NFC Tools App** | Android / iOS | 第三方 App（如 NFC Tools、NFC TagWriter），手动写入 |
| **二维码降级** | 所有平台 | 无 NFC 时扫码也能打开链接 |

---

## NDEF 记录格式

推荐使用标准 URI 记录（TNF=0x01, Type="U"）：

```
Record type: URI
Prefix code: 0x04 (https://)
URI: 域名/play?song={fingerprint}
```

前缀压缩可节省空间：
- `0x02` = `https://www.`
- `0x04` = `https://`
- `0x00` = 无前缀（完整 URL）

可选附加 Text 记录用于展示：
```
Record 1: URI → https://域名/play?song=abc123
Record 2: Text → "在 Musio 中收听 歌曲名"
```

---

## NFC 卡片硬件

| 型号 | 容量 | 可用 URL 长度 | 价格 |
|------|------|-------------|------|
| NTAG213 | 144 字节 | ~132 字符 | 0.3-1 元/张 |
| NTAG215 | 504 字节 | ~487 字符 | 1-3 元/张 |
| NTAG216 | 888 字节 | ~850 字符 | 2-5 元/张 |

- 淘宝/拼多多大量供应，可定制印刷图案
- 确保标签是可写且未锁定的
- NTAG213 足够存短 URL，NTAG215 更充裕

---

## Android 与 iOS 处理 NFC URL 的差异

### Android
- 解析 NDEF 消息中的 URI
- 触发 `ACTION_NDEF_DISCOVERED` 或 `ACTION_VIEW` Intent
- 自动打开默认浏览器（或匹配的 App Links 应用）
- 无需用户确认，碰了就打开

### iOS (iPhone 7+, iOS 13+)
- 支持后台 NFC 标签读取（屏幕需亮起）
- 底部显示系统通知横幅
- **用户必须点击横幅才能打开 URL**（隐私/安全限制）
- 如果 URL 是注册的 Universal Link，可直接路由到原生应用

关键区别：Android 更宽松（可自动打开），iOS 始终需要用户确认。

---

## 现有 NFC 音乐分享案例

### Spotify NFC 标签
- 用户用 NFC Tools 等 App 将 Spotify URL 写入 NFC 标签
- URL 格式：`https://open.spotify.com/track/{track_id}`
- 碰一碰后自动打开 Spotify 播放
- Etsy 上有大量卖家销售预编程的 Spotify NFC 卡片/贴纸

### 商业产品
- **NFC Tagify, TapTAG** — 专营 NFC 音乐分享产品
- **艺术家周边** — 音乐人销售 NFC 卡片链接到新歌
- **DIY** — 用户用空白 NTAG 标签 + NFC Tools 自行编程

---

## Musio 实现方案

### 架构设计

```
┌─────────────┐     NFC/QR      ┌─────────────┐     API      ┌─────────────┐
│  发送端设备   │ ──────────────→ │  接收端设备   │ ──────────→ │   Musio 后端  │
│  写入 NFC 卡片│                 │  打开 URL     │             │  返回歌曲数据  │
└─────────────┘                 └─────────────┘             └─────────────┘
```

### 需要改动的部分

#### 1. 前端路由 — 接收端自动播放

新增路由 `/play?song={fingerprint}`：
- 解析 URL 参数中的 `song` fingerprint
- 调用 API 获取歌曲信息
- 自动开始播放
- 可选：显示一个"正在播放来自 NFC 的歌曲"动画

#### 2. NFC 写入组件

新增组件 `NFCWriter.vue`：
- 检测 Web NFC API 可用性
- Android Chrome：显示"写入 NFC"按钮，直接写入
- 不可用时：显示二维码作为降级方案
- 写入成功后显示确认动画

#### 3. 分享功能扩展

每首歌的分享菜单新增选项：
- **写入 NFC 卡片** — Android Chrome 直接写入
- **显示二维码** — 所有平台可用
- **复制链接** — 原有功能

#### 4. 后端 — 歌曲信息 API

新增或复用现有 API：
- `GET /api/music/by-fingerprint/:fp` — 根据 fingerprint 返回歌曲信息
- 返回歌曲标题、艺术家、音频 URL 等

### Web NFC API 代码示例

```typescript
async function writeSongToNfc(songId: string) {
  if (!('NDEFReader' in window)) {
    // 降级：显示二维码
    showQRFallback(songId)
    return
  }

  const ndef = new NDEFReader()
  try {
    await ndef.write({
      records: [{
        recordType: 'url',
        data: `${window.location.origin}/play?song=${songId}`
      }]
    })
    // 写入成功
    showSuccess('NFC 卡片写入成功！')
  } catch (error) {
    if (error.name === 'NotAllowedError') {
      showError('请将手机靠近 NFC 卡片')
    } else {
      showError('写入失败，请重试')
    }
  }
}
```

### 二维码降级方案

```typescript
import QRCode from 'qrcode'

function generateSongQR(songId: string): string {
  const url = `${window.location.origin}/play?song=${songId}`
  return QRCode.toDataURL(url, { width: 256, margin: 2 })
}
```

---

## 局限性

- **iOS Web NFC 不可用** — 只能用二维码或第三方 App 写入
- **iOS 碰一碰需确认** — 不能全自动打开，需用户点通知
- **需要 HTTPS** — 生产环境没问题，本地开发需注意
- **NFC 卡片需亮屏** — 手机息屏状态无法读取
- **金属手机壳可能屏蔽 NFC 信号**
- **部分低端 Android 手机无 NFC 硬件**

---

## 结论

**可行性：高。**

- 读取端零门槛，任何 NFC 手机都能读取 URL
- 写入端 Android Chrome 可全网页实现
- iOS 用二维码降级，体验稍差但可用
- 核心改动量不大：1 个新路由 + 1 个 NFC 写入组件 + 分享菜单扩展
- NFC 卡片成本极低（0.3-3 元/张），可定制印刷
