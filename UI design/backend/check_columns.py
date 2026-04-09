from sqlalchemy import inspect
from database import engine

inspector = inspect(engine)
if inspector.has_table("uploads_db"):
    columns = inspector.get_columns("uploads_db")
    print("Columns in uploads_db:")
    for column in columns:
        print(f" - {column['name']} ({column['type']})")
else:
    print("Table uploads_db does not exist.")
