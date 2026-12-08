/**
 * Steam 创意工坊描述 (BBCode) 转成 HTML.
 * 先把全部文字做 HTML 转义, 再只把认识的标签换成固定的 HTML; 链接和图片只接受 http(s),
 * 所以结果可以安全地放进 v-html, 描述里写的 HTML 只会原样显示成文字
 */

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** 只接受 http(s) 链接 (已经转义过, 可以直接放进属性) */
const safeUrl = (url: string) => (/^https?:\/\/[^\s"]+$/i.test(url.trim()) ? url.trim() : null);

const link = (url: string, text: string) => {
  const href = safeUrl(url);
  return href ? `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow">${text}</a>` : text;
};

/** 成对的简单标签 */
const simple: [string, string][] = [
  ["b", "strong"],
  ["i", "em"],
  ["u", "u"],
  ["strike", "s"],
  ["h1", "h3"],
  ["h2", "h4"],
  ["h3", "h5"],
  ["spoiler", 'span class="spoiler"'],
  ["table", "table"],
  ["tr", "tr"],
  ["th", "th"],
  ["td", "td"],
];

function convert(text: string): string {
  let s = escapeHtml(text);

  // 列表和表格里的换行是排版用的, 不能变成 <br>
  s = s.replace(/\s*(\[\/?(?:list|olist|\*|table|tr|th|td)\])\s*/gi, "$1");

  s = s.replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/gi, (_, url: string, inner: string) => link(url, inner));
  s = s.replace(/\[url\]([\s\S]*?)\[\/url\]/gi, (_, url: string) => link(url, url));
  s = s.replace(/\[img\]([\s\S]*?)\[\/img\]/gi, (_, url: string) => {
    const src = safeUrl(url);
    return src ? `<img src="${src}" loading="lazy" decoding="async" alt="" />` : "";
  });
  // 没写成标签的网址也变成链接 (前面不是引号, 等号, 方括号, 说明不在属性或标签里)
  // 句末的标点不算网址的一部分
  s = s.replace(
    /(^|[^"=\]\w/])(https?:\/\/[^\s<[]+?)([.,;:!?)\]]*(?=\s|<|\[|$))/gi,
    (_, pre: string, url: string, tail: string) => pre + link(url, url) + tail,
  );

  for (const [tag, html] of simple) {
    const close = html.split(" ")[0];
    s = s.replace(new RegExp(`\\[${tag}\\]([\\s\\S]*?)\\[\\/${tag}\\]`, "gi"), `<${html}>$1</${close}>`);
  }
  s = s.replace(/\[quote(?:=([^\]]*))?\]([\s\S]*?)\[\/quote\]/gi, (_, who: string | undefined, inner: string) =>
    who ? `<blockquote><cite>${who}</cite>${inner}</blockquote>` : `<blockquote>${inner}</blockquote>`,
  );
  s = s.replace(/\[code\]([\s\S]*?)\[\/code\]/gi, "<pre>$1</pre>");
  s = s.replace(/\[hr\]\[\/hr\]|\[hr\]/gi, "<hr />");
  s = s.replace(/\[list\]([\s\S]*?)\[\/list\]/gi, "<ul>$1</ul>");
  s = s.replace(/\[olist\]([\s\S]*?)\[\/olist\]/gi, "<ol>$1</ol>");
  s = s.replace(/\[\*\]([\s\S]*?)(?=\[\*\]|<\/ul>|<\/ol>)/gi, "<li>$1</li>");

  return s.replace(/\r?\n/g, "<br />");
}

export function bbcodeToHtml(text: string | null | undefined): string {
  if (!text) return "";
  // [noparse] 里的内容原样显示
  return text
    .split(/(\[noparse\][\s\S]*?\[\/noparse\])/i)
    .map(part =>
      /^\[noparse\]/i.test(part) ? escapeHtml(part.slice(9, -10)).replace(/\r?\n/g, "<br />") : convert(part),
    )
    .join("");
}

/** 纯文字摘要: 去掉标签, 用在列表卡片上 */
export function bbcodeToText(text: string | null | undefined, max = 120): string {
  if (!text) return "";
  const plain = text
    .replace(/\[img\][\s\S]*?\[\/img\]/gi, "")
    .replace(/\[\/?[a-z0-9*]+(?:=[^\]]*)?\]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max)}…` : plain;
}
