//创建路由器并暴露出去

import {createRouter,createWebHistory} from 'vue-router'

import Home from '@/components/Home.vue'
import SongList from '@/components/SongList.vue'
import Download from '@/components/Download.vue'
import Search from '@/components/Search.vue'

//创建路由
const router =createRouter({
    history:createWebHistory(), //路由模式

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
            path:'/download',
            component:Download
        },
        {
            path:'/home/collection',
            component:SongList
        }, 
        {
            path:'/search',
            component:Search
        }
    
     ]
})

//暴露出去
export default router
