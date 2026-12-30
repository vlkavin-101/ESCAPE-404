# ESCAPE-404

A first-person psychological mystery and puzzle game built with Flask, Three.js, and browser-native Web Audio.

## Run locally (Windows)

1. Open Command Prompt in the project folder.
2. Create and activate a virtual environment (skip creation if one already exists):

   ```cmd
   py -m venv venv
   venv\Scripts\activate.bat
   ```

3. Install dependencies:

   ```cmd
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

4. Start the game:

   ```cmd
   python app.py
   ```

5. Open http://127.0.0.1:5000 in a modern desktop browser. Use headphones for the full audio experience.

## Controls

- WASD — move
- Mouse — look
- E — interact / recover evidence
- J — open or close the evidence journal
- ESC — pause / release the mouse
- Click RESUME to return to the game after pausing

The game uses browser local storage to save puzzle progress. Use RESTART EXPERIENCE on the credits screen to clear the current run's saved progress.

## Production launch

The included `Procfile` starts the Flask application through Waitress, a production WSGI server. Configure your hosting provider to install `requirements.txt` and use the Procfile web command. The host must serve the project directory with its `templates/` and `static/` folders intact.

## Technical notes

- Python / Flask serves the game pages.
- Three.js is loaded as ES modules from jsDelivr, so an internet connection is required for the 3D runtime.
- Player progress is stored in the browser, not in a server-side account.
- Run the game over HTTP (localhost or a hosted HTTPS origin); do not open `game.html` directly from the filesystem.
