import Config from "../Config";
import Utils from "../Utils";


/*******************************************************************************
* Derived map occluder
* Matching foreground tree tiles grouped into one Y-sorted stamp.
*******************************************************************************/
export default class MapOccluder {
    /**
     * @param {{fragments: {x: number, y: number, cel: number[]}[], baseline: number}} data
     * @param {import("./Map.js").default} map
     */
    constructor ( data, map ) {
        this.data = data;
        this.map = map;
        this.gamebox = this.map.gamebox;
        this.player = this.gamebox.player;
        this.layer = Config.layers.SPRITES;
        this.occluder = true;
        this.fragments = data.fragments;
        this.image = this.map.image;
        this.prio = data.baseline;
        this.onscreen = false;
        this._allSpritesSynced = false;

        let minX = this.fragments[ 0 ].x;
        let minY = this.fragments[ 0 ].y;
        let maxX = minX;
        let maxY = minY;

        for ( let i = this.fragments.length; i--; ) {
            const fragment = this.fragments[ i ];

            if ( fragment.x < minX ) {
                minX = fragment.x;
            }

            if ( fragment.y < minY ) {
                minY = fragment.y;
            }

            if ( fragment.x > maxX ) {
                maxX = fragment.x;
            }

            if ( fragment.y > maxY ) {
                maxY = fragment.y;
            }
        }

        const tilesize = this.map.data.tilesize;

        this.position = {
            x: minX * tilesize,
            y: minY * tilesize,
            z: 0,
        };
        this.width = ( ( maxX - minX ) + 1 ) * tilesize;
        this.height = ( ( maxY - minY ) + 1 ) * tilesize;
        this.offset = {
            x: 0,
            y: 0,
        };
        this._bleedScratch = {
            x: 0,
            y: 0,
        };
        this._fullboxScratch = {
            x: 0,
            y: 0,
            width: this.width,
            height: this.height,
        };
    }


    destroy () {}


    visible () {
        const wasOnscreen = this.onscreen;

        this.onscreen = Utils.overlaps( this.gamebox.camera, this.getFullbox() );

        if ( this.onscreen !== wasOnscreen || !this._allSpritesSynced ) {
            this._allSpritesSynced = true;

            if ( !this.onscreen ) {
                this.map.removeAllSprite( this );
            } else {
                this.map.addAllSprite( this );
            }
        }

        return this.onscreen;
    }


    blit () {
        this.visible();
    }


    update () {}


    render () {
        if ( !this.onscreen ) {
            return;
        }

        const context = this.player.renderLayer.context;
        const tilesize = this.map.data.tilesize;
        const bleed = this._bleedScratch;
        const camera = this.gamebox.camera;

        for ( let i = this.fragments.length; i--; ) {
            const fragment = this.fragments[ i ];

            bleed.x = ( fragment.x * tilesize ) - camera.x;
            bleed.y = ( fragment.y * tilesize ) - camera.y;

            Utils.drawTileCel(
                context,
                this.image,
                tilesize,
                tilesize,
                fragment.cel[ 0 ],
                fragment.cel[ 1 ],
                0,
                0,
                bleed
            );
        }
    }


    getFullbox () {
        this._fullboxScratch.x = this.position.x;
        this._fullboxScratch.y = this.position.y;
        this._fullboxScratch.width = this.width;
        this._fullboxScratch.height = this.height;

        return this._fullboxScratch;
    }
}
