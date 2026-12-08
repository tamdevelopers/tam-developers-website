// Runs when no route matches the address
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

// Runs when any route fails. Prints the real error in the terminal.
export function errorHandler(err, req, res, next) {
  console.error("\n--- SERVER ERROR ---");
  console.error(err);
  console.error("--------------------\n");

  if (res.headersSent) return next(err);

  const status = err.status || err.statusCode || 500;
  const message =
    status < 500 ? err.message : "Something went wrong on the server";

  res.status(status).json({ message });
}