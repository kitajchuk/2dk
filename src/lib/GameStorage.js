/** @import { GameStorageData } from "./types.js" */

/**
 * Persist and restore the current save under `_2dk_game_storage`.
 */
export default class GameStorage {
    static storageKey = "_2dk_game_storage";


    // Hero properties that are direct Sprite properties
    // Handled separately: map, quests, companion, etc...
    static heroProps = [
        "dir",
        "stats",
        "position",
        "layer",
        "currency",
        "equipped",
        "items",
        "health",
        "maxHealth",
        "magic",
        "maxMagic",
        "status",
        "statusEffects",
        "totalDeaths",
        "enemiesKilled",
    ];


    static playerProps = [
        "playtime",
    ];


    /**
     * @param {import("./Player.js").default} player
     */
    constructor ( player ) {
        this.player = player;
        /** @type {GameStorageData} */
        this.storage = {};
        this.mount();
    }


    mount () {
        const storage = localStorage.getItem( GameStorage.storageKey );

        if ( storage ) {
            this.storage = JSON.parse( storage );
        }
    }


    /**
     * @param {keyof GameStorageData|string} key
     * @returns {*}
     */
    get ( key ) {
        return this.storage[ key ];
    }


    /**
     * @param {keyof GameStorageData|string} key
     * @param {*} value
     */
    set ( key, value ) {
        this.storage[ key ] = value;
    }


    /**
     * @param {keyof GameStorageData|string} key
     */
    remove ( key ) {
        delete this.storage[ key ];
    }


    save () {
        localStorage.setItem(
            GameStorage.storageKey,
            JSON.stringify( this.storage )
        );
    }


    reset () {
        this.storage = {};
        this.save();
    }


    /**
     * Write live hero/player state into storage.
     * Death and Reset Game both depend on this payload staying consistent.
     * @param {import("./GameBox.js").default} gamebox
     * @param {boolean} [write=true]
     */
    persist ( gamebox, write = true ) {
        this.set( "map", `maps/${gamebox.map.data.id}.json` );
        this.set( "quests", gamebox.gamequest.completed );
        
        if ( gamebox.companion ) {
            this.set( "companion", {
                id: gamebox.companion.data.id,
                type: gamebox.companion.data.type,
            });

        } else {
            this.remove( "companion" );
        }

        for ( const prop of GameStorage.heroProps ) {
            this.set( prop, gamebox.hero[ prop ] );
        }

        for ( const prop of GameStorage.playerProps ) {
            this.set( prop, gamebox.player[ prop ] );
        }

        if ( write ) {
            this.save();
        }
    }
}