const Joi = require('joi');
const Boom = require('@hapi/boom');
const urlService = require('../services/urlService');
const config = require('../config');

const codeParam = Joi.string().alphanum().length(7).required()
  .description('Código curto da URL');

const failAction = (request, h, error) => { throw Boom.badRequest(error.message); };

const withShortUrl = url => ({
  ...url,
  shortUrl: `${config.environmentVariables.BASE_URL}/${url.code}`,
});

module.exports = [
  {
    method: 'POST',
    path: '/v1/urls',
    options: {
      tags: ['api'],
      description: 'Encurta uma URL',
      validate: {
        payload: Joi.object({
          url: Joi.string()
            .trim()
            .uri({ scheme: ['http', 'https'] })
            .max(2048)
            .required()
            .description('URL original (http ou https)'),
        }),
        failAction,
      },
      handler: (request, h) => {
        const created = urlService.create(request.payload.url);
        return h.response(withShortUrl(created)).code(201);
      },
    },
  },
  {
    method: 'GET',
    path: '/v1/urls/{code}',
    options: {
      tags: ['api'],
      description: 'Consulta os dados e o número de acessos de uma URL encurtada',
      validate: { params: Joi.object({ code: codeParam }), failAction },
      handler: request => {
        const url = urlService.findByCode(request.params.code);
        if (!url) throw Boom.notFound('URL não encontrada');
        return withShortUrl(url);
      },
    },
  },
  {
    method: 'GET',
    path: '/{code}',
    options: {
      tags: ['api'],
      description: 'Redireciona para a URL original',
      validate: { params: Joi.object({ code: codeParam }), failAction },
      handler: (request, h) => {
        const url = urlService.findByCode(request.params.code);
        if (!url) throw Boom.notFound('URL não encontrada');
        urlService.registerClick(url.code);
        return h.redirect(url.originalUrl).code(302);
      },
    },
  },
];
