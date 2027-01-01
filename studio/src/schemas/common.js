/**
 * Shared Studio Zod contracts. Keep these aligned with `src/lib/types.js`
 * until Studio types are inferred from these schemas.
 *
 * Objects are strict so unknown keys fail validation. Callers must `safeParse`
 * and keep the original value; Zod's default object parse would strip fields.
 */
const { z } = require( "zod" );


const FacingSchema = z.enum([ "up", "down", "left", "right" ]);

const CoordPairSchema = z.tuple([ z.number(), z.number() ]);

const TextureCellSchema = z.union([
    z.literal( 0 ),
    z.array( CoordPairSchema ).min( 1 ),
]);

const TextureGridSchema = z.array( z.array( TextureCellSchema ) );

const BoxSchema = z.strictObject({
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
});

const FrameSchema = z.strictObject({
    offsetX: z.number(),
    offsetY: z.number(),
    width: z.number().optional(),
    height: z.number().optional(),
    stepsX: z.number().optional(),
    gapX: z.number().optional(),
    flipX: z.boolean().optional(),
    flipY: z.boolean().optional(),
});

const EquipFrameSchema = z.strictObject({
    offsetX: z.number(),
    offsetY: z.number(),
    width: z.number(),
    height: z.number(),
    positionX: z.number(),
    positionY: z.number(),
    stepsX: z.number().optional(),
    gapX: z.number().optional(),
    flipX: z.boolean().optional(),
    flipY: z.boolean().optional(),
});

const VerbAnimSchema = z.strictObject({
    dur: z.number().optional(),
    stop: z.boolean().optional(),
    down: FrameSchema.optional(),
    up: FrameSchema.optional(),
    left: FrameSchema.optional(),
    right: FrameSchema.optional(),
    "up-left": FrameSchema.optional(),
    "up-right": FrameSchema.optional(),
});

const DialogueBranchSchema = z.strictObject({
    label: z.string(),
    text: z.array( z.string() ),
});

const DialogueSchema = z.strictObject({
    type: z.string(),
    text: z.array( z.string() ),
    yes: DialogueBranchSchema.optional(),
    no: DialogueBranchSchema.optional(),
});

const QuestCheckSchema = z.strictObject({
    key: z.string(),
    value: z.number().optional(),
});

const SpawnQuestSchema = z.strictObject({
    checkFlag: QuestCheckSchema.optional(),
    checkSpawn: QuestCheckSchema.optional(),
});

const SpawnSchema = z.strictObject({
    x: z.number(),
    y: z.number(),
    z: z.number().optional(),
    dir: z.string().optional(),
    dropin: z.boolean().optional(),
    quest: SpawnQuestSchema.optional(),
});

const StatValueSchema = z.strictObject({
    key: z.string(),
    value: z.number(),
    dialogue: DialogueSchema.optional(),
});

const ActionQuestSchema = z.strictObject({
    checkItem: z.union([
        z.string(),
        z.strictObject({
            id: z.string(),
            dialogue: DialogueSchema.optional(),
        }),
    ]).optional(),
    setFlag: z.strictObject({
        key: z.string(),
        value: z.number(),
        reset: z.boolean().optional(),
    }).optional(),
    checkFlag: z.strictObject({
        key: z.string(),
        value: z.number().optional(),
        dialogue: DialogueSchema.optional(),
    }).optional(),
    dropItem: z.strictObject({
        id: z.string(),
        dialogue: DialogueSchema.optional(),
    }).optional(),
    setCompanion: z.strictObject({
        id: z.string(),
        type: z.string(),
    }).optional(),
});

const ActionSchema = z.strictObject({
    verb: z.string(),
    dir: z.string().optional(),
    fx: z.string().optional(),
    sound: z.string().optional(),
    shift: z.boolean().optional(),
    drops: z.string().optional(),
    stat: z.union([ z.string(), StatValueSchema ]).optional(),
    quest: ActionQuestSchema.optional(),
});

const QuestDialogueSchema = z.discriminatedUnion( "type", [
    z.strictObject({
        type: z.literal( "noCheck" ),
        dialogue: DialogueSchema.optional(),
    }),
    z.strictObject({
        type: z.literal( "checkItem" ),
        id: z.string(),
        dialogue: DialogueSchema.optional(),
    }),
    z.strictObject({
        type: z.literal( "setItem" ),
        id: z.string(),
        dialogue: DialogueSchema.optional(),
    }),
    z.strictObject({
        type: z.literal( "takeItem" ),
        id: z.string(),
        dialogue: DialogueSchema.optional(),
    }),
    z.strictObject({
        type: z.literal( "checkCompanion" ),
        id: z.string(),
        dialogue: DialogueSchema.optional(),
    }),
    z.strictObject({
        type: z.literal( "checkFlag" ),
        key: z.string(),
        dialogue: DialogueSchema.optional(),
    }),
    z.strictObject({
        type: z.literal( "setFlag" ),
        key: z.string(),
        dialogue: DialogueSchema.optional(),
    }),
]);

const PayloadSchema = z.strictObject({
    checkStatus: z.strictObject({
        status: z.string(),
        dialogue: DialogueSchema.optional(),
    }).optional(),
    quest: z.array( QuestDialogueSchema ).optional(),
});

const NpcStateSchema = z.strictObject({
    verb: z.string(),
    dir: z.string(),
    action: ActionSchema.optional(),
});

const DropSchema = z.strictObject({
    id: z.string(),
    chance: z.number(),
});

const HudSpriteSchema = z.strictObject({
    width: z.number(),
    height: z.number(),
    image: z.string(),
    offsetX: z.number(),
    offsetY: z.number(),
});


module.exports = {
    FacingSchema,
    CoordPairSchema,
    TextureCellSchema,
    TextureGridSchema,
    BoxSchema,
    FrameSchema,
    EquipFrameSchema,
    VerbAnimSchema,
    DialogueSchema,
    QuestCheckSchema,
    SpawnQuestSchema,
    SpawnSchema,
    StatValueSchema,
    ActionQuestSchema,
    ActionSchema,
    QuestDialogueSchema,
    PayloadSchema,
    NpcStateSchema,
    DropSchema,
    HudSpriteSchema,
};
