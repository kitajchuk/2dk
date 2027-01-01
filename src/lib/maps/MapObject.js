import Config from "../Config";
import Loader from "../Loader";
import Utils from "../Utils";


/*******************************************************************************
* Static map object
* Tile-array environmental stamp. No hitbox; collision stays on the map.
*******************************************************************************/
export default class MapObject {
    /**
     * @param {import("../types.js").ObjectData & import("../types.js").ObjectRef} data
     * @param {import("./Map.js").default} map
     */
    constructor ( data, map ) {
        this.data = data;
        this.map = map;
        this.gamebox = this.map.gamebox;
        this.player = this.gamebox.player;
        this.layer = Config.layers.SPRITES;
        this.width = this.data.width;
        this.height = this.data.height;
        this.image = Loader.cash( this.data.image );
        this.position = {
            x: this.data.spawn?.x || 0,
            y: this.data.spawn?.y || 0,
            z: 0,
        };
        this.offset = {
            x: this.position.x - this.gamebox.camera.x,
            y: this.position.y - this.gamebox.camera.y,
        };
        this.prio = this.position.y + this.height;
        this.onscreen = false;
        this._allSpritesSynced = false;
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


    update () {
        if ( !this.onscreen ) {
            return;
        }

        this.applyOffset();
    }


    render () {
        if ( !this.onscreen ) {
            return;
        }

        const context = this.player.renderLayer.context;
        const tilesize = this.map.data.tilesize;

        for ( let ty = this.data.tiles.length; ty--; ) {
            const row = this.data.tiles[ ty ];

            for ( let tx = row.length; tx--; ) {
                const tile = row[ tx ];

                if ( Array.isArray( tile ) ) {
                    Utils.drawMapTile(
                        context,
                        this.image,
                        tile,
                        tilesize,
                        tilesize,
                        tx,
                        ty,
                        this.offset
                    );
                }
            }
        }
    }


    applyOffset () {
        this.offset.x = this.position.x - this.gamebox.camera.x;
        this.offset.y = this.position.y - this.gamebox.camera.y;
    }


    getFullbox () {
        this._fullboxScratch.x = this.position.x;
        this._fullboxScratch.y = this.position.y;
        this._fullboxScratch.width = this.width;
        this._fullboxScratch.height = this.height;

        return this._fullboxScratch;
    }
}
