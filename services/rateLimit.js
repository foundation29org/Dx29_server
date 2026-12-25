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

// Tope conjunto para todos los clientes: la IP llega en cabeceras que se pueden falsear.
function limitTotal (max, windowMs) {
  let count = 0
  let reset = 0
  return function (req, res, next) {
    const now = Date.now()
    if (now >= reset) {
      count = 0
      reset = now + windowMs
    }
    if (++count > max) return res.status(429).send({ message: 'Too many requests' })
    next()
  }
}

function maxBody (bytes) {
  return function (req, res, next) {
    if (JSON.stringify(req.body || {}).length > bytes) return res.status(413).send({ message: 'Text too long' })
    next()
  }
}

module.exports = { limitByIp, limitTotal, maxBody }
