"""
Part C: Numerical Integration (Lab 5) — Pure Python From Scratch
Implements:
  1. Composite Trapezoidal Rule (function & tabulated data)
  2. Composite Simpson's Rule (function & tabulated data, rejects odd n)
  3. Equal-spacing validator for tabulated data
  4. Convergence study (Error vs n)
"""
from __future__ import annotations

import math
from typing import Any, Callable, Dict, List

from .parser import sample_curve


def validate_tabulated_data(x_arr: List[float], y_arr: List[float]) -> Dict[str, Any]:
    if len(x_arr) != len(y_arr):
        return {"error": "Number of x values must equal number of f(x) values."}
    if len(x_arr) < 2:
        return {"error": "Please enter at least 2 data points (n ≥ 1 strip)."}
    for idx, (xv, yv) in enumerate(zip(x_arr, y_arr), start=1):
        if not (math.isfinite(xv) and math.isfinite(yv)):
            return {"error": f"Invalid numeric value at point #{idx}."}

    h = x_arr[1] - x_arr[0]
    if h <= 0:
        return {"error": f"x values must be strictly increasing (found x₀ = {x_arr[0]}, x₁ = {x_arr[1]})."}

    tol = 1e-5 * max(1.0, abs(h))
    for i in range(1, len(x_arr) - 1):
        diff = x_arr[i + 1] - x_arr[i]
        if abs(diff - h) > tol:
            return {
                "error": (
                    f"Tabulated x values are NOT equally spaced: step from x_{i} ({x_arr[i]}) to "
                    f"x_{i+1} ({x_arr[i+1]}) is {diff:.6f}, expected h = {h:.6f}. "
                    "Both Trapezoidal and Simpson's rules require equal spacing."
                )
            }

    return {"h": h, "n": len(x_arr) - 1, "a": x_arr[0], "b": x_arr[-1]}


def _integrate_from_points(x_arr: List[float], y_arr: List[float], h: float, rule: str) -> Dict[str, Any]:
    n = len(x_arr) - 1
    if rule == "simpson" and (n < 2 or n % 2 != 0):
        return {
            "error": (
                f"Simpson's Rule requires an EVEN number of strips n (2, 4, 6, ...), because it works on pairs of strips. "
                f"You provided n = {n} (odd). Use an even n or switch to the Trapezoidal Rule."
            )
        }

    rows = []
    total = 0.0
    for i in range(n + 1):
        if i == 0 or i == n:
            coeff = 1
        elif rule == "trapezoidal":
            coeff = 2
        else:
            coeff = 4 if (i % 2 == 1) else 2
        result = coeff * y_arr[i]
        total += result
        rows.append({"i": i, "x": x_arr[i], "fx": y_arr[i], "coeff": coeff, "result": result})

    divisor = 2 if rule == "trapezoidal" else 3
    area = (h / divisor) * total

    return {
        "rule": rule,
        "method": "Composite Trapezoidal Rule" if rule == "trapezoidal" else "Composite Simpson's Rule",
        "a": x_arr[0],
        "b": x_arr[-1],
        "n": n,
        "h": h,
        "divisor": divisor,
        "sum": total,
        "area": area,
        "rows": rows,
    }


def integrate_function(fn: Callable[[float], float], a: float, b: float, n_in: int, rule: str) -> Dict[str, Any]:
    if not (math.isfinite(a) and math.isfinite(b)):
        return {"error": "Integration limits a and b must be valid numbers."}
    if b <= a:
        return {"error": "Upper limit b must be greater than lower limit a."}
    if not isinstance(n_in, int) or n_in < 1:
        return {"error": "Number of strips n must be a positive integer (n ≥ 1)."}
    if n_in > 500:
        return {"error": "Please keep n ≤ 500 for clear table display."}
    if rule == "simpson" and n_in % 2 != 0:
        return {"error": f"Simpson's Rule requires an EVEN number of strips n (e.g., 2, 4, 6, 8). You entered odd n = {n_in}."}

    h = (b - a) / n_in
    x_arr = []
    y_arr = []
    for i in range(n_in + 1):
        xi = b if i == n_in else a + i * h
        try:
            yi = fn(xi)
        except Exception as exc:
            return {"error": f"Could not evaluate f(x) at x = {xi:.6f}: {exc}"}
        x_arr.append(xi)
        y_arr.append(yi)

    res = _integrate_from_points(x_arr, y_arr, h, rule)
    if "error" not in res:
        res["curve"] = sample_curve(fn, a, b, 160)
    return res


def integrate_tabulated(x_arr: List[float], y_arr: List[float], rule: str) -> Dict[str, Any]:
    check = validate_tabulated_data(x_arr, y_arr)
    if "error" in check:
        return check
    return _integrate_from_points(x_arr, y_arr, check["h"], rule)


def convergence_study(fn: Callable[[float], float], a: float, b: float, max_n: int = 32) -> Dict[str, Any]:
    n_values = [v for v in [2, 4, 6, 8, 12, 16, 24, 32] if v <= max(32, max_n)]
    trap_areas = []
    simp_areas = []
    for nv in n_values:
        tr = integrate_function(fn, a, b, nv, "trapezoidal")
        si = integrate_function(fn, a, b, nv, "simpson")
        trap_areas.append(None if "error" in tr else tr["area"])
        simp_areas.append(None if "error" in si else si["area"])
    ref = integrate_function(fn, a, b, 400, "simpson")
    return {
        "nValues": n_values,
        "trapAreas": trap_areas,
        "simpAreas": simp_areas,
        "referenceValue": None if "error" in ref else ref["area"],
    }
