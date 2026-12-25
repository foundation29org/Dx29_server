// file that contains the routes of the api
'use strict'

const express = require('express')

const langCtrl = require('../controllers/all/lang')
const f29apiv2serviceCtrl = require('../services/f29apiv2')
const f29bioserviceCtrl = require('../services/f29bio')
const f29azureserviceCtrl = require('../services/f29azure')
const f29gatewayCtrl = require('../services/f29gateway')
const dx29webCtrl = require('../services/dx29web')
const f29patientgroupsCtrl = require('../services/f29patientGroups')
const { limitByIp, limitTotal, maxBody } = require('../services/rateLimit')
const emailLimit = limitByIp(10, 60 * 60 * 1000) // 10 correos por hora y por IP
// Rutas que llaman a otros servicios, algunos de pago
const serviceLimit = [limitByIp(300, 10 * 60 * 1000), limitTotal(1500, 10 * 60 * 1000), maxBody(1024 * 1024)]
const sendEmailCtrl = require('../services/sendEmails')
const wikiCtrl = require('../services/wikipedia')
const supportCtrl = require('../controllers/all/support')
const clinicalTrialsCtrl = require('../services/clinicaltrials')

const api = express.Router()

// lang routes, using the controller lang, this controller has methods
api.get('/langs/',  langCtrl.getLangs)

//Support
api.post('/homesupport/', emailLimit, supportCtrl.sendMsgLogoutSupport)

//services dx29V2API
api.post('/callTextAnalytics', serviceLimit, f29apiv2serviceCtrl.callTextAnalytics)

//services f29bio
api.post('/Translation/document/translate', serviceLimit, f29bioserviceCtrl.getTranslationDictionary)

//services f29azure
api.post('/getDetectLanguage', serviceLimit, f29azureserviceCtrl.getDetectLanguage)

api.post('/sendEmailResultsUndiagnosed', emailLimit, sendEmailCtrl.sendResultsUndiagnosed)
api.post('/sendEmailResultsDiagnosed', emailLimit, sendEmailCtrl.sendResultsDiagnosed)


//gateway
api.post('/gateway/Diagnosis/calculate/:lang', serviceLimit, f29gatewayCtrl.calculateDiagnosis)
api.post('/gateway/search/disease/', serviceLimit, f29gatewayCtrl.searchDiseases)
api.post('/gateway/search/symptoms/', serviceLimit, f29gatewayCtrl.searchSymptoms)

// Dx29 Web F29Bio proxy
api.post('/dx29web/F29Bio/disease/:resource/:lang', serviceLimit, dx29webCtrl.proxyDiseaseF29Bio)
api.post('/dx29web/F29Bio/:resource/:lang', serviceLimit, dx29webCtrl.proxyF29Bio)

// Document parser proxy to the ACA Gateway
api.put('/dx29web/Document/Parse', serviceLimit, dx29webCtrl.proxyDocumentParse)

//wikipedia
api.post('/wikiSearch', serviceLimit, wikiCtrl.callwikiSearch)
api.post('/wiki', serviceLimit, wikiCtrl.callwiki)

//patientGroups
api.get('/patientgroups/:idDisease', f29patientgroupsCtrl.getPatientGroups)

api.get('/clinicaltrials', serviceLimit, clinicalTrialsCtrl.searchClinicalTrials)

module.exports = api
