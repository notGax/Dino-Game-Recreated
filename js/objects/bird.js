(function(namespace) {
    // Smaller number = faster flapping
    var FLAP_INTERVAL_MS = 140;

    function Bird(options) {
        this.ctx = options.context;
        this.x = options.left || 0;          // world X
        this.bottom = options.bottom || 100; // world Y (bottom of bird)
        this.colour = options.colour || "#444";

        // random phase so birds don't flap in sync
        this.flapOffset = Math.random() * FLAP_INTERVAL_MS;

        // optional (not required for flapping)
        this.speedMultiplier = options.speedMultiplier || 1;
    }

    // kept for compatibility
    Bird.prototype.update = function(/*dt*/) {};

    // Fair, compact collider (body only; no wings/head/beak)
    // y = bottom; height extends upward
    Bird.prototype.colliders = function(offset) {
        var xw = this.x;
        var yb = this.bottom;
        return [{
            x: xw + 3,   // start a few px inside the front of the body
            y: yb - 3,   // tiny lift for forgiveness
            width: 15,
            height: 7
        }];
    };

    Bird.prototype.draw = function(ctx, offset) {
        var x = this.x - offset; // screen X
        var y = this.bottom;     // screen bottom Y

        // Time-based flapping (always animates)
        var now = (typeof performance !== "undefined" ? performance.now() : Date.now());
        var flap = Math.floor((now + this.flapOffset) / FLAP_INTERVAL_MS) % 2; // 0 or 1

        ctx.fillStyle = this.colour;

        // --- body (20x10), trailing edge at the back (right), front at left ---
        // Body spans [x, x+20]
        ctx.fillRect(x, y - 10, 20, 10);

        // --- head & beak on the LEFT (front) ---
        // Head sits just left of body front; beak further left
        ctx.fillRect(x - 6,  y - 14, 6, 4);  // head
        ctx.fillRect(x - 9,  y - 12, 3, 2);  // beak

        // --- wings (visual only) ---
        // Keep them relative to the body
        if (flap === 0) {
            // wings up
            ctx.fillRect(x + 4, y - 18, 10, 2);
        } else {
            // wings down
            ctx.fillRect(x + 4, y + 2, 10, 2);
        }
    };

    namespace.Bird = Bird;
})(window);
