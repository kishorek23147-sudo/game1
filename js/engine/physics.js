window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * 2D Physics Engine supporting circle and rectangle (AABB) bodies,
   * static platforms, walls, ground, gravity, friction, mass, momentum,
   * and impulse-based collision response with tangential sliding friction.
   */
  class PhysicsEngine {
    constructor(options = {}) {
      this.gravity = options.gravity !== undefined ? options.gravity : 980;
      this.airDrag = options.airDrag !== undefined ? options.airDrag : 0.999;
      this.groundFriction = options.groundFriction !== undefined ? options.groundFriction : 0.92;
      this.wallRestitution = options.wallRestitution !== undefined ? options.wallRestitution : 0.8;
    }

    initBody(body) {
      body.shape = body.shape || "circle";
      if (body.shape === "rect") {
        body.width = body.width || 44;
        body.height = body.height || 44;
        body.halfW = body.width / 2;
        body.halfH = body.height / 2;
        if (body.mass === undefined) {
          body.mass = Math.max(0.8, (body.width * body.height) / 500);
        }
      } else {
        body.radius = body.radius || 20;
        body.halfW = body.radius;
        body.halfH = body.radius;
        if (body.mass === undefined) {
          body.mass = Math.max(0.5, (body.radius * body.radius) / 250);
        }
      }
      body.invMass = body.isStatic || body.mass <= 0 ? 0 : 1 / body.mass;
      body.fx = body.fx || 0;
      body.fy = body.fy || 0;
      body.ax = body.ax || 0;
      body.ay = body.ay || 0;
      body.vx = body.vx || 0;
      body.vy = body.vy || 0;
      body.restitution = body.restitution !== undefined ? body.restitution : 0.75;
      body.friction = body.friction !== undefined ? body.friction : this.groundFriction;
      return body;
    }

    applyForce(body, fx, fy) {
      if (body.isStatic) return;
      body.fx += fx;
      body.fy += fy;
    }

    getMomentum(body) {
      const px = body.mass * body.vx;
      const py = body.mass * body.vy;
      return { px, py, magnitude: Math.hypot(px, py) };
    }

    step(bodies, dt, bounds, options = {}) {
      const skipBody = options.skipBody || null;
      const onGroundHit = options.onGroundHit || null;
      const platforms = bounds.platforms || [];

      // 1. Integrate forces -> acceleration -> velocity -> position
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.isStatic || b === skipBody) {
          b.fx = 0;
          b.fy = 0;
          b.ax = 0;
          b.ay = 0;
          continue;
        }

        b.ax = b.fx * b.invMass;
        b.ay = this.gravity + b.fy * b.invMass;

        b.vx += b.ax * dt;
        b.vy += b.ay * dt;

        b.vx *= this.airDrag;
        b.vy *= this.airDrag;

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        b.fx = 0;
        b.fy = 0;
      }

      // 2. Iterative solver for accurate stacking, sliding, and platform/wall/ground response
      const iterations = 3;
      for (let iter = 0; iter < iterations; iter++) {
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          if (b.isStatic || b === skipBody) continue;

          // Static platforms
          for (let p = 0; p < platforms.length; p++) {
            this._resolveAgainstStaticRect(b, platforms[p]);
          }

          // Arena walls & ground
          this._resolveBounds(b, bounds, iter === 0 ? onGroundHit : null);
        }

        // Dynamic object-to-object collisions
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];
            if (a === skipBody || b === skipBody) continue;
            this._resolveBodyPair(a, b);
          }
        }
      }
    }

    _resolveBounds(b, bounds, onGroundHit) {
      const hw = b.halfW;
      const hh = b.halfH;

      // Ground
      if (b.y + hh > bounds.groundY) {
        b.y = bounds.groundY - hh;
        if (b.vy > 0) {
          b.vy = -b.vy * b.restitution;
          if (Math.abs(b.vy) < 22) b.vy = 0;
        }
        // Surface friction & clean stopping
        b.vx *= b.friction;
        if (Math.abs(b.vx) < 4) b.vx = 0;

        if (onGroundHit) onGroundHit(b);
      }

      // Side walls
      if (b.x - hw < bounds.minX) {
        b.x = bounds.minX + hw;
        if (b.vx < 0) b.vx = Math.abs(b.vx) * this.wallRestitution;
      } else if (b.x + hw > bounds.maxX) {
        b.x = bounds.maxX - hw;
        if (b.vx > 0) b.vx = -Math.abs(b.vx) * this.wallRestitution;
      }

      // Ceiling
      if (bounds.minY !== undefined && b.y - hh < bounds.minY) {
        b.y = bounds.minY + hh;
        if (b.vy < 0) b.vy = Math.abs(b.vy) * this.wallRestitution;
      }
    }

    _resolveAgainstStaticRect(body, rect) {
      const staticProxy = {
        shape: "rect",
        x: rect.x + rect.width / 2,
        y: rect.y + rect.height / 2,
        width: rect.width,
        height: rect.height,
        halfW: rect.width / 2,
        halfH: rect.height / 2,
        vx: 0,
        vy: 0,
        invMass: 0,
        restitution: rect.restitution !== undefined ? rect.restitution : 0.4,
        friction: rect.friction !== undefined ? rect.friction : 0.88,
      };
      this._resolveBodyPair(body, staticProxy);
    }

    _resolveBodyPair(a, b) {
      let manifold = null;
      if (a.shape === "circle" && b.shape === "circle") {
        manifold = this._detectCircleCircle(a, b);
      } else if (a.shape === "rect" && b.shape === "rect") {
        manifold = this._detectRectRect(a, b);
      } else if (a.shape === "circle" && b.shape === "rect") {
        manifold = this._detectCircleRect(a, b);
      } else {
        const m = this._detectCircleRect(b, a);
        if (m) {
          manifold = { nx: -m.nx, ny: -m.ny, overlap: m.overlap };
        }
      }

      if (!manifold) return;
      this._applyImpulse(a, b, manifold);
    }

    _detectCircleCircle(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist === 0 || dist >= minDist) return null;
      return { nx: dx / dist, ny: dy / dist, overlap: minDist - dist };
    }

    _detectRectRect(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const px = a.halfW + b.halfW - Math.abs(dx);
      if (px <= 0) return null;
      const py = a.halfH + b.halfH - Math.abs(dy);
      if (py <= 0) return null;

      if (px < py) {
        return { nx: dx < 0 ? -1 : 1, ny: 0, overlap: px };
      }
      return { nx: 0, ny: dy < 0 ? -1 : 1, overlap: py };
    }

    _detectCircleRect(circle, rect) {
      const closestX = Math.max(rect.x - rect.halfW, Math.min(circle.x, rect.x + rect.halfW));
      const closestY = Math.max(rect.y - rect.halfH, Math.min(circle.y, rect.y + rect.halfH));
      const dx = closestX - circle.x;
      const dy = closestY - circle.y;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.radius * circle.radius) return null;

      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        return { nx: dx / dist, ny: dy / dist, overlap: circle.radius - dist };
      }

      // Circle center is inside the rect — push out along shallowest axis
      const overlapX = rect.halfW - Math.abs(circle.x - rect.x);
      const overlapY = rect.halfH - Math.abs(circle.y - rect.y);
      if (overlapX < overlapY) {
        return { nx: circle.x < rect.x ? 1 : -1, ny: 0, overlap: overlapX + circle.radius };
      }
      return { nx: 0, ny: circle.y < rect.y ? 1 : -1, overlap: overlapY + circle.radius };
    }

    _applyImpulse(a, b, manifold) {
      const invMassSum = a.invMass + b.invMass;
      if (invMassSum === 0) return;

      const { nx, ny, overlap } = manifold;

      // Positional correction to prevent sinking
      const percent = 0.85;
      const slop = 0.4;
      const corrMag = (Math.max(overlap - slop, 0) / invMassSum) * percent;
      a.x -= corrMag * nx * a.invMass;
      a.y -= corrMag * ny * a.invMass;
      b.x += corrMag * nx * b.invMass;
      b.y += corrMag * ny * b.invMass;

      // Relative velocity
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal > 0) return;

      // Normal impulse (bouncing)
      const e = Math.min(a.restitution, b.restitution);
      const j = (-(1 + e) * velAlongNormal) / invMassSum;
      const impX = j * nx;
      const impY = j * ny;

      a.vx -= impX * a.invMass;
      a.vy -= impY * a.invMass;
      b.vx += impX * b.invMass;
      b.vy += impY * b.invMass;

      // Tangential friction impulse (sliding & stopping)
      const tx = -ny;
      const ty = nx;
      const velAlongTangent = rvx * tx + rvy * ty;
      const mu = 1 - Math.min(a.friction, b.friction);
      let jt = (-velAlongTangent / invMassSum) * Math.max(0.15, mu * 4);
      const maxJt = j * 0.65;
      jt = Math.max(-maxJt, Math.min(maxJt, jt));

      a.vx -= jt * tx * a.invMass;
      a.vy -= jt * ty * a.invMass;
      b.vx += jt * tx * b.invMass;
      b.vy += jt * ty * b.invMass;

      // Clean rest clamp when resting vertically on a flat surface
      if (Math.abs(ny) > 0.7) {
        if (a.invMass > 0 && Math.abs(a.vy) < 18) a.vy = 0;
        if (b.invMass > 0 && Math.abs(b.vy) < 18) b.vy = 0;
      }
    }
  }

  ns.PhysicsEngine = PhysicsEngine;
})(window.PhysicsPlayground);
