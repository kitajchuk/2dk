import TopView from "./plugins/TopView";
import FX from "./sprites/FX";
import NPC from "./sprites/NPC";
import Hero from "./sprites/Hero";
import ItemGet from "./sprites/ItemGet";
import HeroProjectile from "./sprites/HeroProjectile";
import { LiftedTile } from "./sprites/Tile";
import Sprite from "./sprites/Sprite";
import QuestSprite from "./sprites/QuestSprite";
import Enemy from "./sprites/Enemy";
import EnemyAggro from "./sprites/EnemyAggro";
import Companion from "./sprites/Companion";
import ItemDrop from "./sprites/ItemDrop";
import KeyItem from "./sprites/KeyItem";
import KeyItemDrop from "./sprites/KeyItemDrop";
import Door from "./sprites/Door";
import Projectile from "./sprites/Projectile";
import Config from "./Config";
import Controller from "./Controller";
import Dialogue from "./Dialogue";
import GameAudio from "./GameAudio";
import GameBox from "./GameBox";
import Camera from "./Camera";
import RenderQueue from "./RenderQueue";
import GamePad from "./GamePad";
import GameQuest from "./GameQuest";
import GameWorker from "./GameWorker";
import GameStorage from "./GameStorage";
import Loader from "./Loader";
import Map from "./maps/Map";
import MapFX from "./maps/MapFX";
import MapLayer from "./maps/MapLayer";
import MapEvent from "./maps/MapEvent";
import MapObject from "./maps/MapObject";
import MapOccluder from "./maps/MapOccluder";
import ActiveTiles from "./maps/ActiveTiles";
import TileBox from "./maps/TileBox";
import Player from "./Player";
import PlayerMenu from "./PlayerMenu";
import Spring from "./Spring";
import Utils from "./Utils";
import CellAuto from "./vendor/CellAuto";
import CellAutoMap from "./maps/CellAutoMap";
import HUD from "./HUD";
import * as DOM from "./DOM";



const lib = {
    // plugins
    TopView,

    // sprites
    FX,
    NPC,
    Hero, ItemGet, HeroProjectile,
    LiftedTile,
    Door,
    Enemy, EnemyAggro,
    Sprite, QuestSprite,
    ItemDrop,
    Companion,
    Projectile,
    KeyItem, KeyItemDrop,

    // ...rest
    Config,
    Controller,
    Dialogue,
    GameAudio,
    GameBox, Camera, RenderQueue,
    GamePad,
    GameQuest,
    GameWorker,
    GameStorage,
    Loader,
    Map, MapFX, MapLayer, MapEvent, MapObject, MapOccluder, ActiveTiles, TileBox,
    CellAutoMap,
    Player, PlayerMenu,
    Spring,
    Utils,
    HUD,
    DOM,

    // vendor
    CellAuto,

};



window.lib2dk = lib;



export default lib;
