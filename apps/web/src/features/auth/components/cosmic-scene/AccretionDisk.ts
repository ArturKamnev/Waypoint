import * as THREE from "three"
import { diskFragmentShader, diskVertexShader } from "./pulsar-shaders/accretion-disk"

export class AccretionDisk {
  readonly group = new THREE.Group()
  private readonly materials: THREE.ShaderMaterial[] = []
  constructor(layers: number) {
    for (let index = 0; index < layers; index += 1) {
      const material = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uOpacity: { value: index === 0 ? 0.72 : 0.22 } }, vertexShader: diskVertexShader, fragmentShader: diskFragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.35 + index * 0.12, 2.05 + index * 0.25, 128, 2), material)
      ring.rotation.x = Math.PI * 0.57 + index * 0.08; ring.rotation.z = index * 0.55; this.group.add(ring); this.materials.push(material)
    }
  }
  update(time: number) { this.group.rotation.z = time * 0.38; this.materials.forEach((material) => { material.uniforms.uTime!.value = time }) }
}
