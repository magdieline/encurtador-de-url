module.exports = [
  {
    method: 'GET',
    path: '/',
    options: {
      description: 'Redireciona para a documentação da API',
      handler: (request, h) => h.redirect('/docs'),
    },
  },
];
