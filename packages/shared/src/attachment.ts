import { z } from 'zod';

export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_CONTENT_TYPES = [
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
] as const;

export const requestUploadUrlSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  contentType: z.enum(ATTACHMENT_CONTENT_TYPES),
  size: z.number().int().positive().max(ATTACHMENT_MAX_BYTES),
});
export type RequestUploadUrlInput = z.infer<typeof requestUploadUrlSchema>;
