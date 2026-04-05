#!/bin/bash
set -e

echo "========================================="
echo "  EdTech Microservice - Startup Script   "
echo "========================================="

# 1. Load environment
source .env

# 2. Start infrastructure
echo ""
echo "▶ Starting infrastructure (PostgreSQL, Redis, RabbitMQ, Hasura)..."
docker compose up -d postgres redis rabbitmq

echo "⏳ Waiting for PostgreSQL to be ready..."
until docker compose exec postgres pg_isready -U $POSTGRES_USER -d $POSTGRES_DB > /dev/null 2>&1; do
  sleep 2
done
echo "✅ PostgreSQL ready"

# 3. Run migrations
echo ""
echo "▶ Running database migrations..."
cd migrations && npm install --silent && npm run migrate && cd ..
echo "✅ Migrations completed"

# 4. Start Hasura
echo ""
echo "▶ Starting Hasura GraphQL Engine..."
docker compose up -d hasura

echo "⏳ Waiting for Hasura to be ready..."
until curl -sf http://localhost:8080/healthz > /dev/null 2>&1; do
  sleep 3
done
echo "✅ Hasura ready"

# 5. Apply Hasura metadata (track tables + relationships)
echo ""
echo "▶ Applying Hasura metadata..."
HASURA_ENDPOINT=http://localhost:8080 HASURA_ADMIN_SECRET=$HASURA_ADMIN_SECRET ./hasura/apply-metadata.sh
echo "✅ Hasura metadata applied"

# 6. Start all services
echo ""
echo "▶ Starting all microservices..."
docker compose up -d

echo ""
echo "========================================="
echo "  ✅ All services started!               "
echo "========================================="
echo ""
echo "  Frontend:        http://localhost:3000"
echo "  API Gateway:     http://localhost:80"
echo "  Hasura Console:  http://localhost:8080/console"
echo "  RabbitMQ UI:     http://localhost:15672"
echo "  auth-api:        http://localhost:8200"
echo "  course-api:      http://localhost:8201"
echo "  tuition-api:     http://localhost:8202"
echo "  accounting-api:  http://localhost:8203"
echo "  notification-api: http://localhost:8204"
echo ""
echo "  Admin secret:    $HASURA_ADMIN_SECRET"
