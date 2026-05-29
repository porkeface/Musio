import { Request, Response } from 'express';
import { MANAGED_KEYS, getAllSettings, setSetting, deleteSetting } from '../models/settings';

/**
 * 脱敏 API Key：只显示后 4 位
 */
function maskValue(key: string, value: string): string {
  if (key === 'LLM_PROVIDER') return value;
  if (key === 'OLLAMA_BASE_URL' || key === 'MIMO_BASE_URL') return value;
  if (value.length <= 4) return '****';
  return '••••••••' + value.slice(-4);
}

/**
 * GET /api/admin/settings
 * 返回所有托管配置项，API key 做脱敏处理
 */
export const getSettingsHandler = (_req: Request, res: Response): void => {
  const dbSettings = getAllSettings();

  const result: Record<string, { value: string; masked: string; configured: boolean }> = {};
  for (const key of MANAGED_KEYS) {
    const value = dbSettings[key] || process.env[key] || '';
    result[key] = {
      value: '',
      masked: value ? maskValue(key, value) : '',
      configured: !!value,
    };
  }

  res.json(result);
};

/**
 * PUT /api/admin/settings
 * 批量更新配置项，同步写库 + 更新 process.env
 * 请求体：{ settings: { LLM_PROVIDER?: string, GEMINI_API_KEY?: string, ... } }
 */
export const updateSettingsHandler = (req: Request, res: Response): void => {
  const { settings } = req.body as { settings?: Record<string, string> };

  if (!settings || typeof settings !== 'object') {
    res.status(400).json({ error: '请求体格式错误，需要 { settings: { ... } }' });
    return;
  }

  const updated: string[] = [];
  const deleted: string[] = [];

  for (const [key, rawValue] of Object.entries(settings)) {
    // 只允许修改白名单内的配置项
    if (!MANAGED_KEYS.includes(key as (typeof MANAGED_KEYS)[number])) {
      continue;
    }

    const value = (rawValue ?? '').trim();

    if (value === '') {
      // 空值 = 删除该配置
      deleteSetting(key);
      delete process.env[key];
      deleted.push(key);
    } else {
      setSetting(key, value);
      process.env[key] = value;
      updated.push(key);
    }
  }

  res.json({
    success: true,
    updated,
    deleted,
    message: updated.length > 0 || deleted.length > 0
      ? `已更新 ${updated.length} 项，删除 ${deleted.length} 项配置`
      : '没有变更',
  });
};
