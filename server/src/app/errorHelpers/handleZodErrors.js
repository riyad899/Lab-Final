export function handleZodError(err) {
  const errorSources = (err.issues || []).map((issue) => ({
    path: issue.path.join('.') || 'body',
    message: issue.message,
  }));

  return {
    statusCode: 400,
    message: 'Validation error',
    errorSources,
  };
}
