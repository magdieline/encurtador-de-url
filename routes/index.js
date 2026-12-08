const root = require('./root');
const healthcheck = require('./healthcheck');
const urls = require('./urls');

module.exports = [
  ...root,
  ...healthcheck,
  ...urls,
];
