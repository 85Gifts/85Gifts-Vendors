/**
 * Cloudinary uploads go directly from the browser.
 * `/api/upload` only returns a signature (or unsigned preset) so large images
 * are not proxied through the Vercel function.
 */

export interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
}

type UploadAuth =
  | {
      mode: 'signed';
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
    }
  | {
      mode: 'unsigned';
      cloudName: string;
      uploadPreset: string;
      folder: string;
    };

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

let pendingAuth: Promise<UploadAuth> | null = null;

function cloudinaryErrorMessage(data: unknown): string {
  if (!data || typeof data !== 'object') return 'Failed to upload image';
  const error = (data as { error?: unknown }).error;
  if (typeof error === 'string' && error) return error;
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  return 'Failed to upload image';
}

async function requestUploadAuth(): Promise<UploadAuth> {
  const response = await fetch('/api/upload', { method: 'POST' });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = cloudinaryErrorMessage(data);
    throw new Error(
      message === 'Failed to upload image' ? 'Could not start image upload' : message
    );
  }

  return data as UploadAuth;
}

function getUploadAuth(): Promise<UploadAuth> {
  if (!pendingAuth) {
    pendingAuth = requestUploadAuth().finally(() => {
      pendingAuth = null;
    });
  }
  return pendingAuth;
}

/**
 * Upload a single image file directly to Cloudinary.
 * @param file - The image file to upload
 * @returns Promise with the uploaded image URL
 */
export async function uploadImageToCloudinary(file: File): Promise<string> {
  try {
    if (!file.type.startsWith('image/')) {
      throw new Error('File must be an image');
    }

    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('File size must be less than 20MB');
    }

    const auth = await getUploadAuth();
    const body = new FormData();
    body.append('file', file);
    body.append('folder', auth.folder);

    if (auth.mode === 'signed') {
      body.append('api_key', auth.apiKey);
      body.append('timestamp', String(auth.timestamp));
      body.append('signature', auth.signature);
    } else {
      body.append('upload_preset', auth.uploadPreset);
    }

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${auth.cloudName}/image/upload`,
      { method: 'POST', body }
    );

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(cloudinaryErrorMessage(data));
    }

    const secureUrl = (data as { secure_url?: string } | null)?.secure_url;
    if (!secureUrl) {
      throw new Error('Upload did not return an image URL');
    }

    return secureUrl;
  } catch (error) {
    console.error('Error uploading image to Cloudinary:', error);
    throw error;
  }
}

/**
 * Upload multiple image files to Cloudinary
 * @param files - Array of image files to upload
 * @returns Promise with array of uploaded image URLs
 */
export async function uploadMultipleImagesToCloudinary(
  files: File[]
): Promise<string[]> {
  try {
    const uploadPromises = files.map((file) => uploadImageToCloudinary(file));
    return await Promise.all(uploadPromises);
  } catch (error) {
    console.error('Error uploading multiple images to Cloudinary:', error);
    throw error;
  }
}

/**
 * Validate image file
 * @param file - The file to validate
 * @param maxSizeMB - Maximum file size in MB (default: 5)
 * @returns Error message if invalid, null if valid
 */
export function validateImageFile(
  file: File,
  maxSizeMB: number = 5
): string | null {
  if (!file.type.startsWith('image/')) {
    return 'File must be an image';
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return `Image size must be less than ${maxSizeMB}MB`;
  }

  return null;
}
