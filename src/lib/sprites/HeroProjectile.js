import { DIRS } from "../Config";
import Projectile from "./Projectile";



/*******************************************************************************
* Hero Projectile
* Used to display the projectile the hero is firing
*******************************************************************************/
export default class HeroProjectile extends Projectile {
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
