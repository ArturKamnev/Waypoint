import * as THREE from "three"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"

export class PulsarPostProcessing {
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, strength: number, grain: number) {
    this.composer = new EffectComposer(renderer); this.composer.addPass(new RenderPass(scene, camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, 0.45, 0.72); this.composer.addPass(this.bloom)
    this.composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, uGrain: { value: grain } }, vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D tDiffuse; uniform float uGrain; varying vec2 vUv; float n(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){vec4 c=texture2D(tDiffuse,vUv); float v=1.-dot(vUv-.5,vUv-.5)*.46; c.rgb*=v; c.rgb+=(n(vUv)-.5)*uGrain; gl_FragColor=c;}" }))
  }
  setSize(width: number, height: number) { this.composer.setSize(width, height) }
  setPulse(pulse: number) { this.bloom.strength = Math.min(1.12, this.bloom.strength * 0.94 + pulse * 0.08) }
  render() { this.composer.render() }
  dispose() { this.composer.dispose() }
}
