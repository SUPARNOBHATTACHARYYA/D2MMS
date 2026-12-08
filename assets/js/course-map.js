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
      desc: 'Vector spaces, linear maps, inner products, projection and least squares, QR, eigenvalue problems, and the SVD.',
      lectures: [
        { path: 'lectures/Unit-1/01-vector-spaces/', title: 'Vector Spaces, Subspaces, and Bases', sub: 'Axioms, span, independence, change of basis' },
        { path: 'lectures/Unit-1/02-matrix-vector/', title: 'Matrices and Linear Transformations', sub: 'Composition, four subspaces, rank–nullity' },
        { path: 'lectures/Unit-1/03-inner-products-norms/', title: 'Inner Products and Norms', sub: 'Cauchy–Schwarz, weighted geometry, matrix norms' },
        { path: 'lectures/Unit-1/04-projection-least-squares/', title: 'Projection and Least Squares', sub: 'Best approximation, normal equations' },
        { path: 'lectures/Unit-1/05-orthogonality-qr/', title: 'Orthogonalization and QR Factorization', sub: 'Gram–Schmidt, Householder, conditioning' },
        { path: 'lectures/Unit-1/06-eigenvalue-problems/', title: 'Eigenvalue Problems and Spectral Decomposition', sub: 'Diagonalization, spectral theorem, power iteration' },
        { path: 'lectures/Unit-1/07-svd/', title: 'Singular Value Decomposition and Low-Rank Approximation', sub: 'Eckart–Young–Mirsky, pseudoinverse, POD' }
      ]
    },
    {
      n: 2, title: 'Dynamical Systems & Signal Processing', hours: 5, status: 'new',
      desc: 'Linear time-invariant systems, Fourier transform and FFT, digital filters.',
      lectures: [
        { path: 'lectures/Unit-2/01-washing-machine-shake/', title: 'Forced Vibration', sub: 'Resonance, phase, transmissibility' },
        { path: 'lectures/Unit-2/05-fourier-transform-fft/', title: 'Fourier Transform & FFT', sub: 'Spectra, sampling, aliasing, leakage' },
        { path: 'lectures/Unit-2/02-multi-dof-systems/', title: 'Multi-DOF Systems', sub: 'Coupled equations & modes' },
        { path: 'lectures/Unit-2/03-state-space-dmd/', title: 'Eigen-Decomposition & DMD', sub: 'Eigenvalues as decay and frequency, modes from data' },
        { path: 'lectures/Unit-2/04-lti-systems/', title: 'LTI Systems', sub: 'Impulse response, convolution, frequency response' },
        { path: 'lectures/Unit-2/06-digital-filters/', title: 'Digital Filters', sub: 'Moving average, recursive filters, frequency response' }
      ]
    },
    {
      n: 3, title: 'Numerical Solution of Differential Equations', hours: 9, status: 'new',
      desc: 'Nonlinear ODEs in mechanics, phase portraits and stability, numerical methods for ODEs and PDEs.',
      lectures: [
        { path: 'lectures/Unit-3/01-nonlinear-odes/', title: 'Nonlinear ODEs in Mechanics', sub: 'Pendulum, phase plane, energy' },
        { path: 'lectures/Unit-3/02-nonlinear-oscillators/', title: 'Nonlinear Oscillators', sub: 'Hardening springs, friction' },
        { path: 'lectures/Unit-3/03-phase-portraits-stability/', title: 'Phase Portraits & Stability', sub: 'Equilibria, Jacobian, classification' },
        { path: 'lectures/Unit-3/04-limit-cycles/', title: 'Limit Cycles', sub: 'Self-excited vibration, Van der Pol' },
        { path: 'lectures/Unit-3/05-numerical-odes/', title: 'Numerical Methods for ODEs', sub: 'Euler, Runge–Kutta, accuracy' },
        { path: 'lectures/Unit-3/06-stability-stiffness/', title: 'Stability & Stiffness', sub: 'Step-size limits, implicit methods' },
        { path: 'lectures/Unit-3/07-finite-differences/', title: 'Finite Differences', sub: 'Derivatives on a grid, boundary-value problems' },
        { path: 'lectures/Unit-3/08-heat-equation/', title: 'The Heat Equation', sub: 'Diffusion, explicit and implicit schemes' },
        { path: 'lectures/Unit-3/09-wave-equation/', title: 'The Wave Equation', sub: 'Vibrating strings, the CFL condition' }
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
