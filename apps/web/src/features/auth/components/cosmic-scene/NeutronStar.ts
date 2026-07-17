import * as THREE from "three"
import { neutronStarFragmentShader, neutronStarVertexShader } from "./pulsar-shaders/neutron-star"

export class NeutronStar {
  readonly mesh: THREE.Mesh
  private readonly material: THREE.ShaderMaterial
  constructor(radius: number) {
    this.material = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } }, vertexShader: neutronStarVertexShader, fragmentShader: neutronStarFragmentShader })
    this.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 5), this.material)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: "#7da8ff", transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false }))
    halo.scale.setScalar(radius * 4.4); this.mesh.add(halo)
  }
  update(time: number, pulse: number) { this.material.uniforms.uTime!.value = time; this.material.uniforms.uPulse!.value = pulse; this.mesh.rotation.y = time * 1.25 }
}
