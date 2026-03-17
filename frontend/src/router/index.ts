//创建路由器并暴露出去

import {createRouter,createWebHistory} from 'vue-router'

import Download from '@/pages/Download.vue'
import Search from '@/components/Search.vue'
import Home from '@/pages/Home.vue'
import Admin from '@/pages/Admin.vue'
import SongList from '@/pages/SongList.vue'
import AllSong from '@/pages/AllSong.vue'
import Collection from '@/pages/Collection.vue'
import LoveSong from '@/pages/LoveSong.vue'
import Album from '@/pages/Album.vue'
import SongListModal from '@/components/SongListModal.vue'
import PlaylistDetail from '@/pages/PlaylistDetail.vue'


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
            path:'/admin',
            component:Admin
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
            path:'/home/songlist',
            component:SongList
        }, 
        {
            path:'/search',
            component:Search
        },
        {
            path:'/home/allsong',
            component:AllSong
        },
        {
            path:'/home/lovesong',
            component:LoveSong
        },
        {
            path:'/home/collection',
            component:Collection
        },
        {
            path:'/home/album',
            component:Album
        },
        {
            path:'/songlistmodal',
            component:SongListModal
        },
        {
            path:'/home/playlist/:id',
            component:PlaylistDetail
        }

     ]
})

//暴露出去
export default router
