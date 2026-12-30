from flask import Flask, jsonify, render_template, request

from db import init_db, load_save, reset_save, upsert_save

app = Flask(__name__)
init_db()


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/game")
def game():
    return render_template("game.html")


@app.route("/api/save", methods=["GET"])
def api_get_save():
    slot = request.args.get("slot", "default")
    data = load_save(slot)
    if data is None:
        return jsonify({"exists": False, "state": None})
    return jsonify({"exists": True, "state": data})


@app.route("/api/save", methods=["POST"])
def api_post_save():
    payload = request.get_json(silent=True) or {}
    slot = payload.get("slot", "default")
    state = payload.get("state")
    if not isinstance(state, dict):
        return jsonify({"ok": False, "error": "Invalid state payload"}), 400
    result = upsert_save(state, slot)
    return jsonify(result)


@app.route("/api/save/reset", methods=["POST"])
def api_reset_save():
    payload = request.get_json(silent=True) or {}
    slot = payload.get("slot", "default")
    return jsonify(reset_save(slot))


@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify({"status": "ok", "db": "sqlite"})


if __name__ == "__main__":
    app.run(debug=True)