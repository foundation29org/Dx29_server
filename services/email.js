'use strict'

const { TRANSPORTER_OPTIONS, client_server, blobAccessToken } = require('../config')
const nodemailer = require('nodemailer')
var hbs = require('nodemailer-express-handlebars')
const { createQuota, cleanResults } = require('./mailSafety')

const takeResultsQuota = createQuota(30, 5) // correos de resultados por hora: en total y por destinatario
const takeSupportQuota = createQuota(30, 30) // mensajes de soporte por hora

var options = {
     viewEngine: {
         extname: '.hbs',
         layoutsDir: 'views/email/',
         defaultLayout : 'template',
         partialsDir: 'views/email/'
     },
     viewPath: 'views/email/',
     extName: '.hbs'
 };

 // disableFileAccess: ningun adjunto puede leerse de una ruta del servidor.
 var transporter = nodemailer.createTransport({ ...TRANSPORTER_OPTIONS, disableFileAccess: true });
 transporter.use('compile', hbs(options));

// El PDF llega del navegador como "data:application/pdf;...;base64,...". Si llega otra cosa (una ruta de
// fichero o una URL), nodemailer la leeria del servidor o de internet y la mandaria por correo.
const PDF_DATA_URL = /^data:application\/pdf;(?:[A-Za-z-]+=[A-Za-z0-9._-]+;)*base64,[A-Za-z0-9+\/]+={0,2}$/;
const MAX_PDF_DATA_URL_LENGTH = 40 * 1024 * 1024; // el cuerpo de la peticion admite 50 MB
const SAFE_LANG = /^[a-z]{2}(?:-[A-Za-z]{2})?$/;
const SAFE_EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

function isSafeRequest(email, lang, pdfBase64) {
  if (typeof email !== 'string' || email.length > 254 || !SAFE_EMAIL.test(email)) return false;
  if (typeof lang !== 'string' || !SAFE_LANG.test(lang)) return false;
  if (pdfBase64 !== undefined) {
    if (typeof pdfBase64 !== 'string' || pdfBase64.length > MAX_PDF_DATA_URL_LENGTH || !PDF_DATA_URL.test(pdfBase64)) return false;
  }
  return true;
}

function sendMailSupport (email, lang, role, supportStored){
  if (!takeSupportQuota('support')) return Promise.reject({ status: 429, message: 'Too many emails' })

  const decoded = new Promise((resolve, reject) => {
    var urlImg = 'https://www.dx29.ai/assets/img/logo-Dx29.png';
    var attachments = [];
    if(supportStored.files.length>0){
      supportStored.files.forEach(function(file) {
        var urlpath = blobAccessToken.blobAccountUrl+'filessupport/'+file+blobAccessToken.sasToken;
        attachments.push({filename: file, path: urlpath});
      });
    }
    var maillistbcc = [
      TRANSPORTER_OPTIONS.auth.user
    ];

    var mailOptions = {
      to: TRANSPORTER_OPTIONS.auth.user,
      from: TRANSPORTER_OPTIONS.auth.user,
      bcc: maillistbcc,
      subject: 'Mensaje para soporte de DX29',
      template: 'mail_support/_es',
      context: {
        email : email,
        lang : lang,
        info: supportStored.toObject()
      },
      attachments: attachments
    };

    transporter.sendMail(mailOptions, function(error, info){
      if (error) {
        console.log(error);
        reject({
          status: 401,
          message: 'Fail sending email'
        })
      } else {
        resolve("ok")
      }
    });

  });
  return decoded
}

function sendMailResultsUndiagnosed (email, msg, symptoms, diseases, lang, dateHeader, pdfBase64){
  if (typeof pdfBase64 !== 'string' || !isSafeRequest(email, lang, pdfBase64)) {
    return Promise.reject({ status: 400, message: 'Invalid request' })
  }
  const clean = cleanResults({ msg, symptoms, diseases: diseases, dateHeader })
  if (!clean) return Promise.reject({ status: 400, message: 'Invalid request' })
  if (!takeResultsQuota(email)) return Promise.reject({ status: 429, message: 'Too many emails' })
  msg = clean.msg
  symptoms = clean.symptoms
  diseases = clean.diseases
  dateHeader = clean.dateHeader

  const decoded = new Promise((resolve, reject) => {

    //var mydata = JSON.stringify(data);

    var maillistbcc = [
      'maria.larrabe@foundation29.org'
    ];

    var mailOptions = {};
    var subjectlang = 'Dx29 results';

    if(lang=='es'){
      subjectlang='Resultados de Dx29';
    }

    const ts_hms = new Date();    
    var stringDate = 
      ts_hms.getFullYear() + '-' + 
      ("0" + (ts_hms.getMonth() + 1)).slice(-2) + '-' + 
      ("0" + (ts_hms.getDate())).slice(-2) + '_' +
      ("0" + ts_hms.getHours()).slice(-2) + '' +
      ("0" + ts_hms.getMinutes()).slice(-2) + '' +
      ("0" + ts_hms.getSeconds()).slice(-2);
      var fileName = 'Dx29_Report_'+stringDate+'.pdf';


    if(msg==''){
      mailOptions = {
        to: email,
        from: TRANSPORTER_OPTIONS.auth.user,
        bcc: maillistbcc,
        subject: subjectlang,
        template: 'send_mail_results_und/no_msg_'+lang,
        context: {
          dateHeader: dateHeader,
          symptoms : symptoms,
          diseases : diseases
        },
        attachments: [
        {   // utf-8 string as an attachment
          filename: fileName,
          path: pdfBase64
        }]
      };
    }else{
      mailOptions = {
        to: email,
        from: TRANSPORTER_OPTIONS.auth.user,
        bcc: maillistbcc,
        subject: subjectlang,
        template: 'send_mail_results_und/with_msg_'+lang,
        context: {
          dateHeader: dateHeader,
          msg: msg,
          symptoms : symptoms,
          diseases : diseases
        },
        attachments: [
        {   // utf-8 string as an attachment
          filename: fileName,
          path: pdfBase64
        }]
      };
    }


    transporter.sendMail(mailOptions, function(error, info){
      if (error) {
        console.log(error);
        console.log(info);
        reject({
          status: 401,
          message: 'Fail sending email'
        })
      } else {
        resolve("ok")
      }
    });

  });
  return decoded
}

function sendMailResultsDiagnosed (email, msg, symptoms, disease, lang, dateHeader, pdfBase64){
  if (typeof pdfBase64 !== 'string' || !isSafeRequest(email, lang, pdfBase64)) {
    return Promise.reject({ status: 400, message: 'Invalid request' })
  }
  const clean = cleanResults({ msg, symptoms, diseases: disease, dateHeader })
  if (!clean) return Promise.reject({ status: 400, message: 'Invalid request' })
  if (!takeResultsQuota(email)) return Promise.reject({ status: 429, message: 'Too many emails' })
  msg = clean.msg
  symptoms = clean.symptoms
  disease = clean.diseases
  dateHeader = clean.dateHeader

  const decoded = new Promise((resolve, reject) => {

    //var mydata = JSON.stringify(data);

    var maillistbcc = [
      'maria.larrabe@foundation29.org'
    ];

    var mailOptions = {};
    var subjectlang = 'Dx29 results';

    if(lang=='es'){
      subjectlang='Resultados de Dx29';
    }


    const ts_hms = new Date();    
    var stringDate = 
      ts_hms.getFullYear() + '-' + 
      ("0" + (ts_hms.getMonth() + 1)).slice(-2) + '-' + 
      ("0" + (ts_hms.getDate())).slice(-2) + '_' +
      ("0" + ts_hms.getHours()).slice(-2) + '' +
      ("0" + ts_hms.getMinutes()).slice(-2) + '' +
      ("0" + ts_hms.getSeconds()).slice(-2);
      var fileName = 'Dx29_Report_'+stringDate+'.pdf';

    if(msg==''){
      mailOptions = {
        to: email,
        from: TRANSPORTER_OPTIONS.auth.user,
        bcc: maillistbcc,
        subject: subjectlang,
        template: 'send_mail_results_diag/no_msg_'+lang,
        context: {
          dateHeader: dateHeader,
          symptoms : symptoms,
          disease : disease
        },
        attachments: [
        {   // utf-8 string as an attachment
          filename: fileName,
          path: pdfBase64
        }]
      };
    }else{
      mailOptions = {
        to: email,
        from: TRANSPORTER_OPTIONS.auth.user,
        bcc: maillistbcc,
        subject: subjectlang,
        template: 'send_mail_results_diag/with_msg_'+lang,
        context: {
          dateHeader: dateHeader,
          msg: msg,
          symptoms : symptoms,
          disease : disease
        },
        attachments: [
        {   // utf-8 string as an attachment
          filename: fileName,
          path: pdfBase64
        }]
      };
    }


    transporter.sendMail(mailOptions, function(error, info){
      if (error) {
        console.log(error);
        console.log(info);
        reject({
          status: 401,
          message: 'Fail sending email'
        })
      } else {
        resolve("ok")
      }
    });

  });
  return decoded
}

module.exports = {
  sendMailSupport,
  sendMailResultsUndiagnosed,
  sendMailResultsDiagnosed
}
