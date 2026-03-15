# 文件上传问题修复记录

## 问题概述

安卓端 Edge、Google 浏览器无法上传音频文件，微信可以选择的文件但上传失败。

## 测试环境

| 环境 | 状态 |
|------|------|
| 安卓微信 | ✅ 正常 |
| 安卓 Edge/Chrome | ❌ 选择文件后无反应 |
| iPad 微信/浏览器 | ✅ 正常 |
| 电脑浏览器 | ✅ 正常 |

---

## 问题 1：SQLite 数据库锁定 (HTTP 500 错误)

### 问题原因

SQLite 默认配置不支持并发写入，多个上传请求同时访问数据库时会产生锁冲突。

### 错误信息

- `SQLITE_BUSY` - database is locked
- HTTP 500: Internal Server Error

### 解决方案

**文件**：`server/src/models/musio.ts`

```typescript
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, '../../database/musio.db');
const musio = new Database(dbPath, { 
  verbose: console.log,
  timeout: 10000,
});

// 启用 WAL 模式以改善并发性能
musio.pragma('journal_mode = WAL');
musio.pragma('busy_timeout = 10000');

export default musio;
```

**说明**：
- `journal_mode = WAL`：启用 Write-Ahead Logging，允许并发读写
- `busy_timeout = 10000`：等待锁释放的超时时间设为 10 秒

---

## 问题 2：文件类型验证过于严格

### 问题原因

后端仅基于 MIME 类型验证文件类型，某些浏览器（如微信、Edge）可能发送不正确的 MIME 类型。

### 解决方案

**文件**：`server/src/routes/musicRoutes.ts`

```typescript
const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const allowedExtensions = [".mp3", ".mp4", ".wav", ".ogg", ".flac", ".aac", ".webm", ".m4a", ".wma", ".aiff"];
  const ext = path.extname(file.originalname).toLowerCase();
  
  const allowedMimes = [
    "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg",
    "audio/flac", "audio/aac", "audio/webm", "audio/m4a",
    "audio/x-wav", "audio/x-flac", "audio/wma", "audio/x-aiff",
    "application/octet-stream",
  ];

  // 主要基于扩展名验证（更可靠）
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
    return;
  }

  // 如果扩展名不在列表中，检查 MIME 类型
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
    return;
  }

  cb(new Error(`不支持的文件类型: ${ext} (MIME: ${file.mimetype})`));
};
```

---

## 问题 3：安卓浏览器选择文件后无反应

### 问题描述

- **安卓微信**：可以上传 ✅
- **安卓浏览器（Edge/Chrome）**：选择文件后无反应 ❌
- **iPad 微信/浏览器**：正常 ✅

### 问题分析

通过手机 USB 调试发现：
1. 点击上传区域能弹出文件选择器 ✅
2. 选择文件后 `handleFileSelect` 被调用了两次：
   - 第一次：`files.length = 1`（有文件）
   - 第二次：`files.length = 0`（文件丢失）

### 根因

1. **事件重复绑定**：同时使用了 Vue 的 `@change` 和原生 `addEventListener`，导致事件处理函数被执行两次
2. **立即清空 input value**：选择文件后立即执行 `fileInputRef.value.value = ""`，导致第二次 change 事件触发时 files 变成 0
3. **前端 MIME 类型验证失败**：使用 `file.type.startsWith("audio/")` 验证，但安卓浏览器从文件管理器选择文件时 `file.type` 为空

### 解决方案

**文件**：`frontend/src/pages/Admin.vue`

#### 1. 使用 `<button>` 元素触发文件选择

```vue
<button
    type="button"
    class="drop-zone-btn"
    @click="triggerFileInput"
>
    <div class="drop-zone">...</div>
</button>
<input type="file" id="file-input" multiple ref="fileInputRef" style="display: none" />
```

#### 2. 使用原生事件监听器（移除 Vue 的 @change）

```typescript
import { ref, computed, onMounted, nextTick } from "vue";

onMounted(() => {
    nextTick(() => {
        if (fileInputRef.value) {
            fileInputRef.value.addEventListener("change", handleFileSelect);
        }
    });
});
```

#### 3. 延迟清空 input value

```typescript
const handleFileSelect = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
        processFiles(target.files);
    }
    // 延迟清空 input value，避免连续选择同一文件时 change 事件不触发
    setTimeout(() => {
        if (fileInputRef.value) fileInputRef.value.value = "";
    }, 100);
};
```

#### 4. 前端改为基于扩展名验证

```typescript
const validateFile = (file: File): { valid: boolean; error?: string } => {
    const allowedExtensions = [".mp3", ".mp4", ".wav", ".ogg", ".flac", ".aac", ".webm", ".m4a", ".wma", ".aiff"];
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
    
    const allowedMimes = [
        "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg",
        "audio/flac", "audio/aac", "audio/webm", "audio/m4a",
        "audio/x-wav", "audio/x-flac", "audio/wma", "audio/x-aiff",
        "application/octet-stream",
    ];

    // 主要基于扩展名验证
    if (allowedExtensions.includes(ext)) {
        const maxSize = 100 * 1024 * 1024;
        if (file.size > maxSize) {
            return { valid: false, error: `文件大小超过 100MB 限制` };
        }
        return { valid: true };
    }

    // 备用 MIME 类型验证
    if (file.type && allowedMimes.includes(file.type)) {
        const maxSize = 100 * 1024 * 1024;
        if (file.size > maxSize) {
            return { valid: false, error: `文件大小超过 100MB 限制` };
        }
        return { valid: true };
    }

    return { valid: false, error: `不支持的音频文件格式` };
};
```

---

## 最终测试结果

| 环境 | 状态 |
|------|------|
| 安卓微信 | ✅ 正常 |
| 安卓 Edge/Chrome | ✅ 正常 |
| iPad 微信/浏览器 | ✅ 正常 |
| 电脑浏览器 | ✅ 正常 |

---

## 本次修复涉及的文件

| 文件 | 修改内容 |
|------|----------|
| `server/src/models/musio.ts` | 启用 SQLite WAL 模式 |
| `server/src/routes/musicRoutes.ts` | 改进文件类型验证（基于扩展名） |
| `server/src/controllers/musicController.ts` | 增强错误日志 |
| `frontend/src/pages/Admin.vue` | 使用原生事件监听器、延迟清空 input、前端基于扩展名验证 |

---

## 经验总结

1. **移动端文件上传问题**通常由浏览器兼容性问题引起
2. **优先使用文件扩展名验证**而非 MIME 类型，因为浏览器可能无法正确识别文件 MIME
3. **原生事件监听器**比 Vue 事件绑定在移动端更可靠
4. **延迟清空 input value**可以避免 change 事件被意外触发两次
5. **USB 调试**是排查移动端问题的最有效方式