module.exports = async (req, res) => {
  try {
    const { getApp } = require('../backend/dist/serverless');
    const app = await getApp();
    const instance = app.getHttpAdapter().getInstance();
    return instance(req, res);
  } catch (error) {
    console.error('Serverless bootstrap failed', error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          statusCode: 500,
          message: 'API failed to start',
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }
};
