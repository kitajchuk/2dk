class GameAudio {
    constructor ( device ) {
        this.device = device;
        this.sounds = {};
        this.build();
    }


    build () {
        // MARK: mobile-audio-disabled
        if ( this.device ) {
            return;
        }

        this.channels = {
            bgm: {
                node: new Audio(),
                open: false,
            },
            sfx: {
                node: new Audio(),
                open: false,
            },
            hero: {
                node: new Audio(),
                open: false,
            },
        };

        this.channels.bgm.node.loop = true;
        this.channels.bgm.node.volume = 0.4;
        this.channels.sfx.node.loop = false;
        this.channels.sfx.node.volume = 0.6;
        this.channels.hero.node.loop = false;
        this.channels.hero.node.volume = 0.6;
    }


    stop () {
        // MARK: mobile-audio-disabled
        if ( this.device ) {
            return;
        }

        for ( const id in this.sounds ) {
            this.stopSound( id );
        }
    }


    addSound ( data ) {
        // MARK: mobile-audio-disabled
        if ( this.device ) {
            return;
        }

        if ( !this.sounds[ data.id ] ) {
            this.sounds[ data.id ] = data;
            this.sounds[ data.id ].playing = false;
        }
    }


    replayChannel ( channel, sound ) {
        const playing = channel.node.src.split( "/" ).pop();
        const requesting = sound.src.split( "/" ).pop();

        if ( requesting !== playing ) {
            channel.node.src = sound.src;

        } else if ( channel.node.readyState > 0 ) {
            channel.node.currentTime = 0;
        }

        channel.node.play();
    }


    hitSound ( id ) {
        const sound = this.sounds[ id ];

        if ( sound ) {
            this.replayChannel( this.channels[ sound.channel ], sound );
        }
    }


    // Dedicated hero sound channel
    heroSound ( id ) {
        const sound = this.sounds[ id ];

        if ( sound ) {
            this.replayChannel( this.channels.hero, sound );
        }
    }


    playSound ( id ) {
        const sound = this.sounds[ id ];

        if ( sound && !sound.playing ) {
            const channel = this.channels[ sound.channel ];
            const playing = channel.node.src.split( "/" ).pop();
            const requesting = sound.src.split( "/" ).pop();

            if ( requesting !== playing ) {
                channel.node.src = sound.src;
            }

            this.sounds[ id ].playing = true;

            channel.node.play();
        }
    }


    stopSound ( id ) {
        const sound = this.sounds[ id ];

        if ( sound && sound.playing ) {
            const channel = this.channels[ sound.channel ];

            this.sounds[ id ].playing = false;

            channel.node.pause();
        }
    }
}



export default GameAudio;
