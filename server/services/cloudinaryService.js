/**
 * ============================================================================
 * Alumni Tracker — Cloudinary Media & Upload API Service
 * ============================================================================
 * Architectural Layer: SERVICE (server/services/cloudinaryService.js)
 * Official API Docs: https://cloudinary.com/documentation/image_upload_api_reference
 *
 * Uses Node.js built-in `crypto` (SHA-1 signed upload) and `https` with zero
 * external SDK dependencies. Supports:
 *   - Profile photo upload (`resource_type=image`) with squircle face-crop URL
 *   - Resume / CV PDF upload (`resource_type=raw` or `auto`)
 *   - Safe local disk fallback (`server/public/uploads/`) when CLOUDINARY_*
 *     credentials are not yet configured in `.env`.
 * ============================================================================
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const https = require('https');

const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');

function getConfig() {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
  const folder = String(process.env.CLOUDINARY_FOLDER || 'alumni-tracker').trim();

  const configured = Boolean(cloudName && apiKey && apiSecret);
  const endpoint = configured
    ? `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`
    : 'https://api.cloudinary.com/v1_1/{CLOUDINARY_CLOUD_NAME}/auto/upload';

  return {
    provider: 'cloudinary',
    cloudName,
    apiKey,
    apiSecret,
    folder,
    configured,
    endpoint
  };
}

function generateSignature(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(sorted + apiSecret).digest('hex');
}

function postFormUrlEncoded(urlStr, fields) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const body = new URLSearchParams(fields).toString();

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body)
        },
        timeout: 15000
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let json = null;
          try { json = raw ? JSON.parse(raw) : null; } catch (_) {}
          resolve({ statusCode: res.statusCode, body: json || raw });
        });
      }
    );

    req.on('timeout', () => req.destroy(new Error('Cloudinary upload timed out after 15s')));
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function buildFaceCropUrl(secureUrl) {
  if (!secureUrl || !secureUrl.includes('/upload/')) return secureUrl;
  return secureUrl.replace('/upload/', '/upload/c_thumb,g_face,w_320,h_320,q_auto,f_auto/');
}

class CloudinaryService {
  getStatus() {
    const cfg = getConfig();
    return {
      provider: cfg.provider,
      configured: cfg.configured,
      cloudName: cfg.cloudName || null,
      folder: cfg.folder,
      endpoint: cfg.endpoint,
      fallbackMode: cfg.configured ? 'cdn' : 'local_uploads',
      docsUrl: 'https://cloudinary.com/documentation/image_upload_api_reference'
    };
  }

  /**
   * Upload a Buffer (image or PDF) to Cloudinary CDN via signed Upload API,
   * or persist to `server/public/uploads/` when credentials are not configured.
   */
  async uploadFile({ buffer, originalName, mimeType, subfolder = 'avatars', userId = 'guest' }) {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
      const err = new Error('Uploaded file buffer is empty');
      err.statusCode = 400;
      throw err;
    }

    const cfg = getConfig();
    const isImage = String(mimeType || '').startsWith('image/');

    // CDN links are open to anyone who has them, so CVs always stay on our own guarded storage
    if (cfg.configured && subfolder !== 'resumes') {
      const timestamp = Math.floor(Date.now() / 1000);
      const targetFolder = `${cfg.folder}/${subfolder}`;
      const signParams = { folder: targetFolder, timestamp };
      const signature = generateSignature(signParams, cfg.apiSecret);
      const dataUri = `data:${mimeType || 'application/octet-stream'};base64,${buffer.toString('base64')}`;

      const res = await postFormUrlEncoded(cfg.endpoint, {
        file: dataUri,
        api_key: cfg.apiKey,
        timestamp: String(timestamp),
        folder: targetFolder,
        signature
      });

      if (res.statusCode >= 200 && res.statusCode < 300 && res.body && res.body.secure_url) {
        return {
          provider: 'cloudinary',
          mode: 'cdn',
          url: isImage ? buildFaceCropUrl(res.body.secure_url) : res.body.secure_url,
          originalUrl: res.body.secure_url,
          publicId: res.body.public_id,
          format: res.body.format,
          bytes: res.body.bytes
        };
      }

      const detail = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
      const err = new Error(`Cloudinary API error (${res.statusCode}): ${detail}`);
      err.statusCode = res.statusCode || 502;
      throw err;
    }

    // Local fallback storage when CLOUDINARY_* keys are not yet configured
    const subDir = path.join(uploadsDir, subfolder);
    if (!fs.existsSync(subDir)) {
      fs.mkdirSync(subDir, { recursive: true });
    }
    // Extension comes from the validated MIME type, never from the client's file name
    const extByMime = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'application/pdf': '.pdf' };
    const filename = `${userId}-${crypto.randomBytes(12).toString('hex')}${extByMime[mimeType] || '.bin'}`;
    fs.writeFileSync(path.join(subDir, filename), buffer);

    return {
      provider: 'cloudinary',
      mode: 'local_fallback',
      url: `/uploads/${subfolder}/${filename}`,
      originalUrl: `/uploads/${subfolder}/${filename}`,
      bytes: buffer.length,
      note: 'Stored on the server under /uploads/.'
    };
  }
}

module.exports = new CloudinaryService();
