window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 1: Gravity & Bounce Lab
   * Starter architecture demonstrating vertical gravity, floor collision,
   * and pointer-based object spawning inside the game loop.
   */
  class Level1 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 1: Gravity & Bounce Lab";
      this.description = "Click anywhere in the canvas to drop a ball and observe gravitational acceleration.";
      this.gravity = 980; // px/s²
      this.groundY = worldHeight - 64;
      this.balls = [];
    }

    init() {
      super.init();
      this.balls = [
        {
          x: this.worldWidth * 0.35,
          y: 120,
          vx: 0,
          vy: 0,
          radius: 22,
          restitution: 0.78,
          color: "#38bdf8",
        },
        {
          x: this.worldWidth * 0.62,
          y: 80,
          vx: 0,
          vy: 0,
          radius: 16,
          restitution: 0.9,
          color: "#a78bfa",
        },
      ];
    }

    onPointerDown(pos) {
      if (pos.y > this.groundY - 20) return;
      const palette = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185"];
      const color = palette[this.balls.length % palette.length];
      this.balls.push({
        x: pos.x,
        y: pos.y,
        vx: (Math.random() - 0.5) * 80,
        vy: 0,
        radius: 14 + Math.random() * 10,
        restitution: 0.72 + Math.random() * 0.2,
        color,
      });

      // Keep the scene clean by capping active balls
      if (this.balls.length > 20) {
        this.balls.shift();
      }
    }

    update(dt) {
      super.update(dt);

      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        b.vy += this.gravity * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Floor bounce
        if (b.y + b.radius > this.groundY) {
          b.y = this.groundY - b.radius;
          b.vy = -b.vy * b.restitution;
          b.vx *= 0.985;
          if (Math.abs(b.vy) < 18) {
            b.vy = 0;
          }
        }

        // Left / right walls
        if (b.x - b.radius < 0) {
          b.x = b.radius;
          b.vx = Math.abs(b.vx) * 0.85;
        } else if (b.x + b.radius > this.worldWidth) {
          b.x = this.worldWidth - b.radius;
          b.vx = -Math.abs(b.vx) * 0.85;
        }
      }
    }

    render(ctx, renderer) {
      // Ground surface
      ctx.save();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, this.groundY, this.worldWidth, this.worldHeight - this.groundY);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, this.groundY);
      ctx.lineTo(this.worldWidth, this.groundY);
      ctx.stroke();

      // Draw balls with subtle glow
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.stroke();
      }
      ctx.restore();

      renderer.drawLabel("LEVEL 1  •  GRAVITY LAB", 24, 34, "#e2e8f0", "600 13px system-ui, sans-serif");
      renderer.drawLabel(
        `g = 9.8 m/s² (scaled)   |   Bodies: ${this.balls.length}`,
        24,
        56,
        "#94a3b8",
        "12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );
      renderer.drawLabel(
        "Ground Surface (y = 0)",
        this.worldWidth - 24,
        this.groundY + 26,
        "#64748b",
        "12px system-ui, sans-serif",
        "right"
      );
    }
  }

  ns.Level1 = Level1;
})(window.PhysicsPlayground);
