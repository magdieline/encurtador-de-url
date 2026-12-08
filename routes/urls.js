const Joi = require('joi');
const Boom = require('@hapi/boom');
const urlService = require('../services/urlService');
const config = require('../config');

const failAction = (request, h, error) => { throw Boom.badRequest(error.message); };

const idParams = Joi.object({
  id: Joi.number().integer().positive().required()
    .description('Id da URL encurtada'),
});

const uriParams = Joi.object({
  uri: Joi.string().alphanum().length(7).required()
    .description('Código curto da URL'),
});

const urlField = Joi.string()
  .trim()
  .uri({ scheme: ['http', 'https'] })
  .max(2048)
  .description('URL original (http ou https)');

const dataExpiracaoField = Joi.date()
  .iso()
  .greater('now')
  .allow(null)
  .description('Data de expiração em ISO 8601 (opcional; null = nunca expira)');

const withShortUrl = url => ({
  ...url,
  shortUrl: `${config.environmentVariables.BASE_URL}/${url.uri}`,
});

const findOr404 = id => {
  const url = urlService.findById(id);
  if (!url) throw Boom.notFound('URL não encontrada');
  return url;
};

module.exports = [
  {
    method: 'POST',
    path: '/v1/urls',
    options: {
      tags: ['api'],
      description: 'Encurta uma URL',
      validate: {
        payload: Joi.object({
          url: urlField.required(),
          dataExpiracao: dataExpiracaoField,
        }),
        failAction,
      },
      handler: (request, h) => {
        const created = urlService.create(request.payload);
        return h.response(withShortUrl(created)).code(201);
      },
    },
  },
  {
    method: 'GET',
    path: '/v1/urls',
    options: {
      tags: ['api'],
      description: 'Lista as URLs encurtadas (mais recentes primeiro)',
      validate: {
        query: Joi.object({
          limit: Joi.number().integer().min(1).max(100)
            .default(50),
          offset: Joi.number().integer().min(0).default(0),
        }),
        failAction,
      },
      handler: request => {
        const result = urlService.list(request.query);
        return { ...result, itens: result.itens.map(withShortUrl) };
      },
    },
  },
  {
    method: 'GET',
    path: '/v1/urls/{id}',
    options: {
      tags: ['api'],
      description: 'Consulta uma URL encurtada',
      validate: { params: idParams, failAction },
      handler: request => withShortUrl(findOr404(request.params.id)),
    },
  },
  {
    method: 'PATCH',
    path: '/v1/urls/{id}',
    options: {
      tags: ['api'],
      description: 'Altera a URL original e/ou a data de expiração',
      validate: {
        params: idParams,
        payload: Joi.object({
          url: urlField,
          dataExpiracao: dataExpiracaoField,
        }).min(1),
        failAction,
      },
      handler: request => {
        findOr404(request.params.id);
        return withShortUrl(urlService.update(request.params.id, request.payload));
      },
    },
  },
  {
    method: 'DELETE',
    path: '/v1/urls/{id}',
    options: {
      tags: ['api'],
      description: 'Apaga uma URL encurtada',
      validate: { params: idParams, failAction },
      handler: (request, h) => {
        if (!urlService.remove(request.params.id)) throw Boom.notFound('URL não encontrada');
        return h.response().code(204);
      },
    },
  },
  {
    method: 'GET',
    path: '/{uri}',
    options: {
      tags: ['api'],
      description: 'Redireciona para a URL original (410 se o link expirou)',
      validate: { params: uriParams, failAction },
      handler: (request, h) => {
        const url = urlService.findByUri(request.params.uri);
        if (!url) throw Boom.notFound('URL não encontrada');
        if (urlService.isExpired(url)) throw Boom.resourceGone('Este link expirou');
        urlService.registerClick(url.uri);
        return h.redirect(url.url).code(302);
      },
    },
  },
];
