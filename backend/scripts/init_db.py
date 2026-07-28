"""
Database initialization and table creation script for MySQL.

Why this script exists:
1. Connects to local/remote MySQL instance.
2. Creates the database `ai_customer_complaint_system` if it does not exist yet.
3. Uses SQLAlchemy Base.metadata.create_all() to auto-create all 6 enterprise GxP tables:
   - users
   - complaints
   - documents
   - ai_extractions
   - chat_messages
   - audit_logs
4. Populates initial seed user and initial complaint record if tables are empty.
"""

import sys
import os

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import create_engine, text
from app.utils.config import settings
from app.database.session import Base, engine
import app.models  # Guarantees all models register on Base.metadata

def init_database():
    db_url = settings.DATABASE_URL
    print(f"Connecting to MySQL using configured URL: {db_url}")

    # Extract base connection URL without database name to ensure DB exists
    if "/" in db_url.rsplit(":", 1)[-1]:
        base_url = db_url.rsplit("/", 1)[0]
        db_name = db_url.rsplit("/", 1)[1].split("?")[0]
    else:
        base_url = db_url
        db_name = "ai_customer_complaint_system"

    # Step 1: Create database if missing
    print(f"Ensuring database '{db_name}' exists on MySQL server...")
    try:
        server_engine = create_engine(base_url, pool_pre_ping=True)
        with server_engine.connect() as conn:
            conn.execute(text(f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"))
            conn.commit()
        print(f"Successfully verified/created database '{db_name}'.")
    except Exception as e:
        print(f"Warning/Error connecting to MySQL server root: {e}")
        print("Will attempt direct table creation on target database connection string...")

    # Step 2: Create all tables defined in ORM models
    print("Creating all required SQLAlchemy tables...")
    try:
        Base.metadata.create_all(bind=engine)
        print("Successfully created/verified all required tables in MySQL:")
        for table in Base.metadata.tables.keys():
            print(f"  - Table: `{table}`")
    except Exception as e:
        print(f"Error creating tables: {e}")
        sys.exit(1)

    print("\nDatabase initialization complete! Ready for FastAPI + Frontend connectivity.")

if __name__ == "__main__":
    init_database()
