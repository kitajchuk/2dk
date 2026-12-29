import Sprite from "./Sprite";
import Config from "../Config";
import Utils from "../Utils";



/*******************************************************************************
* Visual Effects Sprite
* Self destructive when duration is met...
*******************************************************************************/
export default class FX extends Sprite {
    constructor ( data, map ) {
        if ( data.type === Config.npc.ai.FLOAT ) {
            data.layer = "foreground";
        }

        data.verbs = {
            face: {
                down: {
                    offsetX: data.offsetX,
                    offsetY: data.offsetY,
                },
            },
        };

        super( data, map );
        this.paused = false;
        this._spawnScratch = {
            x: 0,
            y: 0,
            width: this.width,
            height: this.height,
        };
    }


    blit ( elapsed ) {
        // Same as base Sprite class
        // Call visible() on blit to assign onscreen property
        // Then update() and render() can use that rather than executing again
        if ( !this.visible() ) {
            // Kill FX still finish off-camera so they leave map.fx
            if ( this.data.kill && !this.paused ) {
                if ( this.previousElapsed === null ) {
                    this.previousElapsed = elapsed;
                }

                this.applyFrame( elapsed );
                return;
            }

            // Looping FX keep cycling while the emitter spawn is on camera
            if ( this.data.kill || this.paused || !this.spawnOnCamera() ) {
                if ( !this.data.kill ) {
                    // Avoid a stale elapsed jump when looping FX return on camera
                    this.previousElapsed = null;
                }

                return;
            }
        }

        if ( this.paused ) {
            return;
        }

        if ( this.previousElapsed === null ) {
            this.previousElapsed = elapsed;
        }

        if ( this.data.type === Config.npc.ai.FLOAT ) {
            this.position.y--;
        }

        this.applyFrame( elapsed );
    }


    spawnOnCamera () {
        const spawn = this.data.spawn || this.position;

        this._spawnScratch.x = spawn.x;
        this._spawnScratch.y = spawn.y;

        return Utils.overlaps( this.gamebox.camera, this._spawnScratch );
    }


    getCel () {
        return [
            this.data.offsetX + ( this.data.width * this.frame ),
            this.data.offsetY,
        ];
    }


    applyFrame ( elapsed ) {
        if ( this.data.stepsX ) {
            const interval = this.data.dur / this.data.stepsX;
            const delta = ( elapsed - this.previousElapsed );

            if ( delta >= interval ) {
                this.previousElapsed = elapsed - ( delta % interval );
                this.frame++;

                if ( this.frame >= this.data.stepsX ) {
                    if ( this.data.kill ) {
                        this.map.killObject( "fx", this );
    
                    } else {
                        this.previousElapsed = null;
                        this.frame = 0;
    
                        // Resets the animation sequence, as in a loop...
                        if ( this.data.type === Config.npc.ai.FLOAT ) {
                            this.position.y = this.data.spawn.y;
                        }
                    }
                }
            }

        } else {
            this.frame = 0;
        }

        this.spritecel = this.getCel();
    }
}
