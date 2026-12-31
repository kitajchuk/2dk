import Config from "../Config";
import FX from "../sprites/FX";
import TileBox from "./TileBox";



/*******************************************************************************
* ActiveTiles
* Static and animated background tiles injected into the texture map.
* They work in groups based on tileset background position for rendering.
* They can have interactions with VERB system or can be attacked with weapon.
*******************************************************************************/
export default class ActiveTiles {
    constructor ( data, map ) {
        this.data = data;
        this.map = map;
        this.gamebox = this.map.gamebox;
        this.player = this.map.player;
        this.frame = 0;
        this.isAnimated = !!this.data.stepsX;
        this.pushed = [
            // Array of TileBox objects
        ];
        this._scanId = 0;
        this.previousElapsed = null;

        this.initialize();
    }


    destroy () {}


    initialize () {
        for ( let y = this.map.data.textures[ this.data.layer ].length; y--; ) {    
            for ( let x = this.map.data.textures[ this.data.layer ][ y ].length; x--; ) {
                const cel = this.map.data.textures[ this.data.layer ][ y ][ x ];

                if ( !Array.isArray( cel ) ) {
                    continue;
                }

                const coords = [ x, y ];

                // De-spawn the tile if the quest has been completed
                if ( this.gamebox.gamequest.getCompleted( this.getMapId( coords ) ) ) {
                    this.spliceTexture( coords );
                    continue;
                }

                const topCel = cel[ cel.length - 1 ];

                if ( topCel[ 0 ] === this.data.offsetX && topCel[ 1 ] === this.data.offsetY ) {
                    this.push( coords );
                }
            }
        }
    }


    blit ( elapsed ) {
        if ( this.previousElapsed === null ) {
            this.previousElapsed = elapsed;
        }

        this.applyFrame( elapsed );
    }


    applyFrame ( elapsed ) {
        if ( this.data.stepsX ) {
            const interval = this.data.dur / this.data.stepsX;
            const delta = ( elapsed - this.previousElapsed );

            if ( delta >= interval ) {
                this.previousElapsed = elapsed - ( delta % interval );
                this.frame++;

                if ( this.frame >= this.data.stepsX ) {
                    this.previousElapsed = null;
                    this.frame = 0;
                }

                if ( this.hasTileInWindow() ) {
                    this.map.markTexturesDirty();
                }
            }

        } else {
            this.frame = 0;
        }
    }


    hasTileInWindow () {
        const range = this.map.getSpatialRange( this.map.getTileWindowBox() );
        const x0 = range.x0;
        const y0 = range.y0;
        const x1 = range.x1;
        const y1 = range.y1;

        for ( let y = y0; y <= y1; y++ ) {
            for ( let x = x0; x <= x1; x++ ) {
                const cell = this.map._tileGrid[ y ][ x ];

                for ( let i = cell.length; i--; ) {
                    if ( cell[ i ].activeTiles === this ) {
                        return true;
                    }
                }
            }
        }

        return false;
    }


    getTile () {
        return [
            ( this.data.offsetX + ( this.frame * this.map.data.tilesize ) ),
            this.data.offsetY,
        ];
    }


    getQuest ( verb ) {
        const action = this.canInteract( verb );

        if ( action ) {
            return action.quest;
        }

        return null;
    }


    getMapId ( coords ) {
        return `${this.map.data.id}-${this.data.group}-${coords[ 0 ]}-${coords[ 1 ]}`;
    }


    canInteract ( verb = null ) {
        if ( !verb ) {
            return this.data.actions;
        }

        for ( let i = this.data.actions.length; i--; ) {
            if ( this.data.actions[ i ].verb === verb ) {
                return this.data.actions[ i ];
            }
        }

        return null;
    }


    canAttack () {
        return this.canInteract( Config.verbs.ATTACK );
    }


    attack ( coords, action ) {
        const tilebox = this.getPushed( coords );
        const obj = {
            position: {
                x: tilebox.x,
                y: tilebox.y,
            },
            width: tilebox.width,
            height: tilebox.height,
        };

        if ( action.drops ) {
            this.gamebox.itemDrop( action.drops, obj.position );
        }

        if ( action.quest ) {
            this.gamebox.gamequest.completeQuest( this.getMapId( coords ) );
        }

        if ( action.sound ) {
            this.player.gameaudio.hitSound( action.sound );
        }

        this.map.mapFX.smokeObject( obj, action.fx );
        this.splice( coords );
    }


    push ( coords ) {
        const data = {
            x: coords[ 0 ] * this.map.data.tilesize,
            y: coords[ 1 ] * this.map.data.tilesize,
            width: this.map.data.tilesize,
            height: this.map.data.tilesize,
            coords,
        };

        const tilebox = new TileBox( data, this );

        this.pushed.push( tilebox );
        this.map.indexTilebox( tilebox );

        if ( this.data.fx ) {
            this.addFX( data );
        }
    }


    getPushed ( coords ) {
        for ( let i = this.pushed.length; i--; ) {
            if ( this.pushed[ i ].isCoords( coords ) ) {
                return this.pushed[ i ];
            }
        }

        return null;
    }


    splice ( coords ) {
        if ( !this.isPushed( coords ) ) {
            return;
        }

        for ( let i = this.pushed.length; i--; ) {
            if ( this.pushed[ i ].coords[ 0 ] === coords[ 0 ] && this.pushed[ i ].coords[ 1 ] === coords[ 1 ] ) {
                // Texture is spliced when the tilebox goes offgrid so skip that or else we'll splice it twice
                if ( this.pushed[ i ].offgrid ) {
                    this.map.removeOffgridTile( this.pushed[ i ] );
                } else {
                    this.map.unindexTilebox( this.pushed[ i ] );
                    this.spliceTexture( coords );
                }
                this.pushed.splice( i, 1 );
                break;
            }
        }
    }


    spliceTexture ( coords ) {
        // Copy the cell stack before popping so the cached map grid stays intact.
        // This greatly simplifies the logic for rendering the map after we've interacted with the tile
        // since on the next frame the texture will be updated to show the new tile state
        const row = this.map.data.textures[ this.data.layer ][ coords[ 1 ] ];

        row[ coords[ 0 ] ] = row[ coords[ 0 ] ].slice();
        row[ coords[ 0 ] ].pop();
        this.map.markTexturesDirty();
    }


    addFX ( tilebox ) {
        const offsetX = this.data.fx.offsetX || 0;
        const offsetY = this.data.fx.offsetY || 0;
        const fx = new FX(
            this.player.getMergedData({
                id: this.data.fx.id,
                dur: this.data.fx.dur,
                type: this.data.fx.type,
                spawn: {
                    x: tilebox.x + offsetX,
                    y: tilebox.y + offsetY,
                },
            }, "fx", true ),
            this.map
        );
        this.map.addObject( "fx", fx );
    }


    isInArray ( array, testCoords ) {
        for ( let i = array.length; i--; ) {
            if ( array[ i ].coords[ 0 ] === testCoords[ 0 ] && array[ i ].coords[ 1 ] === testCoords[ 1 ] ) {
                return true;
            }
        }

        return false;
    }


    isPushed ( testCoords ) {
        return this.isInArray( this.pushed, testCoords );
    }
}
