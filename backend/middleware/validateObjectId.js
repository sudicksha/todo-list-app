const { ApiError } = require("./errorHandler");

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

function validateObjectId(req, res, next) {
  if (!OBJECT_ID_PATTERN.test(req.params.id)) {
    return next(new ApiError(400, "Invalid task ID."));
  }

  next();
}

module.exports = validateObjectId;
