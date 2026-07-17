import * as THREE from "three"
import { PULSAR_CONFIG } from "./pulsar-config"
import { jetFragmentShader, jetVertexShader } from "./pulsar-shaders/jet"

export class PolarJets {
  readonly group = new THREE.Group()
  private readonly material: THREE.ShaderMaterial
  constructor() {
    this.group.rotation.x = PULSAR_CONFIG.magneticTilt
    this.material = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } }, vertexShader: jetVertexShader, fragmentShader: jetFragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    for (const direction of [-1, 1]) { const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.43, PULSAR_CONFIG.jetLength, 32, 1, true), this.material); jet.position.y = direction * (PULSAR_CONFIG.jetLength / 2 + 0.18); if (direction < 0) jet.rotation.z = Math.PI; this.group.add(jet) }
  }
  update(time: number, pulse: number) { this.group.rotation.y = time * PULSAR_CONFIG.rotationSpeed; this.material.uniforms.uTime!.value = time; this.material.uniforms.uPulse!.value = pulse }
  direction(target: THREE.Vector3) { return target.set(0, 1, 0).applyQuaternion(this.group.getWorldQuaternion(new THREE.Quaternion())).normalize() }
}
