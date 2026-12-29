window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Level 2: Inclined Plane & Motion
   * Colorful single-screen ramp arena with Object Zone, ground platform,
   * side walls, and a Target Area at the bottom of the slope.
   */
  class Level2 extends ns.LevelBase {
    constructor(worldWidth, worldHeight) {
      super(worldWidth, worldHeight);
      this.title = "Level 2: Inclined Plane & Motion";
      this.description = "Observe acceleration down the ramp. Click anywhere to relaunch the block toward the target.";
      this.wallWidth = 22;
      this.groundY = worldHeight - 58;
      this.rampStart = { x: 110, y: 155 };
      this.rampEnd = { x: 700, y: worldHeight - 58 };
      this.blockSize = 44;
      this.gravity = 540;
      this.progress = 0;
      this.speed = 0;
      this.reachedTarget = false;
    }

    init() {
      super.init();
      this.progress = 0;
      this.speed = 0;
      this.reachedTarget = false;
    }

    onPointerDown() {
      this.init();
    }

    update(dt) {
      super.update(dt);

      const dx = this.rampEnd.x - this.rampStart.x;
      const dy = this.rampEnd.y - this.rampStart.y;
      const length = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      const accel = this.gravity * Math.sin(angle);
      if (this.progress < 1) {
        this.speed += accel * dt;
        this.progress += (this.speed * dt) / length;
        if (this.progress >= 1) {
          this.progress = 1;
          this.speed = 0;
          this.reachedTarget = true;
        }
      }
    }

    render(ctx, renderer) {
      renderer.drawArena(this.groundY, this.wallWidth);

      // Object Zone at top of ramp
      renderer.drawObjectZone(60, 74, 150, 96, "LAUNCH ZONE");

      // Target Area at bottom of ramp
      renderer.drawTargetArea(
        this.rampEnd.x + 12,
        this.groundY - 32,
        180,
        32,
        "GOAL AREA",
        this.reachedTarget
      );

      const dx = this.rampEnd.x - this.rampStart.x;
      const dy = this.rampEnd.y - this.rampStart.y;
      const angle = Math.atan2(dy, dx);

      ctx.save();
      // Inclined plane body
      const rampGrad = ctx.createLinearGradient(0, this.rampStart.y, 0, this.rampEnd.y);
      rampGrad.addColorStop(0, "#fbbf24");
      rampGrad.addColorStop(1, "#d97706");
      ctx.beginPath();
      ctx.moveTo(this.rampStart.x, this.rampStart.y);
      ctx.lineTo(this.rampEnd.x, this.rampEnd.y);
      ctx.lineTo(this.rampStart.x, this.rampEnd.y);
      ctx.closePath();
      ctx.fillStyle = rampGrad;
      ctx.fill();
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Sliding block
      const bx = this.rampStart.x + dx * this.progress;
      const by = this.rampStart.y + dy * this.progress;

      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.fillStyle = "#3b82f6";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.fillRect(-this.blockSize / 2, -this.blockSize, this.blockSize, this.blockSize);
      ctx.strokeRect(-this.blockSize / 2, -this.blockSize, this.blockSize, this.blockSize);
      ctx.restore();

      const degrees = Math.round((angle * 180) / Math.PI);
      renderer.drawLabel(
        `LEVEL 2  •  Angle: ${degrees}°  |  Speed: ${Math.round(this.speed)} px/s`,
        38,
        34,
        "#0f172a",
        "700 13px system-ui, sans-serif"
      );
      renderer.drawLabel(
        "Click canvas to relaunch block",
        38,
        54,
        "#334155",
        "12px ui-monospace, SFMono-Regular, Menlo, monospace"
      );
    }
  }

  ns.Level2 = Level2;
})(window.PhysicsPlayground);
