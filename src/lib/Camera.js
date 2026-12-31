export default class Camera {
    constructor ( gamebox ) {
        this.gamebox = gamebox;
        this.player = this.gamebox.player;
        this.x = 0;
        this.y = 0;
        this.width = this.player.width * this.player.resolution;
        this.height = this.player.height * this.player.resolution;
        this.pan = null;
    }


    update () {
        if ( this.pan ) {
            if ( this.pan.to.x === this.x && this.pan.to.y === this.y ) {
                this.resetPan();
            } else {
                this.updatePan();
            }
            return;
        }

        const x = ( this.gamebox.hero.position.x - ( ( this.width / 2 ) - ( this.gamebox.hero.width / 2 ) ) );
        const y = ( this.gamebox.hero.position.y - ( ( this.height / 2 ) - ( this.gamebox.hero.height / 2 ) ) );

        if ( x >= 0 && x <= ( this.gamebox.map.width - this.width ) ) {
            this.x = x;

        } else if ( x >= ( this.gamebox.map.width - this.width ) ) {
            this.x = ( this.gamebox.map.width - this.width );

        } else {
            this.x = 0;
        }

        if ( y >= 0 && y <= ( this.gamebox.map.height - this.height ) ) {
            this.y = y;

        } else if ( y >= ( this.gamebox.map.height - this.height ) ) {
            this.y = ( this.gamebox.map.height - this.height );

        } else {
            this.y = 0;
        }
    }


    resetPan () {
        this.pan = null;
        this.gamebox.panning = false;
    }


    updatePan () {
        const poi = {
            x: this.x,
            y: this.y,
        };

        const speed = 2;
        const destination = this.pan.to;

        if ( Math.abs( poi.x - destination.x ) > speed ) {
            poi.x += poi.x < destination.x ? speed : -speed;

        } else {
            poi.x = destination.x;
        }

        if ( Math.abs( poi.y - destination.y ) > speed ) {
            poi.y += poi.y < destination.y ? speed : -speed;

        } else {
            poi.y = destination.y;
        }

        this.x = poi.x;
        this.y = poi.y;
    }


    panCamera ( x, y ) {
        this.pan = {
            to: {
                x,
                y,
            },
            reset: {
                x: this.x,
                y: this.y,
            }
        };
        this.gamebox.panning = true;
        this.gamebox.handleCriticalReset();
    }
}
