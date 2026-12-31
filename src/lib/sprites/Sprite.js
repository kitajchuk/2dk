/** @import { SpriteData } from "../types.js" */

import Utils from "../Utils";
import Loader from "../Loader";
import Config, { DIRS } from "../Config";



/*******************************************************************************
* Sprite
* Something that is "alive"...
* All sprites need update, blit, render AND destroy methods...
*******************************************************************************/
export default class Sprite {
    /**
     * @param {SpriteData} data
     * @param {import("../maps/Map.js").default} map
     */
    constructor ( data, map ) {
        this.data = data;
        this.map = map;
        this.gamebox = this.map.gamebox;
        this.player = this.gamebox.player;
        this.gamequest = this.gamebox.gamequest;
        this.layer = (data.layer || Config.layers.SPRITES);
        this.scale = ( this.data.scale || 1 );
        this.width = this.data.width / this.scale;
        this.height = this.data.height / this.scale;
        this.dir = ( this.data.dir || this.data.spawn?.dir || "down" );
        this.verb = ( this.data.verb || Config.verbs.FACE );
        this.image = Loader.cash( this.data.image );
        this.frame = 0;
        this.opacity = ( data.opacity || 1.0 );
        this.position = {
            x: ( this.data.spawn && this.data.spawn.x || 0 ),
            y: ( this.data.spawn && this.data.spawn.y || 0 ),
            z: ( this.data.spawn && this.data.spawn.z || 0 ),
        };
        this.prio = this.position.y + this.height;
        this.onscreen = false;
        this._allSpritesSynced = false;
        this.speed = Config.physics.speed;
        this.physics = {
            vx: ( this.data.vx || 0 ),
            vy: ( this.data.vy || 0 ),
            vz: ( this.data.vz || 0 ),
            maxv: ( this.data.maxv || Config.physics.maxv ),
            controlmaxv: ( this.data.controlmaxv || this.data.maxv || Config.physics.maxv ),
        };
        // Hero offset is based on camera.
        // NPCs offset snaps to position.
        this.offset = {
            x: this.position.x - this.gamebox.camera.x,
            y: this.position.y - this.gamebox.camera.y,
        };
        this.idle = {
            x: true,
            y: true,
        };
        // Things like FX don't need to have a hitbox so we can just have a fallback
        this.data.hitbox = this.data.hitbox || {
            x: 0,
            y: 0,
            width: this.data.width / this.scale,
            height: this.data.height / this.scale,
        };
        this.hitbox = {
            x: this.position.x + ( this.data.hitbox.x / this.scale ),
            y: this.position.y + ( this.data.hitbox.y / this.scale ),
            width: this.data.hitbox.width / this.scale,
            height: this.data.hitbox.height / this.scale,
        };
        this.footbox = {
            x: this.hitbox.x,
            y: this.hitbox.y + ( this.hitbox.height / 2 ),
            width: this.hitbox.width,
            height: this.hitbox.height / 2,
        };
        this.center = {
            x: this.position.x + ( this.width / 2 ),
            y: this.position.y + ( this.height / 2 ),
        };
        // Scratch boxes for speculative collision checks
        this._hitboxScratch = {
            x: this.hitbox.x,
            y: this.hitbox.y,
            width: this.hitbox.width,
            height: this.hitbox.height,
        };
        this._footboxScratch = {
            x: this.footbox.x,
            y: this.footbox.y,
            width: this.footbox.width,
            height: this.footbox.height,
        };
        this._fullboxScratch = {
            x: this.position.x,
            y: this.position.y,
            width: this.width,
            height: this.height,
        };
        this._nextPoiScratch = {
            x: this.position.x,
            y: this.position.y,
            z: this.position.z,
        };
        this._elevationResultScratch = {
            isElevationEvent: false,
            isElevationCollider: false,
            wasElevationEvent: false,
        };
        this.perceptionBox = {
            tileBox: {
                x: 0,
                y: 0,
                width: 0,
                height: 0,
            },
        };
        Utils.updatePerceptionBox(
            this.position,
            this.width,
            this.height,
            this.map.data.tilesize,
            this.perceptionBox
        );
        this.spritecel = this.getCel();
        this.previousElapsed = null;
        this.resetElapsed = false;
        this.frameStopped = false;
        // Used to skip flipX / flipY in render() for unique frame sequences
        this.frameJacked = false;
        // Used for things like NPCs or Heros that need controls
        this.controls = {
            left: false,
            right: false,
            up: false,
            down: false,
        };
        // Used for things like NPCs, enemies, Hero etx...
        this.hitTimer = 0;
        this.stillTimer = 0;
        this.stats = {
            power: this.data.stats?.power ?? 1,
            strength: this.data.stats?.strength ?? 0,
        };
        this.health = this.data.stats?.health ?? 1;
        // Cannot increase health beyond this value...
        this.maxHealth = this.health;
        // Used for elevation layer
        this.elevation = null;
        this.lockElevation = false;
    }


    destroy () {}


    can ( verb ) {
        return !!this.data.verbs[ verb ];
    }


    is ( verb ) {
        return this.verb === verb;
    }


    cycle ( verb, dir ) {
        // Reset frame when verb changes
        if ( verb !== this.verb ) {
            this.frame = 0;
        }

        this.dir = dir;
        this.verb = verb;
    }


    face ( dir ) {
        this.cycle( Config.verbs.FACE, dir );
    }


    hit ( power = 1, stillTime = 50, hitTime = 50 ) {
        this.hitTimer = hitTime;
        this.stillTimer = stillTime;
        this.frame = 0;
        this.health = Math.max( this.health - power, 0 );
        this.resetPhysics();
    }


    isIdle () {
        return ( this.idle.x && this.idle.y );
    }


    isOnGround () {
        return this.position.z === 0;
    }


    isHitOrStill () {
        return this.hitTimer > 0 || this.stillTimer > 0;
    }


    isStill () {
        return this.stillTimer > 0;
    }


    isJumping () {
        return this.position.z < 0;
    }


/*******************************************************************************
* Rendering
* Order is: blit, update, render { renderBefore, renderAfter }
* Update is overridden for Sprite subclasses with different behaviors
* Default behavior for a Sprite is to be static but with Physics forces
*******************************************************************************/
    visible () {
        const wasOnscreen = this.onscreen;

        this.onscreen = Utils.overlaps( this.gamebox.camera, this.getFullbox() );
        
        // Don't mess with Hero sprites (e.g. mask FX or lifted tile etc...)
        if ( !this.hero && ( this.onscreen !== wasOnscreen || !this._allSpritesSynced ) ) {
            this._allSpritesSynced = true;

            if ( !this.onscreen ) {
                this.map.removeAllSprite( this );
            } else {
                this.map.addAllSprite( this );
            }
        }

        return this.onscreen;
    }


    blit ( elapsed ) {
        // Call visible() on blit to assign onscreen property
        // Then update() and render() can use that rather than executing again
        if ( !this.visible() ) {
            return;
        }

        if ( this.previousElapsed === null ) {
            this.previousElapsed = elapsed;
        }

        if ( this.hitTimer > 0 ) {
            this.hitTimer--;

            if ( this.hitTimer === 0 ) {
                this.handleHealthCheck();
            }
        }

        if ( this.stillTimer > 0 ) {
            this.stillTimer--;
        }

        // Set frame and sprite rendering cel
        this.applyFrame( elapsed );

        if ( Utils.func( this.blitAfter ) ) {
            this.blitAfter( elapsed );
        }
    }


    update () {
        if ( !this.onscreen ) {
            return;
        }

        this.updateStack();
    }


    updateStack () {
        // The physics stack...
        this.handleVelocity();
        this.handleGravity();
        this.applyPosition();
        this.applyPriority();
        this.applyHitbox();
        this.applyOffset();
        this.applyGravity();
    }


    render () {
        if ( !this.onscreen ) {
            return;
        }

        if ( Utils.func( this.renderBefore ) ) {
            this.renderBefore();
        }

        if ( 
            this.data.shadow &&
            !this.is( Config.verbs.FALL ) &&
            !this.is( Config.verbs.DIVE ) &&
            !this.is( Config.verbs.SWIM )
        ) {
            this.gamebox.draw(
                this.image,
                this.data.shadow.offsetX,
                this.data.shadow.offsetY,
                this.data.width,
                this.data.height,
                this.offset.x,
                this.offset.y,
                this.width,
                this.height
            );
        }

        this.applyOpacity();

        const flipX = this.frameJacked ? false : this.data.verbs[ this.verb ][ this.dir ].flipX;
        const flipY = this.frameJacked ? false : this.data.verbs[ this.verb ][ this.dir ].flipY;
        let gapX = this.frameJacked ? false : this.data.verbs[ this.verb ][ this.dir ].gapX;
            gapX = gapX ? gapX * this.frame : 0;


        if ( flipX || flipY ) {
            this.player.renderLayer.context.translate(
                flipX ? this.width : 0,
                flipY ? this.height : 0
            );
            this.player.renderLayer.context.scale(
                flipX ? -1 : 1,
                flipY ? -1 : 1
            );
        }

        this.gamebox.draw(
            this.image,
            this.spritecel[ 0 ] + gapX,
            this.spritecel[ 1 ],
            this.data.width,
            this.data.height,
            this.offset.x * ( flipX ? -1 : 1 ),
            this.offset.y * ( flipY ? -1 : 1 ) + this.position.z,
            this.width,
            this.height
        );

        if ( flipX || flipY ) {
            this.gamebox.resetTransform();
        }

        if ( Utils.func( this.renderAfter ) ) {
            this.renderAfter();
        }

        if ( this.player.query.debug ) {
            this.renderDebug();
        }
    }


    renderDebug () {
        this.player.renderLayer.context.save();
        
        // Full sprite box
        this.player.renderLayer.context.globalAlpha = 0.25;
        this.player.renderLayer.context.fillStyle = Config.colors.white;
        this.player.renderLayer.context.fillRect(
            this.offset.x,
            this.offset.y,
            this.width,
            this.height
        );

        // Hitbox
        this.player.renderLayer.context.globalAlpha = 0.5;
        this.player.renderLayer.context.fillStyle = Config.colors.red;
        this.player.renderLayer.context.fillRect(
            this.offset.x + ( this.data.hitbox.x / this.scale ),
            this.offset.y + ( this.data.hitbox.y / this.scale ),
            this.hitbox.width,
            this.hitbox.height
        );

        // Footbox
        this.player.renderLayer.context.fillStyle = Config.colors.green;
        this.player.renderLayer.context.fillRect(
            this.offset.x + ( this.data.hitbox.x / this.scale ),
            this.offset.y + ( this.data.hitbox.y / this.scale ) + ( this.hitbox.height / 2 ),
            this.footbox.width,
            this.footbox.height
        );

        // Nearest tiles within perception box
        // this.player.renderLayer.context.globalAlpha = 0.25;
        // this.player.renderLayer.context.fillStyle = Config.colors.yellow;
        // this.player.renderLayer.context.fillRect(
        //     this.perceptionBox.tileBox.x * this.map.data.tilesize - this.gamebox.camera.x,
        //     this.perceptionBox.tileBox.y * this.map.data.tilesize - this.gamebox.camera.y,
        //     this.perceptionBox.tileBox.width * this.map.data.tilesize,
        //     this.perceptionBox.tileBox.height * this.map.data.tilesize
        // );

        this.player.renderLayer.context.restore();
    }


/*******************************************************************************
* Handlers
*******************************************************************************/
    handleVelocity () {
        if ( this.idle.x ) {
            this.physics.vx = Utils.goToZero( this.physics.vx );
        }

        if ( this.idle.y ) {
            this.physics.vy = Utils.goToZero( this.physics.vy );
        }
    }


    handleGravity () {
        this.physics.vz++;
    }


    handleResetControls () {
        for ( let i = DIRS.length; i--; ) {
            this.controls[ DIRS[ i ] ] = false;
        }
    }


    // Can be handled in the subclass...
    handleHealthCheck () {}


    handleControls () {
        if ( this.stillTimer ) {
            return;
        }
    
        if ( this.controls.left ) {
            this.physics.vx = Utils.limit( this.physics.vx - this.speed, -this.physics.controlmaxv, this.physics.controlmaxv );
            this.idle.x = false;
    
        } else if ( this.controls.right ) {
            this.physics.vx = Utils.limit( this.physics.vx + this.speed, -this.physics.controlmaxv, this.physics.controlmaxv );
            this.idle.x = false;
    
        } else {
            this.idle.x = true;
        }
    
        if ( this.controls.up ) {
            this.physics.vy = Utils.limit( this.physics.vy - this.speed, -this.physics.controlmaxv, this.physics.controlmaxv );
            this.idle.y = false;
    
        } else if ( this.controls.down ) {
            this.physics.vy = Utils.limit( this.physics.vy + this.speed, -this.physics.controlmaxv, this.physics.controlmaxv );
            this.idle.y = false;
    
        } else {
            this.idle.y = true;
        }
    }


    handleElevation ( poi, collision, elevationOpts ) {
        const disableAccessCheck = !!( elevationOpts && elevationOpts.disableAccessCheck );
        let wasElevationEvent = false;
        const isElevationEvent = collision.event && collision.event.isElevation;

        if ( isElevationEvent && !this.elevation && !disableAccessCheck && collision.event.checkElevationAccess( poi, this ) ) {
            this.elevation = {
                event: collision.event,
            };
            this.layer = Config.layers.ELEVATION;
        }

        // Omit this check while jumping (e.g. allow jumping across a gap from one bridge to another)
        if ( !isElevationEvent && this.elevation && !this.lockElevation && !this.isJumping() ) {
            this.elevation = null;
            this.layer = Config.layers.SPRITES;

            // Can be used to handle logic about whether you should consider the sprite to have "fallen off" the edge of the elevation layer
            wasElevationEvent = true;
        }

        const isElevationCollider = (
            collision.map &&
            collision.event &&
            this.elevation &&
            Utils.overlaps( collision.map, collision.event.eventbox )
        );

        this._elevationResultScratch.isElevationEvent = isElevationEvent;
        this._elevationResultScratch.isElevationCollider = isElevationCollider;
        this._elevationResultScratch.wasElevationEvent = wasElevationEvent;

        return this._elevationResultScratch;
    }


/*******************************************************************************
* Applications
*******************************************************************************/
    applyOpacity () {
        if ( this.opacity && this.opacity !== 1 ) {
            this.player.renderLayer.context.globalAlpha = this.opacity;
        }

        if ( this.hitTimer > 0 ) {
            if ( this.hitTimer % 5 === 0 ) {
                this.player.renderLayer.context.globalAlpha = 0.25;
            }
        }
    }


    applyPoi ( poi ) {
        this.position.x = poi.x;
        this.position.y = poi.y;

        if ( poi.z !== undefined ) {
            this.position.z = poi.z;
        }
    }


    applyPosition () {
        this.applyPoi( this.getNextPoi() );
    }


    applyPriority () {
        this.prio = this.position.y + this.height;
    }


    applyHitbox () {
        this.hitbox.x = this.position.x + ( this.data.hitbox.x / this.scale );
        this.hitbox.y = this.position.y + ( this.data.hitbox.y / this.scale );
        this.footbox.x = this.hitbox.x;
        this.footbox.y = this.hitbox.y + ( this.hitbox.height / 2 );
        this.center.x = this.hitbox.x + ( this.hitbox.width / 2 );
        this.center.y = this.hitbox.y + ( this.hitbox.height / 2 );
        Utils.updatePerceptionBox(
            this.position,
            this.width,
            this.height,
            this.map.data.tilesize,
            this.perceptionBox
        );
    }


    applyOffset () {
        this.offset.x = this.position.x - this.gamebox.camera.x;
        this.offset.y = this.position.y - this.gamebox.camera.y;
    }


    applyGravity () {
        const nextZ = this.getNextZ();

        if ( nextZ > 0 ) {
            this.position.z = 0;

        } else {
            this.position.z = nextZ;
        }
    }


    applyFrame ( elapsed ) {
        if ( this.frameStopped ) {
            return;
        }

        // Useful for ensuring clean maths below for cycles like attacking...
        if ( this.resetElapsed ) {
            this.resetElapsed = false;
            this.previousElapsed = elapsed;
        }

        if ( this.data.verbs[ this.verb ][ this.dir ].stepsX ) {
            if ( this.is( Config.verbs.LIFT ) && this.isIdle() ) {
                // Do nothing...

            } else {
                const interval = this.data.verbs[ this.verb ].dur / this.data.verbs[ this.verb ][ this.dir ].stepsX;
                const delta = ( elapsed - this.previousElapsed );

                if ( delta >= interval ) {
                    this.previousElapsed = elapsed - ( delta % interval );
                    this.frame++;

                    if ( this.frame >= this.data.verbs[ this.verb ][ this.dir ].stepsX ) {
                        this.previousElapsed = null;

                        if ( this.data.verbs[ this.verb ].stop ) {
                            this.frame = this.data.verbs[ this.verb ][ this.dir ].stepsX - 1;
                            this.frameStopped = true;

                        } else {
                            this.frame = 0;
                        }
                    }
                }
            }

        } else {
            this.frame = 0;
        }

        this.spritecel = this.getCel();
    }


/*******************************************************************************
* Getters
*******************************************************************************/
    getCel () {
        return [
            this.data.verbs[ this.verb ][ this.dir ].offsetX + ( this.data.width * this.frame ),
            this.data.verbs[ this.verb ][ this.dir ].offsetY,
        ];
    }


    getDur ( verb ) {
        return this.data.verbs[ verb ].dur || 0;
    }


    // TODO: Why does collision cause floating point positions?
    //       We always want the positions to be whole integers (pixel values).
    //       Rounding here at the source works but seems like a hack...
    // NOTE: Why is this important?
    //       - The Hero's position is used to calculate the camera position.
    //       - The camera is used to calculate sprite offsets for rendering.
    // FACT: Turns out the issue had to do with uneven math with friction tiles (e.g. grass dividing by 1.5)
    //       Removed friction from grass (stairs still use 2 which works fine) and it feels better not to slow down in the grass.


    getNextX () {
        return ( this.position.x + Utils.limit( this.physics.vx, -this.physics.maxv, this.physics.maxv ) );
    }


    getNextY () {
        return ( this.position.y + Utils.limit( this.physics.vy, -this.physics.maxv, this.physics.maxv ) );
    }


    getNextZ () {
        return ( this.position.z + Utils.limit( this.physics.vz, -this.physics.maxv, this.physics.maxv ) );
    }


    resetPhysics () {
        this.physics.vx = 0;
        this.physics.vy = 0;
        this.physics.vz = 0;
    }


    getNextPoi () {
        this._nextPoiScratch.x = this.getNextX();
        this._nextPoiScratch.y = this.getNextY();
        this._nextPoiScratch.z = this.getNextZ();

        return this._nextPoiScratch;
    }


    getNextPoiByAngle ( angle ) {
        this._nextPoiScratch.x = this.position.x + ( Math.cos( angle ) * ( this.physics.maxv * 1.5 ) );
        this._nextPoiScratch.y = this.position.y + ( Math.sin( angle ) * ( this.physics.maxv * 1.5 ) );
        this._nextPoiScratch.z = this.position.z;

        return this._nextPoiScratch;
    }


    getNextPoiByDir ( dir, aheadOpts ) {
        let x = this.position.x;
        let y = this.position.y;

        const lookAhead = aheadOpts && aheadOpts.ahead ? this.physics.controlmaxv : 0;

        switch ( dir ) {
            case "left":
                x = this.getNextX() - lookAhead;
                break;
            case "right":
                x = this.getNextX() + lookAhead;
                break;
            case "up":
                y = this.getNextY() - lookAhead;
                break;
            case "down":
                y = this.getNextY() + lookAhead;
                break;
        }

        this._nextPoiScratch.x = x;
        this._nextPoiScratch.y = y;
        this._nextPoiScratch.z = this.position.z;

        return this._nextPoiScratch;
    }


    getHitbox ( poi ) {
        this._hitboxScratch.x = poi.x + ( this.data.hitbox.x / this.scale );
        this._hitboxScratch.y = poi.y + ( this.data.hitbox.y / this.scale );
        this._hitboxScratch.width = this.hitbox.width;
        this._hitboxScratch.height = this.hitbox.height;

        return this._hitboxScratch;
    }


    getFootbox ( poi ) {
        this._footboxScratch.x = poi.x + ( this.data.hitbox.x / this.scale );
        this._footboxScratch.y = poi.y + ( ( this.data.hitbox.y / this.scale ) + ( this.hitbox.height / 2 ) );
        this._footboxScratch.width = this.footbox.width;
        this._footboxScratch.height = this.footbox.height;

        return this._footboxScratch;
    }


    getFullbox ( poi = null, includeZ = false ) {
        const pos = poi || this.position;
        const z = includeZ ? pos.z : 0;

        this._fullboxScratch.x = pos.x;
        this._fullboxScratch.y = pos.y + z;
        this._fullboxScratch.width = this.width;
        this._fullboxScratch.height = this.height;

        return this._fullboxScratch;
    }


/*******************************************************************************
* Checks
*******************************************************************************/
    canTileStop ( collision ) {
        return ( collision.tiles && collision.tiles.action.length && collision.tiles.action.find( ( tile ) => {
            return tile.stop;
        }) );
    }
}



/*******************************************************************************
* Quest interface
* TODO: Refactor because at this point the core NPC class doesn't use this...
*******************************************************************************/
export class QuestSprite extends Sprite {
    constructor ( data, map ) {
        super( data, map );
    }


    checkQuestFlag ( quest ) {
        if ( this.data.action?.quest?.checkFlag ) {
            const { key, value } = this.data.action.quest.checkFlag;

            if ( key === quest ) {
                return this.gamequest.checkQuest( key, value );

            }
        }

        return false;
    }


    // Can be handled in the subclass...
    handleQuestFlagCheck () {}


    // Can be handled in the subclass...
    handleQuestItemCheck () {}


    handleQuestFlagUpdate ( setFlag ) {
        if ( !this.data.action?.quest?.setFlag && !setFlag ) {
            return;
        }

        const { key, value, reset } = setFlag || this.data.action.quest.setFlag;

        if ( this.gamequest.getCompleted( key ) ) {
            return;
        }

        this.gamequest.hitQuest( key, value, reset );
        this.gamebox.checkQuestFlags( key );
    }


    // Can be handled in the subclass...
    handleQuestItemUpdate () {}
}
