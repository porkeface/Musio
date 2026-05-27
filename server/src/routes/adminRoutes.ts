import express from "express";
import { getTables, getTableData, executeQuery } from "../controllers/adminController";

const router = express.Router();

router.get("/tables", getTables);
router.get("/tables/:name", getTableData);
router.post("/query", executeQuery);

export default router;
