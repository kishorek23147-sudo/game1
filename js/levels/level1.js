window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 1: Gravity & Bounce Lab
   * Features a player-controlled physics object, mouse selection,
   * drag-and-drop positioning, throw velocity on release, and clear
   * visual feedback when an object is hovered, selected, or dragged.
   */
  class Level1 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 1: Gravity & Bounce Lab";
      this.description = "Drag any ball to move & throw it, or click the Object Zone to spawn a new ball.";
      this.gravity = 980;
      this.wallWidth = 22;
      this.groundY = worldHeight - 58;
      this.objectZone = { x: 180, y: 78, width: 600, height: 140 };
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
    }

    init() {
      super.init();
      this.hits = 0;
      this.selectedBall = null;
      this.draggingBall = null;
      this.hoveredBall = null;

      this.targets = [
        { x: 110, y: this.groundY - 28, width: 140, height: 28, label: "TARGET A", hitTimer: 0 },
        { x: 410, y: this.groundY - 28, width: 140, height: 28, label: "TARGET B", hitTimer: 0 },
        { x: 710, y: this.groundY - 28, width: 140, height: 28, label: "TARGET C", hitTimer: 0 },
      ];

      this.balls = [
        {
          id: "PLAYER",
          isPlayer: true,
          x: 280,
          y: 160,
          vx: 0,
          vy: 0,
          radius: 26,
          restitution: 0.8,
          color: "#0ea5e9",
        },
        {
          id: "B1",
          isPlayer: false,
          x: 520,
          y: 115,
          vx: -30,
          vy: 0,
          radius: 20,
          restitution: 0.86,
          color: "#8b5cf6",
        },
        {
          id: "B2",
          isPlayer: false,
          x: 690,
          y: 140,
          vx: -50,
          vy: 0,
          radius: 18,
          restitution: 0.82,
          color: "#f97316",
        },
      ];
      // Default-select the player-controlled object
      this.selectedBall = this.balls[0];
    }

    _findBallAt(pos) {
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        const dist = Math.hypot(pos.x - b.x, pos.y - b.y);
        if (dist <= b.radius + 6) {
          return b;
        }
      }
      return null;
    }

    onPointerDown(pos) {
      const hit = this._findBallAt(pos);
      if (hit) {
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

      // Clicking empty space inside the arena spawns a new ball
      if (pos.y > this.groundY - 24) return;
      const clampedX = Math.max(this.wallWidth + 24, Math.min(this.worldWidth - this.wallWidth - 24, pos.x));
      const palette = ["#f97316", "#8b5cf6", "#ec4899", "#eab308", "#14b8a6"];
      const newBall = {
        id: `B${this.balls.length}`,
        isPlayer: false,
        x: clampedX,
        y: pos.y,
        vx: (Math.random() - 0.5) * 90,
        vy: 0,
        radius: 16 + Math.random() * 7,
        restitution: 0.74 + Math.random() * 0.16,
        color: palette[this.balls.length % palette.length],
      };
      this.balls.push(newBall);
      this.selectedBall = newBall;

      if (this.balls.length > 18) {
        // Keep the player ball when trimming old objects
        const removeIdx = this.balls.findIndex((b) => !b.isPlayer);
        if (removeIdx !== -1) this.balls.splice(removeIdx, 1);
      }
    }

    onPointerMove(pos) {
      if (this.draggingBall) {
        const b = this.draggingBall;
        const nextX = Math.max(
          this.wallWidth + b.radius,
          Math.min(this.worldWidth - this.wallWidth - b.radius, pos.x + this.dragOffset.x)
        );
        const nextY = Math.max(b.radius + 4, Math.min(this.groundY - b.radius, pos.y + this.dragOffset.y));

        // Smoothly track pointer velocity for natural throw on release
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
      // Apply clamped throw velocity on release
      const maxSpeed = 850;
      b.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.dragVelocity.x));
      b.vy = Math.max(-maxSpeed, Math.min(maxSpeed, this.dragVelocity.y));
      this.draggingBall = null;
      this.dragVelocity.x = 0;
      this.dragVelocity.y = 0;
    }

    update(dt) {
      super.update(dt);

      for (let i = 0; i < this.targets.length; i++) {
        if (this.targets[i].hitTimer > 0) {
          this.targets[i].hitTimer = Math.max(0, this.targets[i].hitTimer - dt);
        }
      }

      const minX = this.wallWidth;
      const maxX = this.worldWidth - this.wallWidth;

      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        // Skip gravity integration while the player is actively dragging this object
        if (b === this.draggingBall) continue;

        b.vy += this.gravity * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Ground bounce
        if (b.y + b.radius > this.groundY) {
          b.y = this.groundY - b.radius;
          b.vy = -b.vy * b.restitution;
          b.vx *= 0.985;
          if (Math.abs(b.vy) < 18) b.vy = 0;

          for (let t = 0; t < this.targets.length; t++) {
            const target = this.targets[t];
            if (b.x >= target.x && b.x <= target.x + target.width) {
              if (target.hitTimer <= 0) this.hits += 1;
              target.hitTimer = 0.85;
            }
          }
        }

        // Side walls
        if (b.x - b.radius < minX) {
          b.x = minX + b.radius;
          b.vx = Math.abs(b.vx) * 0.85;
        } else if (b.x + b.radius > maxX) {
          b.x = maxX - b.radius;
          b.vx = -Math.abs(b.vx) * 0.85;
        }
      }
    }

    render(ctx, renderer) {
      renderer.drawArena(this.groundY, this.wallWidth);
      renderer.drawObjectZone(
        this.objectZone.x,
        this.objectZone.y,
        this.objectZone.width,
        this.objectZone.height,
        "OBJECT ZONE  •  Drag any ball or click to spawn"
      );

      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        renderer.drawTargetArea(t.x, t.y, t.width, t.height, t.label, t.hitTimer > 0);
      }

      // Draw balls with selection, hover, and drag feedback
      ctx.save();
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        const isSelected = b === this.selectedBall;
        const isDragging = b === this.draggingBall;
        const isHovered = b === this.hoveredBall && !isDragging;

        // Soft shadow when dragging
        if (isDragging) {
          ctx.beginPath();
          ctx.arc(b.x, b.y + 6, b.radius + 4, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(15, 23, 42, 0.18)";
          ctx.fill();
        }

        // Hover / selection highlight ring
        if (isSelected || isHovered || isDragging) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius + (isDragging ? 9 : 6), 0, Math.PI * 2);
          ctx.strokeStyle = isDragging ? "#f59e0b" : isSelected ? "#0284c7" : "rgba(2, 132, 199, 0.5)";
          ctx.lineWidth = isDragging ? 3 : 2;
          if (isSelected && !isDragging) ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Ball body
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        // Glossy specular dot
        ctx.beginPath();
        ctx.arc(b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.fill();

        // Player star badge
        if (b.isPlayer) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("P", b.x, b.y + 4);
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

      const sel = this.selectedBall;
      const statusText = this.draggingBall
        ? `DRAGGING ${sel.id}  (${Math.round(sel.x)}, ${Math.round(this.groundY - sel.y)})`
        : sel
        ? `SELECTED: ${sel.id}  (${Math.round(sel.x)}, ${Math.round(this.groundY - sel.y)})`
        : "Click a ball to select";

      renderer.drawLabel(
        `LEVEL 1  •  Bodies: ${this.balls.length}  |  Target Hits: ${this.hits}`,
        38,
        34,
        "#0f172a",
        "700 13px system-ui, sans-serif"
      );
      renderer.drawLabel(
        statusText,
        38,
        54,
        this.draggingBall ? "#b45309" : "#0369a1",
        "700 12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );
    }
  }

  ns.Level1 = Level1;
})(window.PhysicsPlayground);
