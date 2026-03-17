/**
 * 用户唯一标识工具
 * 用于生成/获取设备唯一ID，支持多用户/多设备场景
 */

const USER_ID_KEY = 'musio_user_id';

/**
 * 获取当前用户ID，如果不存在则生成一个新的
 */
export function getUserId(): string {
  let userId = localStorage.getItem(USER_ID_KEY);

  if (!userId) {
    // 生成唯一ID：uuid 格式
    userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
    localStorage.setItem(USER_ID_KEY, userId);
  }

  return userId;
}

/**
 * 重置用户ID（谨慎使用，会清除所有喜欢/收藏记录）
 */
export function resetUserId(): void {
  localStorage.removeItem(USER_ID_KEY);
}