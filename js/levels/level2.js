window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 2: Inclined Plane & Motion
   * Starter architecture prepared for friction, ramp angle, and block sliding mechanics.
   */
  class Level2 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 2: Inclined Plane & Motion";
      this.description = "Scaffold ready for ramp angles, friction, and force vectors. Click to relaunch the block.";
      this.rampStart = { x: 140, y: 150 };
      this.rampEnd = { x: 760, y: worldHeight - 64 };
      this.blockSize = 44;
      this.gravity = 520;
      this.progress = 0; // 0 to 1 along the ramp
      this.speed = 0;
    }

    init() {
      super.init();
      this.progress = 0;
      this.speed = 0;
    }

    onPointerDown() {
      this.progress = 0;
      this.speed = 0;
    }

    update(dt) {
      super.update(dt);

      const dx = this.rampEnd.x - this.rampStart.x;
      const dy = this.rampEnd.y - this.rampStart.y;
      const length = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      // Component of gravity parallel to the ramp: a = g * sin(theta)
      const accel = this.gravity * Math.sin(angle);
      if (this.progress < 1) {
        this.speed += accel * dt;
        this.progress += (this.speed * dt) / length;
        if (this.progress >= 1) {
          this.progress = 1;
          this.speed = 0;
        }
      }
    }

    render(ctx, renderer) {
      const dx = this.rampEnd.x - this.rampStart.x;
      const dy = this.rampEnd.y - this.rampStart.y;
      const angle = Math.atan2(dy, dx);

      ctx.save();
      // Floor
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, this.rampEnd.y, this.worldWidth, this.worldHeight - this.rampEnd.y);

      // Inclined plane triangle
      ctx.beginPath();
      ctx.moveTo(this.rampStart.x, this.rampStart.y);
      ctx.lineTo(this.rampEnd.x, this.rampEnd.y);
      ctx.lineTo(this.rampStart.x, this.rampEnd.y);
      ctx.closePath();
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Sliding block positioned along the ramp
      const bx = this.rampStart.x + dx * this.progress;
      const by = this.rampStart.y + dy * this.progress;

      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2;
      ctx.fillRect(-this.blockSize / 2, -this.blockSize, this.blockSize, this.blockSize);
      ctx.strokeRect(-this.blockSize / 2, -this.blockSize, this.blockSize, this.blockSize);
      ctx.restore();

      const degrees = Math.round((angle * 180) / Math.PI);
      renderer.drawLabel("LEVEL 2  •  INCLINED PLANE", 24, 34, "#e2e8f0", "600 13px system-ui, sans-serif");
      renderer.drawLabel(
        `Angle: ${degrees}°   |   Speed: ${Math.round(this.speed)} px/s`,
        24,
        56,
        "#94a3b8",
        "12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );
      renderer.drawLabel(
        "Click canvas to relaunch block",
        this.worldWidth - 24,
        34,
        "#64748b",
        "12px system-ui, sans-serif",
        "right"
      );
    }
  }

  ns.Level2 = Level2;
})(window.PhysicsPlayground);
