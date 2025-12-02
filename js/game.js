(function (namespace) {
    const DEFAULT_COLOUR = "#444";
    const OFFSET_SPEED = 0.4;
    const MAX_TIME_TICK = 1000 / 60;
    const SCREEN_BUFFER = 50;
    const GROUND_BUFFER = 10;
    const MIN_OBSTACLE_DISTANCE = 500;
    const MAX_OBSTACLE_DISTANCE = 900;

    const KEY_SPACE = 32, KEY_UP = 38, KEY_W = 87;
    const KEY_DOWN = 40, KEY_S = 83, KEY_SHIFT = 16;
    let spacePressed = false, downPressed = false;

    document.addEventListener("keydown", e => {
        if ([KEY_SPACE, KEY_UP, KEY_W].includes(e.keyCode)) spacePressed = true;
        if ([KEY_DOWN, KEY_S, KEY_SHIFT].includes(e.keyCode)) downPressed = true;
    });
    document.addEventListener("keyup", e => {
        if ([KEY_SPACE, KEY_UP, KEY_W].includes(e.keyCode)) spacePressed = false;
        if ([KEY_DOWN, KEY_S, KEY_SHIFT].includes(e.keyCode)) downPressed = false;
    });

    function Game(options) {
        this.canvas = options.el;
        this.context = this.canvas.getContext("2d");
        this.obstacles = [];      // unified: cacti + birds
        this.nextObstacle = 0;
        this.offset = 0;
        this.lastTick = null;
        this.running = false;
        this.finished = false;
        this.accumulator = 0;
        this.fixedDt = 1000 / 60;
        this.spaceWasDown = false;
        this.jumpQueued = false;
        this.speedMultiplier = 1;
        this.scoreCounter = 0;

        this.initObjects();
        this.draw();
        requestAnimationFrame(this.step.bind(this));
    }

    Game.prototype.initObjects = function () {
        this.player = new Dinosaur({
            context: this.context,
            left: 10,
            bottom: this.canvas.height - GROUND_BUFFER,
            colour: DEFAULT_COLOUR,
        });

        this.background = new Background({
            context: this.context,
            width: this.canvas.width,
            height: this.canvas.height,
            colour: DEFAULT_COLOUR,
        });

        this.score = new ScoreBoard({
            context: this.context,
            left: this.canvas.width - 10,
            bottom: 26,
            colour: DEFAULT_COLOUR,
        });
    };

    Game.prototype.reset = function () {
        this.obstacles = [];
        this.nextObstacle = 0;
        this.offset = 0;
        this.lastTick = null;
        this.running = false;
        this.finished = false;
        this.jumpQueued = false;
        this.speedMultiplier = 1;
        this.scoreCounter = 0;
        this.initObjects();
        this.player.wideEyed = false;
        this.draw();
    };

    // === Unified Obstacle Spawner ===
    Game.prototype.updateObstacles = function () {
        while (this.offset > this.nextObstacle) {
            // Bird spawn probability increases with score, capped at 40%
            let birdChance = Math.min(Math.max((this.scoreCounter - 400) / 2000, 0), 0.4);
            const spawnBird = Math.random() < birdChance;

            const spawnX = this.canvas.width + this.offset + SCREEN_BUFFER;

            if (spawnBird && typeof Bird !== "undefined") {
                // Height tiers relative to the dino's ground baseline
                // low: face-height while standing (must duck), mid/high: safe overhead
                const base = this.player.baseBottom;

                let heights = [
                    base - 72, // high
                    base - 52  // mid
                ];

                // unlock true "low" birds as speed rises (still above duck)
                if (this.speedMultiplier > 1.2) heights.push(base - 36); // low (face level)

                const y = heights[Math.floor(Math.random() * heights.length)];

                const bird = new Bird({
                    context: this.context,
                    left: spawnX,
                    bottom: y,
                    colour: DEFAULT_COLOUR,
                    speedMultiplier: this.speedMultiplier
                });

                this.obstacles.push(bird);

            } else {
                const count = Math.floor(rand(1, 3.9));
                const scale = rand(0.9, 1.3);
                for (let i = 0; i < count; i++) {
                    this.obstacles.push(new Cactus({
                        left: spawnX + i * 20 * scale,
                        bottom: this.canvas.height - GROUND_BUFFER,
                        scale,
                        leftSize: rand(0.6, 1.2),
                        rightSize: rand(0.6, 1.2),
                        centerSize: rand(0.6, 1.2),
                        colour: DEFAULT_COLOUR
                    }));
                }
            }

            // spacing scales mildly with speed (denser later)
            const baseMin = MIN_OBSTACLE_DISTANCE / (0.9 + this.speedMultiplier * 0.2);
            const baseMax = MAX_OBSTACLE_DISTANCE / (0.9 + this.speedMultiplier * 0.2);
            this.nextObstacle = this.offset + rand(baseMin, baseMax);
        }
    };

    Game.prototype.removeOldObjects = function () {
        this.obstacles = this.obstacles.filter(o => o.x > this.offset - SCREEN_BUFFER);
    };

    Game.prototype.draw = function () {
        this.clear();
        this.background.draw(this.context, this.offset);
        this.obstacles.forEach(o => o.draw(this.context, this.offset));
        this.player.draw(this.context, this.offset);
        this.score.draw(this.context, this.offset);
    };

    Game.prototype.checkCollisions = function () {
        for (const o of this.obstacles) {
            if (this.player.collidesWith(o, this.offset)) {
                this.running = false;
                this.finished = true;
                this.player.wideEyed = true;
                return;
            }
        }
    };

    Game.prototype.clear = function () {
        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    };

    Game.prototype.step = function (timestamp) {
        const freshSpacePress = spacePressed && !this.spaceWasDown;
        if (freshSpacePress) this.jumpQueued = true;

        if (this.running && this.lastTick !== null) {
            const frameDelta = Math.min(timestamp - this.lastTick, MAX_TIME_TICK * 3);
            this.accumulator += frameDelta;

            while (this.accumulator >= this.fixedDt) {
                // slow, smooth speed ramp
                const progress = Math.min(this.scoreCounter / 4000, 1);
                const eased = Math.pow(progress, 0.7);
                this.speedMultiplier = 1 + eased * 0.8;

                this.offset += this.fixedDt * OFFSET_SPEED * this.speedMultiplier;
                this.scoreCounter++;

                this.removeOldObjects();
                this.updateObstacles();

                // advance obstacle animations (e.g., bird flapping if needed)
                for (let i = 0; i < this.obstacles.length; i++) {
                    if (this.obstacles[i].update) {
                        this.obstacles[i].update(this.fixedDt);
                    }
                }

                if (this.jumpQueued && !this.player.isJumping(this.offset)) {
                    this.player.startJump(this.offset);
                    this.jumpQueued = false;
                }

                if (this.player.setJumpHeld) this.player.setJumpHeld(spacePressed);
                if (this.player.setDuckHeld) this.player.setDuckHeld(downPressed);

                if (this.player.update) this.player.update(this.fixedDt);
                this.checkCollisions();
                this.accumulator -= this.fixedDt;
            }

            this.draw();
        } else if (freshSpacePress) {
            if (this.finished) this.reset();
            this.running = true;
        }

        this.lastTick = timestamp;
        this.spaceWasDown = spacePressed;
        requestAnimationFrame(this.step.bind(this));
    };

    namespace.Game = Game;
})(window);
