<template>
  <div class="admin-shell">
    <header class="admin-header">
      <RouterLink to="/" class="back-link" title="返回主页">
        <i class="fa-solid fa-arrow-left"></i>
        <span>返回</span>
      </RouterLink>
      <h1 class="admin-title">
        <i class="fa-solid fa-shield-halved"></i>
        管理后台
      </h1>
    </header>

    <nav class="admin-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :class="['tab-btn', { active: activeTab === tab.id }]"
        @click="activeTab = tab.id"
      >
        <i :class="tab.icon"></i>
        <span>{{ tab.label }}</span>
      </button>
    </nav>

    <main class="admin-main">
      <KeepAlive>
        <component :is="currentComponent" @switch-tab="activeTab = $event" />
      </KeepAlive>
    </main>
  </div>
</template>

<script lang="ts" setup name="Admin">
import { ref, computed, markRaw } from 'vue';
import { RouterLink } from 'vue-router';
import AdminOverview from '@/components/admin/AdminOverview.vue';
import AdminSongs from '@/components/admin/AdminSongs.vue';
import AdminUpload from '@/components/admin/AdminUpload.vue';
import AdminDatabase from '@/components/admin/AdminDatabase.vue';

interface Tab {
  id: string;
  label: string;
  icon: string;
  component: ReturnType<typeof markRaw>;
}

const tabs: Tab[] = [
  { id: 'overview', label: '概览', icon: 'fa-solid fa-gauge-high', component: markRaw(AdminOverview) },
  { id: 'songs', label: '歌曲管理', icon: 'fa-solid fa-music', component: markRaw(AdminSongs) },
  { id: 'upload', label: '上传歌曲', icon: 'fa-solid fa-cloud-arrow-up', component: markRaw(AdminUpload) },
  { id: 'database', label: '数据库', icon: 'fa-solid fa-database', component: markRaw(AdminDatabase) },
];

const activeTab = ref('overview');

const currentComponent = computed(() => {
  const tab = tabs.find((t) => t.id === activeTab.value);
  return tab?.component ?? tabs[0].component;
});
</script>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: #0d0d14;
  color: rgba(255, 255, 255, 0.85);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.admin-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 32px;
  height: 56px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(12px);
}

.back-link {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgba(255, 255, 255, 0.5);
  text-decoration: none;
  font-size: 13px;
  padding: 6px 12px;
  border-radius: 8px;
  transition: all 0.2s;
}

.back-link:hover {
  color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.06);
}

.admin-title {
  font-size: 16px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
}

.admin-title i {
  color: #a0c4ff;
  font-size: 15px;
}

.admin-tabs {
  display: flex;
  gap: 2px;
  padding: 0 32px;
  background: rgba(255, 255, 255, 0.02);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 20px;
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.45);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
}

.tab-btn:hover {
  color: rgba(255, 255, 255, 0.7);
}

.tab-btn.active {
  color: #a0c4ff;
}

.tab-btn.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 16px;
  right: 16px;
  height: 2px;
  background: #a0c4ff;
  border-radius: 2px 2px 0 0;
}

.tab-btn i {
  font-size: 14px;
}

.admin-main {
  padding: 24px 32px;
  max-width: 1200px;
}
</style>
