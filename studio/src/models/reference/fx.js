/** @import { FxData } from "../../../../src/lib/types.js" */

// Maps reference source FX in game.json
const fxReference = {
    id: "",
    dur: 0,
    spawn: {
        x: 0,
        y: 0
    },
    type: ""
};

/** @type {FxData} */
module.exports = {
    id: "",
    name: "", 
    width: 0,
    height: 0,
    layer: "",
    image: "",
    offsetX: 0,
    offsetY: 0,
    stepsX: 0,
    dur: 0,
    opacity: undefined || 1.0,
    hitbox: {
        x: 0,
        y: 0,
        width: 0,
        height: 0
    }
};