"""Modelo: configura persistência e sessão; sem dependência da interface web."""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///./cupcake.db')
if DATABASE_URL.startswith('postgres://'):
    DATABASE_URL = 'postgresql://' + DATABASE_URL[len('postgres://'):]
if DATABASE_URL.startswith('postgresql://'):
    DATABASE_URL = 'postgresql+psycopg://' + DATABASE_URL[len('postgresql://'):]
if os.getenv('REQUIRE_POSTGRES') == 'true' and not DATABASE_URL.startswith('postgresql+psycopg://'):
    raise RuntimeError('Staging requer DATABASE_URL PostgreSQL; SQLite não é persistente no Render.')
connect_args = {'check_same_thread': False, 'timeout': 30} if DATABASE_URL.startswith('sqlite:') else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

def get_db():
    with SessionLocal() as session:
        yield session
