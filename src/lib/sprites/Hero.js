import Utils from "../Utils";
import Config, { DIRS } from "../Config";
import Sprite from "./Sprite";
import Projectile from "./Projectile";
import FX from "./FX";
import { LiftedTile } from "./Tile";



/*******************************************************************************
* Hero
* There can be only one per Map
*******************************************************************************/
export default class Hero extends Sprite {
    constructor ( data, map ) {
        super( data, map );
        this.onscreen = true;
        this.magic = this.data.stats?.magic ?? 20;
        // Cannot increase magic beyond this value...
        this.maxMagic = this.magic;
        this.status = null;
        this.statusEffects = {};
        this.currency = this.data.currency || 0;
        this.equipped = this.data.equipped || {
            weapon: false,
            shield: false,
        };
        this.enemiesKilled = 0;
        this.totalDeaths = 0;
        this.itemGet = null;
        this.liftedTile = null;
        this.maskFX = null;
        this.items = [];
        // Hero controls are defined by the Player
        this.controls = this.player.controls;
        this.deathCounter = 0;
        this.kickCounter = 0;
        this.diveCounter = 0;
        this.projectile = null;
        this.projectileIndex = -1;
        this.projectileItem = null;
        this.projectileControlLocked = false;
        this.weaponProjectile = null;
        this.mode = Config.hero.modes.WEAPON;
        this.interact = {
            poi: {
                x: 0,
                y: 0,
                z: 0,
            },
            collision: {
                npc: false,
                door: false,
                tiles: false,
                event: false,
            },
            tiles: this.gamebox.createTileCollisionScratch(),
        };
        this._attackCollisionScratch = {
            enemy: false,
            item: false,
            tiles: false,
        };
        this.parkour = null;
        this.falling = null;
        this.lifting = null;
        this.lastPositionOnGround = this.position;
        // Spin properties for managing the spin-attack sequence
        this.spinCounter = 0;
        this.spinLocked = false;
        this.spinCharged = false;
        this.spinFrame = 0;
        this.spinFinal = false;
        this.buildSpinFrames();
    }


    visible () {
        return true;
    }


    hit ( power ) {
        if ( this.falling || this.diveCounter > 0 ) {
            return;
        }

        super.hit( power, 50, 150 );

        this.destroyLiftedTile();

        if ( !this.gamebox.swimming ) {
            this.resetSpin(); // Will call face( this.dir );
            this.physics.vz = -6;
        }
    }


    isDead () {
        return this.deathCounter > 0 || this.killed;
    }


    jump () {
        this.maskFX = null;
        this.resetMaxV();
        this.cycle( Config.verbs.JUMP, this.dir );
        this.physics.vz = -( this.map.data.tilesize / 3 );
        this.player.gameaudio.heroSound( Config.sounds.JUMP );
    }


    swimKick () {
        this.kickCounter = 30;
        this.physics.maxv = this.physics.controlmaxv * 4;
        this.player.gameaudio.heroSound( Config.sounds.JUMP );
    }


    swimDive () {
        this.diveCounter = 120;
        this.cycle( Config.verbs.DIVE, this.dir );
    }


    resetMaxV () {
        if ( this.spinLocked ) {
            this.physics.maxv = this.physics.controlmaxv / 2;

        } else {
            this.physics.maxv = this.physics.controlmaxv;
        }
    }


    resetItemGet () {
        this.itemGet = null;
        this.stillTimer = 0;
        this.face( "down" );
    }


    addMaskFX ( data ) {
        this.maskFX = new HeroMaskFX( data, this, this.map, {
            x: this.position.x,
            y: this.position.y,
        });
    }


    destroyLiftedTile () {
        if ( this.liftedTile ) {
            this.liftedTile.destroy();
        }
    }


/*******************************************************************************
* Stats
*******************************************************************************/
    checkStat ( stat, value ) {
        return this.getStat( stat ) >= value;
    }


    getStat ( stat ) {
        let itemEffects = 0
        for ( let i = this.items.length; i--; ) {
            if ( this.items[ i ].stat?.key === stat ) {
                itemEffects += this.items[ i ].stat.value;
            }
        }
        const statusEffects = this.statusEffects[ this.status ]?.[ stat ] ?? 0;
        const spinEffects = stat === "power" && this.isSpinAttack() ? 1 : 0;
        return this.stats[ stat ] + itemEffects + statusEffects + spinEffects;
    }


    updateStat ( stat, value ) {
        switch ( stat ) {
            case "health":
                this.health = Math.max( 0, Math.min( this.health + value, this.getMaxHealth() ) );
                break;
            case "magic":
                this.magic = Math.max( 0, Math.min( this.magic + value, this.maxMagic ) );
                break;
            default:
                this.stats[ stat ] += value;
                break;
        }
    }


    getMaxHealth () {
        return this.maxHealth * ( this.statusEffects[ this.status ]?.maxHealth ?? 1 );
    }


    hasFullHealth () {
        return this.health >= this.getMaxHealth();
    }


/*******************************************************************************
* Items
*******************************************************************************/
    applyStatus ( status ) {
        this.status = status;

        if ( this.data.status[ status ] ) {
            this.statusEffects[ status ] = this.data.status[ status ];

            // Max health is special (e.g. curse caps at 1/2 health)
            if ( this.statusEffects[ status ].maxHealth ) {
                this.health = this.maxHealth * this.statusEffects[ status ].maxHealth;
            }
        }
    }


    removeStatus () {
        this.status = null;
        this.statusEffects = {};
        this.health = this.maxHealth;
    }


    itemCheck ( id ) {
        const item = this.getItem( id );

        if ( item ) {
            if ( item.collect ) {
                return item.collected > 0;
            }

            return true;
        }

        return false;
    }


    getItem ( id ) {
        return this.items.find( ( item ) => item.id === id );
    }


    hasJump () {
        return this.items.some( ( item ) => item.verb === Config.verbs.JUMP );
    }


    hasSwim () {
        return this.items.some( ( item ) => item.verb === Config.verbs.SWIM );
    }


    hasMagic () {
        return this.items.some( ( item ) => item.stat?.key === "magic" );
    }


    canUseMagic () {
        return this.hasMagic() && this.magic > 0;
    }


    collectItem ( id, mapId ) {
        const item = this.getItem( id );

        if ( item ) {
            item.collected++;
            return;
        }

        this.giveItem( id, mapId );
    }


    takeCollectible ( id ) {
        const item = this.getItem( id );

        if ( item && item.collect ) {
            item.collected = Math.max( 0, item.collected - 1 );
        }
    }


    doItemGet ( item ) {
        if ( this.data.verbs.itemGet?.down ) {
            this.itemGet = new ItemGet( this.position, item, this.map, this );
            this.stillTimer = Infinity;
            this.cycle( "itemGet", "down" );
            this.player.gameaudio.heroSound( Config.sounds.ITEM_GET );
        }
    }


    giveItem ( id, mapId, { skipItemGet = false } = {} ) {
        const item = this.player.getMergedData({
            id,
            mapId,
        }, "items" );

        if ( !this.getItem( id ) ) {
            this.items.push( item );
        }

        if ( !skipItemGet ) {
            this.doItemGet( item );
        }

        // Only base equip (e.g. skip sword-beam)
        if ( item.equip && !item.projectile ) {
            this.equip( item.equip );
        }

        if ( item.projectile && item.equip === "weapon" ) {
            this.weaponProjectile = item;
        }

        if ( item.currency ) {
            this.receive( item.currency );
        }

        if ( item.status ) {
            this.applyStatus( item.status );
        }

        if ( item.cure && item.cure === this.status ) {
            this.removeStatus( item.cure );
        }

        if ( item.collect ) {
            item.collected = 1;
        }
    }


    takeItem ( id ) {
        const item = this.items.find( ( item ) => item.id === id );
    
        if ( !item ) {
            return;
        }

        this.items.splice( this.items.indexOf( item ), 1 );

        // Only base equip (e.g. skip sword-beam)
        if ( item.equip && !item.projectile ) {
            this.unequip( item.equip );
        }

        if ( item.projectile && item.equip === "weapon" ) {
            this.weaponProjectile = null;
        }

        if ( item.status ) {
            this.removeStatus();
        }
    }


/*******************************************************************************
* Currency
*******************************************************************************/
    pay ( amount ) {
        this.currency = Math.max( 0, this.currency - amount );
    }


    receive ( amount ) {
        this.currency += amount;
    }


/*******************************************************************************
* Equipped (weapon, shield, projectile etc...)
*******************************************************************************/
    equip ( eq ) {
        this.equipped[ eq ] = true;
    }


    unequip ( eq ) {
        this.equipped[ eq ] = false;
    }


    isEquipped ( eq ) {
        return this.equipped[ eq ] || false;
    }


    hasWeapon () {
        return this.equipped.weapon && this.data.weapon?.[ this.dir ]?.length;
    }


    getWeapon () {
        return this.items.find( ( item ) => item.equip === "weapon" && !item.projectile );
    }


    // E.g. The primary weapon available in the game -- whether the Hero currently "has" it or not
    getGameWeapon () {
        return this.player.data.items.find( ( item ) => item.equip === "weapon" && !item.projectile );
    }


    hasShield () {
        return this.equipped.shield && this.data.shield?.[ this.verb ]?.[ this.dir ]?.length;
    }


    hasProjectile () {
        return this.items.some( ( item ) => item.projectile );
    }


    getProjectiles () {
        return this.items.filter( ( item ) => item.projectile && !item.equip )
    }


    getWeaponProjectile () {
        return this.items.find( ( item ) => item.projectile && item.equip === "weapon" );
    }


    canFireWeaponProjectile () {
        return this.isWeaponMode() && this.getWeaponProjectile() && this.hasFullHealth() && !this.spinLocked;
    }


    canCycleProjectile () {
        const projectiles = this.getProjectiles();
        return projectiles.length > 1 && this.projectileIndex < projectiles.length - 1;
    }


    updateProjectileItem () {
        const projectiles = this.getProjectiles();
        
        if ( this.projectileIndex >= projectiles.length - 1 ) {
            this.projectileIndex = 0;

        } else {
            this.projectileIndex++;
        }

        this.projectileItem = projectiles[ this.projectileIndex ];
    }


    fireProjectile () {
        if ( this.projectile || !this.projectileItem ) {
            return;
        }

        const data = this.gamebox.player.getMergedData({
            id: this.projectileItem.projectile,
        }, "projectiles" );

        this.projectile = new HeroProjectile( data, this.dir, this, this.map );
    }


    fireWeaponProjectile () {
        if ( this.projectile || !this.weaponProjectile ) {
            return;
        }

        const data = this.gamebox.player.getMergedData({
            id: this.weaponProjectile.projectile,
        }, "projectiles" );

        this.projectile = new HeroProjectile( data, this.dir, this, this.map );
    }


    isProjectileLocked () {
        return this.isAttackBlocked() && this.projectile.data.spin && this.controls.b;
    }


    isAttackBlocked () {
        return this.projectile && this.isProjectileMode();
    }


    isWeaponMode () {
        return this.hasWeapon() && this.mode === Config.hero.modes.WEAPON;
    }


    isProjectileMode () {
        return this.hasProjectile() && this.mode === Config.hero.modes.PROJECTILE;
    }


/*******************************************************************************
* Spin attack handling
*******************************************************************************/
    hasSpin () {
        return this.data.spin;
    }


    isSpinAttack () {
        return this.spinCharged && this.frameJacked;
    }


    buildSpinFrames () {
        if ( this.hasSpin() ) {
            this.spinFrames = [];

            for ( let i = 0; i < this.data.spin.stepsX; i++ ) {
                this.spinFrames.push( this.data.spin.offsetX * ( i + 1 ) );
            }
        }
    }


    // Sequence is down, left, up, right for counter-clockwise spin (true to form)
    getSpinStartFrame () {
        const dirStep = this.data.spin.stepsX / 4; // Four cardinal directions

        switch ( this.dir ) {
            case "down":
                return 0;
            case "left":
                return dirStep;
            case "up":
                return dirStep * 2;
            case "right":
                return dirStep * 3;
        }
    }


    spinAttack () {
        // Know when to stop!
        if ( this.spinFinal ) {
            this.resetSpin();
            this.updateStat( "magic", -2 );
            return;
        }

        const offsetY = this.data.spin.offsetY;
        const offsetX = this.spinFrames[ this.spinFrame ];

        this.spritecel = [ offsetX, offsetY ];
        this.spinCounter++;
        this.frameJacked = true;

        if ( this.spinCounter % 2 === 0 ) {
            const startFrame = this.getSpinStartFrame();
            const nextFrame = this.spinFrame + 1 === this.data.spin.stepsX ? 0 : this.spinFrame + 1;

            // Mark last frame so we end the sequence on the next cycle
            if ( nextFrame === startFrame ) {
                this.spinFinal = true;
            }

            this.spinFrame = nextFrame;
        }
    }


    resetAttacking () {
        this.face( this.dir );
        this.spinCounter = 0;
        this.spinFrame = 0;
        this.frameJacked = false;
        this.frameStopped = false;
        this.gamebox.attacking = null;
    }


    // This is to hard cancel out of the spin attack sequence (e.g. from a tile fall)
    resetSpin () {
        this.spinLocked = false;
        this.spinCharged = false;
        this.spinFinal = false;
        this.resetAttacking();
    }


/*******************************************************************************
* Rendering
* Order is: blit, update, render
*******************************************************************************/
    blitAfter ( elapsed ) {
        if ( this.kickCounter > 0 ) {
            this.kickCounter--;
        }

        if ( this.diveCounter > 0 ) {
            this.diveCounter--;

            // Exit dive cycle here in case we're handling early return collision in gamebox...
            if ( this.diveCounter === 0 ) {
                this.cycle( Config.verbs.SWIM, this.dir );
            }
        }

        // We need to capture this here since during a lift the gamebox is LOCKED...
        if ( this.lifting ) {
            this.blitLifting( elapsed );
        }

        // We need to prevent an infinite attack loop so we force a face reset after the attack duration...
        if ( this.gamebox.attacking ) {
            this.blitAttacking( elapsed );
        }

        if ( this.maskFX ) {
            this.maskFX.blit( elapsed );
        }

        if ( this.itemGet ) {
            this.itemGet.blit( elapsed );
        }

        if ( this.liftedTile ) {
            this.liftedTile.blit( elapsed );
        }

        // Handle passive interaction
        this.blitPassiveInteraction( elapsed );
    }


    blitPassiveInteraction () {
        const nextPoi = this.getNextPoiByDir( this.dir, { ahead: true } );
        const poi = this.interact.poi;
        const collision = this.interact.collision;

        poi.x = nextPoi.x;
        poi.y = nextPoi.y;
        poi.z = nextPoi.z;

        collision.npc = this.gamebox.checkNPC( poi, this );
        collision.door = this.gamebox.checkDoor( poi, this );
        collision.tiles = this.gamebox.checkTiles( poi, this, this.interact.tiles );
        collision.event = this.gamebox.checkEvents( poi, this );
        const grabTile = this.canGrabTile( collision );
        const openTile = this.canOpenTile( collision );
        const keyQuest = openTile && openTile.instance.getQuest( Config.verbs.OPEN )?.checkItem === "key";
        const notLifting = !this.is( Config.verbs.LIFT ) && !this.is( Config.verbs.GRAB ) && !this.is( Config.verbs.PULL );
        const isOpenTile = openTile && keyQuest;
        const isGrabTile = grabTile || !notLifting;
        const isNPCRead = collision.npc && collision.npc.canInteract( this.dir );
        const isDoorRead = collision.door && ( collision.door.canInteract( this.dir ) || collision.door.canInteractQuest() );
        const isEventTalk = collision.event && collision.event.data.type === Config.events.DIALOGUE && collision.event.data.verb === Config.verbs.TALK;
        const isDialogue = this.gamebox.dialogue.active || isDoorRead || isNPCRead || isEventTalk;

        // Store anything we can reuse in the gamebox pressA function since this blit runs before the controls blit on each frame
        this.interact.grabTile = grabTile;
        this.interact.openTile = openTile;
        this.interact.notLifting = notLifting;
        this.interact.isEventTalk = isEventTalk;

        if ( isDialogue ) {
            this.interact.mode = Config.hero.interact.READ;

        } else if ( isGrabTile ) {
            this.interact.mode = Config.hero.interact.GRAB;

        } else if ( isOpenTile ) {
            this.interact.mode = Config.hero.interact.OPEN;

        } else if ( notLifting ) {
            this.interact.mode = null;
        }
    }


    blitLifting ( elapsed ) {
        this.lifting.timeElapsed = elapsed - this.lifting.timeStarted;

        if ( this.lifting.timeElapsed >= this.getDur( Config.verbs.LIFT ) ) {
            this.applyLifting();
        }
    }


    blitAttacking ( elapsed ) {
        this.gamebox.attacking.timeElapsed = elapsed - this.gamebox.attacking.timeStarted;

        if ( this.gamebox.attacking.timeElapsed < this.getDur( Config.verbs.ATTACK ) ) {
            return;
        }

        if ( !this.canUseMagic() || !this.isWeaponMode() || !this.hasSpin() ) {
            this.resetAttacking();
            return;
        }

        if ( this.controls.b && !this.isSpinAttack() ) {
            if ( this.controls.bHold ) {
                this.spinCharged = true;
                this.spinCounter++;

            } else {
                this.spinLocked = true;
                
                // Set the start frame for the spin attack
                this.spinFrame = this.getSpinStartFrame();

                // Force the final frame of the attack sprite cycle to "charge" up the spin
                this.frameStopped = true;
                this.frame = this.data.verbs[ this.verb ][ this.dir ].stepsX - 1;
                this.spritecel = this.getCel();
                this.physics.maxv = this.physics.controlmaxv / 2;
            }

            if ( !this.isIdle() && this.isOnGround() ) {
                this.physics.vz = -3;
            }

            return;
        }

        if ( this.spinCharged ) {
            this.spinAttack();

        } else {
            this.resetAttacking();
        }
    }


    update () {
        if ( this.gamebox.panning ) {
            this.updateWhilePanning();
            return;
        }

        // Handle player controls
        this.handleControls();

        // The physics stack...
        this.handleVelocity();
        this.handleGravity();
        this.applyGravity();

        if ( this.maskFX ) {
            this.maskFX.update();
        }

        if ( this.itemGet ) {
            this.itemGet.update();
        }

        if ( this.liftedTile ) {
            this.liftedTile.update();
        }
    }


    updateWhilePanning () {
        this.applyOffset();

        if ( this.maskFX ) {
            this.maskFX.applyOffset();
        }
    }


    renderAfter () {
        if ( this.maskFX ) {
            this.maskFX.render();
        }

        if ( this.itemGet ) {
            this.itemGet.render();
        }

        if ( this.liftedTile ) {
            this.liftedTile.render();
        }

        this.renderWeapon();
        this.renderShield();

        if ( this.player.query.debug ) {
            this.renderAfterDebug();
        }
    }


    renderWeapon () {
        if ( !( this.hasWeapon() && this.is( Config.verbs.ATTACK ) && this.mode === Config.hero.modes.WEAPON ) ) {
            return;
        }
        
        const flashWeapon = this.spinCharged && this.spinCounter % 5 === 0 && !this.isSpinAttack();
        const previousAlpha = this.player.renderLayer.context.globalAlpha;

        if ( flashWeapon ) {
            this.player.renderLayer.context.globalAlpha = 0.25;
        }

        const frame = this.getWeaponFrame();

        this.gamebox.draw(
            this.image,
            frame.offsetX,
            frame.offsetY,
            frame.width,
            frame.height,
            this.offset.x + frame.positionX,
            this.offset.y + frame.positionY,
            frame.width / this.scale,
            frame.height / this.scale
        );

        if ( flashWeapon ) {
            this.player.renderLayer.context.globalAlpha = previousAlpha;
        }
        
        // Don't handle attack collision on the "windup" frame
        // Can always provide more control over which frames are checked
        // This needs to handle the spin attack on EVERY frame...
        if ( this.frame > 0 || this.isSpinAttack() ) {
            this.handleAttackFrame();
        }

        if (
            // Fire on the last frame
            this.frame === this.data.weapon[ this.dir ].length - 1 && 
            !this.isSpinAttack() &&
            this.canFireWeaponProjectile()
        ) {
            this.fireWeaponProjectile();
        }
    }


    renderShield () {
        if ( !( this.hasShield() && !this.gamebox.attacking ) ) {
            return;
        }

        this.gamebox.draw(
            this.image,
            this.data.shield[ this.verb ][ this.dir ][ this.frame ].offsetX,
            this.data.shield[ this.verb ][ this.dir ][ this.frame ].offsetY,
            this.data.shield[ this.verb ][ this.dir ][ this.frame ].width,
            this.data.shield[ this.verb ][ this.dir ][ this.frame ].height,
            this.offset.x + this.data.shield[ this.verb ][ this.dir ][ this.frame ].positionX,
            this.offset.y + this.position.z + this.data.shield[ this.verb ][ this.dir ][ this.frame ].positionY,
            this.data.shield[ this.verb ][ this.dir ][ this.frame ].width / this.scale,
            this.data.shield[ this.verb ][ this.dir ][ this.frame ].height / this.scale
        );
    }

    
    renderAfterDebug () {
        this.player.renderLayer.context.save();
        this.player.renderLayer.context.globalAlpha = 0.5;
        this.player.renderLayer.context.fillStyle = Config.colors.teal;

        if ( this.hasWeapon() && this.is( Config.verbs.ATTACK ) ) {
            const weaponbox = this.getWeaponbox( "offset" );

            this.player.renderLayer.context.fillRect(
                weaponbox.x,
                weaponbox.y,
                weaponbox.width,
                weaponbox.height
            );
        }

        if ( this.hasShield() ) {
            const shieldbox = this.getShieldbox( "offset" );

            this.player.renderLayer.context.fillRect(
                shieldbox.x,
                shieldbox.y,
                shieldbox.width,
                shieldbox.height
            );
        }

        this.player.renderLayer.context.restore();
    }


/*******************************************************************************
* Handlers
*******************************************************************************/
    // Needs to be called for every frame of attack animation
    handleAttackFrame () {
        const weaponBox = this.getWeaponbox();
        const collision = this._attackCollisionScratch;

        collision.enemy = this.gamebox.checkEnemy( this.position, weaponBox );
        collision.item = this.gamebox.checkItems( this.position, weaponBox );
        collision.tiles = this.gamebox.checkTiles( this.position, weaponBox );

        if ( collision.item ) {
            this.gamebox.handleHeroItem( this.position, this.dir, collision.item );
        }

        if ( collision.enemy && collision.enemy.canBeAttacked( this ) ) {
            collision.enemy.hit( this.getStat( "power" ) );
        }

        // TODO: When we implement the spin attack sequence, we need to fix this so THOSE frames CAN trigger tile attacks...
        this.handleAttackTiles({ collision });
    }


    handleAttackTiles ({ collision, checkStop = false }) {
        if ( collision.tiles && collision.tiles.attack.length && !this.spinLocked ) {
            for ( let i = collision.tiles.attack.length; i--; ) {
                if ( collision.tiles.attack[ i ].attack && ( !checkStop || collision.tiles.attack[ i ].stop ) ) {
                    const attackAction = collision.tiles.attack[ i ].instance.canAttack();

                    if ( attackAction && !collision.tiles.attack[ i ].switch ) {
                        collision.tiles.attack[ i ].instance.attack( collision.tiles.attack[ i ].coord, attackAction );
                    }
                }
            }
        }
    }


    handleHealthCheck () {
        if ( this.health <= 0 ) {
            this.stillTimer = Infinity;
            this.deathCounter = 240;
            this.totalDeaths++;

            if ( this.maskFX ) {
                this.maskFX.paused = true;
            }

            if ( this.gamebox.swimming ) {
                this.cycle( Config.verbs.DIVE, "down" );

            } else if ( this.data.verbs.die?.down ) {
                this.cycle( "die", "down" );
            }

            this.player.gameaudio.stop();
            this.player.gameaudio.heroSound( Config.sounds.DEATH );
        }
    }


/*******************************************************************************
* Applications
* Hero uses custom position and offset determinance...
*******************************************************************************/
    applyPosition ( poi, dir ) {
        if ( this.parkour ) {
            this.applyParkour();
            this.applyHitbox();
            return;
        }

        if ( this.falling ) {
            this.applyFalling();
            this.applyHitbox();
            return;
        }

        if ( !this.gamebox.jumping ) {
            this.lastPositionOnGround = {
                x: this.position.x,
                y: this.position.y,
            };
        }

        // Don't allow the hero to change direction visually while spinLocked
        // The gamebox still allows the hero to move around while spinLocked
        if ( !this.spinLocked ) {
            this.dir = dir;
        }

        this.position.x = poi.x;
        this.position.y = poi.y;
        this.applyHitbox();
        this.applyHeroMask();
    }


    applyOpacity () {
        super.applyOpacity();

        // Camera animates to reset position but we omit the hero sprite visually
        // For standard fall (e.g. empty tiles) this isn't a big deal but...
        // For ledge jumping into water without flippers it looks odd to reset with the DIVE sprite cycle.
        if ( this.falling && this.falling.didReset && this.falling.resetCounter === 0 ) {
            this.player.renderLayer.context.globalAlpha = 0;
        }
    }


    applyLifting () {
        const activeTiles = this.map.getActiveTiles( this.gamebox.interact.tile.group );
        const spawn = {
            x: this.gamebox.interact.tile.coord[ 0 ] * this.map.data.tilesize,
            y: this.gamebox.interact.tile.coord[ 1 ] * this.map.data.tilesize,
        };

        this.player.gameaudio.heroSound( Config.sounds.LIFT );
        this.map.spliceActiveTile( this.gamebox.interact.tile.group, this.gamebox.interact.tile.coord );
        this.liftedTile = new LiftedTile( spawn, activeTiles, this.map, this );
        this.cycle( Config.verbs.LIFT, this.dir );
        this.physics.maxv = this.physics.controlmaxv / 2;
        this.gamebox.locked = false;
        this.lifting = null;
    }


    applyFalling () {
        if ( this.position.x === this.falling.reset.x && this.position.y === this.falling.reset.y ) {
            this.falling = null;
            this.frameStopped = false;
            this.gamebox.falling = false;
            this.face( this.dir );
            this.hit( 0.25 );
            return;
        }
        if ( this.position.x === this.falling.to.x && this.position.y === this.falling.to.y ) {
            this.falling.didReset = true;

            if ( !this.falling.resetCounter ) {
                this.falling.resetCounter = 30;

            } else if ( this.falling.resetCounter > 0 ) {
                this.falling.resetCounter--;
            }
        }
        this.applyFallingPosition();
    }


    applyFallingPosition () {
        if ( this.falling.resetCounter && this.falling.resetCounter > 0 ) {
            return;
        }

        const poi = {
            x: this.position.x,
            y: this.position.y,
            z: this.position.z,
        };

        // Ideally this is based on the duration of the fall verb for sprite cycle timing...
        // this.getDur( Config.verbs.FALL )

        const speed = 2;
        const destination = this.falling.didReset ? this.falling.reset : this.falling.to;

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

        this.applyPoi( poi );
    }


    applyParkour () {
        if ( this.parkour.didEventDoor ) {
            // The FALL will trigger a frameStopped, so we need to handle that...
            // This wouldn't work if he event verb was anything other than FALL...
            if ( this.frameStopped ) {
                this.frameStopped = false;
                this.applyParkourComplete();
                return;
            }
            return;
        }
        if ( this.position.x === this.parkour.poi.x && this.position.y === this.parkour.poi.y ) {
            if ( this.parkour.isEventDoor ) {
                if ( this.parkour.event.data.verb && this.can( this.parkour.event.data.verb ) ) {
                    this.parkour.didEventDoor = true;
                    this.cycle( this.parkour.event.data.verb, this.parkour.dir );

                } else {
                    this.applyParkourComplete();
                }
                return;
            }
            this.applyParkourLanding();
            return;
        }
        this.applyParkourPosition();
    }


    applyParkourPosition () {
        const poi = {
            x: this.position.x,
            y: this.position.y,
            z: this.position.z,
        };

        // Ideally this is based on the duration of the jump verb for sprite cycle timing...
        // this.getDur( Config.verbs.JUMP )

        const speed = this.parkour.elevation * 2 + 2;

        switch ( this.parkour.dir ) {
            case "left":
                poi.x = Math.max( poi.x - speed, this.parkour.poi.x );
                break;
            case "right":
                poi.x = Math.min( poi.x + speed, this.parkour.poi.x );
                break;
            case "up":
                poi.y = Math.max( poi.y - speed, this.parkour.poi.y );
                break;
            case "down":
                poi.y = Math.min( poi.y + speed, this.parkour.poi.y) ;
                break;
        }

        this.applyPoi( poi );
    }


    applyParkourComplete () {
        this.gamebox.handleCriticalReset();
        this.gamebox.handleHeroEventDoor( this.parkour.poi, this.parkour.dir, this.parkour.event );
        this.gamebox.jumping = false;
        this.parkour = null;
    }


    applyParkourLanding () {
        const attackAction = this.parkour.activeTiles && this.parkour.activeTiles.canAttack();

        if ( attackAction ) {
            this.parkour.activeTiles.attack( this.parkour.coords, attackAction );

            // Check surrounding tiles in case we technically land on multiple tiles
            const surroundingTiles = Utils.getSurroundingTileCoords( this.parkour.coords );

            for ( const pos in surroundingTiles ) {
                const tileCoords = [
                    surroundingTiles[ pos ].x,
                    surroundingTiles[ pos ].y,
                ];

                if ( this.parkour.activeTiles.isPushed( tileCoords ) ) {
                    this.parkour.activeTiles.attack( tileCoords, attackAction );
                }
            }
        }

        this.face( this.parkour.dir );
        this.gamebox.jumping = false;
        this.parkour = null;

        // Resume directional control if still active
        const dpad = this.player.gamepad.checkDpad();

        if ( dpad.length ) {
            for ( let i = 0; i < dpad.length; i++ ) {
                for ( let j = 0; j < dpad[ i ].dpad.length; j++ ) {
                    this.player.controls[ dpad[ i ].dpad[ j ] ] = true;
                }
            }
        }
    }


    applyHeroMask () {
        if ( this.maskFX ) {
            const maskX = this.position.x + ( ( this.width - this.maskFX.width ) / 2 );
            const maskY = this.position.y + ( ( this.height - this.maskFX.height ) );
            this.maskFX.position.x = maskX;
            this.maskFX.position.y = maskY;

            if ( this.isIdle() ) {
                this.maskFX.paused = true;
            } else {
                this.maskFX.paused = false;
            }
        }
    }


    applyOffset () {
        if ( this.gamebox.panning ) {
            super.applyOffset();
            return;
        }
        
        this.offset.x = ( this.gamebox.camera.width / 2 ) - ( this.width / 2 );
        this.offset.y = ( this.gamebox.camera.height / 2 ) - ( this.height / 2 );

        if ( this.gamebox.camera.x <= 0 ) {
            this.offset.x = this.position.x;

        } else if ( this.gamebox.camera.x >= ( this.map.width - this.gamebox.camera.width ) ) {
            this.offset.x = this.position.x - this.gamebox.camera.x;
        }

        if ( this.gamebox.camera.y <= 0 ) {
            this.offset.y = this.position.y;

        } else if ( this.gamebox.camera.y >= ( this.map.height - this.gamebox.camera.height ) ) {
            this.offset.y = this.position.y - this.gamebox.camera.y;
        }
    }


    applyCycle () {
        if ( this.parkour || this.falling || this.spinLocked ) {
            return;
        }

        // Lifting and carrying an object trumps all
        if ( this.is( Config.verbs.LIFT ) ) {
            this.cycle( Config.verbs.LIFT, this.dir );

        // Swimming needs to be captured...
        } else if ( this.gamebox.swimming ) {
            if ( this.diveCounter > 0 ) {
                this.cycle( Config.verbs.DIVE, this.dir );
            } else {
                this.cycle( Config.verbs.SWIM, this.dir );
            }

        // Jumping needs to be captured...
        } else if ( this.gamebox.jumping || this.gamebox.dropin ) {
            this.cycle( Config.verbs.JUMP, this.dir );

        // Attack needs to be captured...
        } else if ( this.gamebox.attacking ) {
            this.cycle( Config.verbs.ATTACK, this.dir );

        // Idle comes next...LIFT has it's own idle face...
        } else if ( this.idle.x && this.idle.y ) {
            this.face( this.dir );

        } else {
            this.cycle( Config.verbs.WALK, this.dir );
        }
    }


/*******************************************************************************
* Getters
*******************************************************************************/
    getWeaponFrame () {
        if ( this.isSpinAttack() ) {
            return this.data.spin.weapon[ this.spinFrame ];
        }

        return this.data.weapon[ this.dir ][ this.frame ];
    }


    // Use "offset" to draw weapon debug box
    getWeaponbox ( prop = "position" ) {
        const frame = this.getWeaponFrame();

        return {
            x: this[ prop ].x + frame.positionX,
            y: this[ prop ].y + frame.positionY,
            width: frame.width,
            height: frame.height,
            // Can be used for collision checks with other sprites etc...
            layer: this.layer,
            elevation: this.elevation,
        };
    }


    // Use "offset" to draw shield debug box
    getShieldbox ( prop = "position" ) {
        return {
            x: this[ prop ].x + this.data.shield[ this.verb ][ this.dir ][ this.frame ].positionX,
            y: this[ prop ].y + this.data.shield[ this.verb ][ this.dir ][ this.frame ].positionY,
            width: this.data.shield[ this.verb ][ this.dir ][ this.frame ].width,
            height: this.data.shield[ this.verb ][ this.dir ][ this.frame ].height,
            layer: this.layer,
            elevation: this.elevation,
        };
    }


    getPositionForNewMap () {
        if ( this.dir === "down" ) {
            return {
                x: this.position.x,
                y: 0,
                z: 0,
            };
        }

        if ( this.dir === "up" ) {
            return {
                x: this.position.x,
                y: this.map.height - this.height,
                z: 0,
            };
        }

        if ( this.dir === "right" ) {
            return {
                x: 0,
                y: this.position.y,
                z: 0,
            };
        }

        if ( this.dir === "left" ) {
            return {
                x: this.map.width - this.width,
                y: this.position.y,
                z: 0,
            };
        }
    }


/*******************************************************************************
* Checks
*******************************************************************************/
    canMoveWhileJumping ( collision, isElevationCollider = false ) {
        return (
            !( collision.map && !isElevationCollider ) &&
            !collision.npc &&
            !collision.enemy &&
            !collision.door &&
            !collision.camera &&
            !( collision.tiles && collision.tiles.action.length && collision.tiles.action.find( ( tile ) => {
                return tile.stop;
            }) )
        );
    }


    canResetMaxV () {
        return ( this.physics.maxv !== this.physics.controlmaxv && !this.is( Config.verbs.LIFT ) && !this.gamebox.swimming );
    }


    canEventDoor ( collision ) {
        return ( collision.event.data.type === Config.events.DOOR && !collision.event.data.verb );
    }


    canEventDive ( collision ) {
        return (
            collision.event.data.type === Config.events.DOOR &&
            collision.event.data.verb === Config.verbs.DIVE &&
            this.diveCounter > 0 &&
            this.diveCounter <= 60
        );
    }


    canEventBoundary ( collision ) {
        return ( collision.event.data.type === Config.events.BOUNDARY && collision.camera );
    }


    canEventDialogue ( collision ) {
        return ( collision.event.data.type === Config.events.DIALOGUE && collision.event.data.dialogue );
    }


    canLift ( dir ) {
        return ( dir === Config.opposites[ this.dir ] );
    }


    canGrabTile ( collision ) {
        if ( !collision.tiles || !collision.tiles.action.length ) {
            return false;
        }

        if ( !this.can( Config.verbs.LIFT ) || !this.can( Config.verbs.GRAB ) ) {
            return false;
        }
        
        const liftTiles = collision.tiles.action.filter( ( tile ) => {
            return tile.lift;
        });

        if ( !liftTiles.length ) {
            return false;
        }

        return Utils.getMostCollidingTile( liftTiles );
    }


    canOpenTile ( collision ) {
        if ( !collision.tiles || !collision.tiles.action.length ) {
            return false;
        }

        const openTiles = collision.tiles.action.filter( ( tile ) => {
            return tile.instance.canInteract( Config.verbs.OPEN );
        });

        if ( !openTiles.length ) {
            return false;
        }

        return Utils.getMostCollidingTile( openTiles );
    }


    canTileSwim ( collision ) {
        const { tiles } = collision;
        const swimTiles = tiles && tiles.action.filter( ( tile ) => {
            return tile.swim;
        });
        const tolerance = 5;

        if ( swimTiles && swimTiles.length ) {
            return swimTiles.some( ( tile ) => {
                return Utils.overlaps( tile.tilebox, this.footbox, tolerance );
            });
        }

        return false;
    }


    canTilePush ( collision ) {
        const { tiles } = collision;
        const pushTiles = tiles && tiles.action.filter( ( tile ) => {
            return tile.push;
        });

        if ( pushTiles && pushTiles.length ) {
            return Utils.getMostCollidingTile( pushTiles );
        }

        return false;
    }


    canTileJump ( dir, collision ) {
        const hasPassiveTiles = collision.tiles && collision.tiles.passive.length;

        if ( !hasPassiveTiles ) {
            return false;
        }

        const jumpTiles = collision.tiles.passive.filter( ( tile ) => tile.jump );

        if ( !jumpTiles.length ) {
            return false;
        }

        const firstJumpTile = jumpTiles[ 0 ];

        if ( jumpTiles.length > 1 ) {
            return jumpTiles.every( ( tile ) => {
                return tile.instance.canInteract( Config.verbs.JUMP ).dir === dir;
            });
        }

        return (
            (
                firstJumpTile.collides.width > ( firstJumpTile.tilebox.width / 2 ) ||
                firstJumpTile.collides.height > ( firstJumpTile.tilebox.height / 2 )
            ) &&
            firstJumpTile.instance.canInteract( Config.verbs.JUMP ).dir === dir
        );
    }


    canTileFall ( collision ) {
        const { tiles, empty } = collision;
        const fallTiles = tiles && tiles.action.filter( ( tile ) => {
            return tile.fall;
        });
        const tolerance = 5;

        if ( fallTiles && fallTiles.length ) {
            return fallTiles.some( ( tile ) => {
                return Utils.overlaps( tile.tilebox, this.footbox, tolerance );
            });
        }

        if ( empty ) {
            const emptyTile = empty.find( ( tile ) => {
                return Utils.overlaps( tile, this.footbox, tolerance );
            });

            if ( !emptyTile ) {
                return false;
            }

            const tileCoords = [
                emptyTile.x / this.map.data.tilesize,
                emptyTile.y / this.map.data.tilesize,
            ];

            const event = this.map.getEvent( tileCoords );

            if ( event ) {
                return false;
            }

            const fgTile = this.map.getEmptyTile( tileCoords, "foreground" );

            if ( fgTile !== 0 ) {
                return false;
            }

            return !!emptyTile;
        }

        return false;
    }


    canShield ( npc, tolerance = 10 ) {
        if ( !this.hasShield() ) {
            return false;
        }

        if ( npc.status && npc.status !== this.status ) {
            return false;
        }

        if ( this.dir === "left" && npc.hitbox.x + npc.hitbox.width <= this.hitbox.x + tolerance ) {
            return true;
        }

        if ( this.dir === "right" && npc.hitbox.x >= this.hitbox.x + this.hitbox.width - tolerance ) {
            return true;
        }

        if ( this.dir === "up" && npc.hitbox.y + npc.hitbox.height <= this.hitbox.y + tolerance ) {
            return true;
        }

        if ( this.dir === "down" && npc.hitbox.y >= this.hitbox.y + this.hitbox.height - tolerance ) {
            return true;
        }

        return false;
    }


    canAggroEnemy ( enemy ) {
        return !this.gamebox.dropin && !this.isDead();
    }
}



/*******************************************************************************
* Hero Mask FX
* Used to display the mask the hero is wearing
*******************************************************************************/
export class HeroMaskFX extends FX {
    constructor ( fx, hero, map, spawn ) {
        const data = {
            ...fx,
            spawn,
        };
        super( data, map );
        this.hero = hero;
    }
}


/*******************************************************************************
* Hero Projectile
* Used to display the projectile the hero is firing
*******************************************************************************/
export class HeroProjectile extends Projectile {
    constructor ( projectile, dir, hero, map ) {
        let customSpawn = undefined;
        if ( hero.canFireWeaponProjectile() ) {
            const frame = hero.getWeaponFrame();
            customSpawn = {
                x: hero.position.x + frame.positionX,
                y: hero.position.y + frame.positionY,
                width: frame.width,
                height: frame.height,
            };
        }
        super( projectile, dir, hero, map, customSpawn );
        this.isWeaponProjectile = hero.canFireWeaponProjectile();
        this.opacityCounter = 0;
        this.hero = hero;
        this.angle = null;
        this.dpadCheck = null;
    }


    // No sparks!
    init () {}


    kill () {
        super.kill();
        this.hero.projectileControlLocked = false;
    }


    update () {
        // TODO: This control handling could probably be improved...

        if ( this.hero.isProjectileLocked() || this.hero.projectileControlLocked ) {
            for ( let i = DIRS.length; i--; ) {
                if ( !this.hero.projectileControlLocked && DIRS[ i ] === this.flightDir ) {
                    this.controls[ DIRS[ i ] ] = true;

                } else {
                    this.controls[ DIRS[ i ] ] = this.hero.controls[ DIRS[ i ] ];
                }
            }

            this.dpadCheck = this.player.gamepad.checkDpad();

            if ( this.dpadCheck.length ) {
                this.hero.projectileControlLocked = true;
            }

        } else {
            for ( let i = DIRS.length; i--; ) {
                this.controls[ DIRS[ i ] ] = DIRS[ i ] === this.flightDir ? true : false;
            }
        }

        this.handleFlight();
        this.handleControls();
        this.updateStack();
    }


    applyOpacity () {
        if ( !this.isWeaponProjectile ) {
            super.applyOpacity();
            return;
        }

        this.opacityCounter++;

        if ( this.opacityCounter % 2 === 0 ) {
            this.player.renderLayer.context.globalAlpha = 0.25;
        }
    }


    applyPosition () {
        let poi = this.getNextPoi();

        if ( this.hero.projectileControlLocked ) {
            if ( !this.dpadCheck.length && this.angle !== null ) {
                poi = this.getNextPoiByAngle( this.angle );
            }

            const toNextX = poi.x - this.position.x;
            const toNextY = poi.y - this.position.y;
            this.angle = Math.atan2( toNextY, toNextX );
        }

        const { collision, isMapCollision } = this.gamebox.checkElevationCollision( this.position, this, {
            doors: this.gamebox.checkDoor( this.position, this ),
            camera: this.gamebox.checkCamera( this.position, this ),
            npc: this.gamebox.checkNPC( this.position, this ),
            enemy: this.gamebox.checkEnemy( this.position, this ),
        });

        const isCollision = (
            // Skip map check if we're on the elevation layer and so is the collider
            isMapCollision ||
            // Layer checks handled in collision checks above
            collision.npc ||
            collision.enemy ||
            collision.doors ||
            collision.camera ||
            this.canTileStop( collision )
        );

        if ( collision.tiles && this.data.spin ) {
            this.hero.handleAttackTiles({ collision, checkStop: true });
        }
        
        if ( isCollision ) {
            if ( collision.enemy && collision.enemy.canBeAttacked( this ) ) {
                collision.enemy.hit( this.data.power );
            }

            this.kill();

            return;
        }

        this.applyPoi( poi );
    }
}



/*******************************************************************************
* Item Get
* Used to display the item the hero is getting
*******************************************************************************/
export class ItemGet extends Sprite {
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
