/**
 * Shared 2dk data contracts for game.json, map JSON, and runtime storage.
 * This module is JSDoc-only; the engine and Studio import these types with `@import`.
 *
 * @module types
 */
// @ts-check

/**
 * Axis-aligned box used by hitboxes, collision, camera, and perception.
 * @typedef {Object} Box
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 */

/**
 * World position. `z` is elevation.
 * @typedef {Object} Position
 * @property {number} x
 * @property {number} y
 * @property {number} [z]
 */

/**
 * Facing used by sprites, spawns, events, and verbs.
 * @typedef {"up"|"down"|"left"|"right"} Facing
 */

/**
 * Sprite sheet cel.
 * @typedef {Object} Frame
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [stepsX]
 * @property {number} [gapX]
 * @property {boolean} [flipX]
 * @property {boolean} [flipY]
 */

/**
 * One verb animation: idle face frames, or a timed walk/attack cycle.
 * @typedef {Object} VerbAnim
 * @property {number} [dur]
 * @property {boolean} [stop]
 * @property {Frame} down
 * @property {Frame} up
 * @property {Frame} left
 * @property {Frame} right
 */

/**
 * Weapon or shield frame with world placement.
 * @typedef {Frame} EquipFrame
 * @property {number} positionX
 * @property {number} positionY
 */

/**
 * Quest flag or spawn check.
 * @typedef {Object} QuestCheck
 * @property {string} key
 * @property {number} [value]
 */

/**
 * Map spawn point. Query `?spawn=` is an index into `MapData.spawn`.
 * @typedef {Object} Spawn
 * @property {number} x
 * @property {number} y
 * @property {number} [z]
 * @property {Facing} [dir]
 * @property {boolean} [dropin]
 * @property {{checkFlag?: QuestCheck, checkSpawn?: QuestCheck}} [quest]
 */

/**
 * Dialogue payload. Prompt dialogues add yes/no branches.
 * @typedef {Object} DialogueData
 * @property {"text"|"prompt"|string} type
 * @property {string[]} text
 * @property {{label: string, text: string[]}} [yes]
 * @property {{label: string, text: string[]}} [no]
 */

/**
 * NPC or tile action.
 * Tile actions store `stat` as a game.json stats key such as `"strength-1"`.
 * @typedef {Object} ActionData
 * @property {string} verb
 * @property {Facing|string} [dir]
 * @property {string} [fx]
 * @property {string} [sound]
 * @property {boolean} [shift]
 * @property {string} [drops]
 * @property {string|{key: string, value: number, dialogue?: DialogueData}} [stat]
 * @property {Object} [quest]
 */

/**
 * One NPC quest dialogue step.
 * @typedef {Object} QuestDialogue
 * @property {string} type
 * @property {string} [id]
 * @property {string} [key]
 * @property {DialogueData} [dialogue]
 */

/**
 * NPC interaction payload.
 * @typedef {Object} PayloadData
 * @property {{status: string, dialogue?: DialogueData}} [checkStatus]
 * @property {QuestDialogue[]} [quest]
 */

/**
 * Shared sprite fields after a map reference is merged with its game.json source.
 * `Player.getMergedData()` produces this shape.
 * @typedef {Object} SpriteData
 * @property {string} id
 * @property {string} [name]
 * @property {number} width
 * @property {number} height
 * @property {string} image
 * @property {number} [scale]
 * @property {Facing|string} [dir]
 * @property {string} [verb]
 * @property {string} [layer]
 * @property {number} [opacity]
 * @property {number} [vx]
 * @property {number} [vy]
 * @property {number} [vz]
 * @property {number} [maxv]
 * @property {number} [controlmaxv]
 * @property {Box} [hitbox]
 * @property {Spawn} [spawn]
 * @property {Object<string, VerbAnim>} [verbs]
 * @property {string} [type]
 * @property {string} [ai]
 * @property {boolean} [aggro]
 * @property {boolean} [bounce]
 * @property {string} [projectile]
 * @property {string|Array<{id: string, chance: number}>} [drops]
 * @property {Object} [stats]
 * @property {ActionData} [action]
 * @property {PayloadData} [payload]
 * @property {Array<{verb: string, dir: string, action?: ActionData}>} [states]
 * @property {{offsetX: number, offsetY: number}} [shadow]
 */

/**
 * Hero library record in game.json.
 * @typedef {SpriteData} HeroSpriteData
 * @property {{power: number, health: number, strength?: number, magic?: number}} stats
 * @property {{offsetX: number, offsetY: number}} [shadow]
 * @property {Object<string, EquipFrame[]>} [weapon]
 * @property {Object} [shield]
 */

/**
 * Starting hero pointer in game.json. `spawn` is an index into the start map.
 * `Player.getHeroData()` merges this with `heroes[sprite]`.
 * @typedef {Object} GameHeroRef
 * @property {number} sprite
 * @property {number} spawn
 * @property {string} map
 * @property {{weapon: boolean|string, shield: boolean|string}} equipped
 * @property {number} currency
 * @property {{id: string, type: string}} [companion]
 * @property {Object} [status]
 */

/**
 * NPC library record in game.json.
 * @typedef {SpriteData} NpcData
 * @property {boolean} [bounce]
 * @property {string} [projectile]
 * @property {{power: number, health: number}} [stats]
 * @property {string|Array<{id: string, chance: number}>} [drops]
 * @property {Array<{verb: string, dir: string, action?: ActionData}>} [states]
 */

/**
 * Map NPC instance. `id` points at `GameData.npcs`.
 * @typedef {Object} NpcRef
 * @property {string} id
 * @property {string} [ai]
 * @property {string} [type]
 * @property {boolean} [aggro]
 * @property {Spawn} spawn
 * @property {PayloadData} [payload]
 * @property {ActionData} [action]
 */

/**
 * Item library record in game.json.
 * @typedef {Object} ItemData
 * @property {string} id
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {string} image
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {string} [sound]
 * @property {{key: string, value: number}} [stat]
 * @property {number} [currency]
 * @property {string} [verb]
 * @property {string} [equip]
 * @property {string} [status]
 * @property {string} [projectile]
 */

/**
 * Map item instance. `id` points at `GameData.items`.
 * @typedef {Object} ItemRef
 * @property {string} id
 * @property {Spawn} spawn
 * @property {boolean} [dropin]
 * @property {DialogueData} [dialogue]
 */

/**
 * Object library record in game.json. Environmental tile arrays such as trees and houses.
 * @typedef {Object} ObjectData
 * @property {string} id
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {string} image
 * @property {TextureCell[][]} tiles
 */

/**
 * Map object instance. `id` points at `GameData.objects`.
 * @typedef {Object} ObjectRef
 * @property {string} id
 * @property {Spawn} spawn
 */

/**
 * FX library record in game.json.
 * @typedef {Object} FxData
 * @property {string} id
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {string} [layer]
 * @property {string} image
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {number} stepsX
 * @property {number} dur
 * @property {number} [opacity]
 * @property {Box} [hitbox]
 */

/**
 * Map FX instance. `id` points at `GameData.fx`.
 * FLOAT FX are queued onto the foreground layer at runtime.
 * @typedef {Object} FxRef
 * @property {string} id
 * @property {number} dur
 * @property {{x: number, y: number}} spawn
 * @property {string} [type]
 */

/**
 * Projectile library record in game.json.
 * @typedef {Object} ProjectileData
 * @property {string} id
 * @property {string} name
 * @property {string} image
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [offsetX]
 * @property {number} [offsetY]
 * @property {number} power
 * @property {string} [fx]
 * @property {string} [sound]
 * @property {number} [maxv]
 * @property {number} [controlmaxv]
 * @property {Object<string, Frame>} [dirs]
 */

/**
 * Active tile group painted onto a map.
 * @typedef {Object} ActiveTileData
 * @property {string} group
 * @property {"background"|"foreground"} layer
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {number} [stepsX]
 * @property {number} [friction]
 * @property {number} [elevation]
 * @property {string} [mask]
 * @property {ActionData[]} [actions]
 */

/**
 * Map event such as a door, dialogue boundary, or elevation change.
 * Door `map` values include the `maps/` prefix and `.json` suffix.
 * @typedef {Object} MapEventData
 * @property {[number, number]} coords
 * @property {string} type
 * @property {string} [map]
 * @property {Facing|string} [dir]
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [verb]
 * @property {number} [spawn]
 * @property {string} [sound]
 * @property {DialogueData} [dialogue]
 */

/**
 * One map texture cell. `0` is empty. A stack is one or more tileset pixel coords.
 * @typedef {0|Array<[number, number]>} TextureCell
 */

/**
 * Contents of game.json.
 * @typedef {Object} GameData
 * @property {string} id
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {number} tilesize
 * @property {{tilewidth: number, tileheight: number}} worldmapsize
 * @property {{tilewidth: number, tileheight: number}} indoormapsize
 * @property {number} resolution
 * @property {number} maxresolution
 * @property {boolean} diagonaldpad
 * @property {string} [icon]
 * @property {number} save
 * @property {number} release
 * @property {string} plugin
 * @property {string} currency
 * @property {Object<string, string>} sounds
 * @property {{image: string, music: string, text: string[]}} intro
 * @property {Object} [hud]
 * @property {GameHeroRef} hero
 * @property {HeroSpriteData[]} heroes
 * @property {Object} drops
 * @property {Object} stats
 * @property {ItemData[]} items
 * @property {NpcData[]} npcs
 * @property {ObjectData[]} objects
 * @property {FxData[]} fx
 * @property {ProjectileData[]} projectiles
 * @property {string[]} bundle
 */

/**
 * Contents of maps/&lt;id&gt;.json.
 * Query `?map=` must be the map id; `Player.getHeroData()` prefixes `maps/`, and the loader requires `.json`.
 * @typedef {Object} MapData
 * @property {string} id
 * @property {string} name
 * @property {"world"|"indoor"|string} type
 * @property {number} tilesize
 * @property {number} width
 * @property {number} height
 * @property {number} tilewidth
 * @property {number} tileheight
 * @property {number} collider
 * @property {boolean} [dialogue]
 * @property {string} image
 * @property {string} [snapshot]
 * @property {string} [thumbnail]
 * @property {string} [sound]
 * @property {Spawn[]} spawn
 * @property {Object} [cellauto]
 * @property {FxRef[]} fx
 * @property {ActiveTileData[]} tiles
 * @property {MapEventData[]} events
 * @property {NpcRef[]} npcs
 * @property {ItemRef[]} items
 * @property {ObjectRef[]} objects
 * @property {number[][]} collision
 * @property {{background: TextureCell[][], foreground: TextureCell[][]}} textures
 */

/**
 * Constructor data for a canvas layer.
 * Studio also passes `map` and `cash`; the engine uses `id`, `width`, and `height`.
 * @typedef {Object} MapLayerData
 * @property {string} id
 * @property {number} width
 * @property {number} height
 * @property {MapData} [map]
 * @property {boolean} [cash]
 */

/**
 * Query flags parsed from the game URL.
 * `map` is the bare map id; `Player.getHeroData()` turns it into `maps/<id>`.
 * @typedef {Object} PlayerQuery
 * @property {string|null} fps
 * @property {string|null} map
 * @property {string|null} items
 * @property {string|null} spawn
 * @property {string|null} debug
 * @property {string|null} status
 * @property {string|null} gamepad
 * @property {string|null} companion
 * @property {string|null} resolution
 * @property {string|null} nostorage
 */

/**
 * localStorage payload under `_2dk_game_storage`.
 * Death and Reset Game both depend on this payload staying consistent.
 * @typedef {Object} GameStorageData
 * @property {string} [map]
 * @property {Object} [quests]
 * @property {{id: string, type: string}} [companion]
 * @property {number} [playtime]
 * @property {boolean} [audio]
 * @property {number} [health]
 * @property {number} [maxHealth]
 * @property {number} [magic]
 * @property {number} [maxMagic]
 * @property {Position} [position]
 * @property {Facing} [dir]
 * @property {string} [layer]
 * @property {Object} [stats]
 * @property {Object} [equipped]
 * @property {string[]} [items]
 * @property {number} [currency]
 * @property {*} [status]
 * @property {Object} [statusEffects]
 * @property {number} [totalDeaths]
 * @property {number} [enemiesKilled]
 */

export {};
