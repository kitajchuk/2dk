import Sprite from "./Sprite";



/*******************************************************************************
* Quest interface
* TODO: Refactor because at this point the core NPC class doesn't use this...
*******************************************************************************/
export default class QuestSprite extends Sprite {
    constructor ( data, map ) {
        super( data, map );
    }


    checkQuestFlag ( quest ) {
        if ( this.data.action?.quest?.checkFlag ) {
            const { key, value } = this.data.action.quest.checkFlag;

            if ( key === quest ) {
                return this.gamequest.checkQuest( key, value );

            }
        }

        return false;
    }


    // Can be handled in the subclass...
    handleQuestFlagCheck () {}


    // Can be handled in the subclass...
    handleQuestItemCheck () {}


    handleQuestFlagUpdate ( setFlag ) {
        if ( !this.data.action?.quest?.setFlag && !setFlag ) {
            return;
        }

        const { key, value, reset } = setFlag || this.data.action.quest.setFlag;

        if ( this.gamequest.getCompleted( key ) ) {
            return;
        }

        this.gamequest.hitQuest( key, value, reset );
        this.gamebox.checkQuestFlags( key );
    }


    // Can be handled in the subclass...
    handleQuestItemUpdate () {}
}
