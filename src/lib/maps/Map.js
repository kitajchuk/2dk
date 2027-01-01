/** @import { MapData } from "../types.js" */

import Utils from "../Utils";
import Loader from "../Loader";
import Config from "../Config";
import NPC from "../sprites/NPC";
import Door from "../sprites/Door";
import Enemy from "../sprites/Enemy";
import EnemyAggro from "../sprites/EnemyAggro";
import FX from "../sprites/FX";
import ActiveTiles from "./ActiveTiles";
import MapEvent from "./MapEvent";
import MapFX from "./MapFX";
import KeyItem from "../sprites/KeyItem";
import MapObject from "./MapObject";
import MapOccluder from "./MapOccluder";



/*******************************************************************************
* Map
* The logic map.
* Everything is rendered via the Map as the Map is our game world.
* My preference is to keep this sort of logic out of the GameBox, which
* manages Map offset and Camera position.
*******************************************************************************/
export default class Map {
    /**
     * @param {MapData} data
     * @param {import("../GameBox.js").default} gamebox
     */
    constructor ( data, gamebox ) {
        this.gamebox = gamebox;
        this.gamequest = this.gamebox.gamequest;
        this.player = this.gamebox.player;
        this.camera = this.gamebox.camera;
        this.draw = {
            background: {
                layer: "background",
                render: () => this.renderTextures( "background" ),
            },
            offgrid: {
                layer: "background",
                render: () => this.renderOffgridTiles(),
            },
            foreground: {
                layer: "foreground",
                render: () => this.renderTextures( "foreground" ),
            },
        };
        this._tileWindow = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            bleed: {
                x: 0,
                y: 0,
            },
            textures: {},
        };
        this._tileCoords = [ 0, 0 ];
        this._texX = null;
        this._texY = null;
        this._texturesDirty = true;
        this._colliderPool = [];
        this._colliderBuckets = [];
        this._tileGrid = [];
        this._tileScanId = 0;
        this._spatialRange = {
            x0: 0,
            y0: 0,
            x1: -1,
            y1: -1,
        };
        this._tileWindowBox = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
        };
        this.initMap( data );
    }


    markTexturesDirty () {
        this._texturesDirty = true;
    }


    destroy () {
        for ( let i = this.activeTiles.length; i--; ) {
            this.activeTiles[ i ].destroy();
            this.activeTiles[ i ] = null;
        }
        this.activeTiles = null;
        this.animatedTiles = null;

        for ( let i = this.npcs.length; i--; ) {
            this.npcs[ i ].destroy();
            this.npcs[ i ] = null;
        }
        this.npcs = null;

        for ( let i = this.doors.length; i--; ) {
            this.doors[ i ].destroy();
            this.doors[ i ] = null;
        }
        this.doors = null;

        for ( let i = this.enemies.length; i--; ) {
            this.enemies[ i ].destroy();
            this.enemies[ i ] = null;
        }
        this.enemies = null;

        for ( let i = this.fx.length; i--; ) {
            this.fx[ i ].destroy();
            this.fx[ i ] = null;
        }
        this.fx = null;

        for ( let i = this.items.length; i--; ) {
            this.items[ i ].destroy();
            this.items[ i ] = null;
        }
        this.items = null;

        for ( let i = this.objects.length; i--; ) {
            this.objects[ i ].destroy();
            this.objects[ i ] = null;
        }
        this.objects = null;

        for ( let i = this.occluders.length; i--; ) {
            this.occluders[ i ].destroy();
            this.occluders[ i ] = null;
        }
        this.occluders = null;
        this._occluderCelKeys = null;

        for ( let i = this.sprites.length; i--; ) {
            this.sprites[ i ].destroy();
            this.sprites[ i ] = null;
        }
        this.sprites = null;

        this.image = null;
        this.events = null;
        this.colliders.length = 0;
        this.allSprites = null;
        this.spawnpool = null;
        this.offgridTiles = null;
        this.clearSpatialIndex();
    }


    shareTextures ( textures ) {
        const live = {};

        for ( const id in textures ) {
            const layer = textures[ id ];

            live[ id ] = [];

            for ( let y = 0; y < layer.length; y++ ) {
                // Share cell stacks with the cache until a splice copies that cell
                live[ id ][ y ] = layer[ y ].slice();
            }
        }

        return live;
    }


    initMap ( data ) {
        // Share cached map JSON, including texture cell stacks.
        // Live rows are copied so a splice can replace one cell without writing the cache.
        this.data = {
            ...data,
            textures: this.shareTextures( data.textures ),
        };
        this.width = this.data.width;
        this.height = this.data.height;
        this.image = Loader.cash( this.data.image );

        // FX utils
        this.mapFX = new MapFX( this );

        // From map data
        this.activeTiles = [];
        this.animatedTiles = []; // Just references to ActiveTiles instances that are animated...
        this.fx = [];
        this.npcs = [];
        this.objects = [];
        this.occluders = [];
        this._occluderCelKeys = {};
        this.doors = [];
        this.enemies = [];
        this.events = [];
        this.colliders = this.colliders || [];
        this.colliders.length = 0;

        // From live game state
        this.items = [];
        this.sprites = [];
        this.spawnpool = [];

        // For sprite render priority
        this.allSprites = [];

        // Offgrid tiles
        this.offgridTiles = [];

        this.ensureTileWindow();
        this.resetSpatialIndex();
        this.markTexturesDirty();
        this._texX = null;
        this._texY = null;
    }


    ensureTileWindow () {
        const tilesize = this.data.tilesize;
        const width = this.camera.width + tilesize;
        const height = this.camera.height + tilesize;
        const cols = Math.ceil( width / tilesize );
        const rows = height / tilesize;
        const textures = this._tileWindow.textures;

        this._tileWindow.width = width;
        this._tileWindow.height = height;

        for ( const id in this.data.textures ) {
            if ( !textures[ id ] ) {
                textures[ id ] = [];
            }

            const layer = textures[ id ];

            layer.length = rows;

            for ( let y = 0; y < rows; y++ ) {
                if ( !layer[ y ] ) {
                    layer[ y ] = [];
                }

                layer[ y ].length = cols;
            }
        }
    }


    initSprites () {
        this.initOccluders();

        // Objects
        const objectRefs = this.data.objects || [];

        for ( let i = objectRefs.length; i--; ) {
            const data = this.player.getMergedData( objectRefs[ i ], "objects", true );

            if ( !data.tiles ) {
                continue;
            }

            this.addObject( "objects", new MapObject( data, this ) );
        }

        // FX
        for ( let i = this.data.fx.length; i--; ) {
            this.fx.push(
                new FX(
                    this.player.getMergedData( this.data.fx[ i ], "fx", true ),
                    this
                )
            );
            this.addAllSprite( this.fx[ i ] );
        }

        // NPCs, Doors, Enemies...
        for ( let i = this.data.npcs.length; i--; ) {
            const data = this.player.getMergedData( this.data.npcs[ i ], "npcs", true );
            const type = this.data.npcs[ i ].type || "npc";
            const mapId = this.getMapId( type, i );
            const quest = data.spawn.quest;

            // This is a "de-spawn" flag check for when we want to remove an NPC from the map after a quest is completed
            if ( quest?.checkSpawn && this.gamequest.getCompleted( quest.checkSpawn.key ) ) {
                continue;
            }

            // This is a "spawn" flag check for when we want to add an NPC to the map after a quest is completed (e.g. handleQuestFlagCheck())
            if ( quest?.checkFlag && !this.gamequest.getCompleted( quest.checkFlag.key ) ) {
                this.spawnpool.push({ data, type, mapId });

            } else if ( type === Config.npc.types.ENEMY ) {
                const enemy = data.aggro 
                    ? new EnemyAggro( data, this, mapId )
                    : new Enemy( data, this, mapId );
                this.addObject( "enemies", enemy );

            } else if ( type === Config.npc.types.DOOR ) {
                const door = new Door( data, this, mapId );
                this.addObject( "doors", door );
    
            } else {
                const npc = new NPC( data, this, mapId );
                this.addObject( "npcs", npc );
            }
        }

        // Items
        for ( let i = this.data.items.length; i--; ) {
            const mapId = this.getMapId( "item", i );
            const data = this.player.getMergedData( this.data.items[ i ], "items", true );
            const quest = data.spawn.quest;

            // This is a "de-spawn" flag check for when we want to remove an NPC from the map after a quest is completed
            if ( this.gamequest.getCompleted( mapId ) || ( quest?.checkSpawn && this.gamequest.getCompleted( quest.checkSpawn.key ) ) ) {
                continue;
            }

            // This is a "spawn" flag check for when we want to add an NPC to the map after a quest is completed (e.g. handleQuestFlagCheck())
            if ( quest?.checkFlag && !this.gamequest.getCompleted( quest.checkFlag.key ) ) {
                this.spawnpool.push({ data, type: "item", mapId });

            } else {
                const item = new KeyItem( data, this, mapId );
                this.addObject( "items", item );
            }
        }
    }


    initTiles () {
        // Tiles
        for ( let i = this.data.tiles.length; i--; ) {
            const activeTiles = new ActiveTiles( this.data.tiles[ i ], this );

            this.activeTiles.push( activeTiles );

            // Track animated tiles for rendering the correct frame...
            if ( activeTiles.isAnimated ) {
                this.animatedTiles.push( activeTiles );
            }
        }

        // Events
        for ( let i = this.data.events.length; i--; ) {
            this.events.push( new MapEvent( this.data.events[ i ], this ) );
        }

        // Colliders
        for ( let i = this.data.collision.length; i--; ) {
            let collider = this._colliderPool[ i ];

            if ( !collider ) {
                collider = {
                    x: 0,
                    y: 0,
                    width: this.data.collider,
                    height: this.data.collider,
                };
                this._colliderPool[ i ] = collider;
            }

            collider.x = this.data.collision[ i ][ 0 ] * this.data.collider;
            collider.y = this.data.collision[ i ][ 1 ] * this.data.collider;
            collider.width = this.data.collider;
            collider.height = this.data.collider;
            this.colliders.push( collider );
            this.bucketCollider( collider );
        }
    }


    clearSpatialIndex () {
        for ( let y = this._colliderBuckets.length; y--; ) {
            const row = this._colliderBuckets[ y ];

            if ( !row ) {
                continue;
            }

            for ( let x = row.length; x--; ) {
                if ( row[ x ] ) {
                    row[ x ].length = 0;
                }
            }
        }

        for ( let y = this._tileGrid.length; y--; ) {
            const row = this._tileGrid[ y ];

            if ( !row ) {
                continue;
            }

            for ( let x = row.length; x--; ) {
                if ( row[ x ] ) {
                    row[ x ].length = 0;
                }
            }
        }
    }


    resetSpatialIndex () {
        this.clearSpatialIndex();

        const rows = this.data.tileheight;
        const cols = this.data.tilewidth;

        this._colliderBuckets.length = Math.max( this._colliderBuckets.length, rows );
        this._tileGrid.length = Math.max( this._tileGrid.length, rows );

        for ( let y = 0; y < rows; y++ ) {
            if ( !this._colliderBuckets[ y ] ) {
                this._colliderBuckets[ y ] = [];
            }

            if ( !this._tileGrid[ y ] ) {
                this._tileGrid[ y ] = [];
            }

            this._colliderBuckets[ y ].length = Math.max( this._colliderBuckets[ y ].length, cols );
            this._tileGrid[ y ].length = Math.max( this._tileGrid[ y ].length, cols );

            for ( let x = 0; x < cols; x++ ) {
                if ( !this._colliderBuckets[ y ][ x ] ) {
                    this._colliderBuckets[ y ][ x ] = [];
                }

                if ( !this._tileGrid[ y ][ x ] ) {
                    this._tileGrid[ y ][ x ] = [];
                }
            }
        }
    }


    bucketCollider ( collider ) {
        const tilesize = this.data.tilesize;
        const tx = Utils.limit( Math.floor( collider.x / tilesize ), 0, this.data.tilewidth - 1 );
        const ty = Utils.limit( Math.floor( collider.y / tilesize ), 0, this.data.tileheight - 1 );

        this._colliderBuckets[ ty ][ tx ].push( collider );
    }


    indexTilebox ( tilebox ) {
        const tx = tilebox.coords[ 0 ];
        const ty = tilebox.coords[ 1 ];
        const cell = this._tileGrid[ ty ]?.[ tx ];

        if ( cell && cell.indexOf( tilebox ) === -1 ) {
            cell.push( tilebox );
        }
    }


    unindexTilebox ( tilebox ) {
        const tx = tilebox.coords[ 0 ];
        const ty = tilebox.coords[ 1 ];
        const cell = this._tileGrid[ ty ]?.[ tx ];

        if ( !cell ) {
            return;
        }

        const index = cell.indexOf( tilebox );

        if ( index !== -1 ) {
            cell.splice( index, 1 );
        }
    }


    getSpatialRange ( box ) {
        const tilesize = this.data.tilesize;
        const range = this._spatialRange;

        if (
            box.x + box.width <= 0 ||
            box.y + box.height <= 0 ||
            box.x >= this.width ||
            box.y >= this.height + this.data.tilesize
        ) {
            range.x0 = 0;
            range.y0 = 0;
            range.x1 = -1;
            range.y1 = -1;
            return range;
        }

        range.x0 = Utils.limit( Math.floor( box.x / tilesize ), 0, this.data.tilewidth - 1 );
        range.y0 = Utils.limit( Math.floor( box.y / tilesize ), 0, this.data.tileheight - 1 );
        range.x1 = Utils.limit( Math.floor( ( box.x + box.width - 1 ) / tilesize ), 0, this.data.tilewidth - 1 );
        range.y1 = Utils.limit( Math.floor( ( box.y + box.height - 1 ) / tilesize ), 0, this.data.tileheight - 1 );

        return range;
    }


    getTileWindowBox () {
        const tilesize = this.data.tilesize;
        const box = this._tileWindowBox;

        box.x = Math.floor( this.camera.x / tilesize ) * tilesize;
        box.y = Math.floor( this.camera.y / tilesize ) * tilesize;
        box.width = this.camera.width + tilesize;
        box.height = this.camera.height + tilesize;

        return box;
    }


/*******************************************************************************
* Rendering
* Order is: blit, update, render
* Map data order is: tiles, objects, hero, npcs, fx
*******************************************************************************/
    blit ( elapsed ) {
        for ( let i = this.activeTiles.length; i--; ) {
            this.activeTiles[ i ].blit( elapsed );
        }

        for ( let i = this.objects.length; i--; ) {
            this.objects[ i ].blit( elapsed );
        }

        for ( let i = this.occluders.length; i--; ) {
            this.occluders[ i ].blit( elapsed );
        }

        for ( let i = this.npcs.length; i--; ) {
            this.npcs[ i ].blit( elapsed );
        }

        for ( let i = this.enemies.length; i--; ) {
            this.enemies[ i ].blit( elapsed );
        }

        for ( let i = this.doors.length; i--; ) {
            this.doors[ i ].blit( elapsed );
        }

        for ( let i = this.fx.length; i--; ) {
            this.fx[ i ].blit( elapsed );
        }

        for ( let i = this.sprites.length; i--; ) {
            this.sprites[ i ].blit( elapsed );
        }

        for ( let i = this.items.length; i--; ) {
            this.items[ i ].blit( elapsed );
        }
    }


    update () {
        for ( let i = this.objects.length; i--; ) {
            this.objects[ i ].update();
        }

        for ( let i = this.occluders.length; i--; ) {
            this.occluders[ i ].update();
        }

        for ( let i = this.npcs.length; i--; ) {
            this.npcs[ i ].update();
        }

        for ( let i = this.enemies.length; i--; ) {
            this.enemies[ i ].update();
        }

        for ( let i = this.doors.length; i--; ) {
            this.doors[ i ].update();
        }

        for ( let i = this.fx.length; i--; ) {
            this.fx[ i ].update();
        }

        for ( let i = this.sprites.length; i--; ) {
            this.sprites[ i ].update();
        }

        for ( let i = this.items.length; i--; ) {
            this.items[ i ].update();
        }

        for ( let i = this.offgridTiles.length; i--; ) {
            this.offgridTiles[ i ].update();
        }

        this.sortAllSprites();
    }


    render () {
        this.renderBox = this.getRenderbox();

        // Draw background textures
        this.gamebox.renderQueue.add( this.draw.background );

        // Draw offgrid tiles
        this.gamebox.renderQueue.add( this.draw.offgrid );

        // Draw offgrid tiles
        this.renderOffgridTiles();

        // Draw foreground textures
        this.gamebox.renderQueue.add( this.draw.foreground );

        // Draw all sprites
        this.renderAllSprites();
    }


    renderOffgridTiles () {
        for ( let i = this.offgridTiles.length; i--; ) {
            this.offgridTiles[ i ].render();
        }
    }


    renderTextures ( id ) {
        // Draw textures to background / foreground
        Utils.drawMapTiles(
            this.player.renderLayer.context,
            this.image,
            this.renderBox.textures[ id ],
            this.data.tilesize,
            this.data.tilesize,
            this.renderBox.bleed
        );
    }


    // TODO: This could be better optimized
    // (Sprite class is using onscreen to add/remove from allSprites array)
    sortAllSprites () {
        // Sort by (y position + height) ascending to ensure correct render order
        this.allSprites.sort( ( a, b ) => {
            const prio = a.prio - b.prio;

            if ( prio ) {
                return prio;
            }

            return ( a.occluder ? 1 : 0 ) - ( b.occluder ? 1 : 0 );
        });
    }


    renderAllSprites () {
        for ( let i = 0; i < this.allSprites.length; i++ ) {
            this.gamebox.renderQueue.add( this.allSprites[ i ] );
        }
    }


    renderDebug () {
        const visibleColliders = this.gamebox.getVisibleColliders();
        const visibleEvents = this.gamebox.getVisibleEvents();

        this.player.renderLayer.context.save();
        this.player.renderLayer.context.globalAlpha = 0.5;

        for ( let i = visibleColliders.length; i--; ) {
            this.player.renderLayer.context.fillStyle = Config.colors.red;
            this.player.renderLayer.context.fillRect(
                visibleColliders[ i ].x - this.gamebox.camera.x,
                visibleColliders[ i ].y - this.gamebox.camera.y,
                visibleColliders[ i ].width,
                visibleColliders[ i ].height
            );
        }

        for ( let i = visibleEvents.length; i--; ) {
            this.player.renderLayer.context.fillStyle = Config.colors.blue;
            this.player.renderLayer.context.fillRect(
                visibleEvents[ i ].eventbox.x - this.gamebox.camera.x,
                visibleEvents[ i ].eventbox.y - this.gamebox.camera.y,
                visibleEvents[ i ].eventbox.width,
                visibleEvents[ i ].eventbox.height
            );

            if ( visibleEvents[ i ].isElevation ) {
                this.player.renderLayer.context.fillStyle = Config.colors.blueDark;
                this.player.renderLayer.context.fillRect(
                    visibleEvents[ i ].spacerOne.x - this.gamebox.camera.x,
                    visibleEvents[ i ].spacerOne.y - this.gamebox.camera.y,
                    visibleEvents[ i ].spacerOne.width,
                    visibleEvents[ i ].spacerOne.height
                );
                this.player.renderLayer.context.fillRect(
                    visibleEvents[ i ].spacerTwo.x - this.gamebox.camera.x,
                    visibleEvents[ i ].spacerTwo.y - this.gamebox.camera.y,
                    visibleEvents[ i ].spacerTwo.width,
                    visibleEvents[ i ].spacerTwo.height
                );
            }
        }

        this.player.renderLayer.context.restore();
    }


    getMapId ( type, index ) {
        return `${type}-${this.data.id}-${index}`;
    }


    getRenderbox () {
        const renderBox = this._tileWindow;

        // Floor the camera position to snap to the tile grid (top-left corner)
        renderBox.x = Math.floor( this.camera.x / this.data.tilesize );
        renderBox.y = Math.floor( this.camera.y / this.data.tilesize );
        // Add one tile size to the width and height to ensure we capture all tiles
        // in the camera view (including the top-left corner)
        renderBox.width = this.camera.width + this.data.tilesize;
        renderBox.height = this.camera.height + this.data.tilesize;

        this.getBleed( renderBox );

        const originChanged = renderBox.x !== this._texX || renderBox.y !== this._texY;

        if ( originChanged || this._texturesDirty ) {
            this.getTextures( renderBox, "background" );
            this.getTextures( renderBox, "foreground" );
            this._texX = renderBox.x;
            this._texY = renderBox.y;
            this._texturesDirty = false;
        }

        return renderBox;
    }


    getBleed ( renderBox ) {
        renderBox.bleed.x = -Math.floor( this.camera.x - ( renderBox.x * this.data.tilesize ) );
        renderBox.bleed.y = -Math.floor( this.camera.y - ( renderBox.y * this.data.tilesize ) );

        return renderBox.bleed;
    }


    getTextures ( renderBox, onlyId = null ) {
        const height = ( renderBox.height / this.data.tilesize );
        const width = ( renderBox.width / this.data.tilesize );
        const ret = renderBox.textures;

        for ( const id in this.data.textures ) {
            if ( onlyId && id !== onlyId ) {
                continue;
            }

            for ( let y = 0; y < height; y++ ) {
                const row = ret[ id ][ y ];
                const lookupY = renderBox.y + y;

                if ( this.data.textures[ id ][ lookupY ] ) {
                    let cols = 0;

                    for ( let x = 0; x < width; x++ ) {
                        const lookupX = renderBox.x + x;

                        if ( this.data.textures[ id ][ lookupY ][ lookupX ] ) {
                            const celsCopy = [ ...this.data.textures[ id ][ lookupY ][ lookupX ] ];

                            if ( id === "background" ) {
                                this._tileCoords[ 0 ] = lookupX;
                                this._tileCoords[ 1 ] = lookupY;
                                row[ x ] = this.getActiveTile( this._tileCoords, celsCopy );

                            // Foreground...
                            } else {
                                const overlayCels = this.getOverlayForegroundCels( lookupX, lookupY, celsCopy );

                                row[ x ] = overlayCels.length ? overlayCels : 0;
                            }

                        // Empty textures are represented as 0 in the texture matrix (data)
                        } else {
                            row[ x ] = 0;
                        }

                        cols++;
                    }

                    row.length = cols;

                } else {
                    row.length = 0;
                }
            }
        }

        return ret;
    }


    initOccluders () {
        this.occluders = [];
        this._occluderCelKeys = {};

        const foreground = this.data.textures.foreground;
        const background = this.data.textures.background;

        if ( !foreground || !background ) {
            return;
        }

        const tilesize = this.data.tilesize;
        const fragments = [];

        for ( let y = 0; y < foreground.length; y++ ) {
            const row = foreground[ y ];

            if ( !row ) {
                continue;
            }

            for ( let x = 0; x < row.length; x++ ) {
                const fgCel = row[ x ];
                const bgCel = background[ y ] ? background[ y ][ x ] : 0;

                if ( !Array.isArray( fgCel ) || !Array.isArray( bgCel ) ) {
                    continue;
                }

                for ( let i = 0; i < fgCel.length; i++ ) {
                    if ( this.celInStack( fgCel[ i ], bgCel ) ) {
                        fragments.push({
                            x,
                            y,
                            i,
                            cel: fgCel[ i ],
                            used: false,
                        });
                    }
                }
            }
        }

        const columns = [];

        for ( let i = 0; i < fragments.length; i++ ) {
            const canopy = fragments[ i ];

            if ( canopy.used ) {
                continue;
            }

            const trunkY = canopy.cel[ 1 ] + tilesize;
            let trunk = null;

            for ( let j = 0; j < fragments.length; j++ ) {
                const candidate = fragments[ j ];

                if (
                    !candidate.used &&
                    candidate.x === canopy.x &&
                    candidate.y === canopy.y + 1 &&
                    candidate.cel[ 0 ] === canopy.cel[ 0 ] &&
                    candidate.cel[ 1 ] === trunkY
                ) {
                    trunk = candidate;
                    break;
                }
            }

            if ( !trunk ) {
                continue;
            }

            canopy.used = true;
            trunk.used = true;
            columns.push({
                x: canopy.x,
                canopyY: canopy.y,
                trunkY: trunk.y,
                tilesetX: canopy.cel[ 0 ],
                canopy,
                trunk,
                used: false,
            });
        }

        columns.sort( ( a, b ) => {
            if ( a.canopyY !== b.canopyY ) {
                return a.canopyY - b.canopyY;
            }

            return a.x - b.x;
        });

        for ( let i = 0; i < columns.length; i++ ) {
            const left = columns[ i ];

            if ( left.used ) {
                continue;
            }

            let right = null;

            for ( let j = 0; j < columns.length; j++ ) {
                const candidate = columns[ j ];

                if (
                    !candidate.used &&
                    candidate.canopyY === left.canopyY &&
                    candidate.trunkY === left.trunkY &&
                    candidate.x === left.x + 1 &&
                    candidate.tilesetX === left.tilesetX + tilesize
                ) {
                    right = candidate;
                    break;
                }
            }

            left.used = true;

            const treeFragments = [
                {
                    x: left.canopy.x,
                    y: left.canopy.y,
                    i: left.canopy.i,
                    cel: left.canopy.cel,
                },
                {
                    x: left.trunk.x,
                    y: left.trunk.y,
                    i: left.trunk.i,
                    cel: left.trunk.cel,
                },
            ];

            this.markOccluderCel( left.canopy );
            this.markOccluderCel( left.trunk );

            if ( right ) {
                right.used = true;
                treeFragments.push(
                    {
                        x: right.canopy.x,
                        y: right.canopy.y,
                        i: right.canopy.i,
                        cel: right.canopy.cel,
                    },
                    {
                        x: right.trunk.x,
                        y: right.trunk.y,
                        i: right.trunk.i,
                        cel: right.trunk.cel,
                    }
                );
                this.markOccluderCel( right.canopy );
                this.markOccluderCel( right.trunk );
            }

            treeFragments.sort( ( a, b ) => {
                if ( a.y !== b.y ) {
                    return b.y - a.y;
                }

                if ( a.x !== b.x ) {
                    return b.x - a.x;
                }

                return b.i - a.i;
            });

            this.occluders.push( new MapOccluder({
                fragments: treeFragments,
                baseline: ( left.trunkY + 1 ) * tilesize,
            }, this ) );
        }
    }


    celInStack ( cel, stack ) {
        for ( let i = 0; i < stack.length; i++ ) {
            if ( stack[ i ][ 0 ] === cel[ 0 ] && stack[ i ][ 1 ] === cel[ 1 ] ) {
                return true;
            }
        }

        return false;
    }


    markOccluderCel ( fragment ) {
        this._occluderCelKeys[ `${fragment.x},${fragment.y},${fragment.cel[ 0 ]},${fragment.cel[ 1 ]}` ] = true;
    }


    isOccluderCel ( x, y, cel ) {
        return !!this._occluderCelKeys[ `${x},${y},${cel[ 0 ]},${cel[ 1 ]}` ];
    }


    getOverlayForegroundCels ( x, y, cels ) {
        const overlayCels = [];

        for ( let i = 0; i < cels.length; i++ ) {
            if ( !this.isOccluderCel( x, y, cels[ i ] ) ) {
                overlayCels.push( cels[ i ] );
            }
        }

        return overlayCels;
    }


    spliceActiveTile ( group, coords ) {
        this.getActiveTiles( group ).splice( coords );
    }


    getActiveTiles ( group ) {
        for ( let i = this.activeTiles.length; i--; ) {
            if ( this.activeTiles[ i ].data.group === group ) {
                return this.activeTiles[ i ];
            }
        }

        return null;
    }


    getActiveTileOnCoords ( coords ) {
        for ( let i = this.activeTiles.length; i--; ) {
            if ( this.activeTiles[ i ].isPushed( coords ) ) {
                return this.activeTiles[ i ];
            }
        }

        return null;
    }


    getActiveTile ( celsCoords, celsCopy ) {
        for ( let i = this.animatedTiles.length; i--; ) {
            if ( this.animatedTiles[ i ].isPushed( celsCoords ) ) {
                // The first frame of the animated tile will always at the end of the celsCopy array
                // Here we push the current frame of the animated tile to the end of the celsCopy array
                return [ ...celsCopy, this.animatedTiles[ i ].getTile() ];
            }
        }

        // No animated tile found, return the original celsCopy
        return celsCopy;
    }


    getEvent ( coords ) {
        for ( let i = this.events.length; i--; ) {
            if ( this.events[ i ].data.coords[ 0 ] === coords[ 0 ] && this.events[ i ].data.coords[ 1 ] === coords[ 1 ] ) {
                return this.events[ i ];
            }
        }

        return null;
    }


    getEmptyTile ( coords, layer = "background" ) {
        return this.data.textures[ layer ][ coords[ 1 ] ][ coords[ 0 ] ];
    }


    addAllSprite ( sprite ) {
        if ( sprite && this.allSprites.indexOf( sprite ) === -1 ) {
            this.allSprites.push( sprite );
        }
    }


    removeAllSprite ( sprite ) {
        if ( sprite && this.allSprites.indexOf( sprite ) !== -1 ) {
            this.allSprites.splice( this.allSprites.indexOf( sprite ), 1 );
        }
    }


    addOffgridTile ( tilebox ) {
        if ( tilebox && this.offgridTiles.indexOf( tilebox ) === -1 ) {
            tilebox.goOffGrid();;
            this.offgridTiles.push( tilebox );
        }
    }


    removeOffgridTile ( tilebox ) {
        if ( tilebox && this.offgridTiles.indexOf( tilebox ) !== -1 ) {
            this.offgridTiles.splice( this.offgridTiles.indexOf( tilebox ), 1 );
        }
    }


    addObject ( type, obj ) {
        this[ type ].push( obj );
        this.addAllSprite( obj );
    }


    killObject ( type, obj ) {
        if ( this[ type ].indexOf( obj ) !== -1 ) {
            this[ type ].splice( this[ type ].indexOf( obj ), 1 );
            this.removeAllSprite( obj );
            this.gamebox.removeCollision( type, obj );
            obj.destroy();
            obj = null;
        }
    }


    spawnObject ( ref, mapId, { fx = true, ...props } = {} ) {
        this.spawnpool.splice( this.spawnpool.indexOf( ref ), 1 );

        if ( props ) {
            for ( const key in props ) {
                ref.data[ key ] = props[ key ];
            }
        }

        let obj = null;

        // TODO: Support enemies, doors etc...

        switch ( ref.type ) {
            case "npc":
                obj = new NPC( ref.data, this, mapId );
                this.addObject( "npcs", obj );
                break;
            case "item":
                obj = new KeyItem( ref.data, this, mapId );
                this.addObject( "items", obj );
                break;
        }

        if ( fx ) {
            this.mapFX.smokeObject( obj );
            this.player.gameaudio.hitSound( Config.sounds.SMASH );
        }
    }


    getSpawnpoolObject ( checkFlag ) {
        for ( let i = this.spawnpool.length; i--; ) {
            if ( this.spawnpool[ i ].data.spawn.quest.checkFlag.key === checkFlag ) {
                return this.spawnpool[ i ];
            }
        }

        return null;
    }


    handleQuestFlagCheck ( checkFlag, options = undefined ) {
        for ( let i = this.spawnpool.length; i--; ) {
            const { data, mapId } = this.spawnpool[ i ];
            const { key, value } = data.spawn.quest.checkFlag;

            if ( key === checkFlag && this.gamequest.checkQuest( key, value ) ) {
                this.gamequest.completeQuest( key );
                this.spawnObject( this.spawnpool[ i ], mapId, options );
                break;
            }
        }
    }
}
