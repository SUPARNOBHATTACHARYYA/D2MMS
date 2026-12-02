/* Single source of truth for course structure: drives the sidebar, the
   home-page unit list, and prev/next links. To add a lecture: add an entry
   here and create lectures/<path>/index.qmd. Paths are relative to site root. */
window.D2_COURSE = {
  title: 'Data-Driven Modelling for Mechanical Systems',
  short: 'D2MMS',
  code: 'NMED 5XX',
  units: [
    {
      n: 1, title: 'Linear Algebra', hours: 5, status: 'new',
      desc: 'A visual approach to vector spaces, matrices as maps, norms, projection, orthogonality, eigenvalues and the SVD.',
      lectures: [
        { path: 'lectures/Unit-1/01-vector-spaces/', title: 'Vector Spaces & Subspaces', sub: 'Span, independence, basis, dimension' },
        { path: 'lectures/Unit-1/02-matrix-vector/', title: 'Matrix–Vector Multiplication', sub: 'Column picture, four subspaces, rank–nullity' },
        { path: 'lectures/Unit-1/03-inner-products-norms/', title: 'Inner Products & Norms', sub: 'Vector norms, operator norm, Frobenius' },
        { path: 'lectures/Unit-1/04-projection-least-squares/', title: 'Projection & Least Squares', sub: 'Best approximation, normal equations' },
        { path: 'lectures/Unit-1/05-orthogonality-qr/', title: 'Orthogonality & QR', sub: 'Orthonormal bases, Gram–Schmidt, QR' },
        { path: 'lectures/Unit-1/06-eigenvalue-problems/', title: 'Eigenvalue Problems', sub: 'Invariant directions, diagonalisation, power iteration' },
        { path: 'lectures/Unit-1/07-svd/', title: 'Singular Value Decomposition', sub: 'Geometry of SVD, low-rank approximation' }
      ]
    },
    {
      n: 2, title: 'Dynamical Systems & Signal Processing', hours: 5, status: 'new',
      desc: 'Linear time-invariant systems, Fourier transform and FFT, digital filters.',
      lectures: [
        { path: 'lectures/Unit-2/01-washing-machine-shake/', title: 'Why Does a Washing Machine Shake?', sub: '1-DOF forced vibration' },
        { path: 'lectures/Unit-2/02-fourier-transform-fft/', title: 'Fourier Transform & FFT', sub: 'DFT, Nyquist, windowing' },
        { path: 'lectures/Unit-2/03-multi-dof-systems/', title: 'Multi-DOF Systems', sub: 'Coupled equations & modes' },
        { path: 'lectures/Unit-2/04-eigen-decomposition/', title: 'Eigen-Decomposition & DMD', sub: 'State space, system identification' }
      ]
    },
    {
      n: 3, title: 'Numerical Solution of Differential Equations', hours: 9, status: 'new',
      desc: 'Nonlinear ODEs in mechanics, phase portraits and stability, numerical methods for ODEs and PDEs.',
      lectures: [
        { path: 'lectures/Unit-3/01-nonlinear-odes/', title: 'Nonlinear ODEs in Mechanics', sub: 'Pendulum, phase space' },
        { path: 'lectures/Unit-3/02-phase-portraits-stability/', title: 'Phase Portraits & Stability', sub: 'Jacobian, limit cycles' },
        { path: 'lectures/Unit-3/03-numerical-odes/', title: 'Numerical Solution of ODEs', sub: 'Runge–Kutta, stiffness' }
      ]
    },
    { n: 4, title: 'Computational Matrix Methods for Large-Scale Systems', hours: 4, status: 'soon',
      desc: 'Sparse matrices; iterative solvers — GMRES, BiCGSTAB, conjugate gradient; preconditioning.', lectures: [] },
    { n: 5, title: 'Nonlinear Optimization & Multivariate Regression', hours: 6, status: 'soon',
      desc: 'Multivariate regression and statistical inference, least squares, Ridge and LASSO regularisation.', lectures: [] },
    { n: 6, title: 'Non-Intrusive Data-Driven Modelling', hours: 7, status: 'soon',
      desc: 'Machine-learning surrogates, physics-informed neural networks, neural operators, Gaussian process regression.', lectures: [] },
    { n: 7, title: 'Intrusive Data-Driven Modelling', hours: 6, status: 'soon',
      desc: 'Projection-based reduced-order modelling, POD–Galerkin methods.', lectures: [] }
  ]
};
