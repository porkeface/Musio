<template>
  <div class="admin-database">
    <div class="db-layout">
      <!-- 左侧表列表 -->
      <div class="table-list">
        <h3 class="panel-title">
          <i class="fa-solid fa-database"></i>
          数据表
        </h3>
        <div v-if="tables.length === 0" class="panel-empty">加载中...</div>
        <button
          v-for="table in tables"
          :key="table.name"
          :class="['table-item', { active: selectedTable === table.name }]"
          @click="selectTable(table.name)"
        >
          <span class="table-name">{{ table.name }}</span>
          <span class="table-rows">{{ table.rowCount }} 行</span>
        </button>
      </div>

      <!-- 右侧内容 -->
      <div class="db-content">
        <!-- 表数据视图 -->
        <div v-if="selectedTable" class="data-panel">
          <div class="panel-header">
            <h3 class="panel-title">
              <i class="fa-solid fa-table"></i>
              {{ selectedTable }}
              <span class="row-count">({{ tableData.total }} 行)</span>
            </h3>
            <button class="refresh-btn" aria-label="刷新" @click="fetchTableData(selectedTable)" title="刷新">
              <i class="fa-solid fa-rotate-right"></i>
            </button>
          </div>

          <div v-if="tableLoading" class="panel-loading">
            <i class="fa-solid fa-spinner fa-spin"></i>
          </div>

          <div v-else-if="tableData.rows.length === 0" class="panel-empty">
            表中暂无数据
          </div>

          <div v-else class="data-table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th v-for="col in tableData.columns" :key="col.name" :class="{ 'pk-col': col.pk }">
                    {{ col.name }}
                    <span v-if="col.pk" class="pk-badge">PK</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, i) in tableData.rows" :key="i">
                  <td v-for="col in tableData.columns" :key="col.name" :title="String(row[col.name] ?? '')">
                    {{ formatCell(row[col.name]) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="tableData.total > tableData.limit" class="table-pagination">
            <button :disabled="tableData.page <= 1" aria-label="上一页" @click="fetchTableData(selectedTable, tableData.page - 1)">
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <span class="page-info">{{ tableData.page }} / {{ Math.ceil(tableData.total / tableData.limit) }}</span>
            <button :disabled="tableData.page >= Math.ceil(tableData.total / tableData.limit)" aria-label="下一页" @click="fetchTableData(selectedTable, tableData.page + 1)">
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </div>

        <div v-else class="no-selection">
          <i class="fa-solid fa-arrow-left"></i>
          <span>请从左侧选择一个数据表</span>
        </div>

        <!-- SQL 查询区 -->
        <div class="sql-panel">
          <h3 class="panel-title">
            <i class="fa-solid fa-terminal"></i>
            SQL 查询
          </h3>
          <div class="sql-editor">
            <textarea
              v-model="sqlInput"
              placeholder="输入 SELECT 查询语句..."
              rows="3"
              @keydown.ctrl.enter="executeSql"
              @keydown.meta.enter="executeSql"
            ></textarea>
            <button class="sql-run-btn" aria-label="执行查询" @click="executeSql" :disabled="queryLoading || !sqlInput.trim()">
              <i :class="queryLoading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-play'"></i>
              执行
            </button>
          </div>
          <p class="sql-hint">仅支持 SELECT 和 PRAGMA 查询 · Ctrl+Enter 执行</p>

          <div v-if="queryError" class="sql-error">{{ queryError }}</div>

          <div v-if="queryResult" class="query-result">
            <div class="result-header">
              <span>返回 {{ queryResult.total }} 行{{ queryResult.truncated ? '（已截断至 500 行）' : '' }}</span>
            </div>
            <div v-if="queryResult.rows.length > 0" class="data-table-wrapper">
              <table class="data-table">
                <thead>
                  <tr>
                    <th v-for="key in Object.keys(queryResult.rows[0])" :key="key">{{ key }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, i) in queryResult.rows" :key="i">
                    <td v-for="key in Object.keys(row)" :key="key" :title="String(row[key] ?? '')">
                      {{ formatCell(row[key]) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="panel-empty">查询返回空结果</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface TableInfo {
  name: string;
  rowCount: number;
}

interface ColumnInfo {
  name: string;
  type: string;
  pk: boolean;
}

interface TableData {
  columns: ColumnInfo[];
  rows: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
}

interface QueryResult {
  rows: Record<string, unknown>[];
  total: number;
  truncated: boolean;
}

const tables = ref<TableInfo[]>([]);
const selectedTable = ref<string | null>(null);
const tableLoading = ref(false);
const tableData = ref<TableData>({ columns: [], rows: [], total: 0, page: 1, limit: 50 });

const sqlInput = ref('');
const queryLoading = ref(false);
const queryError = ref('');
const queryResult = ref<QueryResult | null>(null);

const formatCell = (value: unknown): string => {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'string' && value.length > 80) return value.slice(0, 80) + '...';
  return String(value);
};

const fetchTables = async () => {
  try {
    const res = await fetch('/api/admin/tables');
    if (!res.ok) throw new Error('获取表列表失败');
    tables.value = await res.json();
  } catch (e) {
    console.error('获取表列表失败:', e);
  }
};

const selectTable = (name: string) => {
  selectedTable.value = name;
  fetchTableData(name);
};

const fetchTableData = async (name: string, p = 1) => {
  tableLoading.value = true;
  try {
    const res = await fetch(`/api/admin/tables/${name}?page=${p}&limit=50`);
    if (!res.ok) throw new Error('获取表数据失败');
    tableData.value = await res.json();
  } catch (e) {
    console.error('获取表数据失败:', e);
  } finally {
    tableLoading.value = false;
  }
};

const executeSql = async () => {
  if (!sqlInput.value.trim()) return;
  queryLoading.value = true;
  queryError.value = '';
  queryResult.value = null;
  try {
    const res = await fetch('/api/admin/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: sqlInput.value }),
    });
    const data = await res.json();
    if (!res.ok) {
      queryError.value = data.error || '查询执行失败';
      return;
    }
    queryResult.value = data;
  } catch (e) {
    queryError.value = '网络错误，请检查连接';
  } finally {
    queryLoading.value = false;
  }
};

onMounted(fetchTables);
</script>

<style scoped>
.admin-database {
  min-height: 0;
}

.db-layout {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 16px;
  min-height: 500px;
}

/* 左侧表列表 */
.table-list {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
}

.panel-title i {
  color: #a0c4ff;
  font-size: 13px;
}

.table-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: none;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.table-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.table-item.active {
  background: rgba(160, 196, 255, 0.12);
}

.table-name {
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  font-family: 'Consolas', 'Monaco', monospace;
}

.table-item.active .table-name {
  color: #a0c4ff;
}

.table-rows {
  color: rgba(255, 255, 255, 0.3);
  font-size: 11px;
}

/* 右侧内容 */
.db-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.data-panel, .sql-panel {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 16px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.row-count {
  font-weight: 400;
  color: rgba(255, 255, 255, 0.4);
  font-size: 13px;
}

.refresh-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 6px;
  transition: all 0.2s;
  font-size: 13px;
}

.refresh-btn:hover {
  color: #a0c4ff;
  background: rgba(160, 196, 255, 0.1);
}

.no-selection {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 48px;
  color: rgba(255, 255, 255, 0.25);
  font-size: 14px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 12px;
}

.no-selection i {
  font-size: 16px;
}

.panel-loading, .panel-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  color: rgba(255, 255, 255, 0.3);
  font-size: 13px;
  gap: 8px;
}

/* 数据表格 */
.data-table-wrapper {
  overflow-x: auto;
  max-height: 360px;
  overflow-y: auto;
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 8px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  font-family: 'Consolas', 'Monaco', monospace;
}

.data-table th {
  text-align: left;
  padding: 8px 12px;
  color: rgba(255, 255, 255, 0.5);
  font-weight: 500;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.03);
  position: sticky;
  top: 0;
  z-index: 1;
  white-space: nowrap;
}

.data-table td {
  padding: 6px 12px;
  color: rgba(255, 255, 255, 0.6);
  border-bottom: 1px solid rgba(255, 255, 255, 0.02);
  white-space: nowrap;
  max-width: 250px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.data-table tr:hover td {
  background: rgba(255, 255, 255, 0.02);
}

.pk-col {
  color: #e6a23c !important;
}

.pk-badge {
  font-size: 9px;
  background: rgba(230, 162, 60, 0.2);
  color: #e6a23c;
  padding: 1px 4px;
  border-radius: 3px;
  margin-left: 4px;
  vertical-align: middle;
}

.table-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding-top: 12px;
}

.table-pagination button {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 6px 12px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 12px;
}

.table-pagination button:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
}

.table-pagination button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.table-pagination .page-info {
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
}

/* SQL 编辑器 */
.sql-editor {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.sql-editor textarea {
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 10px 14px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  font-family: 'Consolas', 'Monaco', monospace;
  resize: vertical;
  outline: none;
  transition: border-color 0.2s;
}

.sql-editor textarea:focus {
  border-color: #a0c4ff;
}

.sql-editor textarea::placeholder {
  color: rgba(255, 255, 255, 0.25);
}

.sql-run-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  background: linear-gradient(135deg, #a0c4ff 0%, #7eb3ff 100%);
  border: none;
  border-radius: 8px;
  color: #1a1a2e;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.sql-run-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 3px 12px rgba(160, 196, 255, 0.3);
}

.sql-run-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none;
}

.sql-hint {
  margin: 8px 0 0 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.25);
}

.sql-error {
  margin-top: 12px;
  padding: 10px 14px;
  background: rgba(245, 108, 108, 0.1);
  border: 1px solid rgba(245, 108, 108, 0.2);
  border-radius: 8px;
  color: #f56c6c;
  font-size: 13px;
}

.query-result {
  margin-top: 16px;
}

.result-header {
  margin-bottom: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}
</style>
