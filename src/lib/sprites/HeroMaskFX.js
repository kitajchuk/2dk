import FX from "./FX";



/*******************************************************************************
* Hero Mask FX
* Used to display the mask the hero is wearing
*******************************************************************************/
export default class HeroMaskFX extends FX {
    constructor ( fx, hero, map, spawn ) {
        const data = {
            ...fx,
            spawn,
        };
        super( data, map );
        this.hero = hero;
    }
}
