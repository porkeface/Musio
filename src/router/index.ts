//创建路由器并暴露出去

import {createRouter,createWebHashHistory} from 'vue-router'

import Home from '@/components/Home.vue'
import SongList from '@/components/SongList.vue'

//创建路由
const router =createRouter({
    history:createWebHashHistory(), //路由模式

    //路由规则
    routes:[
        {
            path:'/',
            component:Home
        }, 
        {
            path:'/home',
            component:Home
        }, 
        {
            path:'/home/collection',
            component:SongList
        }, 
     ]
})

//暴露出去
export default router
