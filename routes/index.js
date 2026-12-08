const healthcheck = require('./healthcheck');
const urls = require('./urls');

module.exports = [
  ...healthcheck,
  ...urls,
];
