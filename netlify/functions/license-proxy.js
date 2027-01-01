const UPSTREAM = "https://almohands-license-api.gamfd87.workers.dev";
const ALLOWED_PATHS = [
  /^\/health$/,
  /^\/api\/v1\/license\/(check|trial\/start|activate)$/,
  /^\/admin$/,
  /^\/api\/admin\/licenses$/,
  /^\/api\/admin\/installations$/,
  /^\/api\/admin\/auth\/(setup|login|logout|me)$/,
  /^\/api\/admin\/staff(?:\/[0-9a-f-]+)?$/,
  /^\/api\/admin\/audit$/,
  /^\/api\/admin\/licenses\/\d+\/revoke$/
];

exports.handler = async (event) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization",
    "Cache-Control": "no-store"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }

  // Netlify may expose either the rewritten function path or the original
  // public path in event.path, so accept both forms safely.
  let apiPath = event.path || "/";
  for (const prefix of [
    "/.netlify/functions/license-proxy",
    "/license-api"
  ]) {
    if (apiPath === prefix) {
      apiPath = "/";
      break;
    }
    if (apiPath.startsWith(prefix + "/")) {
      apiPath = apiPath.slice(prefix.length);
      break;
    }
  }

  if (!ALLOWED_PATHS.some((pattern) => pattern.test(apiPath))) {
    return { statusCode: 404, headers: corsHeaders, body: "Not found" };
  }

  const query = event.rawQuery ? `?${event.rawQuery}` : "";
  const method = (event.httpMethod || "GET").toUpperCase();

  try {
    const headers = { Accept: event.headers?.accept || "application/json" };
    if (event.headers?.["content-type"]) {
      headers["Content-Type"] = event.headers["content-type"];
    }
    const authorization = event.headers?.authorization || event.headers?.Authorization;
    if (authorization) headers.Authorization = authorization;

    let body;
    if (method !== "GET" && method !== "HEAD" && event.body) {
      body = event.isBase64Encoded
        ? Buffer.from(event.body, "base64")
        : event.body;
    }

    const upstreamResponse = await fetch(`${UPSTREAM}${apiPath}${query}`, {
      method,
      headers,
      body,
      redirect: "manual"
    });

    return {
      statusCode: upstreamResponse.status,
      headers: {
        ...corsHeaders,
        "Content-Type": upstreamResponse.headers.get("content-type") || "application/json"
      },
      body: await upstreamResponse.text()
    };
  } catch (_error) {
    return {
      statusCode: 502,
      headers: corsHeaders,
      body: JSON.stringify({ error: "License service is temporarily unavailable" })
    };
  }
};
