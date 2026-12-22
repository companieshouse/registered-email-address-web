import { serverErrorHandler } from "../../../../src/utils/error/error";
import { StatusCodes } from "http-status-codes";

const createResponse = (headersSent = false) => {
    const res: any = { headersSent };
    res.status = jest.fn(() => res);
    res.type = jest.fn(() => res);
    res.send = jest.fn(() => res);
    res.render = jest.fn();
    return res;
};

describe("serverErrorHandler", () => {
    it("has four parameters so that Express registers it as an error handler", () => {
        expect(serverErrorHandler.length).toBe(4);
    });

    it("renders the problem page with a 500 for an error without a status", () => {
        const res = createResponse();
        const next = jest.fn();

        serverErrorHandler(new Error("boom"), {} as any, res, next);

        expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
        expect(res.render).toHaveBeenCalledWith(
            "router-views/index/there-is-a-problem",
            { title: "Service offline - UpdateRegisteredEmailAddressReference_ - GOV.UK" },
            expect.any(Function)
        );
        expect(next).not.toHaveBeenCalled();
    });

    it.each([
        [{ status: 400 }, 400],
        [{ statusCode: 413 }, 413],
        [{ status: 503 }, 503],
        [{ status: 302 }, 500],
        [{ status: 999 }, 500],
        [{ status: "400" }, 500],
    ])("uses the status from %p as %i", (props, expected) => {
        const res = createResponse();

        serverErrorHandler(Object.assign(new Error("boom"), props), {} as any, res, jest.fn());

        expect(res.status).toHaveBeenCalledWith(expected);
    });

    it("sends the rendered page", () => {
        const res = createResponse();
        res.render.mockImplementation((_view: string, _options: object, callback: Function) =>
            callback(null, "<html>page</html>")
        );

        serverErrorHandler(new Error("boom"), {} as any, res, jest.fn());

        expect(res.send).toHaveBeenCalledWith("<html>page</html>");
    });

    it("sends a plain text message without error details if the page cannot be rendered", () => {
        const res = createResponse();
        res.render.mockImplementation((_view: string, _options: object, callback: Function) =>
            callback(new Error("template missing"))
        );

        serverErrorHandler(new Error("boom"), {} as any, res, jest.fn());

        expect(res.type).toHaveBeenCalledWith("text");
        expect(res.send).toHaveBeenCalledWith("Sorry, there is a problem with the service");
    });

    it("delegates to Express if the response has already started", () => {
        const res = createResponse(true);
        const next = jest.fn();
        const err = new Error("boom");

        serverErrorHandler(err, {} as any, res, next);

        expect(next).toHaveBeenCalledWith(err);
        expect(res.render).not.toHaveBeenCalled();
    });
});
