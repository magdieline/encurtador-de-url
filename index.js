const server = require('./server');
const config = require('./config');
const db = require('./database');


const shutdown = serverInstance => async signal => {
  console.log(`message: ${signal} recebido, encerrando o servidor`);
  try {
    await serverInstance.stop({ timeout: 10000 });
    db.close();
  } finally {
    process.exit(0);
  }
};

const init = async () => {
  try {
    const serverInstance = await server;

    await serverInstance.start();
    console.log(`message: Server listening on port ${config.environmentVariables.PORT},environment ${config.environmentVariables.NODE_ENV}`);

    // `docker stop` envia SIGTERM; Ctrl+C envia SIGINT.
    process.once('SIGTERM', shutdown(serverInstance));
    process.once('SIGINT', shutdown(serverInstance));

  } catch (error) {
    console.log('message: application startup error');
    console.log(error.message);
    process.exitCode = 1;
  }
};

init();
