2dk
===

> For the love of 2D. A JavaScript SDK.


[![Netlify Status](https://api.netlify.com/api/v1/badges/b6bd6820-200c-492b-86e1-5d9c42456b87/deploy-status)](https://app.netlify.com/sites/2dk/deploys)


2dk is a hobby project combining my love for web technologies and my nostalgic passion for 2D gaming, specifically the Game Boy era. 
It's an ongoing creative outlet, as I have the time, to tinker and develop new features across the engine and studio software.

<img src="./public/2dk.png" width="100%" />

## The process
I've followed a pretty simple model: games should be created in the studio software in a designer like fashion and game makers should never write a lick of code. To do this I iterate on the best models for the game data, hard-code it, develop support for it in the game engine and circle back to adding support for it in the studio software. The game engine is always some amount ahead of the studio software's support for the features. Eventually I'll get around to better documenting how the game engine works and therefore how these features work in the studio software.

## Game bundles
A 2dk game is a static [PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) that contains all its own resources and data files. The Player, or engine, has a mobile first philosophy behind it and is designed to be played as a standalone web app on your phone. It handles offline mode with a [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) that caches all the game resources.

<img src="./public/img/mobile-01.png" width="100%" />

## Game making
It's basically Photoshop for 2D map painting. You can paint background and foreground layers as well has a basic map collision layer. You can add NPCs to the maps and give them various attributes like dialogue, roaming AIs, projectiles etc. You can also manage meta layers to create spawn points, map events and active tiles.

I've been using my favorite game [Link's Awakening](https://www.zeldadungeon.net/wiki/The_Legend_of_Zelda:_Link%27s_Awakening) as a model for the game engine and mechanics of the `TopView` plugin for the `Player`. The developer demo is a Zelda-based game called [The Missing Link](https://2dk.kitajchuk.com/games/the_missing_link/). This game is based on some very old dabbling with the [Akihabara](https://github.com/akihabara/akihabara/) game library from quite a long time ago. I've archived that game [here](https://github.com/kitajchuk/legacy-the-missing-link).



<img src="./public/img/screenshot-01.jpg" width="100%" />



## Getting started
To develop clone this repo and then:

```shell
# Install packages
pnpm install

# Run local dev server for static frontend
# Runs watch scripts for all resources for an easy dev experience at localhost:8000
pnpm dev
```



## Studio software
The studio software is an [Electron](https://www.electronjs.org/) application. Currently there are no package scripts for the software distribution as the project is still in what I would consider alpha development. To run the electron application for local development:

```shell
# From project root install packages
pnpm install

# From project root build all resources
pnpm build

# Move to studio software directory
cd studio

# Install packages
pnpm install

# Run the electron app
pnpm dev
```

#### Audio compression
As of right now the ability for uploaded audio files (mp3) to be compressed requires the installation of [lame](https://lame.sourceforge.io/). For macos you can simply `brew install lame`. The electron software then uses [node-lame](https://www.npmjs.com/package/node-lame) for the compression (only if `lame` is available). Ideally the software will bundle the lame executable for each distro when we get there.

#### Resources
I've found the [Mozilla Gaming](https://developer.mozilla.org/en-US/docs/Games) docs to be quite helpful. I used these to implement the [Gamepad](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API) API so I can play with my USB NES controller when developing in electron.



## Open source
I've been trying to keep track of where I've found resources online. Stuff like sprites, tiles and audio.

#### Assets
* Sounds & Music from LA from [khinsider](https://downloads.khinsider.com/game-soundtracks/album/link-s-awakening-dx)
* Sprites & Tiles from [The Sprites Resource](https://www.spriters-resource.com/game_boy_gbc/thelegendofzeldalinksawakeningdx)
* Music from [OpenGameArt](https://opengameart.org/)
* Music from [playonloop](https://www.playonloop.com/)
* Music from [tannerhelland](https://tannerhelland.com/)
* Sprites sourced from rips by
  * [Bruce Juice](https://www.spriters-resource.com/game_boy_gbc/thelegendofzeldalinksawakeningdx/asset/9452/)
    * No profile so linking to at least one sheet used
  * [Darth RPG](https://www.spriters-resource.com/profile/darth+rpg/)
  * [Shawn](https://www.spriters-resource.com/profile/shawn/)
* Tiles sourced from rips by
  * [Jermungandr](https://www.spriters-resource.com/profile/jermungandr/)
  * [Red Mage Moogle](https://www.spriters-resource.com/game_boy_gbc/thelegendofzeldalinksawakeningdx/asset/9457/?source=genre)
    * No profile so linking to at least one sheet used
  * [KOOLKID67890](https://www.spriters-resource.com/profile/koolkid67890/)

#### Inspiration
* I'm an OG fan of [kesiev's](https://github.com/kesiev) original [Akihabara](https://github.com/akihabara/akihabara/) work
* [Gotta Code Them All](https://www.slideshare.net/Berttimmermans/gotta-code-them-all-a-pokmon-and-html5-lovestory) got me thinking back in the day as well



## Disclaimer
*I take no credit for the Nintendo IPs used for the Zelda demo game nor for the artwork and designs. All I've done is increased the resolution of sprites and tilesets I've compiled from the internet.*
