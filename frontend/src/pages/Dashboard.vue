<template>
  <BaseLayout>
    <DailyRecommend />
    <RecentlyPlayed />
  </BaseLayout>
</template>

<script setup lang="ts">
import BaseLayout from '@/components/BaseLayout.vue';
import DailyRecommend from '@/components/DailyRecommend.vue';
import RecentlyPlayed from '@/components/RecentlyPlayed.vue';
</script>
