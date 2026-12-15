// Poseidon2b. Limbs little-endian in GF(2^128) / (x^128 + x^7 + x^2 + x + 1).
alias U=vec4<u32>;
struct State{a:U,b:U,c:U,d:U}
@group(0) @binding(0) var<storage,read> table:array<U>;
@group(0) @binding(1) var<storage,read> job:array<U>;
@group(0) @binding(2) var<storage,read_write> answers:array<U>;
fn linear(x:U,index:u32)->U{
 let k=index*4096u;
 var y=U(0);
 for(var i=0u;i<4u;i++){
   let a=x[i];let p=k+i*1024u;
   y^=table[p+(a&255u)]^table[p+256u+((a>>8u)&255u)]^table[p+512u+((a>>16u)&255u)]^table[p+768u+(a>>24u)];
 }
 return y;
}
fn dbl(a:U)->U{
 return (a<<U(1)) ^ U(135u*(a.w>>31u),a.xyz>>vec3u(31u));
}
fn mul(a:U,b:U)->U{
 var z=U(0);
 let a1=dbl(a);let a2=dbl(a1);let a3=dbl(a2);
 for(var i=0u;i<32u;i++){
  let x=(b[3u-(i>>3u)]>>(28u-4u*(i&7u)))&15u;
  let hi=z.w>>28u;
  z=(z<<U(4))^U(hi^(hi<<1u)^(hi<<2u)^(hi<<7u),z.xyz>>vec3u(28u));
  z^=(a&U(0u-(x&1u)))^(a1&U(0u-((x>>1u)&1u)))^(a2&U(0u-((x>>2u)&1u)))^(a3&U(0u-(x>>3u)));
 }
 return z;
}
fn power7(x:U)->U{
 let x3=mul(x,linear(x,2u));
 return mul(x,linear(x3,2u));
}
fn full(s:State)->State{
 let p=linear(s.a^s.b,3u)^linear(s.b,4u)^s.c^s.d;
 let q=linear(s.c^s.d,3u)^linear(s.d,4u)^s.a^s.b;
 return State(p^s.a^s.b^linear(s.d,4u),p,q^s.c^s.d^linear(s.b,4u),q);
}
fn perm(initial:State)->State{
 var s=full(initial);
 for(var i=0u;i<66u;i++){
  let r=36864u+4u*i;
  s.a=power7(s.a^table[r]);
  if(i<4u||i>=62u){
   s.b=power7(s.b^table[r+1u]);s.c=power7(s.c^table[r+2u]);s.d=power7(s.d^table[r+3u]);s=full(s);
  }else{
   let total=s.a^s.b^s.c^s.d;
   s=State(total^linear(s.a,5u),total^linear(s.b,6u),total^linear(s.c,7u),total^linear(s.d,8u));
  }
 }
 return s;
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;
 if(i>=job[10].x){return;}
 let start=job[9];
 let low=start.x+i;
 let nonce=U(low,start.y+select(0u,1u,low<start.x),start.zw);
 var s=State(job[0],job[1],job[2],job[3]);
 for(var j=0u;j<3u;j++){
  var first=linear(nonce,0u);
  if(j>0u){first=job[3u+2u*j];}
  s=perm(State(s.a^first,s.b^job[4u+2u*j],s.c,s.d));
 }
 answers[2u*i]=linear(s.a,1u);
 answers[2u*i+1u]=linear(s.b,1u);
}
