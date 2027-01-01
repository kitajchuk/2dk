const { z } = require( "zod" );
const {
    CoordPairSchema,
    ActionQuestSchema,
    PayloadSchema,
    SpawnQuestSchema,
    NpcStateSchema,
} = require( "./common" );
const { GameDataSchema } = require( "./game" );
const {
    MapDataSchema,
    NpcRefSchema,
    ItemRefSchema,
    ObjectRefSchema,
    FxRefSchema,
    ActiveTileSchema,
    MapEventSchema,
} = require( "./map" );


const formatIssues = ( error ) => {
    return error.issues.map( ( issue ) => {
        const path = issue.path.length ? issue.path.join( "." ) : "(root)";
        return `${path}: ${issue.message}`;
    }).join( "\n" );
};

/**
 * Validate `data` against `schema` and return the original value.
 * Parsed Zod output is discarded so unknown fields are never stripped.
 *
 * @param {import("zod").ZodType} schema
 * @param {*} data
 * @param {string} label
 * @returns {*}
 */
const assertValid = ( schema, data, label ) => {
    const result = schema.safeParse( data );

    if ( !result.success ) {
        throw new Error( `${label} failed validation:\n${formatIssues( result.error )}` );
    }

    return data;
};

const assertGameData = ( data, label = "game.json" ) => {
    return assertValid( GameDataSchema, data, label );
};

const assertMapData = ( data, label = "map" ) => {
    return assertValid( MapDataSchema, data, label );
};

/**
 * Parse a Studio form JSON field and validate it. Returns the original parsed value.
 *
 * @param {string} text
 * @param {import("zod").ZodType} schema
 * @param {string} label
 * @returns {*}
 */
const parseFormJson = ( text, schema, label ) => {
    let data;

    try {
        data = JSON.parse( text );

    } catch ( error ) {
        throw new Error( `${label} is not valid JSON: ${error.message}` );
    }

    return assertValid( schema, data, label );
};


module.exports = {
    CoordPairSchema,
    ActionQuestSchema,
    PayloadSchema,
    SpawnQuestSchema,
    NpcStateSchema,
    NpcStatesSchema: z.array( NpcStateSchema ),
    GameDataSchema,
    MapDataSchema,
    NpcRefSchema,
    ItemRefSchema,
    ObjectRefSchema,
    FxRefSchema,
    ActiveTileSchema,
    MapEventSchema,
    assertValid,
    assertGameData,
    assertMapData,
    parseFormJson,
};
