<template>
  <Teleport to="body">
    <Transition name="picker-fade">
      <div v-if="show" class="picker-overlay" @click="$emit('close')">
        <div class="picker-content" @click.stop>
          <div class="picker-header">
            <h3>添加到歌单</h3>
            <button class="close-btn" @click="$emit('close')">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="picker-body">
            <div v-if="songlists.length === 0" class="empty-tip">暂无歌单，请先创建</div>
            <div v-else class="playlist-scroller">
              <div
                v-for="list in songlists"
                :key="list.id"
                class="playlist-option"
                :class="{ added: addedSet[list.id] }"
                @click="handleAdd(list.id)"
              >
                <div class="playlist-icon"><i class="fa-solid fa-music"></i></div>
                <span class="playlist-name">{{ list.name }}</span>
                <i v-if="addedSet[list.id]" class="fa-solid fa-check check-icon"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useSonglistsStore } from '@/store/songlists';
import { useToast } from '@/composables/useToast';
import type { Song } from '@/types/song';

const props = defineProps<{
  show: boolean;
  song: Song | null;
}>();

const emit = defineEmits(['close']);

const songlistsStore = useSonglistsStore();
const { success, error: toastError } = useToast();
const addedSet = ref<Record<string, boolean>>({});

const songlists = computed(() => {
  const groups = songlistsStore.songlistGroups;
  return Array.isArray(groups[0]) ? groups.flat() : groups;
});

const handleAdd = async (playlistId: string) => {
  if (!props.song || addedSet.value[playlistId]) return;
  const ok = await songlistsStore.addSongToPlaylist(playlistId, props.song.fingerprint);
  if (ok) {
    addedSet.value[playlistId] = true;
    success('已添加到歌单');
  } else {
    toastError('添加失败');
  }
};
</script>

<style scoped>
.picker-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
}

.picker-content {
  background: var(--bg-card, #1a1a1a);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border, rgba(255,255,255,0.1));
  padding: 24px;
  border-radius: 20px;
  width: 340px;
  color: var(--text-primary, #f0f0f0);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.picker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.picker-header h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  color: var(--text-muted, rgba(255,255,255,0.4));
  font-size: 18px;
  cursor: pointer;
  padding: 4px;
  transition: color 0.2s;
}

.close-btn:hover {
  color: var(--text-primary, white);
}

.playlist-scroller {
  max-height: 320px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.playlist-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--bg-surface, rgba(255,255,255,0.05));
  cursor: pointer;
  transition: all 0.2s;
}

.playlist-option:hover {
  background: rgba(255, 255, 255, 0.12);
}

.playlist-option.added {
  opacity: 0.6;
  cursor: default;
}

.playlist-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: linear-gradient(135deg, #a1c4fd, #c2e9fb);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 14px;
  flex-shrink: 0;
}

.playlist-name {
  flex: 1;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.check-icon {
  color: #51cf66;
  font-size: 14px;
}

.empty-tip {
  text-align: center;
  color: var(--text-muted, rgba(255,255,255,0.4));
  padding: 30px 0;
  font-size: 14px;
}

.picker-fade-enter-active,
.picker-fade-leave-active {
  transition: opacity 0.2s;
}

.picker-fade-enter-from,
.picker-fade-leave-to {
  opacity: 0;
}
</style>
