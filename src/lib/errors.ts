export class ApplicationError extends Error {
  public httpCode: number;
  public details?: unknown;

  constructor(message: string, httpCode: number, details?: unknown) {
    super(message);
    this.httpCode = httpCode;
    this.details = details;
  }
}


export class UploadError extends ApplicationError {
  constructor(message = "Invalid image upload") {
    super(message, 400);
  }
}


export class AuthError extends ApplicationError {
  constructor(message = "Authentication required") {
    super(message, 401);
  }
}


export class ForbiddenError extends ApplicationError {
  constructor(message = "Forbidden") {
    super(message, 403);
  }
}


export class NotFoundError extends ApplicationError {
  constructor(message = "Not found") {
    super(message, 404);
  }
}


export class ConflictError extends ApplicationError {
  constructor(message = "Conflict") {
    super(message, 409);
  }
}


export class ValidationError extends ApplicationError {
  constructor(message = "Invalid request body", details?: unknown) {
    super(message, 422, details);
  }
}
