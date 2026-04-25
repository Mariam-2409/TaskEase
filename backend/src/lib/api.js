export class ApiError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const ok = (res, data, statusCode = 200) => {
  res.status(statusCode).json({
    ok: true,
    data,
  });
};

export const fail = (res, statusCode, code, message) => {
  res.status(statusCode).json({
    ok: false,
    error: {
      code,
      message,
    },
  });
};

export const asyncHandler = (fn) => async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (error) {
    next(error);
  }
};
