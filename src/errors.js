class PageNotFound extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 404;
    this.name = "Page not found";
  }
}

class InternalServerError extends Error {
  constructor(message = "Something went wrong.") {
    super(message);
    this.statusCode = 500;
    this.name = "Internal Server Error";
  }
}

export { PageNotFound, InternalServerError };
