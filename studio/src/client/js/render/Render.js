const html = String.raw;



const renderTile = ( ctx, x, y, w, h, color, alpha ) => {
    ctx.globalAlpha = alpha || 0.75;
    ctx.fillStyle = color || window.lib2dk.Config.colors.blue;
    ctx.fillRect( x, y, w, h );
};


const renderGame = ( game ) => {
    return html`
        <div class="js-game-tile" data-game="${game.id}">
            <div>
                <img src="./games/${game.id}/${game.icon}" />
            </div>
            <span>${game.name}</span>
        </div>
    `;
};

const renderMap = ( map, game ) => {
    return html`
        <div class="js-map-tile" data-map="${map.id}">
            <div>
                <img src="./games/${game.id}/${map.thumbnail || map.image}" />
            </div>
            <span>${map.name}</span>
        </div>
    `;
};

const renderNPC = ( npc, game ) => {
    const id = `npc-${npc.id}`;
    const src = `./games/${game.id}/${npc.image}`;
    const state = npc.states[ 0 ];
    const offsetX = npc.verbs[ state.verb ][ state.dir ].offsetX;
    const offsetY = npc.verbs[ state.verb ][ state.dir ].offsetY;

    return html`
        <div class="js-npc-tile" data-npc="${npc.id}">
            <style>
                #${id} {
                    width: ${npc.width}px;
                    height: ${npc.height}px;
                    background-image: url(${src});
                    background-position: -${offsetX}px -${offsetY}px;
                }
            </style>
            <div id="${id}"></div>
            <div>${npc.name}</div>
        </div>
    `;
};

const renderSprite = ( sprite, game, type ) => {
    const id = `${type}-${sprite.id}`;
    const src = `./games/${game.id}/${sprite.image}`;
    const offsetX = sprite.offsetX;
    const offsetY = sprite.offsetY;

    return html`
        <div class="js-${type}-tile" data-${type}="${sprite.id}">
            <style>
                #${id} {
                    width: ${sprite.width}px;
                    height: ${sprite.height}px;
                    background-image: url(${src});
                    background-position: -${offsetX}px -${offsetY}px;
                }
            </style>
            <div id="${id}"></div>
            <div>${sprite.name}</div>
        </div>
    `;
};

const renderObject = ( object ) => {
    const id = `obj-${object.id}`;

    return html`
        <div class="js-obj-tile" data-obj="${object.id}">
            <canvas id="${id}" width="${object.width}" height="${object.height}"></canvas>
            <div>${object.name}</div>
        </div>
    `;
};

const renderSpawn = ( spawn, rect ) => {
    const id = `spawn-x${spawn.x}-y${spawn.y}`;

    return html`
        <div id="${id}" class="editor__block is-spawn js-spawn-tile" data-spawn-x="${spawn.x}" data-spawn-y="${spawn.y}">
            <style>
                #${id} {
                    top: ${spawn.y}px;
                    left: ${spawn.x}px;
                    width: ${rect.width}px;
                    height: ${rect.height}px;
                    position: absolute;
                }
            </style>
            ${window.feather.icons[ "map-pin" ].toSvg()}
        </div>
    `;
};

const renderEvent = ( event, map ) => {
    const cx = event.coords[ 0 ];
    const cy = event.coords[ 1 ];
    const x = cx * map.tilesize;
    const y = cy * map.tilesize;
    const id = `event-x${cx}-y${cy}`;
    const width = event.width || map.tilesize;
    const height = event.height || map.tilesize;

    return html`
        <div id="${id}" class="editor__block is-event js-event-tile" data-event-x="${cx}" data-event-y="${cy}">
            <style>
                #${id} {
                    top: ${y}px;
                    left: ${x}px;
                    width: ${width}px;
                    height: ${height}px;
                    position: absolute;
                }
            </style>
            ${window.feather.icons.clock.toSvg()}
        </div>
    `;
};


const renderActiveTile = ( coords, map ) => {
    const cx = coords[ 0 ];
    const cy = coords[ 1 ];
    const x = cx * map.tilesize;
    const y = cy * map.tilesize;
    const id = `tile-x${cx}-y${cy}`;

    return html`
        <div id="${id}" class="editor__block is-tiles js-active-tile" data-tile-x="${cx}" data-tile-y="${cy}">
            <style>
                #${id} {
                    top: ${y}px;
                    left: ${x}px;
                    width: ${map.tilesize}px;
                    height: ${map.tilesize}px;
                    position: absolute;
                }
            </style>
            ${window.feather.icons.activity.toSvg()}
        </div>
    `;
};

module.exports = {
    html,
    renderMap,
    renderNPC,
    renderSprite,
    renderObject,
    renderTile,
    renderGame,
    renderSpawn,
    renderEvent,
    renderActiveTile,
};
