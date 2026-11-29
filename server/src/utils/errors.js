/**
 * Custom application error carrying an HTTP status code and machine-readable code.
 */
export class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message.
   * @param {number} [statusCode=500] - HTTP status code.
   * @param {string} [code="INTERNAL_ERROR"] - Machine-readable error code.
   * @param {unknown} [details] - Optional structured validation or debug details.
   */
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR", details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}
