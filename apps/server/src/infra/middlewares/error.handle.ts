import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof ZodError) {
        return response.status(400).send({
            message: "Validation error",
            issues: error.format()
        });
    }

    console.error(error);
    return response.status(500).send({ message: "Internal server error" });
};
