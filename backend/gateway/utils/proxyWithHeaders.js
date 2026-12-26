
import proxy from "express-http-proxy";

export const proxyWithHeaders = (serviceUrl, proxyPath) => {
  return proxy(serviceUrl, {
    ...(proxyPath
      ? {
          proxyReqPathResolver: () => proxyPath,
        }
      : {}),

    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers = {
        ...proxyReqOpts.headers,
        ...(srcReq.headers.cookie
          ? { cookie: srcReq.headers.cookie }
          : {}),
        ...(srcReq.user
          ? { "x-user-id": srcReq.user.userId }
          : {}),
        ...(srcReq.cookies?.sessionId
          ? { "x-session-id": srcReq.cookies.sessionId }
          : {}),
      };

      return proxyReqOpts;
    },
  });
};
