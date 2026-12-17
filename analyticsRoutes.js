import { Router } from 'express';
import { getDashboardOverview, getReportData } from '../controllers/analyticsController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/overview', getDashboardOverview);
router.get('/reports', authorize('admin'), getReportData);

export default router;
