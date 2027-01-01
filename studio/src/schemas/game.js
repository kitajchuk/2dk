/** @import { GameData } from "../../../src/lib/types.js" */
const { z } = require( "zod" );
const {
    BoxSchema,
    DropSchema,
    EquipFrameSchema,
    FrameSchema,
    HudSpriteSchema,
    NpcStateSchema,
    StatValueSchema,
    TextureGridSchema,
    VerbAnimSchema,
} = require( "./common" );


const MapSizeSchema = z.strictObject({
    tilewidth: z.number(),
    tileheight: z.number(),
});

const EquipFramesByDirSchema = z.strictObject({
    down: z.array( EquipFrameSchema ).optional(),
    up: z.array( EquipFrameSchema ).optional(),
    left: z.array( EquipFrameSchema ).optional(),
    right: z.array( EquipFrameSchema ).optional(),
});

const HeroSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    width: z.number(),
    height: z.number(),
    image: z.string(),
    hitbox: BoxSchema,
    stats: z.strictObject({
        power: z.number(),
        health: z.number(),
        strength: z.number().optional(),
        magic: z.number().optional(),
    }),
    shadow: z.strictObject({
        offsetX: z.number(),
        offsetY: z.number(),
    }).optional(),
    weapon: EquipFramesByDirSchema.optional(),
    shield: z.strictObject({
        face: EquipFramesByDirSchema.optional(),
        walk: EquipFramesByDirSchema.optional(),
    }).optional(),
    spin: z.strictObject({
        offsetX: z.number(),
        offsetY: z.number(),
        stepsX: z.number().optional(),
        weapon: z.array( EquipFrameSchema ).optional(),
    }).optional(),
    verbs: z.record( z.string(), VerbAnimSchema ),
});

const ItemSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    width: z.number(),
    height: z.number(),
    image: z.string(),
    offsetX: z.number(),
    offsetY: z.number(),
    sound: z.string().optional(),
    stat: StatValueSchema.optional(),
    currency: z.number().optional(),
    verb: z.string().optional(),
    equip: z.string().optional(),
    status: z.string().optional(),
    projectile: z.string().optional(),
    collect: z.boolean().optional(),
    cure: z.string().optional(),
});

const NpcSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    width: z.number(),
    height: z.number(),
    image: z.string(),
    dir: z.string().optional(),
    verb: z.string().optional(),
    opacity: z.number().optional(),
    bounce: z.boolean().optional(),
    projectile: z.string().optional(),
    maxv: z.number().optional(),
    controlmaxv: z.number().optional(),
    hitbox: BoxSchema.optional(),
    stats: z.strictObject({
        power: z.number(),
        health: z.number(),
    }).optional(),
    drops: z.union([ z.string(), z.array( DropSchema ) ]).optional(),
    status: z.string().optional(),
    verbs: z.record( z.string(), VerbAnimSchema ).optional(),
    states: z.array( NpcStateSchema ).optional(),
});

const ObjectSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    width: z.number(),
    height: z.number(),
    image: z.string(),
    tiles: TextureGridSchema,
});

const FxSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    width: z.number(),
    height: z.number(),
    image: z.string(),
    offsetX: z.number(),
    offsetY: z.number(),
    stepsX: z.number(),
    dur: z.number(),
    layer: z.string().optional(),
    opacity: z.number().optional(),
    hitbox: BoxSchema.optional(),
});

const ProjectileSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    image: z.string(),
    power: z.number(),
    width: z.number().optional(),
    height: z.number().optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
    fx: z.string().optional(),
    sound: z.string().optional(),
    maxv: z.number().optional(),
    controlmaxv: z.number().optional(),
    spin: z.boolean().optional(),
    dirs: z.record( z.string(), FrameSchema ).optional(),
});

const HudSchema = z.strictObject({
    currency: HudSpriteSchema.optional(),
    keys: HudSpriteSchema.optional(),
    interact: z.strictObject({
        read: HudSpriteSchema.optional(),
    }).optional(),
    status: z.strictObject({
        curse: HudSpriteSchema.optional(),
    }).optional(),
});

/** @see GameData */
const GameDataSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    width: z.number(),
    height: z.number(),
    tilesize: z.number(),
    worldmapsize: MapSizeSchema,
    indoormapsize: MapSizeSchema,
    resolution: z.number(),
    maxresolution: z.number(),
    diagonaldpad: z.boolean(),
    icon: z.string().optional(),
    save: z.number(),
    release: z.number(),
    plugin: z.string(),
    currency: z.string(),
    sounds: z.record( z.string(), z.string() ),
    intro: z.strictObject({
        image: z.string(),
        music: z.string(),
        text: z.array( z.string() ),
    }),
    hud: HudSchema.optional(),
    hero: z.strictObject({
        sprite: z.number(),
        spawn: z.number(),
        map: z.string(),
        equipped: z.strictObject({
            weapon: z.union([ z.boolean(), z.string() ]),
            shield: z.union([ z.boolean(), z.string() ]),
        }),
        currency: z.number(),
        companion: z.strictObject({
            id: z.string(),
            type: z.string(),
        }).optional(),
        status: z.record( z.string(), z.record( z.string(), z.number() ) ).optional(),
    }),
    heroes: z.array( HeroSchema ),
    drops: z.record( z.string(), z.array( DropSchema ) ),
    stats: z.record( z.string(), StatValueSchema ),
    items: z.array( ItemSchema ),
    npcs: z.array( NpcSchema ),
    objects: z.array( ObjectSchema ),
    fx: z.array( FxSchema ),
    projectiles: z.array( ProjectileSchema ),
    bundle: z.array( z.string() ),
});


module.exports = {
    HeroSchema,
    ItemSchema,
    NpcSchema,
    ObjectSchema,
    FxSchema,
    ProjectileSchema,
    GameDataSchema,
};
