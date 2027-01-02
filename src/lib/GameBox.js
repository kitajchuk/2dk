import Utils from "./Utils";
import Config from "./Config";
import Loader from "./Loader";
import Dialogue from "./Dialogue";
import Map from "./maps/Map";
import MapEvent from "./maps/MapEvent";
import Hero from "./sprites/Hero";
import Companion from "./sprites/Companion";
import GameQuest from "./GameQuest";
import GameStorage from "./GameStorage";
import ItemDrop from "./sprites/ItemDrop";
import KeyItemDrop from "./sprites/KeyItemDrop";
import HUD from "./HUD";
import Camera from "./Camera";
import RenderQueue from "./RenderQueue";



/**
 * Active play session: map, hero, camera, collision, and persistence.
 */
export default class GameBox {
    /**
     * @param {import("./Player.js").default} player
     */
    constructor ( player ) {
        this.player = player;
        this.dropin = false;
        this.panning = false;
        this.mapChangeEvent = null;

        // Quest, render queue
        const quests = this.player.query.nostorage ?
            undefined :
            this.player.gamestorage.get( "quests" );
        this.gamequest = new GameQuest( this, quests );
        this.renderQueue = new RenderQueue( this );

        // Dialogues
        this.dialogue = new Dialogue( this );

        // Sounds
        this.currentMusic = null;

        // Camera
        this.camera = new Camera( this );
        
        // GameStorage map needs to be handled up front to load the correct data
        const mapId = this.player.query.nostorage ?
            this.player.heroData.map :
            this.player.gamestorage.get( "map" ) || this.player.heroData.map;
        const initMapData = Loader.cash( mapId );
        const initHeroData = structuredClone( this.player.heroData );

        // Map
        this.map = new Map( initMapData, this );

        // Collision groups
        this.collision = {
            colliders: [],
            events: [],
            activeTiles: [],
            items: [],
            npcs: [],
            doors: [],
            enemies: [],
        };
        this._collideScratch = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
        };
        this._tileCheckboxScratch = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
        };
        this._tilesScratch = this.createTileCollisionScratch();
        this._attackTilesScratch = this.createTileCollisionScratch();
        this._jumpCollisionResultScratch = {
            collision: null,
            isElevationCollider: false,
        };
        this._emptyTilesScratch = [];
        this._emptyTilePool = [];
        this._touchedEmptyScratch = [];
        this._touchedEmptyPool = [];
        this._eventOptsScratch = {
            dirCheck: false,
        };
        this._emptyCollisionsScratch = {};
        this._elevationCollisionScratch = {
            map: false,
            event: false,
            tiles: false,
            door: false,
            doors: false,
            item: false,
            empty: false,
            camera: false,
            enemy: false,
            npc: false,
            hero: false,
        };
        this._elevationResultScratch = {
            collision: this._elevationCollisionScratch,
            isMapCollision: false,
            isElevationEvent: false,
            wasElevationEvent: false,
            isElevationCollider: false,
        };
        this._pushedCollisionScratch = {
            map: false,
            npc: false,
            enemy: false,
            tiles: false,
            doors: false,
            camera: false,
            empty: false,
        };
        this._pushedResultScratch = {
            collision: this._pushedCollisionScratch,
            isCollision: false,
        };
        this._grabTileScratch = this.createTileMatchScratch();
        this._perceptionScratch = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
        };
        this.renderBox = {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
        };
        this.getRenderBox();

        // Hero
        initHeroData.spawn = initMapData.spawn[ initHeroData.spawn ];
        this.dropin = initHeroData.spawn?.dropin ?? false;
        this.hero = new Hero( initHeroData, this.map );
        this.map.addAllSprite( this.hero );
        this.seedStorage();
        this.seedQuery();

        // HUD
        this.hud = new HUD( this );

        // Sounds
        for ( const id in this.player.data.sounds ) {
            this.player.gameaudio.addSound({
                id,
                src: this.player.data.sounds[ id ],
                channel: "sfx",
            });
        }

        // Companion?
        const companionData = this.player.query.nostorage ?
            undefined :
            this.player.gamestorage.get( "companion" );
        if ( companionData ) {
            this.spawnCompanion( companionData, {
                x: this.hero.position.x,
                y: this.hero.position.y,
            } );
        }

        this.initMap();
    }


    destroy () {
        this.clear();
        this.hud.reset();
        this.hero.destroy();
        this.companion?.destroy();
        this.map.destroy();
        this.dialogue.destroy();
    }


    clear () {
        this.renderQueue.clear();
        this.player.clear();
    }


    draw ( ...args ) {
        this.player.renderLayer.context.drawImage( ...args );
    }


    resetTransform () {
        this.player.renderLayer.context.setTransform( 1, 0, 0, 1, 0, 0 );
    }


    pause ( paused ) {
        if ( paused ) {
            this.player.gameaudio.stopSound( this.currentMusic );

        } else {
            this.player.gameaudio.playSound( this.currentMusic );
        }
    }


/*******************************************************************************
* Rendering
* Order is: blit, update, render
*******************************************************************************/
    blit ( elapsed ) {
        // blit hero
        this.hero.blit( elapsed );

        // blit companion
        if ( this.companion ) {
            this.companion.blit( elapsed );
        }

        // blit map
        this.map.blit( elapsed );
    }


    update () {
        // Reset dropin flag if the hero is on the ground
        if ( this.dropin && this.hero.isOnGround() ) {
            this.dropin = false;
        }

        // update gamebox (camera)
        this.camera.update();

        // update collision groups
        this.scan();

        // update hero
        this.hero.update();

        // update companion
        if ( this.companion ) {
            this.companion.update();
        }

        // update map
        this.map.update();
    }


    render () {
        // Clear canvas and render queue
        this.clear();

        // render map
        this.map.render();

        // render render queue
        this.renderQueue.render();

        // Visual event debugging....
        if ( this.player.query.debug ) {
            this.map.renderDebug();
        }

        // render HUD
        this.hud.render();
    }


    // Pre-determine collision groups once per frame
    scan () {
        // Pre-calculate the render box for collision checks
        this.getRenderBox();

        // Update collision groups for use in collision checks
        this.getVisibleColliders( this.collision.colliders );
        this.getVisibleEvents( this.collision.events );
        this.getVisibleActiveTiles( this.collision.activeTiles );
        this.getVisibleItems( this.collision.items );
        this.getVisibleNPCs( "npcs", this.collision.npcs );
        this.getVisibleNPCs( "doors", this.collision.doors );
        this.getVisibleNPCs( "enemies", this.collision.enemies );
    }


    resetCollisionGroups () {
        this.collision.colliders.length = 0;
        this.collision.events.length = 0;
        this.collision.activeTiles.length = 0;
        this.collision.items.length = 0;
        this.collision.npcs.length = 0;
        this.collision.doors.length = 0;
        this.collision.enemies.length = 0;
    }


    // Remove if the object is not in the map -- e.g. "stale object reference bug"
    // This is possible because the gamebox calls scan() from update() to pre-determine collision groups
    // Example: An item drop can "kill itself" if it times out but the hero can collide with the stale reference (TopView.handleHeroItem())
    // This was resulting in a second call to Map.killObject() in which we'd call splice(-1, 1) because it was already removed from the array
    // So we also added a safeguard in the Map.killObject() method so we don't try to remove it again if it's already been removed
    // And Map.killObject() also removes the object from the collision array so we don't need to do that here (e.g. calls THIS method)
    removeCollision ( type, obj ) {
        if ( this.collision[ type ] && this.collision[ type ].indexOf( obj ) !== -1 ) {
            this.collision[ type ].splice( this.collision[ type ].indexOf( obj ), 1 );
        }
    }


    checkElevationCollision ( poi, sprite, collisions = this._emptyCollisionsScratch, eventOpts = this._eventOptsScratch, elevationOpts = undefined ) {
        const checkFunc = Utils.isHero( sprite  ) ? "checkEvents" : "checkEventsNPC";
        const collision = this._elevationCollisionScratch;
        const result = this._elevationResultScratch;

        collision.map = this.checkMap( poi, sprite );
        collision.event = this[ checkFunc ]( poi, sprite, eventOpts );
        collision.tiles = false;
        collision.door = false;
        collision.doors = false;
        collision.item = false;
        collision.empty = false;
        collision.camera = false;
        collision.enemy = false;
        collision.npc = false;
        collision.hero = false;

        const { 
            isElevationEvent,
            wasElevationEvent,
            isElevationCollider,
        } = sprite.handleElevation( poi, collision, elevationOpts );

        for ( const key in collisions ) {
            collision[ key ] = collisions[ key ];
        }

        // This check allows the sprite to handle tile collsion IF they are actively on the spacer boxes for the elevation event
        collision.tiles = !sprite.elevation || sprite.elevation && sprite.elevation.event.checkElevationAccess( poi, sprite )
            ? this.checkTiles( poi, sprite )
            : false;

        result.collision = collision;
        result.isMapCollision = collision.map && !isElevationCollider;
        result.isElevationEvent = isElevationEvent;
        result.wasElevationEvent = wasElevationEvent;
        result.isElevationCollider = isElevationCollider;

        return result;
    }


    checkJumpCollision ( poi, sprite, eventOpts = this._eventOptsScratch ) {
        const collision = this._elevationCollisionScratch;
        const result = this._jumpCollisionResultScratch;

        collision.map = this.checkMap( poi, sprite );
        collision.event = this.checkEvents( poi, sprite, eventOpts );
        collision.tiles = false;
        collision.door = false;
        collision.doors = false;
        collision.item = false;
        collision.empty = false;
        collision.camera = false;
        collision.enemy = false;
        collision.npc = false;
        collision.hero = false;

        const { isElevationCollider } = sprite.handleElevation( poi, collision );

        collision.door = this.checkDoor( poi, sprite );
        collision.camera = this.checkCamera( poi, sprite ) && !this.panning;
        collision.enemy = this.checkEnemy( poi, sprite );
        collision.npc = this.checkNPC( poi, sprite );

        // This check allows the sprite to handle tile collsion IF they are actively on the spacer boxes for the elevation event
        collision.tiles = !sprite.elevation || sprite.elevation && sprite.elevation.event.checkElevationAccess( poi, sprite )
            ? this.checkJumpTiles( poi, sprite )
            : false;

        result.collision = collision;
        result.isElevationCollider = isElevationCollider;

        return result;
    }


/*******************************************************************************
* GamePad Inputs
* Should all be handled in plugin GameBox
*******************************************************************************/
    pressD () {}
    releaseD () {}
    pressA () {}
    holdA () {}
    releaseA () {}
    releaseHoldA () {}
    pressB () {}
    holdB () {}
    releaseB () {}
    releaseHoldB () {}


/*******************************************************************************
* Hero logic
* This is the main entry point for hero logic
* Should be handled in plugin GameBox
* Needs to apply the rest of the sprite stack after hero.update()
* See applyHero() below to see what that does
*******************************************************************************/
    handleHero ( poi, dir ) {}


    applyHero ( poi, dir ) {
        // Apply position
        this.hero.applyPosition( poi, dir );
        this.hero.applyPriority();

        // Apply offset
        this.hero.applyOffset();

        // Apply the sprite animation cycle
        this.hero.applyCycle();
    }


/*******************************************************************************
* Sprite utilities
*******************************************************************************/
    spawnCompanion ( data, spawn ) {
        const companionData = this.player.getMergedData({
            ...data,
            spawn,
        }, "npcs" );

        this.companion = new Companion( companionData, this.hero );
        this.map.addAllSprite( this.companion );
    }


    despawnCompanion () {
        this.companion.destroy();
        this.map.removeAllSprite( this.companion );
        this.companion = null;
    }


    checkCompanion ( id ) {
        return this.companion && this.companion.data.id === id;
    }


    itemDrop ( id, position, props = {} ) {
        let drops = structuredClone( this.player.data.drops[ id ] );

        // Only drop magic if the hero has the magic powder
        if ( !this.hero.hasMagic() ) {
            drops = drops.filter( ( drop ) => {
                const item = this.player.data.items.find( ( item ) => item.id === drop.id );
                return item.stat ? item.stat.key !== "magic" : true;
            });
        }

        const drop = drops[ Utils.random( 0, drops.length - 1 ) ];
        const chance = Utils.random( 0, 100 );

        if ( !Utils.def( drop.chance ) || chance <= drop.chance ) {
            const data = this.player.getMergedData({
                id: drop.id,
                ...props,
            }, "items" );
            const spawn = {
                x: position.x + ( this.map.data.tilesize / 2 ) - ( data.width / 2 ),
                y: position.y + ( this.map.data.tilesize / 2 ) - ( data.height / 2 ),
            };
    
            this.map.addObject( "items", new ItemDrop( spawn, data, this.map ) );
        }
    }


    keyItemDrop ( dropItem, position, checkFlag, props = {} ) {
        const data = this.player.getMergedData({
            id: dropItem.id,
            dialogue: dropItem.dialogue,
            ...props,
        }, "items" );
        const spawn = {
            x: position.x + ( this.map.data.tilesize / 2 ) - ( data.width / 2 ),
            y: position.y + ( this.map.data.tilesize / 2 ) - ( data.height / 2 ),
        };
        this.map.addObject( "items", new KeyItemDrop( spawn, data, this.map, checkFlag ) );
    }


    seedQuery () {
        if ( this.player.query.status ) {
            this.hero.applyStatus( this.player.query.status );
        }

        if ( this.player.query.items ) {
            const items = this.player.query.items.split( "," );
            
            for ( let i = items.length; i--; ) {
                const itemId = items[ i ];

                // Doesn't support mapId which is defined by NPCs so this is PURELY for debugging / testing
                this.hero.giveItem( itemId, undefined, { skipItemGet: true } );
            }
        }
    }


    seedItem ( id ) {
        this.hero.giveItem( id );
        this.hero.stillTimer = 0;
        this.hero.itemGet = null;
        this.hero.face( this.hero.dir );
    }


    /**
     * Restore persisted hero state. A stored health of 0 is treated as a living save.
     */
    seedStorage () {
        if ( this.player.query.nostorage ) {
            return;
        }

        for ( const prop of GameStorage.heroProps ) {
            this.hero[ prop ] = this.player.gamestorage.get( prop ) ?? this.hero[ prop ];

            // Apply elevation flag if we're on that layer
            if ( prop === "layer" && this.hero.layer === Config.layers.ELEVATION ) {
                this.seedElevation();
            }

            // Apply status present so it will apply the status effects correctly
            if ( prop === "status" && this.hero.status ) {
                this.hero.applyStatus( this.hero.status );
            }

            // Apply weapon projectile if present in items
            if ( prop === "items" ) {
                this.hero.weaponProjectile = this.hero.getWeaponProjectile() ?? null;
            }
        }

        // A stored health of 0 is not a living save.
        if ( this.hero.health <= 0 ) {
            this.hero.health = this.hero.getMaxHealth();
        }
    }


    seedElevation () {
        // This should be safe since the hero layer cannot be "elevation" unless ON an elevation event
        for ( let i = this.map.data.events.length; i--; ) {
            if ( this.map.data.events[ i ].type !== Config.events.ELEVATION ) {
                continue;
            }

            const event = new MapEvent( this.map.data.events[ i ], this.map );

            if ( event.checkCollision( this.hero.position, this.hero, false ) ) {
                this.hero.elevation = {
                    event,
                };
            }
        }
    }


/*******************************************************************************
* Collision checks
* Can all be handled in plugin GameBox
*******************************************************************************/
    getRenderBox () {
        // Expand the camera scope for collision checks so that NPCs don't get collision
        // locked when they are partially off-screen (2 tiles on each side)
        //  +-----------------------------+
        //  |    [ ][ ][ ][ ][ ][ ][ ]    |
        //  |    [ ][ ][ ][ ][ ][ ][ ]    |
        //  |    [ ][ ][■■■■■■■][ ][ ]    |
        //  |    [ ][ ][■■■■■■■][ ][ ]    |
        //  |    [ ][ ][■■■■■■■][ ][ ]    |
        //  |    [ ][ ][ ][ ][ ][ ][ ]    |
        //  |    [ ][ ][ ][ ][ ][ ][ ]    |
        //  +-----------------------------+
        this.renderBox.x = this.camera.x - this.map.data.tilesize * 2;
        this.renderBox.y = this.camera.y - this.map.data.tilesize * 2;
        this.renderBox.width = this.camera.width + ( this.map.data.tilesize * 4 );
        this.renderBox.height = this.camera.height + ( this.map.data.tilesize * 4 );

        return this.renderBox;
    }


    getVisibleColliders ( colliders = [] ) {
        colliders.length = 0;

        const range = this.map.getSpatialRange( this.renderBox );

        for ( let y = range.y0; y <= range.y1; y++ ) {
            for ( let x = range.x0; x <= range.x1; x++ ) {
                const bucket = this.map._colliderBuckets[ y ][ x ];

                for ( let i = bucket.length; i--; ) {
                    if ( Utils.overlaps( this.renderBox, bucket[ i ] ) ) {
                        colliders.push( bucket[ i ] );
                    }
                }
            }
        }

        return colliders;
    }


    getVisibleEvents ( events = [] ) {
        events.length = 0;

        for ( let i = this.map.events.length; i--; ) {
            if ( Utils.overlaps( this.renderBox, this.map.events[ i ].eventbox ) ) {
                events.push( this.map.events[ i ] );
            }
        }

        return events;
    }


    getVisibleNPCs ( type = "npcs", npcs = [] ) {
        npcs.length = 0;

        for ( let i = this.map[ type ].length; i--; ) {
            if ( Utils.overlaps( this.renderBox, this.map[ type ][ i ].getFullbox() ) ) {
                npcs.push( this.map[ type ][ i ] );
            }
        }

        return npcs;
    }


    getVisibleItems ( items = [] ) {
        items.length = 0;

        for ( let i = this.map.items.length; i--; ) {
            if ( Utils.overlaps( this.renderBox, this.map.items[ i ].getFullbox() ) ) {
                items.push( this.map.items[ i ] );
            }
        }

        return items;
    }


    getVisibleActiveTiles ( activeTiles = [] ) {
        activeTiles.length = 0;

        const range = this.map.getSpatialRange( this.renderBox );
        const stamp = ++this.map._tileScanId;

        for ( let y = range.y0; y <= range.y1; y++ ) {
            for ( let x = range.x0; x <= range.x1; x++ ) {
                const cell = this.map._tileGrid[ y ][ x ];

                for ( let i = cell.length; i--; ) {
                    const tilebox = cell[ i ];
                    const instance = tilebox.activeTiles;

                    if ( instance._scanId === stamp ) {
                        continue;
                    }

                    if ( Utils.overlaps( this.renderBox, tilebox ) ) {
                        instance._scanId = stamp;
                        activeTiles.push( instance );
                    }
                }
            }
        }

        for ( let i = this.map.offgridTiles.length; i--; ) {
            const tilebox = this.map.offgridTiles[ i ];
            const instance = tilebox.activeTiles;

            if ( instance._scanId === stamp ) {
                continue;
            }

            if ( Utils.overlaps( this.renderBox, tilebox ) ) {
                instance._scanId = stamp;
                activeTiles.push( instance );
            }
        }

        return activeTiles;
    }


    createTileMatchScratch () {
        return {
            action: false,
            attack: false,
            camera: false,
            amount: 0,
            tilebox: null,
            collides: {
                x: 0,
                y: 0,
                width: 0,
                height: 0,
            },
            instance: null,
            coord: null,
            group: null,
            jump: false,
            fall: false,
            swim: false,
            push: false,
            lift: false,
            switch: false,
            stop: false,
        };
    }


    createTileCollisionScratch () {
        return {
            action: [],
            attack: [],
            passive: [],
            _matchPool: [],
            _matchCount: 0,
        };
    }


    copyTileMatch ( source, target ) {
        target.action = source.action;
        target.attack = source.attack;
        target.camera = source.camera;
        target.amount = source.amount;
        target.tilebox = source.tilebox;
        target.collides.x = source.collides.x;
        target.collides.y = source.collides.y;
        target.collides.width = source.collides.width;
        target.collides.height = source.collides.height;
        target.instance = source.instance;
        target.coord = source.coord;
        target.group = source.group;
        target.jump = source.jump;
        target.fall = source.fall;
        target.swim = source.swim;
        target.push = source.push;
        target.lift = source.lift;
        target.switch = source.switch;
        target.stop = source.stop;

        return target;
    }


    storeGrabTile ( grabTile ) {
        const tile = this.copyTileMatch( grabTile, this._grabTileScratch );
        // Throw is armed on this reused scratch after the first A release.
        // A new grab must start unarmed or the next lift throws immediately.
        tile.throw = false;
        return tile;
    }


    // In certain maps there can be many empty tiles that are not accessible
    // To avoid checking every single tile in the render box, we only check the tiles within the sprite's perception box
    getNearestEmptyTiles ( sprite ) {
        const tiles = this._emptyTilesScratch;
        let tileCount = 0;

        tiles.length = 0;

        if ( !this.map.renderBox ) {
            return tiles;
        }

        const { tileBox } = sprite.perceptionBox;

        for ( let y = tileBox.y; y < tileBox.y + tileBox.height; y++ ) {
            for ( let x = tileBox.x; x < tileBox.x + tileBox.width; x++ ) {
                // Using optional chaining to check if the tile exists so we don't have to handle "in map bounds" type logic
                const isEmpty = this.map.data.textures.background[ y ]?.[ x ] === 0;

                if ( isEmpty ) {
                    let tile = this._emptyTilePool[ tileCount ];

                    if ( !tile ) {
                        tile = {
                            x: 0,
                            y: 0,
                            width: 0,
                            height: 0,
                        };
                        this._emptyTilePool[ tileCount ] = tile;
                    }

                    tile.x = x * this.map.data.tilesize;
                    tile.y = y * this.map.data.tilesize;
                    tile.width = this.map.data.tilesize;
                    tile.height = this.map.data.tilesize;
                    tiles.push( tile );
                    tileCount++;
                }
            }
        }

        return tiles;
    }


    getNormalizedLookbox ( poi, sprite ) {
        // Ad-hoc "sprite" object with { x, y, width, height }
        // See Hero.handleAttackFrame() for an example where we pass the weaponBox directly...
        return Utils.func( sprite.getHitbox ) ? sprite.getHitbox( poi ) : sprite;
    }


    // Pixel window around the speculative lookbox. One tile of padding matches
    // the existing perception tileBox and covers next-frame movement.
    getCheckPerception ( poi, sprite ) {
        const lookbox = this.getNormalizedLookbox( poi, sprite );
        const pad = this.map.data.tilesize;
        const perception = this._perceptionScratch;

        perception.x = lookbox.x - pad;
        perception.y = lookbox.y - pad;
        perception.width = lookbox.width + ( pad * 2 );
        perception.height = lookbox.height + ( pad * 2 );

        return perception;
    }


    checkHero ( poi, sprite ) {
        if ( sprite.layer !== this.hero.layer ) {
            return false;
        }

        const lookbox = Utils.func( sprite.getHitbox ) ? sprite.getHitbox( poi ) : sprite;
        return Utils.overlaps( lookbox, this.hero.hitbox );
    }


    checkCamera ( poi, sprite ) {
        let ret = false;

        const lookbox = this.getNormalizedLookbox( poi, sprite );

        if ( lookbox.x <= this.camera.x ) {
            ret = "left";
        }

        if ( lookbox.x + lookbox.width >= ( this.camera.x + this.camera.width ) ) {
            ret = "right";
        }

        if ( lookbox.y <= this.camera.y ) {
            ret = "up";
        }

        if ( lookbox.y + lookbox.height >= ( this.camera.y + this.camera.height ) ) {
            ret = "down";
        }

        return ret;
    }


    checkMap ( poi, sprite ) {
        const lookbox = this.getNormalizedLookbox( poi, sprite );
        const perception = this.getCheckPerception( poi, sprite );

        for ( let i = this.collision.colliders.length; i--; ) {
            if ( !Utils.overlaps( perception, this.collision.colliders[ i ] ) ) {
                continue;
            }

            if ( Utils.overlaps( lookbox, this.collision.colliders[ i ] ) ) {
                return this.collision.colliders[ i ];
            }
        }

        return false;
    }


    checkEvents ( poi, sprite, { dirCheck = true } = {} ) {
        const perception = this.getCheckPerception( poi, sprite );

        for ( let i = this.collision.events.length; i--; ) {
            if ( !Utils.overlaps( perception, this.collision.events[ i ].eventbox ) ) {
                continue;
            }

            // An event without a "dir" can be triggered from any direction
            const dir = this.collision.events[ i ].data.dir;
            const isDir = dir && dirCheck ? ( sprite.dir === dir ) : true;

            if ( !isDir ) {
                continue;
            }

            const collides = this.collision.events[ i ].checkCollision( poi, sprite, !!dir );

            if ( collides ) {
                if ( this.collision.events[ i ].isBlockedByTile() ) {
                    return false;
                }
                return this.collision.events[ i ];
            }
        }

        return false;
    }


    // NPCs just need to avoid event boxes entirely...
    checkEventsNPC ( poi, sprite ) {
        const perception = this.getCheckPerception( poi, sprite );

        for ( let i = this.collision.events.length; i--; ) {
            if ( !Utils.overlaps( perception, this.collision.events[ i ].eventbox ) ) {
                continue;
            }

            const collides = Utils.overlaps( sprite.getHitbox( poi ), this.collision.events[ i ].eventbox );

            if ( collides ) {
                if ( this.collision.events[ i ].isBlockedByTile() ) {
                    return false;
                }
                return this.collision.events[ i ];
            }
        }

        return false;
    }


    checkNPC ( poi, sprite, type = "npcs" ) {
        const npcs = this.collision[ type ]
        const lookbox = this.getNormalizedLookbox( poi, sprite );
        const perception = this.getCheckPerception( poi, sprite );

        for ( let i = npcs.length; i--; ) {
            if ( !Utils.overlaps( perception, npcs[ i ].hitbox ) ) {
                continue;
            }

            if (
                // Non-enemy floating NPCs don't collide with the hero
                ( npcs[ i ].data.ai === Config.npc.ai.FLOAT && type !== "enemies" ) ||
                // Skip if thrown object
                npcs[ i ].hero ||
                // Skip if self
                npcs[ i ] === sprite ||
                // Skip if layers don't match
                !Utils.canSpriteInteractWithNPCByLayer( sprite, npcs[ i ] ) ||
                // Skip if door is open
                ( type === "doors" && npcs[ i ].open )
            ) {
                continue;
            }
            
            if (  Utils.overlaps( lookbox, npcs[ i ].hitbox ) ) {
                return npcs[ i ];
            }
        }

        return false;
    }


    checkDoor ( poi, sprite ) {
        return this.checkNPC( poi, sprite, "doors" );
    }


    checkEnemy ( poi, sprite ) {
        return this.checkNPC( poi, sprite, "enemies" );
    }


    checkItems ( poi, sprite ) {
        const lookbox = this.getNormalizedLookbox( poi, sprite );
        const perception = this.getCheckPerception( poi, sprite );

        for ( let i = this.collision.items.length; i--; ) {
            if ( !Utils.overlaps( perception, this.collision.items[ i ].hitbox ) ) {
                continue;
            }

            if ( Utils.overlaps( lookbox, this.collision.items[ i ].hitbox ) ) {
                return this.collision.items[ i ];
            }
        }

        return false;
    }


    checkEmpty ( poi, sprite ) {
        const emptyTiles = this.getNearestEmptyTiles( sprite );
        const touchedTiles = this._touchedEmptyScratch;
        let touchedCount = 0;

        touchedTiles.length = 0;

        for ( let i = emptyTiles.length; i--; ) {
            const collides = Utils.collide( sprite.getHitbox( poi ), emptyTiles[ i ], 0, this._collideScratch );

            if ( collides ) {
                let touched = this._touchedEmptyPool[ touchedCount ];

                if ( !touched ) {
                    touched = {
                        x: 0,
                        y: 0,
                        width: 0,
                        height: 0,
                        amount: 0,
                    };
                    this._touchedEmptyPool[ touchedCount ] = touched;
                }

                touched.x = emptyTiles[ i ].x;
                touched.y = emptyTiles[ i ].y;
                touched.width = emptyTiles[ i ].width;
                touched.height = emptyTiles[ i ].height;
                touched.amount = Utils.getCollisionAmount( collides, sprite.hitbox );
                touchedTiles.push( touched );
                touchedCount++;
            }
        }

        return touchedTiles.length ? touchedTiles : false;
    }


    checkTiles ( poi, sprite, tiles = this._tilesScratch ) {
        const isInstance = !!( sprite.hitbox && sprite.footbox );
        const footbox = isInstance ? sprite.getFootbox( poi ) : sprite;
        const hitbox = isInstance ? sprite.getHitbox( poi ) : sprite;
        const perception = this.getCheckPerception( poi, sprite );
        
        let ret = false;

        tiles.action.length = 0;
        tiles.attack.length = 0;
        tiles.passive.length = 0;
        tiles._matchCount = 0;

        const range = this.map.getSpatialRange( perception );

        for ( let y = range.y0; y <= range.y1; y++ ) {
            for ( let x = range.x0; x <= range.x1; x++ ) {
                const cell = this.map._tileGrid[ y ][ x ];

                for ( let i = cell.length; i--; ) {
                    if ( this.matchActiveTile( poi, sprite, tiles, cell[ i ], isInstance, footbox, hitbox, perception ) ) {
                        ret = true;
                    }
                }
            }
        }

        for ( let i = this.map.offgridTiles.length; i--; ) {
            if ( this.matchActiveTile( poi, sprite, tiles, this.map.offgridTiles[ i ], isInstance, footbox, hitbox, perception ) ) {
                ret = true;
            }
        }

        return ret ? tiles : false;
    }


    checkAttackTiles ( poi, sprite, tiles = this._attackTilesScratch ) {
        const lookbox = this.getNormalizedLookbox( poi, sprite );
        const perception = this.getCheckPerception( poi, sprite );
        const range = this.map.getSpatialRange( perception );
        let ret = false;

        tiles.attack.length = 0;
        tiles._matchCount = 0;

        for ( let y = range.y0; y <= range.y1; y++ ) {
            for ( let x = range.x0; x <= range.x1; x++ ) {
                const cell = this.map._tileGrid[ y ][ x ];

                for ( let i = cell.length; i--; ) {
                    if ( this.matchAttackTile( lookbox, tiles, cell[ i ], perception ) ) {
                        ret = true;
                    }
                }
            }
        }

        for ( let i = this.map.offgridTiles.length; i--; ) {
            if ( this.matchAttackTile( lookbox, tiles, this.map.offgridTiles[ i ], perception ) ) {
                ret = true;
            }
        }

        return ret ? tiles : false;
    }


    checkJumpTiles ( poi, sprite ) {
        const isInstance = !!( sprite.hitbox && sprite.footbox );
        const footbox = isInstance ? sprite.getFootbox( poi ) : sprite;
        const hitbox = isInstance ? sprite.getHitbox( poi ) : sprite;
        const perception = this.getCheckPerception( poi, sprite );
        const range = this.map.getSpatialRange( perception );

        for ( let y = range.y0; y <= range.y1; y++ ) {
            for ( let x = range.x0; x <= range.x1; x++ ) {
                const cell = this.map._tileGrid[ y ][ x ];

                for ( let i = cell.length; i--; ) {
                    if ( this.matchJumpTile( poi, sprite, cell[ i ], isInstance, footbox, hitbox, perception ) ) {
                        return true;
                    }
                }
            }
        }

        for ( let i = this.map.offgridTiles.length; i--; ) {
            if ( this.matchJumpTile( poi, sprite, this.map.offgridTiles[ i ], isInstance, footbox, hitbox, perception ) ) {
                return true;
            }
        }

        return false;
    }


    matchJumpTile ( poi, sprite, tilebox, isInstance, footbox, hitbox, perception ) {
        const instance = tilebox.activeTiles;
        const actions = instance.data.actions;

        if ( !actions ) {
            return false;
        }

        const isFootTile = footTiles.indexOf( instance.data.group ) !== -1;
        const lookbox = isInstance ? isFootTile ? footbox : hitbox : sprite;

        if ( lookbox === tilebox ) {
            return false;
        }

        if ( !Utils.overlaps( perception, tilebox ) ) {
            return false;
        }

        let checkbox = lookbox;

        if ( !( isInstance || !lookbox.offgrid ) ) {
            this._tileCheckboxScratch.x = poi.x;
            this._tileCheckboxScratch.y = poi.y;
            this._tileCheckboxScratch.width = lookbox.width;
            this._tileCheckboxScratch.height = lookbox.height;
            checkbox = this._tileCheckboxScratch;
        }

        if ( !Utils.collide( tilebox, checkbox, 0, this._collideScratch ) ) {
            return false;
        }

        const stoppable = actions.some( ( action ) => {
            return stopVerbs.indexOf( action.verb ) !== -1;
        });
        const switch_ = !!instance.canInteract( Config.verbs.SWITCH );
        const attack = !!instance.canAttack();

        return stoppable || ( switch_ && attack );
    }


    matchAttackTile ( lookbox, tiles, tilebox, perception ) {
        const instance = tilebox.activeTiles;

        if ( !instance.data.actions || !instance.canAttack() ) {
            return false;
        }

        if ( !Utils.overlaps( perception, tilebox ) ) {
            return false;
        }

        if ( !Utils.collide( tilebox, lookbox, 0, this._collideScratch ) ) {
            return false;
        }

        const switch_ = !!instance.canInteract( Config.verbs.SWITCH );
        let match = tiles._matchPool[ tiles._matchCount ];

        if ( !match ) {
            match = this.createTileMatchScratch();
            tiles._matchPool[ tiles._matchCount ] = match;
        }

        match.attack = true;
        match.instance = instance;
        match.coord = tilebox.coords;
        match.switch = switch_;
        match.stop = switch_;
        tiles._matchCount++;
        tiles.attack.push( match );

        return true;
    }


    matchActiveTile ( poi, sprite, tiles, tilebox, isInstance, footbox, hitbox, perception ) {
        const instance = tilebox.activeTiles;
        // Ad-hoc "sprite" object with { x, y, width, height }
        // This is a more complicated check than standard collision using this.getNormalizedLookbox()
        // See Hero.handleAttackFrame() for an example where we pass the weaponBox directly...
        // See Map.updateOffgridTiles() for an example where we pass the tilebox directly...
        const isFootTile = footTiles.indexOf( instance.data.group ) !== -1;
        const lookbox = isInstance ? isFootTile ? footbox : hitbox : sprite;

        // Avoid self collision for things like pushed ActiveTiles tilebox (which has coords)...
        if ( lookbox === tilebox ) {
            return false;
        }

        if ( !Utils.overlaps( perception, tilebox ) ) {
            return false;
        }

        // Things like ActiveTiles TileBox needs to use poi for the check to avoid moving 1px into a collision
        let checkbox = lookbox;

        if ( !( isInstance || !lookbox.offgrid ) ) {
            this._tileCheckboxScratch.x = poi.x;
            this._tileCheckboxScratch.y = poi.y;
            this._tileCheckboxScratch.width = lookbox.width;
            this._tileCheckboxScratch.height = lookbox.height;
            checkbox = this._tileCheckboxScratch;
        }

        const collides = Utils.collide( tilebox, checkbox, 0, this._collideScratch );

        if ( !collides ) {
            return false;
        }

        const action = !!( instance.data.actions && instance.data.actions.some( ( action ) => {
            return actionVerbs.indexOf( action.verb ) !== -1;
        }));
        const attack = !!( instance.data.actions && instance.canAttack() );
        const camera = !!( instance.data.friction || instance.data.mask );
        const switch_ = !!( instance.data.actions && instance.canInteract( Config.verbs.SWITCH ) );
        const stoppable = !!( instance.data.actions && instance.data.actions.some( ( action ) => {
            return stopVerbs.indexOf( action.verb ) !== -1;
        }));
        const pushable = !!( instance.data.actions && instance.canInteract( Config.verbs.PUSH ) );
        // We support one verb plus an additional attack verb for tiles so we're making a rule that
        // if the tile is pushable and attackable then it is ALSO liftable...
        const liftable = !!( instance.data.actions && instance.canInteract( Config.verbs.LIFT ) ) || ( pushable && attack );

        // The amount is the percentage of the lookbox that is colliding with the tilebox
        const amount = Utils.getCollisionAmount( collides, lookbox );
        let match = tiles._matchPool[ tiles._matchCount ];

        if ( !match ) {
            match = this.createTileMatchScratch();
            tiles._matchPool[ tiles._matchCount ] = match;
        }

        match.action = action;
        match.attack = attack;
        match.camera = camera;
        match.amount = amount;
        match.tilebox = tilebox;
        match.collides.x = collides.x;
        match.collides.y = collides.y;
        match.collides.width = collides.width;
        match.collides.height = collides.height;
        match.instance = instance;
        match.coord = tilebox.coords;
        match.group = instance.data.group;
        match.jump = !!( instance.data.actions && instance.canInteract( Config.verbs.JUMP ) );
        match.fall = !!( instance.data.actions && instance.canInteract( Config.verbs.FALL ) );
        match.swim = !!( instance.data.actions && instance.canInteract( Config.verbs.SWIM ) );
        match.push = pushable;
        match.lift = liftable;
        match.switch = switch_;
        match.stop = stoppable || ( switch_ && attack );
        tiles._matchCount++;

        if ( action ) {
            tiles.action.push( match );
        }

        if ( attack ) {
            tiles.attack.push( match );
        }

        if ( ( !action && !attack ) || ( attack && camera ) ) {
            tiles.passive.push( match );
        }

        return true;
    }


    checkQuestFlags ( quest ) {
        for ( let i = this.map.doors.length; i--; ) {
            this.map.doors[ i ].handleQuestFlagCheck( quest );
        }

        for ( let i = this.map.enemies.length; i--; ) {
            this.map.enemies[ i ].handleQuestFlagCheck( quest );
        }

        this.map.handleQuestFlagCheck( quest );
    }


/*******************************************************************************
* Map Switching
*******************************************************************************/
    initMap ( persistWrite = true ) {
        this.map.initSprites();
        this.map.initTiles();
        this.update();
        this.applyHero( this.hero.position, this.hero.dir );
        this.player.gameaudio.addSound({
            id: this.map.data.id,
            src: this.map.data.sound,
            channel: "bgm",
        });
        this.currentMusic = this.map.data.id;
        
        if ( this.map.data.dialogue ) {
            this.dialogue.auto({
                text: [ this.map.data.name ],
            });
        }

        // Persist the game state on initialization and after map change.
        // Map changes keep the in-memory save current here and write localStorage after fade-in.
        this.player.gamestorage.persist( this, persistWrite );
    }


    afterChangeMap ( newMapData ) {
        // Update the Map
        this.map.destroy();
        this.map.initMap( newMapData );
        this.map.addAllSprite( this.hero );

        // Update the Companion
        if ( this.companion ) {
            this.map.addAllSprite( this.companion );
        }

        // Initialize the new Map
        // Applies new hero offset!
        // Plays the new map's music
        this.initMap( false );

        // Build the camera tile window before the first playable frame
        this.map.getRenderbox();

        // Resume game blit cycle...
        this.player.resume();

        // Fade in, then write the deferred map-change save
        this.player.fadeIn().then( () => {
            this.player.gamestorage.save();
        });
    }


    changeMap ( event ) {
        // Pause the Player so no game buttons dispatch
        this.player.hardStop();

        // Reset collision groups
        this.resetCollisionGroups();

        // Fade out...
        this.player.fadeOut().then(() => {
            // Clear render layers and queue (after fade out)
            this.clear();

            // Clear the map change event
            this.mapChangeEvent = null;

            // Reset the quests
            this.gamequest.resetQuests();

            // New Map data
            const newMapData = Loader.cash( event.data.map );
            const newHeroPos = this.hero.getPositionForNewMap();
            const newSpawn = Utils.def( event.data.spawn ) ? newMapData.spawn[ event.data.spawn ] : {
                x: newHeroPos.x,
                y: newHeroPos.y,
            };

            // Set spawn position
            this.hero.position.x = newSpawn.x;
            this.hero.position.y = newSpawn.y;

            // Set spawn direction
            this.hero.dir = newSpawn.dir || this.hero.dir;

            // Handle the `dropin` effect
            if ( newSpawn.dropin ) {
                this.dropin = true;
                this.hero.position.z = -( ( this.hero.position.y - this.camera.y ) + this.hero.height );
                this.hero.cycle( Config.verbs.JUMP, this.hero.dir );
            }

            if ( this.companion ) {
                this.companion.reset();
            }

            this.afterChangeMap( newMapData );
        });
    }
}



const stopVerbs = [
    Config.verbs.GRAB,
    Config.verbs.LIFT,
    Config.verbs.OPEN,
    Config.verbs.PUSH,
];
const actionVerbs = [
    Config.verbs.LIFT,
    Config.verbs.PULL,
    Config.verbs.PUSH,
    Config.verbs.FALL,
    Config.verbs.SWIM,
    Config.verbs.OPEN,
    Config.verbs.ATTACK,
    Config.verbs.SWITCH,
];
// @see notes in ./Config.js as these are related to that line of thought...
const footTiles = [
    Config.tiles.STAIRS,
    Config.tiles.WATER,
    Config.tiles.GRASS,
    Config.tiles.HOLES,
];

