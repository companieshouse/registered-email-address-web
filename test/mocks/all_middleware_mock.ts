import mockAuthenticationMiddleware from "./authentication_middleware_mock";
import mockSessionMiddleware, { mockEnsureSessionCookieSetMiddleware } from "./session_middleware_mock";
import mockCompanyAuthenticationMiddleware from "./company_authentication_middleware_mock";
import mockCsrfMiddleware from "./csrf_middleware_mock";

export default {
    mockAuthenticationMiddleware,
    mockSessionMiddleware,
    mockEnsureSessionCookieSetMiddleware,
    mockCompanyAuthenticationMiddleware,
    mockCsrfMiddleware,
};
