export const neutronStarVertexShader = /* glsl */ `
uniform float uTime;
varying vec3 vNormal;
varying vec3 vPosition;
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float noise(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 p=position; float n=noise(normalize(p)*7.0+vec3(uTime*0.18,0.,uTime*0.1)); p += normal * (n-0.5)*0.024; vNormal=normalize(normalMatrix*normal); vPosition=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }
`
export const neutronStarFragmentShader = /* glsl */ `
uniform float uTime; uniform float uPulse; varying vec3 vNormal; varying vec3 vPosition;
float band(vec3 p){ return sin(p.y*18.0+sin(p.x*13.0+p.z*10.0+uTime*2.0))*0.5+0.5; }
void main(){ float hot=pow(band(normalize(vPosition)),5.0); float pulse=0.86+uPulse*0.32+sin(uTime*3.0)*0.035; vec3 cold=vec3(0.12,0.29,0.78); vec3 white=vec3(0.88,0.96,1.0); vec3 color=mix(cold,white,0.58+hot*0.42)*pulse; float rim=pow(1.0-abs(vNormal.z),2.6); color+=vec3(0.22,0.42,1.0)*rim*0.5; gl_FragColor=vec4(color,1.0); }
`
