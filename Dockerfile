FROM python:3.12-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the app
COPY . .

# Expose port
EXPOSE 8000

# Set environment variables for standalone mode
ENV HUB_DB_PATH=/app/data/warehouse/funnel.duckdb
ENV HUB_SHEETS_DIR=/app/data/sheets
ENV HUB_SYNC_DB=/app/data/sync.duckdb

# Run FastAPI
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
