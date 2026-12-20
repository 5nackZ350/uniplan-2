"""Create the initial assignments table.

Revision ID: 3d82b41fa6c7
Revises:
Create Date: 2026-12-20
"""

from alembic import op
import sqlalchemy as sa


revision = "3d82b41fa6c7"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "assignments",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("subject", sa.String(length=120), nullable=True),
        sa.Column("deadline", sa.Date(), nullable=False),
        sa.Column("estimated_hours", sa.Float(), nullable=False),
        sa.Column("weight", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade():
    op.drop_table("assignments")
