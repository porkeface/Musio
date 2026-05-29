<template>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <div class="sidebar-header">
        <RouterLink to="/" class="back-link" title="返回主页">
          <i class="fa-solid fa-arrow-left"></i>
          <span>返回主页</span>
        </RouterLink>
      </div>

      <nav class="sidebar-nav">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          :class="['nav-btn', { active: activeTab === tab.id }]"
          @click="activeTab = tab.id"
        >
          <i :class="tab.icon"></i>
          <span>{{ tab.label }}</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <span class="footer-text">
          <i class="fa-solid fa-shield-halved"></i>
          管理后台
        </span>
      </div>
    </aside>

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
import AdminSettings from '@/components/admin/AdminSettings.vue';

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
  { id: 'settings', label: '系统设置', icon: 'fa-solid fa-gear', component: markRaw(AdminSettings) },
];

const activeTab = ref('overview');

const currentComponent = computed(() => {
  const tab = tabs.find((t) => t.id === activeTab.value);
  return tab?.component ?? tabs[0].component;
});
</script>

<style scoped>
.admin-shell {
  display: flex;
  min-height: 100vh;
  background: #0d0d14;
  color: rgba(255, 255, 255, 0.85);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Sidebar */
.admin-sidebar {
  width: 220px;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.02);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 20px 20px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

.back-link {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.45);
  text-decoration: none;
  font-size: 13px;
  padding: 8px 12px;
  border-radius: 8px;
  transition: all 0.2s;
}

.back-link:hover {
  color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.06);
}

.sidebar-nav {
  flex: 1;
  padding: 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 16px;
  background: none;
  border: none;
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.45);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.nav-btn:hover {
  color: rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.04);
}

.nav-btn.active {
  color: #a0c4ff;
  background: rgba(160, 196, 255, 0.08);
}

.nav-btn i {
  width: 18px;
  text-align: center;
  font-size: 14px;
}

.sidebar-footer {
  padding: 16px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}

.footer-text {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.2);
}

.footer-text i {
  color: rgba(160, 196, 255, 0.3);
}

/* Main content */
.admin-main {
  flex: 1;
  padding: 28px 36px;
  min-width: 0;
  overflow-y: auto;
}
</style>
