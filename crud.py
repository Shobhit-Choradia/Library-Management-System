import schemas

def row_to_dict(row):
    """
    Helper function to map standard psycopg2 query result tuples to dictionaries.
    Indices correspond to: id, title, author, published_year, isbn, pages
    """
    if not row:
        return None
    return {
        "id": row[0],
        "title": row[1],
        "author": row[2],
        "published_year": row[3],
        "isbn": row[4],
        "pages": row[5]
    }

def get_book_by_id(conn, book_id: int):
    with conn.cursor() as cursor:
        cursor.execute(
            "SELECT id, title, author, published_year, isbn, pages FROM books WHERE id = %s;",
            (book_id,)
        )
        row = cursor.fetchone()
        return row_to_dict(row)

def get_book_by_isbn(conn, isbn: str):
    if isbn is None:
        return None
    with conn.cursor() as cursor:
        cursor.execute(
            "SELECT id, title, author, published_year, isbn, pages FROM books WHERE isbn = %s;",
            (isbn,)
        )
        row = cursor.fetchone()
        return row_to_dict(row)

def get_books(conn, skip: int = 0, limit: int = 100):
    with conn.cursor() as cursor:
        cursor.execute(
            "SELECT id, title, author, published_year, isbn, pages FROM books OFFSET %s LIMIT %s;",
            (skip, limit)
        )
        rows = cursor.fetchall()
        return [row_to_dict(row) for row in rows]

def create_book(conn, book: schemas.BookCreate):
    with conn.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO books (title, author, published_year, isbn, pages)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, title, author, published_year, isbn, pages;
            """,
            (book.title, book.author, book.published_year, book.isbn, book.pages)
        )
        row = cursor.fetchone()
        conn.commit()
        return row_to_dict(row)

def update_book(conn, book_id: int, book_update: schemas.BookUpdate):
    # Dynamically build UPDATE query for fields that were explicitly provided
    update_data = book_update.model_dump(exclude_unset=True)
    if not update_data:
        # No fields provided, return the current book state
        return get_book_by_id(conn, book_id)
        
    set_clauses = []
    values = []
    for key, value in update_data.items():
        set_clauses.append(f"{key} = %s")
        values.append(value)
        
    values.append(book_id)
    query = f"""
        UPDATE books 
        SET {', '.join(set_clauses)} 
        WHERE id = %s 
        RETURNING id, title, author, published_year, isbn, pages;
    """
    
    with conn.cursor() as cursor:
        cursor.execute(query, tuple(values))
        row = cursor.fetchone()
        conn.commit()
        return row_to_dict(row)

def delete_book(conn, book_id: int):
    with conn.cursor() as cursor:
        cursor.execute(
            "DELETE FROM books WHERE id = %s RETURNING id, title, author, published_year, isbn, pages;",
            (book_id,)
        )
        row = cursor.fetchone()
        conn.commit()
        return row_to_dict(row)
