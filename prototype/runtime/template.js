import { h } from "../vendor/preact.js";

const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
const WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

const parts = {};

export function definePart(tag, html, vals) {
  parts[tag] = { tree: parse(html), vals };
}

export function parse(html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  return t.content;
}

function lookup(expr, scope) {
  if (expr === "true") return true;
  if (expr === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
  const parts = expr.split(".");
  let v = scope[parts[0]];
  for (let i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
  return v;
}

function fill(text, scope) {
  return text.replace(HOLE, (_, e) => {
    const v = lookup(e, scope);
    return v == null ? "" : String(v);
  });
}

function props(el, scope) {
  const out = {};
  for (const a of el.attributes) {
    const whole = a.value.match(WHOLE);
    if (whole) out[a.name] = lookup(whole[1], scope);
    else out[a.name] = a.value.includes("{{") ? fill(a.value, scope) : a.value;
  }
  return out;
}

function children(node, scope) {
  const out = [];
  for (const c of node.childNodes) {
    const v = render(c, scope);
    if (Array.isArray(v)) out.push(...v);
    else if (v != null) out.push(v);
  }
  return out;
}

export function render(node, scope) {
  if (node.nodeType === 3) return node.data.includes("{{") ? fill(node.data, scope) : node.data;
  if (node.nodeType === 11) return children(node, scope);
  if (node.nodeType !== 1) return null;
  const tag = node.localName;
  if (tag === "sc-if") return lookup(node.getAttribute("value").match(WHOLE)[1], scope) ? children(node, scope) : null;
  if (tag === "sc-for") {
    const list = lookup(node.getAttribute("list").match(WHOLE)[1], scope) || [];
    const as = node.getAttribute("as");
    return list.flatMap((item) => children(node, { ...scope, [as]: item }));
  }
  if (parts[tag]) return children(parts[tag].tree, { ...scope, ...parts[tag].vals(props(node, scope), scope) });
  return h(tag, props(node, scope), ...children(node, scope));
}
