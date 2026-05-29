import musio from './musio';

/**
 * settings 表：持久化运行时配置
 * 启动时加载到 process.env，API 更新时同步写库 + 内存
 */
musio.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );
`);

console.log('✅ settings 数据表就绪！');

/** 管理的配置项白名单 */
export const MANAGED_KEYS = [
  'LLM_PROVIDER',
  'GEMINI_API_KEY',
  'OPENAI_API_KEY',
  'DEEPSEEK_API_KEY',
  'OLLAMA_BASE_URL',
  'MIMO_API_KEY',
  'MIMO_BASE_URL',
  'ADMIN_API_KEY',
] as const;

export type ManagedKey = (typeof MANAGED_KEYS)[number];

/** 获取单个配置项 */
export function getSetting(key: string): string | undefined {
  const row = musio.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

/** 设置单个配置项（upsert） */
export function setSetting(key: string, value: string): void {
  musio
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .run(key, value);
}

/** 删除单个配置项 */
export function deleteSetting(key: string): void {
  musio.prepare('DELETE FROM settings WHERE key = ?').run(key);
}

/** 获取所有配置项 */
export function getAllSettings(): Record<string, string> {
  const rows = musio.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}

/**
 * 启动时将 DB 中的配置加载到 process.env
 * DB 值优先于 .env 文件中的值
 */
export function loadSettingsToEnv(): void {
  const settings = getAllSettings();
  for (const [key, value] of Object.entries(settings)) {
    process.env[key] = value;
  }
  const count = Object.keys(settings).length;
  if (count > 0) {
    console.log(`⚙️  从数据库加载了 ${count} 项配置到环境变量`);
  }
}
