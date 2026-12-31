/** @import { Box, TextureCell } from "./types.js" */

import Config from "./Config";
import Hero from "./sprites/Hero";



const Utils = {
    dev () {
        return /^file:|^http:\/\/(localhost|127\.0\.0\.1)/.test( window.location.href );
    },


    log ( ...args ) {
        if ( Utils.dev() ) {
            console.log.apply( console, ["[2dk]", ...args] );
        }
    },


    func ( fn ) {
        return typeof fn === "function";
    },


    def ( el ) {
        return el !== undefined && el !== null;
    },


    error ( ...args ) {
        if ( Utils.dev() ) {
            console.error.apply( console, args );
        }
    },


    merge ( base, pr, f ) {
        base = structuredClone( base );
        pr = structuredClone( pr );

        for ( const i in pr ) {
            if ( !base[ i ] || f ) {
                base[ i ] = pr[ i ];
            }
        }

        return base;
    },


    contains ( box1, box2 ) {
        if (
            ( box2.x + box2.width ) <= ( box1.x + box1.width ) &&
            box2.x >= box1.x &&
            ( box2.y + box2.height ) <= ( box1.y + box1.height ) &&
            box2.y >= box1.y
        ) {
            return true;
        }

        return false;
    },


    overlaps ( box1, box2, tolerance = 0 ) {
        return (
            (box1.x + tolerance) < (box2.x + box2.width - tolerance) &&
            (box1.x + box1.width - tolerance) > (box2.x + tolerance) &&
            (box1.y + tolerance) < (box2.y + box2.height - tolerance) &&
            (box1.height + box1.y - tolerance) > (box2.y + tolerance)
        );
    },


    /**
     * @param {Box} box1
     * @param {Box} box2
     * @param {number} [tolerance=0]
     * @param {Box|null} [out=null]
     * @returns {Box|false}
     */
    collide ( box1, box2, tolerance = 0, out = null ) {
        if ( this.overlaps( box1, box2, tolerance ) ) {
            /** @type {Box} */
            const collides = out || { x: 0, y: 0, width: 0, height: 0 };

            // box1.x1 snapped to ZERO
            collides.x = Math.max( 0, ( box1.x - box2.x ) );
            // box1.y1 snapped to ZERO
            collides.y = Math.max( 0, ( box1.y - box2.y ) );
            // box1.x2 snapped to BOX2.WIDTH
            collides.width = ( Math.min( box2.width, ( ( box1.x - box2.x ) + box1.width ) ) ) - ( Math.max( 0, ( box1.x - box2.x ) ) );
            // box1.y2 snapped to BOX2.HEIGHT
            collides.height = ( Math.min( box2.height, ( ( box1.y - box2.y ) + box1.height ) ) ) - ( Math.max( 0, ( box1.y - box2.y ) ) );

            return collides;
        }

        return false;
    },


    getCollisionAmount ( box1, box2 ) {
        return ( box1.width * box1.height ) / ( box2.width * box2.height ) * 100;
    },


    getTotalCollisionAmount ( tiles ) {
        return Math.ceil( tiles.reduce(( acc, tile ) => {
            return acc + tile.amount;
        }, 0 ) );
    },


    getMostCollidingTile ( tiles ) {
        return tiles.reduce(( acc, tile ) => {
            if ( !acc ) {
                return tile;
            }

            return tile.amount > acc.amount ? tile : acc;
        }, null );
    },


    updatePerceptionBox ( position, width, height, tileSize, perceptionBox ) {
        const topLeftX = Math.floor( position.x / tileSize );
        const topLeftY = Math.floor( position.y / tileSize );
        const bottomRightX = Math.floor( ( position.x + width ) / tileSize );
        const bottomRightY = Math.floor( ( position.y + height ) / tileSize );

        // Tilebox is so we can narrow the scope of texture checks with getNearestEmptyTiles()
        perceptionBox.tileBox.x = topLeftX - 1;
        perceptionBox.tileBox.y = topLeftY - 1;
        perceptionBox.tileBox.width = bottomRightX - topLeftX + 3;
        perceptionBox.tileBox.height = bottomRightY - topLeftY + 3;

        // NOTE: Not in use but we'll need a REAL perception box for aggro logic later...
        // Hitbox is so we can narrow the scope of collision checks for everything else
        // Also the hitbox is a consistent area around the sprite whereas the tilebox shifts slightly depending on how position snaps to tiles
        // const hitBox = {
        //     x: position.x - tileSize,
        //     y: position.y - tileSize,
        //     width: width + tileSize * 2,
        //     height: height + tileSize * 2,
        // };
    },


    getPushDestination ( dir, pos, distance ) {
        const destination = {};

        switch ( dir ) {
            case "left":
                destination.x = pos.x - distance;
                destination.y = pos.y;
                break;
            case "right":
                destination.x = pos.x + distance;
                destination.y = pos.y;
                break;
            case "up":
                destination.x = pos.x;
                destination.y = pos.y - distance;
                break;
            case "down":
                destination.x = pos.x;
                destination.y = pos.y + distance;
                break;
        }

        return destination;
    },


    getNextPushPosition ( dir, pos, speed = 2 ) {
        const poi = {
            x: pos.x,
            y: pos.y,
            z: pos.z ?? 0,
        };

        switch ( dir ) {
            case "left":
                poi.x -= speed;
                break;
            case "right":
                poi.x += speed;
                break;
            case "up":
                poi.y -= speed;
                break;
            case "down":
                poi.y += speed;
                break;
        }

        return poi;
    },


    getPushedCollision ( gamebox, poi, sprite ) {
        const collision = gamebox._pushedCollisionScratch;
        const result = gamebox._pushedResultScratch;

        collision.map = gamebox.checkMap( poi, sprite );
        collision.npc = gamebox.checkNPC( poi, sprite );
        collision.enemy = gamebox.checkEnemy( poi, sprite );
        collision.tiles = gamebox.checkTiles( poi, sprite );
        collision.doors = gamebox.checkDoor( poi, sprite );
        collision.camera = gamebox.checkCamera( poi, sprite );
        collision.empty = gamebox.checkEmpty( poi, sprite );

        result.collision = collision;
        result.isCollision = (
            collision.map ||
            collision.npc ||
            collision.enemy ||
            collision.doors ||
            collision.camera ||
            this.canTileStop( collision )
        );

        return result;
    },


    isHero ( sprite ) {
        return sprite instanceof Hero;
    },


    // Common non-hero tile stop logic
    canTileStop ( collision ) {
        const { tiles, empty } = collision;

        if ( empty && empty.length ) {
            return true;
        }

        const stopTiles = tiles && tiles.action.filter( ( tile ) => {
            return tile.fall || tile.swim || tile.stop;
        });

        if ( stopTiles && stopTiles.length ) {
            return true;
        }

        return false;
    },


    /*
    ctx.drawImage(
        img/cvs,
        mask-x,
        mask-y,
        mask-width,
        mask-height,
        x-position,
        y-position,
        width,
        height
    )
    */
    drawTileCel ( context, image, tileSize, gridSize, mx, my, px, py, bleed = null ) {
        const bleedX = bleed?.x ?? 0;
        const bleedY = bleed?.y ?? 0;

        context.drawImage(
            image,
            mx,
            my,
            tileSize,
            tileSize,
            ( px * gridSize ) + bleedX,
            ( py * gridSize ) + bleedY,
            gridSize,
            gridSize
        );
    },


    /**
     * Draw one map cell. `tile` is `0` or a stack of tileset pixel coords.
     * @param {CanvasRenderingContext2D} context
     * @param {CanvasImageSource} image
     * @param {TextureCell} tile
     * @param {number} tileSize
     * @param {number} gridSize
     * @param {number} x
     * @param {number} y
     * @param {{x?: number, y?: number}|null} [bleed=null]
     */
    drawMapTile ( context, image, tile, tileSize, gridSize, x, y, bleed = null ) {
        // Position has tiles: Array[Array[x, y], Array[x, y]]
        if ( Array.isArray( tile ) ) {
            for ( let i = 0, len = tile.length; i < len; i++ ) {
                this.drawTileCel(
                    context,
                    image,
                    tileSize,
                    gridSize,
                    tile[ i ][ 0 ],
                    tile[ i ][ 1 ],
                    x,
                    y,
                    bleed
                );
            }

        // Position has no tile: 0
        } else if ( bleed === null ) {
            context.clearRect(
                ( x * gridSize ),
                ( y * gridSize ),
                gridSize,
                gridSize
            );
        }
    },


    /**
     * @param {CanvasRenderingContext2D} context
     * @param {CanvasImageSource} image
     * @param {TextureCell[][]} textures
     * @param {number} tileSize
     * @param {number} gridSize
     * @param {{x?: number, y?: number}|null} [bleed=null]
     */
    drawMapTiles ( context, image, textures, tileSize, gridSize, bleed = null ) {
        for ( let y = textures.length; y--; ) {
            const row = textures[ y ];

            for ( let x = row.length; x--; ) {
                const tile = row[ x ];

                this.drawMapTile( context, image, tile, tileSize, gridSize, x, y, bleed );
            }
        }
    },


    /*
     * Get the surrounding tiles of a tile at coords
     * 
     * -------------
     * |   |   |   |
     * -------------
     * |   | x |   |
     * -------------
     * |   |   |   |
     * -------------
     * 
     */
    getSurroundingTileCoords ( coords ) {
        return {
            topLeft: {
                x: coords[ 0 ] - 1,
                y: coords[ 1 ] - 1,
            },
            top: {
                x: coords[ 0 ],
                y: coords[ 1 ] - 1,
            },
            topRight: {
                x: coords[ 0 ] + 1,
                y: coords[ 1 ] - 1,
            },
            left: {
                x: coords[ 0 ] - 1,
                y: coords[ 1 ],
            },
            right: {
                x: coords[ 0 ] + 1,
                y: coords[ 1 ],
            },
            bottomLeft: {
                x: coords[ 0 ] - 1,
                y: coords[ 1 ] + 1,
            },
            bottom: {
                x: coords[ 0 ],
                y: coords[ 1 ] + 1,
            },
            bottomRight: {
                x: coords[ 0 ] + 1,
                y: coords[ 1 ] + 1,
            }
        };
    },


    random  ( min, max ) {
        return Math.floor( Math.random() * ( max - min + 1 ) ) + min;
    },


    getDirectionFromAngle ( angle ) {
        if ( angle >= -Math.PI / 4 && angle < Math.PI / 4 ) {
            return "right";

        } else if ( angle >= Math.PI / 4 && angle < 3 * Math.PI / 4 ) {
            return "down";

        } else if ( angle >= -3 * Math.PI / 4 && angle < -Math.PI / 4 ) {
            return "up";

        } else {
            return "left";
        }
    },


    areSpritesInRange ( sprite1, sprite2, range ) {
        return this.getDistance( sprite1.center, sprite2.center ) <= range;
    },


    canSpriteInteractWithNPCByLayer ( sprite, npc ) {
        return (
            npc.layer === sprite.layer ||
            (
                sprite.layer === Config.layers.ELEVATION &&
                sprite.elevation &&
                sprite.elevation.event &&
                sprite.elevation.event.checkElevationAccessToSprite( npc.position, npc )
            )
        );
    },


    padTime ( unit ) {
        return unit.toString().padStart( 2, "0" );
    },


    convertMS( ms ) {
        let seconds = Math.floor( ms / 1000 );
        let minute = Math.floor( seconds / 60 );
        seconds = seconds % 60;
        let hour = Math.floor( minute / 60 );
        minute = minute % 60;
        const day = Math.floor( hour / 24 );
        hour = hour % 24;
        const formatted = `${this.padTime( hour )}:${this.padTime( minute )}:${this.padTime( seconds )}`;

        return {
            day,
            hour,
            minute,
            seconds,
            formatted,
        };
    },


    // From Akihabara helpers:


    // https://github.com/Akihabara/akihabara/blob/master/src/helpers.js#L103
    limit  ( v, min, max ) {
        if ( v < min ) {
            return min;

        } else {
            if ( v > max ) {
                return max;

            } else {
                return v;
            }
        }
    },


    goToZero ( v ) {
        return ( v ? v - ( v / Math.abs( v ) ) : 0 );
    },

	upAndDown ( counter, max ) {
		if ( ( counter % max ) > ( max / 2 ) ) {
			return max - ( counter % max );
		} else {
			return ( counter % max );
		}
	},


    // From Akihabara trigo:


    // https://github.com/Akihabara/akihabara/blob/master/src/trigo.js#L34
    getDistance ( p1, p2 ) {
        return Math.sqrt( Math.pow( p2.x - p1.x, 2 ) + Math.pow( p2.y - p1.y, 2 ) );
    },
};



export default Utils;
