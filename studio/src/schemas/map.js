/** @import { MapData } from "../../../src/lib/types.js" */
const { z } = require( "zod" );
const {
    ActionSchema,
    CoordPairSchema,
    DialogueSchema,
    NpcStateSchema,
    PayloadSchema,
    SpawnSchema,
} = require( "./common" );


const TextureCellSchema = z.union([
    z.literal( 0 ),
    z.array( CoordPairSchema ).min( 1 ),
]);

const TextureGridSchema = z.array( z.array( TextureCellSchema ) );

const CellautoTextureSchema = z.strictObject({
    name: z.string(),
    texture: z.array( CoordPairSchema ),
    distribution: z.number().optional(),
});

const NpcRefSchema = z.strictObject({
    id: z.string(),
    spawn: SpawnSchema,
    ai: z.string().optional(),
    type: z.string().optional(),
    aggro: z.boolean().optional(),
    payload: PayloadSchema.optional(),
    action: ActionSchema.optional(),
    states: z.array( NpcStateSchema ).optional(),
});

const ItemRefSchema = z.strictObject({
    id: z.string(),
    spawn: SpawnSchema,
    dropin: z.boolean().optional(),
    dialogue: DialogueSchema.optional(),
});

const ObjectRefSchema = z.strictObject({
    id: z.string(),
    spawn: SpawnSchema,
});

const FxRefSchema = z.strictObject({
    id: z.string(),
    dur: z.number(),
    spawn: z.strictObject({
        x: z.number(),
        y: z.number(),
    }),
    type: z.string().optional(),
});

const ActiveTileFxSchema = z.strictObject({
    id: z.string(),
    dur: z.number().optional(),
    type: z.string().optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
});

const ActiveTileSchema = z.strictObject({
    group: z.string(),
    layer: z.string(),
    offsetX: z.number(),
    offsetY: z.number(),
    stepsX: z.number().optional(),
    dur: z.number().optional(),
    friction: z.number().optional(),
    elevation: z.number().optional(),
    mask: z.string().optional(),
    fx: ActiveTileFxSchema.optional(),
    actions: z.array( ActionSchema ).optional(),
});

const MapEventSchema = z.strictObject({
    coords: CoordPairSchema,
    type: z.string(),
    map: z.string().optional(),
    dir: z.string().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    verb: z.string().optional(),
    spawn: z.number().optional(),
    sound: z.string().optional(),
    npc: z.string().optional(),
    dialogue: DialogueSchema.optional(),
});

/** @see MapData */
const MapDataSchema = z.strictObject({
    id: z.string(),
    name: z.string(),
    type: z.string(),
    tilesize: z.number(),
    width: z.number(),
    height: z.number(),
    tilewidth: z.number(),
    tileheight: z.number(),
    collider: z.number(),
    dialogue: z.boolean().optional(),
    image: z.string(),
    snapshot: z.string().optional(),
    thumbnail: z.string().optional(),
    sound: z.string().optional(),
    spawn: z.array( SpawnSchema ),
    cellauto: z.strictObject({
        algo: z.string(),
        walls: CellautoTextureSchema,
        textures: z.array( CellautoTextureSchema ),
    }).optional(),
    fx: z.array( FxRefSchema ),
    tiles: z.array( ActiveTileSchema ),
    events: z.array( MapEventSchema ),
    npcs: z.array( NpcRefSchema ),
    items: z.array( ItemRefSchema ),
    objects: z.array( ObjectRefSchema ),
    collision: z.array( z.array( z.number() ) ),
    textures: z.strictObject({
        background: TextureGridSchema,
        foreground: TextureGridSchema,
    }),
});


module.exports = {
    NpcRefSchema,
    ItemRefSchema,
    ObjectRefSchema,
    FxRefSchema,
    ActiveTileSchema,
    MapEventSchema,
    MapDataSchema,
};
