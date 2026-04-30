<template>
  <BaseLayout>
    <SongCarousel />
    <DailyRecommend />
  </BaseLayout>
</template>

<script setup lang="ts">
import BaseLayout from '@/components/BaseLayout.vue';
import DailyRecommend from '@/components/DailyRecommend.vue';
import SongCarousel from '@/components/SongCarousel.vue';
</script>
