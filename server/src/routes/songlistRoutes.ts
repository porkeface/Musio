import express from 'express';
import { getSonglists, createSonglist, deleteSonglist, getSonglistSongs, addSongToPlaylist, removeSongFromPlaylist, updateSonglist } from '../controllers/songlistController';

const router = express.Router();

// 路由定义
router.get('/list', getSonglists);
router.get('/songs/:id', getSonglistSongs);
router.post('/create', createSonglist);
router.delete('/delete', deleteSonglist);
router.put('/update', updateSonglist);
router.post('/add-song', addSongToPlaylist);
router.post('/remove-song', removeSongFromPlaylist);

export default router;
