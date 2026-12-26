"""
Automated Verification Suite — Checks all pure-Python algorithms against
the exact Examples & Answer Keys from Labs 1–6 (Eng. Dina Ehab).
"""
import math

from numerical.integration import integrate_function, integrate_tabulated
from numerical.linear_systems import gauss_jacobi, gauss_seidel, solve_with_lu, solve_with_lu_multi_rhs
from numerical.parser import compile_function, create_numerical_derivative
from numerical.regression import find_best_model, fit_exponential, fit_linear, fit_power, fit_quadratic
from numerical.roots import bisection, bisection_iteration_count, newton_raphson, scan_sign_changes, secant


def assert_close(actual, expected, tol=1e-3, label=""):
    assert abs(actual - expected) <= tol, f"FAIL {label}: got {actual}, expected {expected}"


def run_all_tests():
    # --- Lab 1: Bisection, Sign-Change Scanner, Iteration Count ---
    f1 = compile_function("x^2 - 8*x + 12")
    r1 = bisection(f1, 0, 5, 2)
    assert r1["converged"] and r1["iterations"] == 7
    assert_close(r1["root"], 1.99219, 1e-4, "Lab 1 Ex.1 Bisection")

    # Failure: no sign change
    r_fail = bisection(compile_function("x^2 + 1"), -2, 2, 1)
    assert "error" in r_fail

    # Sign-change scanner on Lab 1 Ex.4: x^3 - 5x + 1
    sc = scan_sign_changes(compile_function("x^3 - 5*x + 1"), -3, 3)
    assert [(iv["a"], iv["b"]) for iv in sc["intervals"]] == [(-3, -2), (0, 1), (2, 3)]

    # Iteration count formula Lab 1 Ex.7
    ic = bisection_iteration_count(2, 3, 0.001)
    assert ic["required"] == 10

    # --- Lab 2: Newton-Raphson & Secant ---
    f2 = compile_function("x^3 + x - 6")
    df2 = compile_function("3*x^2 + 1")
    rn = newton_raphson(f2, df2, 1.5, 0.01)
    assert rn["converged"] and rn["iterations"] == 3
    assert_close(rn["root"], 1.634365, 1e-5, "Lab 2 Ex.1 Newton")

    # Auto derivative check
    rn_auto = newton_raphson(f2, create_numerical_derivative(f2), 1.5, 0.01)
    assert rn_auto["converged"] and abs(rn_auto["root"] - rn["root"]) < 1e-6

    # Newton cycling failure (Lab 2 Slide 20)
    f_cyc = compile_function("x^3 - 2*x + 2")
    df_cyc = compile_function("3*x^2 - 2")
    r_cyc = newton_raphson(f_cyc, df_cyc, 0.0, 0.1)
    assert not r_cyc["converged"] and r_cyc["error"] is not None

    # Newton f'(x) = 0 failure (Lab 2 Q4)
    r_zero = newton_raphson(compile_function("x^2 - 4"), compile_function("2*x"), 0.0, 0.1)
    assert not r_zero["converged"] and "0" in r_zero["error"]

    # Secant Lab 2 Ex.5
    rs = secant(f2, 1.0, 2.0, 0.1)
    assert rs["converged"] and rs["iterations"] == 5
    assert_close(rs["root"], 1.634365, 1e-5, "Lab 2 Ex.5 Secant")

    # --- Lab 3: Diagonal Dominance, Jacobi & Seidel ---
    A3 = [[-3, -6, 2], [10, 2, -1], [1, 1, 5]]
    b3 = [-61.5, 27, -21.5]
    rj = gauss_jacobi(A3, b3, [0, 0, 0], 1.0, 30, True)
    rs3 = gauss_seidel(A3, b3, [0, 0, 0], 1.0, 30, True)
    assert rj["dominance"]["wasReordered"] and rj["iterations"] == 7
    assert rs3["iterations"] == 5
    assert_close(rs3["solution"][0], 0.5003, 1e-3, "Lab 3 Ex.3 Seidel x1")

    # Non-dominant system warning (Lab 3 Slide 19)
    r_nd = gauss_jacobi([[1, 1, 1], [2, 3, 4], [1, 7, 1]], [3, 9, 9], [0, 0, 0], 1.0, 20, True)
    assert not r_nd["dominance"]["isDominant"] and r_nd["dominance"]["warning"] is not None

    # --- Lab 4: Doolittle LU + Row Swap + Multi-RHS + Verification ---
    A4 = [[2, -5, 1], [-1, 3, -1], [3, -4, 2]]
    lu4 = solve_with_lu_multi_rhs(A4, [[12, -8, 16], [5, -2, 8], [1, 1, 1]])
    assert lu4["verification"]["verified"] and len(lu4["solutions"]) == 3
    for got, exp in zip(lu4["solutions"][0]["X"], [2.0, -1.0, 3.0]):
        assert_close(got, exp, 1e-6, "Lab 4 Ex.2 LU")

    # Zero-pivot swap (Lab 4 Slide 43)
    lu_swap = solve_with_lu([[0, 1], [1, 1]], [1, 3])
    assert lu_swap["wasSwapped"] and lu_swap["verification"]["verified"]
    assert_close(lu_swap["X"][0], 2.0, 1e-6, "Lab 4 Row Swap x1")
    assert_close(lu_swap["X"][1], 1.0, 1e-6, "Lab 4 Row Swap x2")

    # Singular matrix detection
    lu_sing = solve_with_lu([[1, 2], [2, 4]], [3, 6])
    assert "error" in lu_sing

    # --- Lab 5: Trapezoidal & Simpson's ---
    t1 = integrate_function(compile_function("x^2"), 0, 2, 4, "trapezoidal")
    s1 = integrate_function(compile_function("x^2"), 0, 2, 4, "simpson")
    assert_close(t1["area"], 2.75, 1e-6, "Lab 5 Ex.1 Trapezoidal")
    assert_close(s1["area"], 8 / 3, 1e-6, "Lab 5 Ex.1 Simpson")

    # Odd n rejected in Simpson
    s_odd = integrate_function(compile_function("x^2"), 0, 2, 5, "simpson")
    assert "error" in s_odd

    # Tabulated Lake Area (Lab 5 Ex.3)
    lake = integrate_tabulated([1, 1.2, 1.4, 1.6, 1.8, 2], [0, 11, 15, 20, 11, 0], "trapezoidal")
    assert_close(lake["area"], 11.4, 1e-6, "Lab 5 Lake Area")

    # Unequal spacing rejected
    uneq = integrate_tabulated([0, 1, 2.5, 4], [1, 3, 5, 7], "trapezoidal")
    assert "error" in uneq

    # --- Lab 6: Regression (Linear, Exponential, Power, Quadratic, Best Model) ---
    lin = fit_linear([0.5, 0.8, 1.5, 2.5, 4, 4.5], [1.1, 2.4, 5.3, 7.6, 8.9, 9.3])
    assert_close(lin["params"]["a0"], 1.2511, 1e-3, "Lab 6 Linear a0")
    assert_close(lin["params"]["a1"], 1.9633, 1e-3, "Lab 6 Linear a1")

    exp_m = fit_exponential([0, 1, 3, 5, 7, 9], [1.0, 0.891, 0.708, 0.562, 0.447, 0.355])
    assert_close(exp_m["params"]["a"], 0.9997, 1e-3, "Lab 6 Exponential a")
    assert_close(exp_m["params"]["b"], -0.11505, 1e-3, "Lab 6 Exponential b")

    pow_m = fit_power([1, 2, 3, 4, 5], [0.5, 1.7, 3.4, 5.7, 8.4])
    assert_close(pow_m["params"]["a"], 0.501, 2e-3, "Lab 6 Power a")
    assert_close(pow_m["params"]["b"], 1.752, 2e-3, "Lab 6 Power b")

    quad_m = fit_quadratic([0, 1, 2, 3, 4], [1, 1.8, 3.3, 5.6, 8.4])
    assert_close(quad_m["params"]["a0"], 0.9857, 1e-3, "Lab 6 Quadratic a0")
    assert_close(quad_m["params"]["a1"], 0.4886, 1e-3, "Lab 6 Quadratic a1")
    assert_close(quad_m["params"]["a2"], 0.3429, 1e-3, "Lab 6 Quadratic a2")

    # Non-positive Ln check
    assert "error" in fit_exponential([0, 1, 2], [1, 0, 2])
    assert "error" in fit_power([0, 1, 2], [1, 2, 3])

    # Best Model ranking
    best = find_best_model([1, 2, 3, 4, 5], [2, 8, 18, 32, 50])
    assert best["best"] is not None and best["best"]["r2"] > 0.9999

    print("ALL LAB 1-6 VERIFICATION TESTS PASSED SUCCESSFULLY!")


if __name__ == "__main__":
    run_all_tests()
