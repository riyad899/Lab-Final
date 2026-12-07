/**
 * Validate req.body (or structured { body, query, params }) using a Zod schema.
 */
export function validateReq(schema) {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      if (parsed.body !== undefined) {
        req.body = parsed.body;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
