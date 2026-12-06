'use strict'

// Limite de peticiones por IP en memoria (una instancia). Detras de Cloudflare la IP real llega en CF-Connecting-IP.
function clientIp (req) {
  return String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim()
}

function limitByIp (max, windowMs) {
  const hits = new Map()
  return function (req, res, next) {
    const ip = clientIp(req)
    const now = Date.now()
    const recent = (hits.get(ip) || []).filter(t => now - t < windowMs)
    if (recent.length >= max) {
      hits.set(ip, recent)
      return res.status(429).send({ message: 'Too many requests' })
    }
    recent.push(now)
    hits.set(ip, recent)
    if (hits.size > 5000) {
      for (const [k, v] of hits) { if (!v.some(t => now - t < windowMs)) hits.delete(k) }
    }
    next()
  }
}

module.exports = { limitByIp }
