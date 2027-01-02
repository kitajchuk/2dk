import Loader from "./Loader";



class GameAudio {
    constructor ( device, enabled = !device ) {
        this.device = device;
        this.enabled = enabled;
        this.sounds = {};
        this.buffers = {};
        this.build();
    }


    build () {
        // MARK: mobile-audio-disabled
        if ( !this.enabled || this.channels ) {
            return;
        }

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;

        this.context = new AudioContextClass();
        this.channels = {
            bgm: {
                node: new Audio(),
                open: false,
            },
            sfx: {
                gain: this.context.createGain(),
                source: null,
                open: false,
            },
            hero: {
                gain: this.context.createGain(),
                source: null,
                open: false,
            },
        };

        this.channels.bgm.node.loop = true;
        this.channels.bgm.node.volume = 0.4;
        this.channels.sfx.gain.gain.value = 0.6;
        this.channels.hero.gain.gain.value = 0.6;
        this.channels.sfx.gain.connect( this.context.destination );
        this.channels.hero.gain.connect( this.context.destination );
    }


    unlock () {
        // MARK: mobile-audio-disabled
        if ( !this.enabled || !this.context ) {
            return;
        }

        if ( this.context.state === "suspended" ) {
            this.context.resume();
        }
    }


    async loadSoundBuffers ( sounds ) {
        // MARK: mobile-audio-disabled
        if ( !this.enabled || !sounds ) {
            return;
        }

        const jobs = [];

        for ( const id in sounds ) {
            jobs.push( this.decodeBuffer( sounds[ id ] ) );
        }

        await Promise.all( jobs );
    }


    async decodeBuffer ( src ) {
        if ( this.buffers[ src ] ) {
            return this.buffers[ src ];
        }

        if ( this.decoding && this.decoding[ src ] ) {
            return this.decoding[ src ];
        }

        if ( !this.decoding ) {
            this.decoding = {};
        }

        this.decoding[ src ] = this.readBuffer( src ).then( ( buffer ) => {
            this.buffers[ src ] = buffer;
            delete this.decoding[ src ];
            return buffer;

        }).catch( () => {
            delete this.decoding[ src ];
        });

        return this.decoding[ src ];
    }


    async readBuffer ( src ) {
        const cached = Loader.cash( src );
        // decodeAudioData detaches the ArrayBuffer, so decode a copy of the cached bytes
        const bytes = cached instanceof ArrayBuffer ?
            cached.slice( 0 ) :
            await fetch( src ).then( ( response ) => response.arrayBuffer() );

        return this.context.decodeAudioData( bytes );
    }


    enable () {
        this.enabled = true;
        this.build();
        this.unlock();
    }


    disable () {
        if ( this.channels ) {
            this.stop();
            this.stopChannelSource( this.channels.sfx );
            this.stopChannelSource( this.channels.hero );
        }

        this.enabled = false;
    }


    stop () {
        // MARK: mobile-audio-disabled
        if ( !this.channels ) {
            return;
        }

        for ( const id in this.sounds ) {
            this.stopSound( id );
        }
    }


    addSound ( data ) {
        // MARK: mobile-audio-disabled
        if ( !this.sounds[ data.id ] ) {
            this.sounds[ data.id ] = data;
            this.sounds[ data.id ].playing = false;
        }

        if ( this.enabled && data.channel !== "bgm" ) {
            this.decodeBuffer( data.src );
        }
    }


    stopChannelSource ( channel ) {
        if ( !channel.source ) {
            return;
        }

        channel.source.onended = null;

        try {
            channel.source.stop();

        } catch ( error ) {
            // Source already ended
        }

        channel.source.disconnect();
        channel.source = null;
    }


    playBuffer ( channel, sound ) {
        const start = ( buffer ) => {
            if ( !buffer || !this.enabled ) {
                return;
            }

            this.unlock();
            this.stopChannelSource( channel );

            const source = this.context.createBufferSource();

            source.buffer = buffer;
            source.connect( channel.gain );
            source.onended = () => {
                if ( channel.source === source ) {
                    channel.source = null;
                }
            };
            channel.source = source;
            source.start( 0 );
        };

        const buffer = this.buffers[ sound.src ];

        if ( buffer ) {
            start( buffer );
            return;
        }

        this.decodeBuffer( sound.src ).then( start );
    }


    hitSound ( id ) {
        if ( !this.enabled ) {
            return;
        }

        const sound = this.sounds[ id ];

        if ( sound ) {
            this.playBuffer( this.channels[ sound.channel ], sound );
        }
    }


    // Dedicated hero sound channel
    heroSound ( id ) {
        if ( !this.enabled ) {
            return;
        }

        const sound = this.sounds[ id ];

        if ( sound ) {
            this.playBuffer( this.channels.hero, sound );
        }
    }


    playSound ( id ) {
        if ( !this.enabled ) {
            return;
        }

        const sound = this.sounds[ id ];

        if ( sound && !sound.playing ) {
            const channel = this.channels[ sound.channel ];

            if ( sound.channel === "bgm" ) {
                const playing = channel.node.src.split( "/" ).pop();
                const requesting = sound.src.split( "/" ).pop();

                if ( requesting !== playing ) {
                    channel.node.src = sound.src;
                }

                channel.node.play();

            } else {
                this.playBuffer( channel, sound );
            }

            this.sounds[ id ].playing = true;
        }
    }


    stopSound ( id ) {
        if ( !this.channels ) {
            return;
        }

        const sound = this.sounds[ id ];

        if ( sound && sound.playing ) {
            const channel = this.channels[ sound.channel ];

            this.sounds[ id ].playing = false;

            if ( sound.channel === "bgm" ) {
                channel.node.pause();

            } else {
                this.stopChannelSource( channel );
            }
        }
    }
}



export default GameAudio;
