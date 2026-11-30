export function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.path}` } });
}

export function errorHandler(err, req, res, next) {
  console.error(err);
  if (res.headersSent) return next(err);
  const status = err.status || (err.code === 11000 ? 409 : 400);
  const code = err.code === 'PRICE_STALE' ? 'PRICE_STALE' :
    err.code === 11000 ? 'DUPLICATE' : err.code || 'BAD_REQUEST';
  res.status(status).json({ error: { code, message: err.message || 'Request failed' } });
}
