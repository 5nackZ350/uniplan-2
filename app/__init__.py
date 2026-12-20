from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS

db = SQLAlchemy()
migrate = Migrate()



def create_app(config_object="config.Config"):
    app = Flask(__name__)
    app.config.from_object(config_object)

    if app.config.get("PRODUCTION"):
        missing = [
            key for key in ("SECRET_KEY", "SQLALCHEMY_DATABASE_URI")
            if not app.config.get(key)
        ]
        if missing:
            raise RuntimeError("Missing production configuration: " + ", ".join(missing))
        if not app.config.get("CORS_ORIGINS"):
            raise RuntimeError("CORS_ORIGINS must include the deployed frontend origin")

    CORS(app, resources={
        r"/api/*": {
            "origins": app.config["CORS_ORIGINS"],
            "supports_credentials": True,
            "allow_headers": ["Content-Type", "X-CSRF-Token"],
        }
    })

    db.init_app(app)
    migrate.init_app(app, db)

    from app import models  # noqa: F401
    from app.routes import bp
    from app.auth import bp as auth_bp

    app.register_blueprint(bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")

    return app
