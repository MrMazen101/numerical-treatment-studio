"""
Part D: Regression / Least Squares (Lab 6) — Pure Python From Scratch
Implements:
  1. Linear:       y = a₀ + a₁x
  2. Exponential:  y = a e^(bx)       (requires y > 0)
  3. Power:        y = a x^b          (requires x > 0 and y > 0)
  4. Quadratic:    y = a₀ + a₁x + a₂x² (3 normal equations solved using OUR OWN Part B LU solver!)
  5. SSE, R², Prediction, and Best Model ranking by R²
"""
from __future__ import annotations

import math
from typing import Any, Callable, Dict, List, Optional

from .linear_systems import solve_with_lu


def _validate_points(x_arr: List[float], y_arr: List[float], min_pts: int = 2) -> Optional[str]:
    if len(x_arr) != len(y_arr):
        return "Number of x values must match number of y values."
    if len(x_arr) < min_pts:
        return f"At least {min_pts} data points are required for this regression model."
    for idx, (xv, yv) in enumerate(zip(x_arr, y_arr), start=1):
        if not (math.isfinite(xv) and math.isfinite(yv)):
            return f"Invalid number at data point #{idx}."
    return None


def _goodness_of_fit(x_arr: List[float], y_arr: List[float], predict_fn: Callable[[float], float]) -> Dict[str, Any]:
    n = len(x_arr)
    y_mean = sum(y_arr) / n
    sse = 0.0
    sst = 0.0
    for xv, yv in zip(x_arr, y_arr):
        y_hat = predict_fn(xv)
        err = yv - y_hat
        sse += err * err
        sst += (yv - y_mean) ** 2
    r2 = (1.0 if sse == 0 else 0.0) if sst == 0 else (1.0 - sse / sst)
    return {"sse": sse, "sst": sst, "r2": r2}


def _solve_linear_sums(X: List[float], Y: List[float]) -> Dict[str, Any]:
    n = len(X)
    sum_x = sum(X)
    sum_y = sum(Y)
    sum_x2 = sum(x * x for x in X)
    sum_xy = sum(x * y for x, y in zip(X, Y))
    D = n * sum_x2 - sum_x * sum_x
    if abs(D) < 1e-14:
        return {"error": "Cannot fit line: all x values are identical (D = n·ΣX² − (ΣX)² = 0)."}
    a0 = (sum_x2 * sum_y - sum_x * sum_xy) / D
    a1 = (n * sum_xy - sum_x * sum_y) / D
    return {"n": n, "sumX": sum_x, "sumY": sum_y, "sumX2": sum_x2, "sumXY": sum_xy, "D": D, "a0": a0, "a1": a1}


def _fmt_signed(val: float, dec: int = 4) -> str:
    r = round(val, dec)
    return f"+ {abs(r):.{dec}f}" if r >= 0 else f"− {abs(r):.{dec}f}"


def _sample_model_curve(x_arr: List[float], predict_fn: Callable[[float], float], power_only_pos: bool = False):
    x_min, x_max = min(x_arr), max(x_arr)
    pad = (x_max - x_min) * 0.12 or 1.0
    lo = x_min - pad * 0.5
    hi = x_max + pad
    pts = []
    for i in range(141):
        x = lo + (i / 140.0) * (hi - lo)
        if power_only_pos and x <= 0:
            continue
        try:
            y = predict_fn(x)
            if math.isfinite(y) and abs(y) < 1e6:
                pts.append({"x": x, "y": y})
        except Exception:
            pass
    return pts


def fit_linear(x_arr: List[float], y_arr: List[float]) -> Dict[str, Any]:
    err = _validate_points(x_arr, y_arr, 2)
    if err:
        return {"model": "linear", "name": "Linear", "error": err}
    s = _solve_linear_sums(x_arr, y_arr)
    if "error" in s:
        return {"model": "linear", "name": "Linear", "error": s["error"]}

    a0, a1 = s["a0"], s["a1"]
    predict = lambda x: a0 + a1 * x
    fit = _goodness_of_fit(x_arr, y_arr, predict)

    return {
        "model": "linear",
        "name": "Linear",
        "equationText": f"y = {a0:.4f} {_fmt_signed(a1)}x",
        "params": {"a0": a0, "a1": a1},
        "sums": s,
        "tableColumns": ["x", "y", "x²", "xy"],
        "tableRows": [[x, y, x * x, x * y] for x, y in zip(x_arr, y_arr)],
        "sumRow": [s["sumX"], s["sumY"], s["sumX2"], s["sumXY"]],
        "curve": _sample_model_curve(x_arr, predict),
        **fit,
    }


def fit_exponential(x_arr: List[float], y_arr: List[float]) -> Dict[str, Any]:
    err = _validate_points(x_arr, y_arr, 2)
    if err:
        return {"model": "exponential", "name": "Exponential", "error": err}
    for idx, yv in enumerate(y_arr, start=1):
        if yv <= 0:
            return {
                "model": "exponential",
                "name": "Exponential",
                "error": f"Exponential model requires all y > 0 (so ln(y) is defined). Found y = {yv} at point #{idx}.",
            }

    Y = [math.log(y) for y in y_arr]
    s = _solve_linear_sums(x_arr, Y)
    if "error" in s:
        return {"model": "exponential", "name": "Exponential", "error": s["error"]}

    a = math.exp(s["a0"])
    b = s["a1"]
    predict = lambda x: a * math.exp(b * x)
    fit = _goodness_of_fit(x_arr, y_arr, predict)

    return {
        "model": "exponential",
        "name": "Exponential",
        "equationText": f"y = {a:.4f} · e^({b:.4f}x)",
        "linearFormText": f"ln(y) = {s['a0']:.4f} {_fmt_signed(s['a1'])}x  ⇒  a = e^({s['a0']:.4f}) = {a:.4f}, b = {b:.4f}",
        "params": {"a0": s["a0"], "a1": s["a1"], "a": a, "b": b},
        "sums": s,
        "tableColumns": ["X = x", "y", "Y = ln(y)", "X²", "XY"],
        "tableRows": [[x, y, Y[i], x * x, x * Y[i]] for i, (x, y) in enumerate(zip(x_arr, y_arr))],
        "sumRow": [s["sumX"], None, s["sumY"], s["sumX2"], s["sumXY"]],
        "curve": _sample_model_curve(x_arr, predict),
        **fit,
    }


def fit_power(x_arr: List[float], y_arr: List[float]) -> Dict[str, Any]:
    err = _validate_points(x_arr, y_arr, 2)
    if err:
        return {"model": "power", "name": "Power", "error": err}
    for idx, (xv, yv) in enumerate(zip(x_arr, y_arr), start=1):
        if xv <= 0:
            return {
                "model": "power",
                "name": "Power",
                "error": f"Power model requires all x > 0 (so ln(x) is defined). Found x = {xv} at point #{idx}.",
            }
        if yv <= 0:
            return {
                "model": "power",
                "name": "Power",
                "error": f"Power model requires all y > 0 (so ln(y) is defined). Found y = {yv} at point #{idx}.",
            }

    X = [math.log(x) for x in x_arr]
    Y = [math.log(y) for y in y_arr]
    s = _solve_linear_sums(X, Y)
    if "error" in s:
        return {"model": "power", "name": "Power", "error": s["error"]}

    a = math.exp(s["a0"])
    b = s["a1"]
    predict = lambda x: a * (x ** b) if x > 0 else float("nan")
    fit = _goodness_of_fit(x_arr, y_arr, predict)

    return {
        "model": "power",
        "name": "Power",
        "equationText": f"y = {a:.4f} · x^({b:.4f})",
        "linearFormText": f"ln(y) = {s['a0']:.4f} {_fmt_signed(s['a1'])}·ln(x)  ⇒  a = e^({s['a0']:.4f}) = {a:.4f}, b = {b:.4f}",
        "params": {"a0": s["a0"], "a1": s["a1"], "a": a, "b": b},
        "sums": s,
        "tableColumns": ["x", "y", "X = ln(x)", "Y = ln(y)", "X²", "XY"],
        "tableRows": [[x, y, X[i], Y[i], X[i] * X[i], X[i] * Y[i]] for i, (x, y) in enumerate(zip(x_arr, y_arr))],
        "sumRow": [None, None, s["sumX"], s["sumY"], s["sumX2"], s["sumXY"]],
        "curve": _sample_model_curve(x_arr, predict, power_only_pos=True),
        **fit,
    }


def fit_quadratic(x_arr: List[float], y_arr: List[float]) -> Dict[str, Any]:
    err = _validate_points(x_arr, y_arr, 3)
    if err:
        return {"model": "quadratic", "name": "Quadratic", "error": err}

    n = len(x_arr)
    sum_x = sum(x_arr)
    sum_y = sum(y_arr)
    sum_x2 = sum(x ** 2 for x in x_arr)
    sum_x3 = sum(x ** 3 for x in x_arr)
    sum_x4 = sum(x ** 4 for x in x_arr)
    sum_xy = sum(x * y for x, y in zip(x_arr, y_arr))
    sum_x2y = sum((x ** 2) * y for x, y in zip(x_arr, y_arr))

    A = [
        [float(n), sum_x, sum_x2],
        [sum_x, sum_x2, sum_x3],
        [sum_x2, sum_x3, sum_x4],
    ]
    b = [sum_y, sum_xy, sum_x2y]

    # Solve 3 normal equations using our own Part B Doolittle LU solver!
    lu_res = solve_with_lu(A, b)
    if "error" in lu_res:
        return {
            "model": "quadratic",
            "name": "Quadratic",
            "error": f"Could not solve the 3 normal equations: {lu_res['error']}",
        }

    a0, a1, a2 = lu_res["X"]
    predict = lambda x: a0 + a1 * x + a2 * x * x
    fit = _goodness_of_fit(x_arr, y_arr, predict)

    return {
        "model": "quadratic",
        "name": "Quadratic",
        "equationText": f"y = {a0:.4f} {_fmt_signed(a1)}x {_fmt_signed(a2)}x²",
        "params": {"a0": a0, "a1": a1, "a2": a2},
        "normalSystem": {"A": A, "b": b},
        "sums": {
            "n": n,
            "sumX": sum_x,
            "sumY": sum_y,
            "sumX2": sum_x2,
            "sumX3": sum_x3,
            "sumX4": sum_x4,
            "sumXY": sum_xy,
            "sumX2Y": sum_x2y,
        },
        "tableColumns": ["x", "y", "x²", "x³", "x⁴", "xy", "x²y"],
        "tableRows": [[x, y, x ** 2, x ** 3, x ** 4, x * y, (x ** 2) * y] for x, y in zip(x_arr, y_arr)],
        "sumRow": [sum_x, sum_y, sum_x2, sum_x3, sum_x4, sum_xy, sum_x2y],
        "curve": _sample_model_curve(x_arr, predict),
        **fit,
    }


def find_best_model(x_arr: List[float], y_arr: List[float]) -> Dict[str, Any]:
    all_models = [
        fit_linear(x_arr, y_arr),
        fit_exponential(x_arr, y_arr),
        fit_power(x_arr, y_arr),
        fit_quadratic(x_arr, y_arr),
    ]
    valid = sorted([m for m in all_models if "error" not in m], key=lambda m: m["r2"], reverse=True)
    skipped = [m for m in all_models if "error" in m]
    return {"best": valid[0] if valid else None, "ranked": valid, "skipped": skipped}
