window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Renderer manages the HTML5 Canvas, responsive aspect-ratio sizing,
   * devicePixelRatio scaling, and shared colorful 2D environment helpers.
   */
  class Renderer {
    constructor(canvas, container, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.container = container;
      this.ctx = canvas.getContext("2d");
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;
      this.showGrid = true;

      this.resize();
    }

    resize() {
      const bounds = this.container.getBoundingClientRect();
      const availW = Math.max(200, bounds.width);
      const availH = Math.max(150, bounds.height);

      const targetAspect = this.logicalWidth / this.logicalHeight;
      const containerAspect = availW / availH;

      let cssW;
      let cssH;
      if (containerAspect > targetAspect) {
        cssH = availH;
        cssW = cssH * targetAspect;
      } else {
        cssW = availW;
        cssH = cssW / targetAspect;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.style.width = `${Math.floor(cssW)}px`;
      this.canvas.style.height = `${Math.floor(cssH)}px`;
      this.canvas.width = Math.round(this.logicalWidth * dpr);
      this.canvas.height = Math.round(this.logicalHeight * dpr);

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /**
     * Clean, bright 2D sky background with subtle clouds and distant hills.
     */
    clear() {
      const ctx = this.ctx;
      const w = this.logicalWidth;
      const h = this.logicalHeight;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#7dd3fc");
      sky.addColorStop(0.55, "#e0f2fe");
      sky.addColorStop(1, "#f0fdf4");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft distant clouds
      ctx.save();
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      this._drawCloud(ctx, 150, 76, 1.0);
      this._drawCloud(ctx, 480, 62, 0.85);
      this._drawCloud(ctx, 780, 90, 1.1);

      // Gentle distant rolling hills for depth
      ctx.fillStyle = "rgba(134, 239, 172, 0.35)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.quadraticCurveTo(w * 0.2, h - 170, w * 0.45, h - 110);
      ctx.quadraticCurveTo(w * 0.72, h - 55, w, h - 150);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawCloud(ctx, x, y, scale) {
      ctx.beginPath();
      ctx.arc(x, y, 22 * scale, 0, Math.PI * 2);
      ctx.arc(x + 22 * scale, y - 10 * scale, 26 * scale, 0, Math.PI * 2);
      ctx.arc(x + 48 * scale, y, 20 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    drawGrid(spacing = 40) {
      if (!this.showGrid) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = "rgba(14, 116, 144, 0.09)";
      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let x = spacing; x < this.logicalWidth; x += spacing) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.logicalHeight);
      }
      for (let y = spacing; y < this.logicalHeight; y += spacing) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.logicalWidth, y + 0.5);
      }
      ctx.stroke();

      ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      for (let x = spacing * 2; x < this.logicalWidth; x += spacing * 2) {
        ctx.fillText(`${x}`, x + 3, this.logicalHeight - 6);
      }
      for (let y = spacing * 2; y < this.logicalHeight; y += spacing * 2) {
        ctx.fillText(`${this.logicalHeight - y}`, 28, y - 3);
      }
      ctx.restore();
    }

    /**
     * Draws framed structural side walls and a layered grass/earth ground platform.
     */
    drawArena(groundY, wallWidth = 22) {
      const ctx = this.ctx;
      const w = this.logicalWidth;
      const h = this.logicalHeight;

      ctx.save();
      // Left & right walls
      const wallGrad = ctx.createLinearGradient(0, 0, wallWidth, 0);
      wallGrad.addColorStop(0, "#334155");
      wallGrad.addColorStop(1, "#64748b");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, wallWidth, groundY);
      ctx.fillRect(w - wallWidth, 0, wallWidth, groundY);

      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wallWidth, 0);
      ctx.lineTo(wallWidth, groundY);
      ctx.moveTo(w - wallWidth, 0);
      ctx.lineTo(w - wallWidth, groundY);
      ctx.stroke();

      // Earth base
      const earthGrad = ctx.createLinearGradient(0, groundY, 0, h);
      earthGrad.addColorStop(0, "#92400e");
      earthGrad.addColorStop(1, "#78350f");
      ctx.fillStyle = earthGrad;
      ctx.fillRect(0, groundY, w, h - groundY);

      // Grass turf strip
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(0, groundY, w, 14);
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(0, groundY + 10, w, 4);

      ctx.strokeStyle = "#15803d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();
      ctx.restore();
    }

    /**
     * Draws a dashed Object Zone where learners can drop or launch physics bodies.
     */
    drawObjectZone(x, y, width, height, label = "OBJECT ZONE") {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "rgba(14, 165, 233, 0.12)";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      this._roundRect(ctx, x, y, width, height, 12);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#0369a1";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, x + width / 2, y + 18);
      ctx.restore();
    }

    /**
     * Draws a bright Target Area pad with hit highlight.
     */
    drawTargetArea(x, y, width, height, label = "TARGET", hit = false) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = hit ? "rgba(34, 197, 94, 0.38)" : "rgba(34, 197, 94, 0.2)";
      ctx.strokeStyle = hit ? "#15803d" : "#16a34a";
      ctx.lineWidth = hit ? 3 : 2;
      this._roundRect(ctx, x, y, width, height, 8);
      ctx.fill();
      ctx.stroke();

      // Target stripes
      ctx.fillStyle = hit ? "#15803d" : "#16a34a";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(hit ? "★ HIT!" : label, x + width / 2, y + height / 2 + 4);
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    drawLabel(text, x, y, color = "#0f172a", font = "14px system-ui, sans-serif", align = "left") {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
      ctx.restore();
    }
  }

  ns.Renderer = Renderer;
})(window.PhysicsPlayground);
