import crypto from 'crypto';
import type { ExifExtractedDetails } from '../../src/types/verification.ts';

export type SupportedImageFormat = 'JPEG' | 'PNG' | 'WEBP' | 'GIF' | 'BMP' | 'TIFF';

export interface ImageIntegrityResult {
  valid: boolean;
  error?: string;
  detectedFormat?: SupportedImageFormat;
  canonicalMimeType?: string;
  byteLength: number;
  sha256?: string;
  perceptualFingerprint?: string;
  metadata?: {
    hasExif: boolean;
    hasXmp: boolean;
    hasC2pa: boolean;
    softwareHints: string[];
    exifDetails: ExifExtractedDetails;
    summaryTitle: string;
    summaryDetail: string;
  };
}

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export function detectImageFormatFromMagicBytes(buf: Buffer): {
  format?: SupportedImageFormat;
  mimeType?: string;
} {
  if (buf.length < 12) return {};

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { format: 'JPEG', mimeType: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { format: 'PNG', mimeType: 'image/png' };
  }
  // GIF: GIF87a / GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return { format: 'GIF', mimeType: 'image/gif' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { format: 'WEBP', mimeType: 'image/webp' };
  }
  // BMP: 42 4D ("BM")
  if (buf[0] === 0x42 && buf[1] === 0x4d) {
    return { format: 'BMP', mimeType: 'image/bmp' };
  }
  // TIFF: II*\0 (little endian) or MM\0* (big endian)
  if (
    (buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 0x2a && buf[3] === 0x00) ||
    (buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0x00 && buf[3] === 0x2a)
  ) {
    return { format: 'TIFF', mimeType: 'image/tiff' };
  }

  return {};
}

/**
 * Computes a deterministic 64-bit structural byte-distribution fingerprint alongside SHA-256
 * so exact and near-identical file payloads can be tracked cleanly.
 */
function computeStructuralFingerprint(buf: Buffer): string {
  const buckets = new Float64Array(64);
  const step = Math.max(1, Math.floor(buf.length / 64));
  let total = 0;
  for (let i = 0; i < 64; i++) {
    const start = i * step;
    const end = Math.min(buf.length, start + step);
    let sum = 0;
    for (let j = start; j < end; j++) {
      sum += buf[j];
    }
    buckets[i] = end > start ? sum / (end - start) : 0;
    total += buckets[i];
  }
  const mean = total / 64;
  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    let nibble = 0;
    for (let b = 0; b < 4; b++) {
      if (buckets[i + b] >= mean) nibble |= 1 << (3 - b);
    }
    hex += nibble.toString(16);
  }
  return `fp64:${hex}`;
}

function extractExifIndicators(ascii: string, hasExif: boolean): ExifExtractedDetails {
  if (!hasExif) {
    return {
      gpsPresent: false,
      gpsSummary: 'No embedded EXIF GPS coordinates found in image headers.',
    };
  }

  const cameraMakes = ['Apple', 'Canon', 'Nikon', 'SONY', 'Sony', 'FUJIFILM', 'Google', 'Samsung', 'Leica', 'Panasonic', 'OLYMPUS', 'PENTAX'];
  const cameraMake = cameraMakes.find((m) => ascii.includes(m));

  // Match typical EXIF timestamp format YYYY:MM:DD HH:MM:SS
  const dateMatch = ascii.match(/\b(19\d{2}|20\d{2}):(0[1-9]|1[0-2]):(0[1-9]|[12]\d|3[01])\s([01]\d|2[0-3]):[0-5]\d:[0-5]\d\b/);
  const dateTimeOriginal = dateMatch ? dateMatch[0] : undefined;

  // Match common camera model strings near EXIF block
  const modelMatch = ascii.match(/\b(iPhone\s[\w\s]{2,18}|Pixel\s[\w\s]{1,12}|Canon EOS[\w\s-]{1,18}|NIKON\s[\w\s-]{1,16}|ILCE-[\w-]+|SM-[A-Z0-9]+|X-T\d+)\b/);
  const cameraModel = modelMatch ? modelMatch[0].trim() : undefined;

  // Detect EXIF GPS IFD tags (WGS-84 / GPSVersionID / N/S/E/W markers in GPS block)
  const gpsPresent =
    ascii.includes('WGS-84') ||
    ascii.includes('GPSLatitude') ||
    ascii.includes('exif:GPS');

  return {
    cameraMake,
    cameraModel,
    dateTimeOriginal,
    gpsPresent,
    gpsSummary: gpsPresent
      ? 'GPS metadata tags detected in embedded EXIF/XMP headers.'
      : 'EXIF block present, but no embedded GPS coordinates were found.',
  };
}

export function inspectImageMetadata(buf: Buffer, format: SupportedImageFormat): {
  hasExif: boolean;
  hasXmp: boolean;
  hasC2pa: boolean;
  softwareHints: string[];
  exifDetails: ExifExtractedDetails;
  summaryTitle: string;
  summaryDetail: string;
} {
  // Inspect first 128 KB + trailing 32 KB (where EXIF, XMP, PNG tEXt, and JUMBF/C2PA boxes live)
  const headSlice = buf.subarray(0, Math.min(buf.length, 131072));
  const tailSlice = buf.length > 131072 ? buf.subarray(Math.max(131072, buf.length - 32768)) : Buffer.alloc(0);
  const ascii = Buffer.concat([headSlice, tailSlice]).toString('latin1');

  const hasExif = ascii.includes('Exif\u0000\u0000') || ascii.includes('eXIf');
  const hasXmp = ascii.includes('http://ns.adobe.com/xap/1.0/') || ascii.includes('<x:xmpmeta');
  const hasC2pa =
    ascii.includes('c2pa') || (ascii.includes('jumb') && ascii.includes('urn:uuid:63327061'));

  const knownTools = [
    'Adobe Photoshop',
    'Lightroom',
    'GIMP',
    'Canva',
    'Midjourney',
    'DALL-E',
    'Stable Diffusion',
    'ComfyUI',
    'AUTOMATIC1111',
    'OpenAI',
    'Google',
    'Apple',
    'Canon',
    'Nikon',
    'Sony',
    'FUJIFILM',
    'Leica',
    'Samsung',
  ];

  const softwareHints: string[] = [];
  for (const marker of knownTools) {
    if (ascii.includes(marker)) {
      softwareHints.push(marker);
    }
  }

  const exifDetails = extractExifIndicators(ascii, hasExif);

  const foundParts: string[] = [];
  if (hasC2pa) foundParts.push('C2PA Content Credentials box detected');
  if (hasExif) foundParts.push('EXIF header present');
  if (hasXmp) foundParts.push('XMP metadata present');
  if (exifDetails.cameraModel) foundParts.push(`Camera: ${exifDetails.cameraModel}`);
  if (exifDetails.dateTimeOriginal) foundParts.push(`Captured: ${exifDetails.dateTimeOriginal}`);
  if (softwareHints.length > 0) foundParts.push(`Markers: ${softwareHints.slice(0, 4).join(', ')}`);

  if (foundParts.length === 0) {
    return {
      hasExif,
      hasXmp,
      hasC2pa,
      softwareHints,
      exifDetails,
      summaryTitle: `${format} · No EXIF or C2PA metadata found`,
      summaryDetail:
        'Embedded camera EXIF and C2PA provenance headers are absent. Missing metadata is common after messaging forwards, screenshots, or web re-encoding and is never proof of fabrication on its own.',
    };
  }

  return {
    hasExif,
    hasXmp,
    hasC2pa,
    softwareHints,
    exifDetails,
    summaryTitle: `${format} · ${hasC2pa ? 'C2PA & Metadata Found' : hasExif ? 'EXIF Metadata Present' : 'Embedded Metadata Present'}`,
    summaryDetail: foundParts.join(' · ') + '.',
  };
}

export function validateBase64Image(rawBase64: string): ImageIntegrityResult {
  const cleaned = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
  if (!cleaned || !/^[A-Za-z0-9+/=\s]+$/.test(cleaned)) {
    return {
      valid: false,
      byteLength: 0,
      error: 'Uploaded image payload is corrupted or not valid base64 data.',
    };
  }

  const buf = Buffer.from(cleaned, 'base64');
  if (buf.length === 0) {
    return {
      valid: false,
      byteLength: 0,
      error: 'Uploaded image file is empty.',
    };
  }

  if (buf.length > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      byteLength: buf.length,
      error: 'Image file exceeds the 10 MB maximum upload size.',
    };
  }

  const detected = detectImageFormatFromMagicBytes(buf);
  if (!detected.format || !detected.mimeType) {
    return {
      valid: false,
      byteLength: buf.length,
      error:
        'File signature check failed. Please upload a valid, uncorrupted JPG, PNG, WEBP, GIF, BMP, or TIFF image.',
    };
  }

  const metadata = inspectImageMetadata(buf, detected.format);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const perceptualFingerprint = computeStructuralFingerprint(buf);

  return {
    valid: true,
    detectedFormat: detected.format,
    canonicalMimeType: detected.mimeType,
    byteLength: buf.length,
    sha256,
    perceptualFingerprint,
    metadata,
  };
}
