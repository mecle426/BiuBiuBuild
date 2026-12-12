export function extractHtml(raw: string): string | null {
  const fenced = raw.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const text = (fenced ? fenced[1] : raw).trim();
  const doc =
    text.match(/<!DOCTYPE html[\s\S]*<\/html>/i) ||
    text.match(/<html[\s\S]*<\/html>/i);
  if (!doc) return null;
  let html = doc[0];
  if (!/^<!DOCTYPE/i.test(html)) {
    html = "<!DOCTYPE html>\n" + html;
  }
  return html;
}

/** body 里是否已有可展示内容（用于流式预览，跳过纯 head 阶段） */
export function hasRenderableBody(html: string): boolean {
  if (!html || html.includes("正在绘制页面")) return false;
  const m = html.match(/<body[^>]*>([\s\S]*)/i);
  if (!m) return false;
  const inner = m[1]
    .replace(/<\/body>[\s\S]*$/i, "")
    .replace(/<\/html>[\s\S]*$/i, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[\s\S]*$/i, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return inner.length >= 12;
}

/**
 * 从流式未完成输出中拼出可预览 HTML。
 * 仍在写 head、尚无 body 内容时返回 null（调用方应继续展示上一版，避免白屏）。
 */
export function previewFromPartial(raw: string): string | null {
  const complete = extractHtml(raw);
  if (complete) return complete;

  let text = raw;
  const openFence = raw.match(/```(?:html)?\s*([\s\S]*)$/i);
  if (openFence) text = openFence[1];

  const start = text.search(/<!DOCTYPE html|<html/i);
  if (start < 0) return null;

  let html = text.slice(start).trim();
  if (!/^<!DOCTYPE/i.test(html) && /^<html/i.test(html)) {
    html = "<!DOCTYPE html>\n" + html;
  }

  if (/<\/html>/i.test(html)) return html;

  // 还在 head：不生成占位白屏页，等 body 有内容再推
  if (!/<body[\s>]/i.test(html)) return null;

  if (!/<\/body>/i.test(html)) html += "</body>";
  if (!/<\/html>/i.test(html)) html += "</html>";
  if (!hasRenderableBody(html)) return null;
  return html;
}

export function isLikelyHtml(html: string): boolean {
  return /<html[\s\S]*<\/html>/i.test(html);
}

/** Demo fallback when LLM is unavailable */
export function demoFallbackHtml(prompt: string): string {
  const safe = prompt.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]!));
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>BiuBiu Demo</title>
  <style>
    body{margin:0;font-family:system-ui,sans-serif;background:#f5f5f4;color:#1c1917;min-height:100vh;display:grid;place-items:center}
    main{width:min(440px,92vw);background:#fff;border-radius:16px;padding:28px;box-shadow:0 10px 30px rgba(0,0,0,.06)}
    h1{margin:0 0 8px;font-size:1.4rem}
    p{color:#78716c;line-height:1.5}
    button{margin-top:16px;border:0;background:#0f766e;color:#fff;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:600}
    #n{font-weight:700}
  </style>
</head>
<body>
  <main>
    <h1>已生成可交互 Demo</h1>
    <p>需求：${safe}</p>
    <p>点击次数：<span id="n">0</span></p>
    <button id="b">点我 +1</button>
  </main>
  <script>
    let n=0; document.getElementById('b').onclick=()=>{ n+=1; document.getElementById('n').textContent=String(n); };
  </script>
</body>
</html>`;
}
