"""Scope subjects and assignments to their student owner.

Existing rows retain NULL user_id because the former shared records have no
reliable owner. They remain stored but are excluded from student API queries.

Revision ID: c7d8e9f0a1b2
Revises: f1a2b3c4d5e6
Create Date: 2026-12-20
"""

from alembic import op
import sqlalchemy as sa


revision = "c7d8e9f0a1b2"
down_revision = "f1a2b3c4d5e6"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column(
            "daily_availability",
            sa.JSON(),
            nullable=False,
            server_default=sa.text("'{}'"),
        ),
    )
    subject_name_constraint = next(
        constraint["name"] or "uq_subjects_name"
        for constraint in sa.inspect(op.get_bind()).get_unique_constraints("subjects")
        if constraint["column_names"] == ["name"]
    )
    with op.batch_alter_table(
        "subjects",
        recreate="auto",
        naming_convention={"uq": "uq_%(table_name)s_%(column_0_name)s"},
    ) as batch_op:
        batch_op.drop_constraint(subject_name_constraint, type_="unique")
        batch_op.add_column(sa.Column("user_id", sa.Integer(), nullable=True))
        batch_op.create_foreign_key(
            "fk_subjects_user_id_users", "users", ["user_id"], ["id"]
        )
        batch_op.create_unique_constraint(
            "uq_subjects_user_id_name", ["user_id", "name"]
        )

    op.create_index("ix_subjects_user_id", "subjects", ["user_id"])

    with op.batch_alter_table("assignments", recreate="auto") as batch_op:
        batch_op.add_column(sa.Column("user_id", sa.Integer(), nullable=True))
        batch_op.create_foreign_key(
            "fk_assignments_user_id_users", "users", ["user_id"], ["id"]
        )

    op.create_index("ix_assignments_user_id", "assignments", ["user_id"])

    op.create_table(
        "study_plans",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("today", sa.Date(), nullable=False),
        sa.Column("availability", sa.JSON(), nullable=False),
        sa.Column("sessions", sa.JSON(), nullable=False),
        sa.Column("unscheduled", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_study_plans_user_id_users"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_study_plans_user_id", "study_plans", ["user_id"])


def downgrade():
    op.drop_index("ix_study_plans_user_id", table_name="study_plans")
    op.drop_table("study_plans")
    op.drop_index("ix_assignments_user_id", table_name="assignments")
    with op.batch_alter_table("assignments", recreate="always") as batch_op:
        batch_op.drop_constraint("fk_assignments_user_id_users", type_="foreignkey")
        batch_op.drop_column("user_id")

    op.drop_index("ix_subjects_user_id", table_name="subjects")
    with op.batch_alter_table(
        "subjects",
        recreate="always",
        naming_convention={"uq": "uq_%(table_name)s_%(column_0_name)s"},
    ) as batch_op:
        batch_op.drop_constraint("uq_subjects_user_id_name", type_="unique")
        batch_op.drop_constraint("fk_subjects_user_id_users", type_="foreignkey")
        batch_op.drop_column("user_id")
        batch_op.create_unique_constraint("uq_subjects_name", ["name"])

    with op.batch_alter_table("users", recreate="auto") as batch_op:
        batch_op.drop_column("daily_availability")
