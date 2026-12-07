/**
 * Wrap an async Express route handler so rejected promises pass to next().
 */
export const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
