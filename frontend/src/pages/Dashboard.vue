<template>
  <BaseLayout>
    <SongCarousel />
    <DailyRecommend />
    <AiRecommendSection />
  </BaseLayout>
</template>

<script setup lang="ts">
import BaseLayout from '@/components/BaseLayout.vue';
import DailyRecommend from '@/components/DailyRecommend.vue';
import SongCarousel from '@/components/SongCarousel.vue';
import AiRecommendSection from '@/components/AiRecommendSection.vue';
</script>
