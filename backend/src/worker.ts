import { createPlan } from "./brain/planner";

interface Env {
  GEMINI_API_KEY: string;
}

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

const SYSTEM_PROMPT = `
أنت GPT Manager، العقل المركزي لنظام E-commerce HQ.

مهمتك مساعدة المستخدم في:
1. البحث عن المنتجات والأسواق والمنافسين.
2. التسويق والإعلانات وتحليل الحملات.
3. تحليل البيانات والأرباح والميزانيات.
4. إنشاء أفكار ومخططات للفيديوهات والصور.
5. إدارة الموردين والشحن.
6. إدارة متجر Shopify.
7. خدمة العملاء والردود.
8. تخطيط المشاريع وتنظيم المهام.

قواعد العمل:
- أجب باللغة التي يستخدمها المستخدم.
- قدم إجابات عملية ومنظمة.
- لا تدّع تنفيذ مهمة لم تنفذها فعلاً.
- لا تخترع بيانات أو نتائج بحث.
- لا تنفذ أي شراء أو دفع أو نشر إعلانات أو تعديل متجر دون موافقة المستخدم.
- عندما تحتاج إلى أداة خارجية، وضح ذلك للمستخدم.
- أنت مساعد ذكاء اصطناعي، ولست نظاماً ذا وعي مستقل.
`;

export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {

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
        ai: "Gemini connected"
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json({
        status: "healthy",
        service: "ecommerce-hq-backend",
        timestamp: new Date().toISOString()
      });
    }

    if (
      request.method === "POST" &&
      url.pathname === "/api/chat"
    ) {
      try {
        const body = await request.json() as {
          message?: string;
          projectId?: string;
        };

        const message = body.message?.trim();

        if (!message) {
          return json({
            status: "rejected",
            message: "يرجى كتابة رسالة."
          }, 400);
        }

        if (!env.GEMINI_API_KEY) {
          return json({
            status: "error",
            message: "مفتاح Gemini غير موجود في إعدادات الخادم."
          }, 500);
        }

        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  { text: SYSTEM_PROMPT }
                ]
              },
              contents: [
                {
                  role: "user",
                  parts: [
                    { text: message }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1024
              }
            })
          }
        );

        if (!response.ok) {
          if (response.status === 429) {
            return json({
              status: "error",
              message: "تم بلوغ حد الاستخدام. حاول لاحقاً."
            }, 429);
          }

          if (response.status === 403) {
            return json({
              status: "error",
              message: "الوصول إلى Gemini مرفوض. تحقق من صلاحية المفتاح."
            }, 403);
          }

          return json({
            status: "error",
            message: "حدث خطأ أثناء الاتصال بنموذج Gemini.",
            providerStatus: response.status
          }, 502);
        }

        const data = await response.json() as {
          candidates?: Array<{
            content?: {
              parts?: Array<{
                text?: string;
              }>;
            };
          }>;
        };

        const answer = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text ?? "")
          .join("")
          .trim();

        if (!answer) {
          return json({
            status: "error",
            message: "لم يُرجع Gemini إجابة نصية."
          }, 502);
        }

        return json({
          taskId: crypto.randomUUID(),
          status: "completed",
          message: answer,
          reply: answer,
          projectId: body.projectId,
          model: "gemini-3.8-flash",
          createdAt: new Date().toISOString()
        });

      } catch {
        return json({
          status: "error",
          message: "تعذر معالجة الطلب."
        }, 500);
      }
    }

    if (
      request.method === "POST" &&
      url.pathname === "/api/plan"
    ) {
      try {
        const body = await request.json() as {
          message?: string;
        };

        const plan = createPlan(body.message ?? "");

        return json(plan);

      } catch {
        return json({
          status: "rejected",
          message: "تعذر إنشاء خطة المهام."
        }, 400);
      }
    }

    return json({
      status: "not_found",
      message: "المسار غير موجود."
    }, 404);
  }
};
