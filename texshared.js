/* Shared LaTeX segmentation + rendering. Used at build time (validation) and runtime (display). */
function texSegments(str) {
  // returns array of {math:bool, s:string, display:bool}
  const out = [];
  let i = 0, buf = "";
  const pushText = () => { if (buf) { out.push({ math: false, s: buf }); buf = ""; } };
  while (i < str.length) {
    if (str[i] === "\\" && str[i + 1] === "$") { buf += "\\$"; i += 2; continue; }
    if (str.startsWith("\\begin{", i)) {
      const em = str.slice(i).match(/^\\begin\{(align\*?|aligned|gather\*?|eqnarray\*?|alignat\*?|cases)\}/);
      if (em) {
        const endTok = "\\end{" + em[1] + "}";
        const end = str.indexOf(endTok, i);
        if (end !== -1) {
          pushText();
          let body = str.slice(i + em[0].length, end);
          if (em[1].startsWith("eqnarray")) body = body.replace(/&=&/g, "&=");
          out.push({ math: true, display: true, s: "\\begin{aligned}" + body + "\\end{aligned}" });
          i = end + endTok.length; continue;
        }
      }
    }
    if (str[i] === "\\" && str[i + 1] === "[") {
      const end = str.indexOf("\\]", i + 2);
      if (end !== -1) { pushText(); out.push({ math: true, display: true, s: str.slice(i + 2, end) }); i = end + 2; continue; }
    }
    if (str[i] === "\\" && str[i + 1] === "(") {
      const end = str.indexOf("\\)", i + 2);
      if (end !== -1) { pushText(); out.push({ math: true, display: false, s: str.slice(i + 2, end) }); i = end + 2; continue; }
    }
    if (str[i] === "$" && str[i + 1] === "$") {
      const end = str.indexOf("$$", i + 2);
      if (end !== -1) { pushText(); out.push({ math: true, display: true, s: str.slice(i + 2, end) }); i = end + 2; continue; }
    }
    if (str[i] === "$") {
      // find closing $ not preceded by backslash
      let j = i + 1;
      while (j < str.length) {
        if (str[j] === "$" && str[j - 1] !== "\\") break;
        j++;
      }
      if (j < str.length) { pushText(); out.push({ math: true, display: false, s: str.slice(i + 1, j) }); i = j + 1; continue; }
    }
    buf += str[i]; i++;
  }
  pushText();
  return out;
}

/* a plain reading of a formula for screen readers, which cannot see KaTeX's drawing of it */
const TEX_WORDS = { cdot: "times", times: "times", div: "divided by", pm: "plus or minus", leq: "is at most", le: "is at most", geq: "is at least", ge: "is at least",
  neq: "is not equal to", ne: "is not equal to", angle: "angle", triangle: "triangle", degree: "degrees", circ: "degrees", pi: "pi", infty: "infinity", ldots: "and so on",
  dots: "and so on", cdots: "and so on", equiv: "is congruent to", cong: "is congruent to", sim: "is similar to", perp: "is perpendicular to", parallel: "is parallel to",
  sum: "sum", prod: "product", int: "integral", in: "in", cup: "union", cap: "intersection", to: "to", rightarrow: "to" };
function texToSpeech(tex) {
  let s = " " + tex + " ", prev;
  s = s.replace(/\\(?:q?quad|allowbreak|displaystyle|textstyle|left|right|big+[lr]?|limits|nolimits|hfill)(?![a-zA-Z])|\\hspace\*?\{[^}]*\}|\\[,;:! ]/gi, " ")
    .replace(/\\(?:begin|end)\{[^}]*\}(?:\{[^}]*\})?/g, " ").replace(/\\\\/g, ", ").replace(/&/g, " ");
  do {
    prev = s;
    s = s.replace(/\\(?:text|textbf|textit|textrm|mathrm|mathbf|mathit|mbox|operatorname|boxed)\s*\{([^{}]*)\}/g, " $1 ")
      .replace(/\\[dt]?frac\s*(\d)\s*(\d)/g, " $1 over $2 ").replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " ($1) over ($2) ")
      .replace(/\\[dt]?binom\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " $1 choose $2 ")
      .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, " root $1 of ($2) ").replace(/\\sqrt\s*\{([^{}]*)\}/g, " square root of ($1) ")
      .replace(/\\overline\s*\{([^{}]*)\}/g, " $1 bar ").replace(/\^\s*\{?\s*\\circ\s*\}?/g, " degrees ")
      .replace(/\^\s*\{([^{}]*)\}/g, " to the power $1 ").replace(/_\s*\{([^{}]*)\}/g, " sub $1 ").replace(/\{([^{}\\]*)\}/g, " $1 ");
  } while (s !== prev);
  return s.replace(/\^\s*2(?!\d)/g, " squared ").replace(/\^\s*3(?!\d)/g, " cubed ").replace(/\^/g, " to the power ").replace(/_/g, " sub ")
    .replace(/\\([a-zA-Z]+)/g, (m, w) => " " + (TEX_WORDS[w] || w) + " ").replace(/[\\{}$~]/g, " ").replace(/\(\s*([\w.]+)\s*\)/g, "$1")
    .replace(/</g, " is less than ").replace(/>/g, " is greater than ").replace(/=/g, " equals ").replace(/"/g, "").replace(/\s+/g, " ").trim();
}

/* TeX never breaks a line inside \text{...}, so a sentence used as an answer choice would run off
   a phone. Give it a place to break after each word, but only at the top level of the formula. */
function breakable(raw) {
  let out = "", depth = 0;
  for (let i = 0; i < raw.length; i++) {
    const m = !depth && /^\\(text|textrm|textbf|textit|mathrm|mbox)\s*\{([^{}$]*)\}/.exec(raw.slice(i, i + 400));
    if (m && m[2].trim().length > 12 && /[ ~]/.test(m[2].trim()) && !/[\^_]\s*$/.test(out)) {
      out += m[2].replace(/(\\ |[ ~])(?=[^ ~])/g, "$1\u0001").split("\u0001").map(w => "\\" + m[1] + "{" + w + "}").join("\\allowbreak ");
      i += m[0].length - 1; continue;
    }
    if (raw[i] === "\\") {
      const c = /^\\([a-zA-Z]+|[^])/.exec(raw.slice(i, i + 40));
      if (c) {
        if (c[1] === "left") depth++; else if (c[1] === "right") depth--;
        if (!depth && raw.length > 60 && /^(sin|cos|tan|cot|log)$/.test(c[1]) && /[}\w)]\s*$/.test(out) && !/\\[a-zA-Z]+\s*$/.test(out)) out += "\\allowbreak ";
        out += c[0]; i += c[0].length - 1; continue;
      }
    }
    if (raw[i] === "{") depth++; else if (raw[i] === "}") depth--;
    out += raw[i];
  }
  return out;
}

function texToHtml(str, katexObj, throwOnError) {
  const segs = texSegments(str);
  let html = "";
  for (const seg of segs) {
    if (seg.math) {
      // the text was HTML-escaped at build time; undo entities inside math before KaTeX
      let raw = seg.s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
      // a row of answer choices is one long formula: let it wrap at the gaps on a narrow screen
      if (!seg.display && raw.indexOf("\\begin") < 0) raw = breakable(raw).replace(/\\q?quad(?![a-zA-Z])|\\hspace\*?\{[^}]*\}/g, "$&\\allowbreak ");
      html += '<span role="math" aria-label="' + texToSpeech(raw) + '">' + katexObj.renderToString(raw, {
        throwOnError: !!throwOnError, displayMode: !!seg.display,
        strict: "ignore", output: "html"
      }) + "</span>";
    } else {
      html += seg.s.replace(/\\\$/g, "$").replace(/\\%/g, "%").replace(/\n/g, "<br>");
    }
  }
  return html;
}
if (typeof module !== "undefined") module.exports = { texSegments, texToHtml };
