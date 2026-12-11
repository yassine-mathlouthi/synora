from alembic import op
from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB

revision = "0001"
down_revision = None


def upgrade() -> None:
    op.create_table(
        "research_runs",
        Column("id", Uuid(), primary_key=True),
        Column("title", String(120), nullable=False),
        Column("status", String(16), nullable=False),
        Column("request", JSONB(), nullable=False),
        Column("report", JSONB()),
        Column("error", String(400)),
        Column("created_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
        CheckConstraint(
            "status in ('queued', 'running', 'completed', 'failed', 'cancelled')",
            name="ck_research_runs_status",
        ),
    )
    op.create_index("ix_research_runs_created_at", "research_runs", ["created_at"])
    op.create_table(
        "research_events",
        Column("id", Integer(), primary_key=True),
        Column(
            "run_id", Uuid(), ForeignKey("research_runs.id", ondelete="CASCADE"), nullable=False
        ),
        Column("payload", JSONB(), nullable=False),
        Column("created_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    )
    op.create_index("ix_research_events_run_cursor", "research_events", ["run_id", "id"])


def downgrade() -> None:
    op.drop_table("research_events")
    op.drop_table("research_runs")
