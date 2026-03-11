
import { createApp } from 'vue'
import App from './App.vue'
//引入路由器
import router from './router'
//引入pinia
import { createPinia } from 'pinia' 

const app = createApp(App)

const pinia = createPinia() //创建pinia实例
app.use(pinia) //注册pinia

app.use(router) //注册路由器

app.mount('#app')