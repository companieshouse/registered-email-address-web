// Only mock the middleware factory; keep the real csrfErrorHandler so that unmatched
// routes and errors flow through the application as they do in production
jest.mock("../../src/middleware/csrf_middleware", () => ({
    ...jest.requireActual("../../src/middleware/csrf_middleware"),
    createCsrfProtectionMiddleware: jest.fn(),
}));

import { NextFunction } from "express";
import { createCsrfProtectionMiddleware } from "../../src/middleware/csrf_middleware";

const mockCreateCsrfProtectionMiddleware = createCsrfProtectionMiddleware as jest.Mock;
const mockCsrfMiddleware = jest.fn();

mockCreateCsrfProtectionMiddleware.mockReturnValue(mockCsrfMiddleware);

mockCsrfMiddleware.mockImplementation((req: Request, res: Response, next: NextFunction) => next());

export default mockCsrfMiddleware;
