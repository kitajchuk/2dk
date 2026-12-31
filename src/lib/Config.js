// @ts-check

const styleRoot = window.getComputedStyle( document.documentElement );


const getStyleVar = ( prop ) => {
    return styleRoot.getPropertyValue( prop );
};


const getStyleTime = ( prop ) => {
    const value = getStyleVar( prop ).trim();
    const amount = parseFloat( value );

    if ( value.endsWith( "ms" ) ) {
        return amount;
    }

    if ( value.endsWith( "s" ) ) {
        return amount * 1000;
    }

    return amount;
};



const Config = {
    player: {
        fps: 60,
        fadeDur: getStyleTime( "--fade-duration" ),
        hideDur: getStyleTime( "--hide-duration" ),
        deviceResolution: 2,
    },
    physics: {
        maxv: 4,
        speed: 1,
    },
    // VERBS and TILES...
    // These alone sort of "break" the idea of the "anybody's game".
    // These imply that you would be given a preset of "verbs" and "tiles"
    // to choose from when adding ActiveTiles groups to a map.
    // I think the verbs have to stay here since they are so specific...
    // But I think the tiles and their associative FX and Triggers could
    // be moved to the game.json config. This way the game creator defines
    // the TILES presets and associates them to VERBS on maps.
    verbs: {
        PUSH: "push",
        PULL: "pull",
        GRAB: "grab",
        LIFT: "lift",
        WALK: "walk",
        FACE: "face",
        JUMP: "jump",
        FALL: "fall",
        THROW: "throw",
        ATTACK: "attack",
        OPEN: "open",
        CLOSE: "close",
        TALK: "talk",
        READ: "read",
        SWIM: "swim",
        DIVE: "dive",
        ATTRACT: "attract",
        SWITCH: "switch",
    },
    sounds: {
        LIFT: "lift",
        JUMP: "jump",
        THROW: "throw",
        SMASH: "smash",
        CHEST: "chest",
        ATTACK: "attack",
        BOUNCE: "bounce",
        PARKOUR: "parkour",
        ITEM_GET: "itemGet",
        MOVE_OBJECT: "moveObject",
        CURRENCY: "currency",
        HEART: "heart",
        DEATH: "death",
        DAMAGE: "damage",
        KEY: "key",
        MAGIC: "magic"
    },
    map: {
        types: {
            WORLD: "world",
            INDOOR: "indoor",
        },
    },
    tiles: {
        HOLES: "holes",
        GRASS: "grass",
        WATER: "water",
        LEDGE: "ledge",
        STAIRS: "stairs",
    },
    keys: {
        A: "KeyX",
        B: "KeyZ",
        UP: "ArrowUp",
        DOWN: "ArrowDown",
        LEFT: "ArrowLeft",
        RIGHT: "ArrowRight",
        START: "Enter",
        SELECT: "Space",
        // Diagonal D-pad (non-standard, not used with keyboard events directly)
        UPLEFT: "ArrowUpLeft",
        UPRIGHT: "ArrowUpRight",
        DOWNLEFT: "ArrowDownLeft",
        DOWNRIGHT: "ArrowDownRight",
    },
    plugins: {
        TOPVIEW: "topview",
    },
    events: {
        DOOR: "door",
        DIALOGUE: "dialogue",
        BOUNDARY: "boundary",
        ELEVATION: "elevation",
    },
    broadcast: {
        PAUSED: "paused",
        RESUMED: "resumed",
    },
    layers: {
        BACKGROUND: "background",
        SPRITES: "sprites",
        FOREGROUND: "foreground",
        ELEVATION: "elevation",
    },
    hero: {
        modes: {
            WEAPON: "weapon",
            PROJECTILE: "projectile",
        },
        interact: {
            READ: "read",
            GRAB: "grab",
            OPEN: "open",
        }
    },
    npc: {
        ai: {
            WALK: "walk",
            ROAM: "roam",
            STEP: "step",
            FLOAT: "float",
            WANDER: "wander",
            STATIC_FLOAT: "static-float",
        },
        types: {
            DOOR: "door",
            ENEMY: "enemy",
        },
    },
    facing: {
        UP: "up",
        DOWN: "down",
        LEFT: "left",
        RIGHT: "right",
    },
    opposites: {
        y: "x",
        x: "y",
        up: "down",
        down: "up",
        left: "right",
        right: "left",
    },
    dialogue: {
        types: {
            TEXT: "text",
            PROMPT: "prompt",
        },
        verbs: {
            TALK: "talk",
            READ: "read",
        },
        matcher: /\{(.*?)\}/g,
        shortcodes: {
            HERO_NAME: "hero.name",
            HERO_WEAPON: "hero.weapon",
            HERO_CURRENCY: "hero.currency",
            GAME_CURRENCY: "game.currency",
        },
    },
    quest: {
        dialogue: {
            NO_CHECK: "noCheck",
            SET_ITEM: "setItem",
            SET_FLAG: "setFlag",
            TAKE_ITEM: "takeItem",
            CHECK_ITEM: "checkItem",
            CHECK_FLAG: "checkFlag",
            CHECK_STATUS: "checkStatus",
            CHECK_COMPANION: "checkCompanion",
        },
        action: {
            SET_FLAG: "setFlag",
            DROP_ITEM: "dropItem",
            CHECK_FLAG: "checkFlag",
            CHECK_ITEM: "checkItem",
            SET_COMPANION: "setCompanion",
        },
    },
    colors: {
        red: getStyleVar( "--red" ),
        grey: getStyleVar( "--grey" ),
        blue: getStyleVar( "--blue" ),
        teal: getStyleVar( "--teal" ),
        pink: getStyleVar( "--pink" ),
        black: getStyleVar( "--black" ),
        green: getStyleVar( "--green" ),
        white: getStyleVar( "--white" ),
        purple: getStyleVar( "--purple" ),
        yellow: getStyleVar( "--yellow" ),
        greyDark: getStyleVar( "--grey-dark" ),
        blueDark: getStyleVar( "--blue-dark" ),
        charcoal: getStyleVar( "--charcoal" ),
        charcoal2: getStyleVar( "--charcoal2" ),
    },
};



/**
 * Engine enums and runtime constants shared by the Player and Studio.
 * @typedef {typeof Config} ConfigType
 */



export const DIRS = [
    Config.facing.UP,
    Config.facing.DOWN,
    Config.facing.LEFT,
    Config.facing.RIGHT,
];



/** @type {ConfigType} */
export default Config;
