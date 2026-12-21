
"use strict";

/* CrazyGames SDK Initialization */
// const crazyGamesSdkReady = (async () => {
//     try {
//         if (!window.CrazyGames?.SDK) {
//             console.warn("CrazyGames SDK unavailable.");
//             return false;    
//         }

//         await window.CrazyGames.SDK.init();
//         console.log("CrazyGames SDK initialized.");
//         return true;
//     } catch (error) {
//         console.warn("CrazyGames SDK initialization failed:", error);
//         return false;
//     }
// })();
// function requestMidgameAd() {
//     return new Promise(resolve => {
//         let settled = false;
//         let timeoutId;

//         const finishAdFlow = () => {
//             if (settled) return;
//             settled = true;
//             clearTimeout(timeoutId);
//             resolve();
//         };

//         timeoutId = setTimeout(() => {
//             console.warn("Ad callback timed out. Continuing game.");
//             finishAdFlow();
//         }, 15000);

//         (async () => {
//             const sdkReady = await crazyGamesSdkReady;

//             if (!sdkReady || !window.CrazyGames?.SDK?.ad) {
//                 console.warn("CrazyGames ads unavailable.");
//                 finishAdFlow();
//                 return;
//             }

//             try {
//                 window.CrazyGames.SDK.ad.requestAd("midgame", {
//                     adStarted: () => {
//                         console.log("Midgame ad started");
//                     },
//                     adFinished: finishAdFlow,
//                     adError: error => {
//                         console.warn("Midgame ad error:", error);
//                         finishAdFlow();
//                     }
//                 });
//             } catch (error) {
//                 console.warn("Midgame ad request failed:", error);
//                 finishAdFlow();
//             }
//         })().catch(error => {
//             console.warn("Ad flow failed:", error);
//             finishAdFlow();
//         });
//     });
// }

// poki

const pokiSDKReady = (async () => {
    try {
        await PokiSDK.init();
        console.log("Poki SDK initialized successfully");
        return true;
    } catch (error) {
        console.warn("Poki SDK initialization failed:", error);
        return false;
    }
})();
function pokiGameplayStart() {
    if (window.PokiSDK) {
        window.PokiSDK.gameplayStart();
    }
}

function pokiGameplayStop() {
    if (window.PokiSDK) {
        window.PokiSDK.gameplayStop();
    }
}

async function pokiCommercialBreak() {
    if (!window.PokiSDK) return;

    try {
        await window.PokiSDK.commercialBreak();
    } catch (error) {
        console.warn("Poki commercial break failed:", error);
    }
}
/* =====================================
   CONFIGURATION
===================================== */

const WORD_LENGTH = 5;
const MAX_ATTEMPTS = 6;
const MAX_HINTS = 3;
const DICTIONARY_URL = "wordle-dictionary.txt";

const BLOCKED_WORDS = new Set(["VANSH"]);
const ANSWER_CANDIDATES = [
    "APPLE", "CRANE", "LIGHT", "HOUSE", "HELLO",
    "BRAVE", "BREAD", "CLOUD", "DREAM", "GREEN",
    "PLANT", "SMILE", "SOUND", "STONE", "TRAIN",
    "WATER", "WORLD", "YOUNG", "GRACE", "MONEY",
    "NIGHT", "HEART", "SHARE", "EARTH", "QUICK",
    "SWEET", "SPACE", "FRUIT", "POWER", "THINK",
    "UNCLE", "BUNNY"
];

/* =====================================
   DOM
===================================== */

const board = document.getElementById("gameBoard");
const keyboard = document.getElementById("keyboard");

const currentAttemptEl = document.getElementById("currentAttempt");
const maxAttemptsEl = document.getElementById("maxAttempts");
const hintCountEl = document.getElementById("hintCount");
const hintModalCountEl = document.getElementById("hintModalCount");
const messageEl = document.getElementById("message");

const resultModal = document.getElementById("resultModal");
const resultTitle = document.getElementById("resultTitle");
const resultDescription = document.getElementById("resultDescription");
const answerWordEl = document.getElementById("answerWord");

const invalidWordModal = document.getElementById("invalidWordModal");
const hintModal = document.getElementById("hintModal");
const helpModal = document.getElementById("helpModal");

const hintBtn = document.getElementById("hintBtn");
const confirmHintBtn = document.getElementById("confirmHintBtn");
const cancelHintBtn = document.getElementById("cancelHintBtn");
const restartBtn = document.getElementById("restartBtn");
/* =====================================
   STATE
===================================== */

let VALID_WORDS = new Set();
let ANSWER_WORDS = [];

let answer = "";
let currentRow = 0;
let cursor = 0;
let hintsRemaining = MAX_HINTS;

let gameOver = false;
let hintModalOpen = false;
let rows = [];
let messageTimer = null;

/* =====================================
   DICTIONARY
===================================== */

async function loadDictionary() {
    try {
        const response = await fetch(DICTIONARY_URL);

        if (!response.ok) {
            throw new Error(
                `Dictionary request failed: HTTP ${response.status}`
            );
        }

        const dictionaryText = await response.text();

        /*
         * Supports plain text:
         * word
         * word
         *
         * Also supports words separated by whitespace.
         * Harmless surrounding quotes/commas are removed.
         */
        const entries = dictionaryText
            .replace(/^\uFEFF/, "")
            .split(/\s+/);

        VALID_WORDS = new Set(
            entries
                .map(word =>
                    word
                        .replace(/^[\s"'`,[\]]+|[\s"'`,[\]]+$/g, "")
                        .trim()
                        .toUpperCase()
                )
                .filter(word =>
                    /^[A-Z]{5}$/.test(word) &&
                    !BLOCKED_WORDS.has(word)
                )
        );

        ANSWER_WORDS = ANSWER_CANDIDATES.filter(word =>
            VALID_WORDS.has(word) &&
            !BLOCKED_WORDS.has(word)
        );

        if (VALID_WORDS.size === 0) {
            // throw new Error(
            //     "Dictionary fetched but contains no valid five-letter words."
            // );
        }

        if (ANSWER_WORDS.length === 0) {
            // throw new Error(
            //     "No answer candidates exist in the dictionary."
            // );
        }

        // console.info(
        //     `Loaded ${VALID_WORDS.size} valid five-letter words.`
        // );

        // console.info(
        //     `${ANSWER_WORDS.length} possible answers available.`
        // );

    } catch (error) {
        console.error("Dictionary loading failed:", error);

        if (board) {
            board.innerHTML = `
                <p class="text-danger text-center">
                    Dictionary failed to load.
                    Check data/wordle-dictionary.txt
                    and run using Live Server.
                </p>
            `;
        }

        throw error;
    }
}

/* =====================================
   START / RESET
===================================== */

function startGame() {
    if (!ANSWER_WORDS.length) {
        showMessage("Dictionary is not ready.", "error");
        return;
    }

    answer =
        ANSWER_WORDS[
            Math.floor(Math.random() * ANSWER_WORDS.length)
        ];

    currentRow = 0;
    cursor = 0;
    hintsRemaining = MAX_HINTS;

    gameOver = false;
    hintModalOpen = false;

    rows = Array.from({ length: MAX_ATTEMPTS }, () => ({
        letters: Array(WORD_LENGTH).fill(""),
        locked: Array(WORD_LENGTH).fill(false),
        submitted: false,
        feedback: Array(WORD_LENGTH).fill(null)
    }));

    closeAllModals();
    createBoard();
    resetKeyboard();
    updateCounters();
    clearMessage();
    renderActiveRow();
    pokiGameplayStart();

}

function closeAllModals() {
    [resultModal, invalidWordModal, hintModal, helpModal]
        .forEach(closeModal);

    hintModalOpen = false;
}

/* =====================================
   BOARD
===================================== */

function createBoard() {
    board.innerHTML = "";

    for (let r = 0; r < MAX_ATTEMPTS; r++) {
        const rowElement = document.createElement("div");
        rowElement.className = "game-row";
        rowElement.dataset.row = r;

        for (let c = 0; c < WORD_LENGTH; c++) {
            const tile = document.createElement("button");

            tile.type = "button";
            tile.className = "tile";
            tile.dataset.row = r;
            tile.dataset.col = c;
            tile.setAttribute(
                "aria-label",
                `Row ${r + 1}, letter ${c + 1}`
            );

            tile.addEventListener("click", () => selectTile(r, c));

            rowElement.appendChild(tile);
        }

        board.appendChild(rowElement);
    }
}

function getTile(r, c) {
    return board.querySelector(
        `.tile[data-row="${r}"][data-col="${c}"]`
    );
}

/* =====================================
   RENDER
===================================== */

function renderActiveRow() {
    if (gameOver || currentRow >= MAX_ATTEMPTS) return;

    const row = rows[currentRow];

    for (let c = 0; c < WORD_LENGTH; c++) {
        const tile = getTile(currentRow, c);
        if (!tile) continue;

        tile.textContent = row.letters[c];

        tile.classList.toggle("filled", Boolean(row.letters[c]));
        tile.classList.toggle("active", true);
        tile.classList.toggle("locked", row.locked[c]);
        tile.classList.toggle("hinted", row.locked[c]);
        tile.classList.remove("selected");

        tile.setAttribute(
            "aria-label",
            `Row ${currentRow + 1}, letter ${c + 1}, ${
                row.letters[c] || "empty"
            }`
        );
    }

    const selectedTile = getTile(currentRow, cursor);

    if (selectedTile && !row.locked[cursor]) {
        selectedTile.classList.add("selected");
    }
}

/* =====================================
   INPUT / CURSOR
===================================== */

function selectTile(rowIndex, colIndex) {
    if (gameOver || rowIndex !== currentRow) return;

    const row = rows[rowIndex];

    if (row.submitted || row.locked[colIndex]) return;

    cursor = colIndex;
    renderActiveRow();
}

function findEditablePosition(start, direction = 1) {
    const row = rows[currentRow];

    for (
        let i = start;
        i >= 0 && i < WORD_LENGTH;
        i += direction
    ) {
        if (!row.locked[i]) return i;
    }

    return -1;
}

function insertLetter(letter) {
    if (gameOver || hintModalOpen) return;

    letter = String(letter).toUpperCase();

    if (!/^[A-Z]$/.test(letter)) return;

    const row = rows[currentRow];

    if (row.submitted || row.locked[cursor]) return;

    const insertedAt = cursor;
    row.letters[insertedAt] = letter;

    const nextPosition = findEditablePosition(insertedAt + 1);

    if (nextPosition !== -1) {
        cursor = nextPosition;
    }

    renderActiveRow();

    const tile = getTile(currentRow, insertedAt);

    if (tile) {
        tile.classList.remove("pop");
        void tile.offsetWidth;
        tile.classList.add("pop");
    }
}

function deleteLetter() {
    if (gameOver || hintModalOpen) return;

    const row = rows[currentRow];

    if (row.submitted) return;

    if (row.letters[cursor] && !row.locked[cursor]) {
        row.letters[cursor] = "";
        renderActiveRow();
        return;
    }

    for (let i = cursor - 1; i >= 0; i--) {
        if (!row.locked[i] && row.letters[i]) {
            row.letters[i] = "";
            cursor = i;
            renderActiveRow();
            return;
        }
    }
}

/* =====================================
   KEYBOARD
===================================== */

keyboard.addEventListener("click", event => {
    const button = event.target.closest("[data-key]");
    if (!button) return;

    handleKey(button.dataset.key);
});

document.addEventListener("keydown", event => {
    if (gameOver || hintModalOpen) return;

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === "Enter") {
        event.preventDefault();
        submitGuess();
        return;
    }

    if (event.key === "Backspace") {
        event.preventDefault();
        deleteLetter();
        return;
    }

    if (/^[a-zA-Z]$/.test(event.key)) {
        insertLetter(event.key);
    }
});

function handleKey(key) {
    if (key === "ENTER") {
        submitGuess();
    } else if (key === "BACKSPACE") {
        deleteLetter();
    } else {
        insertLetter(key);
    }
}

/* =====================================
   SUBMIT
===================================== */

function submitGuess() {
    if (gameOver || hintModalOpen) return;

    const row = rows[currentRow];
    if (!row || row.submitted) return;

    const guess = row.letters.join("");

    if (!/^[A-Z]{5}$/.test(guess)) {
        showMessage("Enter all five letters.", "error");
        return;
    }

    if (!VALID_WORDS.has(guess)) {
        openModal(invalidWordModal);
        return;
    }

    const feedback = evaluateGuess(guess, answer);

    row.submitted = true;
    row.feedback = feedback;
    row.letters = guess.split("");
    row.locked.fill(true);

    revealFeedback(currentRow, feedback);
    updateKeyboard(guess, feedback);

    if (guess === answer) {
        finishGame(true);
        return;
    }

    if (currentRow === MAX_ATTEMPTS - 1) {
        finishGame(false);
        return;
    }

    currentRow++;
    cursor = 0;

    updateCounters();
    renderActiveRow();
}

/* =====================================
   WORDLE FEEDBACK
===================================== */

function evaluateGuess(guess, target) {
    const result = Array(WORD_LENGTH).fill("absent");
    const remaining = {};

    for (let i = 0; i < WORD_LENGTH; i++) {
        if (guess[i] === target[i]) {
            result[i] = "correct";
        } else {
            remaining[target[i]] =
                (remaining[target[i]] || 0) + 1;
        }
    }

    for (let i = 0; i < WORD_LENGTH; i++) {
        if (result[i] === "correct") continue;

        const letter = guess[i];

        if (remaining[letter] > 0) {
            result[i] = "present";
            remaining[letter]--;
        }
    }

    return result;
}

/* =====================================
   FEEDBACK ANIMATION
===================================== */

function revealFeedback(rowIndex, feedback) {
    for (let c = 0; c < WORD_LENGTH; c++) {
        const tile = getTile(rowIndex, c);
        if (!tile) continue;

        tile.classList.remove(
            "active", "selected", "correct", "present", "absent"
        );

        tile.classList.add("locked");

        setTimeout(() => {
            tile.classList.add("flip", feedback[c]);
        }, c * 150);
    }
}

/* =====================================
   KEYBOARD COLOR PRIORITY
===================================== */

const STATUS_PRIORITY = {
    absent: 1,
    present: 2,
    correct: 3
};

function updateKeyboard(guess, feedback) {
    for (let i = 0; i < WORD_LENGTH; i++) {
        const button = keyboard.querySelector(
            `[data-key="${guess[i]}"]`
        );

        if (!button) continue;

        const status = feedback[i];

        const previousStatus = [
            "correct", "present", "absent"
        ].find(className =>
            button.classList.contains(className)
        );

        if (
            previousStatus &&
            STATUS_PRIORITY[previousStatus] > STATUS_PRIORITY[status]
        ) {
            continue;
        }

        button.classList.remove("correct", "present", "absent");
        button.classList.add(status);
    }
}

function resetKeyboard() {
    keyboard.querySelectorAll("[data-key]").forEach(button => {
        button.classList.remove("correct", "present", "absent");
    });
}

/* =====================================
   HINTS
===================================== */

function getAvailableHintPositions() {
    const row = rows[currentRow];
    const solvedPositions = new Set();

    for (let r = 0; r < currentRow; r++) {
        for (let c = 0; c < WORD_LENGTH; c++) {
            if (rows[r].feedback[c] === "correct") {
                solvedPositions.add(c);
            }
        }
    }

    const available = [];

    for (let i = 0; i < WORD_LENGTH; i++) {
        if (
            !row.locked[i] &&
            !solvedPositions.has(i) &&
            row.letters[i] !== answer[i]
        ) {
            available.push(i);
        }
    }

    return available;
}

hintBtn.addEventListener("click", () => {
    if (gameOver || hintModalOpen) return;

    if (hintsRemaining <= 0) {
        showMessage("No hints remaining.", "error");
        return;
    }

    if (!getAvailableHintPositions().length) {
        showMessage("No letters available to reveal.", "info");
        return;
    }

    hintModalCountEl.textContent = hintsRemaining;
    hintModalOpen = true;
    openModal(hintModal);
});

confirmHintBtn.addEventListener("click", () => {
    if (gameOver || hintsRemaining <= 0) return;

    const row = rows[currentRow];
    const available = getAvailableHintPositions();

    if (!available.length) {
        closeHintModal();
        showMessage("No letters available.", "info");
        return;
    }

    const position =
        available[Math.floor(Math.random() * available.length)];

    row.letters[position] = answer[position];
    row.locked[position] = true;

    hintsRemaining--;

    const next = findEditablePosition(0);
    cursor = next === -1 ? position : next;

    closeHintModal();
    updateCounters();
    renderActiveRow();

    showMessage(`Hint revealed letter ${position + 1}.`, "success");
});

cancelHintBtn.addEventListener("click", closeHintModal);

function closeHintModal() {
    closeModal(hintModal);
    hintModalOpen = false;
}

/* =====================================
   END GAME
===================================== */
async function finishGame(won) {
    gameOver = true;
    closeHintModal();

    if (won) {
        resultTitle.textContent = "You Won!";
        resultDescription.textContent =
            `Solved in ${currentRow + 1} attempt(s)!`;
    } else {
        resultTitle.textContent = "Game Over";
        resultDescription.textContent =
            "You ran out of attempts. Try another word!";
    }

    answerWordEl.textContent = answer;
    updateCounters();

    pokiGameplayStop();

    restartBtn.disabled = false;
    openModal(resultModal);
}
/* =====================================
   COUNTERS
===================================== */

function updateCounters() {
    currentAttemptEl.textContent = Math.min(
        currentRow + 1,
        MAX_ATTEMPTS
    );

    maxAttemptsEl.textContent = MAX_ATTEMPTS;
    hintCountEl.textContent = hintsRemaining;
    hintModalCountEl.textContent = hintsRemaining;

    hintBtn.disabled = hintsRemaining <= 0 || gameOver;
}

/* =====================================
   MODALS
===================================== */

function openModal(modal) {
    if (modal) modal.classList.add("show");
}

function closeModal(modal) {
    if (modal) modal.classList.remove("show");
}

document.getElementById("closeInvalidModalBtn")
    .addEventListener("click", () => closeModal(invalidWordModal));

async function restartGameWithAd() {
    pokiGameplayStop();

    await pokiCommercialBreak();

    startGame();
}
document.getElementById("playAgainBtn")
    .addEventListener("click", restartGameWithAd);

document.getElementById("restartBtn")
    .addEventListener("click", restartGameWithAd);

document.getElementById("helpBtn")
    .addEventListener("click", () => openModal(helpModal));

document.getElementById("closeHelpBtn")
    .addEventListener("click", () => closeModal(helpModal));


document.querySelectorAll(".modal-overlay").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target !== modal) return;

        closeModal(modal);

        if (modal === hintModal) {
            hintModalOpen = false;
        }
    });
});

/* =====================================
   MESSAGE
===================================== */

function showMessage(text, type = "info") {
    clearTimeout(messageTimer);

    messageEl.textContent = text;
    messageEl.className = `game-message show ${type}`;

    messageTimer = setTimeout(clearMessage, 2500);
}

function clearMessage() {
    clearTimeout(messageTimer);

    messageEl.textContent = "";
    messageEl.className = "game-message";
}

/* =====================================
   INITIALIZATION
===================================== */

(async function init() {
    maxAttemptsEl.textContent = MAX_ATTEMPTS;

   try {
    await pokiSDKReady;
    await loadDictionary();

    startGame();

    if (window.PokiSDK) {
        PokiSDK.gameLoadingFinished();
    }
} catch (error) {
    if (hintBtn) hintBtn.disabled = true;

    console.error("Game initialization failed:", error);

    showMessage(
        "Could not initialize game. Check dictionary path and format.",
        "error"
    );
}
})();
