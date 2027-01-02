import Config from "./Config";
import { renderMenu } from "./DOM";



export default class PlayerMenu {
    constructor ( player ) {
        this.player = player;
        this.timeout = null;
        this.build();
        this.bind();
    }


    build () {
        this.element = document.createElement( "div" );
        this.element.className = "_2dk__menu";
        this.player.element.appendChild( this.element );
    }


    show () {
        if ( this.timeout ) {
            clearTimeout( this.timeout );
            this.timeout = null;
        }

        if ( this.player.gamebox.hero ) {
            this.element.innerHTML = renderMenu( this.player );
        }

        this.element.classList.add( "is-active" );
    }


    hide () {
        this.element.classList.remove( "is-active" );
        this.timeout = setTimeout(() => {
            this.element.innerHTML = "";

        }, Config.player.hideDur );
    }


    bind () {
        this.element.addEventListener( "click", ( e ) => {
            const tab = e.target.closest( "[data-tab]" );

            if ( tab ) {
                const content = this.element.querySelector( `[data-content="${tab.dataset.tab}"]` );

                this.element.querySelectorAll( ".is-active" ).forEach( ( el ) => {
                    el.classList.remove( "is-active" );
                });
                tab.classList.add( "is-active" );
                content.classList.add( "is-active" );
                return;
            }

            const audio = e.target.closest( "[data-audio]" );

            if ( audio ) {
                this.player.setAudioEnabled( !this.player.audioEnabled );
                return;
            }

            const save = e.target.closest( "[data-save]" );
            
            if ( save ) {
                this.player.gamestorage.persist( this.player.gamebox );
                this.player.reset();
                return;
            }
            
            const reset = e.target.closest( "[data-reset]" );

            if ( reset ) {
                this.player.gamestorage.reset();
                this.player.playtime = 0;
                this.player.reset();
                return;
            }
        });
    }
}
