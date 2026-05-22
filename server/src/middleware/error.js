export function notFound(req, res, next) {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
}

export function errorHandler(err, req, res, _next) {
  if (process.env.NODE_ENV !== 'test') console.error('[error]', err);

  // Mongoose duplicate key
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ error: `Duplicate ${field}` });
  }

  // Mongoose validation
  if (err && err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
    });
  }

  // Bad ObjectId cast
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}` });
  }

  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal error' });
}
