# 文件上传问题修复记录

## 问题描述

安卓端 Edge、Google 浏览器无法上传音频文件，微信可以选择的文件但上传失败，显示：
- `WeixinJSBridge exec time 2/3`
- `Error: HTTP 500: Internal Server Error`

iPad Edge 同样选择文件后上传失败。

## 问题原因

### 1. SQLite 数据库锁定 (database is locked)
- **原因**：SQLite 默认配置不支持并发写入，多个上传请求同时访问数据库时会产生锁冲突
- **错误码**：`SQLITE_BUSY`
- **影响**：导致 HTTP 500 内部服务器错误

### 2. 文件类型验证过于严格
- **原因**：后端仅基于 MIME 类型验证文件类型，某些浏览器（如微信、Edge）可能发送不正确的 MIME 类型
- **影响**：部分浏览器上传的 flac、mp3 文件被拒绝

## 解决过程

### 修复 1：启用 SQLite WAL 模式

**文件**：`server/src/models/musio.ts`

```typescript
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, '../../database/musio.db');
const musio = new Database(dbPath, { 
  verbose: console.log,
  timeout: 10000, // 等待锁释放的超时时间（毫秒）
});

// 启用 WAL 模式以改善并发性能
musio.pragma('journal_mode = WAL');
musio.pragma('busy_timeout = 10000');

export default musio;
```

**说明**：
- `journal_mode = WAL`：启用 Write-Ahead Logging，允许并发读写
- `busy_timeout = 10000`：等待锁释放的超时时间设为 10 秒

### 修复 2：改进文件类型验证

**文件**：`server/src/routes/musicRoutes.ts`

```typescript
const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  // 允许的音频扩展名
  const allowedExtensions = [".mp3", ".mp4", ".wav", ".ogg", ".flac", ".aac", ".webm", ".m4a", ".wma", ".aiff"];
  
  // 获取文件扩展名（统一转为小写）
  const ext = path.extname(file.originalname).toLowerCase();
  
  // 允许的音频 MIME 类型（作为备用验证）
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

**说明**：
- 优先使用文件扩展名验证（更可靠）
- 扩展名和 MIME 类型双重验证
- 添加更多支持的格式：wma, aiff

### 修复 3：增强错误日志

**文件**：`server/src/controllers/musicController.ts`

在 catch 块中添加详细的错误日志，便于后续排查问题。

## 本次修复新增/变更的包

**无** - 本次修复未安装任何新包，仅修改了现有代码。

所有使用的依赖原本就已存在于项目中：
- `better-sqlite3` - SQLite 数据库（已有）
- `express` - Web 框架（已有）
- `multer` - 文件上传（已有）
- `cors` - 跨域（已有）

## 测试结果

修复后，以下环境均可正常上传：
- ✅ 安卓 Edge 浏览器
- ✅ 安卓 Google Chrome
- ✅ iPad Edge
- ✅ 微信内置浏览器

上传文件包括：flac、mp3 格式，单个文件最大 94MB。