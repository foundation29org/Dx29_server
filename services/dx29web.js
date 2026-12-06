'use strict'
const config = require('../config')
const { jsonRequest, appendQuery, pipeProxy } = require('./httpClient')

const SAFE_SEGMENT = /^[A-Za-z0-9_-]{1,40}$/

function validSegments (req, res) {
  if (!SAFE_SEGMENT.test(req.params.lang || '') || !SAFE_SEGMENT.test(req.params.resource || '')) {
    res.status(400).send('Invalid request')
    return false
  }
  return true
}

function proxyF29Bio (req, res) {
  if (!validSegments(req, res)) return
  const lang = req.params.lang
  const resource = req.params.resource
  proxy(req, res, resource + '/' + lang)
}

function proxyDiseaseF29Bio (req, res) {
  if (!validSegments(req, res)) return
  const lang = req.params.lang
  const resource = req.params.resource
  proxy(req, res, 'disease/' + resource + '/' + lang)
}

function proxyDocumentParse (req, res) {
  const headers = {
    'Content-Type': req.get('content-type') || 'application/octet-stream'
  }

  if (req.get('content-length')) {
    headers['Content-Length'] = req.get('content-length')
  }

  const targetUrl = appendQuery(config.dx29Gateway + '/api/Document/Parse', req.query)
  pipeProxy(req, res, targetUrl, {
    method: 'PUT',
    headers
  })
}

function proxy (req, res, path) {
  jsonRequest({
    method: 'POST',
    url: config.dx29Web + '/api/v1/F29Bio/' + path,
    headers: {
      'Content-Type': 'application/json'
    },
    body: req.body
  }).then((response) => {
    res.status(response.statusCode).send(response.body)
  }).catch((error) => {
    res.status(400).send(error.message || error)
  })
}

module.exports = {
  proxyF29Bio,
  proxyDiseaseF29Bio,
  proxyDocumentParse
}
