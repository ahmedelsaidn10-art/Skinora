"""Local Flask development entry point."""

import os

from dotenv import load_dotenv

# This is the local-development entry point. Prefer the project .env values
# over blank variables inherited from an IDE or shell session.
load_dotenv(override=True)

from app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "false").lower() == "true",
    )
