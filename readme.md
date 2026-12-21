
# word challenge

A browser-based word guessing game where players attempt to discover a hidden five-letter English word within six attempts.

## Overview

word challenge challenges players to identify a hidden word using logical deduction, vocabulary, and feedback from previous guesses.

## How to Play

- Guess the hidden five-letter English word in six attempts.
- Green indicates a correct letter in the correct position.
- Yellow indicates a correct letter in the wrong position.
- Grey indicates the letter is absent from the hidden word.
- Each match provides three hints.
- Click a tile to select and edit its letter before submitting.
- Invalid words do not consume attempts.
- Submitted rows cannot be edited.

## Features

- Six attempts per game.
- Three hints per match.
- Editable letters before submission.
- Dictionary-based word validation.
- Keyboard input support.
- Random answer selection.
- New rounds for continued gameplay.
- Responsive interface.
- Custom 404 page.
- Deployment-ready Vercel configuration.

## Tech Stack

- HTML5
- CSS3
- JavaScript
- English word dictionary
- Vercel

## Getting Started

### Run Locally

1. Clone the repository.

   ```bash
   git clone YOUR_REPOSITORY_URL
   ```

2. Open the project in Visual Studio Code.

3. Launch `index.html` using the Live Server extension.

A local server is recommended because the game loads its dictionary using `fetch()`.

## Project Structure

```text
word challenge/
├── index.html
├── script.js
├── style.css
├── word challenge-dictionary.txt
├── 404.html
└── vercel.json
```

## Deployment

The project can be deployed as a static website using Vercel.

## Objective

Solve the hidden word using deduction and strategic guesses while making the most of your limited attempts and hints.
