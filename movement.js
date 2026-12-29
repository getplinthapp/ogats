import { Vector3 } from 'three'

// Angles are clockwise from screen up, measured in the local tangent plane.
export function tangent(p, angle) {
  return p.f.clone().applyAxisAngle(p.n, -angle)
}
export function bearing(p, direction) {
  return Math.atan2(direction.dot(p.f.clone().cross(p.n)), direction.dot(p.f))
}
export function stickAxes(x, y) {
  const length = Math.hypot(x, y)
  if (length <= 8) return [0, 0]
  const strength = Math.min(1, (length - 8) / 30)
  return [(strength * x) / length, (-strength * y) / length]
}
export function axes(keys, stick) {
  const down = (a, b) => Number(!!(keys[a] || keys[b]))
  const x = stick[0] + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
  const y = stick[1] + down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')
  const scale = Math.max(1, Math.hypot(x, y))
  return [x / scale, y / scale]
}
export function approach(current, target) {
  const dx = target[0] - current[0],
    dy = target[1] - current[1]
  const step = target[0] || target[1] ? 0.22 : 0.31
  const dist = Math.hypot(dx, dy)
  if (dist <= step) return target
  return [current[0] + (dx * step) / dist, current[1] + (dy * step) / dist]
}
// Carry screen up around the globe by the shortest rotation between normals.
// No latitude axes, pole flips, or yaw tied to player facing.
export function transport(forward, oldNormal, normal) {
  const scale = forward.dot(normal) / (1 + oldNormal.dot(normal))
  return forward
    .addScaledVector(oldNormal, -scale)
    .addScaledVector(normal, -scale)
    .normalize()
}

export class FollowCamera {
  normal = new Vector3()
  radius = 0
  comfort = 0
  reset() {
    this.radius = 0
  }
  update(camera, me, r, globe, reduced, dt) {
    const initial = !this.radius
    const desired = reduced ? 1 : 0
    this.comfort +=
      (desired - this.comfort) * (initial ? 1 : 1 - Math.exp(-dt * 6))
    if (initial || this.normal.dot(me.n) < 0) this.normal.copy(me.n)
    const smooth = 1 - Math.exp(-dt * (15 - 7 * this.comfort))
    // Let fast dashes move the avatar within the view. Keep sustained movement
    // within the follow speed, even on the smallest planet and for ghosts.
    const followSpeed = (me.ghost ? 8 : me.seeking ? 7 : 6.6) / r
    const gap = this.normal.distanceTo(me.n)
    const rate =
      reduced && gap > 0.00001
        ? Math.min(smooth, (followSpeed * dt) / gap)
        : smooth
    this.normal.lerp(me.n, rate).normalize()
    this.radius += (r - this.radius) * (initial ? 1 : 1 - Math.exp(-dt * 3))
    const up = transport(me.f.clone(), me.n, this.normal)
    const n = this.normal
    if (globe) {
      const range =
        Math.min(1, camera.aspect) *
        Math.tan((camera.fov * Math.PI) / 360) *
        (camera.aspect > 1 ? 0.685 : 0.735)
      const dist = this.radius * Math.sqrt(1 + 1 / (range * range))
      const tilt = 0.171 * (1 - this.comfort)
      camera.up.copy(up)
      camera.position
        .copy(n)
        .multiplyScalar(dist * Math.cos(tilt))
        .addScaledVector(up, -dist * Math.sin(tilt))
      camera.lookAt(0, 0, 0)
    } else {
      const focus = n.clone().multiplyScalar(this.radius + 1.12)
      const distance =
        (7.2 + this.comfort * 0.9) * Math.max(1, 0.72 / camera.aspect)
      camera.up.copy(n)
      const pitch = 0.68 + 0.1 * this.comfort
      camera.position
        .copy(focus)
        .addScaledVector(up, -distance * Math.cos(pitch))
        .addScaledVector(n, distance * Math.sin(pitch))
      camera.lookAt(focus.addScaledVector(up, 1.75 - this.comfort * 0.8))
    }
    camera.updateMatrixWorld()
    return this.radius
  }
}

// Camera-local orbit. Never change the player's tangent basis or network input.
export class LookAround {
  yaw = 0
  pitch = 0
  returning = false
  get offset() {
    return !!(this.yaw || this.pitch)
  }
  drag(dx, dy, span) {
    this.returning = false
    const speed = 3.2 / Math.max(1, span)
    const angle = this.yaw - dx * speed
    this.yaw = Math.atan2(Math.sin(angle), Math.cos(angle))
    this.pitch = Math.max(-1.36, Math.min(1.36, this.pitch - dy * speed))
  }
  reset() {
    this.yaw = this.pitch = 0
    this.returning = false
  }
  apply(camera, dt, reduced) {
    if (this.returning) {
      const ease = Math.exp(-dt * 13)
      this.yaw *= ease
      this.pitch *= ease
      if (reduced || Math.abs(this.yaw) + Math.abs(this.pitch) < 0.005)
        this.reset()
    }
    if (!this.offset) return
    const distance = camera.position.length()
    camera.rotateY(this.yaw)
    camera.rotateX(this.pitch)
    camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion)
    camera.updateMatrixWorld()
  }
}
