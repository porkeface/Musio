<template>
  <BaseLayout>
    <div class="profile-container">
      <!-- 个人状态信息 -->
      <UserStatus />
      
      <!-- 最近播放 -->
      <RecentlyPlayed />
      
      <!-- 听歌报告 -->
      <ListeningReport />
    </div>
  </BaseLayout>
</template>

<script setup lang="ts">
import BaseLayout from '@/components/BaseLayout.vue';
import UserStatus from '@/components/UserStatus.vue';
import RecentlyPlayed from '@/components/RecentlyPlayed.vue';
import ListeningReport from '@/components/ListeningReport.vue';
</script>

<style scoped>
.profile-container {
  width: 100%;
  max-width: 1000px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: fadeIn 0.8s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
