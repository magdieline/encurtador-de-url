module.exports = [
  {
    method: 'GET',
    path: '/healthcheck',
    options: {
      tags: ['api'],
      description: 'Verifica se a API está no ar',
      handler: () => ({ status: 'ok' }),
    },
  },
];
