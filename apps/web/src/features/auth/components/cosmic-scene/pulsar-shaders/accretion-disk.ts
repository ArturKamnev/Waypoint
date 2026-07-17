export const diskVertexShader = /* glsl */ `varying vec2 vUv; varying vec3 vPosition; void main(){ vUv=uv; vPosition=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
export const diskFragmentShader = /* glsl */ `
uniform float uTime; uniform float uOpacity; varying vec2 vUv; varying vec3 vPosition;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.2,73.7)))*43758.5);}
void main(){ float r=length(vPosition.xy); float inner=smoothstep(0.34,0.52,r); float outer=1.0-smoothstep(1.35,2.1,r); float angle=atan(vPosition.y,vPosition.x); float waves=sin(angle*9.0-r*16.0-uTime*2.2)*0.5+0.5; float broken=hash(floor(vPosition.xy*12.0+uTime*0.4)); float gas=mix(0.52,1.0,waves)*mix(0.76,1.0,broken); vec3 color=mix(vec3(0.26,0.38,0.96),vec3(0.86,0.96,1.0),1.0-smoothstep(0.45,1.55,r)); color=mix(color,vec3(0.45,0.3,0.92),smoothstep(1.25,1.9,r)*0.38); gl_FragColor=vec4(color*gas,inner*outer*uOpacity*gas); }`
