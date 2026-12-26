import os
from dotenv import load_dotenv
from sqlmodel import create_engine, Session
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker


load_dotenv()
DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL is not set")

for prefix in ("postgresql://", "postgres://"):
    if DATABASE_URL.startswith(prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL.removeprefix(prefix)
        break

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, class_=Session)

def get_db():
    with SessionLocal() as session:
        yield session

if __name__ == "__main__":
    with engine.connect() as conn:
        print(conn.execute(text("SELECT 1")).scalar())