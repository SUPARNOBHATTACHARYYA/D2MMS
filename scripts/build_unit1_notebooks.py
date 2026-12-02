#!/usr/bin/env python3
"""Generate (and execute) the Unit 1 companion notebooks.

    python scripts/build_unit1_notebooks.py           # write + execute all
    python scripts/build_unit1_notebooks.py --no-run  # write only

Each notebook lands at lectures/Unit-1/<slug>/notebook.ipynb.
Every code cell that checks a result uses `assert`, so a clean execution
doubles as a test of the lecture's worked examples.
"""
import sys
from pathlib import Path

import nbformat as nbf

ROOT = Path(__file__).resolve().parent.parent / "lectures" / "Unit-1"

SETUP = """import numpy as np
import matplotlib.pyplot as plt
np.set_printoptions(precision=4, suppress=True)
plt.rcParams.update({"figure.dpi": 110, "axes.grid": True, "grid.alpha": 0.3})"""


def md(s):
    return nbf.v4.new_markdown_cell(s.strip())


def code(s):
    return nbf.v4.new_code_cell(s.strip())


NB = {}

# ---------------------------------------------------------------- 1.1
NB["01-vector-spaces"] = [
    md("""# 1.1 Vector Spaces & Subspaces: companion notebook
*NMED 5XX · Data-Driven Modelling for Mechanical Systems*

In this notebook you:
1. test linear independence with a rank computation,
2. check the subspace conditions numerically,
3. find a basis for a constrained subspace (a null space), and
4. see why nearly dependent vectors are numerically dangerous, which is the reason ROMs orthonormalise snapshots."""),
    code(SETUP),
    md("## 1. Independence is a rank test\nStack the vectors as columns. They are independent iff `rank == number of vectors`."),
    code("""S = np.array([[1, 2, 3], [2, 4, 6], [0, 1, -1]]).T   # columns are the three vectors
print("rank =", np.linalg.matrix_rank(S))
assert np.linalg.matrix_rank(S) == 2          # (2,4,6) = 2*(1,2,3): not a basis of R^3"""),
    md("## 2. The plane example: $W=\\operatorname{span}\\{(1,0,1),(0,1,2)\\}$\nEvery $\\mathbf y\\in W$ satisfies $y_3=y_1+2y_2$. Check this on random combinations, and check closure."),
    code("""v1, v2 = np.array([1, 0, 1.]), np.array([0, 1, 2.])
M = np.column_stack([v1, v2])
rng = np.random.default_rng(0)
in_W = lambda y: np.isclose(y[2], y[0] + 2 * y[1])

for _ in range(5):
    c, d = rng.normal(size=2), rng.normal(size=2)
    u, w = M @ c, M @ d
    assert in_W(u) and in_W(w) and in_W(u + w) and in_W(3.7 * u)
print("rank M =", np.linalg.matrix_rank(M), "-> {v1, v2} is a basis of W, dim W = 2")
print("(0,0,1) in W?", in_W(np.array([0, 0, 1.])))"""),
    md("## 3. A basis for $\\{\\mathbf x\\in\\mathbb R^4: x_1+x_2+x_3+x_4=0\\}$\nThis set is the null space of $[1\\ 1\\ 1\\ 1]$. `scipy.linalg.null_space` returns an *orthonormal* basis. Compare it with the two hand-made bases from the self-check."),
    code("""from scipy.linalg import null_space
N = null_space(np.ones((1, 4)))
print("dimension:", N.shape[1])
A = np.array([[-1, 1, 0, 0], [0, -1, 1, 0], [0, 0, -1, 1]]).T
B = np.array([[1, 0, 0, -1], [0, 1, 0, -1], [0, 0, 1, -1]]).T
for name, X in [("A", A), ("B", B)]:
    in_space = np.allclose(np.ones(4) @ X, 0)
    independent = np.linalg.matrix_rank(X) == 3
    print(f"basis {name}: in subspace={in_space}, independent={independent}")
    # same span as N: stacking them must not raise the rank
    assert np.linalg.matrix_rank(np.hstack([N, X])) == 3"""),
    md("## 4. Rigid-body subspace of a free 3-mass chain\nMotions that stretch no spring form the null space of the stiffness matrix."),
    code("""K = np.array([[1, -1, 0], [-1, 2, -1], [0, -1, 1.]])
R = null_space(K)
print("rigid-body basis (normalised):", R.ravel())
assert np.allclose(np.abs(R.ravel()), 1 / np.sqrt(3))"""),
    md("## 5. Affine sets are not subspaces: lifting\nSnapshots of a rod with $T(0)=300$ lie on an affine set. A mix of snapshots breaks the boundary condition. A mix of *fluctuations* about a lifting field does not."),
    code("""x = np.linspace(0, 1, 50)
snaps = np.array([300 + a * np.sin(np.pi * x / 2) for a in (10, 25, 40)]).T   # all satisfy T(0)=300
combo = snaps @ np.array([0.7, 0.7, 0.2])
print("T(0) of a combination of raw snapshots:", combo[0])           # 480, BC broken

lift = snaps.mean(axis=1)
fluct = snaps - lift[:, None]                                         # each fluct(0) = 0
combo2 = lift + fluct @ np.array([0.7, -1.3, 0.4])
print("T(0) with lifting + fluctuation basis:", combo2[0])
assert np.isclose(combo2[0], 300)"""),
    md("## 6. Nearly dependent vectors\nTwo vectors separated by a tiny angle are independent in theory, but the coordinates of a fixed $\\mathbf w$ explode as the angle shrinks."),
    code("""w = np.array([1.0, 1.0])
angles = np.logspace(-8, 0, 30)
coef = []
for th in angles:
    V = np.column_stack([[1, 0], [np.cos(th), np.sin(th)]])
    coef.append(np.abs(np.linalg.solve(V, w)).max())
plt.loglog(np.degrees(angles), coef, "o-")
plt.xlabel("angle between v1 and v2 (degrees)"); plt.ylabel("max |c_i|  for  w = c1 v1 + c2 v2")
plt.title("Coordinates blow up as a basis becomes nearly dependent"); plt.show()"""),
    md("### Exercise\nGenerate 20 snapshots $\\mathbf u_j=\\sin(\\pi x)\\cos(0.05j)$ plus $10^{-6}$ noise on 200 grid points. Compute `np.linalg.cond` of the snapshot matrix. What does this tell you about using raw snapshots as a ROM basis?"),
]

# ---------------------------------------------------------------- 1.2
NB["02-matrix-vector"] = [
    md("""# 1.2 Matrix–Vector Multiplication: companion notebook
Column picture, four fundamental subspaces, rank–nullity, and the rank of a snapshot matrix."""),
    code(SETUP),
    md("## 1. Row picture vs column picture"),
    code("""A = np.array([[1, 2], [-1, 1.]])
x = np.array([1, 2.])
row_picture = np.array([A[i] @ x for i in range(2)])
col_picture = x[0] * A[:, 0] + x[1] * A[:, 1]
print(row_picture, col_picture)
assert np.allclose(row_picture, [5, 1]) and np.allclose(col_picture, A @ x)"""),
    md("## 2. A as a map: unit square and circle"),
    code("""t = np.linspace(0, 2 * np.pi, 200)
circle = np.vstack([np.cos(t), np.sin(t)])
square = np.array([[0, 1, 1, 0, 0], [0, 0, 1, 1, 0.]])
fig, ax = plt.subplots(1, 2, figsize=(9, 4))
for a, (pts, ttl) in zip(ax, [(circle, "unit circle"), (square, "unit square")]):
    a.plot(*pts, "--", label="input"); a.plot(*(A @ pts), label="A @ input")
    a.set_aspect("equal"); a.set_title(ttl); a.legend()
plt.show()
print("area scale = det A =", np.linalg.det(A))"""),
    md("## 3. All four subspaces of the 3×3 example"),
    code("""from scipy.linalg import null_space, orth
A = np.array([[1, 2, 3], [4, 5, 6], [5, 7, 9.]])
r = np.linalg.matrix_rank(A)
col, row = orth(A), orth(A.T)
nul, lnul = null_space(A), null_space(A.T)
print("rank", r, "| dims: col", col.shape[1], "row", row.shape[1], "null", nul.shape[1], "left-null", lnul.shape[1])
print("null vector  ~", nul.ravel() / nul.ravel()[0])        # (1, -2, 1)
print("left-null    ~", lnul.ravel() / lnul.ravel()[0])      # (1, 1, -1)
assert np.allclose(row.T @ nul, 0) and np.allclose(col.T @ lnul, 0)   # orthogonal complements
assert r + nul.shape[1] == 3 and r + lnul.shape[1] == 3                 # rank-nullity"""),
    md("## 4. Solvability: a free–free spring chain\n$\\mathbf K\\mathbf u=\\mathbf f$ is solvable only for self-equilibrated loads, $f_1+f_2+f_3=0$."),
    code("""K = np.array([[1, -1, 0], [-1, 2, -1], [0, -1, 1.]])
for f in (np.array([1, 0, -1.]), np.array([1, 0, 0.])):
    u, res, rk, sv = np.linalg.lstsq(K, f, rcond=None)
    print(f"f={f}, sum={f.sum():+.0f}, residual ||Ku-f|| = {np.linalg.norm(K @ u - f):.2e}")"""),
    md("## 5. Rank of a snapshot matrix\nA beam vibrating in two modes produces a rank-2 snapshot matrix, whatever its size. Add noise and the *exact* rank becomes full, but the singular values show the truth."),
    code("""x = np.linspace(0, 1, 400); t = np.linspace(0, 10, 300)
X = np.outer(np.sin(np.pi * x), np.cos(2.0 * t)) + 0.4 * np.outer(np.sin(2 * np.pi * x), np.sin(5.3 * t))
print("exact rank:", np.linalg.matrix_rank(X))
Xn = X + 1e-6 * np.random.default_rng(1).normal(size=X.shape)
print("rank with 1e-6 noise (default tol):", np.linalg.matrix_rank(Xn))
s = np.linalg.svd(Xn, compute_uv=False)
plt.semilogy(s[:20], "o"); plt.title("singular values of the noisy snapshot matrix"); plt.xlabel("i"); plt.show()
print("numerical rank (tol=1e-4*s1):", np.sum(s > 1e-4 * s[0]))"""),
    md("### Exercise\nBuild a $5\\times7$ matrix of rank 3 as a product of random $5\\times3$ and $3\\times7$ matrices. Verify all four dimensions and both orthogonality relations, as in §3."),
]

# ---------------------------------------------------------------- 1.3
NB["03-inner-products-norms"] = [
    md("""# 1.3 Inner Products & Norms: companion notebook
Inner-product axioms, $p$-norms, the energy inner product, induced matrix norms and Frobenius error."""),
    code(SETUP),
    md("## 1. Inner products with a basis matrix"),
    code("""v = np.array([1, 2, 2.])
V = np.array([[1, 1, 1], [1, 0, -1], [1, -2, 1.]]).T   # columns V1, V2, V3
print("V^T v =", V.T @ v)
assert np.allclose(V.T @ v, [5, -1, -1])"""),
    md("## 2. A candidate that fails linearity"),
    code("""bad = lambda x, y: abs(x[0]) * abs(y[0]) + abs(x[1]) * abs(y[1])
x, y = np.array([1, 1.]), np.array([2, -3.])
print("<-x,y> =", bad(-x, y), "  -<x,y> =", -bad(x, y))"""),
    md("## 3. p-norm unit balls, and the parallelogram law\nOnly $p=2$ satisfies $\\|u+v\\|^2+\\|u-v\\|^2=2\\|u\\|^2+2\\|v\\|^2$."),
    code("""th = np.linspace(0, 2 * np.pi, 400); d = np.vstack([np.cos(th), np.sin(th)])
for p in (1, 1.5, 2, 4, np.inf):
    r = np.linalg.norm(d, ord=p, axis=0)
    plt.plot(d[0] / r, d[1] / r, label=f"p={p}")
plt.gca().set_aspect("equal"); plt.legend(); plt.title("unit balls"); plt.show()

u, w = np.array([1, 0.]), np.array([0, 1.])
for p in (1, 2, np.inf):
    n = lambda z: np.linalg.norm(z, p)
    print(f"p={p}: parallelogram law holds? {np.isclose(n(u+w)**2 + n(u-w)**2, 2*n(u)**2 + 2*n(w)**2)}")"""),
    md("## 4. Energy inner product of a spring–mass chain\n$\\|\\mathbf u\\|_{\\mathbf K}^2=\\mathbf u^{\\mathsf T}\\mathbf K\\mathbf u$ is twice the strain energy. It is a true inner product only once the chain is grounded."),
    code("""K_free = np.array([[1, -1, 0], [-1, 2, -1], [0, -1, 1.]])
K_fixed = K_free.copy(); K_fixed[0, 0] += 1           # ground spring on mass 1
rigid = np.ones(3)
print("free  : u^T K u for rigid motion =", rigid @ K_free @ rigid, " eigenvalues", np.linalg.eigvalsh(K_free))
print("fixed : eigenvalues", np.linalg.eigvalsh(K_fixed), "-> positive definite")
assert np.all(np.linalg.eigvalsh(K_fixed) > 0)"""),
    md("## 5. Induced norms\nCheck the closed forms against a brute-force maximum over many unit vectors."),
    code("""A = np.array([[1.5, 0.8], [0.3, 1.0]])
X = np.vstack([np.cos(th), np.sin(th)])
brute = np.linalg.norm(A @ X, axis=0).max()
sig = np.linalg.svd(A, compute_uv=False)
print(f"brute-force max ||Ax|| = {brute:.5f},  sigma_max = {sig[0]:.5f},  np.linalg.norm(A,2) = {np.linalg.norm(A, 2):.5f}")
print("||A||_1 (max col sum) =", np.linalg.norm(A, 1), "  ||A||_inf (max row sum) =", np.linalg.norm(A, np.inf))
print("||A||_F =", np.linalg.norm(A, "fro"), " = sqrt(sum sigma^2) =", np.sqrt((sig**2).sum()))
assert abs(brute - sig[0]) < 1e-4"""),
    md("## 6. Worked examples and a ROM error metric"),
    code("""print(np.linalg.norm([3, 4]), np.linalg.norm([[1, 2], [3, 4]], "fro"), np.sqrt(30))
rng = np.random.default_rng(0)
U_hf = rng.normal(size=(500, 80))
U_rom = U_hf + 0.02 * rng.normal(size=U_hf.shape)
rel_F = np.linalg.norm(U_rom - U_hf, "fro") / np.linalg.norm(U_hf, "fro")
print(f"relative Frobenius error = {rel_F:.4f}")"""),
    md("### Exercise\nShow numerically that $\\|\\mathbf P\\|_2=1$ for $\\mathbf P=\\mathbf V(\\mathbf V^{\\mathsf T}\\mathbf V)^{-1}\\mathbf V^{\\mathsf T}$ with a random $10\\times3$ matrix $\\mathbf V$, whatever its scaling."),
]

# ---------------------------------------------------------------- 1.4
NB["04-projection-least-squares"] = [
    md("""# 1.4 Projection & Least Squares: companion notebook
The inconsistent system, projectors, curve fitting, and why the normal equations should not be used for hard problems."""),
    code(SETUP),
    md("## 1. The inconsistent system from the lecture"),
    code("""A = np.array([[2, 1], [1, 1], [0, 1], [1, -1.]])
b = np.array([2, 1, 1, -1.])
xbar = np.linalg.solve(A.T @ A, A.T @ b)
p = A @ xbar; r = b - p
print("xbar =", xbar, " p =", p, " r =", r, " ||r||^2 =", r @ r)
assert np.allclose(xbar, [0.3, 1.1]) and np.allclose(A.T @ r, 0)
assert np.allclose(xbar, np.linalg.lstsq(A, b, rcond=None)[0])"""),
    md("## 2. Projector properties"),
    code("""Pi = A @ np.linalg.solve(A.T @ A, A.T)
checks = {
    "idempotent": np.allclose(Pi @ Pi, Pi),
    "symmetric": np.allclose(Pi, Pi.T),
    "rank = dim V": np.linalg.matrix_rank(Pi) == 2,
    "||Pi||_2 = 1": np.isclose(np.linalg.norm(Pi, 2), 1),
    "I - Pi kills V": np.allclose((np.eye(4) - Pi) @ A, 0),
}
print(checks); assert all(checks.values())"""),
    md("## 3. Best approximation: every other point is farther"),
    code("""rng = np.random.default_rng(0)
others = [np.linalg.norm(b - A @ (xbar + rng.normal(size=2))) for _ in range(1000)]
print(f"||b-p|| = {np.linalg.norm(r):.4f},  min over 1000 random q in V = {min(others):.4f}")
assert np.linalg.norm(r) <= min(others)"""),
    md("## 4. Least-squares fit of measured data\nDamped free-vibration decay: fit $\\log|\\text{peak}|$ against time to identify the damping ratio."),
    code("""wn, zeta = 2 * np.pi * 3.0, 0.04
tp = np.arange(12) / 3.0                                   # one peak per period
peaks = np.exp(-zeta * wn * tp) * (1 + 0.03 * rng.normal(size=tp.size))
Afit = np.column_stack([np.ones_like(tp), tp])
c, *_ = np.linalg.lstsq(Afit, np.log(peaks), rcond=None)
zeta_hat = -c[1] / wn
plt.semilogy(tp, peaks, "o", label="peaks"); plt.semilogy(tp, np.exp(Afit @ c), label="LS fit")
plt.legend(); plt.xlabel("t [s]"); plt.title(f"identified zeta = {zeta_hat:.4f} (true {zeta})"); plt.show()"""),
    md("## 5. Normal equations vs QR on an ill-conditioned fit\nFit a degree-14 polynomial in the monomial basis to smooth data. $\\kappa(\\mathbf A^{\\mathsf T}\\mathbf A)=\\kappa(\\mathbf A)^2$ destroys the normal-equation solution."),
    code("""t = np.linspace(0, 1, 100); y = np.sin(4 * t)
V = np.vander(t, 15, increasing=True)
print(f"cond(A) = {np.linalg.cond(V):.2e},  cond(A^T A) = {np.linalg.cond(V.T @ V):.2e}")
c_ne = np.linalg.solve(V.T @ V, V.T @ y)
Q, R = np.linalg.qr(V); c_qr = np.linalg.solve(R, Q.T @ y)
for name, cc in [("normal eqns", c_ne), ("QR", c_qr)]:
    print(f"{name:12s} residual ||Ac - y|| = {np.linalg.norm(V @ cc - y):.2e}")"""),
    md("## 6. Galerkin projection of a static problem\nProject $\\mathbf K\\mathbf u=\\mathbf f$ for a 200-DOF bar onto 3 sine modes."),
    code("""n = 200; h = 1 / (n + 1); xg = np.linspace(h, 1 - h, n)
K = (np.diag(2 * np.ones(n)) - np.diag(np.ones(n - 1), 1) - np.diag(np.ones(n - 1), -1)) / h**2
f = np.exp(-((xg - 0.3) / 0.1) ** 2)
u = np.linalg.solve(K, f)
Phi = np.column_stack([np.sin(k * np.pi * xg) for k in (1, 2, 3)]); Phi /= np.linalg.norm(Phi, axis=0)
q = np.linalg.solve(Phi.T @ K @ Phi, Phi.T @ f)            # Galerkin: residual _|_ span(Phi)
u_rom = Phi @ q
print(f"relative error of 3-mode Galerkin ROM: {np.linalg.norm(u_rom - u) / np.linalg.norm(u):.3%}")
plt.plot(xg, u, label="full (200 DOF)"); plt.plot(xg, u_rom, "--", label="Galerkin ROM (3 DOF)"); plt.legend(); plt.show()"""),
    md("### Exercise\nRepeat §6 with an *oblique* (Petrov–Galerkin) test basis $\\boldsymbol\\Psi=\\mathbf K\\boldsymbol\\Phi$. Which norm of the error does this choice minimise?"),
]

# ---------------------------------------------------------------- 1.5
NB["05-orthogonality-qr"] = [
    md("""# 1.5 Orthogonality & QR: companion notebook
Orthogonal decompositions, three Gram–Schmidt variants, and QR for least squares."""),
    code(SETUP),
    md("## 1. Orthogonal matrices preserve lengths and angles"),
    code("""rng = np.random.default_rng(0)
Q, _ = np.linalg.qr(rng.normal(size=(5, 5)))
x, y = rng.normal(size=5), rng.normal(size=5)
assert np.allclose(Q.T @ Q, np.eye(5)) and np.allclose(Q @ Q.T, np.eye(5))
print(np.linalg.norm(Q @ x), np.linalg.norm(x), "|", (Q @ x) @ (Q @ y), x @ y)"""),
    md("## 2. Components only add up in an orthogonal basis"),
    code("""x = np.array([1.4, 2.1])
proj = lambda x, w: (w @ x) / (w @ w) * w
W = [np.array([2, 0.3]), np.array([1.2, 1.6])]
print("skewed basis     : sum of projections =", proj(x, W[0]) + proj(x, W[1]), " vs x =", x)
q1 = W[0] / np.linalg.norm(W[0]); a = W[1] - (q1 @ W[1]) * q1; q2 = a / np.linalg.norm(a)
print("orthonormal basis: sum of projections =", proj(x, q1) + proj(x, q2))"""),
    md("## 3. Gram–Schmidt worked example"),
    code("""def cgs(A):
    \"\"\"Classical Gram–Schmidt.\"\"\"
    m, n = A.shape; Q = np.zeros((m, n)); R = np.zeros((n, n))
    for j in range(n):
        R[:j, j] = Q[:, :j].T @ A[:, j]
        v = A[:, j] - Q[:, :j] @ R[:j, j]
        R[j, j] = np.linalg.norm(v); Q[:, j] = v / R[j, j]
    return Q, R

def mgs(A):
    \"\"\"Modified Gram–Schmidt: subtract projections one at a time from the running vector.\"\"\"
    V = A.astype(float).copy(); m, n = A.shape; Q = np.zeros((m, n)); R = np.zeros((n, n))
    for j in range(n):
        R[j, j] = np.linalg.norm(V[:, j]); Q[:, j] = V[:, j] / R[j, j]
        R[j, j+1:] = Q[:, j] @ V[:, j+1:]
        V[:, j+1:] -= np.outer(Q[:, j], R[j, j+1:])
    return Q, R

A = np.array([[1, 1], [1, 0], [0, 1.]])
Q, R = cgs(A)
print("Q =\\n", Q, "\\nR =\\n", R)
assert np.allclose(Q @ R, A) and np.allclose(Q.T @ Q, np.eye(2))
assert np.allclose(R, [[np.sqrt(2), 1 / np.sqrt(2)], [0, np.sqrt(1.5)]])"""),
    md("## 4. Loss of orthogonality: CGS vs MGS vs Householder\nOn Hilbert matrices ($\\kappa$ grows explosively with $n$), measure $\\|\\mathbf Q^{\\mathsf T}\\mathbf Q-\\mathbf I\\|_2$."),
    code("""from scipy.linalg import hilbert
ns = range(2, 13); out = {"CGS": [], "MGS": [], "Householder": []}; conds = []
for n in ns:
    H = hilbert(n); conds.append(np.linalg.cond(H))
    for name, f in [("CGS", cgs), ("MGS", mgs), ("Householder", lambda M: np.linalg.qr(M))]:
        Qn, _ = f(H); out[name].append(np.linalg.norm(Qn.T @ Qn - np.eye(n), 2))
for k, v in out.items(): plt.semilogy(conds, v, "o-", label=k)
plt.xscale("log"); plt.xlabel("cond(A)"); plt.ylabel("||Q^T Q - I||"); plt.legend(); plt.title("orthogonality loss"); plt.show()"""),
    md("## 5. Least squares through QR: $\\mathbf R\\bar{\\mathbf x}=\\mathbf Q^{\\mathsf T}\\mathbf b$"),
    code("""from scipy.linalg import solve_triangular
A = np.array([[2, 1], [1, 1], [0, 1], [1, -1.]]); b = np.array([2, 1, 1, -1.])
Q, R = np.linalg.qr(A)
xbar = solve_triangular(R, Q.T @ b)
print(xbar); assert np.allclose(xbar, [0.3, 1.1])"""),
    md("## 6. An M-orthonormal basis\nGram–Schmidt in the mass inner product $\\langle u,v\\rangle_{\\mathbf M}=u^{\\mathsf T}\\mathbf M v$ gives $\\boldsymbol\\Phi^{\\mathsf T}\\mathbf M\\boldsymbol\\Phi=\\mathbf I$."),
    code("""M = np.diag([2.0, 1.0, 3.0])
A = rng.normal(size=(3, 3))
L = np.linalg.cholesky(M)                       # M = L L^T: GS in M-inner product = QR of L^T A
Qt, _ = np.linalg.qr(L.T @ A)
Phi = np.linalg.solve(L.T, Qt)
print(np.round(Phi.T @ M @ Phi, 12))
assert np.allclose(Phi.T @ M @ Phi, np.eye(3))"""),
    md("### Exercise\nApply Gram–Schmidt to $1, x, x^2, x^3$ with $\\langle f,g\\rangle=\\int_{-1}^1 fg\\,dx$ (use `numpy.polynomial`). Compare the result with the Legendre polynomials."),
]

# ---------------------------------------------------------------- 1.6
NB["06-eigenvalue-problems"] = [
    md("""# 1.6 Eigenvalue Problems: companion notebook
Eigenpairs, diagonalisation, normal modes of a shear building, power iteration and modal truncation."""),
    code(SETUP),
    md("## 1. Worked 2×2 example and the trace/determinant identities"),
    code("""A = np.array([[2, 1], [1, 2.]])
lam, X = np.linalg.eigh(A)
print("eigenvalues", lam, "\\neigenvectors (columns)\\n", X)
assert np.allclose(lam, [1, 3]) and np.isclose(lam.sum(), np.trace(A)) and np.isclose(lam.prod(), np.linalg.det(A))
assert np.allclose(X @ np.diag(lam) @ X.T, A)           # spectral theorem"""),
    md("## 2. Complex and defective cases"),
    code("""rot = np.array([[0, -1], [1, 0.]])
shear = np.array([[1, 1], [0, 1.]])
print("rotation eigenvalues:", np.linalg.eigvals(rot))
lam_s, X_s = np.linalg.eig(shear)
print("shear eigenvalues:", lam_s, " eigenvector matrix rank:", np.linalg.matrix_rank(X_s, tol=1e-8))"""),
    md("## 3. Diagonalisation decouples $\\dot{\\mathbf x}=\\mathbf A\\mathbf x$\nCompare $e^{\\mathbf At}\\mathbf x_0$ with the eigen-expansion."),
    code("""from scipy.linalg import expm
A = np.array([[-0.2, 1.0], [-1.0, -0.2]])                 # damped oscillator: eigenvalues -0.2 ± i
lam, X = np.linalg.eig(A); x0 = np.array([1, 0.])
t = np.linspace(0, 20, 400)
x_eig = np.array([(X @ np.diag(np.exp(lam * ti)) @ np.linalg.solve(X, x0)).real for ti in t])
x_exp = np.array([expm(A * ti) @ x0 for ti in t])
assert np.allclose(x_eig, x_exp)
print("eigenvalues:", lam); plt.plot(t, x_exp); plt.title("decay rate = Re(λ), frequency = Im(λ)"); plt.show()"""),
    md("## 4. Two-storey shear building: $\\mathbf K\\boldsymbol\\phi=\\omega^2\\mathbf M\\boldsymbol\\phi$"),
    code("""from scipy.linalg import eigh
m, k = 1.0, 1.0
M = m * np.eye(2); K = k * np.array([[2, -1], [-1, 1.]])
w2, Phi = eigh(K, M)                                        # generalised symmetric problem, M-orthonormal modes
print("omega / sqrt(k/m) =", np.sqrt(w2))
print("mode shapes (scaled so phi_1 = 1):\\n", Phi / Phi[0])
assert np.allclose(np.sqrt(w2), [0.618034, 1.618034], atol=1e-6)
assert np.allclose(Phi.T @ M @ Phi, np.eye(2)) and np.allclose(Phi.T @ K @ Phi, np.diag(w2))"""),
    md("## 5. Power iteration and its convergence rate"),
    code("""def power_iteration(A, x0, iters):
    x = x0 / np.linalg.norm(x0); hist = []
    for _ in range(iters):
        y = A @ x; x = y / np.linalg.norm(y); hist.append(x @ A @ x)   # Rayleigh quotient
    return x, np.array(hist)

for lam2 in (5.0, 9.0):
    A = np.diag([10.0, lam2, 1.0]); _, h = power_iteration(A, np.ones(3), 60)
    plt.semilogy(np.abs(h - 10) + 1e-17, label=f"λ2/λ1 = {lam2/10}")
plt.legend(); plt.xlabel("iteration"); plt.ylabel("|λ⁽ᵏ⁾ − λ1|"); plt.title("Rayleigh-quotient error ~ (λ2/λ1)^(2k)"); plt.show()"""),
    md("## 6. Modal truncation of a 50-DOF chain under low-frequency forcing\nA uniformly loaded chain with 2 % modal damping, forced at 1.5 rad/s, well below $\\omega_1\\approx12$ rad/s."),
    code("""from scipy.integrate import solve_ivp
n, zeta = 50, 0.02
K = (2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)) * 4.0e4; M = np.eye(n)
w2, Phi = eigh(K, M); w = np.sqrt(w2)
C = Phi @ np.diag(2 * zeta * w) @ Phi.T                     # modal (classical) damping
print("first natural frequencies [rad/s]:", w[:4].round(2))
F = np.ones(n)                                              # uniform load
force = lambda t: F * np.sin(1.5 * t)
opts = dict(method="DOP853", rtol=1e-9, atol=1e-12)

def full(t, z): u, v = z[:n], z[n:]; return np.concatenate([v, force(t) - K @ u - C @ v])
sol = solve_ivp(full, (0, 20), np.zeros(2 * n), t_eval=np.linspace(0, 20, 800), **opts)

for r in (1, 2, 4, 8):
    P = Phi[:, :r]
    def red(t, z): q, p = z[:r], z[r:]; return np.concatenate([p, P.T @ force(t) - w2[:r] * q - 2 * zeta * w[:r] * p])
    s = solve_ivp(red, (0, 20), np.zeros(2 * r), t_eval=sol.t, **opts)
    U = P @ s.y[:r]
    print(f"r = {r}: relative error = {np.linalg.norm(U - sol.y[:n]) / np.linalg.norm(sol.y[:n]):.2e}")
print("modal participation |phi_k^T F| for k=1..4:", np.abs(Phi[:, :4].T @ F).round(3), "(even modes are not excited)")
plt.plot(sol.t, sol.y[n - 1], label="full, free end"); plt.plot(sol.t, U[-1], "--", label="ROM r = 8"); plt.legend(); plt.show()"""),
    md("### Exercise\nChange the forcing frequency in §6 to $30\\,$rad/s (between $\\omega_2$ and $\\omega_3$), and then replace the uniform load by a point load at the free end. How many modes do you need now, and why?"),
]

# ---------------------------------------------------------------- 1.7
NB["07-svd"] = [
    md("""# 1.7 The Singular Value Decomposition: companion notebook
Geometry of the SVD, Eckart–Young truncation, the pseudoinverse, and a first POD basis from snapshots."""),
    code(SETUP),
    md("## 1. Worked 2×2 example"),
    code("""A = np.array([[3, 0], [4, 5.]])
U, s, Vt = np.linalg.svd(A)
print("sigma =", s, " expected", [3 * np.sqrt(5), np.sqrt(5)])
assert np.allclose(s, [3 * np.sqrt(5), np.sqrt(5)])
assert np.allclose(U @ np.diag(s) @ Vt, A)
assert np.isclose(s.prod(), abs(np.linalg.det(A))) and np.isclose((s**2).sum(), np.linalg.norm(A, 'fro')**2)
A1 = s[0] * np.outer(U[:, 0], Vt[0])
print("rank-1 error: 2-norm", np.linalg.norm(A - A1, 2), " Frobenius", np.linalg.norm(A - A1, 'fro'), " sigma2 =", s[1])"""),
    md("## 2. Rotate, stretch, rotate"),
    code("""th = np.linspace(0, 2 * np.pi, 200); C = np.vstack([np.cos(th), np.sin(th)])
stages = [C, Vt @ C, np.diag(s) @ Vt @ C, A @ C]
fig, ax = plt.subplots(1, 4, figsize=(13, 3.4), sharex=True, sharey=True)
for a, S, ttl in zip(ax, stages, ["x", "Vᵀx", "ΣVᵀx", "UΣVᵀx = Ax"]):
    a.plot(*S); a.plot(*S[:, :1], "ro"); a.set_aspect("equal"); a.set_title(ttl)
plt.show()"""),
    md("## 3. Why not via $\\mathbf A^{\\mathsf T}\\mathbf A$?\nSingular values below $\\sqrt{\\varepsilon}\\,\\sigma_1$ are lost."),
    code("""rng = np.random.default_rng(0)
Uq, _ = np.linalg.qr(rng.normal(size=(8, 8))); Vq, _ = np.linalg.qr(rng.normal(size=(8, 8)))
true = np.logspace(0, -12, 8)
B = Uq @ np.diag(true) @ Vq.T
via_svd = np.linalg.svd(B, compute_uv=False)
via_ata = np.sqrt(np.abs(np.linalg.eigvalsh(B.T @ B)))[::-1]
for t_, a_, b_ in zip(true, via_svd, via_ata): print(f"true {t_:.1e}   svd {a_:.1e}   eig(AᵀA) {b_:.1e}")"""),
    md("## 4. POD of a vibrating-string snapshot matrix\nBuild snapshots, compute the SVD, choose $r$ by the 99.9 % energy criterion, and verify the Eckart–Young error formula."),
    code("""x = np.linspace(0, 1, 300); t = np.linspace(0, 6, 400)
X = (np.outer(np.sin(np.pi * x), np.cos(2 * np.pi * t))
     + 0.45 * np.outer(np.sin(2 * np.pi * x), np.cos(4.1 * np.pi * t + 0.4))
     + 0.15 * np.outer(np.sin(3 * np.pi * x), np.sin(6.7 * np.pi * t)))
X += 0.01 * rng.normal(size=X.shape)
U, s, Vt = np.linalg.svd(X, full_matrices=False)
energy = np.cumsum(s**2) / np.sum(s**2)
r = int(np.searchsorted(energy, 0.999) + 1)
print("modes for 99.9% energy:", r)
Xr = U[:, :r] @ np.diag(s[:r]) @ Vt[:r]
err = np.linalg.norm(X - Xr, 'fro'); pred = np.sqrt((s[r:]**2).sum())
print(f"Frobenius error {err:.6f}  vs  sqrt(sum discarded sigma^2) {pred:.6f}")
assert np.isclose(err, pred)
fig, ax = plt.subplots(1, 2, figsize=(11, 3.5))
ax[0].semilogy(s[:30] / s[0], "o"); ax[0].set_title("normalised singular values")
for i in range(3): ax[1].plot(x, U[:, i], label=f"POD mode {i+1}")
ax[1].legend(); ax[1].set_title("left singular vectors = POD modes"); plt.show()"""),
    md("## 5. A travelling pulse does not compress"),
    code("""Xp = np.array([np.exp(-((x - c) / 0.04) ** 2) for c in np.linspace(0.1, 0.9, 400)]).T
sp = np.linalg.svd(Xp, compute_uv=False)
plt.semilogy(s[:60] / s[0], label="standing modes"); plt.semilogy(sp[:60] / sp[0], label="travelling pulse")
plt.legend(); plt.title("singular value decay"); plt.show()
print("modes for 99.9% energy (pulse):", int(np.searchsorted(np.cumsum(sp**2) / np.sum(sp**2), 0.999) + 1))"""),
    md("## 6. Pseudoinverse: minimum-norm least squares"),
    code("""A = np.array([[1, 2, 3], [4, 5, 6], [5, 7, 9.]])     # rank 2 (Lecture 1.2)
b = np.array([1, 0, 2.])
x_pinv = np.linalg.pinv(A) @ b
from scipy.linalg import null_space
n = null_space(A).ravel()
print("x+ =", x_pinv, "  component along null space:", x_pinv @ n)
for c in (0.5, -1.0):                                         # other LS solutions have larger norm
    assert np.allclose(A.T @ (A @ (x_pinv + c * n) - b), 0)
    assert np.linalg.norm(x_pinv + c * n) > np.linalg.norm(x_pinv)"""),
    md("### Exercise\nAdd 5 % noise to the string snapshots in §4. How does the energy-based $r$ change? Plot the 10th POD mode. Is it physical?"),
]


def build(run=True):
    for slug, cells in NB.items():
        nb = nbf.v4.new_notebook()
        nb.cells = cells
        nb.metadata["kernelspec"] = {"name": "python3", "display_name": "Python 3", "language": "python"}
        out = ROOT / slug / "notebook.ipynb"
        out.parent.mkdir(parents=True, exist_ok=True)
        if run:
            from nbconvert.preprocessors import ExecutePreprocessor
            ExecutePreprocessor(timeout=300, kernel_name="python3").preprocess(nb, {"metadata": {"path": str(out.parent)}})
        nbf.write(nb, out)
        print("wrote", out.relative_to(ROOT.parent.parent))


if __name__ == "__main__":
    build(run="--no-run" not in sys.argv)
