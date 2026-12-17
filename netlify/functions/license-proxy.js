const UPSTREAM = "https://almohands-license-api.gamfd87.workers.dev";
const ALLOWED_PATHS = [
  /^\/health$/,
  /^\/api\/v1\/license\/(check|trial\/start|activate)$/
];

exports.handler = async (event) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Cache-Control": "no-store"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }

  const rawPath = event.path || "/";
  const marker = "/.netlify/functions/license-proxy";
  let apiPath = rawPath.includes(marker)
    ? rawPath.slice(rawPath.indexOf(marker) + marker.length)
    : rawPath;

  if (!apiPath || apiPath === "/") {
    return { statusCode: 400, headers: corsHeaders, body: "Missing API path" };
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

    const responseBody = await upstreamResponse.text();
    return {
      statusCode: upstreamResponse.status,
      headers: {
        ...corsHeaders,
        "Content-Type": upstreamResponse.headers.get("content-type") || "application/json"
      },
      body: responseBody
    };
  } catch (_error) {
    return {
      statusCode: 502,
      headers: corsHeaders,
      body: JSON.stringify({ error: "License service is temporarily unavailable" })
    };
  }
};
