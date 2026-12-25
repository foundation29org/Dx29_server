'use strict'

// Topes de envio y limpieza del contenido de los correos de resultados.
// El limite por IP no basta (cabeceras falsificables, proxies), asi que estos topes no dependen de la IP.

const HOUR = 60 * 60 * 1000
const MAX_FIELD_LENGTH = 50000
const MAX_MESSAGE_LENGTH = 1000
const MAX_DATE_LENGTH = 100

const BREAK_OR_LINK = /<br\s*\/?>|<a href="[^"]*">[^<]*<\/a>/gi
const LINK = /^<a href="([^"]*)">([^<]*)<\/a>$/i
// Los unicos enlaces que pone el cliente: ficha del sintoma (HPO) y de la enfermedad (Orphanet).
const ALLOWED_URL = /^https:\/\/(?:hpo\.jax\.org\/app\/browse\/term\/HP:\d+|www\.orpha\.net\/consor\/cgi-bin\/OC_Exp\.php\?Expert=\d+&lng=[a-z]{2}(?:-[A-Za-z]{2})?)$/

function createQuota (maxTotal, maxPerRecipient, windowMs = HOUR, now = Date.now) {
  let sent = []
  return function take (recipient) {
    const t = now()
    const to = String(recipient).trim().toLowerCase()
    sent = sent.filter(s => t - s.t < windowMs)
    if (sent.length >= maxTotal || sent.filter(s => s.to === to).length >= maxPerRecipient) return false
    sent.push({ t, to })
    return true
  }
}

function escapeHtml (text) {
  return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// Los programas de correo convierten las direcciones web en enlaces aunque vayan como texto.
function removeUrls (text) {
  return text.replace(/(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S*/gi, '[...]')
}

function cleanText (value, max) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string' || value.length > max) return null
  return removeUrls(value)
}

// Deja los saltos de linea y los enlaces a HPO y Orphanet; el resto sale como texto.
function cleanHtml (value) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string' || value.length > MAX_FIELD_LENGTH) return null
  let out = ''
  let last = 0
  for (const m of value.matchAll(BREAK_OR_LINK)) {
    out += escapeHtml(removeUrls(value.slice(last, m.index)))
    last = m.index + m[0].length
    const link = LINK.exec(m[0])
    if (!link) out += '<br>'
    else {
      const text = escapeHtml(removeUrls(link[2]))
      out += ALLOWED_URL.test(link[1]) ? `<a href="${escapeHtml(link[1])}">${text}</a>` : text
    }
  }
  return out + escapeHtml(removeUrls(value.slice(last)))
}

// Devuelve los campos limpios o null si alguno no es valido.
function cleanResults ({ msg, symptoms, diseases, dateHeader }) {
  const date = cleanText(dateHeader, MAX_DATE_LENGTH)
  const clean = {
    msg: cleanText(msg, MAX_MESSAGE_LENGTH),
    symptoms: cleanHtml(symptoms),
    diseases: cleanHtml(diseases),
    dateHeader: date === null ? null : escapeHtml(date)
  }
  return Object.values(clean).includes(null) ? null : clean
}

module.exports = { createQuota, cleanHtml, cleanResults }
