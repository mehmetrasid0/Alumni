/**
 * ============================================================================
 * Alumni Tracker — External API Integrations Controller
 * ============================================================================
 * Architectural Layer: CONTROLLER (REST API Handlers for External Providers)
 * Base Path: /api/integrations
 *
 * Exposes unified endpoints for:
 *   1. Cloudinary Media & Upload API (Profile photos & CV PDFs)
 *   2. GitHub REST API (Profile enrichment & skills auto-sync)
 *   3. OpenStreetMap Nominatim Geocoding API (Alumni & Career Map)
 *   4. Mailtrap Email API (Status summary)
 * ============================================================================
 */

const db = require('../db');
const User = require('../models/User');
const JobPosting = require('../models/JobPosting');
const cloudinaryService = require('../services/cloudinaryService');
const githubService = require('../services/githubService');
const geocodingService = require('../services/geocodingService');
const mailService = require('../services/mailService');

let avatarColumnReady = false;

/** The browser's MIME type is only a claim; check the first bytes of the file. */
function detectType(buffer) {
  const hex = buffer.subarray(0, 4).toString('hex');
  const ascii = buffer.subarray(0, 12).toString('latin1');
  if (ascii.startsWith('%PDF-')) return 'application/pdf';
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex === '89504e47') return 'image/png';
  if (ascii.startsWith('GIF8')) return 'image/gif';
  if (ascii.startsWith('RIFF') && ascii.slice(8) === 'WEBP') return 'image/webp';
  return null;
}

async function ensureAvatarColumn() {
  if (avatarColumnReady) return;
  await db.query(`ALTER TABLE alumni_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)`);
  avatarColumnReady = true;
}

class ApiIntegrationController {
  /**
   * [GET /api/integrations/status]
   * Public status overview of all integrated external API services.
   */
  async status(req, res) {
    return res.status(200).json({
      success: true,
      services: {
        mailtrap: mailService.getStatus(),
        cloudinary: cloudinaryService.getStatus(),
        github: githubService.getStatus(),
        nominatim: geocodingService.getStatus()
      }
    });
  }

  /**
   * [POST /api/integrations/media/upload]
   * Upload profile avatar or CV document via Cloudinary Upload API (with local fallback).
   */
  async uploadMedia(req, res) {
    try {
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({
          success: false,
          error: 'Lütfen yüklemek için bir dosya (file) seçiniz.'
        });
      }

      const uploadType = String((req.body && req.body.type) || 'avatar').trim().toLowerCase();
      const subfolder = uploadType === 'resume' || uploadType === 'cv' ? 'resumes' : 'avatars';

      const mimeType = detectType(req.file.buffer);
      const allowed = subfolder === 'resumes' ? mimeType === 'application/pdf' : String(mimeType).startsWith('image/');
      if (!allowed) {
        return res.status(400).json({
          success: false,
          error: subfolder === 'resumes'
            ? 'CV yalnızca PDF olarak yüklenebilir.'
            : 'Profil fotoğrafı JPG, PNG, WEBP ya da GIF olmalıdır.'
        });
      }

      const result = await cloudinaryService.uploadFile({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType,
        subfolder,
        userId: req.authUser ? req.authUser.id : 'guest'
      });

      // Persist avatar_url on the authenticated user's profile when uploading an avatar
      if (subfolder === 'avatars' && req.authUser && req.authUser.id) {
        await ensureAvatarColumn();
        await db.query(
          `UPDATE alumni_profiles SET avatar_url = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2`,
          [result.url, req.authUser.id]
        );
      }

      return res.status(201).json({
        success: true,
        message: subfolder === 'avatars'
          ? 'Profil fotoğrafınız güncellendi.'
          : 'Dosyanız yüklendi.',
        data: result
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || 'Dosya yükleme sırasında hata oluştu.'
      });
    }
  }

  /**
   * [GET /api/integrations/github/:username]
   * Fetch live developer profile, top repositories, and language skills from GitHub REST API.
   */
  async getGitHubProfile(req, res) {
    try {
      const profile = await githubService.fetchProfile(req.params.username);
      return res.status(200).json({
        success: true,
        data: profile
      });
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        success: false,
        error: err.message || 'GitHub profili alınamadı.'
      });
    }
  }

  /**
   * [POST /api/integrations/github/sync]
   * Sync GitHub extracted programming languages (skills) & optional avatar into the signed-in user's profile.
   */
  async syncGitHubProfile(req, res) {
    try {
      const username = req.body && req.body.username ? String(req.body.username).trim() : '';
      const gh = await githubService.fetchProfile(username);
      const currentUser = await User.findById(req.authUser.id);
      if (!currentUser) {
        return res.status(404).json({ success: false, error: 'Kullanıcı profili bulunamadı.' });
      }

      const existingSkills = Array.isArray(currentUser.skills) ? currentUser.skills : [];
      const mergedSkills = Array.from(new Set([...existingSkills, ...gh.extractedSkills])).slice(0, 15);

      const updatedUser = await User.update(
        currentUser.userId,
        {
          skills: mergedSkills,
          ...(req.body.syncCompany && gh.company ? { company: gh.company } : {})
        },
        true
      );

      await ensureAvatarColumn();
      const extraSets = [];
      const extraParams = [];
      let pIdx = 1;

      if (req.body.syncAvatar && gh.avatarUrl) {
        extraSets.push(`avatar_url = $${pIdx++}`);
        extraParams.push(gh.avatarUrl);
      }
      if (req.body.syncBio && gh.bio) {
        extraSets.push(`bio = $${pIdx++}`);
        extraParams.push(gh.bio);
      }
      if (req.body.syncLocation && gh.location) {
        extraSets.push(`city = $${pIdx++}`);
        extraParams.push(gh.location.split(',')[0].trim());
      }

      if (extraSets.length > 0) {
        extraSets.push('updated_at = CURRENT_TIMESTAMP');
        extraParams.push(currentUser.userId);
        await db.query(
          `UPDATE alumni_profiles SET ${extraSets.join(', ')} WHERE user_id = $${pIdx}`,
          extraParams
        );
      }

      const freshUser = await User.findById(currentUser.userId);

      return res.status(200).json({
        success: true,
        message: `GitHub (@${gh.username}) profili ve ${gh.extractedSkills.length} yetkinlik eşitlendi.`,
        github: gh,
        user: freshUser || updatedUser
      });
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        success: false,
        error: err.message || 'GitHub senkronizasyonu başarısız.'
      });
    }
  }

  /**
   * [GET /api/integrations/geocode?q=Istanbul,Turkey]
   * Geocode a location string via OpenStreetMap Nominatim API.
   */
  async geocodeLocation(req, res) {
    try {
      const q = req.query.q || req.query.location || '';
      if (!String(q).trim()) {
        return res.status(400).json({ success: false, error: 'Query parameter ?q= is required' });
      }
      const coords = await geocodingService.geocode(q, req.query.live === '1');
      if (!coords) {
        return res.status(404).json({ success: false, error: `'${q}' konumu için koordinat bulunamadı.` });
      }
      return res.status(200).json({ success: true, data: coords });
    } catch (err) {
      return res.status(502).json({ success: false, error: err.message || 'Geocoding isteği başarısız.' });
    }
  }

  /**
   * [GET /api/integrations/map-data]
   * Build clustered geographic map pins for all Alumni cities and active Job Postings.
   */
  async getMapData(req, res) {
    try {
      const [users, jobs] = await Promise.all([
        User.findAll({ userRole: 'alumni' }),
        JobPosting.findAll({ status: 'active' })
      ]);

      const alumniBuckets = new Map();
      for (const u of users) {
        const city = (u.city || '').trim();
        if (!city) continue; // şehri bilinmeyen mezun haritada uydurma bir yere konmaz
        const country = /^international$/i.test(u.country || '') ? '' : (u.country || '').trim();
        const label = country ? `${city}, ${country}` : city;
        const key = label.toLowerCase();
        if (!alumniBuckets.has(key)) {
          alumniBuckets.set(key, { label, city, country, count: 0, members: [] });
        }
        const bucket = alumniBuckets.get(key);
        bucket.count += 1;
        bucket.members.push({
          id: u.id,
          name: u.name,
          role: u.role,
          company: u.company,
          department: u.department,
          graduationYear: u.graduationYear
        });
      }

      const jobBuckets = new Map();
      for (const j of jobs) {
        const loc = (j.location || '').trim();
        if (!loc || /remote|uzaktan/i.test(loc)) continue;
        const key = loc.toLowerCase();
        if (!jobBuckets.has(key)) {
          jobBuckets.set(key, { label: loc, count: 0, jobs: [] });
        }
        const bucket = jobBuckets.get(key);
        bucket.count += 1;
        bucket.jobs.push({
          id: j.id,
          title: j.title,
          companyName: j.companyName,
          workMode: j.workMode
        });
      }

      // One slow or failed lookup must not take the whole map down
      const safeGeocode = async (label) => {
        try {
          return await geocodingService.geocode(label);
        } catch (geoErr) {
          console.error(`[MapData] Geocoding failed for "${label}":`, geoErr.message);
          return null;
        }
      };

      const alumniPoints = [];
      for (const bucket of alumniBuckets.values()) {
        const coords = await safeGeocode(bucket.label);
        if (coords) {
          alumniPoints.push({ ...bucket, lat: coords.lat, lon: coords.lon, displayName: coords.displayName });
        }
      }

      const jobPoints = [];
      for (const bucket of jobBuckets.values()) {
        const coords = await safeGeocode(bucket.label);
        if (coords) {
          jobPoints.push({ ...bucket, lat: coords.lat, lon: coords.lon, displayName: coords.displayName });
        }
      }

      return res.status(200).json({
        success: true,
        provider: 'openstreetmap-nominatim',
        summary: {
          totalAlumniMapped: alumniPoints.reduce((s, p) => s + p.count, 0),
          alumniLocations: alumniPoints.length,
          totalJobsMapped: jobPoints.reduce((s, p) => s + p.count, 0),
          jobLocations: jobPoints.length
        },
        alumniPoints,
        jobPoints
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Harita verileri oluşturulamadı.'
      });
    }
  }
}

module.exports = new ApiIntegrationController();
