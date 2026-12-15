/**
 * Small in-memory limiter for the login, OTP and password reset endpoints.
 * One app process runs in production, so a shared store is not needed.
 */
function rateLimit({ windowMs, max, key }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const k = key(req);
    const now = Date.now();
    let entry = hits.get(k);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(k, entry);
    }
    entry.count += 1;
    if (entry.count <= max) return next();

    const minutes = Math.ceil((entry.resetAt - now) / 60000);
    res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
    res.locals.errorReason = 'Rate limit exceeded';
    return res.status(429).json({
      success: false,
      error: `Çok fazla deneme yapıldı. ${minutes} dakika sonra tekrar deneyin.`
    });
  };
}

const WINDOW = 15 * 60 * 1000;
const emailOf = (req) => String((req.body && req.body.email) || '').trim().toLowerCase();

module.exports = {
  rateLimit,
  // Per account, so one attacker cannot try passwords or codes without end
  limitLogin: rateLimit({ windowMs: WINDOW, max: 10, key: (req) => `${req.ip}|${emailOf(req)}` }),
  limitCodeCheck: rateLimit({ windowMs: WINDOW, max: 15, key: emailOf }),
  limitCodeSend: rateLimit({ windowMs: WINDOW, max: 5, key: emailOf }),
  // Per address, so nobody can mail codes to a long list of people
  limitCodeSendByIp: rateLimit({ windowMs: WINDOW, max: 40, key: (req) => req.ip })
};
