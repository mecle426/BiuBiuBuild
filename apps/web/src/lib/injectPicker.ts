import type { SelectionMeta } from "../api/projects";

function escapeForScript(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/<\//g, "<\\/");
}

export function injectPicker(html: string, initial: SelectionMeta[] = []): string {
  const initialJson = JSON.stringify(
    initial.map((item) => ({
      tagName: item.tagName,
      cssPath: item.cssPath,
      outerHTML: item.outerHTML,
      label: item.label || "",
    })),
  );

  const pickerScript = `
<style id="biubiu-picker-style">
  html.biubiu-pick-mode, html.biubiu-pick-mode body, html.biubiu-pick-mode * {
    cursor: crosshair !important;
  }
  .biubiu-pick-hover:not(.biubiu-pick-selected) {
    outline: 2px dashed rgba(13, 115, 119, 0.85) !important;
    outline-offset: 2px !important;
    background-color: rgba(13, 115, 119, 0.08) !important;
    box-shadow: 0 0 0 4px rgba(13, 115, 119, 0.12) !important;
    transition: outline 0.12s ease, box-shadow 0.12s ease, background-color 0.12s ease !important;
  }
  .biubiu-pick-selected {
    outline: 2px solid #e85d04 !important;
    outline-offset: 3px !important;
    background-color: rgba(232, 93, 4, 0.12) !important;
    box-shadow:
      0 0 0 4px rgba(232, 93, 4, 0.18),
      0 8px 24px rgba(232, 93, 4, 0.18) !important;
    position: relative !important;
    z-index: 2147483646 !important;
  }
  .biubiu-pick-badge {
    position: absolute !important;
    top: -11px !important;
    left: -11px !important;
    z-index: 2147483647 !important;
    min-width: 20px !important;
    height: 20px !important;
    padding: 0 5px !important;
    border-radius: 999px !important;
    background: #e85d04 !important;
    color: #fff !important;
    font-size: 11px !important;
    font-family: system-ui, sans-serif !important;
    font-weight: 700 !important;
    line-height: 20px !important;
    text-align: center !important;
    box-shadow: 0 4px 12px rgba(232, 93, 4, 0.35) !important;
    pointer-events: none !important;
  }
</style>
<script>
(function () {
  document.documentElement.classList.add("biubiu-pick-mode");
  var hoverEl = null;
  var selected = [];
  var initialSelections = ${initialJson};

  function cssPath(el) {
    if (!el || el.nodeType !== 1) return "";
    if (el.id && !String(el.id).startsWith("biubiu-")) return "#" + CSS.escape(el.id);
    var parts = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && parts.length < 8) {
      var tag = cur.tagName.toLowerCase();
      if (tag === "html") break;
      if (tag === "body") {
        parts.unshift("body");
        break;
      }
      var parent = cur.parentElement;
      var name = tag;
      if (parent) {
        var siblings = Array.from(parent.children).filter(function (c) {
          return c.tagName === cur.tagName;
        });
        // 始终带 nth-of-type，避免同类兄弟被误匹配
        name += ":nth-of-type(" + (siblings.indexOf(cur) + 1) + ")";
      }
      parts.unshift(name);
      cur = parent;
    }
    return parts.join(" > ");
  }

  function cleanOuterHTML(el) {
    var clone = el.cloneNode(true);
    clone.classList.remove("biubiu-pick-hover", "biubiu-pick-selected");
    clone.querySelectorAll(".biubiu-pick-badge").forEach(function (b) { b.remove(); });
    clone.querySelectorAll(".biubiu-pick-hover, .biubiu-pick-selected").forEach(function (n) {
      n.classList.remove("biubiu-pick-hover", "biubiu-pick-selected");
      if (!n.className) n.removeAttribute("class");
    });
    if (!clone.className) clone.removeAttribute("class");
    // 去掉仅由点选临时加上的 style 干扰（我们只用 class 高亮，一般无）
    return (clone.outerHTML || "").slice(0, 2000);
  }

  function shortText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll(".biubiu-pick-badge").forEach(function (b) { b.remove(); });
    var t = (clone.innerText || clone.textContent || el.getAttribute("placeholder") || el.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim();
    if (!t && el.tagName) t = el.tagName.toLowerCase();
    return t.slice(0, 24);
  }

  function isMeta(el) {
    if (!el || !el.tagName) return true;
    var tag = el.tagName.toLowerCase();
    return tag === "html" || tag === "body" || tag === "script" || tag === "style" || el.classList.contains("biubiu-pick-badge");
  }

  function clearHover() {
    if (hoverEl && selected.indexOf(hoverEl) < 0) {
      hoverEl.classList.remove("biubiu-pick-hover");
    }
    hoverEl = null;
  }

  function refreshBadges() {
    document.querySelectorAll(".biubiu-pick-badge").forEach(function (b) { b.remove(); });
    document.querySelectorAll(".biubiu-pick-selected").forEach(function (el) {
      if (selected.indexOf(el) < 0) el.classList.remove("biubiu-pick-selected");
    });
    selected.forEach(function (el, i) {
      el.classList.add("biubiu-pick-selected");
      el.classList.remove("biubiu-pick-hover");
      var badge = document.createElement("span");
      badge.className = "biubiu-pick-badge";
      badge.textContent = String(i + 1);
      el.appendChild(badge);
    });
  }

  function emit() {
    parent.postMessage({
      source: "biubiu-picker",
      selections: selected.map(function (el) {
        return {
          tagName: el.tagName.toLowerCase(),
          cssPath: cssPath(el),
          outerHTML: cleanOuterHTML(el),
          label: shortText(el)
        };
      })
    }, "*");
  }

  function findByPath(path) {
    try {
      return document.querySelector(path);
    } catch (err) {
      return null;
    }
  }

  function restoreInitial() {
    selected = [];
    (initialSelections || []).forEach(function (item) {
      var el = findByPath(item.cssPath);
      if (el && selected.indexOf(el) < 0 && selected.length < 8) selected.push(el);
    });
    refreshBadges();
  }

  document.addEventListener("mousemove", function (e) {
    var t = e.target;
    if (isMeta(t) || selected.indexOf(t) >= 0) {
      clearHover();
      return;
    }
    if (hoverEl === t) return;
    clearHover();
    hoverEl = t;
    hoverEl.classList.add("biubiu-pick-hover");
  }, true);

  document.addEventListener("mouseleave", clearHover, true);

  document.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var t = e.target;
    if (t && t.classList && t.classList.contains("biubiu-pick-badge")) {
      t = t.parentElement;
    }
    if (isMeta(t)) return;

    var idx = selected.indexOf(t);
    if (idx >= 0) {
      t.classList.remove("biubiu-pick-selected");
      selected.splice(idx, 1);
    } else {
      if (selected.length >= 8) return;
      selected.push(t);
    }
    clearHover();
    refreshBadges();
    emit();
  }, true);

  restoreInitial();
})();
</script><!-- biubiu-pick:${escapeForScript(String(initial.length))}:${escapeForScript(initial.map((i) => i.cssPath).join("|"))} -->`;

  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${pickerScript}</body>`);
  }
  return html + pickerScript;
}
