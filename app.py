"""
Numerical Treatment Studio — Python Web Application Server
Uses only Python's standard library (zero pip installs required!).
Serves the web interface from ./static and executes ALL numerical algorithms
in pure Python (./numerical/*.py) via clean JSON API endpoints.

Run with:
    python app.py
"""
from __future__ import annotations

import json
import os
import threading
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict

from numerical.integration import (
    convergence_study,
    integrate_function,
    integrate_tabulated,
)
from numerical.linear_systems import (
    gauss_jacobi,
    gauss_seidel,
    solve_with_lu_multi_rhs,
    try_make_diagonally_dominant,
)
from numerical.parser import compile_function, create_numerical_derivative
from numerical.regression import (
    find_best_model,
    fit_exponential,
    fit_linear,
    fit_power,
    fit_quadratic,
)
from numerical.roots import (
    bisection,
    bisection_iteration_count,
    compare_all,
    newton_raphson,
    scan_sign_changes,
    secant,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")


def _to_float(val: Any, default: float = float("nan")) -> float:
    try:
        if val is None or val == "":
            return default
        return float(val)
    except (TypeError, ValueError):
        return default


def _handle_api(path: str, data: Dict[str, Any]) -> Dict[str, Any]:
    # ---------------- PART A: ROOTS ----------------
    if path == "/api/roots/solve":
        mode = data.get("mode", "bisection")
        expr = data.get("expr", "")
        dexpr = (data.get("dexpr") or "").strip()
        tol = _to_float(data.get("tol"), 0.1)
        max_iter = int(data.get("maxIter") or 50)

        try:
            fn = compile_function(expr)
        except Exception as exc:
            return {"error": f"Function Error: {exc}"}

        dfn = None
        if mode in ("newton", "compare"):
            if dexpr:
                try:
                    dfn = compile_function(dexpr)
                except Exception as exc:
                    return {"error": f"Derivative f′(x) Error: {exc}"}
            else:
                dfn = create_numerical_derivative(fn)

        if mode == "bisection":
            return bisection(fn, _to_float(data.get("a")), _to_float(data.get("b")), tol, max_iter)
        if mode == "newton":
            res = newton_raphson(fn, dfn, _to_float(data.get("x0")), tol, max_iter)
            res["autoDeriv"] = not bool(dexpr)
            return res
        if mode == "secant":
            return secant(fn, _to_float(data.get("xm1")), _to_float(data.get("x0")), tol, max_iter)
        if mode == "compare":
            x0_raw = data.get("x0")
            x0_opt = None if (x0_raw is None or str(x0_raw).strip() == "") else _to_float(x0_raw)
            return compare_all(fn, dfn, _to_float(data.get("a")), _to_float(data.get("b")), x0_opt, tol, max_iter)
        return {"error": f"Unknown roots mode: {mode}"}

    if path == "/api/roots/scan":
        try:
            fn = compile_function(data.get("expr", ""))
        except Exception as exc:
            return {"error": str(exc)}
        return scan_sign_changes(fn, int(data.get("start", -5)), int(data.get("end", 5)))

    if path == "/api/roots/iter-count":
        return bisection_iteration_count(
            _to_float(data.get("a")),
            _to_float(data.get("b")),
            _to_float(data.get("eps")),
        )

    # ---------------- PART B: LINEAR SYSTEMS ----------------
    if path == "/api/linear/dominance":
        A = [[float(v) for v in row] for row in data["A"]]
        b = [float(v) for v in data["b"]]
        return try_make_diagonally_dominant(A, b)

    if path == "/api/linear/solve":
        mode = data.get("mode", "jacobi")
        A = [[float(v) for v in row] for row in data["A"]]
        b_vecs = [[float(v) for v in vec] for vec in data["bVectors"]]
        x0 = [float(v) for v in data.get("x0", [0.0] * len(A))]
        tol = _to_float(data.get("tol"), 1.0)
        max_iter = int(data.get("maxIter") or 30)
        auto_reorder = bool(data.get("autoReorder", True))

        if mode == "jacobi":
            return gauss_jacobi(A, b_vecs[0], x0, tol, max_iter, auto_reorder)
        if mode == "seidel":
            return gauss_seidel(A, b_vecs[0], x0, tol, max_iter, auto_reorder)
        if mode == "compare":
            return {
                "jacobi": gauss_jacobi(A, b_vecs[0], x0, tol, max_iter, auto_reorder),
                "seidel": gauss_seidel(A, b_vecs[0], x0, tol, max_iter, auto_reorder),
            }
        if mode == "lu":
            return solve_with_lu_multi_rhs(A, b_vecs)
        return {"error": f"Unknown linear mode: {mode}"}

    # ---------------- PART C: INTEGRATION ----------------
    if path == "/api/integration/solve":
        input_type = data.get("inputType", "function")
        rule = data.get("rule", "trapezoidal")

        if input_type == "function":
            try:
                fn = compile_function(data.get("expr", ""))
            except Exception as exc:
                return {"error": f"Function Error: {exc}"}
            a = _to_float(data.get("a"))
            b = _to_float(data.get("b"))
            n = int(data.get("n") or 0)

            if rule == "compare":
                trap = integrate_function(fn, a, b, n, "trapezoidal")
                simp = integrate_function(fn, a, b, n, "simpson")
                study = convergence_study(fn, a, b, max(32, n)) if "error" not in trap else None
                return {"trapezoidal": trap, "simpson": simp, "study": study}
            return integrate_function(fn, a, b, n, rule)

        x_arr = [float(v) for v in data.get("x", [])]
        y_arr = [float(v) for v in data.get("y", [])]
        if rule == "compare":
            return {
                "trapezoidal": integrate_tabulated(x_arr, y_arr, "trapezoidal"),
                "simpson": integrate_tabulated(x_arr, y_arr, "simpson"),
                "study": None,
            }
        return integrate_tabulated(x_arr, y_arr, rule)

    # ---------------- PART D: REGRESSION ----------------
    if path == "/api/regression/solve":
        mode = data.get("mode", "linear")
        x_arr = [float(v) for v in data.get("x", [])]
        y_arr = [float(v) for v in data.get("y", [])]

        if mode == "linear":
            return fit_linear(x_arr, y_arr)
        if mode == "exponential":
            return fit_exponential(x_arr, y_arr)
        if mode == "power":
            return fit_power(x_arr, y_arr)
        if mode == "quadratic":
            return fit_quadratic(x_arr, y_arr)
        if mode == "best":
            return find_best_model(x_arr, y_arr)
        return {"error": f"Unknown regression mode: {mode}"}

    return {"error": f"Unknown API endpoint: {path}"}


class NumericalRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def do_POST(self):
        if not self.path.startswith("/api/"):
            self.send_error(HTTPStatus.NOT_FOUND, "Not Found")
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            payload = json.loads(raw.decode("utf-8"))
            result = _handle_api(self.path, payload)
            body = json.dumps(result, allow_nan=False).encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except Exception as exc:
            err_body = json.dumps({"error": f"Server error: {exc}"}).encode("utf-8")
            self.send_response(HTTPStatus.BAD_REQUEST)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(err_body)))
            self.end_headers()
            self.wfile.write(err_body)

    def log_message(self, format: str, *args: Any) -> None:
        # Clean concise console log
        print(f"[Python Server] {self.address_string()} - {format % args}")


def run_server(host: str = "127.0.0.1", port: int = 8000, open_browser: bool = True) -> None:
    server = ThreadingHTTPServer((host, port), NumericalRequestHandler)
    url = f"http://{host}:{port}"
    print("=" * 60)
    print("  Numerical Treatment Studio (Python Web App)")
    print(f"  Running at: {url}")
    print("  Press Ctrl+C to stop the server.")
    print("=" * 60)

    if open_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    run_server()
