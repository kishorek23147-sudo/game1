window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 1: Gravity & Bounce Lab
   * Features multiple movable physics objects — bouncy balls, wooden boxes,
   * heavy stone blocks, and high-mass weighted objects — each with distinct
   * size, mass, weight, restitution, and friction.
   */
  class Level1 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 1: Gravity & Bounce Lab";
      this.description = "Drag balls, boxes, blocks & weights to test mass, friction, and collisions. Click empty space to spawn.";
      this.physics = new ns.PhysicsEngine({ gravity: 980, groundFriction: 0.94 });
      this.wallWidth = 22;
      this.groundY = worldHeight - 58;
      this.objectZone = { x: 180, y: 78, width: 600, height: 140 };
      this.platforms = [
        { x: 150, y: worldHeight - 190, width: 200, height: 18, friction: 0.9, restitution: 0.35 },
        { x: 610, y: worldHeight - 230, width: 200, height: 18, friction: 0.9, restitution: 0.35 },
        // Simple low-hazard central obstacle / guide bump
        { x: 325, y: worldHeight - 92, width: 32, height: 34, friction: 0.85, restitution: 0.45 },
      ];
      this.targets = [];
      this.balls = [];
      this.hits = 0;

      // Player interaction state
      this.selectedBall = null;
      this.draggingBall = null;
      this.hoveredBall = null;
      this.dragOffset = { x: 0, y: 0 };
      this.lastDragPos = { x: 0, y: 0 };
      this.dragVelocity = { x: 0, y: 0 };
      this.appliedForce = { x: 0, y: 0 };
      this.spawnIndex = 0;
    }

    init() {
      super.init();
      this.hits = 0;
      this.moves = 0;
      this.completed = false;
      this.selectedBall = null;
      this.draggingBall = null;
      this.hoveredBall = null;
      this.spawnIndex = 0;

      this.targets = [
        {
          x: 100,
          y: this.groundY - 46,
          width: 150,
          height: 46,
          label: "BALL ZONE",
          expectedKind: "ball",
          matched: false,
          wrongWarning: false,
          pulse: 0,
        },
        {
          x: 405,
          y: this.groundY - 46,
          width: 150,
          height: 46,
          label: "BOX ZONE",
          expectedKind: "box",
          matched: false,
          wrongWarning: false,
          pulse: 0,
        },
        {
          x: 710,
          y: this.groundY - 46,
          width: 150,
          height: 46,
          label: "WEIGHT ZONE",
          expectedKind: "weight",
          matched: false,
          wrongWarning: false,
          pulse: 0,
        },
      ];
      this.particles = [];

      this.balls = [
        // Player-controlled light bouncy ball
        this.physics.initBody({
          id: "PLAYER",
          kind: "ball",
          shape: "circle",
          isPlayer: true,
          x: 240,
          y: 160,
          vx: 0,
          vy: 0,
          radius: 24,
          mass: 1.5,
          restitution: 0.88,
          friction: 0.985,
          color: "#0ea5e9",
        }),
        // Light super-bouncy ball
        this.physics.initBody({
          id: "BALL",
          kind: "ball",
          shape: "circle",
          isPlayer: false,
          x: 370,
          y: 110,
          vx: 40,
          vy: 0,
          radius: 17,
          mass: 0.8,
          restitution: 0.94,
          friction: 0.99,
          color: "#ec4899",
        }),
        // Wooden box (medium mass, moderate bounce & friction)
        this.physics.initBody({
          id: "BOX",
          kind: "box",
          shape: "rect",
          isPlayer: false,
          x: 500,
          y: 140,
          vx: 0,
          vy: 0,
          width: 46,
          height: 46,
          mass: 4.0,
          restitution: 0.42,
          friction: 0.84,
          color: "#d97706",
        }),
        // Stone block (wider rectangle, heavier, low bounce, high friction)
        this.physics.initBody({
          id: "BLOCK",
          kind: "block",
          shape: "rect",
          isPlayer: false,
          x: 645,
          y: 150,
          vx: 0,
          vy: 0,
          width: 68,
          height: 36,
          mass: 7.5,
          restitution: 0.2,
          friction: 0.75,
          color: "#64748b",
        }),
        // Heavy iron weight (very high mass, minimal bounce, strong inertia)
        this.physics.initBody({
          id: "WEIGHT",
          kind: "weight",
          shape: "circle",
          isPlayer: false,
          x: 785,
          y: 125,
          vx: 0,
          vy: 0,
          radius: 26,
          mass: 12.0,
          restitution: 0.12,
          friction: 0.7,
          color: "#1e293b",
        }),
      ];
      this.selectedBall = this.balls[0];
    }

    _createSpawnedObject(x, y) {
      const templates = [
        {
          id: `BALL-${this.balls.length}`,
          kind: "ball",
          shape: "circle",
          radius: 17,
          mass: 0.9,
          restitution: 0.92,
          friction: 0.99,
          color: "#ec4899",
        },
        {
          id: `BOX-${this.balls.length}`,
          kind: "box",
          shape: "rect",
          width: 44,
          height: 44,
          mass: 4.0,
          restitution: 0.4,
          friction: 0.84,
          color: "#d97706",
        },
        {
          id: `BLOCK-${this.balls.length}`,
          kind: "block",
          shape: "rect",
          width: 66,
          height: 34,
          mass: 7.5,
          restitution: 0.2,
          friction: 0.75,
          color: "#64748b",
        },
        {
          id: `WT-${this.balls.length}`,
          kind: "weight",
          shape: "circle",
          radius: 24,
          mass: 12.0,
          restitution: 0.12,
          friction: 0.7,
          color: "#1e293b",
        },
      ];
      const tpl = templates[this.spawnIndex % templates.length];
      this.spawnIndex += 1;
      return this.physics.initBody({
        ...tpl,
        isPlayer: false,
        x,
        y,
        vx: (Math.random() - 0.5) * 60,
        vy: 0,
      });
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

    _findBallAt(pos) {
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.shape === "rect") {
          const hw = b.halfW + 6;
          const hh = b.halfH + 6;
          if (Math.abs(pos.x - b.x) <= hw && Math.abs(pos.y - b.y) <= hh) {
            return b;
          }
        } else {
          if (Math.hypot(pos.x - b.x, pos.y - b.y) <= b.radius + 6) {
            return b;
          }
        }
      }
      return null;
    }

    onPointerDown(pos) {
      const hit = this._findBallAt(pos);
      if (hit) {
        this.moves += 1;
        this.selectedBall = hit;
        this.draggingBall = hit;
        this.dragOffset.x = hit.x - pos.x;
        this.dragOffset.y = hit.y - pos.y;
        this.lastDragPos.x = hit.x;
        this.lastDragPos.y = hit.y;
        this.dragVelocity.x = 0;
        this.dragVelocity.y = 0;
        hit.vx = 0;
        hit.vy = 0;
        return;
      }

      if (pos.y > this.groundY - 24) return;
      const clampedX = Math.max(this.wallWidth + 36, Math.min(this.worldWidth - this.wallWidth - 36, pos.x));
      const newObj = this._createSpawnedObject(clampedX, pos.y);
      this.balls.push(newObj);
      this.selectedBall = newObj;

      if (this.balls.length > 16) {
        const removeIdx = this.balls.findIndex((b) => !b.isPlayer);
        if (removeIdx !== -1) this.balls.splice(removeIdx, 1);
      }
    }

    onPointerMove(pos) {
      if (this.draggingBall) {
        const b = this.draggingBall;
        const hw = b.halfW || b.radius;
        const hh = b.halfH || b.radius;
        const nextX = Math.max(
          this.wallWidth + hw,
          Math.min(this.worldWidth - this.wallWidth - hw, pos.x + this.dragOffset.x)
        );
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

      this.hoveredBall = this._findBallAt(pos);
    }

    onPointerUp() {
      if (!this.draggingBall) return;
      const b = this.draggingBall;
      // Heavier objects are harder to throw fast (scaled by mass)
      const throwFactor = Math.min(1, 2.5 / Math.sqrt(b.mass));
      const maxSpeed = 850 * throwFactor;
      b.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.dragVelocity.x * throwFactor));
      b.vy = Math.max(-maxSpeed, Math.min(maxSpeed, this.dragVelocity.y * throwFactor));
      this.draggingBall = null;
      this.dragVelocity.x = 0;
      this.dragVelocity.y = 0;
    }

    update(dt, input) {
      super.update(dt);

      // Controlled force application via Arrow Keys or WASD on the selected object
      this.appliedForce.x = 0;
      this.appliedForce.y = 0;
      if (input && this.selectedBall && this.selectedBall !== this.draggingBall) {
        const pushStrength = 2600;
        if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) this.appliedForce.x -= pushStrength;
        if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD")) this.appliedForce.x += pushStrength;
        if (input.isKeyDown("ArrowUp") || input.isKeyDown("KeyW")) this.appliedForce.y -= pushStrength * 1.6;
        if (input.isKeyDown("ArrowDown") || input.isKeyDown("KeyS")) this.appliedForce.y += pushStrength;

        if (this.appliedForce.x !== 0 || this.appliedForce.y !== 0) {
          this.physics.applyForce(this.selectedBall, this.appliedForce.x, this.appliedForce.y);
        }
      }

      // Update celebration particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.vy += 260 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      // Validate object placement inside target zones
      let matchedCount = 0;
      for (let t = 0; t < this.targets.length; t++) {
        const target = this.targets[t];
        const wasMatched = target.matched;
        target.matched = false;
        target.wrongWarning = false;

        for (let i = 0; i < this.balls.length; i++) {
          const b = this.balls[i];
          if (b === this.draggingBall) continue;
          const insideX = b.x >= target.x && b.x <= target.x + target.width;
          const insideY = b.y + b.halfH >= target.y && b.y - b.halfH <= target.y + target.height + 6;
          if (insideX && insideY) {
            if (b.kind === target.expectedKind) {
              target.matched = true;
            } else {
              target.wrongWarning = true;
            }
          }
        }

        if (target.matched) {
          matchedCount += 1;
          target.pulse += dt * 4;
          if (!wasMatched) {
            if (ns.sound) ns.sound.match();
            this._spawnSuccessBurst(target.x + target.width / 2, target.y + 8);
          }
        } else {
          target.pulse = 0;
        }
      }
      this.hits = matchedCount;

      if (!this.completed && matchedCount === this.targets.length) {
        this.completed = true;
        this._spawnSuccessBurst(this.worldWidth / 2, 160);
        this._spawnSuccessBurst(this.worldWidth * 0.28, 220);
        this._spawnSuccessBurst(this.worldWidth * 0.72, 220);
        const placementScore = matchedCount * 200;
        const timeBonus = Math.max(0, Math.round(500 - this.elapsedTime * 5));
        const efficiencyBonus = Math.max(0, 300 - this.moves * 20);
        const score = placementScore + timeBonus + efficiencyBonus;
        if (this.onComplete) {
          this.onComplete({
            title: "Level 1 Complete!",
            message: `Placement: +${placementScore} • Time: +${timeBonus} • Efficiency (${this.moves} moves): +${efficiencyBonus}`,
            time: this.elapsedTime,
            matched: matchedCount,
            total: this.targets.length,
            score,
          });
        }
      }

      this.physics.step(
        this.balls,
        dt,
        {
          minX: this.wallWidth,
          maxX: this.worldWidth - this.wallWidth,
          groundY: this.groundY,
          platforms: this.platforms,
        },
        {
          skipBody: this.draggingBall,
        }
      );
    }

    render(ctx, renderer) {
      renderer.drawArena(this.groundY, this.wallWidth);

      // Draw elevated static platforms
      ctx.save();
      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        ctx.fillStyle = "#475569";
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(p.x, p.y, p.width, 5);
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.width, p.height);
      }
      ctx.restore();
      renderer.drawObjectZone(
        this.objectZone.x,
        this.objectZone.y,
        this.objectZone.width,
        this.objectZone.height,
        "BEGINNER SANDBOX  •  1) Click to Select   2) Drag to Move/Throw   3) WASD / Arrows to Push"
      );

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
        const labelText = t.matched ? `✓ ${t.label}` : t.wrongWarning ? `WRONG OBJECT` : t.label;
        ctx.fillText(labelText, t.x + t.width / 2, t.y + 15);
        ctx.restore();
      }

      ctx.save();
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        const isSelected = b === this.selectedBall;
        const isDragging = b === this.draggingBall;
        const isHovered = b === this.hoveredBall && !isDragging;

        // Smooth movement trail for fast-moving objects
        if (!isDragging && Math.hypot(b.vx, b.vy) > 95) {
          b.trail = b.trail || [];
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 8) b.trail.shift();
          for (let tr = 0; tr < b.trail.length; tr++) {
            const p = b.trail[tr];
            const alpha = ((tr + 1) / b.trail.length) * 0.25;
            ctx.beginPath();
            ctx.arc(p.x, p.y, (b.radius || b.halfW) * (0.35 + 0.45 * (tr / b.trail.length)), 0, Math.PI * 2);
            ctx.fillStyle = b.color;
            ctx.globalAlpha = alpha;
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else if (b.trail && b.trail.length > 0) {
          b.trail.length = 0;
        }

        // Selection / hover outline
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

        // Draw object shape & material styling
        if (b.shape === "rect") {
          ctx.fillStyle = b.color;
          ctx.strokeStyle = b.kind === "box" ? "#78350f" : "#334155";
          ctx.lineWidth = 2.5;
          ctx.fillRect(b.x - b.halfW, b.y - b.halfH, b.width, b.height);
          ctx.strokeRect(b.x - b.halfW, b.y - b.halfH, b.width, b.height);

          // Cross brace for wooden box
          if (b.kind === "box") {
            ctx.strokeStyle = "rgba(120, 53, 15, 0.5)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(b.x - b.halfW + 4, b.y - b.halfH + 4);
            ctx.lineTo(b.x + b.halfW - 4, b.y + b.halfH - 4);
            ctx.stroke();
          }

          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${b.mass}kg`, b.x, b.y + 4);
        } else {
          // Handle ring on top of weighted object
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

          ctx.beginPath();
          ctx.arc(b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
          ctx.fill();

          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(b.isPlayer ? "P" : `${b.mass}kg`, b.x, b.y + 4);
        }

        // Subtle velocity vector indicator (v) on the selected object
        if (isSelected && !isDragging && Math.hypot(b.vx, b.vy) > 15) {
          const vScale = 0.12;
          const vx = b.x + Math.max(-75, Math.min(75, b.vx * vScale));
          const vy = b.y + Math.max(-75, Math.min(75, b.vy * vScale));
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(vx, vy);
          ctx.strokeStyle = "rgba(2, 132, 199, 0.7)";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(vx, vy, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(2, 132, 199, 0.85)";
          ctx.fill();
        }

        // Controlled keyboard push force arrow (F)
        if (
          isSelected &&
          !isDragging &&
          (this.appliedForce.x !== 0 || this.appliedForce.y !== 0)
        ) {
          const fScale = 0.018;
          const fx = b.x + Math.max(-75, Math.min(75, this.appliedForce.x * fScale));
          const fy = b.y + Math.max(-75, Math.min(75, this.appliedForce.y * fScale));
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(fx, fy);
          ctx.strokeStyle = "#16a34a";
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = "#16a34a";
          ctx.fill();
        }

        // Drag velocity arrow indicator
        if (isDragging && Math.hypot(this.dragVelocity.x, this.dragVelocity.y) > 25) {
          const scale = 0.08;
          const ax = b.x + Math.max(-70, Math.min(70, this.dragVelocity.x * scale));
          const ay = b.y + Math.max(-70, Math.min(70, this.dragVelocity.y * scale));
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(ax, ay);
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ax, ay, 4, 0, Math.PI * 2);
          ctx.fillStyle = "#f59e0b";
          ctx.fill();
        }
      }
      ctx.restore();

      // Celebration particles on successful target match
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

      const sel = this.selectedBall;
      const momentum = sel ? Math.round(this.physics.getMomentum(sel).magnitude) : 0;
      const speed = sel ? Math.round(Math.hypot(sel.vx, sel.vy)) : 0;
      const accel = sel ? Math.round(Math.hypot(sel.ax || 0, sel.ay || 0)) : 0;
      const statusText = this.draggingBall
        ? `DRAGGING ${sel.id}  |  m=${sel.mass.toFixed(1)}kg  |  e=${sel.restitution}`
        : sel
        ? `${sel.id}  |  m=${sel.mass.toFixed(1)}kg  |  a=${accel}  |  v=${speed}  |  p=${momentum}`
        : "Click an object to select";

      renderer.drawLabel(
        `LEVEL 1  •  Challenges: ${this.hits} / ${this.targets.length}${
          this.hits === this.targets.length ? "  ★ LEVEL COMPLETE!" : ""
        }`,
        38,
        34,
        this.hits === this.targets.length ? "#15803d" : "#0f172a",
        "700 13px system-ui, sans-serif"
      );
      renderer.drawLabel(
        statusText,
        38,
        54,
        this.draggingBall ? "#b45309" : "#0369a1",
        "700 12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );

      // Compact Physics Concepts card (top-right inside canvas)
      ctx.save();
      const cardX = this.worldWidth - 266;
      const cardY = 14;
      const cardW = 232;
      const cardH = 88;
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.strokeRect(cardX, cardY, cardW, cardH);

      ctx.fillStyle = "#0f172a";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PHYSICS CONCEPTS", cardX + 10, cardY + 18);

      ctx.fillStyle = "#334155";
      ctx.font = "11px system-ui, sans-serif";
      ctx.fillText("• Gravity pulls objects downward", cardX + 10, cardY + 36);
      ctx.fillText("• Force (WASD) creates acceleration", cardX + 10, cardY + 51);
      ctx.fillText("• Friction slows sliding on surfaces", cardX + 10, cardY + 66);
      ctx.fillText("• Momentum = mass × velocity", cardX + 10, cardY + 81);
      ctx.restore();

      // Contextual hint guiding the player to the next unmatched target
      const wrongTarget = this.targets.find((t) => t.wrongWarning);
      const nextTarget = this.targets.find((t) => !t.matched);
      let hint = "";
      if (this.hits === this.targets.length) {
        hint = "Great job! All objects matched using gravity, force & momentum.";
      } else if (wrongTarget) {
        hint = `Hint: ${wrongTarget.label} needs a ${wrongTarget.expectedKind.toUpperCase()} — drag the wrong object out!`;
      } else if (this.draggingBall) {
        hint = `Hint: Release to drop or flick ${this.draggingBall.id} toward its matching zone.`;
      } else if (nextTarget) {
        hint = `Hint: Move a ${nextTarget.expectedKind.toUpperCase()} into the ${nextTarget.label} (drag or push with WASD).`;
      }
      if (hint) {
        renderer.drawLabel(
          hint,
          this.worldWidth / 2,
          this.worldHeight - 16,
          "#fef9c3",
          "600 12px system-ui, sans-serif",
          "center"
        );
      }

      // Level complete celebration card
      if (this.hits === this.targets.length) {
        const cw = 340;
        const ch = 84;
        const cx = (this.worldWidth - cw) / 2;
        const cy = 96;
        ctx.save();
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 3;
        ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeRect(cx, cy, cw, ch);
        ctx.fillStyle = "#15803d";
        ctx.font = "800 19px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★ Level 1 Complete!", this.worldWidth / 2, cy + 36);
        ctx.fillStyle = "#334155";
        ctx.font = "600 13px system-ui, sans-serif";
        ctx.fillText("All objects matched! Click '2 Ramp & Motion' to continue.", this.worldWidth / 2, cy + 62);
        ctx.restore();
      }
    }
  }

  ns.Level1 = Level1;
})(window.PhysicsPlayground);
