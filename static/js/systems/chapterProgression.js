export const CHAPTER_ONE = 'CHAPTER 1 - THE TERMINAL';
export const CHAPTER_TWO = 'CHAPTER 2 - THE PEOPLE WHO NEVER LEFT';
export const CHAPTER_THREE = 'CHAPTER 3 - THE LABORATORY';
export const CHAPTER_FOUR = 'CHAPTER 4 - THE TRUTH';
export const SECRET_ARCHIVE = 'SECRET ARCHIVE - SUBJECT 405';

export const PATIENT_RECORD_IDS = ['401', '402', '403', '404'];
export const PATIENT_RECORD_ANSWERS = {
    '401': 'failed-transfer',
    '402': 'rejected-reconstruction',
    '403': 'memory-fragmentation',
    '404': 'successful-transfer'
};
export const OBSERVATION_RECORDING_IDS = ['record-01', 'record-02', 'record-03', 'record-04'];
export const AUTHENTIC_RECORDING_ID = 'record-03';
export const MEMORY_FRAGMENT_IDS = ['memory-01', 'memory-02', 'memory-03', 'memory-04'];
export const MEMORY_SEQUENCE = MEMORY_FRAGMENT_IDS;
export const FINAL_AUTHORIZATION_STAGES = ['records', 'recording', 'memory'];

const VALID_CLUE_IDS = new Set([
    'c1_voice',
    'c2_trial',
    'c3_origin',
    'c4_subject405'
]);

function validIdList(value, allowedIds) {
    return Array.isArray(value)
        ? Array.from(new Set(value.filter(id => allowedIds.includes(id))))
        : [];
}

function validAnswerMap(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(PATIENT_RECORD_IDS
        .filter(id => value[id] === PATIENT_RECORD_ANSWERS[id])
        .map(id => [id, value[id]]));
}

function validDraftMap(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(PATIENT_RECORD_IDS
        .filter(id => Object.values(PATIENT_RECORD_ANSWERS).includes(value[id]))
        .map(id => [id, value[id]]));
}

export function restoreForgottenWingProgress(savedWing, doorUnlocked) {
    const saved = savedWing && typeof savedWing === 'object' && !Array.isArray(savedWing)
        ? savedWing
        : {};
    const entered = saved.entered === true && doorUnlocked;
    const patientRecordsFound = validIdList(saved.patientRecordsFound, PATIENT_RECORD_IDS);
    const patientRecordAnswers = validAnswerMap(saved.patientRecordAnswers);
    const patientRecordDraft = validDraftMap(saved.patientRecordDraft);
    const patientRecordsComplete = saved.patientRecordsComplete === true &&
        entered &&
        PATIENT_RECORD_IDS.every(id => patientRecordsFound.includes(id)) &&
        PATIENT_RECORD_IDS.every(id => patientRecordAnswers[id] === PATIENT_RECORD_ANSWERS[id]);
    const observationRecordingsFound = validIdList(saved.observationRecordingsFound, OBSERVATION_RECORDING_IDS);
    const authenticRecordingIdentified = saved.authenticRecordingIdentified === true &&
        patientRecordsComplete &&
        OBSERVATION_RECORDING_IDS.every(id => observationRecordingsFound.includes(id)) &&
        saved.authenticRecordingAnswer === AUTHENTIC_RECORDING_ID;
    const memoryFragmentsFound = validIdList(saved.memoryFragmentsFound, MEMORY_FRAGMENT_IDS);
    const memorySequence = validIdList(saved.memorySequence, MEMORY_FRAGMENT_IDS);
    const memorySequenceCompleted = saved.memorySequenceCompleted === true &&
        authenticRecordingIdentified &&
        MEMORY_FRAGMENT_IDS.every(id => memoryFragmentsFound.includes(id)) &&
        MEMORY_SEQUENCE.every((id, index) => memorySequence[index] === id);
    const finalAuthorizationStages = validIdList(saved.finalAuthorizationStages, FINAL_AUTHORIZATION_STAGES);
    const finalExitAuthorized = saved.finalExitAuthorized === true &&
        patientRecordsComplete &&
        authenticRecordingIdentified &&
        memorySequenceCompleted &&
        FINAL_AUTHORIZATION_STAGES.every(stage => finalAuthorizationStages.includes(stage));
    const completed = saved.completed === true && finalExitAuthorized && entered;
    const doorsOpen = validIdList(saved.doorsOpen, ['return', 'patient', 'observation', 'lab', 'records', 'exit'])
        .filter(id => ({
            return: saved.entered === true && doorUnlocked,
            patient: patientRecordsComplete,
            observation: patientRecordsComplete,
            lab: authenticRecordingIdentified,
            records: memorySequenceCompleted,
            exit: completed
        })[id]);
    if (completed && !doorsOpen.includes('exit')) doorsOpen.push('exit');

    return {
        entered,
        patientRecordsFound,
        patientRecordAnswers,
        patientRecordDraft,
        patientRecordsComplete,
        observationRecordingsFound,
        recordingSelection: OBSERVATION_RECORDING_IDS.includes(saved.recordingSelection)
            ? saved.recordingSelection
            : '',
        authenticRecordingIdentified,
        authenticRecordingAnswer: authenticRecordingIdentified ? AUTHENTIC_RECORDING_ID : null,
        memoryFragmentsFound,
        memorySequence,
        memorySequenceCompleted,
        finalAuthorizationStages,
        finalExitAuthorized,
        completed,
        events: {
            lightsSequencePlayed: saved.events?.lightsSequencePlayed === true,
            emptyRoomSoundPlayed: saved.events?.emptyRoomSoundPlayed === true,
            silhouettePlayed: saved.events?.silhouettePlayed === true,
            terminalWakePlayed: saved.events?.terminalWakePlayed === true,
            finalSequencePlayed: saved.events?.finalSequencePlayed === true
        },
        doorsOpen
    };
}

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
    const forgottenWing = restoreForgottenWingProgress(saved.forgottenWing, doorUnlocked);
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
        forgottenWing,
        archiveRecovered,
        mainframeUnlocked,
        secretFileDecrypted
    };
}

export function canEnterChapter(chapterName, progress) {
    const hasClue = clueId => progress.collectedClues.has(clueId);
    const chapterTwoReady = progress.doorUnlocked && hasClue('c1_voice');
    const chapterThreeReady = chapterTwoReady &&
        Boolean(progress.forgottenWing && progress.forgottenWing.completed);
    const chapterFourReady = chapterThreeReady &&
        progress.archiveRecovered &&
        progress.mainframeUnlocked &&
        hasClue('c1_voice') &&
        hasClue('c2_trial');

    switch (chapterName) {
        case CHAPTER_ONE:
            return true;
        case CHAPTER_TWO:
            return chapterTwoReady;
        case CHAPTER_THREE:
            return chapterThreeReady;
        case CHAPTER_FOUR:
        case SECRET_ARCHIVE:
            return chapterFourReady;
        default:
            return false;
    }
}
