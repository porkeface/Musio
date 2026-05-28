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
 * SQL 安全校验：去除注释、检测危险关键字、只允许 SELECT/PRAGMA
 */
const sanitizeSql = (sql: string): { ok: true; cleaned: string } | { ok: false; error: string } => {
  // 1. 去除 SQL 注释
  //    -- 单行注释（到行尾）
  //    // 单行注释
  //    /* ... */ 块注释
  let cleaned = sql
    .replace(/--[^\n]*/g, "")         // 去除 -- 注释
    .replace(/\/\/[^\n]*/g, "")       // 去除 // 注释
    .replace(/\/\*[\s\S]*?\*\//g, "") // 去除 /* */ 块注释
    .trim();

  if (!cleaned) {
    return { ok: false, error: "SQL 语句为空" };
  }

  // 2. 禁止多语句（检测分号，但排除末尾分号）
  const withoutTrailingSemicolon = cleaned.replace(/;\s*$/, "").trim();
  if (withoutTrailingSemicolon.includes(";")) {
    return { ok: false, error: "禁止执行多条 SQL 语句" };
  }

  // 3. 转大写后检查
  const upper = cleaned.toUpperCase();

  // 4. 只允许 SELECT 和 PRAGMA 开头
  const firstWord = upper.split(/\s+/)[0];
  if (firstWord !== "SELECT" && firstWord !== "PRAGMA") {
    return { ok: false, error: "仅允许 SELECT 和 PRAGMA 查询" };
  }

  // 5. 禁止危险关键字（使用单词边界匹配）
  const dangerousKeywords = [
    "INSERT", "UPDATE", "DELETE", "DROP", "ALTER", "CREATE",
    "REPLACE", "ATTACH", "DETACH", "EXEC", "EXECUTE",
    "GRANT", "REVOKE", "TRUNCATE", "VACUUM", "LOAD_EXTENSION",
  ];

  for (const keyword of dangerousKeywords) {
    // 使用单词边界正则匹配，防止 "SELECT /* INSERT */ 1" 这种绕过
    const regex = new RegExp(`\\b${keyword}\\b`);
    if (regex.test(upper)) {
      return { ok: false, error: `包含禁止的关键字: ${keyword}` };
    }
  }

  // 6. 禁止 UNION 注入（允许 UNION ALL / UNION SELECT 用于合法查询）
  // 这里不额外禁止 UNION，因为上面的关键字检查已经覆盖了危险操作

  return { ok: true, cleaned };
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

  const result = sanitizeSql(sql);
  if (!result.ok) {
    res.status(403).json({ error: result.error });
    return;
  }

  try {
    const rows = musio.prepare(result.cleaned).all();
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
