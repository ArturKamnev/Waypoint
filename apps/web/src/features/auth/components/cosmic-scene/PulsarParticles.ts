import * as THREE from "three"
import { createSeededRandom } from "./scene-utils"

export class PulsarParticles {
  readonly points: THREE.Points
  private readonly material: THREE.ShaderMaterial
  constructor(count: number) {
    const random = createSeededRandom(44821), positions = new Float32Array(count * 3), phases = new Float32Array(count)
    for (let i = 0; i < count; i += 1) { const o = i * 3, angle = random() * Math.PI * 2, radius = 0.45 + Math.pow(random(), 0.6) * 2.05; positions[o] = Math.cos(angle) * radius; positions[o + 1] = (random() - 0.5) * 0.13; positions[o + 2] = Math.sin(angle) * radius; phases[i] = angle }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3)); geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1))
    this.material = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 } }, vertexShader: `uniform float uTime; attribute float aPhase; void main(){ vec3 p=position; float a=uTime*0.55+aPhase; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(3.0/-mv.z,1.0,3.0); gl_Position=projectionMatrix*mv; }`, fragmentShader: `void main(){float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.56,.76,1.),smoothstep(.5,.0,d)*.42);}`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    this.points = new THREE.Points(geometry, this.material)
  }
  update(time: number) { this.material.uniforms.uTime!.value = time }
}
