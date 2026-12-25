import proxy from "express-http-proxy";

export const proxyWithHeaders = (serviceUrl, proxyPath) => {
    return proxy(
        serviceUrl,
        {
            ...(proxyPath
                ? {
                    proxyReqPathResolver: () => proxyPath,
                }
                : {}),
            proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
                if(srcReq.user){
                    proxyReqOpts.headers["x-user-id"] = srcReq.user.userId
                }
                if(srcReq.cookies?.sessionId){
                    proxyReqOpts.headers["x-session-id"] = srcReq.cookies.sessionId
                }
                return proxyReqOpts;
            }
        }
    )
}