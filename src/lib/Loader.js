// @ts-check
/** @import { GameData, MapData } from "./types.js" */

const cache = {};



/**
 * Fetch and cache game assets by URL.
 */
export default class Loader {
    /**
     * Read or write the shared asset cache.
     * @param {string} [id]
     * @param {HTMLImageElement|Object|ArrayBuffer} [val]
     * @returns {*}
     */
    static cash ( id, val ) {
        if ( val ) {
            cache[ id ] = val;
        }

        return ( id ? cache[ id ] : undefined );
    }


    /**
     * Load one bundled resource by file extension.
     * @param {string} url
     * @returns {Promise<HTMLImageElement|Object|ArrayBuffer>|undefined}
     */
    load ( url ) {
        const type = url.split( "/" ).pop().split( "." ).pop();

        if ( type === "png" ) {
            return this.loadImage( url );

        } else if ( type === "mp3" ) {
            return this.loadAudio( url );

        } else if ( type === "json" ) {
            return this.loadJson( url );
        }
    }


    loadImage ( src ) {
        return new Promise( ( resolve, reject ) => {
            if ( cache[ src ] ) {
                return resolve( cache[ src ] );
            }

            const image = new Image();

            image.onload = () => {
                cache[ src ] = image;
                resolve( cache[ src ] );
            };

            image.onerror = () => {
                reject();
            };

            image.src = src;
        });
    }


    loadAudio ( src ) {
        return new Promise( ( resolve ) => {
            if ( cache[ src ] ) {
                return resolve( cache[ src ] );
            }

            fetch( src ).then( ( response ) => {
                return response.arrayBuffer();

            }).then( ( buffer ) => {
                cache[ src ] = buffer;
                resolve( cache[ src ] );

            }).catch( () => {
                resolve();
            });
        });
    }


    /**
     * @param {string} url
     * @returns {Promise<GameData|MapData|Object>}
     */
    loadJson ( url ) {
        return new Promise( ( resolve ) => {
            if ( cache[ url ] ) {
                return resolve( cache[ url ] );
            }

            fetch( url ).then( ( response ) => {
                response.json().then( ( json ) => {
                    cache[ url ] = json;
                    resolve( cache[ url ] );
                });
            });
        });
    }


    /**
     * Load game.json and every URL in `bundle`.
     * Skips mp3s when audio is disabled.
     * @param {string} game
     * @param {boolean} skipAudio
     * @param {(counter: number, length: number) => void} onLoadCallback
     * @returns {Promise<GameData>}
     */
    async loadBundle ( game, skipAudio, onLoadCallback ) {
        const data = await this.loadJson( game );

        let counter = 0;
    
        // MARK: mobile-audio-disabled
        // Mobile audio stays off until Options turns it on.
        const resources = skipAudio ? data.bundle.filter( ( url ) => {
            const type = url.split( "/" ).pop().split( "." ).pop();
            return type !== "mp3";
        }) : data.bundle;

        // Map bundle resource URLs to a Loader promise types for initialization...
        await Promise.all(
            resources.map( async ( url ) => {
                await this.load( url );
    
                counter++;

                onLoadCallback( counter, resources.length );
            })
        );

        return data;
    }


    /**
     * Load any bundled mp3s that were skipped while audio was disabled.
     * @param {GameData} data
     * @returns {Promise<void>}
     */
    async loadAudioBundle ( data ) {
        const resources = data.bundle.filter( ( url ) => {
            const type = url.split( "/" ).pop().split( "." ).pop();
            return type === "mp3";
        });

        await Promise.all(
            resources.map( ( url ) => {
                return this.load( url );
            })
        );
    }
}
