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
const DAY = 24 * 60 * 60 * 1000;
const emailOf = (req) => String((req.body && req.body.email) || '').trim().toLowerCase();
const sourceAndEmail = (req) => `${req.ip}|${emailOf(req)}`;

// Per address, so nobody can mail codes to a long list of people
const limitCodeSendByIp = rateLimit({ windowMs: WINDOW, max: 40, key: (req) => req.ip });

/**
 * Limits for one kind of code mail. Each kind counts on its own, so registration attempts
 * can never use up the password reset codes of an account.
 * One source gets 5 codes in 15 minutes and 8 a day. All sources together get 20 a day: with 5 tries
 * per code that is 100 guesses in a million. Filling it takes several addresses and only delays a new
 * code; signing in with the password still works.
 */
const codeLimits = () => [
  limitCodeSendByIp,
  rateLimit({ windowMs: WINDOW, max: 5, key: sourceAndEmail }),
  rateLimit({ windowMs: DAY, max: 8, key: sourceAndEmail }),
  rateLimit({ windowMs: DAY, max: 20, key: emailOf })
];

module.exports = {
  rateLimit,
  // Source + account: a stranger can only use up their own tries, never lock the real owner out.
  // Each code also dies after 5 wrong tries, whatever the source (verificationService).
  limitLogin: rateLimit({ windowMs: WINDOW, max: 10, key: sourceAndEmail }),
  limitCodeCheck: rateLimit({ windowMs: WINDOW, max: 15, key: sourceAndEmail }),
  limitRegisterCode: codeLimits(),
  limitResetCode: codeLimits(),
  limitEmailChangeCode: codeLimits()
};
