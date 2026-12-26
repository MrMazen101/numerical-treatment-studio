"""
Safe Mathematical Expression Parser & Evaluator (Pure Python, From Scratch).
Supports standard notation from Labs 1–6:
  +, -, *, /, ^ (or **), unary -, parentheses ()
  Functions: sin, cos, tan, asin, acos, atan, sinh, cosh, tanh,
             ln, log (base e), log10, log2, exp, sqrt, abs
  Constants: pi, e
  Implicit multiplication: 2x, 3x^2, 2(x+1), (x-1)(x+1), cos x, ln x
  All trigonometric functions operate in RADIANS (as required by Labs 1 & 2).
"""
from __future__ import annotations

import math
from typing import Callable, List, Tuple

FUNCTIONS = {
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    "sinh": math.sinh,
    "cosh": math.cosh,
    "tanh": math.tanh,
    "ln": math.log,
    "log": math.log,
    "log10": math.log10,
    "log2": math.log2,
    "exp": math.exp,
    "sqrt": math.sqrt,
    "abs": abs,
}

CONSTANTS = {
    "pi": math.pi,
    "e": math.e,
}


def _tokenize(expr: str) -> List[Tuple[str, object]]:
    if not isinstance(expr, str) or not expr.strip():
        raise ValueError("Please enter a mathematical function of x (for example: cos(x) - 2*x).")

    s = (
        expr.strip()
        .replace("−", "-")
        .replace("–", "-")
        .replace("—", "-")
        .replace("×", "*")
        .replace("·", "*")
        .replace("÷", "/")
        .replace("**", "^")
        .replace("²", "^2")
        .replace("³", "^3")
        .replace("⁴", "^4")
        .replace("π", "pi")
    )

    raw: List[Tuple[str, object]] = []
    i = 0
    n = len(s)

    while i < n:
        ch = s[i]
        if ch.isspace():
            i += 1
            continue

        # Number literal (including scientific notation like 1e-4)
        if ch.isdigit() or ch == ".":
            num_str = ""
            has_dot = False
            while i < n and (s[i].isdigit() or s[i] == "."):
                if s[i] == ".":
                    if has_dot:
                        raise ValueError(f'Invalid number syntax near "{num_str}."')
                    has_dot = True
                num_str += s[i]
                i += 1
            if i < n and s[i] in ("e", "E"):
                nxt = s[i + 1] if i + 1 < n else ""
                nxt2 = s[i + 2] if i + 2 < n else ""
                if nxt.isdigit() or (nxt in ("+", "-") and nxt2.isdigit()):
                    num_str += s[i]
                    i += 1
                    if i < n and s[i] in ("+", "-"):
                        num_str += s[i]
                        i += 1
                    while i < n and s[i].isdigit():
                        num_str += s[i]
                        i += 1
            raw.append(("NUM", float(num_str)))
            continue

        # Identifier
        if ch.isalpha() or ch == "_":
            ident = ""
            while i < n and (s[i].isalnum() or s[i] == "_"):
                ident += s[i]
                i += 1
            low = ident.lower()
            if low in FUNCTIONS:
                raw.append(("FUNC", low))
            elif low == "x":
                raw.append(("VAR", "x"))
            elif low in CONSTANTS:
                raw.append(("NUM", CONSTANTS[low]))
            else:
                raise ValueError(
                    f'Unknown identifier "{ident}". Use x as the variable and standard functions (sin, cos, ln, exp, sqrt, ...).'
                )
            continue

        if ch == "(":
            raw.append(("LPAREN", "("))
            i += 1
            continue
        if ch == ")":
            raw.append(("RPAREN", ")"))
            i += 1
            continue
        if ch in "+-*/^":
            raw.append(("OP", ch))
            i += 1
            continue

        raise ValueError(f'Unexpected character "{ch}" in expression.')

    # Insert implicit multiplication (e.g., 2x -> 2*x, 2(x+1) -> 2*(x+1))
    tokens: List[Tuple[str, object]] = []
    for idx, curr in enumerate(raw):
        tokens.append(curr)
        if idx + 1 < len(raw):
            nxt = raw[idx + 1]
            curr_ends = curr[0] in ("NUM", "VAR", "RPAREN")
            nxt_starts = nxt[0] in ("NUM", "VAR", "FUNC", "LPAREN")
            if curr_ends and nxt_starts:
                tokens.append(("OP", "*"))

    return tokens


class _Parser:
    def __init__(self, tokens: List[Tuple[str, object]]):
        self.tokens = tokens
        self.pos = 0

    def peek(self):
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def consume(self):
        tok = self.tokens[self.pos]
        self.pos += 1
        return tok

    def parse(self):
        node = self.parse_expr()
        if self.pos < len(self.tokens):
            raise ValueError(f'Unexpected token "{self.tokens[self.pos][1]}" near end of expression.')
        return node

    def parse_expr(self):
        node = self.parse_term()
        while self.peek() and self.peek()[0] == "OP" and self.peek()[1] in ("+", "-"):
            op = self.consume()[1]
            right = self.parse_term()
            node = ("BIN", op, node, right)
        return node

    def parse_term(self):
        node = self.parse_unary()
        while self.peek() and self.peek()[0] == "OP" and self.peek()[1] in ("*", "/"):
            op = self.consume()[1]
            right = self.parse_unary()
            node = ("BIN", op, node, right)
        return node

    def parse_unary(self):
        if self.peek() and self.peek()[0] == "OP" and self.peek()[1] in ("+", "-"):
            op = self.consume()[1]
            arg = self.parse_unary()
            return arg if op == "+" else ("NEG", arg)
        return self.parse_power()

    def parse_power(self):
        base = self.parse_primary()
        if self.peek() and self.peek()[0] == "OP" and self.peek()[1] == "^":
            self.consume()
            exp = self.parse_unary()
            return ("BIN", "^", base, exp)
        return base

    def parse_primary(self):
        tok = self.peek()
        if tok is None:
            raise ValueError("Unexpected end of expression.")

        if tok[0] == "NUM":
            self.consume()
            return ("NUM", tok[1])
        if tok[0] == "VAR":
            self.consume()
            return ("VAR",)
        if tok[0] == "FUNC":
            fn_name = self.consume()[1]
            if self.peek() and self.peek()[0] == "LPAREN":
                self.consume()
                arg = self.parse_expr()
                if not self.peek() or self.peek()[0] != "RPAREN":
                    raise ValueError(f'Missing closing parenthesis ")" after "{fn_name}(".')
                self.consume()
            else:
                arg = self.parse_primary()
            return ("CALL", fn_name, arg)
        if tok[0] == "LPAREN":
            self.consume()
            inner = self.parse_expr()
            if not self.peek() or self.peek()[0] != "RPAREN":
                raise ValueError('Missing closing parenthesis ")".')
            self.consume()
            return inner

        raise ValueError(f'Unexpected token "{tok[1]}" in expression.')


def _eval_ast(node, x: float) -> float:
    kind = node[0]
    if kind == "NUM":
        return float(node[1])
    if kind == "VAR":
        return float(x)
    if kind == "NEG":
        return -_eval_ast(node[1], x)
    if kind == "CALL":
        val = _eval_ast(node[2], x)
        return float(FUNCTIONS[node[1]](val))
    if kind == "BIN":
        op = node[1]
        left = _eval_ast(node[2], x)
        right = _eval_ast(node[3], x)
        if op == "+":
            return left + right
        if op == "-":
            return left - right
        if op == "*":
            return left * right
        if op == "/":
            return left / right
        if op == "^":
            return left ** right
    raise ValueError("Invalid AST node.")


def compile_function(expr_str: str) -> Callable[[float], float]:
    """Compile a text math expression into a callable Python function f(x)."""
    tokens = _tokenize(expr_str)
    ast = _Parser(tokens).parse()

    def fn(x: float) -> float:
        try:
            val = _eval_ast(ast, x)
        except ZeroDivisionError as exc:
            raise ValueError(f"Division by zero while evaluating f({x}).") from exc
        except ValueError as exc:
            raise ValueError(f"Domain error while evaluating f({x}) (for example ln(x ≤ 0) or sqrt(x < 0)).") from exc
        except OverflowError as exc:
            raise ValueError(f"Numeric overflow while evaluating f({x}).") from exc
        if isinstance(val, complex) or not math.isfinite(val):
            raise ValueError(f"Non-finite or complex result at x = {x}.")
        return float(val)

    fn.expr = expr_str.strip()  # type: ignore[attr-defined]
    return fn


def create_numerical_derivative(fn: Callable[[float], float]) -> Callable[[float], float]:
    """Automatic derivative using O(h^4) central finite difference when f'(x) is omitted."""
    def dfn(x: float) -> float:
        h = max(1e-5, abs(x) * 1e-5)
        f1 = fn(x + h)
        f2 = fn(x - h)
        f3 = fn(x + 2.0 * h)
        f4 = fn(x - 2.0 * h)
        return (-f3 + 8.0 * f1 - 8.0 * f2 + f4) / (12.0 * h)

    return dfn


def sample_curve(fn: Callable[[float], float], x_min: float, x_max: float, count: int = 160):
    """Sample points for plotting without crashing on domain gaps."""
    pts = []
    if x_max <= x_min:
        return pts
    for i in range(count + 1):
        x = x_min + (i / count) * (x_max - x_min)
        try:
            y = fn(x)
            if math.isfinite(y) and abs(y) < 1e5:
                pts.append({"x": x, "y": y})
        except Exception:
            pass
    return pts
