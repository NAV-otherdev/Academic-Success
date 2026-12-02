import * as THREE from 'three';

export class Lighting {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'Lighting';

    this.hemisphere = new THREE.HemisphereLight(0xa9c6ea, 0x2a3440, 0.9);

    this.sun = new THREE.DirectionalLight(0xffe9c4, 1.6);
    this.sun.position.set(35, 60, 20);
    this.sun.target.position.set(0, 0, 0);

    this.group.add(this.hemisphere, this.sun, this.sun.target);
    scene.add(this.group);
  }

  setQuality(quality) {
    // Low quality slightly reduces lighting richness (no cost here, but
    // keeps the API ready for future shadow maps / extra lights).
    this.hemisphere.intensity = quality === 'low' ? 0.75 : 0.9;
    this.sun.intensity = quality === 'low' ? 1.35 : 1.6;
  }

  dispose() {
    this.scene.remove(this.group);
    this.hemisphere.dispose();
    this.sun.dispose();
  }
}