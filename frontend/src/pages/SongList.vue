<template>
  <div id="wrap">
    <div class="wrap-body">
      <div class="top-bar">
        <span>属于你の歌单</span>
        <div class="control">
          <button @click="createSonglist()">
            <i class="fa-regular fa-plus"></i>
          </button>

          <button>
            <i class="fa-solid fa-right-from-bracket"></i>
          </button>
        </div>
      </div>
      <div class="item-group" v-for="(group, index) in songlistGroups" :key="index">
        <div v-for="songlist in group" :key="songlist.id" class="item-container">
          <RouterLink :to="songlist.to" class="item">
            {{ songlist.name }}
          </RouterLink>
        </div>
      </div>
      <SonglistModal :isOpen="showModal" @update:isOpen="showModal = $event" @confirm="handleConfirmAdd" />
    </div>
  </div>
</template>

<script setup lang="ts" name="SongList">
import { RouterLink} from 'vue-router';
import { ref, computed, onMounted } from 'vue';
import { useSonglistsStore } from '@/store/songlists';
import SonglistModal from '@/components/SongListModal.vue'

const songlistsStore = useSonglistsStore();
const showModal = ref(false);

// 从 Pinia Store 中获取歌单分组
const songlistGroups = computed(() => songlistsStore.songlistGroups);

onMounted(() => {
  songlistsStore.fetchSonglists();
});

// 创建新歌单
const createSonglist = () => {
  showModal.value = true;
};

const handleConfirmAdd = (name: string) => {
  console.log('SongList.vue: handleConfirmAdd called with', name);
  songlistsStore.addSonglist(name);
};
</script>

<style scoped>
#wrap {
  display: flex;

  justify-content: center;
  font-size: 15px; 
  border-radius: 10px;
  box-shadow: 10px;
  padding: 10px;
  width: 80%;
  margin: 0 auto;
  box-sizing: border-box; /* 包括padding和border在内计算宽度 */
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
  background-color: rgba(127, 133, 127, 0.4); /* 半透明背景 */
}
.top-bar{
  display: flex;
  width: 100%;
  align-items: center;
  /* background-color: red; */
}
span{
  font-size: 20px;
  color: white;
  margin-left: 10px;
  /* background-color: blue; */

}
.control{
  display: flex;
  margin-left: auto;   /* 靠右 */
  gap: 15px;
  padding: 5px;
  margin-right:20px; ;
  font-size: 20px;
  cursor: pointer;
  /* background-color: blue; */
}
i:hover {
  border-radius: 3px;
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.7); /* 鼠标悬停时的阴影效果 */
  color: rgba(255, 255, 255, 0.6); /* 鼠标悬停时的背景颜色 */
} 

button{
  background: none;
  border: none;
  color: white;
}
.item-group{
  width: 100% ;
  display: flex;
  flex-direction: row;
  gap: 15px;
  justify-content: center;
  padding: 5px 0;
}

.item-container {
  flex: 1;
  display: flex;
  align-items: center;
}

.item {
  width: 100%;
  border-radius: 10px;
  text-align: center;
  line-height: 100px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;
  background-color: rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(5px);
}
a{
    text-decoration: none; /* 去掉下划线 */
    color: black; /* 链接颜色 */
}
a:hover {
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.7); /* 鼠标悬停时的阴影效果 */
    background-color: rgba(255, 255, 255, 0.6); /* 鼠标悬停时的背景颜色 */
} 

@media (orientation: portrait) {
.control{
  gap: 0px;
  margin-right:0px; ;
}
}
span{
  margin-left: 5px;
}

</style>