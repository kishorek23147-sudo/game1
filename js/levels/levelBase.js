window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Base class for all playable levels in Physics Playground.
   * Subclasses override init, update, render, and input handlers.
   */
  class LevelBase {
    constructor(worldWidth, worldHeight) {
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
      this.title = "Untitled Level";
      this.description = "";
      this.elapsedTime = 0;
    }

    init() {
      this.elapsedTime = 0;
    }

    reset() {
      this.init();
    }

    /**
     * @param {number} dt - Delta time in seconds (clamped by Game loop)
     */
    update(dt) {
      this.elapsedTime += dt;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {Renderer} renderer
     */
    render(ctx, renderer) {
      renderer.drawLabel(this.title, 24, 38, "#f8fafc", "bold 18px system-ui, sans-serif");
    }

    onPointerDown(/* pos */) {}
    onPointerMove(/* pos */) {}
    onPointerUp(/* pos */) {}
    onKeyDown(/* evt */) {}

    getInfo() {
      return {
        title: this.title,
        description: this.description,
      };
    }
  }

  ns.LevelBase = LevelBase;
})(window.PhysicsPlayground);
