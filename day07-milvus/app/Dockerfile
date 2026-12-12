FROM python:3.12-slim
RUN pip install --no-cache-dir pymilvus==2.5.4 "psycopg[binary]==3.2.3" numpy==2.1.3 "setuptools<80"
WORKDIR /app
COPY *.py ./
CMD ["sleep", "infinity"]
