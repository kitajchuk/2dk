export default class RenderQueue {
    constructor ( gamebox ) {
        this.gamebox = gamebox;
        this.player = this.gamebox.player;
        this.background = [];
        this.sprites = [];
        this.foreground = [];
        this.elevation = [];
    }


    clear () {
        this.background.length = 0;
        this.sprites.length = 0;
        this.foreground.length = 0;
        this.elevation.length = 0;
    }


    // Supports anything with a "render" method and a "layer" property
    add ( sprite ) {
        this[ sprite.layer ].push( sprite );
    }


    render () {
        for ( let i = 0; i < this.background.length; i++ ) {
            this.safeRender( this.background[ i ] );
        }

        for ( let i = 0; i < this.sprites.length; i++ ) {
            this.safeRender( this.sprites[ i ] );
        }

        for ( let i = 0; i < this.foreground.length; i++ ) {
            this.safeRender( this.foreground[ i ] );
        }

        for ( let i = 0; i < this.elevation.length; i++ ) {
            this.safeRender( this.elevation[ i ] );
        }
    }


    safeRender ( sprite ) {
        sprite.render();

        // Isolate queued draws without snapshotting the full canvas state.
        this.player.renderLayer.context.globalAlpha = 1;
        this.gamebox.resetTransform();
    }
}
