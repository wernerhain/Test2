const display = document.getElementById("display");

let current = "0";   // aktuelle Eingabe
let stored = null;   // gespeicherte Zahl
let operator = null; // + - * /
let resetNext = false;

function render() {
  display.textContent = current;
}

function inputNumber(n) {
  if (current === "Fehler" || resetNext) {
    current = "0";
    resetNext = false;
  }
  if (n === "." && current.includes(".")) return;
  current = current === "0" && n !== "." ? n : current + n;
  render();
}

function calculate(a, b, op) {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return b === 0 ? null : a / b;
  }
  return b;
}

function format(value) {
  return String(parseFloat(value.toPrecision(12)));
}

function equals() {
  if (operator === null || stored === null || current === "Fehler") return;
  const result = calculate(stored, parseFloat(current), operator);
  current = result === null ? "Fehler" : format(result);
  stored = null;
  operator = null;
  resetNext = true;
  render();
}

function setOperator(op) {
  if (current === "Fehler") return;
  if (operator !== null && !resetNext) equals();
  if (current === "Fehler") return;
  stored = parseFloat(current);
  operator = op;
  resetNext = true;
}

function clearAll() {
  current = "0";
  stored = null;
  operator = null;
  resetNext = false;
  render();
}

function backspace() {
  if (resetNext || current === "Fehler") return;
  current = current.length > 1 ? current.slice(0, -1) : "0";
  render();
}

document.querySelector(".keys").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.num) inputNumber(btn.dataset.num);
  else if (btn.dataset.op) setOperator(btn.dataset.op);
  else if (btn.dataset.action === "equals") equals();
  else if (btn.dataset.action === "clear") clearAll();
  else if (btn.dataset.action === "back") backspace();
});

document.addEventListener("keydown", (e) => {
  const k = e.key;
  if (/^[0-9]$/.test(k)) inputNumber(k);
  else if (k === "." || k === ",") inputNumber(".");
  else if ("+-*/".includes(k)) setOperator(k);
  else if (k === "Enter" || k === "=") { e.preventDefault(); equals(); }
  else if (k === "Backspace") backspace();
  else if (k === "Escape") clearAll();
});
