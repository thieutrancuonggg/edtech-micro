#!/bin/bash
# Script to apply Hasura metadata after migrations
# Run after: docker compose up hasura && npm run migrate (from migrations/)

HASURA_ENDPOINT="${HASURA_ENDPOINT:-http://localhost:8080}"
HASURA_ADMIN_SECRET="${HASURA_ADMIN_SECRET:-hasura_admin_secret_2024}"

echo "Waiting for Hasura to be ready..."
until curl -sf "${HASURA_ENDPOINT}/healthz" > /dev/null; do
  sleep 2
done
echo "Hasura is ready."

# Track all tables
echo "Tracking tables..."

tables=(
  "users"
  "refresh_tokens"
  "user_otp"
  "courses"
  "classes"
  "enrollments"
  "attendances"
  "grades"
  "fee_plans"
  "fee_records"
  "transactions"
  "transaction_allocations"
  "income_records"
  "expense_records"
  "invoices"
  "monthly_reports"
  "notification_templates"
  "notification_logs"
)

for table in "${tables[@]}"; do
  echo "Tracking table: $table"
  curl -sf -X POST \
    -H "Content-Type: application/json" \
    -H "x-hasura-admin-secret: ${HASURA_ADMIN_SECRET}" \
    -d "{\"type\":\"pg_track_table\",\"args\":{\"source\":\"default\",\"schema\":\"public\",\"name\":\"${table}\"}}" \
    "${HASURA_ENDPOINT}/v1/metadata" > /dev/null 2>&1 || echo "  (already tracked or error)"
done

echo "Applying relationships..."

# Add relationships via metadata API
curl -sf -X POST \
  -H "Content-Type: application/json" \
  -H "x-hasura-admin-secret: ${HASURA_ADMIN_SECRET}" \
  -d '{
    "type": "bulk",
    "args": [
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"refresh_tokens"},"name":"user","using":{"foreign_key_constraint_on":"user_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"user_otp"},"name":"user","using":{"foreign_key_constraint_on":"user_id"}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"users"},"name":"refresh_tokens","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"refresh_tokens"},"column":"user_id"}}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"users"},"name":"user_otps","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"user_otp"},"column":"user_id"}}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"courses"},"name":"teacher","using":{"foreign_key_constraint_on":"teacher_id"}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"courses"},"name":"classes","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"classes"},"column":"course_id"}}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"classes"},"name":"course","using":{"foreign_key_constraint_on":"course_id"}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"classes"},"name":"enrollments","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"enrollments"},"column":"class_id"}}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"enrollments"},"name":"student","using":{"foreign_key_constraint_on":"student_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"enrollments"},"name":"class","using":{"foreign_key_constraint_on":"class_id"}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"enrollments"},"name":"attendances","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"attendances"},"column":"enrollment_id"}}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"enrollments"},"name":"grades","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"grades"},"column":"enrollment_id"}}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"attendances"},"name":"enrollment","using":{"foreign_key_constraint_on":"enrollment_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"grades"},"name":"enrollment","using":{"foreign_key_constraint_on":"enrollment_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"fee_plans"},"name":"class","using":{"foreign_key_constraint_on":"class_id"}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"classes"},"name":"fee_plans","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"fee_plans"},"column":"class_id"}}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"fee_records"},"name":"student","using":{"foreign_key_constraint_on":"student_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"fee_records"},"name":"fee_plan","using":{"foreign_key_constraint_on":"fee_plan_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"fee_records"},"name":"enrollment","using":{"foreign_key_constraint_on":"enrollment_id"}}},
      {"type":"pg_create_array_relationship","args":{"source":"default","table":{"schema":"public","name":"transactions"},"name":"transaction_allocations","using":{"foreign_key_constraint_on":{"table":{"schema":"public","name":"transaction_allocations"},"column":"transaction_id"}}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"transaction_allocations"},"name":"transaction","using":{"foreign_key_constraint_on":"transaction_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"transaction_allocations"},"name":"fee_record","using":{"foreign_key_constraint_on":"fee_record_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"invoices"},"name":"student","using":{"foreign_key_constraint_on":"student_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"invoices"},"name":"transaction","using":{"foreign_key_constraint_on":"transaction_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"notification_logs"},"name":"user","using":{"foreign_key_constraint_on":"user_id"}}},
      {"type":"pg_create_object_relationship","args":{"source":"default","table":{"schema":"public","name":"notification_logs"},"name":"template","using":{"foreign_key_constraint_on":"template_id"}}}
    ]
  }' \
  "${HASURA_ENDPOINT}/v1/metadata" > /dev/null 2>&1

echo "Done! Hasura metadata applied."
echo "Open Hasura Console: ${HASURA_ENDPOINT}/console"
