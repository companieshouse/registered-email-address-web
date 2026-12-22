import mocks from "../mocks/all_middleware_mock";
import request from "supertest";
import app from "../../src/app";
import { StatusCodes } from "http-status-codes";
import {
    COMPANY_CONFIRM_URL,
    EMAIL_CHANGE_EMAIL_ADDRESS_URL,
    EMAIL_CHECK_ANSWER_URL,
    EMAIL_UPDATE_SUBMITTED_URL,
    HEALTHCHECK_URL,
    HOME_URL,
    INVALID_COMPANY_URL,
    SIGN_OUT_URL,
} from "../../src/config";
import { ConfirmCompanyHandler } from "../../src/routers/handlers/company/confirm";
import { InvalidCompanyHandler } from "../../src/routers/handlers/company/invalid_company";
import { CheckAnswerHandler } from "../../src/routers/handlers/email/check_answer";
import { UpdateSubmittedHandler } from "../../src/routers/handlers/email/update_submitted";
import { SignOutHandler } from "../../src/routers/handlers/index/signout";

const PROBLEM_PAGE_HEADING = "Sorry, there is a problem with the service";
const PROBLEM_PAGE_TITLE = "Service offline - UpdateRegisteredEmailAddressReference_ - GOV.UK";
const SECRET_ERROR_MESSAGE = "internal detail that must not be shown";

const expectProblemPage = (response: request.Response, status: number) => {
    expect(response.status).toBe(status);
    expect(response.type).toBe("text/html");
    expect(response.text).toContain(PROBLEM_PAGE_HEADING);
    expect(response.text).toContain(PROBLEM_PAGE_TITLE);
    expect(response.text).not.toContain(SECRET_ERROR_MESSAGE);
    expect(response.text).not.toMatch(/at .*\.(ts|js):\d+/);
};

describe("App tests -", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
    });

    describe("Unhandled errors from async route handlers -", () => {
        it.each([
            ["GET", COMPANY_CONFIRM_URL, ConfirmCompanyHandler.prototype, "get"],
            ["POST", COMPANY_CONFIRM_URL, ConfirmCompanyHandler.prototype, "post"],
            ["GET", INVALID_COMPANY_URL, InvalidCompanyHandler.prototype, "get"],
            ["GET", EMAIL_CHECK_ANSWER_URL, CheckAnswerHandler.prototype, "get"],
            ["GET", EMAIL_UPDATE_SUBMITTED_URL, UpdateSubmittedHandler.prototype, "get"],
            ["POST", EMAIL_UPDATE_SUBMITTED_URL, UpdateSubmittedHandler.prototype, "post"],
            ["POST", SIGN_OUT_URL, SignOutHandler.prototype, "default"],
        ])("%s %s renders the problem page with a 500 when the handler rejects", async (method, url, prototype, fn) => {
            const handlerSpy = jest
                .spyOn(prototype as any, fn as any)
                .mockRejectedValue(new Error(SECRET_ERROR_MESSAGE));

            const response = await (method === "GET" ? request(app).get(url) : request(app).post(url));

            expect(handlerSpy).toHaveBeenCalledTimes(1);
            expectProblemPage(response, StatusCodes.INTERNAL_SERVER_ERROR);
        });
    });

    describe("Request body parsing -", () => {
        it("renders the problem page with a 400 for a malformed JSON body", async () => {
            const response = await request(app)
                .post(SIGN_OUT_URL)
                .set("Content-Type", "application/json")
                .send(`{"signout": ${SECRET_ERROR_MESSAGE}`);

            expectProblemPage(response, StatusCodes.BAD_REQUEST);
        });

        it.each([
            [HOME_URL, StatusCodes.MOVED_TEMPORARILY],
            [SIGN_OUT_URL, StatusCodes.OK],
            [EMAIL_CHANGE_EMAIL_ADDRESS_URL, StatusCodes.OK],
        ])("POST %s with no body does not fail", async (url, expectedStatus) => {
            const response = await request(app).post(url);

            expect(response.status).toBe(expectedStatus);
            expect(response.text).not.toContain(PROBLEM_PAGE_HEADING);
        });
    });

    describe("Ensure session cookie middleware scoping -", () => {
        it.each([HOME_URL, `${HOME_URL}/accessibility-statement`, `${HOME_URL}/does-not-exist`])(
            "is applied to %s",
            async url => {
                await request(app).get(url);

                expect(mocks.mockEnsureSessionCookieSetMiddleware).toHaveBeenCalledTimes(1);
            }
        );

        it.each([HEALTHCHECK_URL, "/does-not-exist", `${HOME_URL}-not-the-service`])(
            "is not applied to %s",
            async url => {
                await request(app).get(url);

                expect(mocks.mockEnsureSessionCookieSetMiddleware).not.toHaveBeenCalled();
            }
        );
    });

    describe("Page not found -", () => {
        it("returns a 404 for an unknown route", async () => {
            const response = await request(app).get(`${HOME_URL}/does-not-exist`);

            expect(response.status).toBe(StatusCodes.NOT_FOUND);
            expect(response.text).not.toContain(PROBLEM_PAGE_HEADING);
        });
    });
});
