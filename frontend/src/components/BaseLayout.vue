<template>
  <div id="wrap">
    <div class="wrap-body">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  width?: string;
  padding?: string;
  backgroundColor?: string;
  bodyWidth?: string;
  bodyPadding?: string;
}

const props = withDefaults(defineProps<Props>(), {
  width: '85%',
  padding: '20px',
  backgroundColor: 'rgba(0, 0, 0, 0.35)',
  bodyWidth: '100%',
  bodyPadding: '25px'
});
</script>

<style scoped>
#wrap {
  display: flex;
  justify-content: center;
  font-size: 15px;
  border-radius: 20px;
  padding: v-bind('props.padding');
  width: v-bind('props.width');
  margin: 0 auto;
  box-sizing: border-box;
}

.wrap-body {
  flex: none;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: center;
  gap: 15px;
  padding: v-bind('props.bodyPadding');
  border-radius: 24px;
  background-color: v-bind('props.backgroundColor');
  backdrop-filter: blur(15px) saturate(150%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  color: white;
  width: v-bind('props.bodyWidth');
  margin: 0 auto;
  box-sizing: border-box;
}
</style>
