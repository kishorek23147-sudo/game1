window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 2: Shifting Stage & Narrow Passages
   * A harder physics challenge featuring oscillating moving platforms,
   * a low-friction unstable/slippery surface, narrow passages, and a
   * complex multi-object arrangement.
   */
  class Level2 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 2: Shifting Stage & Passages";
      this.description = "Navigate moving platforms, a slippery ice surface, and narrow gaps to match all 3 targets.";
      this.physics = new ns.PhysicsEngine({ gravity: 980, groundFriction: 0.93 });
      this.wallWidth = 22;
      this.groundY = worldHeight - 58;

      this.movingPlatforms = [];
      this.staticPlatforms = [];
      this.targets = [];
      this.bodies = [];
      this.particles = [];
      this.hits = 0;
      this.moves = 0;
      this.completed = false;

      // Player interaction state
      this.selectedBody = null;
      this.draggingBody = null;
      this.hoveredBody = null;
      this.dragOffset = { x: 0, y: 0 };
      this.lastDragPos = { x: 0, y: 0 };
      this.dragVelocity = { x: 0, y: 0 };
      this.appliedForce = { x: 0, y: 0 };
    }

    init() {
      super.init();
      this.hits = 0;
      this.moves = 0;
      this.completed = false;
      this.failed = false;
      this.timeLimit = 60; // seconds
      this.timeRemaining = this.timeLimit;
      this.selectedBody = null;
      this.draggingBody = null;
      this.hoveredBody = null;
      this.particles = [];

      // Static obstacles: narrow passage walls + unstable ice ledge
      this.staticPlatforms = [
        // Narrow vertical gate divider (leaves a tight passage above & below)
        { x: 350, y: 120, width: 22, height: 220, friction: 0.85, restitution: 0.5, kind: "wall" },
        // Second narrower gate on the right
        { x: 640, y: this.groundY - 190, width: 22, height: 140, friction: 0.85, restitution: 0.5, kind: "wall" },
        // Unstable slippery ice platform (very low friction)
        { x: 390, y: this.groundY - 150, width: 230, height: 18, friction: 0.995, restitution: 0.45, kind: "ice" },
        // High-bounce trampoline / bumper surface
        { x: 225, y: this.groundY - 18, width: 110, height: 18, friction: 0.9, restitution: 1.22, kind: "bouncer" },
      ];

      // Moving / shifting platforms
      this.movingPlatforms = [
        {
          baseX: 110,
          baseY: this.groundY - 210,
          x: 110,
          y: this.groundY - 210,
          width: 150,
          height: 18,
          axis: "y",
          amp: 70,
          speed: 1.5,
          friction: 0.88,
          restitution: 0.35,
          kind: "moving",
        },
        {
          baseX: 430,
          baseY: 165,
          x: 430,
          y: 165,
          width: 120,
          height: 16,
          axis: "x",
          amp: 70,
          speed: 1.9,
          friction: 0.88,
          restitution: 0.4,
          kind: "moving",
        },
      ];

      // Controlled hazard zone (deflects objects fairly without instant loss)
      this.hazardZone = { x: 250, y: this.groundY - 12, width: 100, height: 12 };
      this.fallingHazard = { x: 690, y: 60, width: 32, height: 24, vy: 110, minY: 50, maxY: this.groundY - 40 };

      // Target zones tucked across the stage
      this.targets = [
        {
          x: 70,
          y: this.groundY - 46,
          width: 135,
          height: 46,
          label: "BALL ZONE",
          expectedKind: "ball",
          matched: false,
          wrongWarning: false,
          pulse: 0,
        },
        {
          x: 440,
          y: this.groundY - 46,
          width: 135,
          height: 46,
          label: "BOX ZONE",
          expectedKind: "box",
          matched: false,
          wrongWarning: false,
          pulse: 0,
        },
        {
          x: 760,
          y: this.groundY - 46,
          width: 135,
          height: 46,
          label: "WEIGHT ZONE",
          expectedKind: "weight",
          matched: false,
          wrongWarning: false,
          pulse: 0,
        },
      ];

      // Complex starting arrangement on opposite sides of narrow passages
      this.bodies = [
        this.physics.initBody({
          id: "BALL",
          kind: "ball",
          shape: "circle",
          isPlayer: true,
          x: 780,
          y: 140,
          radius: 22,
          mass: 1.2,
          restitution: 0.9,
          friction: 0.99,
          color: "#0ea5e9",
        }),
        this.physics.initBody({
          id: "BOX",
          kind: "box",
          shape: "rect",
          x: 185,
          y: 150,
          width: 44,
          height: 44,
          mass: 4.0,
          restitution: 0.38,
          friction: 0.84,
          color: "#d97706",
        }),
        this.physics.initBody({
          id: "WEIGHT",
          kind: "weight",
          shape: "circle",
          x: 505,
          y: 260,
          radius: 24,
          mass: 11.0,
          restitution: 0.12,
          friction: 0.72,
          color: "#1e293b",
        }),
      ];
      this.selectedBody = this.bodies[0];
    }

    _spawnSuccessBurst(x, y) {
      const colors = ["#22c55e", "#eab308", "#0ea5e9", "#ec4899", "#a855f7"];
      for (let i = 0; i < 16; i++) {
        const angle = -Math.PI * Math.random();
        const speed = 90 + Math.random() * 190;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: 4 + Math.random() * 4,
          color: colors[i % colors.length],
          life: 0.55 + Math.random() * 0.45,
        });
      }
    }

    _findBodyAt(pos) {
      for (let i = this.bodies.length - 1; i >= 0; i--) {
        const b = this.bodies[i];
        if (b.shape === "rect") {
          if (Math.abs(pos.x - b.x) <= b.halfW + 6 && Math.abs(pos.y - b.y) <= b.halfH + 6) {
            return b;
          }
        } else if (Math.hypot(pos.x - b.x, pos.y - b.y) <= b.radius + 6) {
          return b;
        }
      }
      return null;
    }

    onPointerDown(pos) {
      const hit = this._findBodyAt(pos);
      if (hit) {
        this.moves += 1;
        this.selectedBody = hit;
        this.draggingBody = hit;
        this.dragOffset.x = hit.x - pos.x;
        this.dragOffset.y = hit.y - pos.y;
        this.lastDragPos.x = hit.x;
        this.lastDragPos.y = hit.y;
        this.dragVelocity.x = 0;
        this.dragVelocity.y = 0;
        hit.vx = 0;
        hit.vy = 0;
      }
    }

    onPointerMove(pos) {
      if (this.draggingBody) {
        const b = this.draggingBody;
        const hw = b.halfW || b.radius;
        const hh = b.halfH || b.radius;
        const nextX = Math.max(this.wallWidth + hw, Math.min(this.worldWidth - this.wallWidth - hw, pos.x + this.dragOffset.x));
        const nextY = Math.max(hh + 4, Math.min(this.groundY - hh, pos.y + this.dragOffset.y));

        const dvx = (nextX - this.lastDragPos.x) * 28;
        const dvy = (nextY - this.lastDragPos.y) * 28;
        this.dragVelocity.x = this.dragVelocity.x * 0.5 + dvx * 0.5;
        this.dragVelocity.y = this.dragVelocity.y * 0.5 + dvy * 0.5;

        this.lastDragPos.x = b.x;
        this.lastDragPos.y = b.y;
        b.x = nextX;
        b.y = nextY;
        return;
      }
      this.hoveredBody = this._findBodyAt(pos);
    }

    onPointerUp() {
      if (!this.draggingBody) return;
      const b = this.draggingBody;
      const throwFactor = Math.min(1, 2.5 / Math.sqrt(b.mass));
      const maxSpeed = 850 * throwFactor;
      b.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.dragVelocity.x * throwFactor));
      b.vy = Math.max(-maxSpeed, Math.min(maxSpeed, this.dragVelocity.y * throwFactor));
      this.draggingBody = null;
      this.dragVelocity.x = 0;
      this.dragVelocity.y = 0;
    }

    update(dt, input) {
      if (this.completed || this.failed) return;
      super.update(dt);

      // Countdown timer
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0 && !this.completed) {
        this.failed = true;
        if (this.onFail) this.onFail();
        return;
      }

      // Oscillate moving platforms and track velocity for surface carry/impulse
      for (let i = 0; i < this.movingPlatforms.length; i++) {
        const mp = this.movingPlatforms[i];
        const prevX = mp.x;
        const prevY = mp.y;
        if (mp.axis === "x") {
          mp.x = mp.baseX + Math.sin(this.elapsedTime * mp.speed) * mp.amp;
        } else {
          mp.y = mp.baseY + Math.sin(this.elapsedTime * mp.speed) * mp.amp;
        }
        mp.vx = dt > 0 ? (mp.x - prevX) / dt : 0;
        mp.vy = dt > 0 ? (mp.y - prevY) / dt : 0;
      }

      // Carry objects resting on moving platforms
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b === this.draggingBody) continue;
        for (let p = 0; p < this.movingPlatforms.length; p++) {
          const mp = this.movingPlatforms[p];
          const onTop =
            b.x >= mp.x - b.halfW &&
            b.x <= mp.x + mp.width + b.halfW &&
            Math.abs(b.y + b.halfH - mp.y) <= 6;
          if (onTop) {
            b.x += mp.vx * dt;
            b.y += mp.vy * dt;
          }
        }
      }

      // Keyboard force control
      this.appliedForce.x = 0;
      this.appliedForce.y = 0;
      if (input && this.selectedBody && this.selectedBody !== this.draggingBody) {
        const pushStrength = 2800;
        if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) this.appliedForce.x -= pushStrength;
        if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD")) this.appliedForce.x += pushStrength;
        if (input.isKeyDown("ArrowUp") || input.isKeyDown("KeyW")) this.appliedForce.y -= pushStrength * 1.65;
        if (input.isKeyDown("ArrowDown") || input.isKeyDown("KeyS")) this.appliedForce.y += pushStrength;
        if (this.appliedForce.x !== 0 || this.appliedForce.y !== 0) {
          this.physics.applyForce(this.selectedBody, this.appliedForce.x, this.appliedForce.y);
        }
      }

      const allPlatforms = this.staticPlatforms.concat(this.movingPlatforms);
      this.physics.step(
        this.bodies,
        dt,
        {
          minX: this.wallWidth,
          maxX: this.worldWidth - this.wallWidth,
          groundY: this.groundY,
          platforms: allPlatforms,
        },
        { skipBody: this.draggingBody }
      );

      // Update predictable falling hazard obstacle
      const fh = this.fallingHazard;
      fh.y += fh.vy * dt;
      if (fh.y > fh.maxY) {
        fh.y = fh.minY;
      }

      // Fair hazard collision: deflect object cleanly without instant game over
      const hz = this.hazardZone;
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b === this.draggingBody) continue;
        if (b.x >= hz.x && b.x <= hz.x + hz.width && b.y + b.halfH >= hz.y) {
          b.vy = -380;
          b.vx = b.x < hz.x + hz.width / 2 ? -120 : 120;
        }
        const hitFalling =
          Math.abs(b.x - (fh.x + fh.width / 2)) < b.halfW + fh.width / 2 &&
          Math.abs(b.y - (fh.y + fh.height / 2)) < b.halfH + fh.height / 2;
        if (hitFalling) {
          b.vy = Math.max(b.vy, 140);
          b.vx += b.x < fh.x + fh.width / 2 ? -160 : 160;
        }
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.vy += 260 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      // Validate targets
      let matchedCount = 0;
      for (let t = 0; t < this.targets.length; t++) {
        const target = this.targets[t];
        const wasMatched = target.matched;
        target.matched = false;
        target.wrongWarning = false;

        for (let i = 0; i < this.bodies.length; i++) {
          const b = this.bodies[i];
          if (b === this.draggingBody) continue;
          const insideX = b.x >= target.x && b.x <= target.x + target.width;
          const insideY = b.y + b.halfH >= target.y && b.y - b.halfH <= target.y + target.height + 6;
          if (insideX && insideY) {
            if (b.kind === target.expectedKind) target.matched = true;
            else target.wrongWarning = true;
          }
        }
        if (target.matched) {
          matchedCount += 1;
          target.pulse += dt * 4;
          if (!wasMatched) this._spawnSuccessBurst(target.x + target.width / 2, target.y + 8);
        } else {
          target.pulse = 0;
        }
      }
      this.hits = matchedCount;

      if (!this.completed && matchedCount === this.targets.length) {
        this.completed = true;
        this._spawnSuccessBurst(this.worldWidth / 2, 160);
        const placementScore = matchedCount * 300;
        const timeBonus = Math.round(this.timeRemaining * 15);
        const efficiencyBonus = Math.max(0, 350 - this.moves * 20);
        const score = placementScore + timeBonus + efficiencyBonus;
        if (this.onComplete) {
          this.onComplete({
            title: "Level 2 Complete!",
            message: `Placement: +${placementScore} • Time Left: +${timeBonus} • Efficiency (${this.moves} moves): +${efficiencyBonus}`,
            time: this.elapsedTime,
            matched: matchedCount,
            total: this.targets.length,
            score,
          });
        }
      }
    }

    render(ctx, renderer) {
      renderer.drawArena(this.groundY, this.wallWidth);

      // Draw static walls & slippery ice ledge
      ctx.save();
      for (let i = 0; i < this.staticPlatforms.length; i++) {
        const p = this.staticPlatforms[i];
        if (p.kind === "ice") {
          ctx.fillStyle = "#bae6fd";
          ctx.strokeStyle = "#0284c7";
          ctx.lineWidth = 2;
          ctx.fillRect(p.x, p.y, p.width, p.height);
          ctx.strokeRect(p.x, p.y, p.width, p.height);
          ctx.fillStyle = "#0369a1";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("SLIPPERY ICE (LOW FRICTION)", p.x + p.width / 2, p.y + 12);
        } else if (p.kind === "bouncer") {
          ctx.fillStyle = "#a855f7";
          ctx.strokeStyle = "#581c87";
          ctx.lineWidth = 2;
          ctx.fillRect(p.x, p.y, p.width, p.height);
          ctx.strokeRect(p.x, p.y, p.width, p.height);
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("▲ BOUNCE PAD", p.x + p.width / 2, p.y + 12);
        } else {
          ctx.fillStyle = "#475569";
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 2;
          ctx.fillRect(p.x, p.y, p.width, p.height);
          ctx.strokeRect(p.x, p.y, p.width, p.height);
        }
      }

      // Draw moving platforms
      for (let i = 0; i < this.movingPlatforms.length; i++) {
        const mp = this.movingPlatforms[i];
        ctx.fillStyle = "#f59e0b";
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 2;
        ctx.fillRect(mp.x, mp.y, mp.width, mp.height);
        ctx.strokeRect(mp.x, mp.y, mp.width, mp.height);
        ctx.fillStyle = "#78350f";
        ctx.font = "700 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(mp.axis === "x" ? "← MOVING →" : "↕ MOVING", mp.x + mp.width / 2, mp.y + 12);
      }

      // Rotating central indicator hazard/spinner
      const rotX = 505;
      const rotY = 345;
      ctx.save();
      ctx.translate(rotX, rotY);
      ctx.rotate(this.elapsedTime * 1.4);
      ctx.fillStyle = "#8b5cf6";
      ctx.strokeStyle = "#4c1d95";
      ctx.lineWidth = 2;
      ctx.fillRect(-46, -6, 92, 12);
      ctx.strokeRect(-46, -6, 92, 12);
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
      ctx.restore();

      // Draw controlled hazard zone (fair bounce-out strip)
      const hz = this.hazardZone;
      ctx.save();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(hz.x, hz.y, hz.width, hz.height);
      ctx.strokeStyle = "#991b1b";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hz.x, hz.y, hz.width, hz.height);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HAZARD", hz.x + hz.width / 2, hz.y + 9);

      // Draw predictable falling obstacle
      const fh = this.fallingHazard;
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 2;
      ctx.fillRect(fh.x, fh.y, fh.width, fh.height);
      ctx.strokeRect(fh.x, fh.y, fh.width, fh.height);
      ctx.fillStyle = "#fef2f2";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.fillText("▼", fh.x + fh.width / 2, fh.y + 16);
      ctx.restore();

      // Target zones
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        ctx.save();
        const glow = t.matched ? 0.3 + Math.sin(t.pulse) * 0.1 : 0.16;
        ctx.fillStyle = t.matched
          ? `rgba(34, 197, 94, ${glow})`
          : t.wrongWarning
          ? "rgba(249, 115, 22, 0.2)"
          : "rgba(34, 197, 94, 0.14)";
        ctx.strokeStyle = t.matched ? "#15803d" : t.wrongWarning ? "#ea580c" : "#16a34a";
        ctx.lineWidth = t.matched ? 3 : 2;
        if (!t.matched) ctx.setLineDash([6, 4]);
        ctx.fillRect(t.x, t.y, t.width, t.height);
        ctx.strokeRect(t.x, t.y, t.width, t.height);
        ctx.setLineDash([]);
        ctx.fillStyle = t.matched ? "#14532d" : t.wrongWarning ? "#9a3412" : "#15803d";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(t.matched ? `✓ ${t.label}` : t.wrongWarning ? "WRONG OBJECT" : t.label, t.x + t.width / 2, t.y + 15);
        ctx.restore();
      }

      // Draw movable objects
      ctx.save();
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        const isSelected = b === this.selectedBody;
        const isDragging = b === this.draggingBody;
        const isHovered = b === this.hoveredBody && !isDragging;

        if (isSelected || isHovered || isDragging) {
          ctx.strokeStyle = isDragging ? "#f59e0b" : isSelected ? "#0284c7" : "rgba(2, 132, 199, 0.5)";
          ctx.lineWidth = isDragging ? 3 : 2;
          if (isSelected && !isDragging) ctx.setLineDash([5, 4]);
          if (b.shape === "rect") {
            const pad = isDragging ? 7 : 5;
            ctx.strokeRect(b.x - b.halfW - pad, b.y - b.halfH - pad, b.width + pad * 2, b.height + pad * 2);
          } else {
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius + (isDragging ? 8 : 5), 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }

        if (b.shape === "rect") {
          ctx.fillStyle = b.color;
          ctx.strokeStyle = "#78350f";
          ctx.lineWidth = 2.5;
          ctx.fillRect(b.x - b.halfW, b.y - b.halfH, b.width, b.height);
          ctx.strokeRect(b.x - b.halfW, b.y - b.halfH, b.width, b.height);
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${b.mass}kg`, b.x, b.y + 4);
        } else {
          if (b.kind === "weight") {
            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(b.x, b.y - b.radius + 2, 8, Math.PI, 0);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(b.isPlayer ? "P" : `${b.mass}kg`, b.x, b.y + 4);
        }

        // Velocity vector
        if (isSelected && !isDragging && Math.hypot(b.vx, b.vy) > 15) {
          const vx = b.x + Math.max(-70, Math.min(70, b.vx * 0.12));
          const vy = b.y + Math.max(-70, Math.min(70, b.vy * 0.12));
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(vx, vy);
          ctx.strokeStyle = "rgba(2, 132, 199, 0.75)";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        // Applied force vector
        if (isSelected && !isDragging && (this.appliedForce.x !== 0 || this.appliedForce.y !== 0)) {
          const fx = b.x + Math.max(-75, Math.min(75, this.appliedForce.x * 0.018));
          const fy = b.y + Math.max(-75, Math.min(75, this.appliedForce.y * 0.018));
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(fx, fy);
          ctx.strokeStyle = "#16a34a";
          ctx.lineWidth = 3.5;
          ctx.stroke();
        }
      }
      ctx.restore();

      // Particles
      if (this.particles.length > 0) {
        ctx.save();
        for (let i = 0; i < this.particles.length; i++) {
          const pt = this.particles[i];
          ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      renderer.drawLabel(
        `LEVEL 2  •  Challenges: ${this.hits} / ${this.targets.length}${
          this.hits === this.targets.length ? "  ★ LEVEL COMPLETE!" : ""
        }`,
        38,
        34,
        this.hits === this.targets.length ? "#15803d" : "#0f172a",
        "700 13px system-ui, sans-serif"
      );
      renderer.drawLabel(
        "Shifting Platforms • Slippery Ice • Narrow Passages",
        38,
        54,
        "#475569",
        "600 12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );

      // Prominent Countdown Timer Pill (top-center)
      const secs = Math.ceil(this.timeRemaining);
      const isUrgent = secs <= 10;
      const isWarn = secs <= 20 && !isUrgent;
      const timerW = 140;
      const timerH = 38;
      const timerX = (this.worldWidth - timerW) / 2;
      const timerY = 12;
      ctx.save();
      ctx.fillStyle = isUrgent ? "#fee2e2" : isWarn ? "#fef3c7" : "rgba(255,255,255,0.92)";
      ctx.strokeStyle = isUrgent ? "#dc2626" : isWarn ? "#d97706" : "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.fillRect(timerX, timerY, timerW, timerH);
      ctx.strokeRect(timerX, timerY, timerW, timerH);
      ctx.fillStyle = isUrgent ? "#b91c1c" : isWarn ? "#92400e" : "#0f172a";
      ctx.font = "800 17px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`⏱ ${String(secs).padStart(2, "0")}s`, this.worldWidth / 2, timerY + 25);
      ctx.restore();
    }
  }

  ns.Level2 = Level2;
})(window.PhysicsPlayground);
