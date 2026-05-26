from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from typing import List
import os

import schemas
import crud
from database import get_db_conn, init_db

# Tracking database connection status
db_connected = False

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan handler executing database table creations on application startup.
    """
    global db_connected
    try:
        # Create books table if it does not exist
        init_db()
        db_connected = True
        print("Successfully connected to the database and initialized tables.")
    except Exception as e:
        db_connected = False
        print("\n" + "="*80)
        print("WARNING: Could not connect to the PostgreSQL database.")
        print("Please make sure you have filled in your database credentials in the '.env' file")
        print("and that the PostgreSQL service is running.")
        print(f"Error details: {e}")
        print("="*80 + "\n")
        
    yield

app = FastAPI(
    title="Library Management System",
    description="A CRUD REST API and Dashboard UI for managing library books using FastAPI & raw PostgreSQL SQL queries.",
    version="1.0.0",
    lifespan=lifespan
)

# Mount static directories for CSS and JS assets
# Ensures /static/css/styles.css and /static/js/app.js are served correctly
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse, tags=["General"])
def root():
    """
    Serve the modern SPA Web Dashboard UI directly at the root URL.
    """
    try:
        template_path = os.path.join("templates", "index.html")
        with open(template_path, "r", encoding="utf-8") as f:
            html_content = f.read()
        return HTMLResponse(content=html_content)
    except Exception as e:
        return HTMLResponse(
            content=f"""
            <div style="font-family: sans-serif; padding: 2rem; color: #ef4444;">
                <h2>Failed to load Dashboard UI template</h2>
                <p>Ensure the 'templates' folder exists and contains 'index.html'.</p>
                <p>Error details: {str(e)}</p>
            </div>
            """, 
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@app.post("/books/", response_model=schemas.BookResponse, status_code=status.HTTP_201_CREATED, tags=["Books"])
def create_book(book: schemas.BookCreate, db = Depends(get_db_conn)):
    """
    Create a new book in the library system.
    
    - **title**: Title of the book (required)
    - **author**: Author of the book (required)
    - **published_year**: Year of publication (optional)
    - **isbn**: Unique International Standard Book Number (optional)
    - **pages**: Total page count (optional)
    """
    if book.isbn:
        try:
            db_book = crud.get_book_by_isbn(db, book.isbn)
            if db_book:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"A book with ISBN '{book.isbn}' already exists."
                )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database lookup failed: {str(e)}"
            )
            
    try:
        return crud.create_book(conn=db, book=book)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database insert operation failed: {str(e)}"
        )

@app.get("/books/", response_model=List[schemas.BookResponse], tags=["Books"])
def read_books(skip: int = 0, limit: int = 100, db = Depends(get_db_conn)):
    """
    Retrieve all books from the library (supports pagination).
    
    - **skip**: Number of records to skip (default: 0)
    - **limit**: Maximum number of records to return (default: 100)
    """
    try:
        return crud.get_books(conn=db, skip=skip, limit=limit)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database query failed: {str(e)}"
        )

@app.get("/books/{book_id}", response_model=schemas.BookResponse, tags=["Books"])
def read_book(book_id: int, db = Depends(get_db_conn)):
    """
    Retrieve a single book by its unique database ID.
    """
    try:
        db_book = crud.get_book_by_id(conn=db, book_id=book_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database query failed: {str(e)}"
        )
        
    if db_book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with ID {book_id} not found."
        )
    return db_book

@app.put("/books/{book_id}", response_model=schemas.BookResponse, tags=["Books"])
def update_book(book_id: int, book_update: schemas.BookUpdate, db = Depends(get_db_conn)):
    """
    Update an existing book's details by ID.
    Only the fields provided in the request body will be updated.
    """
    if book_update.isbn is not None:
        try:
            db_book_isbn = crud.get_book_by_isbn(db, book_update.isbn)
            if db_book_isbn and db_book_isbn['id'] != book_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"ISBN '{book_update.isbn}' is already assigned to another book."
                )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database lookup failed: {str(e)}"
            )
            
    try:
        updated_book = crud.update_book(conn=db, book_id=book_id, book_update=book_update)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database update failed: {str(e)}"
        )
        
    if updated_book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with ID {book_id} not found."
        )
    return updated_book

@app.delete("/books/{book_id}", response_model=schemas.BookResponse, tags=["Books"])
def delete_book(book_id: int, db = Depends(get_db_conn)):
    """
    Delete a book from the library system by ID.
    """
    try:
        deleted_book = crud.delete_book(conn=db, book_id=book_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database deletion failed: {str(e)}"
        )
        
    if deleted_book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with ID {book_id} not found."
        )
    return deleted_book
