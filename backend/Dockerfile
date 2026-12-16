
FROM python:3.10-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Create a non-root user
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser

# Copy application files
COPY --chown=appuser:appgroup . .

EXPOSE 5000

# Run as non-root user
USER appuser

CMD ["python", "app.py"]
