import { chatCompletion, isLlmConfigured } from "./llm.js";
import { INTENT_SYSTEM } from "./prompts.js";

export type IntentResult = {
  relevant: boolean;
  intent: string;
  intentLabel: string;
  reply: string;
};

const APP_HINT =
  /(做|改|加|删|换|调|生成|创建|页面|按钮|标题|颜色|字体|布局|样式|卡片|列表|表单|图表|仪表盘|待办|落地页|交互|点击|动画|深色|浅色|响应式|预览)/;

const OFF_HINT =
  /(天气|气温|新闻|股票|比特币|今天吃|你好啊?|在吗|讲个笑话|写一篇|作文|论文|翻译这|帮我算|数学题|高考|恋爱|星座|算命|谁是总统|chatgpt|你是谁)/;

function parseIntent(raw: string): IntentResult | null {
  const text = raw.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : text).trim();
  const jsonMatch = body.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    const data = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    const relevant = Boolean(data.relevant);
    const intent = typeof data.intent === "string" ? data.intent.trim() : "unclear";
    const intentLabel =
      typeof data.intentLabel === "string" && data.intentLabel.trim()
        ? data.intentLabel.trim().slice(0, 20)
        : relevant
          ? "页面相关"
          : "与项目无关";
    const reply =
      typeof data.reply === "string" ? data.reply.trim().slice(0, 300) : "";
    return { relevant, intent, intentLabel, reply };
  } catch {
    return null;
  }
}

function offlineIntent(prompt: string, hasPage: boolean): IntentResult {
  const t = prompt.trim();
  if (!t) {
    return {
      relevant: false,
      intent: "unclear",
      intentLabel: "意图不清",
      reply:
        "我没看懂要改什么。可以说具体一点，例如「把主按钮改成橙色」或「加一个搜索框」。",
    };
  }
  if (OFF_HINT.test(t) && !APP_HINT.test(t)) {
    return {
      relevant: false,
      intent: "chitchat",
      intentLabel: "闲聊闲扯",
      reply: `我理解你可能在「闲聊」，但这里是网页搭建工作台。当前${hasPage ? "已有预览页，" : "还没有页面，"}请直接说想生成或修改什么，例如「做一个会员价目表」或「标题再醒目一点」。`,
    };
  }
  if (APP_HINT.test(t) || (!hasPage && t.length >= 4)) {
    return {
      relevant: true,
      intent: hasPage ? "modify_ui" : "create",
      intentLabel: hasPage ? "修改页面" : "新建页面",
      reply: "",
    };
  }
  return {
    relevant: false,
    intent: "unclear",
    intentLabel: "意图不清",
    reply: `我暂时没法把这句话落实到${hasPage ? "当前页面" : "新页面"}上。请用改页面的说法再说一次，例如「增加统计卡片」或「把图表改成折线」。`,
  };
}

function fallbackOffTopicReply(intentLabel: string, hasPage: boolean): string {
  return `我识别到你的意图偏「${intentLabel}」，和当前${hasPage ? "预览项目" : "网页搭建任务"}关系不大。请改成可执行的页面需求，例如「做一个课程报名页」或「把导航改成横向」。`;
}

export async function classifyIntent(input: {
  prompt: string;
  historyText: string;
  currentHtml: string;
  projectTitle?: string;
}): Promise<IntentResult> {
  const hasPage = Boolean(input.currentHtml?.trim());

  if (!isLlmConfigured()) {
    return offlineIntent(input.prompt, hasPage);
  }

  const htmlHint = hasPage
    ? `当前已有预览 HTML（截断）：\n${input.currentHtml.slice(0, 2500)}`
    : "当前还没有生成过页面。";

  const user = `项目标题：${input.projectTitle || "未命名项目"}

用户消息：
${input.prompt}

${htmlHint}

最近对话摘要：
${input.historyText || "(无)"}`;

  try {
    const raw = await chatCompletion({
      system: INTENT_SYSTEM,
      user,
      temperature: 0.1,
      maxTokens: 220,
    });
    const parsed = parseIntent(raw) || offlineIntent(input.prompt, hasPage);
    if (!parsed.relevant && !parsed.reply) {
      parsed.reply = fallbackOffTopicReply(parsed.intentLabel, hasPage);
    }
    if (parsed.relevant) parsed.reply = "";
    return parsed;
  } catch {
    return offlineIntent(input.prompt, hasPage);
  }
}
