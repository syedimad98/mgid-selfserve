import { mgidAccountService } from '../services/mgid/mgidAccountService.js';
import { mgidMediaService } from '../services/mgid/mgidMediaService.js';
import { uploadImageBufferToS3 } from '../services/s3UploadService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadMedia = asyncHandler(async (req, res) => {
  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );
  const data = await mgidMediaService.uploadMedia(clientId, token, req.validated.body.url);
  res.status(201).json({ success: true, message: 'Media uploaded to MGID', data });
});

export const uploadMediaFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Image file is required', 'FILE_REQUIRED');
  }

  const { clientId, token } = await mgidAccountService.getAccountWithToken(
    req.user._id,
    req.validated.query.clientId
  );

  const publicUrl = await uploadImageBufferToS3({
    buffer: req.file.buffer,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype
  });

  const data = await mgidMediaService.uploadMedia(clientId, token, publicUrl);
  res.status(201).json({ success: true, message: 'Media file uploaded to S3 and MGID', data });
});
