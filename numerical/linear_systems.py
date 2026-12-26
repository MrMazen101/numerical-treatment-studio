"""
Part B: Linear Systems (Labs 3 & 4) — Pure Python From Scratch
Implements:
  1. Diagonal Dominance Checker & Automatic Row Reordering
  2. Gauss-Jacobi & Gauss-Seidel Iterative Methods (with Max Error % column)
  3. Doolittle LU Decomposition (1s on diagonal of L) with Zero-Pivot Row Swapping & Singular Detection
  4. Forward & Backward Substitution (reusable for 3+ right-hand sides b)
  5. Verification: L*U = A (or P*A = L*U when rows are swapped)
"""
from __future__ import annotations

import math
from typing import Any, Dict, List, Optional


def _clone_matrix(M: List[List[float]]) -> List[List[float]]:
    return [row[:] for row in M]


def _identity(n: int) -> List[List[float]]:
    return [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]


def multiply_matrices(A: List[List[float]], B: List[List[float]]) -> List[List[float]]:
    n = len(A)
    m = len(B[0])
    k_len = len(B)
    C = [[0.0] * m for _ in range(n)]
    for i in range(n):
        for j in range(m):
            C[i][j] = sum(A[i][k] * B[k][j] for k in range(k_len))
    return C


def check_diagonal_dominance(A: List[List[float]]) -> Dict[str, Any]:
    n = len(A)
    row_checks = []
    is_dominant = True
    for i in range(n):
        diag = abs(A[i][i])
        off_sum = sum(abs(A[i][j]) for j in range(n) if j != i)
        passed = diag > off_sum
        if not passed:
            is_dominant = False
        row_checks.append(
            {
                "row": i + 1,
                "diagVal": A[i][i],
                "absDiag": diag,
                "offSum": off_sum,
                "passed": passed,
            }
        )
    return {"isDominant": is_dominant, "rowChecks": row_checks}


def try_make_diagonally_dominant(A: List[List[float]], b: List[float]) -> Dict[str, Any]:
    init = check_diagonal_dominance(A)
    if init["isDominant"]:
        return {
            "isDominant": True,
            "wasReordered": False,
            "A": _clone_matrix(A),
            "b": b[:],
            "order": list(range(len(A))),
            "rowChecks": init["rowChecks"],
            "warning": None,
        }

    n = len(A)
    allowed_cols = []
    for r in range(n):
        total = sum(abs(v) for v in A[r])
        allowed_cols.append([c for c in range(n) if abs(A[r][c]) > total - abs(A[r][c])])

    col_to_row = [-1] * n
    used = [False] * n

    def backtrack(col: int) -> bool:
        if col == n:
            return True
        for r in range(n):
            if not used[r] and col in allowed_cols[r]:
                used[r] = True
                col_to_row[col] = r
                if backtrack(col + 1):
                    return True
                used[r] = False
                col_to_row[col] = -1
        return False

    if backtrack(0):
        new_A = [A[r][:] for r in col_to_row]
        new_b = [b[r] for r in col_to_row]
        final_check = check_diagonal_dominance(new_A)
        return {
            "isDominant": True,
            "wasReordered": True,
            "A": new_A,
            "b": new_b,
            "order": col_to_row,
            "rowChecks": final_check["rowChecks"],
            "warning": None,
        }

    return {
        "isDominant": False,
        "wasReordered": False,
        "A": _clone_matrix(A),
        "b": b[:],
        "order": list(range(n)),
        "rowChecks": init["rowChecks"],
        "warning": (
            "Matrix is NOT diagonally dominant and cannot be reordered into a diagonally dominant form. "
            "Convergence is NOT guaranteed (use LU Decomposition for a direct exact solution)."
        ),
    }


def _build_iteration_formulas(A: List[List[float]], b: List[float]) -> List[str]:
    n = len(A)
    formulas = []
    for i in range(n):
        terms = [f"{round(b[i], 4):g}"]
        for j in range(n):
            if j == i or A[i][j] == 0:
                continue
            coeff = -A[i][j]
            sign = " + " if coeff >= 0 else " − "
            abs_c = abs(coeff)
            c_str = "" if abs_c == 1 else f"{round(abs_c, 4):g}"
            terms.append(f"{sign}{c_str}x{j + 1}")
        formulas.append(f"x{i + 1} = ({''.join(terms)}) / {round(A[i][i], 4):g}")
    return formulas


def _run_iterative(
    A_in: List[List[float]],
    b_in: List[float],
    x0_in: Optional[List[float]],
    tolerance: float,
    max_iterations: int,
    use_new_immediately: bool,
    auto_reorder: bool = True,
) -> Dict[str, Any]:
    n = len(A_in)
    if not math.isfinite(tolerance) or tolerance <= 0:
        return {"error": "Tolerance (%) must be a positive number."}

    if auto_reorder:
        dom = try_make_diagonally_dominant(A_in, b_in)
    else:
        chk = check_diagonal_dominance(A_in)
        dom = {
            **chk,
            "wasReordered": False,
            "A": _clone_matrix(A_in),
            "b": b_in[:],
            "order": list(range(n)),
            "warning": None if chk["isDominant"] else "Matrix is NOT diagonally dominant (auto-reordering disabled).",
        }

    A, b = dom["A"], dom["b"]
    for i in range(n):
        if abs(A[i][i]) < 1e-14:
            return {
                "dominance": dom,
                "error": f"Zero diagonal entry a_{i+1}{i+1} = 0 prevents division. Reorder rows or use LU Decomposition.",
            }

    x0 = [float(v) for v in x0_in] if (x0_in and len(x0_in) == n) else [0.0] * n
    rows = [{"n": 0, "x": x0[:], "errors": [None] * n, "maxError": None}]
    x_prev = x0[:]
    converged = False
    diverged = False
    final_max_err: Optional[float] = None

    for it in range(1, max_iterations + 1):
        x_new = x_prev[:]
        for i in range(n):
            total = b[i]
            for j in range(n):
                if j == i:
                    continue
                val = x_new[j] if (use_new_immediately and j < i) else x_prev[j]
                total -= A[i][j] * val
            x_new[i] = total / A[i][i]

        if any((not math.isfinite(v) or abs(v) > 1e12) for v in x_new):
            diverged = True
            break

        errors = []
        max_err = 0.0
        for i in range(n):
            if x_new[i] == 0:
                e = 0.0 if abs(x_new[i] - x_prev[i]) == 0 else 100.0
            else:
                e = abs((x_new[i] - x_prev[i]) / x_new[i]) * 100.0
            errors.append(e)
            if e > max_err:
                max_err = e

        rows.append({"n": it, "x": x_new[:], "errors": errors, "maxError": max_err})
        final_max_err = max_err
        x_prev = x_new

        if max_err < tolerance:
            converged = True
            break

    method = "Gauss-Seidel" if use_new_immediately else "Gauss-Jacobi"
    warning = dom.get("warning")
    if diverged:
        warning = f"{method} DIVERGED (values blew up) — typically caused by lack of diagonal dominance."
    elif not converged:
        prefix = (warning + " ") if warning else ""
        warning = f"{prefix}{method} did not reach Max Error < {tolerance}% within {max_iterations} iterations."

    return {
        "method": method,
        "dominance": dom,
        "formulas": _build_iteration_formulas(A, b),
        "converged": converged,
        "diverged": diverged,
        "iterations": len(rows) - 1,
        "solution": rows[-1]["x"],
        "finalMaxError": final_max_err,
        "rows": rows,
        "warning": warning,
    }


def gauss_jacobi(A, b, x0=None, tolerance=1.0, max_iterations=50, auto_reorder=True) -> Dict[str, Any]:
    return _run_iterative(A, b, x0, tolerance, max_iterations, False, auto_reorder)


def gauss_seidel(A, b, x0=None, tolerance=1.0, max_iterations=50, auto_reorder=True) -> Dict[str, Any]:
    return _run_iterative(A, b, x0, tolerance, max_iterations, True, auto_reorder)


def lu_decompose(A_in: List[List[float]]) -> Dict[str, Any]:
    """Doolittle LU decomposition (ones on diagonal of L) with row swap on zero pivot."""
    n = len(A_in)
    A = _clone_matrix(A_in)
    P = _identity(n)
    L = _identity(n)
    U = [[0.0] * n for _ in range(n)]
    swaps = []
    steps = []

    for k in range(n):
        def cand_pivot(row_idx: int) -> float:
            return A[row_idx][k] - sum(L[row_idx][s] * U[s][k] for s in range(k))

        pivot_val = cand_pivot(k)
        if abs(pivot_val) < 1e-12:
            best_row = -1
            best_abs = 0.0
            for r in range(k + 1, n):
                c = abs(cand_pivot(r))
                if c > best_abs:
                    best_abs = c
                    best_row = r
            if best_row == -1 or best_abs < 1e-12:
                return {
                    "error": (
                        f"Singular matrix detected at step k = {k + 1}: pivot u_{k+1}{k+1} = 0 "
                        f"and no non-zero pivot exists in column {k + 1} below row {k + 1}."
                    )
                }
            A[k], A[best_row] = A[best_row], A[k]
            P[k], P[best_row] = P[best_row], P[k]
            for s in range(k):
                L[k][s], L[best_row][s] = L[best_row][s], L[k][s]
            swaps.append({"row1": k + 1, "row2": best_row + 1})
            steps.append(f"Zero pivot at row {k + 1} → swapped Row {k + 1} with Row {best_row + 1}")

        for j in range(k, n):
            U[k][j] = A[k][j] - sum(L[k][s] * U[s][j] for s in range(k))
            steps.append(f"U[{k+1},{j+1}] = {U[k][j]:.4f}")

        if abs(U[k][k]) < 1e-12:
            return {"error": f"Singular matrix detected: U[{k+1},{k+1}] = 0."}

        for i in range(k + 1, n):
            L[i][k] = (A[i][k] - sum(L[i][s] * U[s][k] for s in range(k))) / U[k][k]
            steps.append(f"L[{i+1},{k+1}] = {L[i][k]:.4f}")

    LU = multiply_matrices(L, U)
    PA = multiply_matrices(P, A_in)
    max_res = max(abs(LU[i][j] - PA[i][j]) for i in range(n) for j in range(n))

    return {
        "L": L,
        "U": U,
        "P": P,
        "swaps": swaps,
        "wasSwapped": len(swaps) > 0,
        "steps": steps,
        "verification": {
            "LU": LU,
            "PA": PA,
            "maxResidual": max_res,
            "verified": max_res < 1e-9,
        },
    }


def forward_substitution(L: List[List[float]], P: List[List[float]], b: List[float]) -> Dict[str, Any]:
    n = len(L)
    Pb = [sum(P[i][j] * b[j] for j in range(n)) for i in range(n)]
    Y = [0.0] * n
    steps = []
    for i in range(n):
        Y[i] = (Pb[i] - sum(L[i][j] * Y[j] for j in range(i))) / L[i][i]
        steps.append(f"y{i + 1} = {Y[i]:.4f}")
    return {"Pb": Pb, "Y": Y, "steps": steps}


def backward_substitution(U: List[List[float]], Y: List[float]) -> Dict[str, Any]:
    n = len(U)
    X = [0.0] * n
    steps = []
    for i in range(n - 1, -1, -1):
        if abs(U[i][i]) < 1e-12:
            return {"error": f"Zero diagonal in U at row {i + 1}; matrix is singular."}
        X[i] = (Y[i] - sum(U[i][j] * X[j] for j in range(i + 1, n))) / U[i][i]
        steps.append(f"x{i + 1} = {X[i]:.4f}")
    return {"X": X, "steps": steps}


def solve_with_lu_multi_rhs(A: List[List[float]], b_vectors: List[List[float]]) -> Dict[str, Any]:
    """Compute L and U ONCE and reuse them across multiple right-hand sides b."""
    decomp = lu_decompose(A)
    if "error" in decomp:
        return decomp

    solutions = []
    n = len(A)
    for idx, b in enumerate(b_vectors, start=1):
        fwd = forward_substitution(decomp["L"], decomp["P"], b)
        bwd = backward_substitution(decomp["U"], fwd["Y"])
        if "error" in bwd:
            return {**decomp, "error": bwd["error"]}
        max_eq_res = max(abs(sum(A[i][j] * bwd["X"][j] for j in range(n)) - b[i]) for i in range(n))
        solutions.append(
            {
                "index": idx,
                "b": b[:],
                "Pb": fwd["Pb"],
                "Y": fwd["Y"],
                "X": bwd["X"],
                "forwardSteps": fwd["steps"],
                "backwardSteps": bwd["steps"],
                "maxEqResidual": max_eq_res,
            }
        )

    return {**decomp, "solutions": solutions}


def solve_with_lu(A: List[List[float]], b: List[float]) -> Dict[str, Any]:
    """Single-RHS convenience wrapper (used by Part D Quadratic Regression!)."""
    res = solve_with_lu_multi_rhs(A, [b])
    if "error" in res:
        return res
    return {**res, "Y": res["solutions"][0]["Y"], "X": res["solutions"][0]["X"]}
