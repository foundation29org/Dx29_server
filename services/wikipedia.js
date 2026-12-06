'use strict'
const wiki = require('wikijs').default;
const { jsonRequest } = require('./httpClient')

// El idioma forma parte del nombre del host (https://<lang>.wikipedia.org): solo codigos de idioma,
// nunca texto libre del cliente (permitiria pedir a cualquier host desde el servidor).
const SAFE_WIKI_LANG = /^[a-z]{2,3}(?:-[a-z]{2,8}){0,2}$/

function callwikiSearch (req, res){
	let text = encodeURIComponent(String(req.body.text || ''));
	let lang = req.body.lang;
	if (typeof lang !== 'string' || !SAFE_WIKI_LANG.test(lang)) {
		return res.status(400).send({ message: 'Invalid language' })
	}
	const url =  `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&prop=info&inprop=url&utf8=&format=json&srlimit=20&srsearch=${text}`
	jsonRequest({
	  method: 'GET',
	  url
	}).then((response) => {
	  res.status(200).send(response.body)
	}).catch((error) => {
	  console.log(error);
	  res.status(200).send([])
	})
}

function callwiki (req, res){
	let text = req.body.text;
	let lang = req.body.lang;
	if (typeof lang !== 'string' || !SAFE_WIKI_LANG.test(lang)) {
		return res.status(400).send({ message: 'Invalid language' })
	}
	wiki({ apiUrl: 'https://'+lang+'.wikipedia.org/w/api.php' })
	.page(text)
	.then(page => page.content())
	.then(function(page) {
	 res.status(200).send(page)
  }, function(reason) {
	res.status(200).send([])
	});
}

module.exports = {
	callwikiSearch,
	callwiki
}
