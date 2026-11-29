const ApiError = require('../utils/ApiError');

// Turns Zod issues into { field: message } so the form can show them per field.
function fieldErrors(error) {
  const details = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!details[key]) details[key] = issue.message;
  }
  return details;
}

const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body || {});
  if (!result.success) return next(ApiError.badRequest('Please check the highlighted fields', fieldErrors(result.error)));
  req.body = result.data;
  return next();
};

module.exports = { validateBody, fieldErrors };
