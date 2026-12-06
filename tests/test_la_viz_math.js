// Numerical self-check for assets/js/la-viz.js helpers. Run: node tests/test_la_viz_math.js
global.window={matchMedia:()=>({matches:true})};global.document={documentElement:{}};global.getComputedStyle=()=>({getPropertyValue:()=>''});
require(require('path').join(__dirname,'..','assets','js','la-viz.js'));
const T=window.LAViz._test, V=T.V, assert=require('assert');
for(let k=0;k<500;k++){const A=[[Math.random()*4-2,Math.random()*4-2],[Math.random()*4-2,Math.random()*4-2]];
 const S=T.svd2(A); // A v_i = s_i u_i, orthonormal
 [0,1].forEach(i=>{const v=i?S.v2:S.v1,u=i?S.u2:S.u1,Av=V.mv(A,v);assert(Math.hypot(Av[0]-S.s[i]*u[0],Av[1]-S.s[i]*u[1])<1e-8)});
 assert(Math.abs(V.dot(S.u1,S.u2))<1e-8&&S.s[0]>=S.s[1]-1e-12);
 assert(Math.abs(S.s[0]*S.s[1]-Math.abs(V.det(A)))<1e-8);
 const E=T.eig2(A); if(!E.complex) E.vecs.forEach((v,i)=>{const Av=V.mv(A,v);assert(Math.hypot(Av[0]-E.l[i]*v[0],Av[1]-E.l[i]*v[1])<1e-6, JSON.stringify([A,E]))});}
const n=12,B=[...Array(n)].map(()=>[...Array(n)].map(()=>Math.random()));const S=B.map((r,i)=>r.map((_,j)=>B.reduce((s,rr)=>s+rr[i]*rr[j],0)));
const J=T.jacobi(S); J.vecs.forEach((v,q)=>{for(let i=0;i<n;i++){let s=0;for(let j=0;j<n;j++)s+=S[i][j]*v[j];assert(Math.abs(s-J.vals[q]*v[i])<1e-8)}});
assert(J.vals.every((x,i)=>!i||J.vals[i-1]>=x));
assert(T.eig2([[1,1],[0,1]]).defective); assert(T.eig2([[0,-1],[1,0]]).complex); assert(!T.eig2([[2,0],[0,2]]).defective);
const x=T.solve([[2,1],[1,3]],[3,5]); assert(Math.abs(x[0]-0.8)<1e-12&&Math.abs(x[1]-1.4)<1e-12);
console.log('math ok');
// Lecture 1.6 figure: A = [2 1; 3 4] collapses at lambda = 1 and 5; null spaces span (1,-1) and (1,3)
{const A=[[2,1],[3,4]],E=T.eig2(A);const l=E.l.slice().sort((a,b)=>a-b);assert(Math.abs(l[0]-1)<1e-12&&Math.abs(l[1]-5)<1e-12);
 [[1,[1,-1]],[5,[1,3]]].forEach(([lam,v])=>{const B=[[A[0][0]-lam,A[0][1]],[A[1][0],A[1][1]-lam]];assert(Math.abs(V.det(B))<1e-12);const w=V.mv(B,v);assert(Math.hypot(w[0],w[1])<1e-12);});}
console.log('eigen collapse ok');
