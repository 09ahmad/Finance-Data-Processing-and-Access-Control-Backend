import express from "express";

import { authRouter } from "./auth.routes";
import { userRouter } from "./user.routes";
import { recordRouter } from "./record.routes";
import { dashboardRouter } from "./dashboard.routes";

export const apiRouter = express.Router();

apiRouter.use(authRouter);
apiRouter.use(userRouter);
apiRouter.use(recordRouter);
apiRouter.use(dashboardRouter);