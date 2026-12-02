import * as THREE from 'three';

const WORLD_UP = new THREE.Vector3(0, 1, 0);

/**
 * Lightweight, frame-rate independent movement + gravity + ground collision.
 * The player is treated as a vertical capsule standing on the y = 0 plane.
 */
export class Movement {
  constructor(options = {}) {
    this.walkSpeed = options.walkSpeed ?? 5.0;
    this.sprintSpeed = options.sprintSpeed ?? 9.0;
    this.jumpSpeed = options.jumpSpeed ?? 7.0;
    this.gravity = options.gravity ?? 24.0;
    this.groundDamping = options.groundDamping ?? 14.0;
    this.airDamping = options.airDamping ?? 2.5;

    this.velocity = new THREE.Vector3();
    this.grounded = true;

    this._dir = new THREE.Vector3();
    this._target = new THREE.Vector3();
  }

  /**
   * @param {THREE.Vector3} position - feet position (mutated)
   * @param {number} yaw - player yaw in radians
   * @param {number} dt - delta time in seconds
   * @param {{forward:number, strafe:number, sprint:boolean, jump:boolean}} input
   * @returns {number} horizontal speed
   */
  update(position, yaw, dt, input) {
    // --- Horizontal target velocity ---
    this._dir.set(input.strafe, 0, -input.forward);
    if (this._dir.lengthSq() > 0.0001) {
      this._dir.normalize().applyAxisAngle(WORLD_UP, yaw);
    }

    const speed = input.sprint ? this.sprintSpeed : this.walkSpeed;
    this._target.set(this._dir.x * speed, 0, this._dir.z * speed);

    const damping = this.grounded ? this.groundDamping : this.airDamping;
    const t = 1 - Math.exp(-damping * dt);
    this.velocity.x += (this._target.x - this.velocity.x) * t;
    this.velocity.z += (this._target.z - this.velocity.z) * t;

    // --- Jump ---
    if (input.jump && this.grounded) {
      this.velocity.y = this.jumpSpeed;
      this.grounded = false;
    }

    // --- Gravity ---
    this.velocity.y -= this.gravity * dt;

    // --- Integration ---
    position.addScaledVector(this.velocity, dt);

    // --- Ground collision (infinite ground plane at y = 0) ---
    if (position.y <= 0) {
      position.y = 0;
      if (this.velocity.y < 0) this.velocity.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  reset() {
    this.velocity.set(0, 0, 0);
    this.grounded = true;
  }
}