/**
 * Sadə yaddaşda IP əsaslı limit — API açarının kvotasını və serveri
 * sui-istifadədən qoruyur. Əlavə paket tələb etmir.
 */
export function createRateLimiter({ windowMs, maxRequests }) {
  const hits = new Map(); // ip -> { count, resetAt }

  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(ip);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const entry = hits.get(req.ip);

    if (!entry || entry.resetAt <= now) {
      hits.set(req.ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > maxRequests) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: "Çox sorğu göndərdiniz. Bir az gözləyin." });
    }
    next();
  };
}
