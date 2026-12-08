// A raiz não tem conteúdo próprio: leva para a documentação (Swagger).
// Fica fora do Swagger (sem a tag 'api') para não poluir a documentação.
module.exports = [
  {
    method: 'GET',
    path: '/',
    options: {
      description: 'Redireciona para a documentação em /docs',
      handler: (request, h) => h.redirect('/docs').code(302),
    },
  },
];
