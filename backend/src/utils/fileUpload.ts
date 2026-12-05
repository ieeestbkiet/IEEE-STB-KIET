import multer from 'multer';
import { Request } from 'express';
import { uploadToCloudinary } from '../config/cloudinary';

// Memory storage so we stream buffers directly to Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'application/pdf',
    'video/mp4',
    'video/webm',
    'video/quicktime',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err: any = new Error(
      `Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WEBP, GIF, SVG, PDF, MP4, WEBM, MOV.`
    );
    err.status = 400;
    cb(err);
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max local/fallback upload size (large videos use direct Cloudinary upload)
  },
  fileFilter,
});

export const handleSingleUpload = async (
  file: Express.Multer.File,
  folder: string = 'general'
): Promise<string> => {
  const resourceType =
    file.mimetype === 'application/pdf'
      ? 'raw'
      : file.mimetype.startsWith('video/')
      ? 'video'
      : 'image';
  const result = await uploadToCloudinary(file.buffer, folder, resourceType);
  return result.secure_url;
};

