import { Router } from 'express';
import {
  assignComplaint,
  createComplaint,
  deleteComplaint,
  getComplaintById,
  getComplaints,
  updateComplaintPriority,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);

router.get('/', getComplaints);
router.post('/', authorize('student', 'admin'), uploadImages.array('images', 4), createComplaint);
router.get('/:id', getComplaintById);
router.patch(
  '/:id/status',
  authorize('staff', 'admin'),
  uploadImages.array('proofImages', 4),
  updateComplaintStatus
);
router.patch('/:id/assign', authorize('admin'), assignComplaint);
router.patch('/:id/priority', authorize('admin'), updateComplaintPriority);
router.delete('/:id', authorize('student', 'admin'), deleteComplaint);

export default router;
