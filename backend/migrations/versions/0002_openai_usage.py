from alembic import op
from sqlalchemy import BigInteger, Column, DateTime, Integer, String, func

revision = "0002"
down_revision = "0001"


def upgrade() -> None:
    op.create_table(
        "openai_usage",
        Column("id", BigInteger(), primary_key=True),
        Column("model", String(120), nullable=False),
        Column("input_tokens", Integer(), nullable=False),
        Column("output_tokens", Integer(), nullable=False),
        Column("estimated_nanodollars", BigInteger()),
        Column("created_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("openai_usage")
