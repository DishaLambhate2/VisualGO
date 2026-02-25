from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from database import SessionLocal
from models import UploadDB
import pandas as pd
import io

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

from typing import Optional

@router.post("/api/upload-option")
async def upload_option(
    option: str = Form("Unknown"),
    problem_detail: Optional[str] = Form(None),
    file: UploadFile = File(None),
    db: Session = Depends(get_db)
):
    print(f"📥 Received upload request: option='{option}', file='{file.filename if file else 'None'}'")
    if not file:
        return {"error": "No file received in request"}
    try:
        content = await file.read()

        # Save file in DB
        upload_row = UploadDB(
            option_value=option,
            problem_detail=problem_detail,
            file_name=file.filename,
            file_data=content
        )
        db.add(upload_row)
        db.commit()

        # Convert file → DataFrame for analysis
        if file.filename.endswith(".csv"):
            # Robust CSV reading: attempt to detect separator (,, ;, \t, etc.)
            try:
                df = pd.read_csv(io.BytesIO(content), sep=None, engine='python')
            except:
                df = pd.read_csv(io.BytesIO(content))
        elif file.filename.endswith(".xlsx") or file.filename.endswith(".xls"):
            df = pd.read_excel(io.BytesIO(content))
        elif file.filename.endswith(".json"):
            df = pd.read_json(io.BytesIO(content))
        else:
            return {"message": "Uploaded", "data": [], "data_summary": "Unsupported file format"}

        # 🛠️ FIX: Replace NaN with None immediately after loading
        # This prevents 'Out of range float values' error during JSON serialization
        df = df.where(pd.notnull(df), None)

        # Generate Data Summary for AI Assistant (using cleaned data)
        summary = {
            "file_name": file.filename,
            "total_rows": len(df),
            "total_columns": len(df.columns),
            "columns": list(df.columns),
            "data_types": df.dtypes.apply(lambda x: str(x)).to_dict(),
            "missing_values": df.isnull().sum().to_dict(),
            "sample_data": df.head(3).to_dict(orient="records")
        }
        
        summary_str = f"""
        FILE: {file.filename}
        SHAPE: {len(df)} rows x {len(df.columns)} columns
        COLUMNS: {', '.join(df.columns)}
        TYPES: {summary['data_types']}
        MISSING: {summary['missing_values']}
        """

        # ⚡ EXTREME OPTIMIZATION: Handle huge/complex files
        # 1. Limit to 3000 rows (balanced for browser memory and data depth)
        display_df = df.head(3000).copy()
        
        # 2. Brute-force JSON safety: ensure everything is a primitive or string
        # This prevents hidden "Failed to fetch" caused by serialization errors
        for col in display_df.columns:
            display_df[col] = display_df[col].apply(lambda x: x if pd.api.types.is_scalar(x) and not pd.isna(x) else (None if pd.isna(x) else str(x)))

        return {
            "message": "Uploaded successfully",
            "data": display_df.to_dict(orient="records"),
            "data_summary": summary_str
        }

    except Exception as e:
        print(f"❌ Upload Error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

