import { processRequest } from "./brain/central-brain";
import { createPlan } from "./brain/planner";

const corsHeaders = {
"Access-Control-Allow-Origin": "https://dawssimo7-byte.github.io",
"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
"Access-Control-Allow-Headers": "Content-Type"
};

function json(data: unknown, status = 200): Response {
return new Response(JSON.stringify(data), {
status,
headers: {
"Content-Type": "application/json; charset=utf-8",
...corsHeaders
}
});
}

export default {
async fetch(request: Request): Promise<Response> {
const url = new URL(request.url);

if (request.method === "OPTIONS") {
  return new Response(null, {
    status: 204,
    headers: corsHeaders
  });
}

if (request.method === "GET" && url.pathname === "/") {
  return json({
    name: "E-commerce HQ",
    status: "online",
    message: "Cloudflare Worker is running"
  });
}

if (request.method === "GET" && url.pathname === "/health") {
  return json({
    status: "healthy",
    service: "ecommerce-hq-backend",
    timestamp: new Date().toISOString()
  });
}

if (request.method === "POST" && url.pathname === "/api/chat") {
  try {
    const body = await request.json() as {
      message?: string;
      projectId?: string;
    };

    const result = processRequest({
      message: body.message ?? "",
      projectId: body.projectId
    });

    return json(
      result,
      result.status === "rejected" ? 400 : 200
    );
  } catch {
    return json({
      status: "rejected",
      message: "تعذر قراءة الطلب. تحقق من صيغة البيانات."
    }, 400);
  }
}

if (request.method === "POST" && url.pathname === "/api/plan") {
  try {
    const body = await request.json() as {
      message?: string;
    };

    const plan = createPlan(body.message ?? "");
    return json(plan);
  } catch {
    return json({
      status: "rejected",
      message: "تعذر إنشاء الخطة. تحقق من الطلب."
    }, 400);
  }
}

return json({
  status: "not_found",
  message: "المسار غير موجود."
}, 404);

}
};
