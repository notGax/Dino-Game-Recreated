(function(namespace) {
    var GRAVITY = -0.0035;
    var CUT_MULT = 2.4;
    var JUMP_SPEED = 0.96;
    var STEP_SPEED = 0.02;

    function Dinosaur(options) {
        this.ctx = options.context;
        this.x = options.left || 10;
        this.baseBottom = options.bottom || 100;
        this.colour = options.colour || "#444";

        this.width = 58;
        this.height = 54;

        this.yOffset = 0;
        this.vy = 0;
        this.onGround = true;
        this.jumpHeld = false;
        this.isDucking = false;

        this.wideEyed = false;
    }

    // --- controls
    Dinosaur.prototype.setJumpHeld = function(held) { this.jumpHeld = !!held; };
    Dinosaur.prototype.setDuckHeld = function(held) { this.isDucking = !!held && this.onGround; };
    Dinosaur.prototype.startJump = function() {
        if (this.onGround) {
            this.onGround = false;
            this.isDucking = false;
            this.vy = JUMP_SPEED;
        }
    };
    Dinosaur.prototype.isJumping = function() { return !this.onGround; };

    // --- physics
    Dinosaur.prototype.update = function(dt) {
        if (!this.onGround) {
            var g = (!this.jumpHeld && this.vy > 0) ? GRAVITY * CUT_MULT : GRAVITY;
            this.vy += g * dt;
            this.yOffset += this.vy * dt;
            if (this.yOffset <= 0) {
                this.yOffset = 0; this.vy = 0; this.onGround = true;
            }
        } else if (this.isDucking) {
            this.vy = 0; this.yOffset = 0;
        }
    };

    // small inset so “barely touching pixels” don’t kill you
    function inset(box, px) {
        return {
            x: box.x + px,
            y: box.y - px,       // y is bottom; move bottom up by px
            width: Math.max(0, box.width - px*2),
            height: Math.max(0, box.height - px*2)
        };
    }

    // --- colliders (y = bottom; height extends upward)
    Dinosaur.prototype.colliders = function(offset) {
        var bottom = this.baseBottom - this.yOffset;

        if (this.isDucking) {
            // low, wide crouch
            return [ inset({ x: this.x + offset + 6, y: bottom - 16, width: 46, height: 14 }, 1) ];
        }

        var list = [
            // torso/hips
            { x: this.x + offset + 8,  y: bottom - 28, width: 28, height: 22 },
            // legs
            { x: this.x + offset + 12, y: bottom - 10, width: 20, height: 10 },
            // HEAD (slightly smaller than before)
            { x: this.x + offset + 30, y: bottom - 54, width: 20, height: 20 },
            // small snout tip
            { x: this.x + offset + 52, y: bottom - 44, width: 4,  height: 10 }
        ];
        // apply 1px grace inset to every box
        for (var i = 0; i < list.length; i++) list[i] = inset(list[i], 1);
        return list;
    };

    // --- anim helpers
    Dinosaur.prototype.hasBackLegUp = function(offset) {
        return offset > 0 && Math.floor(offset * STEP_SPEED) % 2 === 0;
    };
    Dinosaur.prototype.hasFrontLegUp = function(offset) {
        return offset > 0 && Math.floor(offset * STEP_SPEED) % 2 === 1;
    };

    // --- rendering (unchanged)
    Dinosaur.prototype.draw = function(context, offset) {
        var x = this.x, bottom = this.baseBottom - this.yOffset;
        context.fillStyle = this.colour;

        if (this.isDucking) {
            var bodyY = bottom - 22;
            context.fillRect(x, bodyY, 48, 14);
            context.fillRect(x + 42, bodyY - 8, 10, 8);
            context.fillRect(x + 10, bottom - 4, 6, 4);
            context.fillRect(x + 28, bottom - 4, 6, 4);
            return;
        }

        context.fillRect(x, bottom - 36, 2, 16);
        context.fillRect(x + 2, bottom - 32, 2, 16);
        context.fillRect(x + 4, bottom - 30, 2, 16);
        context.fillRect(x + 6, bottom - 28, 2, 16);
        context.fillRect(x + 8, bottom - 28, 2, 18);
        context.fillRect(x + 10, bottom - 30, 2, 22);
        context.fillRect(x + 12, bottom - 32, 4, 26);
        context.fillRect(x + 16, bottom - 34, 4, 26);
        context.fillRect(x + 20, bottom - 36, 4, 30);
        context.fillRect(x + 24, bottom - 38, 2, 30);
        context.fillRect(x + 26, bottom - 38, 2, 28);
        context.fillRect(x + 28, bottom - 52, 2, 40);

        if (this.wideEyed) {
            context.fillRect(x + 30, bottom - 54, 6, 2);
            context.fillRect(x + 32, bottom - 50, 2, 2);
            context.fillRect(x + 30, bottom - 46, 2, 32);
            context.fillRect(x + 32, bottom - 46, 2, 30);
            context.fillRect(x + 34, bottom - 46, 2, 28);
        } else {
            context.fillRect(x + 30, bottom - 54, 2, 40);
            context.fillRect(x + 32, bottom - 54, 2, 4);
            context.fillRect(x + 32, bottom - 48, 2, 32);
            context.fillRect(x + 34, bottom - 54, 2, 36);
        }

        context.fillRect(x + 36, bottom - 54, 2, 34);
        context.fillRect(x + 38, bottom - 54, 2, 20);
        context.fillRect(x + 40, bottom - 54, 12, 16);
        context.fillRect(x + 52, bottom - 52, 2, 14);

        if (this.wideEyed) {
            context.fillRect(x + 38, bottom - 34, 8, 2);
        } else {
            context.fillRect(x + 40, bottom - 36, 8, 2);
        }

        context.fillRect(x + 36, bottom - 26, 4, 2);
        context.fillRect(x + 40, bottom - 26, 2, 4);

        var legY = bottom;
        if (this.hasBackLegUp(offset)) legY -= 4;
        context.fillRect(x + 12, legY, 4, 2);
        context.fillRect(x + 12, legY - 6, 2, 8);
        context.fillRect(x + 14, legY - 6, 2, 3);
        context.fillRect(x + 16, legY - 8, 2, 3);

        legY = bottom;
        if (this.hasFrontLegUp(offset)) legY -= 6;
        context.fillRect(x + 22, legY, 4, 2);
        context.fillRect(x + 22, legY - 6, 2, 8);
    };

    // debug helper (optional)
    Dinosaur.prototype.drawColliders = function(ctx, offset) {
        var cs = this.colliders(offset);
        ctx.save();
        ctx.strokeStyle = "rgba(255,0,0,0.45)";
        for (var i = 0; i < cs.length; i++) {
            // convert (bottom/height) to canvas rect (x, top, w, h)
            ctx.strokeRect(cs[i].x - offset, (cs[i].y - cs[i].height), cs[i].width, cs[i].height);
        }
        ctx.restore();
    };

    Dinosaur.prototype.collidesWith = function(obj, worldOffset) {
        var aList = this.colliders(worldOffset);
        var bList = obj.colliders ? obj.colliders(worldOffset)
                                  : (obj.getAABB ? [obj.getAABB(worldOffset)] : []);
        if (!bList) return false;
        for (var i = 0; i < aList.length; i++) {
            var a = aList[i];
            var aLeft = a.x, aRight = a.x + a.width, aTop = a.y - a.height, aBot = a.y;
            for (var j = 0; j < bList.length; j++) {
                var b = bList[j];
                var bLeft = b.x, bRight = b.x + b.width, bTop = b.y - b.height, bBot = b.y;
                if (!(aRight <= bLeft || aLeft >= bRight || aBot <= bTop || aTop >= bBot)) {
                    return true;
                }
            }
        }
        return false;
    };

    namespace.Dinosaur = Dinosaur;
})(window);
