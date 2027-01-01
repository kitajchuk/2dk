/** @import { GameData } from "../../../src/lib/types.js" */

const companion = {
    id: "",
    type: ""
};

/** @see GameData */
module.exports = {
    id: "",
    name: "",
    width: 768,
    height: 576,
    tilesize: 64,
    worldmapsize: {
        tilewidth: 40,
        tileheight: 32,
    },
    indoormapsize: {
        tilewidth: 20,
        tileheight: 16,
    },
    resolution: 1,
    maxresolution: 2,
    diagonaldpad: true,
    icon: "icon.png",
    save: 1,
    release: 1.0,
    plugin: "topview",
    currency: "",
    intro: {
        image: "",
        music: "",
        text: [],
    },
    sounds: {},
    hud: {
        // Currency...
    },
    // Hero reference
    hero: {
        sprite: 0,
        spawn: 0,
        map: "",
        equipped: {
            weapon: false,
            shield: false
        },
        currency: 0,
        companion: undefined,
    },
    // Hero library
    heroes: [],
    // Drop library
    drops: {},
    // Stat library
    stats: {},
    // Item library
    items: [],
    // NPC library
    npcs: [],
    // Object library
    objects: [],
    // FX library
    fx: [],
    // Projectile library
    projectiles: [],
    // Asset bundle
    bundle: []
};
