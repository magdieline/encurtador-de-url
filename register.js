const Inert = require('@hapi/inert');
const Vision = require('@hapi/vision');
const HapiSwagger = require('hapi-swagger');
const pack = require('./package.json');

module.exports = [
  Inert,
  Vision,
  {
    plugin: HapiSwagger,
    options: {
      info: {
        title: pack.name,
        description: pack.description,
        version: pack.version,
      },
      documentationPath: '/docs',
    },
  },
];
