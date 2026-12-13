import mongoose from 'mongoose';

export function sendApiError(req, res, status, code, message, details) {
  const body = {
    error: code,
    code,
    message,
    requestId: req.requestId,
  };
  if (details !== undefined) body.details = details;
  return res.status(status).json(body);
}

export function validationDetails(issues) {
  return issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

export function isDatabaseReady() {
  return mongoose.connection.readyState === 1 && Boolean(mongoose.connection.db);
}

export function requireDatabase(req, res, next) {
  if (!isDatabaseReady()) {
    return sendApiError(
      req,
      res,
      503,
      'DATABASE_UNAVAILABLE',
      'The service is temporarily unavailable. Please try again shortly.',
    );
  }
  next();
}

export function isDatabaseUnavailable(error) {
  return (
    mongoose.connection.readyState !== 1 ||
    [
      'MongoNetworkError',
      'MongoNetworkTimeoutError',
      'MongoServerSelectionError',
      'MongoNotConnectedError',
      'MongoTopologyClosedError',
    ].includes(error?.name)
  );
}
