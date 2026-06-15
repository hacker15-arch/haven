import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import propertiesRouter from "./properties";
import maintenanceRouter from "./maintenance";
import amenitiesRouter from "./amenities";
import bookingsRouter from "./bookings";
import dashboardRouter from "./dashboard";
import analyticsRouter from "./analytics";
import paymentsRouter from "./payments";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(propertiesRouter);
router.use(maintenanceRouter);
router.use(amenitiesRouter);
router.use(bookingsRouter);
router.use(dashboardRouter);
router.use(analyticsRouter);
router.use(paymentsRouter);

export default router;
