import * as THREE from "three"
import { createSeededRandom } from "./scene-utils"

export class CosmicDust {
  readonly points: THREE.Points

  constructor(count: number) {
    const random = createSeededRandom(9203)
    const positions = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      const offset = index * 3
      positions[offset] = 1 + (random() - 0.5) * 15
      positions[offset + 1] = (random() - 0.5) * 9
      positions[offset + 2] = -2 - random() * 9
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
    this.points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: "#748dff",
        size: 0.028,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    )
  }
}
