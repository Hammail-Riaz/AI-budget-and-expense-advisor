
import sqlite3

conn = sqlite3.connect("budget.db")

schema = conn.execute("""
    SELECT sql
    FROM sqlite_master
    WHERE type = 'table'
    AND name NOT LIKE 'sqlite_%'
    AND sql IS NOT NULL
""").fetchall()

with open("schema.sql", "w", encoding="utf-8") as file:
    for statement in schema:
        file.write(statement[0] + ";\n\n")

conn.close()

print("Database schema exported to schema.sql")
