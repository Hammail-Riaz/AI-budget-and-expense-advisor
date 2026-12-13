
from pathlib import Path

from sqlalchemy.schema import CreateTable, CreateIndex
from sqlalchemy.dialects import sqlite

from app import create_app, db
from app import models  # Ensure all models are registered


def generate_sql_schema():

    app = create_app()

    with app.app_context():

        metadata = db.metadata
        dialect = sqlite.dialect()

        sql_statements = []

        sql_statements.append(
            "-- Generated SQL Schema from SQLAlchemy Models\n"
        )

        sql_statements.append(
            "-- Database dialect: SQLite\n\n"
        )

        sql_statements.append(
            "PRAGMA foreign_keys = ON;\n\n"
        )

        # Generate CREATE TABLE statements
        for table in metadata.sorted_tables:

            create_table_sql = str(
                CreateTable(table).compile(
                    dialect=dialect
                )
            )

            sql_statements.append(
                create_table_sql + ";\n\n"
            )

        # Generate CREATE INDEX statements
        for table in metadata.sorted_tables:

            for index in sorted(
                table.indexes,
                key=lambda item: item.name or ""
            ):

                create_index_sql = str(
                    CreateIndex(index).compile(
                        dialect=dialect
                    )
                )

                sql_statements.append(
                    create_index_sql + ";\n\n"
                )

        # Save generated SQL
        output_file = Path("generated_schema.sql")

        output_file.write_text(
            "".join(sql_statements),
            encoding="utf-8"
        )

        print("SQL schema generated successfully!")
        print(f"Output: {output_file.resolve()}")


if __name__ == "__main__":
    generate_sql_schema()
