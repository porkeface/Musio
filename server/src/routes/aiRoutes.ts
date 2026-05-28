import express from 'express';
import {
  analyzeSong,
  analyzeAll,
  getRecommendations,
  getFeatures,
  getStats,
} from '../controllers/aiController';

const router = express.Router();

// POST /api/ai/analyze/:fingerprint — 分析单首歌曲
router.post('/analyze/:fingerprint', analyzeSong);

// POST /api/ai/analyze-all — 批量分析所有未分析的歌曲
router.post('/analyze-all', analyzeAll);

// GET /api/ai/recommendations/:fingerprint — 获取智能推荐
router.get('/recommendations/:fingerprint', getRecommendations);

// GET /api/ai/features/:fingerprint — 获取歌曲的 AI 特征
router.get('/features/:fingerprint', getFeatures);

// GET /api/ai/stats — 获取 AI 分析统计
router.get('/stats', getStats);

export default router;
