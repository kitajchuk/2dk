/** @import { Spawn } from "../../../../src/lib/types.js" */

/** @type {Spawn} */
module.exports = {
    x: 0,
    y: 0,
    dir: undefined || "down",
    dropin: undefined || false,
    quest: undefined || {
        checkFlag: undefined || {
            key: "",
            value: 1,
        },
        checkSpawn: undefined || {
            key: "",
            value: 1,
        },
    }
};
