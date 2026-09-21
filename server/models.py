"""The browser/backend project contract. Revision is an optimistic lock token."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Section(Contract):
    id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,100}$")
    title: str = Field(max_length=500)
    kind: Literal["chapter", "front", "back", "glossary", "index", "notes", "appendix"] = "chapter"
    html: str = Field(max_length=2_000_000)
    sourceId: str | None = None


class Source(Contract):
    id: str
    name: str
    kind: str
    bytes: int = Field(ge=0)
    sectionIds: list[str]
    warnings: list[str] = Field(default_factory=list)


class Edition(Contract):
    id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,100}$")
    platform: Literal["kdp", "ingram", "local"]
    format: Literal["paperback", "hardcover", "ebook"]
    size: Literal["6x9", "5x8", "7x10", "8.5x11"]
    color: bool
    isbn: str | None = Field(default=None, max_length=32)


class Message(Contract):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=100_000)


class Project(Contract):
    id: str
    title: str = Field(max_length=500)
    author: str = Field(default="", max_length=500)
    language: str = Field(default="en-AU", pattern=r"^[a-zA-Z]{2,8}(-[a-zA-Z0-9]{1,8})*$")
    revision: int = Field(ge=1)
    sections: list[Section] = Field(default_factory=list, max_length=1000)
    sources: list[Source] = Field(default_factory=list, max_length=1000)
    answers: dict[str, str] = Field(default_factory=dict)
    editions: list[Edition] = Field(default_factory=list, max_length=50)
    messages: list[Message] = Field(default_factory=list, max_length=1000)
    updatedAt: str
    issues: list[dict] = Field(default_factory=list, max_length=5000)

    @model_validator(mode="after")
    def unique_ids(self):
        for collection in (self.sections, self.sources, self.editions):
            ids = [item.id for item in collection]
            if len(ids) != len(set(ids)):
                raise ValueError("Duplicate section, source or edition ID")
        return self


class CreateBook(Contract):
    title: str = Field(default="Untitled book", max_length=500)


class Revision(Contract):
    revision: int = Field(ge=1)


class Restore(Revision):
    targetRevision: int = Field(ge=1)
