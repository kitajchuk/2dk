/** @import { ProjectileData } from "../../../../src/lib/types.js" */

/** @type {ProjectileData} */
module.exports = {
    id: "",
    name: "",
    image: "",
    width: undefined || 0,
    height: undefined || 0,
    offsetX: undefined || 0,
    offsetY: undefined || 0,
    power: 0,
    fx: undefined || "",
    sound: undefined || "",
    dirs: undefined || {
        down: {
            width: 0,
            height: 0,
            offsetX: 0,
            offsetY: 0,
        },
        up: {},
        left: {},
        right: {}
    }
};