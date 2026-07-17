import * as THREE from "three"
import { createSeededRandom } from "./scene-utils"

export class StarField {
  readonly points: THREE.Points

  constructor(count: number, seed: number, size: number) {
    const random = createSeededRandom(seed)
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const color = new THREE.Color()

    for (let index = 0; index < count; index += 1) {
      const offset = index * 3
      positions[offset] = (random() - 0.5) * 22
      positions[offset + 1] = (random() - 0.5) * 14
      positions[offset + 2] = -random() * 14
      color.setHSL(0.56 + random() * 0.11, 0.3, 0.66 + random() * 0.28)
      colors[offset] = color.r
      colors[offset + 1] = color.g
      colors[offset + 2] = color.b
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
    this.points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    )
  }
}
