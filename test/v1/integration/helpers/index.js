const server = require('../../../../server');

let app;

module.exports = {
  // initialize() roda a preparação do servidor (ex.: rotas do Swagger em /docs) sem abrir porta.
  startServer: async () => {
    app = await server;
    await app.initialize();
  },
  stopServer: async () => {
    await app.stop();
  },
  request: {
    get: ({ url, headers, params = '' }) => app.inject({ method: 'GET', url: `${url}${params}`, headers }),
    post: params => app.inject({ method: 'POST', ...params }),
    inject: params => app.inject(params),
  },
};
