window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Reusable 2D Physics Engine handling gravity, forces, acceleration,
   * velocity, friction, mass, momentum, and impulse-based collision response.
   */
  class PhysicsEngine {
    constructor(options = {}) {
      this.gravity = options.gravity !== undefined ? options.gravity : 980; // px/s²
      this.airDrag = options.airDrag !== undefined ? options.airDrag : 0.998; // subtle air resistance
      this.groundFriction = options.groundFriction !== undefined ? options.groundFriction : 0.92;
      this.wallRestitution = options.wallRestitution !== undefined ? options.wallRestitution : 0.82;
    }

    /**
     * Ensures a body has valid shape dimensions, mass, inverse mass, and force accumulators.
     */
    initBody(body) {
      body.shape = body.shape || "circle";
      if (body.shape === "rect") {
        body.width = body.width || 44;
        body.height = body.height || 44;
        body.halfW = body.width / 2;
        body.halfH = body.height / 2;
        body.radius = Math.hypot(body.halfW, body.halfH) * 0.78; // effective collision radius
        if (body.mass === undefined) {
          body.mass = Math.max(0.8, (body.width * body.height) / 500);
        }
      } else {
        body.radius = body.radius || 20;
        body.halfW = body.radius;
        body.halfH = body.radius;
        if (body.mass === undefined) {
          // Mass proportional to area (pi * r^2) scaled down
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
      body.restitution = body.restitution !== undefined ? body.restitution : 0.8;
      body.friction = body.friction !== undefined ? body.friction : this.groundFriction;
      return body;
    }

    /**
     * Applies a force vector (F = m * a) to a body for the current frame.
     */
    applyForce(body, fx, fy) {
      if (body.isStatic) return;
      body.fx += fx;
      body.fy += fy;
    }

    /**
     * Returns the linear momentum vector (p = m * v) and magnitude for a body.
     */
    getMomentum(body) {
      const px = body.mass * body.vx;
      const py = body.mass * body.vy;
      return { px, py, magnitude: Math.hypot(px, py) };
    }

    /**
     * Returns total system momentum across all bodies.
     */
    getTotalMomentum(bodies) {
      let px = 0;
      let py = 0;
      for (let i = 0; i < bodies.length; i++) {
        px += bodies[i].mass * bodies[i].vx;
        py += bodies[i].mass * bodies[i].vy;
      }
      return { px, py, magnitude: Math.hypot(px, py) };
    }

    /**
     * Advances all non-skipped bodies by dt seconds using semi-implicit Euler integration,
     * resolves boundary collisions, and resolves circle-to-circle collisions.
     */
    step(bodies, dt, bounds, options = {}) {
      const skipBody = options.skipBody || null;
      const onGroundHit = options.onGroundHit || null;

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

        // a = F / m + g
        b.ax = b.fx * b.invMass;
        b.ay = this.gravity + b.fy * b.invMass;

        // Semi-implicit Euler
        b.vx += b.ax * dt;
        b.vy += b.ay * dt;

        // Gentle air drag
        b.vx *= this.airDrag;
        b.vy *= this.airDrag;

        // Update position
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Clear force accumulators
        b.fx = 0;
        b.fy = 0;

        // 2. Boundary collisions (ground & side walls)
        this._resolveBounds(b, bounds, onGroundHit);
      }

      // 3. Pairwise circle-to-circle collision response
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (a === skipBody || b === skipBody) continue;
          this._resolveCircleCollision(a, b);
        }
      }
    }

    _resolveBounds(b, bounds, onGroundHit) {
      const hw = b.halfW || b.radius;
      const hh = b.halfH || b.radius;

      // Ground
      if (b.y + hh > bounds.groundY) {
        b.y = bounds.groundY - hh;
        if (b.vy > 0) {
          b.vy = -b.vy * b.restitution;
          if (Math.abs(b.vy) < 18) b.vy = 0;
        }
        // Apply ground friction to horizontal velocity
        b.vx *= b.friction;
        if (Math.abs(b.vx) < 2) b.vx = 0;

        if (onGroundHit) onGroundHit(b);
      }

      // Left / right walls
      if (b.x - hw < bounds.minX) {
        b.x = bounds.minX + hw;
        b.vx = Math.abs(b.vx) * this.wallRestitution;
      } else if (b.x + hw > bounds.maxX) {
        b.x = bounds.maxX - hw;
        b.vx = -Math.abs(b.vx) * this.wallRestitution;
      }

      // Ceiling (optional)
      if (bounds.minY !== undefined && b.y - hh < bounds.minY) {
        b.y = bounds.minY + hh;
        b.vy = Math.abs(b.vy) * this.wallRestitution;
      }
    }

    /**
     * Impulse-based elastic/inelastic collision response conserving momentum.
     */
    _resolveCircleCollision(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;

      if (dist === 0 || dist >= minDist) return;

      const nx = dx / dist;
      const ny = dy / dist;

      // Positional correction (prevent sinking/overlapping)
      const invMassSum = a.invMass + b.invMass;
      if (invMassSum === 0) return;

      const overlap = minDist - dist;
      const percent = 0.8;
      const corrX = (overlap / invMassSum) * percent * nx;
      const corrY = (overlap / invMassSum) * percent * ny;

      a.x -= corrX * a.invMass;
      a.y -= corrY * a.invMass;
      b.x += corrX * b.invMass;
      b.y += corrY * b.invMass;

      // Relative velocity along collision normal
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;

      // Do not resolve if objects are separating
      if (velAlongNormal > 0) return;

      // Impulse scalar j = -(1 + e) * v_rel · n / (1/mA + 1/mB)
      const e = Math.min(a.restitution, b.restitution);
      const j = (-(1 + e) * velAlongNormal) / invMassSum;

      const impulseX = j * nx;
      const impulseY = j * ny;

      a.vx -= impulseX * a.invMass;
      a.y = a.y;
      a.vy -= impulseY * a.invMass;
      b.vx += impulseX * b.invMass;
      b.vy += impulseY * b.invMass;
    }
  }

  ns.PhysicsEngine = PhysicsEngine;
})(window.PhysicsPlayground);
