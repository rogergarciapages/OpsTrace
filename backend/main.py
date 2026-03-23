from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from contextlib import asynccontextmanager
from dotenv import load_dotenv
import os
import psycopg2
from psycopg2.extras import RealDictCursor

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

def get_db_connection():
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    try:
        yield conn
    finally:
        conn.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: We could run schema setup here if needed
    yield
    # Shutdown

app = FastAPI(title="OPS-TRACE API", lifespan=lifespan)

@app.get("/")
def read_root():
    return {"message": "Welcome to the OPS-TRACE API"}

@app.get("/inventory")
def get_inventory(conn = Depends(get_db_connection)):
    cursor = conn.cursor()
    cursor.execute('''
        SELECT p.part_number, p.description, sum(lu.quantity) as total_quantity 
        FROM logistic_units lu
        JOIN parts p ON lu.part_id = p.id
        WHERE lu.status = 'available'
        GROUP BY p.part_number, p.description
    ''')
    inventory = cursor.fetchall()
    return {"inventory": inventory}

@app.get("/inventory/{location_code}")
def get_inventory_by_location(location_code: str, conn = Depends(get_db_connection)):
    cursor = conn.cursor()
    cursor.execute('''
        SELECT p.part_number, sum(lu.quantity) as total_quantity 
        FROM logistic_units lu
        JOIN parts p ON lu.part_id = p.id
        JOIN locations loc ON lu.current_location_id = loc.id
        WHERE loc.code = %s AND lu.status = 'available'
        GROUP BY p.part_number
    ''', (location_code,))
    inventory = cursor.fetchall()
    return {"location": location_code, "inventory": inventory}

# Pydantic models for requests
class LogisticUnitCreate(BaseModel):
    unit_code: str
    part_id: str
    packaging_type: str
    quantity: int
    current_location_id: str

class TransferCreate(BaseModel):
    transfer_code: str
    source_location_id: str
    destination_location_id: str
    logistic_unit_ids: List[str]

@app.post("/logistic-unit")
def create_logistic_unit(unit: LogisticUnitCreate, conn = Depends(get_db_connection)):
    cursor = conn.cursor()
    try:
        cursor.execute('''
            INSERT INTO logistic_units (unit_code, part_id, packaging_type, quantity, current_location_id)
            VALUES (%s, %s, %s, %s, %s) RETURNING id
        ''', (unit.unit_code, unit.part_id, unit.packaging_type, unit.quantity, unit.current_location_id))
        new_id = cursor.fetchone()['id']
        conn.commit()
        return {"id": new_id, "message": "Logistic unit created successfully"}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/unit/{code}")
def get_unit(code: str, conn = Depends(get_db_connection)):
    cursor = conn.cursor()
    cursor.execute('''
        SELECT lu.*, p.part_number, loc.code as location_code
        FROM logistic_units lu
        JOIN parts p ON lu.part_id = p.id
        LEFT JOIN locations loc ON lu.current_location_id = loc.id
        WHERE lu.unit_code = %s
    ''', (code,))
    unit = cursor.fetchone()
    if not unit:
        raise HTTPException(status_code=404, detail="Unit not found")
    return unit

@app.post("/transfer")
def create_transfer(transfer: TransferCreate, conn = Depends(get_db_connection)):
    cursor = conn.cursor()
    try:
        # Create transfer record
        cursor.execute('''
            INSERT INTO transfers (transfer_code, source_location_id, destination_location_id, status)
            VALUES (%s, %s, %s, 'pending') RETURNING id
        ''', (transfer.transfer_code, transfer.source_location_id, transfer.destination_location_id))
        transfer_id = cursor.fetchone()['id']
        
        # Create transfer items and update logistic units status
        for lu_id in transfer.logistic_unit_ids:
            cursor.execute('''
                INSERT INTO transfer_items (transfer_id, logistic_unit_id)
                VALUES (%s, %s)
            ''', (transfer_id, lu_id))
            
            cursor.execute('''
                UPDATE logistic_units SET status = 'in_transit' WHERE id = %s
            ''', (lu_id,))
            
        conn.commit()
        return {"id": transfer_id, "message": "Transfer created successfully"}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/transfer/{id}")
def get_transfer(id: str, conn = Depends(get_db_connection)):
    cursor = conn.cursor()
    cursor.execute('''
        SELECT t.*, 
            src.code as source_code, 
            dst.code as destination_code
        FROM transfers t
        LEFT JOIN locations src ON t.source_location_id = src.id
        LEFT JOIN locations dst ON t.destination_location_id = dst.id
        WHERE t.id = %s
    ''', (id,))
    transfer = cursor.fetchone()
    
    if not transfer:
        raise HTTPException(status_code=404, detail="Transfer not found")
        
    cursor.execute('''
        SELECT lu.unit_code, lu.quantity, p.part_number 
        FROM transfer_items ti
        JOIN logistic_units lu ON ti.logistic_unit_id = lu.id
        JOIN parts p ON lu.part_id = p.id
        WHERE ti.transfer_id = %s
    ''', (id,))
    items = cursor.fetchall()
    
    return {"transfer": transfer, "items": items}

