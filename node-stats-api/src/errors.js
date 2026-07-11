// Typed error carrying an HTTP status code, mapped by the centralized error handler.
export class BadRequestError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BadRequestError';
    this.statusCode = 400;
  }
}
