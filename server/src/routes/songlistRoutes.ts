import express from 'express';
import { getSonglists, createSonglist } from '../controllers/songlistController';

const router = express.Router();

// 路由定义
router.get('/list', getSonglists);
router.post('/create', createSonglist);

export default router;
