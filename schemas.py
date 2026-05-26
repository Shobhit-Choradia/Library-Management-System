from pydantic import BaseModel, Field, ConfigDict
from typing import Optional

class BookBase(BaseModel):
    title: str = Field(..., min_length=1, description="Title of the book cannot be empty")
    author: str = Field(..., min_length=1, description="Author of the book cannot be empty")
    published_year: Optional[int] = Field(None, ge=0, description="Published year must be greater than or equal to 0")
    isbn: Optional[str] = Field(None, description="Unique ISBN code")
    pages: Optional[int] = Field(None, gt=0, description="Pages count must be greater than 0")

class BookCreate(BookBase):
    pass

class BookUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1)
    author: Optional[str] = Field(None, min_length=1)
    published_year: Optional[int] = Field(None, ge=0)
    isbn: Optional[str] = Field(None)
    pages: Optional[int] = Field(None, gt=0)

class BookResponse(BookBase):
    id: int

    # Pydantic v2 ORM compatibility configuration
    model_config = ConfigDict(from_attributes=True)
