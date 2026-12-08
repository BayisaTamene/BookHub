import type { RequestHandler } from "express";
import AppError from "../utils/app-error.js";

const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError("Route not found.", 404));
};

export default notFoundHandler;
