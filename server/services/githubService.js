/**
 * ============================================================================
 * Alumni Tracker — GitHub REST API Profile & Skills Enrichment Service
 * ============================================================================
 * Architectural Layer: SERVICE (server/services/githubService.js)
 * Official API Docs: https://docs.github.com/en/rest
 *
 * Fetches public developer profile metadata, repository counts, stars, and
 * primary programming languages from GitHub REST API v3 to enrich alumni
 * profiles and auto-suggest verified technical skills.
 * ============================================================================
 */

const https = require('https');

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const cache = new Map();

function getJsonHttps(urlStr) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const headers = {
      'User-Agent': 'Alumni-Tracker-Istanbul-University-YBS/1.0',
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };

    const token = String(process.env.GITHUB_TOKEN || '').trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: 443,
        path: parsed.pathname + parsed.search,
        method: 'GET',
        headers,
        timeout: 10000
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let json = null;
          try { json = raw ? JSON.parse(raw) : null; } catch (_) {}
          resolve({ statusCode: res.statusCode, headers: res.headers, body: json || raw });
        });
      }
    );

    req.on('timeout', () => req.destroy(new Error('GitHub API request timed out')));
    req.on('error', reject);
    req.end();
  });
}

class GitHubService {
  getStatus() {
    return {
      provider: 'github',
      authenticated: Boolean(process.env.GITHUB_TOKEN),
      rateLimitTier: process.env.GITHUB_TOKEN ? '5000 req/hr (PAT)' : '60 req/hr (Public)',
      docsUrl: 'https://docs.github.com/en/rest'
    };
  }

  /**
   * Fetch GitHub user profile + top repositories and extract unique languages as skills.
   */
  async fetchProfile(rawUsername) {
    const username = String(rawUsername || '')
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/^@/, '')
      .split('/')[0];

    if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
      const err = new Error('Geçerli bir GitHub kullanıcı adı giriniz (örn: mehmetrasid0).');
      err.statusCode = 400;
      throw err;
    }

    const cacheKey = username.toLowerCase();
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return { ...cached.data, cached: true };
    }

    const [userRes, reposRes] = await Promise.all([
      getJsonHttps(`https://api.github.com/users/${encodeURIComponent(username)}`),
      getJsonHttps(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`)
    ]);

    if (userRes.statusCode === 404) {
      const err = new Error(`GitHub kullanıcısı '${username}' bulunamadı.`);
      err.statusCode = 404;
      throw err;
    }

    if (userRes.statusCode < 200 || userRes.statusCode >= 300) {
      const err = new Error(`GitHub API hatası (${userRes.statusCode}): ${userRes.body?.message || 'İstek başarısız'}`);
      err.statusCode = userRes.statusCode || 502;
      throw err;
    }

    const u = userRes.body;
    const repos = Array.isArray(reposRes.body) ? reposRes.body : [];

    const langCounts = {};
    let totalStars = 0;

    const topRepos = repos
      .filter((r) => !r.fork)
      .slice(0, 6)
      .map((r) => {
        totalStars += Number(r.stargazers_count || 0);
        if (r.language) {
          langCounts[r.language] = (langCounts[r.language] || 0) + 1;
        }
        return {
          name: r.name,
          description: r.description || null,
          language: r.language || null,
          stars: Number(r.stargazers_count || 0),
          url: r.html_url,
          updatedAt: r.updated_at
        };
      });

    // Also count languages from remaining repos
    repos.slice(6).forEach((r) => {
      if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    });

    const extractedSkills = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([lang]) => lang);

    const result = {
      provider: 'github',
      username: u.login,
      name: u.name || u.login,
      avatarUrl: u.avatar_url,
      bio: u.bio || null,
      company: u.company ? String(u.company).replace(/^@/, '').trim() : null,
      location: u.location || null,
      profileUrl: u.html_url,
      publicRepos: Number(u.public_repos || 0),
      followers: Number(u.followers || 0),
      following: Number(u.following || 0),
      totalStars,
      extractedSkills,
      topRepos,
      cached: false
    };

    cache.set(cacheKey, { ts: Date.now(), data: result });
    return result;
  }
}

module.exports = new GitHubService();
