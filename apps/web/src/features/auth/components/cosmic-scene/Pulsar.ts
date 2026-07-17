import * as THREE from "three"
import { AccretionDisk } from "./AccretionDisk"
import { Magnetosphere } from "./Magnetosphere"
import { NeutronStar } from "./NeutronStar"
import { PolarJets } from "./PolarJets"
import { PulsarParticles } from "./PulsarParticles"
import { PULSAR_CONFIG } from "./pulsar-config"
import type { PulsarQuality, PulsarUpdateContext } from "./pulsar-types"
import { disposeObject } from "./scene-utils"

export class Pulsar {
  readonly group = new THREE.Group()
  private readonly star = new NeutronStar(PULSAR_CONFIG.starRadius)
  private readonly disk: AccretionDisk
  private readonly jets = new PolarJets()
  private readonly magnetosphere: Magnetosphere | null
  private readonly particles: PulsarParticles
  private readonly cameraDirection = new THREE.Vector3()
  private pulse = 0
  constructor(private readonly quality: PulsarQuality) {
    this.disk = new AccretionDisk(quality.diskLayers); this.particles = new PulsarParticles(quality.particleCount); this.magnetosphere = quality.showMagnetosphere ? new Magnetosphere() : null
    this.group.add(this.disk.group, this.particles.points, this.star.mesh, this.jets.group); if (this.magnetosphere) this.group.add(this.magnetosphere.group)
  }
  update({ elapsed, delta, camera }: PulsarUpdateContext) { this.jets.direction(this.cameraDirection); const cameraVector = camera.getWorldPosition(new THREE.Vector3()).sub(this.group.getWorldPosition(new THREE.Vector3())).normalize(); const alignment = Math.abs(this.cameraDirection.dot(cameraVector)); const targetPulse = THREE.MathUtils.smoothstep(alignment, 0.7, 0.985); this.pulse = THREE.MathUtils.damp(this.pulse, targetPulse, 4.4, delta); this.star.update(elapsed, this.pulse); this.disk.update(elapsed); this.jets.update(elapsed, this.pulse); this.particles.update(elapsed); this.magnetosphere?.update(elapsed); }
  getPulse() { return this.pulse }
  resize(width: number) { const mobile = width < 768; const position = mobile ? PULSAR_CONFIG.mobilePosition : PULSAR_CONFIG.desktopPosition; this.group.position.set(position[0], position[1], position[2]); this.group.scale.setScalar(mobile ? 0.72 : width < 1080 ? 0.82 : 1) }
  destroy() { disposeObject(this.group); this.group.clear() }
}
