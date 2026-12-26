"""
Part A: Roots of Non-linear Equations (Labs 1 & 2) — Pure Python From Scratch
Implements:
  1. Bisection Method (with f(a)*f(b) < 0 check)
  2. Newton-Raphson Method (with f'(x) = 0, cycling, and divergence detection)
  3. Secant Method (starting at n = -1, 0, 1, ...)
  4. Integer Sign-Change Interval Scanner (Lab 1)
  5. Bisection Iteration-Count Formula: n >= log2((b - a) / eps)
  6. 3-Method Comparison
"""
from __future__ import annotations

import math
import time
from typing import Any, Callable, Dict, Optional

from .parser import sample_curve


def _rel_approx_error(x_new: float, x_old: float) -> Optional[float]:
    if x_new == 0:
        return None
    return abs((x_new - x_old) / x_new) * 100.0


def bisection_iteration_count(a: float, b: float, epsilon: float) -> Dict[str, Any]:
    """Lab 1 formula: n >= log2((b - a) / epsilon)."""
    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(epsilon)):
        return {"error": "Please enter valid finite numbers for a, b, and ε."}
    if b <= a:
        return {"error": "Upper bound b must be greater than lower bound a."}
    if epsilon <= 0:
        return {"error": "Accuracy ε must be a positive number (e.g., 0.001)."}
    raw = math.log2((b - a) / epsilon)
    required = max(1, math.ceil(raw))
    return {"a": a, "b": b, "epsilon": epsilon, "raw": raw, "required": required}


def scan_sign_changes(fn: Callable[[float], float], start_int: int, end_int: int) -> Dict[str, Any]:
    """Lab 1: 'How to Find the Interval' — scans integers and reports every sign change."""
    start = int(round(start_int))
    end = int(round(end_int))
    if end <= start:
        return {"error": "End Integer must be greater than Start Integer."}
    if end - start > 200:
        return {"error": "Please keep the integer scan range within 200 integers."}

    points = []
    intervals = []
    exact_roots = []

    for x in range(start, end + 1):
        try:
            fx = fn(float(x))
            sign = "+ve" if fx > 0 else ("-ve" if fx < 0 else "0")
            points.append({"x": x, "fx": fx, "sign": sign, "domainError": False})
            if fx == 0:
                exact_roots.append(x)
        except Exception:
            points.append({"x": x, "fx": None, "sign": "undef", "domainError": True})

    for i in range(len(points) - 1):
        p1, p2 = points[i], points[i + 1]
        if not p1["domainError"] and not p2["domainError"] and p1["fx"] * p2["fx"] < 0:
            intervals.append({"a": p1["x"], "b": p2["x"], "fa": p1["fx"], "fb": p2["fx"]})

    return {"points": points, "intervals": intervals, "exactRoots": exact_roots}


def bisection(
    fn: Callable[[float], float],
    a_init: float,
    b_init: float,
    tolerance: float,
    max_iterations: int = 100,
) -> Dict[str, Any]:
    if not (math.isfinite(a_init) and math.isfinite(b_init)):
        return {"error": "Interval endpoints a and b must be valid numbers."}
    if a_init == b_init:
        return {"error": "Interval endpoints a and b cannot be equal."}
    if not math.isfinite(tolerance) or tolerance <= 0:
        return {"error": "Tolerance (%) must be a positive number."}

    a, b = min(a_init, b_init), max(a_init, b_init)
    try:
        fa = fn(a)
        fb = fn(b)
    except Exception as exc:
        return {"error": f"Could not evaluate f(x) at interval endpoints: {exc}"}

    if fa == 0:
        return {
            "method": "Bisection",
            "converged": True,
            "root": a,
            "iterations": 0,
            "finalError": 0.0,
            "rows": [{"n": 1, "a": a, "b": b, "xn": a, "error": 0.0, "fx": 0.0, "sign": "0"}],
            "curve": sample_curve(fn, a - 1, b + 1),
        }
    if fb == 0:
        return {
            "method": "Bisection",
            "converged": True,
            "root": b,
            "iterations": 0,
            "finalError": 0.0,
            "rows": [{"n": 1, "a": a, "b": b, "xn": b, "error": 0.0, "fx": 0.0, "sign": "0"}],
            "curve": sample_curve(fn, a - 1, b + 1),
        }

    if fa * fb > 0:
        return {
            "error": (
                f"No sign change on [{a}, {b}]: f({a}) = {fa:.4f} and f({b}) = {fb:.4f} have the same sign "
                f"(f(a)·f(b) > 0). Bisection requires f(a)·f(b) < 0. Try the Interval Scanner below."
            )
        }

    rows = []
    prev_xn: Optional[float] = None
    converged = False
    root: Optional[float] = None
    final_error: Optional[float] = None
    a0, b0 = a, b

    for n in range(1, max_iterations + 1):
        xn = (a + b) / 2.0
        try:
            fx = fn(xn)
        except Exception as exc:
            return {"method": "Bisection", "rows": rows, "error": f"Evaluation failed at n={n}: {exc}"}

        err = None if n == 1 else _rel_approx_error(xn, prev_xn)  # type: ignore[arg-type]
        sign = "+ve" if fx > 0 else ("-ve" if fx < 0 else "0")
        rows.append({"n": n, "a": a, "b": b, "xn": xn, "error": err, "fx": fx, "sign": sign})
        root = xn
        final_error = err

        if fx == 0:
            converged = True
            final_error = 0.0
            break
        if err is not None and err < tolerance:
            converged = True
            break

        if fa * fx > 0:
            a = xn
            fa = fx
        else:
            b = xn
            fb = fx
        prev_xn = xn

    span = max(2.0, (b0 - a0) * 1.4)
    mid = (a0 + b0) / 2.0
    return {
        "method": "Bisection",
        "converged": converged,
        "root": root,
        "iterations": len(rows),
        "finalError": final_error,
        "rows": rows,
        "curve": sample_curve(fn, mid - span / 2.0, mid + span / 2.0),
        "warning": None if converged else f"Reached maximum iterations ({max_iterations}) before Error < {tolerance}%.",
    }


def newton_raphson(
    fn: Callable[[float], float],
    dfn: Callable[[float], float],
    x0: float,
    tolerance: float,
    max_iterations: int = 50,
) -> Dict[str, Any]:
    if not math.isfinite(x0):
        return {"error": "Starting value x₀ must be a valid number."}
    if not math.isfinite(tolerance) or tolerance <= 0:
        return {"error": "Tolerance (%) must be a positive number."}

    rows = []
    seen = []
    xn = x0
    converged = False
    fail_reason: Optional[str] = None
    final_error: Optional[float] = None

    for n in range(0, max_iterations + 1):
        try:
            fx = fn(xn)
            dfx = dfn(xn)
        except Exception as exc:
            fail_reason = f"Evaluation failed at iteration {n} (x = {xn}): {exc}"
            break

        err = None if n == 0 else _rel_approx_error(xn, rows[n - 1]["xn"])
        rows.append({"n": n, "xn": xn, "error": err, "fx": fx, "dfx": dfx})
        final_error = err

        if n > 0 and abs(fx) < 1e-15:
            converged = True
            final_error = err if err is not None else 0.0
            break
        if err is not None and err < tolerance:
            converged = True
            break

        if abs(dfx) < 1e-12:
            fail_reason = (
                f"Derivative f'(x_{n}) = 0 at x_{n} = {xn:.6f}. "
                "Newton-Raphson divides by zero here — please choose a different starting point x₀."
            )
            break

        if n >= 2 and any(abs(prev - xn) < 1e-10 for prev in seen) and abs(fx) > 1e-6:
            fail_reason = (
                f"Cycling detected: iterates are repeating (x_{n} = {xn:.6f}) without converging to a root. "
                "Try a different starting guess x₀."
            )
            break
        seen.append(xn)

        if n == max_iterations:
            fail_reason = f"Did not converge within {max_iterations} iterations (possible divergence)."
            break

        x_next = xn - fx / dfx
        if not math.isfinite(x_next) or abs(x_next) > 1e12:
            fail_reason = f"Divergence detected at iteration {n + 1}. Choose a starting point x₀ closer to the root."
            break
        xn = x_next

    xs = [r["xn"] for r in rows] if rows else [x0]
    span = max(2.0, (max(xs) - min(xs)) * 1.5)
    mid = (max(xs) + min(xs)) / 2.0
    last_row = rows[-1] if rows else None

    return {
        "method": "Newton-Raphson",
        "converged": converged,
        "root": last_row["xn"] if last_row else None,
        "iterations": max(0, len(rows) - 1),
        "finalError": final_error,
        "rows": rows,
        "curve": sample_curve(fn, mid - span / 2.0, mid + span / 2.0),
        "error": fail_reason,
    }


def secant(
    fn: Callable[[float], float],
    x_minus1: float,
    x0: float,
    tolerance: float,
    max_iterations: int = 50,
) -> Dict[str, Any]:
    if not (math.isfinite(x_minus1) and math.isfinite(x0)):
        return {"error": "Starting points x₋₁ and x₀ must be valid numbers."}
    if x_minus1 == x0:
        return {"error": "Starting points x₋₁ and x₀ must be distinct."}
    if not math.isfinite(tolerance) or tolerance <= 0:
        return {"error": "Tolerance (%) must be a positive number."}

    try:
        fx_prev = fn(x_minus1)
        fx_curr = fn(x0)
    except Exception as exc:
        return {"error": f"Could not evaluate f(x) at starting points: {exc}"}

    rows = [
        {"n": -1, "xn": x_minus1, "error": None, "fx": fx_prev},
        {"n": 0, "xn": x0, "error": None, "fx": fx_curr},
    ]

    x_prev, x_curr = x_minus1, x0
    converged = False
    fail_reason: Optional[str] = None
    final_error: Optional[float] = None

    for n in range(1, max_iterations + 1):
        denom = fx_prev - fx_curr
        if abs(denom) < 1e-14:
            fail_reason = (
                f"Zero denominator at iteration {n}: f(x_{n-2}) = f(x_{n-1}) = {fx_curr:.6f}. "
                "Secant line is horizontal — choose different starting points."
            )
            break

        x_next = x_curr - (fx_curr / denom) * (x_prev - x_curr)
        if not math.isfinite(x_next) or abs(x_next) > 1e12:
            fail_reason = f"Divergence detected at iteration {n}. Try starting points closer to the root."
            break

        try:
            fx_next = fn(x_next)
        except Exception as exc:
            fail_reason = f"Evaluation failed at iteration {n} (x = {x_next}): {exc}"
            break

        err = _rel_approx_error(x_next, x_curr)
        rows.append({"n": n, "xn": x_next, "error": err, "fx": fx_next})
        final_error = err

        if abs(fx_next) < 1e-15 or (err is not None and err < tolerance):
            converged = True
            break

        x_prev, fx_prev = x_curr, fx_curr
        x_curr, fx_curr = x_next, fx_next

        if n == max_iterations:
            fail_reason = f"Did not converge within {max_iterations} iterations."

    xs = [r["xn"] for r in rows]
    span = max(2.0, (max(xs) - min(xs)) * 1.5)
    mid = (max(xs) + min(xs)) / 2.0
    return {
        "method": "Secant",
        "converged": converged,
        "root": rows[-1]["xn"],
        "iterations": max(0, len(rows) - 2),
        "finalError": final_error,
        "rows": rows,
        "curve": sample_curve(fn, mid - span / 2.0, mid + span / 2.0),
        "error": fail_reason,
    }


def compare_all(
    fn: Callable[[float], float],
    dfn: Callable[[float], float],
    a: float,
    b: float,
    x0_override: Optional[float],
    tolerance: float,
    max_iterations: int = 100,
) -> Dict[str, Any]:
    x0 = x0_override if (x0_override is not None and math.isfinite(x0_override)) else (a + b) / 2.0

    t0 = time.perf_counter()
    bis_res = bisection(fn, a, b, tolerance, max_iterations)
    t1 = time.perf_counter()
    new_res = newton_raphson(fn, dfn, x0, tolerance, min(max_iterations, 50))
    t2 = time.perf_counter()
    sec_res = secant(fn, a, b, tolerance, min(max_iterations, 50))
    t3 = time.perf_counter()

    bis_res["elapsedMs"] = (t1 - t0) * 1000.0
    new_res["elapsedMs"] = (t2 - t1) * 1000.0
    sec_res["elapsedMs"] = (t3 - t2) * 1000.0

    return {"bisection": bis_res, "newton": new_res, "secant": sec_res}
