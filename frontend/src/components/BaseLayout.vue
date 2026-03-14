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
}

const props = withDefaults(defineProps<Props>(), {
  width: '80%',
  padding: '10px',
  backgroundColor: 'rgba(74, 73, 73, 0.4)'
});
</script>

<style scoped>
#wrap {
  display: flex;
  justify-content: center;
  font-size: 15px;
  border-radius: 10px;
  box-shadow: 10px;
  padding: v-bind('props.padding');
  width: v-bind('props.width');
  margin: 0 auto;
  box-sizing: border-box;
}

.wrap-body {
  flex: auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 5px;
  background-color: v-bind('props.backgroundColor');
}
</style>