function notFound(req, res, next) {
    const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
    error.status = 404;
    next(error);
}

function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);
    let status = error.status || (error.type === 'entity.parse.failed' ? 400 : 500);
    let message = status === 500 ? 'An unexpected server error occurred.' : error.message;
    let errors;

    if (error.code === 11000) {
        status = 409;
        message = 'A record with this value already exists.';
    } else if (error.name === 'ValidationError' || error.name === 'CastError') {
        status = 400;
        message = 'Submitted data is invalid.';
        if (error.name === 'ValidationError') errors = Object.values(error.errors).map((item) => item.message);
    }

    res.status(status).json({ message, ...(errors?.length ? { errors } : {}) });
}

module.exports = { notFound, errorHandler };
