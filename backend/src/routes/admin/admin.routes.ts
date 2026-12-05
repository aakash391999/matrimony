import { Router } from 'express';
import {
  approvePhotoController,
  createMasterDataController,
  deleteMasterDataController,
  getAnalyticsController,
  getPendingVerificationsController,
  getUnapprovedPhotosController,
  getUserByIdController,
  introduceMatchController,
  listAuditLogsController,
  listMasterDataController,
  listUsersController,
  reviewVerificationController,
  updateMasterDataController,
  updateUserStatusController,
  updateUserTierController,
  updateUserVerificationController,
} from '../../controllers/admin/index.js';
import {
  adminOnly,
  authenticateJWT,
  requireRole,
  validate,
} from '../../middlewares/index.js';
import {
  approvePhotoSchema,
  createMasterDataSchema,
  introduceMatchSchema,
  listAuditLogsSchema,
  listMasterDataSchema,
  listUsersSchema,
  masterDataIdParamSchema,
  paginationOnlySchema,
  reviewVerificationSchema,
  updateMasterDataSchema,
  updateUserStatusSchema,
  updateUserTierSchema,
  updateUserVerificationSchema,
  userIdParamSchema,
} from './admin.validation.js';

export const adminRouter = Router();

const staffReadOnly = requireRole(['admin', 'superadmin', 'moderator', 'concierge']);
const moderationStaff = requireRole(['admin', 'superadmin', 'moderator']);

// All admin routes require JWT authentication and at least staff role.
adminRouter.use(authenticateJWT);
adminRouter.use(staffReadOnly);

// 1. Dashboard Analytics
adminRouter.get('/analytics', staffReadOnly, getAnalyticsController);

// 2. Verification & Moderation Desk (moderators, admins, superadmins)
adminRouter.get(
  '/verifications/pending',
  moderationStaff,
  validate(paginationOnlySchema),
  getPendingVerificationsController
);
adminRouter.post(
  '/verifications/:userId/review',
  moderationStaff,
  validate(reviewVerificationSchema),
  reviewVerificationController
);
adminRouter.get(
  '/photos/unapproved',
  moderationStaff,
  validate(paginationOnlySchema),
  getUnapprovedPhotosController
);
adminRouter.post(
  '/photos/:userId/:photoId/approve',
  moderationStaff,
  validate(approvePhotoSchema),
  approvePhotoController
);

// 3. User & Membership Management
adminRouter.get(
  '/users',
  staffReadOnly,
  validate(listUsersSchema),
  listUsersController
);
adminRouter.get(
  '/users/:userId',
  staffReadOnly,
  validate(userIdParamSchema),
  getUserByIdController
);
adminRouter.patch(
  '/users/:userId/status',
  moderationStaff,
  validate(updateUserStatusSchema),
  updateUserStatusController
);
adminRouter.patch(
  '/users/:userId/tier',
  adminOnly,
  validate(updateUserTierSchema),
  updateUserTierController
);
adminRouter.patch(
  '/users/:userId/verification',
  moderationStaff,
  validate(updateUserVerificationSchema),
  updateUserVerificationController
);

// 4. Master Data Management
adminRouter.get(
  '/master-data',
  staffReadOnly,
  validate(listMasterDataSchema),
  listMasterDataController
);
adminRouter.post(
  '/master-data',
  adminOnly,
  validate(createMasterDataSchema),
  createMasterDataController
);
adminRouter.put(
  '/master-data/:id',
  adminOnly,
  validate(updateMasterDataSchema),
  updateMasterDataController
);
adminRouter.delete(
  '/master-data/:id',
  adminOnly,
  validate(masterDataIdParamSchema),
  deleteMasterDataController
);

// 5. Concierge Match Facilitator
adminRouter.post(
  '/concierge/introduce',
  adminOnly,
  validate(introduceMatchSchema),
  introduceMatchController
);

// 6. Audit Logs
adminRouter.get(
  '/audit-logs',
  moderationStaff,
  validate(listAuditLogsSchema),
  listAuditLogsController
);
