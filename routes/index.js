const healthcheck = require('./healthcheck');
const root = require('./root');
const urls = require('./urls');

module.exports = [
  ...healthcheck,
  ...root,
  ...urls,
];
