const REQUEST_HANDLER_LAYER_TYPE = "request_handler";
const REQUEST_HANDLER_SPAN_NAME = "request handler";

/**
 * Restores the Express 4 request handler span name ("request handler - <route>"),
 * which the OpenTelemetry Express instrumentation no longer produces with Express 5.
 */
export const expressSpanNameHook = (info: { route: string; layerType: string }, defaultName: string): string => {
    if (info.layerType === REQUEST_HANDLER_LAYER_TYPE && defaultName === REQUEST_HANDLER_SPAN_NAME && info.route) {
        return `${REQUEST_HANDLER_SPAN_NAME} - ${info.route}`;
    }
    return defaultName;
};
