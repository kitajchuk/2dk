import Sprite from "./Sprite";



/*******************************************************************************
* Item Get
* Used to display the item the hero is getting
*******************************************************************************/
export default class ItemGet extends Sprite {
    constructor ( spawn, { verb, ...item }, map, hero ) {
        const data = {
            spawn,
            hitbox: {
                x: 0,
                y: 0,
                width: item.width,
                height: item.height,
            },
            verbs: {
                face: {
                    down: {
                        offsetX: item.offsetX,
                        offsetY: item.offsetY,
                    },
                },
            },
            ...item,
        };
        super( data, map );
        this.hero = hero;
    }


    applyPosition () {
        this.position = {
            x: this.hero.position.x + ( this.hero.width / 2 ) - ( this.width / 2 ),
            y: this.hero.position.y,
            z: -this.height,
        }
    }
}
