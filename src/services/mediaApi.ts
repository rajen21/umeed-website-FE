import apiClient from '../lib/apiClient';

const BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/api$/, '') ||
  'http://localhost:3001';

export const MAX_MEDIA_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB (matches backend)

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
] as const;

export const ALLOWED_MEDIA_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  'video/mp4',
  'video/webm',
  'application/pdf',
] as const;

export const IMAGE_UPLOAD_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(',');
export const DOCUMENT_UPLOAD_ACCEPT = [
  'application/pdf',
  ...ALLOWED_IMAGE_MIME_TYPES,
].join(',');

/**
 * Validates file type and size before uploading, matching backend limits.
 */
export function validateMediaFile(
  file: File | Blob,
  allowedTypes: readonly string[] = ALLOWED_MEDIA_MIME_TYPES,
): void {
  if (file.size > MAX_MEDIA_FILE_SIZE_BYTES) {
    throw new Error('File too large. Maximum size is 10MB.');
  }

  if (!file.type || !allowedTypes.includes(file.type)) {
    const isImageOnly =
      allowedTypes.length === ALLOWED_IMAGE_MIME_TYPES.length &&
      ALLOWED_IMAGE_MIME_TYPES.every((t) => allowedTypes.includes(t));
    throw new Error(
      isImageOnly
        ? 'Invalid file type. Only JPEG, PNG, GIF, and WEBP images are allowed.'
        : 'Invalid file type. Only images, videos, and PDFs are allowed.',
    );
  }
}

export interface MediaItem {
  id: string;
  url: string;
  type?: string;
  caption?: string | null;
  filename?: string | null;
  mimetype?: string | null;
  size?: number | null;
}

export const mediaApi = {
  upload: async (
    file: File | Blob,
    caption?: string,
    folder?: string,
  ): Promise<MediaItem> => {
    validateMediaFile(file);

    const formData = new FormData();
    if (file instanceof File) {
      formData.append('file', file);
    } else {
      const ext = file.type === 'image/png' ? 'png' : 'jpg';
      const fallbackName =
        caption && /\.[a-z0-9]+$/i.test(caption) ? caption : `upload.${ext}`;
      formData.append('file', file, fallbackName);
    }
    if (caption) formData.append('caption', caption);
    if (folder) formData.append('folder', folder);

    const { data } = await apiClient.post<MediaItem>(
      '/media/upload',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return data;
  },

  getPublicUrl: (path: string): string => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    if (path.startsWith('/uploads')) return `${BASE_URL}${path}`;
    return `${BASE_URL}/uploads/${path}`;
  },

  remove: (id: string) => apiClient.delete(`/media/${id}`).then((r) => r.data),
};
