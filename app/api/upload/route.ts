import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { getVendorAccessToken } from '@/lib/vendor-server';

const UPLOAD_FOLDER = '85gifts-vendors/products';

/**
 * Returns Cloudinary upload credentials only.
 * The image itself is posted from the browser straight to Cloudinary so the
 * request never hits Vercel's ~4.5MB function body limit.
 */
export async function POST() {
  try {
    const accessToken = await getVendorAccessToken();
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Unauthorized - No access token' },
        { status: 401 }
      );
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const useSignedUpload = !!(apiKey && apiSecret);

    if (!cloudName) {
      return NextResponse.json(
        { error: 'Cloudinary cloud name is missing' },
        { status: 500 }
      );
    }

    if (!useSignedUpload && !uploadPreset) {
      return NextResponse.json(
        {
          error:
            'Cloudinary upload preset is required for unsigned uploads. Please provide CLOUDINARY_UPLOAD_PRESET or use signed uploads with CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET',
        },
        { status: 500 }
      );
    }

    if (useSignedUpload && apiKey && apiSecret) {
      const timestamp = Math.round(Date.now() / 1000);
      const params: Record<string, string> = {
        folder: UPLOAD_FOLDER,
        timestamp: timestamp.toString(),
      };
      const paramsString = Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join('&');
      const signature = createHash('sha1')
        .update(paramsString + apiSecret)
        .digest('hex');

      return NextResponse.json({
        mode: 'signed',
        cloudName,
        apiKey,
        timestamp,
        signature,
        folder: UPLOAD_FOLDER,
      });
    }

    return NextResponse.json({
      mode: 'unsigned',
      cloudName,
      uploadPreset,
      folder: UPLOAD_FOLDER,
    });
  } catch (error) {
    console.error('Upload auth error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
