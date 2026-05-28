<template>
  <div class="admin-songs">
    <div class="toolbar">
      <div class="search-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索歌曲名、歌手、专辑..."
          @input="debouncedSearch"
        />
      </div>
      <span class="total-count">共 {{ total }} 首</span>
    </div>

    <div v-if="loading" class="loading-state">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <span>加载中...</span>
    </div>

    <div v-else-if="songs.length === 0" class="empty-state">
      <i class="fa-solid fa-music"></i>
      <span>{{ searchQuery ? '没有找到匹配的歌曲' : '暂无歌曲' }}</span>
    </div>

    <div v-else class="song-table-wrapper">
      <table class="song-table">
        <thead>
          <tr>
            <th class="col-id">指纹</th>
            <th class="col-title">歌曲名</th>
            <th class="col-artist">歌手</th>
            <th class="col-album">专辑</th>
            <th class="col-format">格式</th>
            <th class="col-size">大小</th>
            <th class="col-actions">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="song in songs" :key="song.fingerprint">
            <td class="col-id">{{ song.fingerprint.slice(0, 8) }}</td>
            <td class="col-title">
              <template v-if="editingId === song.fingerprint">
                <input v-model="editForm.title" class="edit-input" />
              </template>
              <template v-else>{{ song.title }}</template>
            </td>
            <td class="col-artist">
              <template v-if="editingId === song.fingerprint">
                <input v-model="editForm.artist" class="edit-input" />
              </template>
              <template v-else>{{ song.artist }}</template>
            </td>
            <td class="col-album">
              <template v-if="editingId === song.fingerprint">
                <input v-model="editForm.album" class="edit-input" />
              </template>
              <template v-else>{{ song.album || '-' }}</template>
            </td>
            <td class="col-format">{{ song.format || '-' }}</td>
            <td class="col-size">{{ formatSize(song.size) }}</td>
            <td class="col-actions">
              <template v-if="editingId === song.fingerprint">
                <button class="action-btn save" aria-label="保存" @click="saveEdit(song.fingerprint)" title="保存">
                  <i class="fa-solid fa-check"></i>
                </button>
                <button class="action-btn cancel" aria-label="取消" @click="cancelEdit" title="取消">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </template>
              <template v-else>
                <button class="action-btn edit" aria-label="编辑" @click="startEdit(song)" title="编辑">
                  <i class="fa-solid fa-pen"></i>
                </button>
                <button class="action-btn delete" aria-label="删除" @click="confirmDelete(song)" title="删除">
                  <i class="fa-solid fa-trash"></i>
                </button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="pagination">
      <button :disabled="page <= 1" aria-label="上一页" @click="goToPage(page - 1)">
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      <span class="page-info">{{ page }} / {{ totalPages }}</span>
      <button :disabled="page >= totalPages" aria-label="下一页" @click="goToPage(page + 1)">
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>

    <Teleport to="body">
      <Transition name="modal">
        <div v-if="deleteTarget" class="modal-overlay" @click.self="deleteTarget = null">
          <div class="modal-box">
            <h3>确认删除</h3>
            <p>确定要删除歌曲 <strong>「{{ deleteTarget.title }}」</strong> 吗？</p>
            <p class="modal-warning">此操作将同时删除该歌曲的所有播放记录、收藏和喜欢状态，且不可恢复。</p>
            <div class="modal-actions">
              <button class="modal-btn cancel" @click="deleteTarget = null">取消</button>
              <button class="modal-btn confirm" @click="executeDelete">确认删除</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';

interface AdminSong {
  fingerprint: string;
  title: string;
  artist: string;
  album: string | null;
  filename: string;
  format: string | null;
  size: number | null;
  created_at: string;
}

interface EditForm {
  title: string;
  artist: string;
  album: string;
}

const songs = ref<AdminSong[]>([]);
const total = ref(0);
const page = ref(1);
const limit = 20;
const loading = ref(false);
const searchQuery = ref('');
const editingId = ref<string | null>(null);
const editForm = ref<EditForm>({ title: '', artist: '', album: '' });
const deleteTarget = ref<AdminSong | null>(null);

let searchTimeout: ReturnType<typeof setTimeout> | null = null;

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit)));

const formatSize = (bytes: number | null): string => {
  if (!bytes) return '-';
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

const fetchSongs = async () => {
  loading.value = true;
  try {
    const params = new URLSearchParams({
      page: page.value.toString(),
      limit: limit.toString(),
    });
    if (searchQuery.value.trim()) {
      params.set('search', searchQuery.value.trim());
    }
    const res = await fetch(`/api/music/admin/songs?${params}`);
    if (!res.ok) throw new Error('获取歌曲列表失败');
    const data = await res.json();
    songs.value = data.songs;
    total.value = data.total;
  } catch (e) {
    console.error('获取歌曲列表失败:', e);
  } finally {
    loading.value = false;
  }
};

const debouncedSearch = () => {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    page.value = 1;
    fetchSongs();
  }, 300);
};

const goToPage = (p: number) => {
  page.value = p;
  fetchSongs();
};

const startEdit = (song: AdminSong) => {
  editingId.value = song.fingerprint;
  editForm.value = {
    title: song.title,
    artist: song.artist,
    album: song.album || '',
  };
};

const cancelEdit = () => {
  editingId.value = null;
};

const saveEdit = async (fp: string) => {
  try {
    const res = await fetch(`/api/music/admin/songs/${fp}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm.value),
    });
    if (!res.ok) throw new Error('更新失败');
    const updated = await res.json();
    const idx = songs.value.findIndex((s) => s.fingerprint === fp);
    if (idx !== -1) {
      songs.value[idx] = { ...songs.value[idx], ...updated };
    }
    editingId.value = null;
  } catch (e) {
    console.error('更新歌曲失败:', e);
  }
};

const confirmDelete = (song: AdminSong) => {
  deleteTarget.value = song;
};

const executeDelete = async () => {
  if (!deleteTarget.value) return;
  try {
    const res = await fetch(`/api/music/admin/songs/${deleteTarget.value.fingerprint}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('删除失败');
    deleteTarget.value = null;
    fetchSongs();
  } catch (e) {
    console.error('删除歌曲失败:', e);
  }
};

onMounted(fetchSongs);
</script>

<style scoped>
.admin-songs {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
}

.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 10px 16px;
  transition: border-color 0.3s;
}

.search-box:focus-within {
  border-color: #a0c4ff;
}

.search-box i {
  color: rgba(255, 255, 255, 0.3);
  font-size: 14px;
}

.search-box input {
  flex: 1;
  background: none;
  border: none;
  outline: none;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.search-box input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.total-count {
  color: rgba(255, 255, 255, 0.4);
  font-size: 13px;
  white-space: nowrap;
}

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px 0;
  color: rgba(255, 255, 255, 0.3);
  font-size: 14px;
}

.loading-state i, .empty-state i {
  font-size: 32px;
}

.song-table-wrapper {
  overflow-x: auto;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
}

.song-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.song-table th {
  text-align: left;
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.5);
  font-weight: 500;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.02);
  white-space: nowrap;
}

.song-table td {
  padding: 10px 16px;
  color: rgba(255, 255, 255, 0.7);
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
  white-space: nowrap;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-table tr:hover td {
  background: rgba(255, 255, 255, 0.03);
}

.col-id { width: 60px; }
.col-format { width: 70px; }
.col-size { width: 80px; }
.col-actions { width: 100px; }

.edit-input {
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(160, 196, 255, 0.3);
  border-radius: 6px;
  padding: 4px 8px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  outline: none;
}

.action-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 6px 8px;
  border-radius: 6px;
  transition: all 0.2s;
  font-size: 13px;
}

.action-btn.edit { color: #a0c4ff; }
.action-btn.edit:hover { background: rgba(160, 196, 255, 0.15); }
.action-btn.delete { color: #f56c6c; }
.action-btn.delete:hover { background: rgba(245, 108, 108, 0.15); }
.action-btn.save { color: #67c23a; }
.action-btn.save:hover { background: rgba(103, 194, 58, 0.15); }
.action-btn.cancel { color: rgba(255, 255, 255, 0.5); }
.action-btn.cancel:hover { background: rgba(255, 255, 255, 0.1); }

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 8px 0;
}

.pagination button {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 8px 14px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition: all 0.2s;
}

.pagination button:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
}

.pagination button:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.page-info {
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-box {
  background: #1e1e2e;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 28px 32px;
  max-width: 420px;
  width: 90%;
}

.modal-box h3 {
  margin: 0 0 12px 0;
  color: rgba(255, 255, 255, 0.9);
  font-size: 18px;
}

.modal-box p {
  margin: 0 0 8px 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  line-height: 1.5;
}

.modal-warning {
  color: #e6a23c !important;
  font-size: 13px !important;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 20px;
}

.modal-btn {
  padding: 8px 20px;
  border-radius: 8px;
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-btn.cancel {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.7);
}

.modal-btn.cancel:hover {
  background: rgba(255, 255, 255, 0.12);
}

.modal-btn.confirm {
  background: #f56c6c;
  color: white;
}

.modal-btn.confirm:hover {
  background: #e05555;
}

/* Transition */
.modal-enter-active, .modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-active .modal-box, .modal-leave-active .modal-box {
  transition: transform 0.2s ease;
}
.modal-enter-from, .modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal-box {
  transform: scale(0.95);
}
.modal-leave-to .modal-box {
  transform: scale(0.95);
}
</style>
