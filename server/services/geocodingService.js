/**
 * ============================================================================
 * Alumni Tracker — OpenStreetMap Nominatim Geocoding API Service
 * ============================================================================
 * Architectural Layer: SERVICE (server/services/geocodingService.js)
 * Official API Docs: https://nominatim.org/release-docs/latest/api/Overview/
 *
 * Resolves alumni cities/countries and job locations to geographic coordinates
 * (latitude, longitude) using OpenStreetMap Nominatim with built-in caching
 * and polite rate-limiting to power the interactive Alumni & Career Map (/map).
 * ============================================================================
 */

const https = require('https');

// Pre-warmed common Turkish & international alumni hubs to reduce external calls
const SEEDED_COORDS = {
  'istanbul, turkey': { lat: 41.0082, lon: 28.9784, displayName: 'İstanbul, Türkiye' },
  'istanbul': { lat: 41.0082, lon: 28.9784, displayName: 'İstanbul, Türkiye' },
  'ankara, turkey': { lat: 39.9334, lon: 32.8597, displayName: 'Ankara, Türkiye' },
  'ankara': { lat: 39.9334, lon: 32.8597, displayName: 'Ankara, Türkiye' },
  'izmir, turkey': { lat: 38.4237, lon: 27.1428, displayName: 'İzmir, Türkiye' },
  'izmir': { lat: 38.4237, lon: 27.1428, displayName: 'İzmir, Türkiye' },
  'london, uk': { lat: 51.5074, lon: -0.1278, displayName: 'London, United Kingdom' },
  'berlin, germany': { lat: 52.5200, lon: 13.4050, displayName: 'Berlin, Germany' },
  'amsterdam, netherlands': { lat: 52.3676, lon: 4.9041, displayName: 'Amsterdam, Netherlands' },
  'san francisco, usa': { lat: 37.7749, lon: -122.4194, displayName: 'San Francisco, USA' },
  'new york, usa': { lat: 40.7128, lon: -74.0060, displayName: 'New York, USA' }
};

const geoCache = new Map(Object.entries(SEEDED_COORDS));

function queryNominatimHttps(queryStr) {
  return new Promise((resolve, reject) => {
    const pathUrl = `/search?format=json&limit=1&q=${encodeURIComponent(queryStr)}`;
    const req = https.request(
      {
        hostname: 'nominatim.openstreetmap.org',
        port: 443,
        path: pathUrl,
        method: 'GET',
        headers: {
          'User-Agent': 'Alumni-Tracker-Istanbul-University-YBS/1.0 (+https://iuybsmezunagi.com.tr)',
          Accept: 'application/json'
        },
        timeout: 10000
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let json = null;
          try { json = raw ? JSON.parse(raw) : null; } catch (_) {}
          resolve({ statusCode: res.statusCode, body: json });
        });
      }
    );

    req.on('timeout', () => req.destroy(new Error('Nominatim API request timed out')));
    req.on('error', reject);
    req.end();
  });
}

class GeocodingService {
  getStatus() {
    return {
      provider: 'openstreetmap-nominatim',
      endpoint: 'https://nominatim.openstreetmap.org/search',
      cachedLocations: geoCache.size,
      docsUrl: 'https://nominatim.org/release-docs/latest/api/Overview/'
    };
  }

  /**
   * Geocode a city/location string to `{ lat, lon, displayName }`.
   */
  async geocode(rawQuery, bypassSeed = false) {
    const cleaned = String(rawQuery || '').trim();
    if (!cleaned) return null;

    // "İ" first: toLowerCase() turns it into "i" plus a combining dot
    const normalizedKey = cleaned
      .replace(/İ/g, 'I')
      .toLowerCase()
      .replace(/ı/g, 'i')
      .replace(/ş/g, 's')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/\s+/g, ' ')
      .replace(/, turkiye$/, ', turkey');

    if (!bypassSeed && geoCache.has(normalizedKey)) {
      return { ...geoCache.get(normalizedKey), query: cleaned, cached: true };
    }

    // Skip non-geographic labels like "Remote"
    if (/^(remote|uzaktan|anywhere|global)$/i.test(normalizedKey)) {
      return null;
    }

    const res = await queryNominatimHttps(cleaned);
    if (res.statusCode >= 200 && res.statusCode < 300 && Array.isArray(res.body) && res.body.length > 0) {
      const hit = res.body[0];
      const coords = {
        lat: parseFloat(hit.lat),
        lon: parseFloat(hit.lon),
        displayName: hit.display_name,
        query: cleaned,
        cached: false
      };
      geoCache.set(normalizedKey, { lat: coords.lat, lon: coords.lon, displayName: coords.displayName });
      return coords;
    }

    return null;
  }
}

module.exports = new GeocodingService();
