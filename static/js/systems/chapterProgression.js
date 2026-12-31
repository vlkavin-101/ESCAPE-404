export const CHAPTER_ONE = 'CHAPTER 1 - THE TERMINAL';
export const CHAPTER_TWO = 'CHAPTER 2 - THE FORGOTTEN FACILITY';
export const CHAPTER_THREE = 'CHAPTER 3 - THE TRUTH';
export const SECRET_ARCHIVE = 'SECRET ARCHIVE - SUBJECT 405';

const VALID_CLUE_IDS = new Set([
    'c1_voice',
    'c2_trial',
    'c3_origin',
    'c4_subject405'
]);

export function restoreProgress(savedProgress) {
    const saved = savedProgress && typeof savedProgress === 'object' && !Array.isArray(savedProgress)
        ? savedProgress
        : {};
    const collectedClues = new Set(
        Array.isArray(saved.collectedClues)
            ? saved.collectedClues.filter(clueId => VALID_CLUE_IDS.has(clueId))
            : []
    );
    const hasClue = clueId => collectedClues.has(clueId);
    const doorUnlocked = saved.doorUnlocked === true && hasClue('c1_voice');
    const archiveRecovered = saved.archiveRecovered === true &&
        saved.archiveRecoveryVerified === true &&
        doorUnlocked &&
        hasClue('c2_trial');
    const mainframeUnlocked = Boolean(
        saved.mainframeUnlocked === true &&
        archiveRecovered &&
        hasClue('c1_voice') &&
        hasClue('c2_trial')
    );
    const secretFileDecrypted = Boolean(
        saved.secretFileDecrypted === true &&
        mainframeUnlocked &&
        hasClue('c4_subject405')
    );

    return {
        collectedClues,
        doorUnlocked,
        archiveRecovered,
        mainframeUnlocked,
        secretFileDecrypted
    };
}

export function canEnterChapter(chapterName, progress) {
    const hasClue = clueId => progress.collectedClues.has(clueId);
    const chapterTwoReady = progress.doorUnlocked && hasClue('c1_voice');
    const chapterThreeReady = progress.archiveRecovered &&
        progress.mainframeUnlocked &&
        hasClue('c1_voice') &&
        hasClue('c2_trial');

    switch (chapterName) {
        case CHAPTER_ONE:
            return true;
        case CHAPTER_TWO:
            return chapterTwoReady;
        case CHAPTER_THREE:
        case SECRET_ARCHIVE:
            return chapterThreeReady;
        default:
            return false;
    }
}
