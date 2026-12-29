window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 1: Gravity & Bounce Lab
   * Colorful single-screen arena with side walls, ground platform,
   * Object Zone for spawning balls, and Target Areas that react on impact.
   */
  class Level1 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 1: Gravity & Bounce Lab";
      this.description = "Click inside the Object Zone to drop colorful balls and hit the Target Areas.";
      this.gravity = 980;
      this.wallWidth = 22;
      this.groundY = worldHeight - 58;
      this.objectZone = { x: 180, y: 78, width: 600, height: 140 };
      this.targets = [];
      this.balls = [];
      this.hits = 0;
    }

    init() {
      super.init();
      this.hits = 0;
      this.targets = [
        { x: 110, y: this.groundY - 28, width: 140, height: 28, label: "TARGET A", hitTimer: 0 },
        { x: 410, y: this.groundY - 28, width: 140, height: 28, label: "TARGET B", hitTimer: 0 },
        { x: 710, y: this.groundY - 28, width: 140, height: 28, label: "TARGET C", hitTimer: 0 },
      ];
      this.balls = [
        { x: 260, y: 120, vx: 60, vy: 0, radius: 22, restitution: 0.78, color: "#f97316" },
        { x: 480, y: 95, vx: -40, vy: 0, radius: 18, restitution: 0.88, color: "#8b5cf6" },
        { x: 700, y: 130, vx: -70, vy: 0, radius: 20, restitution: 0.82, color: "#ec4899" },
      ];
    }

    onPointerDown(pos) {
      const z = this.objectZone;
      const inZone =
        pos.x >= z.x && pos.x <= z.x + z.width && pos.y >= z.y && pos.y <= z.y + z.height;
      // Allow clicking anywhere above the ground, clamped inside walls
      if (pos.y > this.groundY - 24) return;
      const clampedX = Math.max(this.wallWidth + 24, Math.min(this.worldWidth - this.wallWidth - 24, pos.x));
      const palette = ["#f97316", "#8b5cf6", "#ec4899", "#0ea5e9", "#eab308", "#14b8a6"];
      this.balls.push({
        x: clampedX,
        y: pos.y,
        vx: (Math.random() - 0.5) * (inZone ? 140 : 80),
        vy: 0,
        radius: 15 + Math.random() * 9,
        restitution: 0.72 + Math.random() * 0.18,
        color: palette[this.balls.length % palette.length],
      });

      if (this.balls.length > 20) {
        this.balls.shift();
      }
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
        b.vy += this.gravity * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Ground bounce
        if (b.y + b.radius > this.groundY) {
          b.y = this.groundY - b.radius;
          b.vy = -b.vy * b.restitution;
          b.vx *= 0.985;
          if (Math.abs(b.vy) < 18) b.vy = 0;

          // Check target hits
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
        "OBJECT ZONE  •  Click here to drop balls"
      );

      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        renderer.drawTargetArea(t.x, t.y, t.width, t.height, t.label, t.hitTimer > 0);
      }

      // Draw balls with crisp outline & highlight
      ctx.save();
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        // Glossy specular dot
        ctx.beginPath();
        ctx.arc(b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.fill();
      }
      ctx.restore();

      renderer.drawLabel(
        `LEVEL 1  •  Bodies: ${this.balls.length}  |  Target Hits: ${this.hits}`,
        38,
        34,
        "#0f172a",
        "700 13px system-ui, sans-serif"
      );
      renderer.drawLabel(
        "g = 9.8 m/s² (scaled)",
        38,
        54,
        "#334155",
        "12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );
    }
  }

  ns.Level1 = Level1;
})(window.PhysicsPlayground);
