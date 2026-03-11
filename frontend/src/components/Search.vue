<template>
    <main>
    <div id="search">
        <form method="get" @submit.prevent="submitSearch" :class="{ 'active-form': showSearch }">
            <input v-show="showSearch" type="search" class="search-input" placeholder="搜索..." v-model="query"
                ref="searchInput" @blur="handleBlur" />
            <button type="submit" class="search-btn" @click="toggleSearch">
                <i class="fas fa-search"></i>
            </button>
        </form>
    </div>
    </main>
</template>

<script lang="ts" setup name="Search">
import {  ref, nextTick, onMounted, onUnmounted } from 'vue';

const showSearch = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null); // 输入框引用

// 点击按钮逻辑
const toggleSearch = (e: Event) => {
  if (!showSearch.value) {
    // 第一次点击 → 显示输入框并聚焦
    e.preventDefault(); // 阻止表单立即提交
    showSearch.value = true;
    nextTick(() => {
      searchInput.value?.focus();
    });
  }
    // 第二次点击 → 允许表单提交
    // 什么也不用做，让 form 的 submit 触发

};

// 表单提交逻辑
const submitSearch = () => {
  if (!query.value.trim()) {
    alert("请输入搜索内容");
    return;
  }
  alert("搜索关键词:" + query.value);

  // 如果需要跳转，可以改成：
  // window.location.href = `/search?q=${encodeURIComponent(query.value)}`
};

// 输入框失去焦点逻辑
const handleBlur = (e: FocusEvent) => {
  const relatedTarget = e.relatedTarget as HTMLElement | null;
  if (relatedTarget?.classList.contains('search-btn')) {
    return;
  }
  showSearch.value = false;
};
// 全局点击事件：点击搜索区域外隐藏输入框
const handleGlobalClick = (e: MouseEvent) => {
  if (!showSearch.value) return;
  const target = e.target as HTMLElement;
  const searchContainer = document.getElementById('search');
  // 如果点击不在搜索区域内，隐藏输入框
  if (searchContainer && !searchContainer.contains(target)) {
    showSearch.value = false;
  }
};



onMounted(() => {
  document.addEventListener('click', handleGlobalClick);
});

onUnmounted(() => {
  document.removeEventListener('click', handleGlobalClick);
});

</script>

<style scoped>
main{
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100%;
    width: auto;
    background-color: aquamarine;
}
form { 
background-color: bisque;
  display: flex;
  align-items: center;
  border-radius: 15px;

}

/* 输入框显示时额外的样式 */
.active-form {
  border: 2px solid rgb(85, 77, 238);
  background-color: black;

}

.search-input {
  border: none;
  padding: 5px 0px;
  outline: none;
  margin-left: 10px;
  border-radius: 5px;
  background-color: black;
  color: white;
}



.search-btn {
    background: none;
    border: none;
    padding: 5px ;

}
</style>