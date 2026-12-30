import Sprite from "./Sprite";



export default class ItemDrop extends Sprite {
    constructor ( spawn, { verb, ...item }, map ) {
        const data = {
            spawn,
            hitbox: {
                x: 0,
                y: 0,
                width: item.width,
                height: item.height,
            },
            verbs: {
                face: {
                    down: {
                        offsetX: item.offsetX,
                        offsetY: item.offsetY,
                    },
                },
            },
            ...item,
        };
        super( data, map );
        this.bounce = 6;
        this.killCounter = 60 * 6;
    }


    update () {
        if ( this.canPickup() && !this.onscreen ) {
            this.map.killObject( "items", this );
        }

        this.updateStack();
    }


/*******************************************************************************
* Applications
*******************************************************************************/
    applyPosition () {
        if ( this.killCounter > 0 ) {
            this.killCounter--;

            if ( this.killCounter === 0 ) {
                this.map.killObject( "items", this );
            }
        }

        if ( this.bounce > 0 && this.isOnGround() ) {
            this.physics.vz = -this.bounce;
            this.bounce--;
        }

        this.applyPoi( this.getNextPoi() );
    }


    applyOpacity () {
        if ( this.killCounter <= 60 * 2 ) {
            if ( this.killCounter % 5 === 0 ) {
                this.player.renderLayer.context.globalAlpha = 0.25;
            }
        }
    }

/*******************************************************************************
* Checks
*******************************************************************************/
    canPickup () {
        return this.bounce === 0 && this.isOnGround();
    }
}