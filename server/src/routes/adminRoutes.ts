import express, { Request, Response, NextFunction } from "express";
import { getTables, getTableData, executeQuery } from "../controllers/adminController";
import { getSettingsHandler, updateSettingsHandler } from "../controllers/adminSettingsController";

const router = express.Router();

// Admin API Key 认证中间件
const adminAuth = (req: Request, res: Response, next: NextFunction): void => {
  const adminKey = process.env.ADMIN_API_KEY;

  // 如果未配置 ADMIN_API_KEY，允许访问（本地开发模式）
  if (!adminKey) {
    next();
    return;
  }

  const providedKey = req.headers["x-admin-key"] as string | undefined;

  if (!providedKey) {
    res.status(401).json({ error: "缺少管理密钥，请在请求头中提供 X-Admin-Key" });
    return;
  }

  // 使用常量时间比较防止时序攻击
  if (providedKey.length !== adminKey.length) {
    res.status(403).json({ error: "密钥无效" });
    return;
  }

  let mismatch = 0;
  for (let i = 0; i < adminKey.length; i++) {
    mismatch |= adminKey.charCodeAt(i) ^ providedKey.charCodeAt(i);
  }

  if (mismatch !== 0) {
    res.status(403).json({ error: "密钥无效" });
    return;
  }

  next();
};

// 所有 admin 路由都需要认证
router.use(adminAuth);

router.get("/tables", getTables);
router.get("/tables/:name", getTableData);
router.post("/query", executeQuery);

router.get("/settings", getSettingsHandler);
router.put("/settings", updateSettingsHandler);

export default router;
