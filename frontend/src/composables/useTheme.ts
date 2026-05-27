import { ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'auto'

const THEME_KEY = 'musio_theme'

const themeMode = ref<ThemeMode>((localStorage.getItem(THEME_KEY) as ThemeMode) || 'dark')

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(mode: ThemeMode) {
  const resolved = mode === 'auto' ? getSystemTheme() : mode

  // 添加过渡类
  document.documentElement.classList.add('theme-transitioning')

  document.documentElement.dataset.theme = resolved

  // 更新 App.vue 下拉按钮图标
  const icon = document.querySelector('#mode-control i')
  if (icon) {
    icon.className = resolved === 'dark' ? 'fal fa-moon down' : 'fal fa-sun down'
  }

  // 移除过渡类
  setTimeout(() => {
    document.documentElement.classList.remove('theme-transitioning')
  }, 350)
}

// 初始化
applyTheme(themeMode.value)

// 监听系统主题变化
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (themeMode.value === 'auto') {
    applyTheme('auto')
  }
})

export function useTheme() {
  const setTheme = (mode: ThemeMode) => {
    themeMode.value = mode
    localStorage.setItem(THEME_KEY, mode)
    applyTheme(mode)
  }

  return {
    themeMode,
    setTheme,
  }
}
