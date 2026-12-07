from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class CandidateCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    first_name: str = Field(min_length=2, max_length=120)
    last_name: str = Field(min_length=3, max_length=120)
    email: EmailStr
    age: int = Field(ge=18, le=120)
    profession: str = Field(min_length=2, max_length=150)
    location: str = Field(min_length=2, max_length=120)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()

    @model_validator(mode="after")
    def validate_full_name(self):
        full_name = f"{self.first_name} {self.last_name}"

        if len(full_name) > 120:
            raise ValueError(
                "Full name cannot exceed 120 characters"
            )

        return self