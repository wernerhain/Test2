// Wissenschaftlicher Taschenrechner – eigener Parser, kein eval

const exprEl = document.getElementById("expr");
const resultEl = document.getElementById("result");
const angleIndicator = document.getElementById("angle-indicator");
const secondIndicator = document.getElementById("second-indicator");
const btnSecond = document.getElementById("btn-second");
const btnAngle = document.getElementById("btn-angle");

let expr = "";          // eingegebener Ausdruck
let ans = 0;            // letztes Ergebnis
let degrees = true;     // DEG oder RAD
let second = false;     // 2nd-Taste aktiv
let justEvaluated = false;

// ---------- Tokenizer ----------

const NAMES = ["asin", "acos", "atan", "sin", "cos", "tan", "ln", "log", "Ans", "π", "e", "√"];
const FUNCTIONS = ["asin", "acos", "atan", "sin", "cos", "tan", "ln", "log", "√"];

function tokenize(str) {
  const tokens = [];
  let i = 0;
  while (i < str.length) {
    const c = str[i];
    if (c === " ") { i++; continue; }

    if (/[0-9.]/.test(c)) {
      let num = "";
      while (i < str.length && /[0-9.]/.test(str[i])) num += str[i++];
      if ((num.match(/\./g) || []).length > 1 || num === ".") throw new Error("Zahl");
      tokens.push({ type: "num", value: parseFloat(num) });
      continue;
    }

    const name = NAMES.find((n) => str.startsWith(n, i));
    if (name) {
      tokens.push({ type: FUNCTIONS.includes(name) ? "func" : "const", value: name });
      i += name.length;
      continue;
    }

    const ops = { "+": "+", "-": "-", "−": "-", "*": "*", "×": "*", "/": "/", "÷": "/",
                  "^": "^", "!": "!", "%": "%", "(": "(", ")": ")" };
    if (ops[c]) {
      tokens.push({ type: "op", value: ops[c] });
      i++;
      continue;
    }
    throw new Error("Zeichen");
  }
  return tokens;
}

// ---------- Parser (rekursiver Abstieg) ----------

function evaluate(str) {
  const tokens = tokenize(str);
  let pos = 0;

  const peek = () => tokens[pos];
  const isOp = (v) => peek() && peek().type === "op" && peek().value === v;
  const startsPrimary = () => {
    const t = peek();
    return t && (t.type === "num" || t.type === "const" || t.type === "func" ||
                 (t.type === "op" && t.value === "("));
  };

  // Summe/Differenz
  function parseExpression() {
    let left = parseTerm();
    while (isOp("+") || isOp("-")) {
      const op = tokens[pos++].value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  // Produkt/Quotient, implizite Multiplikation (2π, 3(4+1))
  function parseTerm() {
    let left = parseUnary();
    while (true) {
      if (isOp("*")) { pos++; left *= parseUnary(); }
      else if (isOp("/")) {
        pos++;
        const right = parseUnary();
        if (right === 0) throw new Error("Division durch 0");
        left /= right;
      }
      else if (startsPrimary()) { left *= parseUnary(); }
      else break;
    }
    return left;
  }

  // Vorzeichen (−2^2 = −4)
  function parseUnary() {
    if (isOp("-")) { pos++; return -parseUnary(); }
    if (isOp("+")) { pos++; return parseUnary(); }
    return parsePower();
  }

  // Potenz, rechtsassoziativ (2^3^2 = 512)
  function parsePower() {
    const base = parsePostfix();
    if (isOp("^")) {
      pos++;
      const exponent = parseUnary();
      return Math.pow(base, exponent);
    }
    return base;
  }

  // Fakultät und Prozent
  function parsePostfix() {
    let value = parsePrimary();
    while (isOp("!") || isOp("%")) {
      const op = tokens[pos++].value;
      value = op === "!" ? factorial(value) : value / 100;
    }
    return value;
  }

  function parsePrimary() {
    const t = peek();
    if (!t) throw new Error("Unvollständig");

    if (t.type === "num") { pos++; return t.value; }

    if (t.type === "const") {
      pos++;
      if (t.value === "π") return Math.PI;
      if (t.value === "e") return Math.E;
      return ans; // Ans
    }

    if (t.type === "func") {
      pos++;
      const arg = isOp("(") ? parseParen() : parsePostfix();
      return applyFunction(t.value, arg);
    }

    if (isOp("(")) return parseParen();

    throw new Error("Unerwartet");
  }

  // Klammer; fehlende ")" am Ende wird ergänzt
  function parseParen() {
    pos++; // "("
    const value = parseExpression();
    if (isOp(")")) pos++;
    else if (pos < tokens.length) throw new Error("Klammer");
    return value;
  }

  const result = parseExpression();
  if (pos < tokens.length) throw new Error("Unerwartet");
  if (!Number.isFinite(result)) throw new Error("Ungültig");
  return result;
}

function factorial(n) {
  if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error("Fakultät");
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

const snap = (v) => (Math.abs(v) < 1e-12 ? 0 : v);

function applyFunction(name, x) {
  const toRad = (v) => (degrees ? (v * Math.PI) / 180 : v);
  const fromRad = (v) => (degrees ? (v * 180) / Math.PI : v);

  switch (name) {
    case "sin": return snap(Math.sin(toRad(x)));
    case "cos": return snap(Math.cos(toRad(x)));
    case "tan": {
      if (snap(Math.cos(toRad(x))) === 0) throw new Error("tan undefiniert");
      return snap(Math.tan(toRad(x)));
    }
    case "asin":
      if (x < -1 || x > 1) throw new Error("Bereich");
      return fromRad(Math.asin(x));
    case "acos":
      if (x < -1 || x > 1) throw new Error("Bereich");
      return fromRad(Math.acos(x));
    case "atan": return fromRad(Math.atan(x));
    case "ln":
      if (x <= 0) throw new Error("Bereich");
      return Math.log(x);
    case "log":
      if (x <= 0) throw new Error("Bereich");
      return Math.log10(x);
    case "√":
      if (x < 0) throw new Error("Bereich");
      return Math.sqrt(x);
  }
  throw new Error("Funktion");
}

function format(v) {
  const abs = Math.abs(v);
  if (abs !== 0 && (abs >= 1e15 || abs < 1e-9)) {
    return v.toExponential(8).replace(/\.?0+e/, "e");
  }
  return String(parseFloat(v.toPrecision(12)));
}

// ---------- Anzeige ----------

function render(final = false) {
  exprEl.textContent = expr;
  resultEl.classList.remove("preview", "error");

  if (expr === "") {
    resultEl.textContent = "0";
    return;
  }
  try {
    const value = evaluate(expr);
    resultEl.textContent = format(value);
    if (!final) resultEl.classList.add("preview");
    return value;
  } catch {
    if (final) {
      resultEl.textContent = "Fehler";
      resultEl.classList.add("error");
    } else {
      resultEl.textContent = "";
    }
    return null;
  }
}

function updateModes() {
  btnAngle.textContent = degrees ? "DEG" : "RAD";
  angleIndicator.textContent = degrees ? "DEG" : "RAD";
  btnSecond.classList.toggle("active", second);
  secondIndicator.textContent = second ? "2nd" : "";
  document.querySelectorAll("[data-fn]").forEach((b) => {
    b.textContent = second ? b.dataset.fn + "⁻¹" : b.dataset.fn;
  });
}

// ---------- Eingabe ----------

function insert(text) {
  const continues = /^[+−×÷^!%)]/.test(text);
  if (justEvaluated && !continues) expr = "";
  justEvaluated = false;

  if (text === ".") {
    const lastNumber = expr.match(/[0-9.]*$/)[0];
    if (lastNumber.includes(".")) return;
    if (lastNumber === "") text = "0.";
  }
  expr += text;
  render();
}

function backspace() {
  justEvaluated = false;
  const m = expr.match(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|√\(|Ans)$/);
  expr = m ? expr.slice(0, -m[0].length) : expr.slice(0, -1);
  render();
}

function clearAll() {
  expr = "";
  justEvaluated = false;
  render();
}

function equals() {
  if (expr === "") return;
  const value = render(true);
  if (value !== null && value !== undefined) {
    ans = value;
    const shown = format(value);
    expr = shown.includes("e") ? "Ans" : shown; // 1.5e+20 nicht als 1.5·e+20 lesen
    justEvaluated = true;
  }
}

function negate() {
  justEvaluated = false;
  expr = expr === "" ? "−" : "−(" + expr + ")";
  render();
}

function handleAction(action) {
  switch (action) {
    case "clear": clearAll(); break;
    case "back": backspace(); break;
    case "equals": equals(); break;
    case "negate": negate(); break;
    case "ans": insert("Ans"); break;
    case "angle": degrees = !degrees; updateModes(); render(); break;
    case "second": second = !second; updateModes(); break;
  }
}

document.querySelector(".keys").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.insert) insert(btn.dataset.insert);
  else if (btn.dataset.fn) {
    insert((second ? "a" : "") + btn.dataset.fn + "(");
    if (second) { second = false; updateModes(); }
  }
  else if (btn.dataset.action) handleAction(btn.dataset.action);
});

document.addEventListener("keydown", (e) => {
  const k = e.key;
  const map = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^", "(": "(", ")": ")",
                "!": "!", "%": "%", ".": ".", ",": ".", "p": "π", "e": "e" };
  if (/^[0-9]$/.test(k)) insert(k);
  else if (map[k]) { e.preventDefault(); insert(map[k]); }
  else if (k === "Enter" || k === "=") { e.preventDefault(); equals(); }
  else if (k === "Backspace") backspace();
  else if (k === "Escape") clearAll();
});

updateModes();
render();
