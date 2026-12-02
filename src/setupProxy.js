// Samo za razvoj (CRA dev server): /api/* ide na server.js (:3001), kao što će u produkciji
// isti Express poslužiti i build i /api. (Polje "proxy" u package.json ruši dev server pri pokretanju.)
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function setupProxy(app) {
  app.use('/api', createProxyMiddleware({ target: `http://localhost:${process.env.SERVER_PORT || 3001}`, changeOrigin: true }));
};
