import { Request, Response } from "express";
import musio from "../models/musio";

/**
 * 获取所有表及行数
 */
export const getTables = (_req: Request, res: Response) => {
  try {
    const tables = musio
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      )
      .all() as { name: string }[];

    const result = tables.map((t) => {
      const row = musio
        .prepare(`SELECT COUNT(*) as count FROM "${t.name}"`)
        .get() as { count: number };
      return { name: t.name, rowCount: row.count };
    });

    res.status(200).json(result);
  } catch (error) {
    console.error("获取表列表失败:", error);
    res.status(500).json({ error: "获取表列表失败" });
  }
};

/**
 * 获取指定表的数据（分页）
 */
export const getTableData = (req: Request, res: Response) => {
  const tableName = req.params.name as string;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit as string) || 50));
  const offset = (page - 1) * limit;

  // 防止 SQL 注入：只允许字母、数字、下划线
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
    res.status(400).json({ error: "无效的表名" });
    return;
  }

  try {
    // 检查表是否存在
    const exists = musio
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?")
      .get(tableName);

    if (!exists) {
      res.status(404).json({ error: "表不存在" });
      return;
    }

    // 获取列信息
    const columns = musio.prepare(`PRAGMA table_info("${tableName}")`).all() as {
      cid: number;
      name: string;
      type: string;
      notnull: number;
      dflt_value: any;
      pk: number;
    }[];

    // 获取数据
    const rows = musio
      .prepare(`SELECT * FROM "${tableName}" LIMIT ? OFFSET ?`)
      .all(limit, offset);

    const total = (musio
      .prepare(`SELECT COUNT(*) as count FROM "${tableName}"`)
      .get() as { count: number }).count;

    res.status(200).json({
      columns: columns.map((c) => ({ name: c.name, type: c.type, pk: c.pk === 1 })),
      rows,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("获取表数据失败:", error);
    res.status(500).json({ error: "获取表数据失败" });
  }
};

/**
 * 执行只读 SQL 查询（仅允许 SELECT）
 */
export const executeQuery = (req: Request, res: Response) => {
  const { sql } = req.body as { sql?: string };

  if (!sql?.trim()) {
    res.status(400).json({ error: "SQL 语句不能为空" });
    return;
  }

  const trimmed = sql.trim();

  // 安全检查：只允许 SELECT
  const firstWord = trimmed.split(/\s+/)[0].toUpperCase();
  if (firstWord !== "SELECT" && firstWord !== "PRAGMA") {
    res.status(403).json({ error: "仅允许 SELECT 和 PRAGMA 查询" });
    return;
  }

  // 禁止危险关键字
  const blocked = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|EXEC|EXECUTE)\b/i;
  if (blocked.test(trimmed)) {
    res.status(403).json({ error: "包含禁止的操作关键字" });
    return;
  }

  try {
    const rows = musio.prepare(trimmed).all();
    const limited = rows.slice(0, 500);

    res.status(200).json({
      rows: limited,
      total: rows.length,
      truncated: rows.length > 500,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "查询执行失败";
    res.status(400).json({ error: `SQL 错误: ${message}` });
  }
};
