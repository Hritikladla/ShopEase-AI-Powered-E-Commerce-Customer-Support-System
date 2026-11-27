"""Seed the database with just the admin account."""
from app.core.database import SessionLocal, engine
from app.core.database import Base
from app.core.security import hash_password
from app.models.user import User, UserRole


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).filter(User.role == UserRole.admin).count() > 0:
            print("Admin already exists. Skipping seed.")
            return

        admin = User(
            name="Admin",
            email="admin@shopease.com",
            password_hash=hash_password("admin123"),
            role=UserRole.admin,
        )
        db.add(admin)
        db.commit()
        print("✅ Admin seeded: admin@shopease.com / admin123")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
