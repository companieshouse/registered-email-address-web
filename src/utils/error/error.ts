import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { REFERENCE } from "../../config";
import { logger } from "../common/logger";

const pageNotFoundView: string = "partials/error_404";
const serverErrorView: string = "router-views/index/there-is-a-problem";

export const pageNotFound = (req: Request, res: Response) => {
    return res.status(StatusCodes.NOT_FOUND).render(pageNotFoundView);
};

const getErrorStatus = (err: any): number => {
    const status = err?.status ?? err?.statusCode;
    return Number.isInteger(status) && status >= 400 && status < 600 ? status : StatusCodes.INTERNAL_SERVER_ERROR;
};

// Must keep 4 parameters so that Express treats this as an error handler
export const serverErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    logger.error(`${err?.name} - appError: ${err?.message} - ${err?.stack}`);

    if (res.headersSent) {
        return next(err);
    }

    res.status(getErrorStatus(err)).render(
        serverErrorView,
        { title: "Service offline - " + REFERENCE + " - GOV.UK" },
        (renderErr: Error | null, html?: string) => {
            if (renderErr) {
                logger.error(`${renderErr.name} - error rendering error page: ${renderErr.message}`);
                res.type("text").send("Sorry, there is a problem with the service");
                return;
            }
            res.send(html);
        }
    );
};
