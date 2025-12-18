(() => {
  "use strict";

  const displayEl = document.getElementById("display");
  const expressionEl = document.getElementById("expression");
  const padEl = document.querySelector(".pad");
  const themeToggleEl = document.getElementById("themeToggle");

  const THEME_KEY = "calculator-app-js:theme";
  const MAX_ENTRY_LEN = 24;
  const RESULT_ROUND_DP = 12;

  const OP_FROM_UI = {
    "÷": "/",
    "×": "*",
    "−": "-",
    "+": "+",
  };

  const OP_TO_UI = {
    "/": "÷",
    "*": "×",
    "-": "−",
    "+": "+",
  };

  const PRECEDENCE = {
    "+": 1,
    "-": 1,
    "*": 2,
    "/": 2,
  };

  const formatter = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: RESULT_ROUND_DP,
  });

  function isOperator(t) {
    return t === "+" || t === "-" || t === "*" || t === "/";
  }

  function clampRound(n) {
    const f = 10 ** RESULT_ROUND_DP;
    return Math.round((n + Number.EPSILON) * f) / f;
  }

  function parseFiniteNumber(str) {
    const n = Number(str);
    return Number.isFinite(n) ? n : null;
  }

  function formatForDisplayNumber(n) {
    if (!Number.isFinite(n)) return "Error";
    const abs = Math.abs(n);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) {
      return n.toExponential(6).replace("e+", "e");
    }
    return formatter.format(n);
  }

  function formatEntryForDisplay(entry) {
    // Keep entry un-grouped while typing (no commas), but soften "-0" style cases
    if (entry === "") return "0";
    if (entry === "-0") return "0";
    return entry;
  }

  function applyBinary(a, b, op) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    switch (op) {
      case "+":
        return clampRound(a + b);
      case "-":
        return clampRound(a - b);
      case "*":
        return clampRound(a * b);
      case "/":
        if (b === 0) return null;
        return clampRound(a / b);
      default:
        return null;
    }
  }

  function toRpn(tokens) {
    const out = [];
    const ops = [];
    for (const t of tokens) {
      if (isOperator(t)) {
        while (ops.length > 0) {
          const top = ops[ops.length - 1];
          if (!isOperator(top)) break;
          if (PRECEDENCE[top] >= PRECEDENCE[t]) {
            out.push(ops.pop());
          } else {
            break;
          }
        }
        ops.push(t);
      } else {
        out.push(t);
      }
    }
    while (ops.length > 0) out.push(ops.pop());
    return out;
  }

  function evalRpn(rpn) {
    const stack = [];
    for (const t of rpn) {
      if (!isOperator(t)) {
        const n = parseFiniteNumber(t);
        if (n === null) return null;
        stack.push(n);
        continue;
      }
      if (stack.length < 2) return null;
      const b = stack.pop();
      const a = stack.pop();
      const res = applyBinary(a, b, t);
      if (res === null) return null;
      stack.push(res);
    }
    if (stack.length !== 1) return null;
    return stack[0];
  }

  function evaluateTokens(tokens) {
    // tokens: [num, op, num, op, num ...]
    if (!tokens.length) return 0;
    const cleaned = tokens.slice();
    if (isOperator(cleaned[cleaned.length - 1])) cleaned.pop();
    if (!cleaned.length) return 0;
    return evalRpn(toRpn(cleaned));
  }

  function tokensToExpression(tokens, entry) {
    const parts = [];
    for (const t of tokens) {
      parts.push(isOperator(t) ? OP_TO_UI[t] : t);
    }
    // Include current entry in the expression line if there's a pending operator
    if (entry !== "" && tokens.length > 0 && isOperator(tokens[tokens.length - 1])) {
      parts.push(entry);
    }
    return parts.join(" ");
  }

  function extractRepeatOperation(tokens) {
    // Find last [op, number] pair from the end
    for (let i = tokens.length - 1; i >= 1; i--) {
      const t = tokens[i];
      const prev = tokens[i - 1];
      if (!isOperator(t) && isOperator(prev)) {
        const n = parseFiniteNumber(t);
        if (n === null) return { op: null, arg: null };
        return { op: prev, arg: n };
      }
    }
    return { op: null, arg: null };
  }

  class Calculator {
    constructor() {
      this.allClear();
    }

    allClear() {
      this.tokens = [];
      this.entry = "";
      this.error = false;
      this.justEvaluated = false;
      this.lastResult = null;
      this.repeatOp = null;
      this.repeatArg = null;
    }

    clearEntry() {
      if (this.error) {
        this.allClear();
        return;
      }
      this.entry = "";
      this.justEvaluated = false;
    }

    backspace() {
      if (this.error) {
        this.allClear();
        return;
      }
      if (this.entry.length > 0) {
        this.entry = this.entry.slice(0, -1);
        return;
      }
      const last = this.tokens[this.tokens.length - 1];
      if (isOperator(last)) this.tokens.pop();
    }

    inputDigit(d) {
      if (this.error) this.allClear();
      if (this.justEvaluated) {
        // Start a brand-new calculation when user types a digit after "="
        this.tokens = [];
        this.entry = "";
        this.justEvaluated = false;
      }

      if (this.entry.length >= MAX_ENTRY_LEN) return;
      if (this.entry === "0") {
        this.entry = d;
        return;
      }
      this.entry += d;
    }

    inputDecimal() {
      if (this.error) this.allClear();
      if (this.justEvaluated) {
        this.tokens = [];
        this.entry = "";
        this.justEvaluated = false;
      }
      if (this.entry === "") {
        this.entry = "0.";
        return;
      }
      if (this.entry.includes(".")) return;
      this.entry += ".";
    }

    inputOperator(op) {
      if (this.error) return;

      // Push entry if present
      if (this.entry !== "") {
        this.tokens.push(this.entry);
        this.entry = "";
      }

      // If operator is pressed right after "=", continue chaining with the result
      if (this.tokens.length === 0 && this.lastResult !== null) {
        this.tokens.push(String(this.lastResult));
      }

      if (this.tokens.length === 0) return;

      const last = this.tokens[this.tokens.length - 1];
      if (isOperator(last)) {
        this.tokens[this.tokens.length - 1] = op; // replace
      } else {
        this.tokens.push(op);
      }

      this.justEvaluated = false;
    }

    percent() {
      if (this.error) return;
      if (this.entry === "") return;

      const entryNum = parseFiniteNumber(this.entry);
      if (entryNum === null) return;

      // If we have "... <base> <op>" then % depends on op (common calculator behavior)
      if (this.tokens.length >= 2 && isOperator(this.tokens[this.tokens.length - 1])) {
        const op = this.tokens[this.tokens.length - 1];
        const baseToken = this.tokens[this.tokens.length - 2];
        const base = parseFiniteNumber(baseToken);
        if (base !== null && (op === "+" || op === "-")) {
          this.entry = String(clampRound((base * entryNum) / 100));
          return;
        }
      }

      // Default: turn entry into percent of 1 (divide by 100)
      this.entry = String(clampRound(entryNum / 100));
    }

    equals() {
      if (this.error) return;

      // Support repeated "=" behavior if there is no new expression,
      // e.g. "5 + 2 = = =" keeps adding 2.
      if (this.tokens.length === 0 && this.entry !== "" && this.repeatOp && this.repeatArg !== null) {
        const current = parseFiniteNumber(this.entry);
        if (current === null) return;
        const res = applyBinary(current, this.repeatArg, this.repeatOp);
        if (res === null) return this._setError();
        this.lastResult = res;
        this.entry = String(res);
        this.justEvaluated = true;
        return;
      }

      if (this.entry !== "") {
        this.tokens.push(this.entry);
        this.entry = "";
      }

      if (this.tokens.length === 0) return;
      if (isOperator(this.tokens[this.tokens.length - 1])) this.tokens.pop();
      if (this.tokens.length === 0) return;

      const result = evaluateTokens(this.tokens);
      if (result === null) return this._setError();

      const repeat = extractRepeatOperation(this.tokens);
      this.repeatOp = repeat.op;
      this.repeatArg = repeat.arg;

      this.lastResult = result;
      this.tokens = [];
      this.entry = String(result);
      this.justEvaluated = true;
    }

    _setError() {
      this.error = true;
      this.tokens = [];
      this.entry = "";
      this.justEvaluated = false;
      this.lastResult = null;
      this.repeatOp = null;
      this.repeatArg = null;
    }

    getUiState() {
      if (this.error) return { main: "Error", expr: "" };

      const expr = tokensToExpression(this.tokens, this.entry);

      // Main display preference: entry while typing; otherwise show the last committed value.
      if (this.entry !== "") {
        return { main: formatEntryForDisplay(this.entry), expr };
      }

      if (this.lastResult !== null && this.tokens.length === 0) {
        return { main: formatForDisplayNumber(this.lastResult), expr };
      }

      // If we are mid-expression with no entry, keep showing the last number
      // (e.g. after pressing an operator, common calculator behavior).
      if (this.tokens.length > 0) {
        const last = this.tokens[this.tokens.length - 1];
        const candidate = isOperator(last) ? this.tokens[this.tokens.length - 2] : last;
        if (candidate != null) return { main: formatEntryForDisplay(String(candidate)), expr };
      }

      return { main: "0", expr };
    }
  }

  const calc = new Calculator();

  function render() {
    const { main, expr } = calc.getUiState();
    displayEl.value = main;
    expressionEl.textContent = expr;
  }

  function setTheme(theme) {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem(THEME_KEY, "light");
      return;
    }
    document.documentElement.removeAttribute("data-theme");
    localStorage.setItem(THEME_KEY, "dark");
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      return;
    }
    const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)")?.matches;
    setTheme(prefersLight ? "light" : "dark");
  }

  function onPadClick(e) {
    const btn = e.target.closest("button");
    if (!btn) return;

    const digit = btn.dataset.digit;
    const opUi = btn.dataset.operator;
    const action = btn.dataset.action;

    if (digit != null) {
      calc.inputDigit(digit);
      render();
      return;
    }

    if (opUi != null) {
      const op = OP_FROM_UI[opUi] ?? opUi;
      calc.inputOperator(op);
      render();
      return;
    }

    switch (action) {
      case "decimal":
        calc.inputDecimal();
        break;
      case "equals":
        calc.equals();
        break;
      case "all-clear":
        calc.allClear();
        break;
      case "clear-entry":
        calc.clearEntry();
        break;
      case "backspace":
        calc.backspace();
        break;
      case "percent":
        calc.percent();
        break;
      default:
        break;
    }

    render();
  }

  function onKeyDown(e) {
    const { key } = e;

    // Prevent page scrolling on space if focused somewhere unexpected
    if (key === " ") return;

    if (key >= "0" && key <= "9") {
      calc.inputDigit(key);
      render();
      return;
    }

    if (key === "." || key === ",") {
      calc.inputDecimal();
      render();
      return;
    }

    if (key === "Enter" || key === "=") {
      e.preventDefault();
      calc.equals();
      render();
      return;
    }

    if (key === "Escape") {
      calc.allClear();
      render();
      return;
    }

    if (key === "Backspace") {
      e.preventDefault();
      calc.backspace();
      render();
      return;
    }

    if (key === "Delete") {
      calc.clearEntry();
      render();
      return;
    }

    if (key === "%" ) {
      calc.percent();
      render();
      return;
    }

    // Operators
    if (key === "+" || key === "-" || key === "*" || key === "/") {
      e.preventDefault();
      calc.inputOperator(key);
      render();
      return;
    }

    // Quick clear entry using "c"
    if (key === "c" || key === "C") {
      calc.clearEntry();
      render();
    }
  }

  padEl.addEventListener("click", onPadClick);
  document.addEventListener("keydown", onKeyDown);
  themeToggleEl.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    setTheme(current === "light" ? "dark" : "light");
  });

  initTheme();
  render();
})();


