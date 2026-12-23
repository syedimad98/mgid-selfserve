import { Router } from 'express';
import multer from 'multer';
import * as mediaController from '../controllers/mediaController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/requestValidation.js';
import { ApiError } from '../utils/ApiError.js';
import { clientIdQuerySchema } from '../validators/commonValidators.js';
import { uploadMediaSchema } from '../validators/teaserValidators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only image files are allowed', 'INVALID_FILE_TYPE'));
    }
  }
});

const router = Router();

router.use(authenticateJwt);

router.post(
  '/',
  validateRequest({ query: clientIdQuerySchema, body: uploadMediaSchema }),
  mediaController.uploadMedia
);

router.post(
  '/upload-file',
  validateRequest({ query: clientIdQuerySchema }),
  upload.single('file'),
  mediaController.uploadMediaFile
);

export default router;
