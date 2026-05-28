import express from 'express';
import { getCover } from '../controllers/coverController';

const router = express.Router();

// GET /api/cover/:fingerprint — 获取歌曲内嵌封面
router.get('/:fingerprint', getCover);

export default router;
