import { Router, type IRouter } from "express";
import healthRouter from "./health";
import marketRouter from "./market";
import stocksRouter from "./stocks";
import portfolioRouter from "./portfolio";
import watchlistRouter from "./watchlist";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(marketRouter);
router.use(stocksRouter);
router.use(portfolioRouter);
router.use(watchlistRouter);
router.use(aiRouter);

export default router;
