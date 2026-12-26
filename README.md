<div align="center">

# Numerical Treatment Studio

**An interactive, zero-dependency Python web application implementing all Numerical Methods from Labs 1–6 completely from scratch.**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero%20(Stdlib%20Only)-1f8f82?style=for-the-badge)](https://docs.python.org/3/library/)
[![License](https://img.shields.io/badge/License-MIT-e0962d?style=for-the-badge)](LICENSE)
[![Algorithms](https://img.shields.io/badge/Algorithms-100%25%20From%20Scratch-152c48?style=for-the-badge)](#features--numerical-parts)

</div>

---

![Solving a root, a linear system, an integral and a regression](docs/demo.gif)

## Overview

**Numerical Treatment Studio** turns every hand-solved numerical analysis lab into working software. Users enter a mathematical function, matrix system, integral, or experimental dataset through a clean web interface, choose a method (or compare methods side-by-side), and immediately inspect:

- **Step-by-step iteration & calculation tables** matching academic lab formats
- **Interactive high-DPI Canvas charts** (including logarithmic error convergence plots, iteration bar charts, shaded integration strips, and regression curve overlays)
- **Built-in condition checks & graceful failure detection** (no crashes or blank pages)
- **One-click lab examples & failure demos** for rapid testing and presentation

> **Academic Integrity Note:** Every numerical algorithm (root finding, linear solvers, numerical integration, curve fitting, and math expression parsing) is implemented **100% from scratch in pure Python** using only the Python standard library (`math`, `http.server`, `json`). No external solver libraries (`scipy`, `numpy.linalg`, etc.) are used.

---

## Screenshots

### Home Screen
![Home Screen](docs/screenshots/home.png)

### Part A — Roots of Non-linear Equations (3-Method Compare & Log-Scale Error Plot)
![Part A: Roots Comparison](docs/screenshots/roots.png)

### Part B — Linear Systems (Doolittle LU Decomposition, Verification & Multi-RHS Reuse)
![Part B: Linear Systems LU](docs/screenshots/linear.png)

### Part C — Numerical Integration (Trapezoidal vs. Simpson's, Shaded Area & Error vs. n)
![Part C: Numerical Integration](docs/screenshots/integration.png)

### Part D — Regression / Least Squares (Best Model Auto-Ranking & Curve Overlay)
![Part D: Regression Best Model](docs/screenshots/regression.png)

---

## Features & Numerical Parts

| Part | Topic | Implemented Methods & Capabilities |
| :--- | :--- | :--- |
| **Part A** | **Roots of Non-linear Equations** *(Labs 1 & 2)* | • **Bisection Method** with $f(a)\cdot f(b) < 0$ sign-change verification<br>• **Newton-Raphson Method** with optional automatic derivative, $f'(x)=0$, cycling & divergence detection<br>• **Secant Method** starting at $n = -1, 0, 1, \dots$<br>• **Integer Sign-Change Scanner** & **Iteration-Count Formula** $n \ge \log_2((b-a)/\varepsilon)$<br>• **3-Method Comparison** with **log-scale** Error % vs. Iteration chart |
| **Part B** | **Linear Systems $A\cdot X = b$** *(Labs 3 & 4)* | • **Diagonal Dominance Checker** with automatic row reordering (backtracking)<br>• **Gauss-Jacobi** & **Gauss-Seidel** with `Max Error %` column & side-by-side comparison<br>• **Doolittle LU Decomposition** ($1$s on diagonal of $L$) with zero-pivot **row swapping** ($P\cdot A = L\cdot U$) & singular-matrix detection<br>• **Multi-RHS Reuse**: factorize $A$ **once** and solve for 3+ right-hand sides $b^{(1)}, b^{(2)}, b^{(3)}$<br>• **Verification** by multiplying back $L\cdot U$ against $A$ (or $P\cdot A$) |
| **Part C** | **Numerical Integration** *(Lab 5)* | • **Composite Trapezoidal Rule** & **Composite Simpson's Rule** (rejects odd $n$ with a clear message)<br>• **Function Mode** & **Tabulated Data Mode** (with equal-spacing $h$ validator)<br>• Exact Lab 5 table format (`x`, `f(x)`, `Multiply by`, `Result`)<br>• Visual area-strip plot & **Error vs. $n$** convergence chart |
| **Part D** | **Regression / Least Squares** *(Lab 6)* | • **Linear** ($y = a_0 + a_1 x$), **Exponential** ($y = a e^{bx}$), **Power** ($y = a x^b$), and **Quadratic** ($y = a_0 + a_1 x + a_2 x^2$)<br>• $\ln$ linearisation with strict domain checks ($y > 0$ for Exponential; $x > 0, y > 0$ for Power)<br>• Quadratic normal equations solved using **our own Part B Doolittle LU solver**<br>• Equation display, Sums table ($\Sigma$), **Prediction Box**, SSE, $R^2$, and **★ Best Model** auto-ranking |

---

## Quick Start

No `pip install` or Node.js required — only **Python 3.10+**.

```bash
# 1. Clone the repository
git clone https://github.com/MrMazen101/numerical-treatment-studio.git
cd numerical-treatment-studio

# 2. Launch the web application
python app.py
```

The server starts at **`http://127.0.0.1:8000`** and automatically opens in your default browser.

---

## Automated Verification Tests

All algorithms are verified against the course lab examples and edge/failure cases:

```bash
python test_algorithms.py
```

Expected output:
```text
ALL LAB 1-6 VERIFICATION TESTS PASSED SUCCESSFULLY!
```

Tests also run automatically on every push via **GitHub Actions** (`.github/workflows/tests.yml`).

---

## Project Structure

```text
numerical-treatment-studio/
├── app.py                        # Python HTTP web server & JSON API router
├── test_algorithms.py            # Automated verification suite (Labs 1–6)
├── LICENSE                       # MIT License
├── .gitignore
├── .github/
│   └── workflows/
│       └── tests.yml             # GitHub Actions CI workflow
├── numerical/                    # 100% from-scratch pure Python algorithms
│   ├── __init__.py
│   ├── parser.py                 # Safe recursive-descent math parser & auto-derivative
│   ├── roots.py                  # Part A: Bisection, Newton, Secant, Scanner, Compare
│   ├── linear_systems.py         # Part B: Dominance, Jacobi, Seidel, Doolittle LU
│   ├── integration.py            # Part C: Composite Trapezoidal & Simpson's
│   └── regression.py             # Part D: Linear, Exponential, Power, Quadratic, Best Model
└── static/                       # Interactive Web Frontend
    ├── index.html
    ├── css/
    │   └── styles.css
    └── js/
        ├── api.js                # JSON API client
        ├── charts.js             # High-DPI Canvas 2D charting engine (linear & log scale)
        ├── rootsUI.js
        ├── linearUI.js
        ├── integrationUI.js
        ├── regressionUI.js
        └── app.js
```

---

## Backend API Endpoints

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| `/api/roots/solve` | `POST` | Run Bisection, Newton-Raphson, Secant, or 3-Method Comparison |
| `/api/roots/scan` | `POST` | Scan integer range for sign-change brackets |
| `/api/roots/iter-count` | `POST` | Compute theoretical minimum Bisection iterations |
| `/api/linear/dominance` | `POST` | Check strict diagonal dominance & row reordering |
| `/api/linear/solve` | `POST` | Run Gauss-Jacobi, Gauss-Seidel, Comparison, or Multi-RHS Doolittle LU |
| `/api/integration/solve` | `POST` | Compute Trapezoidal, Simpson's, or Comparison (function or tabulated) |
| `/api/regression/solve` | `POST` | Fit Linear, Exponential, Power, Quadratic, or Best Model ranking |

---

## License

This project is licensed under the [MIT License](LICENSE).
