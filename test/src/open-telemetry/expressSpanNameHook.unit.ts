import { expressSpanNameHook } from "../../../src/open-telemetry/expressSpanNameHook";

describe("expressSpanNameHook", () => {
    it("adds the route to request handler span names, as with Express 4", () => {
        expect(
            expressSpanNameHook(
                { layerType: "request_handler", route: "/registered-email-address/accessibility-statement" },
                "request handler"
            )
        ).toBe("request handler - /registered-email-address/accessibility-statement");
    });

    it.each([
        [{ layerType: "request_handler", route: "" }, "request handler"],
        [{ layerType: "request_handler", route: "/a" }, "request handler - /a"],
        [{ layerType: "middleware", route: "/a" }, "middleware - jsonParser"],
        [{ layerType: "router", route: "/a" }, "router - /a"],
    ])("leaves %p with default name %p unchanged", (info, defaultName) => {
        expect(expressSpanNameHook(info, defaultName)).toBe(defaultName);
    });
});
