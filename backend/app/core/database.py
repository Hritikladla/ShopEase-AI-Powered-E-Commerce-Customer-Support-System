from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_order_delivery_columns():
    """Idempotently add EDD columns to existing orders tables without dropping data."""
    inspector = inspect(engine)
    if "orders" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("orders")}
    dialect = engine.dialect.name
    ts_type = "TIMESTAMP WITH TIME ZONE" if dialect == "postgresql" else "DATETIME"
    statements = []
    if "estimated_delivery_date" not in existing:
        statements.append(f"ALTER TABLE orders ADD COLUMN estimated_delivery_date {ts_type}")
    if "delivery_note" not in existing:
        statements.append("ALTER TABLE orders ADD COLUMN delivery_note TEXT")
    if "delivery_date_updated_at" not in existing:
        statements.append(f"ALTER TABLE orders ADD COLUMN delivery_date_updated_at {ts_type}")
    if "delivery_date_updated_by" not in existing:
        statements.append("ALTER TABLE orders ADD COLUMN delivery_date_updated_by INTEGER REFERENCES users(id)")
    if "delivered_by" not in existing:
        statements.append("ALTER TABLE orders ADD COLUMN delivered_by INTEGER REFERENCES users(id)")
    if "delivery_status" not in existing:
        statements.append("ALTER TABLE orders ADD COLUMN delivery_status VARCHAR(50) DEFAULT 'pending' NOT NULL")
    if "actual_delivery_date" not in existing:
        statements.append(f"ALTER TABLE orders ADD COLUMN actual_delivery_date {ts_type}")
    if statements:
        with engine.begin() as conn:
            for stmt in statements:
                conn.execute(text(stmt))


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
