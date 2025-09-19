// 引入defineStore用于创建store
import {defineStore} from 'pinia'

// 定义并暴露一个store
export const useSongsStore = defineStore('songs',{
  // 动作
  actions:{},
  // 状态
  state(){
    return {
    songs: [
        {id: 1, title: '红色高跟鞋纯享版', artist: '花儿乐队', duration: 210},
        {id: 2, title: '其实', artist: '陈壹千', duration: 180},
    ] 
    }
  },
  // 计算
  getters:{}
})