exports.handler = async (event) => {
  const STATS_SECRET = process.env.STATS_SECRET;
  if (!STATS_SECRET)
    return { statusCode: 500, body: JSON.stringify({ ok:false, error:"STATS_SECRET not configured" }) };

  const qs = event.queryStringParameters || {};
  const start = qs.start;
  const end = qs.end;
  if (!start || !end)
    return { statusCode: 400, body: JSON.stringify({ ok:false, error:"start and end query params required" }) };

  const target = `https://taranjotsinghgim.netlify.app/.netlify/functions/get-stats?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&secret=${encodeURIComponent(STATS_SECRET)}`;

  try {
    const res = await fetch(target);
    const text = await res.text();
    return {
      statusCode: res.status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: text
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ ok:false, error: err.message }) };
  }
};