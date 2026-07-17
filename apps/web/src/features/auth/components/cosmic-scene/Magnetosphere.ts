import * as THREE from "three"

export class Magnetosphere {
  readonly group = new THREE.Group()
  constructor() {
    for (let index = 0; index < 3; index += 1) { const curve = new THREE.EllipseCurve(0, 0, 0.78 + index * 0.18, 1.32 + index * 0.16, 0, Math.PI * 2); const points = curve.getPoints(72).map((p) => new THREE.Vector3(p.x, 0, p.y)); const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: "#6e96ff", transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false })); line.rotation.x = 0.65 + index * 0.38; line.rotation.z = index * 0.8; this.group.add(line) }
  }
  update(time: number) { this.group.rotation.y = time * 0.09 }
}
