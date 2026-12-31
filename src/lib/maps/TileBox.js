import Config from "../Config";
import Utils from "../Utils";



export default class TileBox {
    constructor ( data, activeTiles ) {
        this.data = data;
        this.activeTiles = activeTiles;
        this.gamebox = this.activeTiles.gamebox;
        this.player = this.gamebox.player;
        this.map = this.activeTiles.map;
        this.x = data.x;
        this.y = data.y;
        this.width = data.width;
        this.height = data.height;
        this.coords = data.coords;
        this.offgrid = false;
        this.mapId = this.activeTiles.getMapId( this.coords );
        this.pushed = null;
        this.layer = Config.layers.SPRITES;
        this._hitboxScratch = {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
        };
        this.hitbox = {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
        };
        this.perceptionBox = {
            tileBox: {
                x: 0,
                y: 0,
                width: 0,
                height: 0,
            },
        };

        // Apply initial perceptionBox
        this.applyHitbox();
    }


    isCoords ( coords ) {
        return this.coords[ 0 ] === coords[ 0 ] && this.coords[ 1 ] === coords[ 1 ];
    }


    goOffGrid () {
        this.map.unindexTilebox( this );
        this.offgrid = true;
        this.activeTiles.spliceTexture( this.coords );
    }


    update () {
        this.applyHitbox();
        this.applyPosition();
    }


    render () {
        this.spritecel = this.activeTiles.getTile();
        this.gamebox.draw(
            this.map.image,
            this.spritecel[ 0 ],
            this.spritecel[ 1 ],
            this.width,
            this.height,
            this.x - this.gamebox.camera.x,
            this.y - this.gamebox.camera.y,
            this.width,
            this.height
        );
    }


    // A bit of "sprite"-ness here helps a lot with rendering and collision detection...


    applyPosition () {
        if ( !this.pushed ) {
            return;
        }

        const poi = Utils.getNextPushPosition( this.pushed.dir, {
            x: this.x,
            y: this.y,
        });
        const { isCollision } = Utils.getPushedCollision( this.gamebox, poi, this );

        if ( isCollision ) {
            this.pushed = null;
            this.gamebox.locked = false;
            return;
        }

        this.x = poi.x;
        this.y = poi.y;

        if ( this.x === this.pushed.poi.x && this.y === this.pushed.poi.y ) {
            this.pushed = null;
            this.gamebox.locked = false;
        }
    }


    applyHitbox () {
        this.hitbox.x = this.x;
        this.hitbox.y = this.y;
        this.hitbox.width = this.width;
        this.hitbox.height = this.height;
        Utils.updatePerceptionBox(
            this, // { x, y, ... }
            this.width,
            this.height,
            this.map.data.tilesize,
            this.perceptionBox
        );
    }


    getHitbox ( poi ) {
        this._hitboxScratch.x = poi.x;
        this._hitboxScratch.y = poi.y;
        this._hitboxScratch.width = this.hitbox.width;
        this._hitboxScratch.height = this.hitbox.height;

        return this._hitboxScratch;
    }
}
