FROM python:3.12-alpine
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN apk upgrade --no-cache && pip install --no-cache-dir -r requirements.txt && addgroup -g 10001 appuser && adduser -D -u 10001 -G appuser appuser && mkdir /data && chown 10001:10001 /data
COPY app ./app
USER 10001:10001
EXPOSE 9100
CMD ["python", "-m", "app.worker"]
