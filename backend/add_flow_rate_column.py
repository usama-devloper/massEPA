from sqlalchemy import inspect, text

from app.database import engine


def main() -> None:
    inspector = inspect(engine)
    table_name = "ventilatie"

    if table_name not in inspector.get_table_names():
        raise RuntimeError(f"Table '{table_name}' does not exist")

    columns = {column["name"] for column in inspector.get_columns(table_name)}
    if "flow_rate" in columns:
        print("flow_rate already exists on ventilatie")
        return

    with engine.begin() as connection:
        connection.execute(
            text("ALTER TABLE ventilatie ADD COLUMN flow_rate VARCHAR(255)")
        )

    print("Added flow_rate to ventilatie")


if __name__ == "__main__":
    main()
