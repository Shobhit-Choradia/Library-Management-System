import psycopg2
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")
    db_user: str = "postgres"
    db_password: str = ""
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "library_db"

    @property
    def database_url(self) -> str:
        # Construct the database URL dynamically
        return f"postgresql://{self.db_user}:{self.db_password}@{self.db_host}:{self.db_port}/{self.db_name}"

settings = Settings()

# Dependency to yield database connections directly to route handlers
def get_db_conn():
    conn = psycopg2.connect(settings.database_url)
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    """
    Initialize the database by creating the required books table if it does not exist.
    """
    conn = psycopg2.connect(settings.database_url)
    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS books (
                    id SERIAL PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    author VARCHAR(255) NOT NULL,
                    published_year INTEGER,
                    isbn VARCHAR(50) UNIQUE,
                    pages INTEGER
                );
            """)
            conn.commit()
    finally:
        conn.close()
