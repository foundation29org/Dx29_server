'use strict'

const config = require('../config')
const storage = require("@azure/storage-blob")
const accountnameOpenDx =config.openDxAccessToken.blobAccount;
const keyOpenDx = config.openDxAccessToken.key;
const sharedKeyCredentialOpenDx = new storage.StorageSharedKeyCredential(accountnameOpenDx,keyOpenDx);
const blobServiceOpenDx = new storage.BlobServiceClient(
    // When using AnonymousCredential, following url should include a valid SAS or support public access
    `https://${accountnameOpenDx}.blob.core.windows.net`,
    sharedKeyCredentialOpenDx
  );

  // Rutas anonimas: solo se aceptan objetos JSON de tamano razonable (el limite global del servidor es 50 MB).
  const MAX_OPEN_DATA_BYTES = 5 * 1024 * 1024;
  // Limite por IP en memoria (una instancia): 30 escrituras cada 10 min. Una persona usa estas rutas una o dos veces por sesion.
  const WINDOW_MS = 10 * 60 * 1000;
  const MAX_WRITES = 30;
  const hits = new Map();
  function tooManyWrites(req) {
    const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
    if (recent.length >= MAX_WRITES) { hits.set(ip, recent); return true; }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) { for (const [k, v] of hits) { if (!v.some(t => now - t < WINDOW_MS)) hits.delete(k); } }
    return false;
  }

  function serializeBody(req, res) {
    if (tooManyWrites(req)) {
      res.status(429).send({ message: 'Too many requests' });
      return null;
    }
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).send({ message: 'Invalid request' });
      return null;
    }
    const text = JSON.stringify(req.body);
    if (Buffer.byteLength(text) > MAX_OPEN_DATA_BYTES) {
      res.status(413).send({ message: 'Payload too large' });
      return null;
    }
    return text;
  }

  async function createBlob(containerName, data, fileNameToSave){
    const containerClient = blobServiceOpenDx.getContainerClient(containerName);
    const content = data;
    const blockBlobClient = containerClient.getBlockBlobClient(fileNameToSave);
    const uploadBlobResponse = await blockBlobClient.upload(content, content.length);
  }

  async function createBlobOpenDx29(req, res){
    var symptoms = serializeBody(req, res);
    if (symptoms === null) return;
    var now = new Date();
      var y = now.getFullYear();
      var m = now.getMonth() + 1;
      var d = now.getDate();
      var h = now.getHours();
      var mm = now.getMinutes();
      var ss = now.getSeconds();
      var ff = Math.round(now.getMilliseconds()/10);
      var date='' + y.toString().substr(-2) + (m < 10 ? '0' : '') + m + (d < 10 ? '0' : '') + d + (h < 10 ? '0' : '') + h + (mm < 10 ? '0' : '') + mm + (ss < 10 ? '0' : '') + ss + (ff < 10 ? '0' : '') + ff;
      var randomString = makeid(8);
      var fileNameNcr = 'info.json';
      var name = date+randomString;
      var url = y.toString().substr(-2) +'/'+ (m < 10 ? '0' : '') + m +'/'+ (d < 10 ? '0' : '') + d +'/'+ name;
      var tempUrl = 'open-data'+'/'+url;
      var result = await createBlob(tempUrl, symptoms, fileNameNcr);

      res.status(200).send({token: name, message: 'Done'})
  }

  function makeid(length) {
      var result           = '';
      var characters       = '0123456789';
      var charactersLength = characters.length;
      for ( var i = 0; i < length; i++ ) {
        result += Math.floor(Math.random() * charactersLength);
        //result += characters.charAt(Math.floor(Math.random() * charactersLength));
     }
     return result;
  }

  async function chekedSymptomsOpenDx29(req, res){
    var symptoms = serializeBody(req, res);
    if (symptoms === null) return;
    var now = new Date();
      var y = now.getFullYear();
      var m = now.getMonth() + 1;
      var d = now.getDate();
      var h = now.getHours();
      var mm = now.getMinutes();
      var ss = now.getSeconds();
      var ff = Math.round(now.getMilliseconds()/10);
      var date='' + y.toString().substr(-2) + (m < 10 ? '0' : '') + m + (d < 10 ? '0' : '') + d + (h < 10 ? '0' : '') + h + (mm < 10 ? '0' : '') + mm + (ss < 10 ? '0' : '') + ss + (ff < 10 ? '0' : '') + ff;
      var randomString = makeid(8);
      var fileNameNcr = 'info.json';
      var name = date+randomString;
      var url = y.toString().substr(-2) +'/'+ (m < 10 ? '0' : '') + m +'/'+ (d < 10 ? '0' : '') + d +'/'+ name;
      var tempUrl = 'checked-symptoms'+'/'+url;
      var result = await createBlob(tempUrl, symptoms, fileNameNcr);

      res.status(200).send({token: name, message: 'Done'})
  }

  async function createBlobOpenTimelineDx29(req, res){
    var symptoms = serializeBody(req, res);
    if (symptoms === null) return;
    var now = new Date();
      var y = now.getFullYear();
      var m = now.getMonth() + 1;
      var d = now.getDate();
      var h = now.getHours();
      var mm = now.getMinutes();
      var ss = now.getSeconds();
      var ff = Math.round(now.getMilliseconds()/10);
      var date='' + y.toString().substr(-2) + (m < 10 ? '0' : '') + m + (d < 10 ? '0' : '') + d + (h < 10 ? '0' : '') + h + (mm < 10 ? '0' : '') + mm + (ss < 10 ? '0' : '') + ss + (ff < 10 ? '0' : '') + ff;
      var randomString = makeid(8);
      var fileNameNcr = 'info.json';
      var name = date+randomString;
      var url = y.toString().substr(-2) +'/'+ (m < 10 ? '0' : '') + m +'/'+ (d < 10 ? '0' : '') + d +'/'+ name;
      var tempUrl = 'open-data-timeline'+'/'+url;
      var result = await createBlob(tempUrl, symptoms, fileNameNcr);

      res.status(200).send({token: name, message: 'Done'})
  }

module.exports = {
  createBlobOpenDx29,
  createBlobOpenTimelineDx29,
  chekedSymptomsOpenDx29
}
